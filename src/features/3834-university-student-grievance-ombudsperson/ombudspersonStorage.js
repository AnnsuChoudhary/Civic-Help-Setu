/**
 * Privacy-by-default, consent-gated local storage for confidential chronology,
 * private evidence index, acknowledgement tracker, and progress checklist for Issue #3834:
 * Public University Student Grievance Ombudsperson Escalation Tracker.
 *
 * - Default mode is memory-only (`consentGranted: false`: zero writes to localStorage).
 * - With explicit device-local consent, persists strictly via `safeStorageWrite`
 *   under allowlisted key `chs_university_grievance_tracker_v1`.
 * - Rejects OTPs, passwords, Aadhaar/APAAR, PAN, full roll/enrolment numbers,
 *   phone/email, bank/IFSC, raw files, and outcome/legal advice prompts.
 * - Re-importing a draft against a newer authority/service revision clears
 *   checklist ticks so the student re-verifies against the updated circular.
 */

import { safeStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../../utils/safeContent.js';
import {
  ACKNOWLEDGEMENT_STAGES,
  ACKNOWLEDGEMENT_STATUSES,
  CHRONOLOGY_STAGES,
  EVIDENCE_ITEM_STATUSES,
  EVIDENCE_ITEM_TYPES,
  INSTITUTION_TYPES,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  SERVICE_CATEGORIES,
  WORKFLOW_SCHEMA_VERSION,
  detectOutcomeOrLegalAdvicePrompt,
  isRealDate,
  scanSensitiveStudentInput,
} from './ombudspersonModel.js';

export const UNIVERSITY_GRIEVANCE_STORAGE_KEY = 'chs_university_grievance_tracker_v1';

export function createInitialTrackerProgress(authority = null, service = null) {
  return {
    schemaVersion: WORKFLOW_SCHEMA_VERSION,
    consentGranted: false,
    authorityId: authority?.id || '',
    authorityRevision: authority?.revision || 1,
    serviceId: service?.id || '',
    serviceRevision: service?.revision || 1,
    effectiveFrom: service?.effectiveFrom || authority?.effectiveFrom || '',
    jurisdictionLabel: service?.jurisdictionLabel || authority?.jurisdictionLabel || 'National',
    schemeYear: service?.schemeYear || authority?.schemeYear || '2026-27',
    institutionType: 'state_public_university',
    serviceCategory: service?.serviceCategory || 'sgrc_institution_grievance',
    stage: 'identify_university_type_and_jurisdiction',
    status: 'not_started',
    completedChecklistIds: [],
    chronology: [],
    evidenceIndex: [],
    acknowledgements: [],
    notes: '',
    updatedAt: '',
  };
}

function getStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function sanitizeChronologyList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((c) => c && typeof c === 'object' && !Array.isArray(c))
    .slice(0, 50)
    .map((c) => ({
      id: sanitizePlainText(String(c.id || ''), { max: 40, multiline: false }),
      eventDate: isRealDate(c.eventDate) ? c.eventDate.trim() : '',
      stage: CHRONOLOGY_STAGES.includes(c.stage) ? c.stage : 'institution_sgrc',
      actorOrOffice: sanitizePlainText(String(c.actorOrOffice || ''), { max: 120, multiline: false }),
      factualSummary: sanitizePlainText(String(c.factualSummary || ''), { max: 320, multiline: true }),
      evidenceRefLabel: sanitizePlainText(String(c.evidenceRefLabel || ''), { max: 60, multiline: false }),
      confidentialityMode: 'private_local_only',
      recordedAt: sanitizePlainText(String(c.recordedAt || ''), { max: 40, multiline: false }),
    }))
    .filter((c) => c.id && c.eventDate && c.factualSummary)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));
}

