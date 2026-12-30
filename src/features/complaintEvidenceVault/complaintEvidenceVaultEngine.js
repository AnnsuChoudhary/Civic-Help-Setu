/**
 * Civic Complaint Evidence Vault — Pure Engine (#7340)
 *
 * Implements:
 * - Opt-in consent gate & withdrawal purge
 * - Data minimisation & PII screening (reusing evidenceVaultService helpers)
 * - Complaint reference workspace (explicitly manual/local, never implies live status)
 * - Metadata-only evidence inventory (never stores raw file bytes)
 * - Time-limited, read-budgeted, revocable local review grants (access boundaries)
 * - Retention controls, personal/legal holds, soft-delete grace period & sweep
 * - SHA-256 hash-chained local activity log (reusing evidenceVaultService helpers)
 * - Safe redacted JSON export
 */

import {
  sha256Hex,
  redactText,
  sanitizeFileName,
  sniffMime,
  hashLogEvent,
  verifyLogChain,
} from '../../services/evidenceVaultService.js';

import {
  COMPLAINT_CATEGORIES,
  DEFAULT_RETENTION_DAYS,
  DELETION_GRACE_DAYS,
  FOLLOW_UP_EVENT_TYPES,
  GRANT_PURPOSES,
  INDEPENDENCE_DISCLAIMER,
  JURISDICTIONS,
  MAX_GRANT_READS,
  MAX_GRANT_TTL_HOURS,
  RETENTION_PRESETS,
  resolveRouting,
} from './complaintEvidenceVaultCatalog.js';

export const VAULT_SCHEMA_VERSION = 1;
export const CONSENT_VERSION = '2026-12-28';
export const MAX_CASES = 25;
export const MAX_EVIDENCE_ITEMS = 100;
export const MAX_FOLLOW_UPS = 200;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MiB limit for local-only SHA-256 fingerprinting
export const ALLOWED_EVIDENCE_MIMES = Object.freeze([
  'image/png',
  'image/jpeg',
  'application/pdf',
  'text/plain',
]);

const GENESIS_HASH = '0'.repeat(64);
const DAY_MS = 86400000;
const HOUR_MS = 3600000;

