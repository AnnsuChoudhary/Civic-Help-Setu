/**
 * Browser-side evidence validation, metadata stripping, per-user isolated local
 * draft persistence, and safe checklist/summary exports for the Streetlight
 * Failure Mapping and Repair Service-Level Monitor (#4294).
 *
 * Security & privacy design:
 *  - Validates file extension, MIME type, size limit (2 MB), and magic bytes;
 *    safely rejects executables, scripts, SVG, and HTML payloads.
 *  - Checks PNG IHDR dimensions to reject oversized/malformed images.
 *  - Strips EXIF, GPS, XMP, IPTC, and text metadata from raster images locally
 *    using `stripImageMetadata` (canvas + binary fallback) and never stores raw
 *    unstripped image bytes when removal is not feasible.
 *  - Flags PDFs explicitly with `metadataStripped: false` and residual-exposure notice.
 *  - Isolates local drafts per user ID (or "guest") inside the allowlisted
 *    `chs_streetlight_monitor_v1` storage key via `sensitiveStorageGuardService`.
 */

import {
  EVIDENCE_POLICY,
  PRIVACY_AND_BOUNDARY_NOTICES,
  STREETLIGHT_DRAFT_SCHEMA_VERSION,
  STREETLIGHT_STORAGE_KEY,
} from '../constants/streetlightMonitor.js';
import {
  createEmptyDraft,
  formatSourceCitation,
  normalizeDraft,
  scanSensitiveInput,
} from './streetlightMonitorEngine.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { stripImageMetadata } from '../utils/imageMetadataStripper.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function hasExecutableOrScriptHeader(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 2) return false;
  // PE/EXE ('MZ'), ELF (0x7F 'ELF'), Mach-O (0xCF 0xFA 0xED 0xFE / 0xFE 0xED 0xFA 0xCE), Shebang ('#!')
  if (bytes[0] === 0x4d && bytes[1] === 0x5a) return true;
  if (bytes[0] === 0x23 && bytes[1] === 0x21) return true;
  if (bytes.length >= 4 && bytes[0] === 0x7f && bytes[1] === 0x45 && bytes[2] === 0x4c && bytes[3] === 0x46) {
    return true;
  }
  const head = new TextDecoder('utf-8', { fatal: false })
    .decode(bytes.subarray(0, Math.min(bytes.length, 256)))
    .trimStart()
    .toLowerCase();
  return (
    head.startsWith('<svg') ||
    head.startsWith('<?xml') ||
    head.startsWith('<!doctype') ||
    head.startsWith('<html') ||
    head.startsWith('<script')
  );
}

export function matchesMagicBytes(bytes, mimeType) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 8) return false;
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
    if (bytes.length < 12) return false;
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
  if (bytes.length < 24) return { ok: false, error: 'PNG header is truncated.' };
  const isIhdr =
    bytes[12] === 0x49 && bytes[13] === 0x48 && bytes[14] === 0x44 && bytes[15] === 0x52;
  if (!isIhdr) return { ok: false, error: 'PNG file is missing an IHDR chunk.' };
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
      error: `PNG dimensions must be within ${EVIDENCE_POLICY.maxImageDimensionPx}x${EVIDENCE_POLICY.maxImageDimensionPx} px.`,
    };
  }
  return { ok: true, width, height };
}

async function readFileBytes(file) {
  if (!file) return new Uint8Array(0);
  if (file.bytes instanceof Uint8Array) return file.bytes;
  if (typeof file.arrayBuffer === 'function') {
    return new Uint8Array(await file.arrayBuffer());
  }
  return new Uint8Array(0);
}

/**
 * Validates an uploaded evidence file and strips image metadata where feasible.
 */