function sanitizeEvidenceList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e) => e && typeof e === 'object' && !Array.isArray(e))
    .slice(0, 50)
    .map((e) => ({
      id: sanitizePlainText(String(e.id || ''), { max: 40, multiline: false }),
      itemType: EVIDENCE_ITEM_TYPES.includes(e.itemType) ? e.itemType : 'sgrc_complaint_copy',
      title: sanitizePlainText(String(e.title || ''), { max: 140, multiline: false }),
      evidenceDate: isRealDate(e.evidenceDate) ? e.evidenceDate.trim() : '',
      channelUsed: sanitizePlainText(String(e.channelUsed || ''), { max: 100, multiline: false }),
      maskedReferenceLabel: sanitizePlainText(String(e.maskedReferenceLabel || ''), {
        max: 60,
        multiline: false,
      }),
      physicalStorageHint: sanitizePlainText(String(e.physicalStorageHint || ''), {
        max: 120,
        multiline: false,
      }),
      status: EVIDENCE_ITEM_STATUSES.includes(e.status) ? e.status : 'prepared_offline',
      recordedAt: sanitizePlainText(String(e.recordedAt || ''), { max: 40, multiline: false }),
    }))
    .filter((e) => e.id && e.title && e.evidenceDate);
}

function sanitizeAcknowledgementList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((a) => a && typeof a === 'object' && !Array.isArray(a))
    .slice(0, 30)
    .map((a) => ({
      id: sanitizePlainText(String(a.id || ''), { max: 40, multiline: false }),
      stage: ACKNOWLEDGEMENT_STAGES.includes(a.stage) ? a.stage : 'institution_sgrc',
      authorityOrOfficeName: sanitizePlainText(String(a.authorityOrOfficeName || ''), { max: 140, multiline: false }),
      schemeYear: sanitizePlainText(String(a.schemeYear || '2026-27'), { max: 20, multiline: false }),
      jurisdictionLabel: sanitizePlainText(String(a.jurisdictionLabel || 'National'), { max: 100, multiline: false }),
      submittedDate: isRealDate(a.submittedDate) ? a.submittedDate.trim() : '',
      acknowledgementDate: isRealDate(a.acknowledgementDate) ? a.acknowledgementDate.trim() : '',
      maskedDocketLabel: sanitizePlainText(String(a.maskedDocketLabel || 'PENDING'), { max: 60, multiline: false }),
      status: ACKNOWLEDGEMENT_STATUSES.includes(a.status) ? a.status : 'pending_receipt',
      statutoryReferenceDays: Number.isInteger(a.statutoryReferenceDays) && a.statutoryReferenceDays > 0 ? a.statutoryReferenceDays : 21,
      recordedAt: sanitizePlainText(String(a.recordedAt || ''), { max: 40, multiline: false }),
    }))
    .filter((a) => a.id && a.authorityOrOfficeName && a.submittedDate);
}

function sanitizeProgress(raw, fallbackAuthority = null, fallbackService = null) {
  const base = createInitialTrackerProgress(fallbackAuthority, fallbackService);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const completedChecklistIds = Array.isArray(raw.completedChecklistIds)
    ? raw.completedChecklistIds.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 40)
    : [];
  return {
    schemaVersion: WORKFLOW_SCHEMA_VERSION,
    consentGranted: raw.consentGranted === true,
    authorityId: sanitizePlainText(String(raw.authorityId || base.authorityId), { max: 120, multiline: false }),
    authorityRevision: Number.isInteger(raw.authorityRevision) && raw.authorityRevision > 0 ? raw.authorityRevision : 1,
    serviceId: sanitizePlainText(String(raw.serviceId || base.serviceId), { max: 120, multiline: false }),
    serviceRevision: Number.isInteger(raw.serviceRevision) && raw.serviceRevision > 0 ? raw.serviceRevision : 1,
    effectiveFrom: sanitizePlainText(String(raw.effectiveFrom || base.effectiveFrom), { max: 20, multiline: false }),
    jurisdictionLabel: sanitizePlainText(String(raw.jurisdictionLabel || base.jurisdictionLabel), { max: 120, multiline: false }),
    schemeYear: sanitizePlainText(String(raw.schemeYear || base.schemeYear), { max: 20, multiline: false }),
    institutionType: INSTITUTION_TYPES.includes(raw.institutionType) ? raw.institutionType : base.institutionType,
    serviceCategory: SERVICE_CATEGORIES.includes(raw.serviceCategory) ? raw.serviceCategory : base.serviceCategory,
    stage: JOURNEY_STAGES.includes(raw.stage) ? raw.stage : base.stage,
    status: PROGRESS_STATUSES.includes(raw.status) ? raw.status : base.status,
    completedChecklistIds,
    chronology: sanitizeChronologyList(raw.chronology),
    evidenceIndex: sanitizeEvidenceList(raw.evidenceIndex),
    acknowledgements: sanitizeAcknowledgementList(raw.acknowledgements),
    notes: sanitizePlainText(String(raw.notes || ''), { max: 500, multiline: true }),
    updatedAt: sanitizePlainText(String(raw.updatedAt || ''), { max: 40, multiline: false }),
  };
}