const SENSITIVE_PATTERNS = [
  { code: 'AADHAAR_LIKE', label: '12-digit ID / Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN_LIKE', label: 'PAN-like identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'IFSC_LIKE', label: 'IFSC bank code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  { code: 'PHONE_LIKE', label: 'Phone number', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/ },
  { code: 'EMAIL_LIKE', label: 'Email address', regex: /[^\s@,;]+@[^\s@,;]+\.[A-Za-z]{2,}/ },
  { code: 'JWT_TOKEN', label: 'Auth token / JWT', regex: /eyJ[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+/ },
  { code: 'CREDENTIAL_HINT', label: 'Password / OTP / PIN value', regex: /\b(?:password|passcode|otp|pin|cvv|secret)\s*[:=]\s*\S+/i },
];

const fail = (error, message, extra = {}) => ({ ok: false, error, message, ...extra });

const sanitizeText = (value, maxLength = 280) =>
  String(value ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);

const makeId = (prefix, seq, nowMs) =>
  `${prefix}_${sha256Hex(`${prefix}|${seq}|${nowMs}`).slice(0, 12)}`;

/**
 * Scans free text for sensitive personal identifiers or credentials.
 */
export function detectSensitiveData(text) {
  const input = String(text ?? '');
  const hits = [];
  for (const pattern of SENSITIVE_PATTERNS) {
    if (pattern.regex.test(input)) {
      hits.push({ code: pattern.code, label: pattern.label });
    }
  }
  return hits;
}

/**
 * Masks sensitive patterns (emails, phones, 12-digit IDs, PAN, IFSC, credentials) safely.
 */
export function scrubSensitiveText(text) {
  let output = redactText(String(text ?? ''));
  output = output
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[pan-redacted]')
    .replace(/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[ifsc-redacted]')
    .replace(/\b(?:password|passcode|otp|pin|cvv|secret)\s*[:=]\s*\S+/gi, '[credential-redacted]')
    .replace(/eyJ[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+/g, '[token-redacted]');
  return output;
}

/**
 * Appends a tamper-evident hash-chained activity event containing NO PII,
 * file names, complaint references, or free text.
 */
export function appendAuditEvent(state, type, actorRole, targetId, meta = {}, nowMs = Date.now()) {
  const log = Array.isArray(state.auditLog) ? state.auditLog : [];
  const prevHash = log.length ? log[log.length - 1].hash : GENESIS_HASH;
  const entry = {
    seq: log.length + 1,
    at: nowMs,
    type,
    actorRole: actorRole || 'owner',
    targetRef: targetId ? sha256Hex(`target|${targetId}`).slice(0, 10) : null,
    meta: { ...meta },
    prevHash,
  };
  entry.hash = hashLogEvent(entry, prevHash);
  return {
    ...state,
    auditLog: [...log, entry],
  };
}

/**
 * Returns a fresh default vault state with opt-in consent OFF by default.
 */
export function createEmptyVaultState(nowMs = Date.now()) {
  return {
    schemaVersion: VAULT_SCHEMA_VERSION,
    consent: {
      granted: false,
      version: CONSENT_VERSION,
      grantedAt: null,
      withdrawnAt: null,
      purposes: {
        localStorage: false,
        piiAutoRedact: true,
        retentionEnforcement: true,
      },
    },
    defaultRetentionDays: DEFAULT_RETENTION_DAYS,
    seqCounter: 0,
    cases: [],
    evidence: [],
    checklistProgress: {},
    grants: [],
    followUps: [],
    auditLog: [],
    lastSweepAt: null,
    updatedAt: nowMs,
  };
}

function nextStateId(state, prefix, nowMs) {
  const nextSeq = (state.seqCounter || 0) + 1;
  return { id: makeId(prefix, nextSeq, nowMs), seqCounter: nextSeq };
}

function requireConsent(state) {
  if (!state?.consent?.granted || !state?.consent?.purposes?.localStorage) {
    return fail(
      'consent_required',
      'Enable opt-in local storage consent before saving complaint references, evidence metadata, or follow-ups.'
    );
  }
  return null;
}

/**
 * Grants explicit opt-in consent with granular purpose flags.
 */
export function grantConsent(state, { localStorage = false, piiAutoRedact = true, retentionEnforcement = true } = {}, nowMs = Date.now()) {
  if (!localStorage) {
    return fail(
      'storage_purpose_required',
      'Explicitly tick the local-device storage purpose checkbox to activate the opt-in vault.'
    );
  }
  const base = state || createEmptyVaultState(nowMs);
  const next = {
    ...base,
    consent: {
      granted: true,
      version: CONSENT_VERSION,
      grantedAt: nowMs,
      withdrawnAt: null,
      purposes: {
        localStorage: true,
        piiAutoRedact: Boolean(piiAutoRedact),
        retentionEnforcement: Boolean(retentionEnforcement),
      },
    },
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'consent_granted', 'owner', 'consent', {
      version: CONSENT_VERSION,
      piiAutoRedact: Boolean(piiAutoRedact),
      retentionEnforcement: Boolean(retentionEnforcement),
    }, nowMs),
  };
}

/**
 * Withdraws consent and purges all stored citizen records immediately.
 */
export function withdrawConsent(nowMs = Date.now()) {
  const fresh = createEmptyVaultState(nowMs);
  fresh.consent.withdrawnAt = nowMs;
  return {
    ok: true,
    purged: true,
    state: fresh,
  };
}

/**
 * Validates and creates a complaint reference record (manual self-tracking only).
 */
export function addComplaintCase(state, input = {}, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (state.cases.length >= MAX_CASES) {
    return fail('case_limit_reached', `You can track up to ${MAX_CASES} active complaints in this local vault.`);
  }

  const jurisdictionId = JURISDICTIONS.some((j) => j.id === input.jurisdiction) ? input.jurisdiction : null;
  if (!jurisdictionId) return fail('invalid_jurisdiction', 'Select a valid jurisdiction.');

  const categoryId = COMPLAINT_CATEGORIES.some((c) => c.id === input.category) ? input.category : null;
  if (!categoryId) return fail('invalid_category', 'Select a valid complaint category.');

  const rawTitle = sanitizeText(input.title, 120);
  if (rawTitle.length < 4) {
    return fail('invalid_title', 'Enter a brief plain-language title (at least 4 characters).');
  }

  const rawRef = sanitizeText(input.referenceSuffix, 40);
  const rawSummary = sanitizeText(input.summary, 400);
  const combinedText = `${rawTitle} ${rawRef} ${rawSummary}`;
  const sensitiveHits = detectSensitiveData(combinedText);

  if (sensitiveHits.length > 0 && !input.autoRedact) {
    return fail(
      'sensitive_data_detected',
      `Remove sensitive data before saving (${sensitiveHits.map((h) => h.label).join(', ')}). Alternatively enable auto-redaction.`,
      { sensitiveHits }
    );
  }

  const title = sensitiveHits.length > 0 ? scrubSensitiveText(rawTitle) : rawTitle;
  const referenceSuffix = sensitiveHits.length > 0 ? scrubSensitiveText(rawRef) : rawRef;
  const summary = sensitiveHits.length > 0 ? scrubSensitiveText(rawSummary) : rawSummary;

  const filedDate = sanitizeText(input.filedDate, 10);
  if (filedDate && !/^\d{4}-\d{2}-\d{2}$/.test(filedDate)) {
    return fail('invalid_date', 'Use YYYY-MM-DD format for the filing date.');
  }

  const retentionDays = RETENTION_PRESETS.some((p) => p.days === Number(input.retentionDays))
    ? Number(input.retentionDays)
    : state.defaultRetentionDays || DEFAULT_RETENTION_DAYS;

  const { id, seqCounter } = nextStateId(state, 'case', nowMs);
  const record = {
    id,
    title,
    referenceSuffix: referenceSuffix || 'unassigned',
    jurisdiction: jurisdictionId,
    category: categoryId,
    summary,
    filedDate: filedDate || null,
    trackingMode: 'manual_local_only', // Never imply live portal sync
    statusLabel: 'Self-tracked (not synced with government portal)',
    retentionDays,
    retentionUntil: nowMs + retentionDays * DAY_MS,
    redactedOnSave: sensitiveHits.length > 0,
    createdAt: nowMs,
  };

  const next = {
    ...state,
    seqCounter,
    cases: [record, ...state.cases],
    updatedAt: nowMs,
  };

  return {
    ok: true,
    caseRecord: record,
    redactedCount: sensitiveHits.length,
    state: appendAuditEvent(next, 'case_added', 'owner', id, {
      jurisdiction: jurisdictionId,
      category: categoryId,
      retentionDays,
      redacted: sensitiveHits.length > 0,
    }, nowMs),
  };
}

export function deleteComplaintCase(state, caseId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (!state.cases.some((c) => c.id === caseId)) {
    return fail('not_found', 'Complaint case not found.');
  }
  const removedEvidenceIds = new Set(
    state.evidence.filter((e) => e.caseId === caseId).map((e) => e.id)
  );
  const next = {
    ...state,
    cases: state.cases.filter((c) => c.id !== caseId),
    evidence: state.evidence.filter((e) => e.caseId !== caseId),
    grants: state.grants.filter((g) => !removedEvidenceIds.has(g.evidenceId)),
    followUps: state.followUps.filter((f) => f.caseId !== caseId),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'case_deleted', 'owner', caseId, {
      removedEvidenceCount: removedEvidenceIds.size,
    }, nowMs),
  };
}

/**
 * Toggles a checklist item completion state for a jurisdiction+category pair.
 */
export function toggleChecklistItem(state, caseKey, itemId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (!caseKey || !itemId) return fail('invalid_input', 'Case and checklist item are required.');
  const current = Array.isArray(state.checklistProgress[caseKey]) ? state.checklistProgress[caseKey] : [];
  const exists = current.includes(itemId);
  const updated = exists ? current.filter((x) => x !== itemId) : [...current, itemId];
  return {
    ok: true,
    checked: !exists,
    state: {
      ...state,
      checklistProgress: { ...state.checklistProgress, [caseKey]: updated },
      updatedAt: nowMs,
    },
  };
}

/**
 * Adds a metadata-only evidence entry. Raw bytes are NEVER stored.
 * Optionally accepts pre-computed SHA-256 fingerprint from in-memory File read.
 */
export function addEvidenceItem(state, input = {}, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (state.evidence.length >= MAX_EVIDENCE_ITEMS) {
    return fail('evidence_limit_reached', `You can keep up to ${MAX_EVIDENCE_ITEMS} metadata entries in this local vault.`);
  }
  if (!state.cases.some((c) => c.id === input.caseId)) {
    return fail('case_not_found', 'Select an existing complaint case first.');
  }

  const label = sanitizeText(input.label, 120);
  if (label.length < 3) {
    return fail('invalid_label', 'Enter a short description for the evidence item (at least 3 characters).');
  }

  const sensitiveHits = detectSensitiveData(`${label} ${input.note || ''}`);
  if (sensitiveHits.length > 0 && !input.autoRedact) {
    return fail(
      'sensitive_data_detected',
      `Sensitive data detected (${sensitiveHits.map((h) => h.label).join(', ')}). Remove it or enable auto-redaction.`,
      { sensitiveHits }
    );
  }

  let safeFileName = null;
  let mimeType = input.mimeType || 'text/plain';
  if (input.fileName) {
    if (!ALLOWED_EVIDENCE_MIMES.includes(mimeType)) {
      return fail('unsupported_mime', 'Only PNG, JPEG, PDF, or plain-text metadata entries are supported.');
    }
    safeFileName = sanitizeFileName(input.fileName, mimeType);
    if (!safeFileName) {
      return fail('invalid_file_name', 'File name or extension does not match the detected file type.');
    }
  }

  const sizeBytes = Number(input.sizeBytes) || 0;
  if (sizeBytes < 0 || sizeBytes > MAX_FILE_SIZE_BYTES) {
    return fail('invalid_file_size', 'File size must be between 0 bytes and 10 MiB.');
  }

  const sha256 = input.sha256 ? String(input.sha256).toLowerCase() : null;
  if (sha256 && !/^[a-f0-9]{64}$/.test(sha256)) {
    return fail('invalid_hash', 'Fingerprint must be a 64-character lowercase SHA-256 hex string.');
  }

  const retentionDays = RETENTION_PRESETS.some((p) => p.days === Number(input.retentionDays))
    ? Number(input.retentionDays)
    : state.defaultRetentionDays || DEFAULT_RETENTION_DAYS;

  const { id, seqCounter } = nextStateId(state, 'ev', nowMs);
  const item = {
    id,
    caseId: input.caseId,
    label: sensitiveHits.length > 0 ? scrubSensitiveText(label) : label,
    note: sensitiveHits.length > 0 ? scrubSensitiveText(sanitizeText(input.note, 260)) : sanitizeText(input.note, 260),
    fileName: safeFileName,
    mimeType: safeFileName ? mimeType : null,
    sizeBytes,
    sha256,
    metadataOnly: true,
    exifWarning: mimeType === 'image/jpeg' || mimeType === 'image/png',
    state: 'active',
    hold: null,
    deleteAt: null,
    retentionDays,
    retentionUntil: nowMs + retentionDays * DAY_MS,
    redactedOnSave: sensitiveHits.length > 0,
    createdAt: nowMs,
  };

  const next = {
    ...state,
    seqCounter,
    evidence: [item, ...state.evidence],
    updatedAt: nowMs,
  };

  return {
    ok: true,
    item,
    state: appendAuditEvent(next, 'evidence_metadata_added', 'owner', id, {
      hasFingerprint: Boolean(sha256),
      mimeType: item.mimeType,
      retentionDays,
      redacted: sensitiveHits.length > 0,
    }, nowMs),
  };
}

/**
 * Computes a local-only SHA-256 fingerprint and sniffed MIME type from raw bytes in memory.
 * Raw bytes are NOT retained or returned.
 */
export function fingerprintFileBytes(bytes, originalName) {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return fail('empty_file', 'Selected file is empty.');
  }
  if (bytes.length > MAX_FILE_SIZE_BYTES) {
    return fail('file_too_large', 'Selected file exceeds the 10 MiB local fingerprinting limit.');
  }
  const mime = sniffMime(bytes);
  if (!mime || !ALLOWED_EVIDENCE_MIMES.includes(mime)) {
    return fail('unsupported_file_type', 'Only PNG, JPEG, PDF, or plain-text files can be fingerprinted locally.');
  }
  const safeName = sanitizeFileName(originalName, mime);
  if (!safeName) {
    return fail('extension_mismatch', 'The file extension does not match its detected content type.');
  }
  return {
    ok: true,
    metadata: {
      fileName: safeName,
      mimeType: mime,
      sizeBytes: bytes.length,
      sha256: sha256Hex(bytes),
    },
  };
}

/**
 * Places or lifts a personal/legal hold that blocks automatic retention expiry & deletion sweeps.
 */
export function toggleLegalHold(state, evidenceId, on, reason, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const idx = state.evidence.findIndex((e) => e.id === evidenceId);
  if (idx === -1) return fail('not_found', 'Evidence item not found.');
  const cleanReason = sanitizeText(reason, 160);
  if (cleanReason.length < 5) {
    return fail('reason_required', 'Provide a brief reason (at least 5 characters) to place or lift a hold.');
  }
  const updated = state.evidence.map((item, i) =>
    i === idx
      ? {
          ...item,
          hold: on ? { at: nowMs, reason: scrubSensitiveText(cleanReason) } : null,
        }
      : item
  );
  const next = { ...state, evidence: updated, updatedAt: nowMs };
  return {
    ok: true,
    state: appendAuditEvent(next, on ? 'hold_placed' : 'hold_lifted', 'owner', evidenceId, {
      reasonLength: cleanReason.length,
    }, nowMs),
  };
}

/**
 * Requests deletion with a 7-day grace period and immediately revokes all reviewer grants.
 */
export function requestEvidenceDeletion(state, evidenceId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const item = state.evidence.find((e) => e.id === evidenceId);
  if (!item) return fail('not_found', 'Evidence item not found.');
  if (item.state !== 'active') return fail('not_active', 'Item is already scheduled for deletion.');
  const deleteAt = nowMs + DELETION_GRACE_DAYS * DAY_MS;
  const next = {
    ...state,
    evidence: state.evidence.map((e) =>
      e.id === evidenceId ? { ...e, state: 'pending_deletion', deleteAt } : e
    ),
    grants: state.grants.map((g) =>
      g.evidenceId === evidenceId && !g.revoked ? { ...g, revoked: true, revokedAt: nowMs } : g
    ),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    deleteAt,
    state: appendAuditEvent(next, 'deletion_requested', 'owner', evidenceId, {
      graceDays: DELETION_GRACE_DAYS,
      holdActive: Boolean(item.hold),
    }, nowMs),
  };
}

export function cancelEvidenceDeletion(state, evidenceId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const item = state.evidence.find((e) => e.id === evidenceId);
  if (!item) return fail('not_found', 'Evidence item not found.');
  if (item.state !== 'pending_deletion') return fail('not_pending', 'Item is not pending deletion.');
  const next = {
    ...state,
    evidence: state.evidence.map((e) =>
      e.id === evidenceId ? { ...e, state: 'active', deleteAt: null } : e
    ),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'deletion_cancelled', 'owner', evidenceId, {}, nowMs),
  };
}

