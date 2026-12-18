/**
 * Public Bus Stop Amenity Defect Reporter Service (#3607)
 *
 * Supports:
 * - Verified bus stop lookup reusing BUS_STOP_AUDIT_DIRECTORY (no fabricated records)
 * - Unlisted/unverified stop reporting with explicit unverified labels
 * - Responsible-authority lookup that NEVER guesses ownership when unverified
 * - Quick defect reporting for seating, shelter, route display, lighting, or accessible boarding space
 * - Optional privacy-safe photo validation (EXIF stripped, faces/plates redacted, no SVG)
 * - Complaint-reference tracking with data minimisation, correction, and deletion
 */

import {
  BUS_STOP_AUDIT_DIRECTORY,
  VERIFICATION_STATUSES,
  hasForbiddenStopAuditPII,
} from './transitAccessibilityService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const BUS_STOP_AMENITY_TYPES = Object.freeze([
  Object.freeze({
    code: 'seating',
    label: 'Bus-stop seating',
    description: 'Missing, broken, unstable, or sharp-edged passenger benches or seats.',
  }),
  Object.freeze({
    code: 'shelter',
    label: 'Shelter',
    description: 'Missing roof panels, damaged rain/sun shelter frame, or broken side screen.',
  }),
  Object.freeze({
    code: 'route_display',
    label: 'Route display / timetable',
    description: 'Missing, illegible, damaged, or blank bus route board or arrival screen.',
  }),
  Object.freeze({
    code: 'lighting',
    label: 'Lighting',
    description: 'Non-working, flickering, missing, or damaged night lighting at the stop.',
  }),
  Object.freeze({
    code: 'accessible_boarding_space',
    label: 'Accessible boarding space',
    description: 'Broken kerb ramp, missing/damaged tactile paving, or obstructed level-boarding apron.',
  }),
]);

export const AMENITY_CODE_SET = new Set(BUS_STOP_AMENITY_TYPES.map((item) => item.code));

export const DEFECT_CONDITIONS = Object.freeze(['missing', 'damaged']);

export const COMPLAINT_STATUSES = Object.freeze([
  'reported',
  'portal_submitted',
  'acknowledged',
  'repaired',
  'withdrawn',
]);

export const ALLOWED_PHOTO_MIME_TYPES = Object.freeze([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

export const MAX_PHOTO_BYTES = 1_500_000;
export const MAX_NOTE_LENGTH = 240;
export const MAX_CAPTION_LENGTH = 120;
export const EXTERNAL_REF_RE = /^[A-Za-z0-9][A-Za-z0-9/_-]{2,47}$/;

const FORBIDDEN_PERSONAL_KEY_RE = /^(name|full_?name|first_?name|last_?name|phone|phone_?number|mobile|email|e_?mail|address|home_?address|aadhaar|aadhar|pan|contact|dob|date_?of_?birth|reporter_?name|user_?name)$/i;
const SAFE_DATA_IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

const VERIFICATION_LABEL_MAP = Object.freeze({
  [VERIFICATION_STATUSES.VERIFIED_OFFICIAL]: 'Verified Official',
  [VERIFICATION_STATUSES.COMMUNITY_AUDITED]: 'Community Audited (Needs Official Confirmation)',
  [VERIFICATION_STATUSES.PENDING_INSPECTION]: 'Pending Inspection (Unverified)',
  [VERIFICATION_STATUSES.FLAGGED_OUTDATED]: 'Flagged Outdated',
  unverified: 'Unverified / Unlisted Stop',
});

const NO_FABRICATED_FIELDS = Object.freeze({
  fees: 'Not specified / Unverified',
  deadline: 'Not specified / Unverified',
  contact: 'Not verified here — use official source portal when available (never fabricated)',
  legalRequirement: 'Not specified / Unverified',
});

/**
 * Checks whether a payload includes personal-data keys or sensitive PII patterns.
 */
export function findDisallowedPersonalData(payload) {
  const issues = [];
  const walk = (value, depth = 0, key = '') => {
    if (depth > 5 || issues.length >= 10) return;
    if (Array.isArray(value)) {
      value.forEach((item) => walk(item, depth + 1, key));
      return;
    }
    if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) {
        if (FORBIDDEN_PERSONAL_KEY_RE.test(k)) {
          issues.push(`Personal field "${k}" is not collected for privacy.`);
        } else {
          walk(v, depth + 1, k);
        }
      }
      return;
    }
    if (typeof value === 'string' && !/^(previewDataUrl|photoUrl|officialSourceUrl)$/i.test(key)) {
      if (hasForbiddenStopAuditPII(value)) {
        issues.push(`Field "${key || 'input'}" contains sensitive personal identifiers (phone, email, Aadhaar, PAN, or OTP/biometric terms).`);
      }
    }
  };
  walk(payload, 0, '');
  return issues;
}

