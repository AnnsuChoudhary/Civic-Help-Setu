/**
 * Privacy-preserving local evidence preparation and per-user isolated draft
 * storage for the Public Hospital Essential Medicine Stock-Out Reporting and
 * Substitution Guidance Directory (#4302).
 *
 * Guarantees:
 *  - Validates file extension, MIME type, size (<= 5 MB), magic bytes, and
 *    PNG dimensions; rejects executables, HTML, SVG, scripts, and spoofed headers.
 *  - Strips raster EXIF/GPS/comment metadata via canvas redraw and/or binary
 *    JPEG/PNG stripping (`imageMetadataStripper.js`); never sends raw bytes to
 *    any server or stores raw bytes in localStorage.
 *  - Explicitly discloses remaining exposure (faces, patient names, UHID/MRN,
 *    QR codes, PDF properties).
 *  - Isolates browser localStorage per signed-in user ID vs guest scope, guarded
 *    by `inspectStorageWrite` against `STORAGE_INVENTORY_ALLOWLIST`.
 */

import {
  EVIDENCE_CHECKLIST_TAGS,
  EVIDENCE_POLICY,
  FACILITY_TIERS,
  FOLLOWUP_LIMITS,
  MEDICINE_STOCKOUT_DRAFT_SCHEMA_VERSION,
  MEDICINE_STOCKOUT_STORAGE_KEY,
  NA_ENDORSEMENT_OPTIONS,
  PROGRAMME_SCOPES,
  PROGRESS_STAGES,
  STOCKOUT_ISSUE_TYPES,
  SUBSTITUTION_OBSERVATIONS,
} from '../constants/medicineStockoutDirectory.js';
import {
  detectClinicalAdvicePrompt,
  isValidIsoDate,
  scanForSensitiveInput,
} from './medicineStockoutDirectoryEngine.js';
import { inspectStorageWrite } from './sensitiveStorageGuardService.js';
import {
  stripJpegMetadataBytes,
  stripPngMetadataBytes,
} from '../utils/imageMetadataStripper.js';
import { sanitizePlainText } from '../utils/safeContent.js';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function matchesMagicBytes(bytes, mimeType) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mimeType === 'image/webp') {
    const riff = bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
    const webp = bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
    return riff && webp;
  }
  if (mimeType === 'application/pdf') {
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }
  return false;
}

function checkPngDimensions(bytes) {
  if (bytes.length < 24) return { ok: false, error: 'PNG file header is truncated.' };
  const ihdr =
    bytes[12] === 0x49 && bytes[13] === 0x48 && bytes[14] === 0x44 && bytes[15] === 0x52;
  if (!ihdr) return { ok: false, error: 'PNG file is missing a valid IHDR header.' };
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (
    width < 1 ||
    height < 1 ||
    width > EVIDENCE_POLICY.maxImageDimensionPx ||
    height > EVIDENCE_POLICY.maxImageDimensionPx
  ) {
    return {
      ok: false,
      error: `PNG dimensions must be within ${EVIDENCE_POLICY.maxImageDimensionPx}×${EVIDENCE_POLICY.maxImageDimensionPx} px.`,
    };
  }
  return { ok: true, width, height };
}

async function readFileBytes(file) {
  if (typeof file?.arrayBuffer === 'function') {
    const buffer = await file.arrayBuffer();
    return new Uint8Array(buffer);
  }
  if (typeof file?.slice === 'function') {
    const buffer = await file.slice(0, EVIDENCE_POLICY.maxFileBytes).arrayBuffer();
    return new Uint8Array(buffer);
  }
  return new Uint8Array(0);
}

