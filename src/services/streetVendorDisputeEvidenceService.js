/**
 * Privacy-preserving local evidence preparation and per-user isolated draft
 * storage for the Street Vendor Certificate, Vending Zone and Survey Record
 * Dispute Planner (#4334).
 *
 * Guarantees:
 *  - Validates file extension, MIME type, size (1 B to 5 MB), magic bytes, and
 *    PNG dimensions; rejects SVG, HTML, XML, executables, scripts, and spoofed files.
 *  - Strips raster EXIF, GPS, XMP, ICC, and comment metadata locally using
 *    canvas redraw and/or deterministic binary stripping (`imageMetadataStripper.js`).
 *  - Never uploads raw file bytes to servers or writes file bytes to localStorage.
 *  - Discloses visible-pixel and PDF property retention risks explicitly.
 *  - Isolates browser localStorage drafts per signed-in user ID vs `guest` scope
 *    and validates every write with `inspectStorageWrite`.
 */

import {
  DISPUTE_ISSUE_TYPES,
  EVIDENCE_CHECKLIST_TAGS,
  EVIDENCE_POLICY,
  JOURNEY_STATES,
  LOCAL_BODY_OPTIONS,
  NOTICE_STATUS_OPTIONS,
  SURVEY_RECORD_STATES,
  VENDOR_CATEGORIES,
  VENDOR_DISPUTE_DRAFT_SCHEMA_VERSION,
  VENDOR_DISPUTE_STORAGE_KEY,
  VENDING_ZONE_CLASSIFICATIONS,
} from '../constants/streetVendorDispute.js';
import {
  isValidIsoDate,
  scanForSensitiveInput,
} from './streetVendorDisputeEngine.js';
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
    return null;
  }

  return new Promise((resolve) => {
    const rawUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(rawUrl);
        if (
          img.naturalWidth < 1 ||
          img.naturalHeight < 1 ||
          img.naturalWidth > EVIDENCE_POLICY.maxImageDimensionPx ||
          img.naturalHeight > EVIDENCE_POLICY.maxImageDimensionPx
        ) {
          resolve({
            error: `Image dimensions exceed ${EVIDENCE_POLICY.maxImageDimensionPx}×${EVIDENCE_POLICY.maxImageDimensionPx} px.`,
          });
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              resolve(null);
              return;
            }
            resolve({
              blob,
              width: img.naturalWidth,
              height: img.naturalHeight,
              previewUrl: URL.createObjectURL(blob),
            });
          },
          mimeType === 'image/png' ? 'image/png' : 'image/jpeg',
          0.9
        );
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(rawUrl);
      resolve({ error: 'Unable to decode image file safely.' });
    };
    img.src = rawUrl;
  });
}

function createBlobPreviewUrl(bytes, mimeType) {
  if (typeof Blob === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    return null;
  }
  return URL.createObjectURL(new Blob([bytes], { type: mimeType }));
}