function normalizeStopRecord(rawStop) {
  const safeUrl = rawStop.sourceUrl ? safeHttpUrl(rawStop.sourceUrl) : '';
  const verificationDate = rawStop.lastInspectedAt
    ? String(rawStop.lastInspectedAt).slice(0, 10)
    : rawStop.effectiveDate || null;

  return {
    stopId: rawStop.stopId,
    stopName: rawStop.stopName,
    corridor: rawStop.corridor || null,
    operatorName: rawStop.operatorName || null,
    jurisdiction: rawStop.jurisdiction || 'Unknown / Unverified',
    latitude: Number.isFinite(Number(rawStop.latitude)) ? Number(rawStop.latitude) : null,
    longitude: Number.isFinite(Number(rawStop.longitude)) ? Number(rawStop.longitude) : null,
    verificationStatus: rawStop.verificationStatus || VERIFICATION_STATUSES.PENDING_INSPECTION,
    verificationLabel: VERIFICATION_LABEL_MAP[rawStop.verificationStatus] || 'Unverified',
    amenityProvenance: rawStop.amenityProvenance || 'unverified',
    officialSourceUrl: safeUrl || null,
    effectiveDate: rawStop.effectiveDate || null,
    verificationDate,
    amenities: Array.isArray(rawStop.amenities) ? [...rawStop.amenities] : [],
    accessibilityFeatures: Array.isArray(rawStop.accessibilityFeatures) ? [...rawStop.accessibilityFeatures] : [],
  };
}

/**
 * Returns the directory of bus stops with authority lookup metadata attached.
 */
export function getVerifiedStopCatalog() {
  return BUS_STOP_AUDIT_DIRECTORY.map((stop) => {
    const normalized = normalizeStopRecord(stop);
    return {
      ...normalized,
      authority: lookupResponsibleAuthority(normalized.stopId, normalized),
    };
  });
}

/**
 * Looks up responsible authority for a stop without ever guessing ownership.
 */
