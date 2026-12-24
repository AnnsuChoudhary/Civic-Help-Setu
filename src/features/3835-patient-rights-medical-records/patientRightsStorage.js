/**
 * Privacy-by-default, consent-gated local progress + private evidence index storage
 * and sanitized JSON draft export/import for Issue #3835:
 * Public Hospital Patient Rights and Medical Record Access Request Workflow.
 *
 * - Default mode is memory-only (`consentGranted: false`: nothing written to localStorage).
 * - When explicit device-local consent is enabled, persists strictly via `safeStorageWrite`
 *   under allowlisted key `chs_patient_rights_records_v1`.
 * - Rejects OTPs, passwords, Aadhaar, ABHA, PAN, UHID/MRN, diagnoses, phone/email, raw files,
 *   and clinical/legal advice prompts.
 * - Re-importing a draft against a changed authority/service revision resets checklist ticks
 *   for explicit re-verification against the updated circular.
 */

import { safeStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../../utils/safeContent.js';
import {
  EVIDENCE_ITEM_STATUSES,
  EVIDENCE_ITEM_TYPES,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  WORKFLOW_SCHEMA_VERSION,
  detectClinicalOrLegalAdvicePrompt,
  isRealDate,
  scanSensitivePatientInput,
} from './patientRightsModel.js';

export const PATIENT_RIGHTS_STORAGE_KEY = 'chs_patient_rights_records_v1';

export function createInitialWorkflowProgress(authority = null, service = null) {
  return {
    schemaVersion: WORKFLOW_SCHEMA_VERSION,
    consentGranted: false,
    authorityId: authority?.id || '',
    authorityRevision: authority?.revision || 1,
    serviceId: service?.id || '',
    serviceRevision: service?.revision || 1,
    effectiveFrom: service?.effectiveFrom || authority?.effectiveFrom || '',
    jurisdictionLabel: service?.jurisdictionLabel || authority?.jurisdictionLabel || '',
    stage: 'identify_jurisdiction_and_channel',
    status: 'not_started',
    completedChecklistIds: [],
    evidenceIndex: [],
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

function sanitizeEvidenceList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e) => e && typeof e === 'object' && !Array.isArray(e))
    .slice(0, 40)
    .map((e) => ({
      id: sanitizePlainText(String(e.id || ''), { max: 40, multiline: false }),
      itemType: EVIDENCE_ITEM_TYPES.includes(e.itemType) ? e.itemType : 'written_request_copy',
      title: sanitizePlainText(String(e.title || ''), { max: 140, multiline: false }),
      requestDate: isRealDate(e.requestDate) ? e.requestDate.trim() : '',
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
    .filter((e) => e.id && e.title && e.requestDate);
}

function sanitizeProgress(raw, fallbackAuthority = null, fallbackService = null) {
  const base = createInitialWorkflowProgress(fallbackAuthority, fallbackService);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const completedChecklistIds = Array.isArray(raw.completedChecklistIds)
    ? raw.completedChecklistIds.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 30)
    : [];
  return {
    schemaVersion: WORKFLOW_SCHEMA_VERSION,
    consentGranted: raw.consentGranted === true,
    authorityId: sanitizePlainText(String(raw.authorityId || base.authorityId), { max: 120, multiline: false }),
    authorityRevision: Number.isInteger(raw.authorityRevision) && raw.authorityRevision > 0 ? raw.authorityRevision : 1,
    serviceId: sanitizePlainText(String(raw.serviceId || base.serviceId), { max: 120, multiline: false }),
    serviceRevision: Number.isInteger(raw.serviceRevision) && raw.serviceRevision > 0 ? raw.serviceRevision : 1,
    effectiveFrom: sanitizePlainText(String(raw.effectiveFrom || ''), { max: 20, multiline: false }),
    jurisdictionLabel: sanitizePlainText(String(raw.jurisdictionLabel || base.jurisdictionLabel), {
      max: 160,
      multiline: false,
    }),
    stage: JOURNEY_STAGES.includes(raw.stage) ? raw.stage : 'identify_jurisdiction_and_channel',
    status: PROGRESS_STATUSES.includes(raw.status) ? raw.status : 'not_started',
    completedChecklistIds,
    evidenceIndex: sanitizeEvidenceList(raw.evidenceIndex),
    notes: sanitizePlainText(String(raw.notes || ''), { max: 800, multiline: true }),
    updatedAt: sanitizePlainText(String(raw.updatedAt || ''), { max: 40, multiline: false }),
  };
}

export function readPatientRightsProgress(storage = getStorage()) {
  if (!storage) return createInitialWorkflowProgress();
  const raw = storage.getItem(PATIENT_RIGHTS_STORAGE_KEY);
  if (!raw) return createInitialWorkflowProgress();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved local patient-rights workflow progress is corrupted.');
  }
  return sanitizeProgress(parsed);
}

export function savePatientRightsProgress(entry, storage = getStorage()) {
  if (!storage) throw new Error('Browser storage is unavailable.');
  const sensitive = scanSensitivePatientInput(entry);
  if (!sensitive.safe) throw new Error(sensitive.message);
  const advice = detectClinicalOrLegalAdvicePrompt(entry);
  if (advice.refused) throw new Error(advice.notice);

  const sanitized = {
    ...sanitizeProgress(entry),
    updatedAt: new Date().toISOString(),
  };

  if (!sanitized.consentGranted) {
    storage.removeItem(PATIENT_RIGHTS_STORAGE_KEY);
    return createInitialWorkflowProgress();
  }

  const ok = safeStorageWrite(PATIENT_RIGHTS_STORAGE_KEY, sanitized, storage);
  if (!ok) {
    throw new Error('Storage guard rejected saving progress. Remove any sensitive identifiers.');
  }
  return sanitized;
}

export function deletePatientRightsProgress(storage = getStorage()) {
  if (!storage) return;
  storage.removeItem(PATIENT_RIGHTS_STORAGE_KEY);
}

export function exportPatientRightsDraftJson(progress, authority = null, service = null) {
  const safe = sanitizeProgress(progress, authority, service);
  return JSON.stringify(
    {
      schemaVersion: WORKFLOW_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Sanitized local-only patient rights & private evidence index draft. Contains zero OTPs, passwords, Aadhaar, ABHA, UHID/MRN, diagnoses, or raw files.',
      draft: safe,
    },
    null,
    2
  );
}

export function importPatientRightsDraftJson(rawText, { activeAuthority = null, activeService = null } = {}) {
  let parsed;
  try {
    parsed = JSON.parse(String(rawText || ''));
  } catch {
    throw new Error('Invalid JSON draft file.');
  }
  const candidate = parsed?.draft || parsed;
  const sensitive = scanSensitivePatientInput(candidate);
  if (!sensitive.safe) throw new Error(sensitive.message);
  const advice = detectClinicalOrLegalAdvicePrompt(candidate);
  if (advice.refused) throw new Error(advice.notice);

  const restored = sanitizeProgress(candidate, activeAuthority, activeService);
  const authorityMatched =
    activeAuthority &&
    (restored.authorityId === activeAuthority.id || restored.authorityId === activeAuthority.corrects);
  const authorityChanged =
    Boolean(authorityMatched) &&
    (restored.authorityId !== activeAuthority.id || restored.authorityRevision !== activeAuthority.revision);

  const serviceMatched =
    activeService &&
    (restored.serviceId === activeService.id || restored.serviceId === activeService.corrects);
  const serviceChanged =
    Boolean(serviceMatched) &&
    (restored.serviceId !== activeService.id || restored.serviceRevision !== activeService.revision);

  const revisionChanged = Boolean(authorityChanged || serviceChanged);

  return {
    progress: {
      ...restored,
      authorityId: authorityMatched ? activeAuthority.id : restored.authorityId,
      authorityRevision: activeAuthority?.revision || restored.authorityRevision,
      serviceId: serviceMatched ? activeService.id : restored.serviceId,
      serviceRevision: activeService?.revision || restored.serviceRevision,
      completedChecklistIds: revisionChanged ? [] : restored.completedChecklistIds,
    },
    revisionChanged,
    message: revisionChanged
      ? 'Restored draft matched an updated official notice revision; checklist ticks were reset for re-verification.'
      : 'Sanitized workflow draft and private evidence index restored into memory.',
  };
}