/**
 * Permanently removes a non-held evidence item and its grants immediately.
 */
export function purgeEvidenceNow(state, evidenceId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const item = state.evidence.find((e) => e.id === evidenceId);
  if (!item) return fail('not_found', 'Evidence item not found.');
  if (item.hold) {
    return fail('legal_hold_active', 'Lift the active hold before permanently deleting this item.');
  }
  const next = {
    ...state,
    evidence: state.evidence.filter((e) => e.id !== evidenceId),
    grants: state.grants.filter((g) => g.evidenceId !== evidenceId),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'evidence_purged', 'owner', evidenceId, { mode: 'manual_now' }, nowMs),
  };
}

/**
 * Sweeps expired retention windows and completed deletion grace periods.
 * Items with an active hold are preserved and counted in `heldCount`.
 */
export function runRetentionSweep(state, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const kept = [];
  const removedIds = new Set();
  let heldCount = 0;
  let expiredCount = 0;
  let scheduledDeletedCount = 0;

  for (const item of state.evidence) {
    const isGraceDue = item.state === 'pending_deletion' && item.deleteAt !== null && nowMs >= item.deleteAt;
    const isRetentionExpired = item.state === 'active' && nowMs >= item.retentionUntil;
    if (isGraceDue || isRetentionExpired) {
      if (item.hold) {
        heldCount += 1;
        kept.push(item);
      } else {
        removedIds.add(item.id);
        if (isGraceDue) scheduledDeletedCount += 1;
        else expiredCount += 1;
      }
    } else {
      kept.push(item);
    }
  }

  let next = {
    ...state,
    evidence: kept,
    grants: state.grants.filter((g) => !removedIds.has(g.evidenceId)),
    lastSweepAt: nowMs,
    updatedAt: nowMs,
  };

  next = appendAuditEvent(next, 'retention_sweep', 'owner', 'vault', {
    removed: removedIds.size,
    expired: expiredCount,
    scheduledDeleted: scheduledDeletedCount,
    heldSkipped: heldCount,
  }, nowMs);

  return {
    ok: true,
    removedCount: removedIds.size,
    expiredCount,
    scheduledDeletedCount,
    heldCount,
    state: next,
  };
}