export function lookupResponsibleAuthority(stopId, stopOverride = null) {
  const raw = stopOverride || (stopId ? BUS_STOP_AUDIT_DIRECTORY.find((s) => s.stopId === stopId) : null);
  if (!raw) {
    return {
      status: 'unknown_unverified',
      statusLabel: 'Unknown / Unverified Authority',
      authorityName: null,
      jurisdiction: 'Unknown / Unverified',
      officialSourceUrl: null,
      verificationDate: null,
      ...NO_FABRICATED_FIELDS,
      disclaimer:
        'Responsible authority is unknown or unverified for this stop. Ownership is never guessed; verify with your local municipal corporation or state transport undertaking before escalating.',
    };
  }

  const normalized = stopOverride && 'officialSourceUrl' in stopOverride ? stopOverride : normalizeStopRecord(raw);

  if (
    normalized.verificationStatus === VERIFICATION_STATUSES.PENDING_INSPECTION ||
    !normalized.officialSourceUrl
  ) {
    return {
      status: 'unknown_unverified',
      statusLabel: 'Unknown / Unverified Authority (Pending Official Verification)',
      authorityName: null,
      listedOperatorHint: normalized.operatorName || null,
      jurisdiction: normalized.jurisdiction || 'Unknown / Unverified',
      officialSourceUrl: null,
      verificationDate: normalized.verificationDate || null,
      ...NO_FABRICATED_FIELDS,
      disclaimer:
        'Official source and verification date are not yet confirmed for this stop. Authority ownership is marked Unknown / Unverified and is not guessed.',
    };
  }

  if (normalized.verificationStatus === VERIFICATION_STATUSES.COMMUNITY_AUDITED) {
    return {
      status: 'community_attributed',
      statusLabel: 'Community-Attributed Operator (Official Repair Ownership Unconfirmed)',
      authorityName: normalized.operatorName || null,
      jurisdiction: normalized.jurisdiction || 'Unknown / Unverified',
      officialSourceUrl: normalized.officialSourceUrl,
      verificationDate: normalized.verificationDate || null,
      ...NO_FABRICATED_FIELDS,
      disclaimer:
        'Stop record is community-audited. Transit operator is listed from community records, while amenity repair ownership (transit agency vs. municipal body) requires official confirmation.',
    };
  }

  return {
    status: 'verified_transit_operator',
    statusLabel: 'Verified Transit Operator (Sub-Ownership for Specific Fixtures Unverified)',
    authorityName: normalized.operatorName || null,
    jurisdiction: normalized.jurisdiction || 'Unknown / Unverified',
    officialSourceUrl: normalized.officialSourceUrl,
    verificationDate: normalized.verificationDate || null,
    ...NO_FABRICATED_FIELDS,
    disclaimer:
      'Transit operator is listed from the verified stop directory. Note: Maintenance ownership for specific amenities (shelter, lighting, kerb boarding space) may be shared with municipal works or contractors and is not guessed here.',
  };
}

/**
 * Searches and filters the bus stop catalog.
 */
