/**
 * Browser-side evidence validation, EXIF/metadata stripping, per-user isolated
 * local draft persistence, JSON checklist restore, and safe downloads for the
 * Road Excavation Permit and Post-Work Restoration Compliance Tracker (#4295).
 *
 * Security & privacy design:
 *  - Validates file extension, MIME type, size (<= 2 MB), and magic bytes.
 *  - Checks PNG IHDR dimensions (<= 3000x3000 px) to guard against malformed images.
 *  - Rejects executables (MZ, ELF, shebang), SVG/HTML, and disguised scripts.
 *  - Redraws raster images via `<canvas>` to strip EXIF/GPS/camera tags where
 *    supported, while explicitly reporting `metadataStripped: false` for PDFs or
 *    environments without canvas decoding.
 *  - Raw file bytes are NEVER sent to any server or persisted in localStorage.
 *  - Drafts are scoped per authenticated userId (or "guest") inside the
 *    allowlisted `chs_road_excavation_tracker_v1` key via `sensitiveStorageGuardService`.
 */

import {
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
  ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION,
  ROAD_EXCAVATION_STORAGE_KEY,
} from '../constants/roadExcavationTracker.js';
import { scanForSensitiveInput } from './roadExcavationEngine.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function matchesMagicBytes(bytes, mimeType) {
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