/**
 * Creates a bounded local read-only review grant for one evidence item.
 * Demonstrates access boundaries locally without uploading or implying external live sharing.
 */
export function createReviewGrant(state, input = {}, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const item = state.evidence.find((e) => e.id === input.evidenceId);
  if (!item) return fail('not_found', 'Evidence item not found.');
  if (item.state !== 'active') return fail('not_active', 'Cannot create a grant for an item pending deletion.');

  const reviewerLabel = sanitizeText(input.reviewerLabel, 60);
  if (reviewerLabel.length < 2) {
    return fail('invalid_reviewer', 'Enter a short reviewer role or alias (at least 2 characters, no email/phone).');
  }
  const sensitiveHits = detectSensitiveData(reviewerLabel);
  if (sensitiveHits.length > 0) {
    return fail('sensitive_data_detected', 'Use an alias (e.g., "Legal Aid Desk"), not personal email/phone/ID.');
  }

  const purpose = GRANT_PURPOSES.some((p) => p.id === input.purpose) ? input.purpose : null;
  if (!purpose) return fail('invalid_purpose', 'Select a valid grant purpose.');

  const ttlHours = Number(input.ttlHours);
  if (!Number.isInteger(ttlHours) || ttlHours < 1 || ttlHours > MAX_GRANT_TTL_HOURS) {
    return fail('invalid_ttl', `Grant lifetime must be between 1 and ${MAX_GRANT_TTL_HOURS} hours.`);
  }

  const maxReads = Number(input.maxReads);
  if (!Number.isInteger(maxReads) || maxReads < 1 || maxReads > MAX_GRANT_READS) {
    return fail('invalid_max_reads', `Read budget must be between 1 and ${MAX_GRANT_READS}.`);
  }

  const { id, seqCounter } = nextStateId(state, 'grant', nowMs);
  const grant = {
    id,
    evidenceId: item.id,
    reviewerLabel,
    purpose,
    scope: 'view_redacted_metadata',
    createdAt: nowMs,
    expiresAt: nowMs + ttlHours * HOUR_MS,
    readsLeft: maxReads,
    maxReads,
    revoked: false,
    revokedAt: null,
  };

  const next = {
    ...state,
    seqCounter,
    grants: [grant, ...state.grants],
    updatedAt: nowMs,
  };
  return {
    ok: true,
    grant,
    state: appendAuditEvent(next, 'grant_created', 'owner', id, {
      purpose,
      ttlHours,
      maxReads,
    }, nowMs),
  };
}