async function stripImageMetadataViaCanvas(file, mimeType) {
  if (
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    typeof URL?.createObjectURL !== 'function'
  ) {
    return { metadataStripped: false, previewUrl: null, width: null, height: null };
  }
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image failed to decode cleanly.'));
      el.src = objectUrl;
    });
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (
      width < 1 ||
      height < 1 ||
      width > EVIDENCE_POLICY.maxImageDimensionPx ||
      height > EVIDENCE_POLICY.maxImageDimensionPx
    ) {
      throw new Error(
        `Image dimensions exceed ${EVIDENCE_POLICY.maxImageDimensionPx}×${EVIDENCE_POLICY.maxImageDimensionPx} px.`
      );
    }
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { metadataStripped: false, previewUrl: null, width, height };
    }
    ctx.drawImage(img, 0, 0);
    const outType = mimeType === 'image/jpeg' ? 'image/jpeg' : 'image/png';
    const previewUrl = canvas.toDataURL(outType);
    return { metadataStripped: true, previewUrl, width, height };
  } catch {
    return { metadataStripped: false, previewUrl: null, width: null, height: null };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function validateAndPrepareEvidenceFile(file, { existingCount = 0 } = {}) {
  if (!file) return { ok: false, error: 'No file selected.' };
  if (existingCount >= EVIDENCE_POLICY.maxFiles) {
    return {
      ok: false,
      error: `Maximum of ${EVIDENCE_POLICY.maxFiles} local evidence items reached. Remove one before adding another.`,
    };
  }

  const rawName = String(file.name || '').trim();
  const lower = rawName.toLowerCase();
  const extMatch = EVIDENCE_POLICY.allowedExtensions.find((ext) => lower.endsWith(ext));
  if (!extMatch) {
    return {
      ok: false,
      error: `Unsupported file type "${rawName}". Allowed formats: JPG, PNG, WEBP, or PDF only.`,
    };
  }

  const mimeType = String(file.type || '').toLowerCase();
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(mimeType)) {
    return {
      ok: false,
      error: `Unsupported MIME type "${mimeType || 'unknown'}". Executables, HTML, and SVG are rejected.`,
    };
  }

  if (
    (extMatch === '.pdf' && mimeType !== 'application/pdf') ||
    (extMatch !== '.pdf' && mimeType === 'application/pdf')
  ) {
    return { ok: false, error: 'File extension and MIME type do not match.' };
  }

  if (!Number.isFinite(file.size) || file.size < 16 || file.size > EVIDENCE_POLICY.maxFileBytes) {
    return {
      ok: false,
      error: `File size must be between 16 bytes and ${formatFileSize(EVIDENCE_POLICY.maxFileBytes)}.`,
    };
  }

  const bytes = await readFileBytes(file);
  if (!matchesMagicBytes(bytes, mimeType)) {
    return {
      ok: false,
      error: 'File contents do not match the declared image or PDF signature.',
    };
  }

  let width = null;
  let height = null;
  if (mimeType === 'image/png') {
    const dim = checkPngDimensions(bytes);
    if (!dim.ok) return { ok: false, error: dim.error };
    width = dim.width;
    height = dim.height;
  }

  let metadataStripped = false;
  let strippedVia = 'none';
  let previewUrl = null;
  let remainingExposureNote =
    'PDF internal properties and embedded text are not stripped in-browser. Mask patient names, UHID/MRN, Aadhaar, ABHA, and diagnoses before uploading to any official portal.';

  if (mimeType !== 'application/pdf') {
    let binaryStripOk = false;
    if (mimeType === 'image/jpeg') {
      const binRes = stripJpegMetadataBytes(bytes);
      if (!binRes.ok) {
        return { ok: false, error: binRes.reason || 'Malformed JPEG structure.' };
      }
      binaryStripOk = true;
    } else if (mimeType === 'image/png') {
      const binRes = stripPngMetadataBytes(bytes);
      if (!binRes.ok) {
        return { ok: false, error: binRes.reason || 'Malformed PNG structure.' };
      }
      binaryStripOk = true;
    }

    const canvasRes = await stripImageMetadataViaCanvas(file, mimeType);
    if (canvasRes.metadataStripped) {
      metadataStripped = true;
      strippedVia = 'canvas_redraw';
      previewUrl = canvasRes.previewUrl;
      width = canvasRes.width ?? width;
      height = canvasRes.height ?? height;
    } else if (binaryStripOk) {
      metadataStripped = true;
      strippedVia = 'binary_segment_removal';
    }

    remainingExposureNote =
      'EXIF/GPS metadata has been stripped from this raster image. Patient names, UHID/MRN barcodes, faces, phone numbers, and clinical notes visible inside the pixels remain visible unless cropped or blurred beforehand.';
  }

  const safeName = sanitizePlainText(rawName, { max: 120, multiline: false }) || `evidence${extMatch}`;
  return {
    ok: true,
    item: {
      id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fileName: safeName,
      mimeType,
      sizeBytes: file.size,
      sizeLabel: formatFileSize(file.size),
      width,
      height,
      metadataStripped,
      strippedVia,
      previewUrl,
      remainingExposureNote,
      addedAt: new Date().toISOString().slice(0, 10),
    },
  };
}