async function readLeadingBytes(file, length = 32) {
  if (typeof file?.slice === 'function') {
    const buffer = await file.slice(0, length).arrayBuffer();
    return new Uint8Array(buffer);
  }
  if (typeof file?.arrayBuffer === 'function') {
    const buffer = await file.arrayBuffer();
    return new Uint8Array(buffer.slice(0, length));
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
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Validates an evidence file locally, strips raster EXIF metadata where
 * feasible, and returns a metadata-only record (never uploading bytes).
 */
export async function validateAndPrepareEvidenceFile(file, { existingCount = 0 } = {}) {
  if (!file) return { ok: false, error: 'No file selected.' };
  if (existingCount >= EVIDENCE_POLICY.maxItems) {
    return {
      ok: false,
      error: `Maximum of ${EVIDENCE_POLICY.maxItems} local evidence items reached. Remove one before adding another.`,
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
    return {
      ok: false,
      error: 'File extension and MIME type do not match.',
    };
  }

  if (!Number.isFinite(file.size) || file.size < 16 || file.size > EVIDENCE_POLICY.maxBytes) {
    return {
      ok: false,
      error: `File size must be between 16 bytes and ${formatFileSize(EVIDENCE_POLICY.maxBytes)}.`,
    };
  }

  const headerBytes = await readLeadingBytes(file, 32);
  if (!matchesMagicBytes(headerBytes, mimeType)) {
    return {
      ok: false,
      error: 'File contents do not match the declared image or PDF signature.',
    };
  }

  let width = null;
  let height = null;
  if (mimeType === 'image/png') {
    const dim = checkPngDimensions(headerBytes);
    if (!dim.ok) return { ok: false, error: dim.error };
    width = dim.width;
    height = dim.height;
  }

  let metadataStripped = false;
  let previewUrl = null;
  let remainingExposureNote =
    'PDF internal document properties are not stripped in-browser. Review and redact names, phone numbers, and addresses before uploading to any external authority portal.';

  if (mimeType !== 'application/pdf') {
    try {
      const stripped = await stripImageMetadataViaCanvas(file, mimeType);
      metadataStripped = stripped.metadataStripped;
      previewUrl = stripped.previewUrl;
      width = stripped.width ?? width;
      height = stripped.height ?? height;
      remainingExposureNote = metadataStripped
        ? 'EXIF/GPS/camera tags stripped via local canvas redraw. Visible pixels (faces, vehicle plates, house numbers, street signs) remain unless blurred or cropped beforehand.'
        : 'Preview metadata stripping unavailable in this environment; verify and crop/blur identifying tags before sharing externally.';
    } catch (err) {
      return {
        ok: false,
        error: err?.message || 'Image could not be safely decoded.',
      };
    }
  }

  const safeName = sanitizePlainText(rawName, { max: 80, multiline: false }) || `evidence${extMatch}`;

  return {
    ok: true,
    item: {
      id: `ev-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
      fileName: safeName,
      mimeType,
      sizeBytes: file.size,
      sizeLabel: formatFileSize(file.size),
      width,
      height,
      metadataStripped,
      previewUrl,
      remainingExposureNote,
      addedAt: new Date().toISOString().slice(0, 10),
    },
  };
}

export function revokeEvidencePreviewUrls(items = []) {
  for (const item of items || []) {
    if (typeof item?.previewUrl === 'string' && item.previewUrl.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch {
        // Ignore cleanup errors
      }
    }
  }
}

function scopeKey(userId) {
  return userId ? `user:${String(userId)}` : 'guest';
}

function readRootStore(storage = typeof localStorage !== 'undefined' ? localStorage : null) {
  if (!storage) return null;
  try {
    const raw = storage.getItem(ROAD_EXCAVATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function loadPrivateDraft(
  userId = null,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  const root = readRootStore(storage);
  if (!root || !root.scopes || typeof root.scopes !== 'object') return null;
  const scoped = root.scopes[scopeKey(userId)];
  if (!scoped || typeof scoped !== 'object') return null;
  return scoped;
}

export function savePrivateDraft(
  draft,
  userId = null,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!storage || !draft || typeof draft !== 'object') return { ok: false, error: 'Storage unavailable.' };

  const textBundle = JSON.stringify({
    caseForm: draft.caseForm || {},
    customSummary: draft.customSummary || '',
  });
  const pii = scanForSensitiveInput(textBundle);
  if (pii.hasSensitive) {
    return {
      ok: false,
      error: `Blocked local save: remove ${pii.hits.map((h) => h.label).join(', ')}.`,
    };
  }

  // Strip preview data URLs or blob URLs before saving to browser storage (metadata only)
  const sanitizedEvidence = (draft.evidenceItems || []).map((ev) => ({
    id: ev.id,
    fileName: ev.fileName,
    mimeType: ev.mimeType,
    sizeBytes: ev.sizeBytes,
    sizeLabel: ev.sizeLabel,
    width: ev.width ?? null,
    height: ev.height ?? null,
    metadataStripped: Boolean(ev.metadataStripped),
    remainingExposureNote: ev.remainingExposureNote || '',
    addedAt: ev.addedAt || '',
  }));

  const existing = readRootStore(storage) || {
    schemaVersion: ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION,
    scopes: {},
  };

  const payload = {
    schemaVersion: ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION,
    scopes: {
      ...(existing.scopes || {}),
      [scopeKey(userId)]: {
        caseForm: draft.caseForm || {},
        checkedIds: draft.checkedIds || {},
        evidenceItems: sanitizedEvidence,
        customSummary: sanitizePlainText(draft.customSummary || '', { max: 4000, multiline: true }),
        savedAt: new Date().toISOString(),
      },
    },
  };

  const ok = safeStorageWrite(ROAD_EXCAVATION_STORAGE_KEY, payload, storage);
  return ok
    ? { ok: true }
    : { ok: false, error: 'Sensitive storage guard blocked this save.' };
}

export function clearPrivateDraft(
  userId = null,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) {
  if (!storage) return false;
  const existing = readRootStore(storage);
  if (!existing || !existing.scopes) return true;
  const nextScopes = { ...existing.scopes };
  delete nextScopes[scopeKey(userId)];
  if (Object.keys(nextScopes).length === 0) {
    storage.removeItem(ROAD_EXCAVATION_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    ROAD_EXCAVATION_STORAGE_KEY,
    { schemaVersion: ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION, scopes: nextScopes },
    storage
  );
}

export function buildJsonChecklistExport({
  caseForm = {},
  checkedIds = {},
  evidenceItems = [],
  sourceRefs = [],
} = {}) {
  return JSON.stringify(
    {
      schemaVersion: ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      notice: PRIVACY_AND_BOUNDARY_NOTICES.observationsNotFindings,
      caseForm,
      checkedIds,
      evidenceInventory: evidenceItems.map((ev) => {
        const clean = { ...ev };
        delete clean.previewUrl;
        return clean;
      }),
      sourceReferences: sourceRefs,
    },
    null,
    2
  );
}

export function parseChecklistImport(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 32 * 1024) {
    return { ok: false, error: 'Checklist file is empty or exceeds 32 KB.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Checklist JSON could not be parsed.' };
  }
  if (!parsed || parsed.schemaVersion !== ROAD_EXCAVATION_DRAFT_SCHEMA_VERSION || !parsed.caseForm) {
    return { ok: false, error: 'Unsupported or incomplete road excavation checklist schema.' };
  }
  const pii = scanForSensitiveInput(JSON.stringify(parsed.caseForm));
  if (pii.hasSensitive) {
    return {
      ok: false,
      error: 'Imported checklist contains personal identifiers and was rejected.',
    };
  }
  return {
    ok: true,
    caseForm: parsed.caseForm,
    checkedIds: parsed.checkedIds && typeof parsed.checkedIds === 'object' ? parsed.checkedIds : {},
    evidenceItems: Array.isArray(parsed.evidenceInventory) ? parsed.evidenceInventory : [],
  };
}

export function triggerSafeDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