export function revokeReviewGrant(state, grantId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const grant = state.grants.find((g) => g.id === grantId);
  if (!grant) return fail('not_found', 'Review grant not found.');
  if (grant.revoked) return fail('already_revoked', 'This grant has already been revoked.');
  const next = {
    ...state,
    grants: state.grants.map((g) => (g.id === grantId ? { ...g, revoked: true, revokedAt: nowMs } : g)),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'grant_revoked', 'owner', grantId, {}, nowMs),
  };
}

/**
 * Evaluates a local read-only reviewer access check against grant boundaries.
 */
export function readEvidenceWithGrant(state, grantId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  const grant = state.grants.find((g) => g.id === grantId);
  if (!grant) {
    return fail('grant_not_found', 'No matching review grant exists.');
  }
  const denyAndLog = (error, message) => ({
    ok: false,
    error,
    message,
    state: appendAuditEvent(state, 'access_denied', 'reviewer', grantId, { reason: error }, nowMs),
  });

  if (grant.revoked) return denyAndLog('grant_revoked', 'Access denied: this grant was revoked by the owner.');
  if (nowMs >= grant.expiresAt) return denyAndLog('grant_expired', 'Access denied: this grant has expired.');
  if (grant.readsLeft < 1) return denyAndLog('grant_exhausted', 'Access denied: no remaining views left on this grant.');

  const item = state.evidence.find((e) => e.id === grant.evidenceId);
  if (!item || item.state !== 'active') {
    return denyAndLog('item_unavailable', 'Access denied: the evidence item is no longer active.');
  }

  const next = {
    ...state,
    grants: state.grants.map((g) => (g.id === grantId ? { ...g, readsLeft: g.readsLeft - 1 } : g)),
    updatedAt: nowMs,
  };
  const redactedView = {
    id: item.id,
    label: scrubSensitiveText(item.label),
    note: scrubSensitiveText(item.note),
    mimeType: item.mimeType,
    sizeBytes: item.sizeBytes,
    sha256: item.sha256,
    metadataOnly: true,
    readsLeftAfter: grant.readsLeft - 1,
    scope: grant.scope,
  };
  return {
    ok: true,
    view: redactedView,
    state: appendAuditEvent(next, 'grant_read', 'reviewer', grantId, {
      readsLeft: grant.readsLeft - 1,
    }, nowMs),
  };
}