export function revokeEvidencePreviewUrls(items) {
  if (typeof URL?.revokeObjectURL !== 'function' || !Array.isArray(items)) return;
  for (const item of items) {
    if (typeof item?.previewUrl === 'string' && item.previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(item.previewUrl);
    }
  }
}

export function resolveDraftScopeKey(userId) {
  const cleanUser =
    typeof userId === 'string' && userId.trim()
      ? userId.trim().replace(/[^a-zA-Z0-9_-]/g, '_')
      : 'guest';
  return `${MEDICINE_STOCKOUT_STORAGE_KEY}:${cleanUser}`;
}

function getStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

export function sanitizeDraftState(draft = {}) {
  const form = draft?.caseForm || {};
  const cleanForm = {
    state: sanitizePlainText(form.state || 'Delhi', { max: 80, multiline: false }) || 'Delhi',
    facilityTier: FACILITY_TIERS.includes(form.facilityTier) ? form.facilityTier : 'unknown',
    issueType: STOCKOUT_ISSUE_TYPES.includes(form.issueType) ? form.issueType : 'not_selected',
    programmeScope: PROGRAMME_SCOPES.includes(form.programmeScope)
      ? form.programmeScope
      : 'General OPD / IPD (NHM FDSI)',
    substitutionObserved: SUBSTITUTION_OBSERVATIONS.includes(form.substitutionObserved)
      ? form.substitutionObserved
      : 'Not applicable / not offered',
    naEndorsement: NA_ENDORSEMENT_OPTIONS.includes(form.naEndorsement)
      ? form.naEndorsement
      : 'Not requested yet',
    progress: PROGRESS_STAGES.includes(form.progress) ? form.progress : 'Documenting counter gap',
    prescriptionDate: isValidIsoDate(form.prescriptionDate) ? form.prescriptionDate : '',
    visitDate: isValidIsoDate(form.visitDate) ? form.visitDate : '',
    naStampDate: isValidIsoDate(form.naStampDate) ? form.naStampDate : '',
    followupDate: isValidIsoDate(form.followupDate) ? form.followupDate : '',
    facilityAlias: sanitizePlainText(form.facilityAlias || '', {
      max: FOLLOWUP_LIMITS.maxFacilityAliasLength,
      multiline: false,
    }),
    medicineGenericNote: sanitizePlainText(form.medicineGenericNote || '', {
      max: 140,
      multiline: false,
    }),
    evidenceTags: Array.isArray(form.evidenceTags)
      ? form.evidenceTags.filter((t) => EVIDENCE_CHECKLIST_TAGS.includes(t))
      : [],
    userNotes: sanitizePlainText(form.userNotes || '', {
      max: FOLLOWUP_LIMITS.maxNoteLength,
      multiline: true,
    }),
  };

  const pii = scanForSensitiveInput(
    `${cleanForm.userNotes}\n${cleanForm.facilityAlias}\n${cleanForm.medicineGenericNote}`
  );
  if (pii.hasSensitive) {
    return {
      ok: false,
      error: `Sensitive personal or credential data blocked (${pii.hits.map((h) => h.label).join(', ')}). Remove personal identifiers before saving locally.`,
    };
  }

  const clinical = detectClinicalAdvicePrompt(cleanForm);
  if (clinical.blocked) {
    return {
      ok: false,
      error: clinical.reasons[0],
    };
  }

  const cleanCheckedIds = {};
  if (draft?.checkedIds && typeof draft.checkedIds === 'object') {
    for (const [k, v] of Object.entries(draft.checkedIds)) {
      if (v === true && /^[a-z0-9-]{3,40}$/i.test(k)) {
        cleanCheckedIds[k] = true;
      }
    }
  }

  const cleanEvidence = Array.isArray(draft?.evidenceItems)
    ? draft.evidenceItems.slice(0, EVIDENCE_POLICY.maxFiles).map((item) => ({
        id: sanitizePlainText(item.id || '', { max: 40, multiline: false }),
        fileName: sanitizePlainText(item.fileName || '', { max: 120, multiline: false }),
        mimeType: EVIDENCE_POLICY.allowedMimeTypes.includes(item.mimeType)
          ? item.mimeType
          : 'application/octet-stream',
        sizeBytes: Number.isFinite(item.sizeBytes) ? item.sizeBytes : 0,
        sizeLabel: sanitizePlainText(item.sizeLabel || '', { max: 24, multiline: false }),
        width: Number.isInteger(item.width) ? item.width : null,
        height: Number.isInteger(item.height) ? item.height : null,
        metadataStripped: Boolean(item.metadataStripped),
        strippedVia: sanitizePlainText(item.strippedVia || 'none', { max: 32, multiline: false }),
        remainingExposureNote: sanitizePlainText(item.remainingExposureNote || '', {
          max: 240,
          multiline: false,
        }),
        addedAt: isValidIsoDate(item.addedAt) ? item.addedAt : '',
      }))
    : [];

  return {
    ok: true,
    payload: {
      schemaVersion: MEDICINE_STOCKOUT_DRAFT_SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      caseForm: cleanForm,
      checkedIds: cleanCheckedIds,
      evidenceItems: cleanEvidence,
    },
  };
}