export async function validateAndPrepareEvidenceFile(file) {
  if (!file || typeof file !== 'object') {
    return { ok: false, error: 'No file selected.' };
  }
  const originalName = String(file.name || '').trim();
  const lowerName = originalName.toLowerCase();
  const hasAllowedExtension = EVIDENCE_POLICY.allowedExtensions.some((ext) => lowerName.endsWith(ext));
  if (!hasAllowedExtension) {
    return {
      ok: false,
      error: `Unsupported file extension. Allowed formats: ${EVIDENCE_POLICY.allowedExtensions.join(', ')}.`,
    };
  }

  const mimeType = String(file.type || '').toLowerCase().trim();
  if (!EVIDENCE_POLICY.allowedMimeTypes.includes(mimeType)) {
    return {
      ok: false,
      error: `Unsupported file type "${mimeType || 'unknown'}". Use JPEG, PNG, WebP, or PDF.`,
    };
  }

  const sizeBytes = Number(file.size);
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0 || sizeBytes > EVIDENCE_POLICY.maxFileSizeBytes) {
    return {
      ok: false,
      error: `File must be non-empty and under ${formatFileSize(EVIDENCE_POLICY.maxFileSizeBytes)}.`,
    };
  }

  const bytes = await readFileBytes(file);
  if (bytes.length === 0 || bytes.length > EVIDENCE_POLICY.maxFileSizeBytes) {
    return {
      ok: false,
      error: `File payload is empty or exceeds ${formatFileSize(EVIDENCE_POLICY.maxFileSizeBytes)}.`,
    };
  }

  if (hasExecutableOrScriptHeader(bytes)) {
    return {
      ok: false,
      error: 'Executable, script, SVG, or HTML payloads are strictly rejected for safety.',
    };
  }

  if (!matchesMagicBytes(bytes, mimeType)) {
    return {
      ok: false,
      error: 'File content does not match its declared MIME signature. Rejecting unsafe file.',
    };
  }

  if (mimeType === 'image/png') {
    const dims = checkPngDimensions(bytes);
    if (!dims.ok) {
      return { ok: false, error: dims.error };
    }
  }

  if (mimeType === 'application/pdf') {
    const safePdfName = sanitizePlainText(originalName.replace(/[^A-Za-z0-9._-]/g, '-'), {
      max: 80,
      multiline: false,
    });
    return {
      ok: true,
      item: {
        id: `ev-${Date.now().toString(36)}`,
        name: safePdfName || 'evidence-document.pdf',
        mimeType,
        sizeBytes,
        metadataStripped: false,
        removedSegments: [],
        previewUrl: null,
        note: 'PDF metadata cannot be stripped in-browser. Check author/title properties and visible personal details before sharing.',
        exposureWarning: PRIVACY_AND_BOUNDARY_NOTICES.metadataResidualRisk,
      },
    };
  }

  const stripped = await stripImageMetadata(
    { bytes, type: mimeType, size: bytes.length, name: originalName },
    { preferCanvas: true },
  );

  if (!stripped.ok) {
    return {
      ok: false,
      error: stripped.reason || 'Could not safely strip metadata from this image. File was not attached.',
    };
  }

  let previewUrl = null;
  if (typeof URL?.createObjectURL === 'function' && stripped.bytes) {
    try {
      const blob = new Blob([stripped.bytes], { type: stripped.mimeType || mimeType });
      previewUrl = URL.createObjectURL(blob);
    } catch {
      previewUrl = null;
    }
  }

  return {
    ok: true,
    item: {
      id: `ev-${Date.now().toString(36)}`,
      name: stripped.sanitizedFilename || 'sanitized-evidence.png',
      mimeType: stripped.mimeType || mimeType,
      sizeBytes: stripped.byteLength || bytes.length,
      metadataStripped: true,
      removedSegments: stripped.removedSegments || [],
      previewUrl,
      note: stripped.notice,
      exposureWarning: PRIVACY_AND_BOUNDARY_NOTICES.metadataResidualRisk,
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
        // Ignore cleanup errors for revoked URLs
      }
    }
  }
}

function getActorScope(userId) {
  const clean = typeof userId === 'string' && userId.trim() ? userId.trim() : 'guest';
  return clean.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64) || 'guest';
}

function readEnvelope(storage) {
  if (!storage || typeof storage.getItem !== 'function') return { version: 1, scopes: {} };
  try {
    const raw = storage.getItem(STREETLIGHT_STORAGE_KEY);
    if (!raw) return { version: 1, scopes: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.scopes !== 'object') {
      return { version: 1, scopes: {} };
    }
    return parsed;
  } catch {
    return { version: 1, scopes: {} };
  }
}