/**
 * Adds a dated follow-up milestone entry to a complaint case.
 */
export function addFollowUp(state, input = {}, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (state.followUps.length >= MAX_FOLLOW_UPS) {
    return fail('followup_limit_reached', `Maximum of ${MAX_FOLLOW_UPS} follow-up entries reached.`);
  }
  if (!state.cases.some((c) => c.id === input.caseId)) {
    return fail('case_not_found', 'Select an existing complaint case.');
  }
  const eventType = FOLLOW_UP_EVENT_TYPES.some((t) => t.id === input.eventType) ? input.eventType : null;
  if (!eventType) return fail('invalid_event_type', 'Select a valid follow-up event type.');

  const eventDate = sanitizeText(input.eventDate, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    return fail('invalid_date', 'Provide a valid event date in YYYY-MM-DD format.');
  }
  const nextDueDate = sanitizeText(input.nextDueDate, 10);
  if (nextDueDate && !/^\d{4}-\d{2}-\d{2}$/.test(nextDueDate)) {
    return fail('invalid_next_date', 'Provide a valid next reminder date in YYYY-MM-DD format.');
  }

  const rawNote = sanitizeText(input.note, 300);
  if (rawNote.length < 4) {
    return fail('invalid_note', 'Enter a brief follow-up note (at least 4 characters).');
  }
  const sensitiveHits = detectSensitiveData(rawNote);
  if (sensitiveHits.length > 0 && !input.autoRedact) {
    return fail(
      'sensitive_data_detected',
      `Remove sensitive details (${sensitiveHits.map((h) => h.label).join(', ')}) or enable auto-redaction.`,
      { sensitiveHits }
    );
  }

  const { id, seqCounter } = nextStateId(state, 'fu', nowMs);
  const entry = {
    id,
    caseId: input.caseId,
    eventType,
    eventDate,
    nextDueDate: nextDueDate || null,
    note: sensitiveHits.length > 0 ? scrubSensitiveText(rawNote) : rawNote,
    sourceLabel: 'Manual entry (not synced with official portal)',
    redactedOnSave: sensitiveHits.length > 0,
    createdAt: nowMs,
  };
  const next = {
    ...state,
    seqCounter,
    followUps: [entry, ...state.followUps],
    updatedAt: nowMs,
  };
  return {
    ok: true,
    entry,
    state: appendAuditEvent(next, 'followup_added', 'owner', id, { eventType }, nowMs),
  };
}