export function loadTrackerProgress(authority = null, service = null, storage = getStorage()) {
  const initial = createInitialTrackerProgress(authority, service);
  if (!storage || typeof storage.getItem !== 'function') return initial;
  try {
    const rawText = storage.getItem(UNIVERSITY_GRIEVANCE_STORAGE_KEY);
    if (!rawText) return initial;
    const parsed = JSON.parse(rawText);
    const scan = scanSensitiveStudentInput(parsed);
    if (!scan.safe) return initial;
    const hydrated = sanitizeProgress(parsed, authority, service);
    if (!hydrated.consentGranted) return initial;
    return hydrated;
  } catch {
    return initial;
  }
}

export function saveTrackerProgress(progress, storage = getStorage(), now = new Date()) {
  const sanitized = sanitizeProgress(progress);
  const scan = scanSensitiveStudentInput(sanitized);
  if (!scan.safe) {
    return { saved: false, persisted: false, error: scan.message, progress: sanitized };
  }
  const adviceScan = detectOutcomeOrLegalAdvicePrompt(sanitized.notes);
  if (adviceScan.refused) {
    return { saved: false, persisted: false, error: adviceScan.notice, progress: sanitized };
  }

  const next = {
    ...sanitized,
    updatedAt: (now instanceof Date ? now : new Date(now)).toISOString(),
  };

  if (!next.consentGranted) {
    purgeTrackerProgress(storage);
    return { saved: true, persisted: false, progress: next };
  }

  if (!storage) {
    return { saved: false, persisted: false, error: 'Browser storage unavailable.', progress: next };
  }

  const ok = safeStorageWrite(UNIVERSITY_GRIEVANCE_STORAGE_KEY, next, storage);
  return {
    saved: ok,
    persisted: ok,
    error: ok ? '' : 'Storage guard rejected persistence payload.',
    progress: next,
  };
}

export function purgeTrackerProgress(storage = getStorage()) {
  if (!storage || typeof storage.removeItem !== 'function') return false;
  try {
    storage.removeItem(UNIVERSITY_GRIEVANCE_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportTrackerDraftJson(progress) {
  const sanitized = sanitizeProgress(progress);
  return JSON.stringify(
    {
      schemaVersion: WORKFLOW_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Contains non-identifying university grievance workflow notes, confidential chronology metadata, evidence index, and acknowledgement tracking only.',
      progress: sanitized,
    },
    null,
    2
  );
}

export function importTrackerDraftJson(jsonText, activeAuthority = null, activeService = null) {
  try {
    const parsed = JSON.parse(String(jsonText || ''));
    const candidate = parsed?.progress || parsed;
    const scan = scanSensitiveStudentInput(candidate);
    if (!scan.safe) {
      return { ok: false, error: scan.message };
    }
    const sanitized = sanitizeProgress(candidate, activeAuthority, activeService);
    const authorityChanged =
      Boolean(activeAuthority?.revision) &&
      sanitized.authorityId === activeAuthority.id &&
      sanitized.authorityRevision !== activeAuthority.revision;
    const serviceChanged =
      Boolean(activeService?.revision) &&
      sanitized.serviceId === activeService.id &&
      sanitized.serviceRevision !== activeService.revision;

    if (authorityChanged || serviceChanged) {
      return {
        ok: true,
        revisionReset: true,
        warning: 'Official notice revision changed since this draft was exported. Checklist ticks were reset for re-verification.',
        progress: {
          ...sanitized,
          authorityRevision: activeAuthority?.revision || sanitized.authorityRevision,
          serviceRevision: activeService?.revision || sanitized.serviceRevision,
          completedChecklistIds: [],
        },
      };
    }

    return { ok: true, revisionReset: false, warning: '', progress: sanitized };
  } catch {
    return { ok: false, error: 'Invalid JSON draft file.' };
  }
}