export async function validateAndPrepareEvidenceFile(file, { tag = 'survey_acknowledgement_or_slip' } = {}) {
  if (!file || typeof file !== 'object') {
    return { valid: false, error: 'Select a valid file to inspect locally.' };
  }

  const fileName = sanitizePlainText(file.name || 'evidence-file', { max: 140, multiline: false });
  const extMatch = /\.([a-z0-9]+)$/i.exec(fileName);
  const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '';
  if (!EVIDENCE_POLICY.allowedExtensions.includes(ext)) {
    return {
      valid: false,
      error: `Unsupported file extension "${ext || 'none'}". Allowed: ${EVIDENCE_POLICY.allowedExtensions.join(', ')}.`,
    };
  }

  const mimeType = String(file.type || '').toLowerCase();
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(mimeType)) {
    return {
      valid: false,
      error: `Unsupported MIME type "${mimeType || 'unknown'}". Only JPG, PNG, WEBP, or PDF files are accepted.`,
    };
  }

  const expectedMimes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.pdf': 'application/pdf',
  };
  if (expectedMimes[ext] !== mimeType) {
    return {
      valid: false,
      error: `File extension (${ext}) does not match MIME type (${mimeType}). Rename or re-export cleanly.`,
    };
  }

  const sizeBytes = Number(file.size || 0);
  if (sizeBytes < 1) {
    return { valid: false, error: 'File is empty (0 bytes).' };
  }
  if (sizeBytes > EVIDENCE_POLICY.maxFileBytes) {
    return {
      valid: false,
      error: `File size (${formatFileSize(sizeBytes)}) exceeds the 5 MB browser limit.`,
    };
  }

  const bytes = await readFileBytes(file);
  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 256)))
    .trimStart()
    .toLowerCase();
  if (
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml') ||
    headText.startsWith('<!doctype') ||
    headText.startsWith('<html') ||
    headText.startsWith('<script')
  ) {
    return { valid: false, error: 'Active XML, SVG, HTML, or script payloads are rejected for security.' };
  }

  if (!matchesMagicBytes(bytes, mimeType)) {
    return { valid: false, error: 'File header bytes do not match the declared format.' };
  }

  let width = null;
  let height = null;
  if (mimeType === 'image/png') {
    const dim = checkPngDimensions(bytes);
    if (!dim.ok) return { valid: false, error: dim.error };
    width = dim.width;
    height = dim.height;
  }

  let metadataRemovalStatus = 'not_feasible';
  let previewUrl = null;
  let cleanSizeBytes = sizeBytes;
  let strippedItems = [];
  let disclosure =
    'PDF properties (author, creator, timestamps) cannot be stripped automatically in-browser. Inspect and redact identifiers manually before sharing externally.';

  if (mimeType.startsWith('image/')) {
    const canvasAttempt = await stripImageMetadataViaCanvas(file, mimeType);
    if (canvasAttempt?.error) {
      return { valid: false, error: canvasAttempt.error };
    }
    if (canvasAttempt?.blob) {
      metadataRemovalStatus = 'stripped_via_canvas';
      previewUrl = canvasAttempt.previewUrl;
      width = canvasAttempt.width;
      height = canvasAttempt.height;
      cleanSizeBytes = canvasAttempt.blob.size;
      strippedItems = ['EXIF', 'GPS', 'XMP', 'IPTC', 'ICC', 'Comments'];
    } else if (mimeType === 'image/jpeg') {
      const stripped = stripJpegMetadataBytes(bytes);
      if (!stripped.ok) {
        return { valid: false, error: stripped.reason || 'Unable to strip JPEG metadata safely.' };
      }
      metadataRemovalStatus = 'stripped_via_binary';
      cleanSizeBytes = stripped.bytes.length;
      strippedItems = stripped.removedSegments || ['APP1-APP15', 'COM'];
      previewUrl = createBlobPreviewUrl(stripped.bytes, mimeType);
    } else if (mimeType === 'image/png') {
      const stripped = stripPngMetadataBytes(bytes);
      if (!stripped.ok) {
        return { valid: false, error: stripped.reason || 'Unable to strip PNG metadata safely.' };
      }
      metadataRemovalStatus = 'stripped_via_binary';
      cleanSizeBytes = stripped.bytes.length;
      strippedItems = stripped.removedChunks || ['tEXt', 'iTXt', 'zTXt', 'eXIf'];
      previewUrl = createBlobPreviewUrl(stripped.bytes, mimeType);
    } else {
      return {
        valid: false,
        error: 'Unable to strip WEBP metadata without browser canvas support. Convert to PNG/JPG or use a canvas-capable browser.',
      };
    }

    disclosure =
      'EXIF/GPS/comment metadata stripped locally in your browser. Faces, stall signboards, phone numbers, Aadhaar/QR codes printed on certificates remain visible unless manually masked.';
  }

  const normalizedTag = EVIDENCE_CHECKLIST_TAGS.includes(tag)
    ? tag
    : 'survey_acknowledgement_or_slip';

  return {
    valid: true,
    item: {
      id: `svd-ev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fileName,
      mimeType,
      sizeBytes: cleanSizeBytes,
      sizeLabel: formatFileSize(cleanSizeBytes),
      width,
      height,
      tag: normalizedTag,
      metadataRemovalStatus,
      strippedItems,
      previewUrl,
      disclosure,
      addedAt: new Date().toISOString(),
    },
  };
}

export function revokeEvidencePreviewUrls(items = []) {
  if (typeof URL?.revokeObjectURL !== 'function') return;
  for (const item of items) {
    if (item?.previewUrl) {
      try {
        URL.revokeObjectURL(item.previewUrl);
      } catch {
        // Ignore cleanup errors for already-revoked URLs.
      }
    }
  }
}

export function getActorDraftScope(user) {
  if (user && typeof user.id === 'string' && user.id.trim()) {
    return `user:${user.id.trim()}`;
  }
  return 'guest';
}

function readEnvelope(storage = globalThis?.localStorage) {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    const raw = storage.getItem(VENDOR_DISPUTE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function writeEnvelope(envelope, storage = globalThis?.localStorage) {
  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, error: 'Browser storage unavailable.' };
  }
  const serialized = JSON.stringify(envelope);
  const check = inspectStorageWrite(VENDOR_DISPUTE_STORAGE_KEY, serialized, 'localStorage');
  if (!check.allowed) {
    return {
      ok: false,
      error: `Storage blocked: ${check.reason || 'Sensitive identifier detected.'}`,
    };
  }
  storage.setItem(VENDOR_DISPUTE_STORAGE_KEY, serialized);
  return { ok: true };
}

function sanitizeDraftForm(rawForm = {}) {
  return {
    state: sanitizePlainText(rawForm.state || 'Delhi', { max: 80, multiline: false }),
    localBodyType: LOCAL_BODY_OPTIONS.includes(rawForm.localBodyType)
      ? rawForm.localBodyType
      : 'unknown',
    issueType: DISPUTE_ISSUE_TYPES.includes(rawForm.issueType)
      ? rawForm.issueType
      : 'not_selected',
    vendorCategory: VENDOR_CATEGORIES.includes(rawForm.vendorCategory)
      ? rawForm.vendorCategory
      : 'not_recorded',
    zoneClassification: VENDING_ZONE_CLASSIFICATIONS.includes(rawForm.zoneClassification)
      ? rawForm.zoneClassification
      : 'unknown',
    surveyRecordState: SURVEY_RECORD_STATES.includes(rawForm.surveyRecordState)
      ? rawForm.surveyRecordState
      : 'unknown',
    noticeStatus: NOTICE_STATUS_OPTIONS.includes(rawForm.noticeStatus)
      ? rawForm.noticeStatus
      : 'none_received',
    svanidhiLorUsedAsCov: Boolean(rawForm.svanidhiLorUsedAsCov),
    journeyState: JOURNEY_STATES.includes(rawForm.journeyState)
      ? rawForm.journeyState
      : 'preparing_records',
    surveyDate: isValidIsoDate(rawForm.surveyDate) ? rawForm.surveyDate.trim() : '',
    noticeDate: isValidIsoDate(rawForm.noticeDate) ? rawForm.noticeDate.trim() : '',
    relocationDate: isValidIsoDate(rawForm.relocationDate) ? rawForm.relocationDate.trim() : '',
    seizureDate: isValidIsoDate(rawForm.seizureDate) ? rawForm.seizureDate.trim() : '',
    followupDate: isValidIsoDate(rawForm.followupDate) ? rawForm.followupDate.trim() : '',
    wardOrMarketLabel: sanitizePlainText(rawForm.wardOrMarketLabel || '', {
      max: 160,
      multiline: false,
    }),
    evidenceTags: Array.isArray(rawForm.evidenceTags)
      ? rawForm.evidenceTags.filter((t) => EVIDENCE_CHECKLIST_TAGS.includes(t))
      : [],
    userNotes: sanitizePlainText(rawForm.userNotes || '', { max: 1000, multiline: true }),
  };
}

function sanitizeEvidenceMetadata(items = []) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 20).map((item) => ({
    id: sanitizePlainText(item?.id || '', { max: 64, multiline: false }),
    fileName: sanitizePlainText(item?.fileName || 'evidence', { max: 140, multiline: false }),
    mimeType: EVIDENCE_POLICY.allowedMimeTypes.includes(item?.mimeType)
      ? item.mimeType
      : 'application/octet-stream',
    sizeBytes: Number(item?.sizeBytes || 0),
    sizeLabel: sanitizePlainText(item?.sizeLabel || '0 B', { max: 32, multiline: false }),
    width: Number.isInteger(item?.width) ? item.width : null,
    height: Number.isInteger(item?.height) ? item.height : null,
    tag: EVIDENCE_CHECKLIST_TAGS.includes(item?.tag)
      ? item.tag
      : 'survey_acknowledgement_or_slip',
    metadataRemovalStatus: sanitizePlainText(item?.metadataRemovalStatus || 'not_feasible', {
      max: 40,
      multiline: false,
    }),
    addedAt: sanitizePlainText(item?.addedAt || '', { max: 40, multiline: false }),
  }));
}

export function migrateVendorDraft(rawEntry) {
  if (!rawEntry || typeof rawEntry !== 'object') return null;
  return {
    schemaVersion: VENDOR_DISPUTE_DRAFT_SCHEMA_VERSION,
    savedAt: rawEntry.savedAt || new Date().toISOString(),
    form: sanitizeDraftForm(rawEntry.form || {}),
    checkedIds:
      rawEntry.checkedIds && typeof rawEntry.checkedIds === 'object'
        ? Object.fromEntries(
            Object.entries(rawEntry.checkedIds).map(([k, v]) => [String(k), Boolean(v)])
          )
        : {},
    evidenceMeta: sanitizeEvidenceMetadata(rawEntry.evidenceMeta || []),
  };
}

export function savePrivateDraft(
  { form, checkedIds = {}, evidenceItems = [] },
  user = null,
  storage = globalThis?.localStorage
) {
  const cleanForm = sanitizeDraftForm(form);
  const pii = scanForSensitiveInput(`${cleanForm.wardOrMarketLabel} ${cleanForm.userNotes}`);
  if (pii.hasSensitiveData) {
    return {
      ok: false,
      error: `Remove sensitive identifiers before saving locally (${pii.findings.map((f) => f.label).join(', ')}).`,
    };
  }

  const scope = getActorDraftScope(user);
  const envelope = readEnvelope(storage);
  envelope[scope] = {
    schemaVersion: VENDOR_DISPUTE_DRAFT_SCHEMA_VERSION,
    savedAt: new Date().toISOString(),
    form: cleanForm,
    checkedIds: Object.fromEntries(
      Object.entries(checkedIds).map(([k, v]) => [String(k), Boolean(v)])
    ),
    evidenceMeta: sanitizeEvidenceMetadata(evidenceItems),
  };

  const written = writeEnvelope(envelope, storage);
  if (!written.ok) return written;
  return { ok: true, scope, savedAt: envelope[scope].savedAt };
}

export function loadPrivateDraft(user = null, storage = globalThis?.localStorage) {
  const scope = getActorDraftScope(user);
  const envelope = readEnvelope(storage);
  const entry = envelope[scope];
  if (!entry) return null;
  return migrateVendorDraft(entry);
}

export function clearPrivateDraft(user = null, storage = globalThis?.localStorage) {
  const scope = getActorDraftScope(user);
  const envelope = readEnvelope(storage);
  delete envelope[scope];
  if (Object.keys(envelope).length === 0 && typeof storage?.removeItem === 'function') {
    storage.removeItem(VENDOR_DISPUTE_STORAGE_KEY);
    return { ok: true };
  }
  return writeEnvelope(envelope, storage);
}

export function buildJsonChecklistExport({
  form,
  checkedIds = {},
  evidenceItems = [],
  verifiedSources = [],
}) {
  const cleanForm = sanitizeDraftForm(form);
  return JSON.stringify(
    {
      schemaVersion: VENDOR_DISPUTE_DRAFT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      notice:
        'Checklist export for personal preparation only. Re-verify cited official sources directly.',
      form: cleanForm,
      checkedIds: Object.fromEntries(
        Object.entries(checkedIds).map(([k, v]) => [String(k), Boolean(v)])
      ),
      evidenceMetadata: sanitizeEvidenceMetadata(evidenceItems),
      verifiedReferences: verifiedSources.map((r) => ({
        id: r.id,
        title: r.source?.title || r.title,
        authority: r.source?.issuingAuthority || '',
        url: r.source?.url || null,
        lastVerifiedDate: r.source?.lastVerifiedDate || null,
      })),
    },
    null,
    2
  );
}

export function parseChecklistImport(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 64 * 1024) {
    return { ok: false, error: 'Checklist JSON is invalid or too large.' };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'Unable to parse checklist JSON file.' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'Checklist JSON root must be an object.' };
  }

  // Strip untrusted external URLs/approvals; restore only sanitized form + checks
  const cleanForm = sanitizeDraftForm(parsed.form || {});
  const pii = scanForSensitiveInput(`${cleanForm.wardOrMarketLabel} ${cleanForm.userNotes}`);
  if (pii.hasSensitiveData) {
    return {
      ok: false,
      error: `Imported checklist contains prohibited PII (${pii.findings.map((f) => f.label).join(', ')}).`,
    };
  }

  const checkedIds =
    parsed.checkedIds && typeof parsed.checkedIds === 'object'
      ? Object.fromEntries(
          Object.entries(parsed.checkedIds).map(([k, v]) => [String(k), Boolean(v)])
        )
      : {};

  return {
    ok: true,
    form: cleanForm,
    checkedIds,
    evidenceMeta: sanitizeEvidenceMetadata(parsed.evidenceMetadata || []),
  };
}

export function triggerSafeDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