export function deleteFollowUp(state, followUpId, nowMs = Date.now()) {
  const consentErr = requireConsent(state);
  if (consentErr) return consentErr;
  if (!state.followUps.some((f) => f.id === followUpId)) {
    return fail('not_found', 'Follow-up entry not found.');
  }
  const next = {
    ...state,
    followUps: state.followUps.filter((f) => f.id !== followUpId),
    updatedAt: nowMs,
  };
  return {
    ok: true,
    state: appendAuditEvent(next, 'followup_deleted', 'owner', followUpId, {}, nowMs),
  };
}

/**
 * Verifies the SHA-256 hash chain integrity of the local activity log.
 */
export function verifyVaultAuditLog(state) {
  const log = Array.isArray(state?.auditLog) ? state.auditLog : [];
  if (log.length === 0) return { ok: true, brokenAt: null, count: 0 };
  const result = verifyLogChain(log.map((entry) => ({
    ...entry,
  })));
  return { ...result, count: log.length };
}

/**
 * Builds a sanitized, redacted JSON export suitable for offline backup or printing.
 * Raw identifiers, unredacted notes, and file bytes are excluded.
 */
export function buildSafeExport(state, nowMs = Date.now()) {
  const chain = verifyVaultAuditLog(state);
  const cases = (state.cases || []).map((c) => {
    const routing = resolveRouting({ jurisdiction: c.jurisdiction, category: c.category });
    return {
      id: c.id,
      title: scrubSensitiveText(c.title),
      referenceSuffix: scrubSensitiveText(c.referenceSuffix),
      jurisdiction: routing.jurisdiction.label,
      category: routing.category.label,
      summary: scrubSensitiveText(c.summary),
      filedDate: c.filedDate,
      trackingMode: 'manual_local_only',
      retentionUntil: new Date(c.retentionUntil).toISOString(),
      officialSources: routing.sources.map((s) => ({
        title: s.sourceTitle,
        url: s.officialUrl,
        status: s.effectiveStatus,
        lastVerifiedDate: s.lastVerifiedDate,
      })),
    };
  });

  const evidence = (state.evidence || []).map((e) => ({
    id: e.id,
    caseId: e.caseId,
    label: scrubSensitiveText(e.label),
    note: scrubSensitiveText(e.note),
    fileName: e.fileName,
    mimeType: e.mimeType,
    sizeBytes: e.sizeBytes,
    sha256: e.sha256,
    metadataOnly: true,
    state: e.state,
    holdActive: Boolean(e.hold),
    retentionUntil: new Date(e.retentionUntil).toISOString(),
  }));

  const followUps = (state.followUps || []).map((f) => ({
    id: f.id,
    caseId: f.caseId,
    eventType: f.eventType,
    eventDate: f.eventDate,
    nextDueDate: f.nextDueDate,
    note: scrubSensitiveText(f.note),
    sourceLabel: f.sourceLabel,
  }));

  return {
    schemaVersion: VAULT_SCHEMA_VERSION,
    exportedAt: new Date(nowMs).toISOString(),
    disclaimer: INDEPENDENCE_DISCLAIMER,
    liveStatusIncluded: false,
    auditChainIntegrity: chain,
    summaryCounts: {
      cases: cases.length,
      evidenceItems: evidence.length,
      followUps: followUps.length,
      activeGrants: (state.grants || []).filter((g) => !g.revoked && g.expiresAt > nowMs && g.readsLeft > 0).length,
    },
    cases,
    evidence,
    followUps,
  };
}