export function lookupBusStops({ query = '', verificationStatus = 'all', jurisdiction = '' } = {}) {
  const q = String(query || '').trim().toLowerCase();
  const jur = String(jurisdiction || '').trim().toLowerCase();
  const statusFilter = String(verificationStatus || 'all').trim();

  return getVerifiedStopCatalog().filter((stop) => {
    if (statusFilter && statusFilter !== 'all' && stop.verificationStatus !== statusFilter) {
      return false;
    }
    if (jur && !String(stop.jurisdiction || '').toLowerCase().includes(jur)) {
      return false;
    }
    if (!q) return true;
    const haystack = [
      stop.stopId,
      stop.stopName,
      stop.corridor || '',
      stop.jurisdiction || '',
      stop.operatorName || '',
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function estimateBase64Bytes(base64Str) {
  const len = base64Str.length;
  const padding = base64Str.endsWith('==') ? 2 : base64Str.endsWith('=') ? 1 : 0;
  return Math.floor((len * 3) / 4) - padding;
}

/**
 * Validates optional privacy-safe photo metadata / re-encoded data URL.
 */
export function validatePhotoEvidence(photo) {
  if (photo === null || photo === undefined) {
    return { valid: true, photo: null, errors: [] };
  }
  if (typeof photo !== 'object' || Array.isArray(photo)) {
    return { valid: false, photo: null, errors: ['Photo payload must be an object or null.'], code: 'invalid_photo' };
  }

  const errors = [];
  if (photo.exifStripped !== true) {
    errors.push('Photo EXIF metadata must be stripped before attachment.');
  }
  if (photo.facesAndPlatesRedacted !== true) {
    errors.push('Confirm that faces, license plates, and personal identifiers are redacted or absent.');
  }

  let safeDataUrl = null;
  let safeUrl = null;
  let mimeType = photo.mimeType ? String(photo.mimeType).toLowerCase() : null;
  let byteSize = Number.isFinite(Number(photo.byteSize)) ? Number(photo.byteSize) : null;

  if (photo.previewDataUrl !== undefined && photo.previewDataUrl !== null && photo.previewDataUrl !== '') {
    const match = SAFE_DATA_IMAGE_RE.exec(String(photo.previewDataUrl));
    if (!match) {
      errors.push('Photo must be a stripped JPEG, PNG, or WebP image (SVG and non-image data URLs are blocked).');
    } else {
      mimeType = `image/${match[1]}`;
      byteSize = estimateBase64Bytes(match[2]);
      if (byteSize > MAX_PHOTO_BYTES) {
        errors.push(`Photo exceeds maximum allowed size of ${Math.round(MAX_PHOTO_BYTES / 1000)} KB.`);
      } else {
        safeDataUrl = String(photo.previewDataUrl);
      }
    }
  } else if (mimeType && !ALLOWED_PHOTO_MIME_TYPES.includes(mimeType)) {
    errors.push('Unsupported photo format. Use JPEG, PNG, or WebP.');
  }

  if (byteSize !== null && byteSize > MAX_PHOTO_BYTES) {
    errors.push(`Photo exceeds maximum allowed size of ${Math.round(MAX_PHOTO_BYTES / 1000)} KB.`);
  }

  if (photo.photoUrl !== undefined && photo.photoUrl !== null && photo.photoUrl !== '') {
    const checkedUrl = safeHttpUrl(photo.photoUrl);
    if (!checkedUrl) {
      errors.push('Photo URL must be a valid http(s) URL.');
    } else {
      safeUrl = checkedUrl;
    }
  }

  const caption = sanitizePlainText(photo.caption || '', { max: MAX_CAPTION_LENGTH, multiline: false });
  if (caption && hasForbiddenStopAuditPII(caption)) {
    errors.push('Photo caption must not contain personal phone numbers, emails, Aadhaar, PAN, or sensitive IDs.');
  }

  if (errors.length > 0) {
    return { valid: false, photo: null, errors, code: 'photo_privacy_violation' };
  }

  return {
    valid: true,
    errors: [],
    photo: {
      exifStripped: true,
      facesAndPlatesRedacted: true,
      mimeType: mimeType || 'image/jpeg',
      byteSize: byteSize || 0,
      caption: caption || 'Infrastructure-only stop photo',
      previewDataUrl: safeDataUrl,
      photoUrl: safeUrl,
    },
  };
}

/**
 * Validates and normalizes defect items (amenity + missing/damaged).
 */
export function normalizeDefectItems(defects) {
  if (!Array.isArray(defects) || defects.length === 0) {
    return { valid: false, items: [], errors: ['Select at least one missing or damaged bus-stop amenity.'] };
  }

  const errors = [];
  const deduped = new Map();

  for (const entry of defects) {
    if (!entry || typeof entry !== 'object') {
      errors.push('Each defect entry must be an object.');
      continue;
    }
    const amenity = String(entry.amenity || '').trim();
    const condition = String(entry.condition || '').trim().toLowerCase();
    if (!AMENITY_CODE_SET.has(amenity)) {
      errors.push(`Unsupported amenity "${amenity || 'unknown'}".`);
      continue;
    }
    if (!DEFECT_CONDITIONS.includes(condition)) {
      errors.push(`Condition for "${amenity}" must be "missing" or "damaged".`);
      continue;
    }
    const meta = BUS_STOP_AMENITY_TYPES.find((item) => item.code === amenity);
    deduped.set(amenity, {
      amenity,
      label: meta ? meta.label : amenity,
      condition,
    });
  }

  if (deduped.size === 0 && errors.length === 0) {
    errors.push('Select at least one valid bus-stop amenity defect.');
  }

  return {
    valid: errors.length === 0,
    items: [...deduped.values()],
    errors,
  };
}

/**
 * Validates a full defect report submission payload.
 */
export function validateDefectReportInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, errors: ['Report payload must be a JSON object.'], code: 'invalid_payload' };
  }

  const personalIssues = findDisallowedPersonalData(input);
  if (personalIssues.length > 0) {
    return { valid: false, errors: personalIssues, code: 'pii_rejected' };
  }

  const errors = [];
  const stopMode = input.stopMode === 'unlisted' ? 'unlisted' : 'verified';
  const catalog = getVerifiedStopCatalog();
  let resolvedStop;
  let authority;

  if (stopMode === 'verified') {
    const stopId = String(input.stopId || '').trim();
    resolvedStop = catalog.find((s) => s.stopId === stopId) || null;
    if (!resolvedStop) {
      errors.push('Select a verified bus stop from lookup, or switch to unlisted/unverified stop.');
    } else {
      authority = resolvedStop.authority;
    }
  } else {
    const stopName = sanitizePlainText(input.stopName || '', { max: 120, multiline: false });
    const jurisdiction = sanitizePlainText(input.jurisdiction || '', { max: 100, multiline: false });
    const landmark = sanitizePlainText(input.corridor || input.landmark || '', { max: 120, multiline: false });
    if (stopName.length < 3) {
      errors.push('Unlisted stop name or intersection must be at least 3 characters.');
    }
    resolvedStop = {
      stopId: null,
      stopName,
      corridor: landmark || null,
      operatorName: null,
      jurisdiction: jurisdiction || 'Unknown / Unverified',
      verificationStatus: 'unverified',
      verificationLabel: VERIFICATION_LABEL_MAP.unverified,
      officialSourceUrl: null,
      verificationDate: null,
    };
    authority = {
      ...lookupResponsibleAuthority(null),
      jurisdiction: resolvedStop.jurisdiction,
    };
  }

  const defectCheck = normalizeDefectItems(input.defects);
  if (!defectCheck.valid) {
    errors.push(...defectCheck.errors);
  }

  const note = sanitizePlainText(input.note || '', { max: MAX_NOTE_LENGTH, multiline: false });
  if (note && hasForbiddenStopAuditPII(note)) {
    errors.push('Defect note must not contain personal phone numbers, emails, Aadhaar, PAN, or sensitive IDs.');
  }

  let externalComplaintRef = null;
  if (input.externalComplaintRef !== undefined && input.externalComplaintRef !== null && String(input.externalComplaintRef).trim() !== '') {
    const rawRef = sanitizePlainText(String(input.externalComplaintRef), { max: 48, multiline: false });
    if (!EXTERNAL_REF_RE.test(rawRef)) {
      errors.push('External complaint reference must be 3-48 alphanumeric characters (may include /, -, _).');
    } else if (hasForbiddenStopAuditPII(rawRef)) {
      errors.push('External complaint reference must not contain a phone number or personal ID.');
    } else {
      externalComplaintRef = rawRef;
    }
  }

  const photoCheck = validatePhotoEvidence(input.photo ?? null);
  if (!photoCheck.valid) {
    errors.push(...photoCheck.errors);
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      code: photoCheck.code || 'validation_error',
    };
  }

  return {
    valid: true,
    errors: [],
    normalized: {
      stopMode,
      stop: {
        stopId: resolvedStop.stopId,
        stopName: resolvedStop.stopName,
        corridor: resolvedStop.corridor,
        jurisdiction: resolvedStop.jurisdiction,
        verificationStatus: resolvedStop.verificationStatus,
        verificationLabel: resolvedStop.verificationLabel,
        officialSourceUrl: resolvedStop.officialSourceUrl,
        verificationDate: resolvedStop.verificationDate,
      },
      authority,
      defects: defectCheck.items,
      note,
      externalComplaintRef,
      photo: photoCheck.photo,
    },
  };
}