export function loadPrivateDraft(userId = 'guest', storage = typeof window !== 'undefined' ? window.localStorage : null) {
  const scope = getActorScope(userId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scope];
  if (!scoped) return createEmptyDraft();
  try {
    return normalizeDraft(scoped);
  } catch {
    return createEmptyDraft();
  }
}

export function savePrivateDraft(
  draft,
  userId = 'guest',
  storage = typeof window !== 'undefined' ? window.localStorage : null,
) {
  let normalized;
  try {
    normalized = normalizeDraft(draft);
  } catch (err) {
    return {
      saved: false,
      reason: err?.message || 'Draft contains prohibited sensitive or invalid fields.',
    };
  }
  const textScan = scanSensitiveInput(`${normalized.note}\n${normalized.editedSummaryText}`);
  if (!textScan.clean) {
    return {
      saved: false,
      reason: 'Draft contains prohibited sensitive details (e.g. Aadhaar, phone, email, OTP, or password).',
    };
  }
  if (!storage) {
    return { saved: false, reason: 'Browser storage is unavailable.' };
  }

  const scope = getActorScope(userId);
  const envelope = readEnvelope(storage);
  const storableInventory = normalized.evidenceInventory.map((ev) => ({
    id: ev.id,
    name: ev.name,
    mimeType: ev.mimeType,
    sizeBytes: ev.sizeBytes,
    metadataStripped: Boolean(ev.metadataStripped),
    note: ev.note,
  }));

  const nextEnvelope = {
    version: 1,
    scopes: {
      ...(envelope.scopes || {}),
      [scope]: {
        ...normalized,
        evidenceInventory: storableInventory,
        updatedAt: new Date().toISOString(),
      },
    },
  };

  const ok = safeStorageWrite(STREETLIGHT_STORAGE_KEY, nextEnvelope, storage);
  return ok
    ? { saved: true }
    : { saved: false, reason: 'Blocked by sensitive-storage guard or browser quota.' };
}

export function clearPrivateDraft(
  userId = 'guest',
  storage = typeof window !== 'undefined' ? window.localStorage : null,
) {
  if (!storage) return false;
  const scope = getActorScope(userId);
  const envelope = readEnvelope(storage);
  const nextScopes = { ...(envelope.scopes || {}) };
  delete nextScopes[scope];
  if (Object.keys(nextScopes).length === 0) {
    if (typeof storage.removeItem === 'function') {
      storage.removeItem(STREETLIGHT_STORAGE_KEY);
      return true;
    }
  }
  return safeStorageWrite(
    STREETLIGHT_STORAGE_KEY,
    { version: 1, scopes: nextScopes },
    storage,
  );
}

export function buildJsonChecklistExport(draft, officialRecords = []) {
  const safeDraft = normalizeDraft(draft);
  return JSON.stringify(
    {
      schemaVersion: STREETLIGHT_DRAFT_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      disclaimer: PRIVACY_AND_BOUNDARY_NOTICES.noSubmissionClaim,
      draft: {
        ...safeDraft,
        evidenceInventory: safeDraft.evidenceInventory.map((ev) => ({
          id: ev.id,
          name: ev.name,
          mimeType: ev.mimeType,
          sizeBytes: ev.sizeBytes,
          metadataStripped: ev.metadataStripped,
          note: ev.note,
        })),
      },
      sourceReferences: officialRecords.map((r) => formatSourceCitation(r)),
    },
    null,
    2,
  );
}

export function parseChecklistImport(rawText) {
  if (typeof rawText !== 'string' || rawText.length > 64 * 1024) {
    throw new Error('Checklist file must be valid JSON up to 64 KB.');
  }
  const parsed = JSON.parse(rawText);
  const candidate = parsed?.draft && typeof parsed.draft === 'object' ? parsed.draft : parsed;
  const migrated = normalizeDraft(candidate);
  return {
    ...migrated,
    reviewedConfirmed: false,
  };
}

export function triggerSafeDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  if (typeof document === 'undefined' || typeof URL?.createObjectURL !== 'function') return false;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}