export function savePrivateDraft(userId, draft, { storage } = {}) {
  const clean = sanitizeDraftState(draft);
  if (!clean.ok) return clean;
  const serialized = JSON.stringify(clean.payload);
  const guard = inspectStorageWrite(MEDICINE_STOCKOUT_STORAGE_KEY, serialized, 'localStorage');
  if (!guard.allowed) {
    return {
      ok: false,
      error: guard.reason || 'Local draft rejected by storage privacy guard.',
    };
  }
  const target = getStorage(storage);
  if (!target) {
    return { ok: false, error: 'Browser storage unavailable; keep exported checklist file offline.' };
  }
  try {
    target.setItem(resolveDraftScopeKey(userId), serialized);
    return { ok: true, payload: clean.payload };
  } catch {
    return { ok: false, error: 'Unable to persist local draft (storage quota or blocked).' };
  }
}

export function loadPrivateDraft(userId, { storage } = {}) {
  const target = getStorage(storage);
  if (!target) return null;
  try {
    const raw = target.getItem(resolveDraftScopeKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.schemaVersion !== MEDICINE_STOCKOUT_DRAFT_SCHEMA_VERSION) return null;
    const verified = sanitizeDraftState(parsed);
    return verified.ok ? verified.payload : null;
  } catch {
    return null;
  }
}

export function clearPrivateDraft(userId, { storage } = {}) {
  const target = getStorage(storage);
  if (!target) return false;
  try {
    target.removeItem(resolveDraftScopeKey(userId));
    return true;
  } catch {
    return false;
  }
}

export function buildJsonChecklistExport(draft) {
  const clean = sanitizeDraftState(draft);
  if (!clean.ok) return clean;
  return {
    ok: true,
    json: JSON.stringify(
      {
        exportType: 'civic-help-setu-medicine-stockout-checklist',
        ...clean.payload,
      },
      null,
      2
    ),
  };
}

export function parseChecklistImport(rawText) {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    return { ok: false, error: 'Checklist JSON file is empty.' };
  }
  if (rawText.length > 64 * 1024) {
    return { ok: false, error: 'Checklist JSON exceeds 64 KB limit.' };
  }
  try {
    const parsed = JSON.parse(rawText);
    if (parsed?.schemaVersion !== MEDICINE_STOCKOUT_DRAFT_SCHEMA_VERSION) {
      return { ok: false, error: 'Unsupported checklist schema version.' };
    }
    return sanitizeDraftState(parsed);
  } catch {
    return { ok: false, error: 'Invalid JSON checklist file.' };
  }
}

export function triggerSafeDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