/**
 * Generates a non-PII complaint reference code (e.g., BSR-20261218-0001).
 */
export function buildComplaintReference(sequenceNumber, nowDate = new Date()) {
  const datePart = nowDate.toISOString().slice(0, 10).replace(/-/g, '');
  const seqPart = String(Math.max(1, Number(sequenceNumber) || 1)).padStart(4, '0');
  return `BSR-${datePart}-${seqPart}`;
}

/**
 * Stateful in-memory (and serializable) store for bus-stop amenity defect reports.
 */
export class BusStopAmenityDefectStore {
  constructor({ initialReports = [], now = () => new Date() } = {}) {
    this.now = typeof now === 'function' ? now : () => new Date();
    this.reports = Array.isArray(initialReports) ? initialReports.map((r) => ({ ...r })) : [];
    this.sequence = this.reports.length;
  }

  listStops(filters = {}) {
    return lookupBusStops(filters);
  }

  getAuthorityForStop(stopId) {
    return lookupResponsibleAuthority(stopId);
  }

  listReports({ query = '', status = 'all', stopId = '' } = {}) {
    const q = String(query || '').trim().toLowerCase();
    const statusFilter = String(status || 'all').trim();
    const stopFilter = String(stopId || '').trim().toLowerCase();

    return this.reports
      .filter((report) => {
        if (statusFilter && statusFilter !== 'all' && report.status !== statusFilter) {
          return false;
        }
        if (stopFilter && String(report.stop?.stopId || '').toLowerCase() !== stopFilter) {
          return false;
        }
        if (!q) return true;
        const haystack = [
          report.complaintRef,
          report.externalComplaintRef || '',
          report.stop?.stopId || '',
          report.stop?.stopName || '',
          report.stop?.jurisdiction || '',
          report.authority?.authorityName || '',
          ...(report.defects || []).map((d) => `${d.label} ${d.condition}`),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .map((r) => ({ ...r }));
  }

  getReport(idOrRef) {
    const key = String(idOrRef || '').trim();
    if (!key) return null;
    const found = this.reports.find((r) => r.reportId === key || r.complaintRef === key);
    return found ? { ...found } : null;
  }

  createReport(input) {
    const checked = validateDefectReportInput(input);
    if (!checked.valid) {
      return {
        success: false,
        code: checked.code || 'validation_error',
        errors: checked.errors,
        message: checked.errors[0],
      };
    }

    const nowDate = this.now();
    const timestamp = nowDate.toISOString();
    this.sequence += 1;
    const complaintRef = buildComplaintReference(this.sequence, nowDate);
    const report = {
      reportId: complaintRef,
      complaintRef,
      stopMode: checked.normalized.stopMode,
      stop: checked.normalized.stop,
      authority: checked.normalized.authority,
      defects: checked.normalized.defects,
      note: checked.normalized.note,
      externalComplaintRef: checked.normalized.externalComplaintRef,
      photo: checked.normalized.photo,
      status: 'reported',
      createdAt: timestamp,
      updatedAt: timestamp,
      correctionHistory: [],
    };

    this.reports.unshift(report);
    return {
      success: true,
      report: { ...report },
    };
  }

  updateReport(idOrRef, patch = {}) {
    const key = String(idOrRef || '').trim();
    const idx = this.reports.findIndex((r) => r.reportId === key || r.complaintRef === key);
    if (idx === -1) {
      return { success: false, statusCode: 404, code: 'not_found', errors: ['Report not found.'], message: 'Report not found.' };
    }
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) {
      return { success: false, statusCode: 400, code: 'invalid_payload', errors: ['Correction payload must be an object.'], message: 'Correction payload must be an object.' };
    }

    const personalIssues = findDisallowedPersonalData(patch);
    if (personalIssues.length > 0) {
      return { success: false, statusCode: 400, code: 'pii_rejected', errors: personalIssues, message: personalIssues[0] };
    }

    const existing = this.reports[idx];
    const errors = [];
    const fieldsUpdated = [];
    const next = {
      ...existing,
      stop: { ...existing.stop },
      authority: { ...existing.authority },
      defects: [...existing.defects],
      correctionHistory: [...(existing.correctionHistory || [])],
    };

    if ('defects' in patch) {
      const defectCheck = normalizeDefectItems(patch.defects);
      if (!defectCheck.valid) {
        errors.push(...defectCheck.errors);
      } else {
        next.defects = defectCheck.items;
        fieldsUpdated.push('defects');
      }
    }

    if ('note' in patch) {
      const cleanNote = sanitizePlainText(patch.note || '', { max: MAX_NOTE_LENGTH, multiline: false });
      if (cleanNote && hasForbiddenStopAuditPII(cleanNote)) {
        errors.push('Defect note must not contain personal phone numbers, emails, Aadhaar, PAN, or sensitive IDs.');
      } else {
        next.note = cleanNote;
        fieldsUpdated.push('note');
      }
    }

    if ('externalComplaintRef' in patch) {
      const raw = patch.externalComplaintRef;
      if (raw === null || raw === undefined || String(raw).trim() === '') {
        next.externalComplaintRef = null;
        fieldsUpdated.push('externalComplaintRef');
      } else {
        const cleanRef = sanitizePlainText(String(raw), { max: 48, multiline: false });
        if (!EXTERNAL_REF_RE.test(cleanRef) || hasForbiddenStopAuditPII(cleanRef)) {
          errors.push('External complaint reference must be 3-48 non-PII alphanumeric characters (/, -, _ allowed).');
        } else {
          next.externalComplaintRef = cleanRef;
          fieldsUpdated.push('externalComplaintRef');
        }
      }
    }

    if ('status' in patch) {
      const nextStatus = String(patch.status || '').trim();
      if (!COMPLAINT_STATUSES.includes(nextStatus)) {
        errors.push(`Status must be one of: ${COMPLAINT_STATUSES.join(', ')}.`);
      } else {
        next.status = nextStatus;
        fieldsUpdated.push('status');
      }
    }

    if ('photo' in patch) {
      const photoCheck = validatePhotoEvidence(patch.photo);
      if (!photoCheck.valid) {
        errors.push(...photoCheck.errors);
      } else {
        next.photo = photoCheck.photo;
        fieldsUpdated.push('photo');
      }
    }

    if (existing.stopMode === 'unlisted') {
      if ('stopName' in patch) {
        const cleanName = sanitizePlainText(patch.stopName || '', { max: 120, multiline: false });
        if (cleanName.length < 3) {
          errors.push('Unlisted stop name must be at least 3 characters.');
        } else {
          next.stop.stopName = cleanName;
          fieldsUpdated.push('stopName');
        }
      }
      if ('jurisdiction' in patch) {
        const cleanJurisdiction = sanitizePlainText(patch.jurisdiction || '', { max: 100, multiline: false }) || 'Unknown / Unverified';
        next.stop.jurisdiction = cleanJurisdiction;
        next.authority.jurisdiction = cleanJurisdiction;
        fieldsUpdated.push('jurisdiction');
      }
    }

    if (errors.length > 0) {
      return { success: false, statusCode: 400, code: 'validation_error', errors, message: errors[0] };
    }

    if (fieldsUpdated.length === 0) {
      return { success: false, statusCode: 400, code: 'no_changes', errors: ['No editable fields were provided.'], message: 'No editable fields were provided.' };
    }

    const updatedAt = this.now().toISOString();
    next.updatedAt = updatedAt;
    next.correctionHistory.push({
      updatedAt,
      fieldsUpdated,
    });
    this.reports[idx] = next;

    return { success: true, report: { ...next } };
  }

  deleteReport(idOrRef) {
    const key = String(idOrRef || '').trim();
    const idx = this.reports.findIndex((r) => r.reportId === key || r.complaintRef === key);
    if (idx === -1) {
      return { success: false, statusCode: 404, code: 'not_found', message: 'Report not found.' };
    }
    const [removed] = this.reports.splice(idx, 1);
    return { success: true, deletedRef: removed.complaintRef };
  }

  clearReports() {
    const count = this.reports.length;
    this.reports = [];
    return { success: true, clearedCount: count };
  }
}

export const busStopAmenityDefectStore = new BusStopAmenityDefectStore();
