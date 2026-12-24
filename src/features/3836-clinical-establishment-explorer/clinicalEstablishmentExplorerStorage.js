/**
 * Privacy-by-default, consent-gated local progress storage and sanitized JSON draft
 * export/import for Issue #3836: Clinical Establishment Registration and Public
 * Facility Disclosure Explorer.
 *
 * - Default mode is memory-only (nothing persisted unless explicit device-local consent is given).
 * - When local consent is enabled, writes strictly through `safeStorageWrite` under allowlisted
 *   key `chs_clinical_establishment_explorer_v1`.
 * - Rejects OTPs, passwords, Aadhaar, ABHA, PAN, phone, email, patient diagnoses, and clinical prompts.
 * - Restoring a draft against a changed official facility revision resets checklist ticks for re-verification.
 */

import { safeStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../../utils/safeContent.js';
import {
  EXPLORER_SCHEMA_VERSION,
  JOURNEY_STAGES,
  PROGRESS_STATUSES,
  detectClinicalOrQualityPrompt,
  scanSensitiveEstablishmentInput,
} from './clinicalEstablishmentExplorerModel.js';

export const CLINICAL_EXPLORER_STORAGE_KEY = 'chs_clinical_establishment_explorer_v1';

export function createInitialProgress(facility = null) {
  return {
    schemaVersion: EXPLORER_SCHEMA_VERSION,
    consentGranted: false,
    facilityId: facility?.id || '',
    facilityRevision: facility?.revision || 1,
    effectiveFrom: facility?.effectiveFrom || '',
    jurisdictionLabel: facility?.jurisdictionLabel || '',
    stage: 'identify_applicable_act',
    status: 'not_started',
    completedChecklistIds: [],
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

function sanitizeProgress(raw, fallbackFacility = null) {
  const base = createInitialProgress(fallbackFacility);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const completedChecklistIds = Array.isArray(raw.completedChecklistIds)
    ? raw.completedChecklistIds.filter((id) => typeof id === 'string' && id.length <= 80).slice(0, 30)
    : [];
  return {
    schemaVersion: EXPLORER_SCHEMA_VERSION,
    consentGranted: raw.consentGranted === true,
    facilityId: sanitizePlainText(String(raw.facilityId || base.facilityId), { max: 120, multiline: false }),
    facilityRevision: Number.isInteger(raw.facilityRevision) && raw.facilityRevision > 0 ? raw.facilityRevision : 1,
    effectiveFrom: sanitizePlainText(String(raw.effectiveFrom || ''), { max: 20, multiline: false }),
    jurisdictionLabel: sanitizePlainText(String(raw.jurisdictionLabel || base.jurisdictionLabel), {
      max: 160,
      multiline: false,
    }),
    stage: JOURNEY_STAGES.includes(raw.stage) ? raw.stage : 'identify_applicable_act',
    status: PROGRESS_STATUSES.includes(raw.status) ? raw.status : 'not_started',
    completedChecklistIds,
    notes: sanitizePlainText(String(raw.notes || ''), { max: 800, multiline: true }),
    updatedAt: sanitizePlainText(String(raw.updatedAt || ''), { max: 40, multiline: false }),
  };
}

export function readClinicalExplorerProgress(storage = getStorage()) {
  if (!storage) return createInitialProgress();
  const raw = storage.getItem(CLINICAL_EXPLORER_STORAGE_KEY);
  if (!raw) return createInitialProgress();
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved local clinical establishment explorer progress is corrupted.');
  }
  return sanitizeProgress(parsed);
}

export function saveClinicalExplorerProgress(entry, storage = getStorage()) {
  if (!storage) throw new Error('Browser storage is unavailable.');
  const sensitive = scanSensitiveEstablishmentInput(entry);
  if (!sensitive.safe) throw new Error(sensitive.message);
  const clinical = detectClinicalOrQualityPrompt(entry);
  if (clinical.refused) throw new Error(clinical.notice);

  const sanitized = {
    ...sanitizeProgress(entry),
    updatedAt: new Date().toISOString(),
  };

  if (!sanitized.consentGranted) {
    storage.removeItem(CLINICAL_EXPLORER_STORAGE_KEY);
    return createInitialProgress();
  }

  const ok = safeStorageWrite(CLINICAL_EXPLORER_STORAGE_KEY, sanitized, storage);
  if (!ok) {
    throw new Error('Storage guard rejected saving progress. Remove any sensitive identifiers.');
  }
  return sanitized;
}

export function deleteClinicalExplorerProgress(storage = getStorage()) {
  if (!storage) return;
  storage.removeItem(CLINICAL_EXPLORER_STORAGE_KEY);
}

export function exportEstablishmentDraftJson(progress, facility = null) {
  const safe = sanitizeProgress(progress, facility);
  return JSON.stringify(
    {
      schemaVersion: EXPLORER_SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Sanitized local-only clinical establishment disclosure draft. Contains zero OTPs, passwords, Aadhaar, ABHA, PAN, or patient records.',
      progress: {
        ...safe,
        consentGranted: false,
      },
    },
    null,
    2
  );
}

export function importEstablishmentDraftJson(rawJson, currentFacility = null) {
  let parsed;
  try {
    parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
  } catch {
    throw new Error('Invalid JSON draft file.');
  }
  if (!isObjectPayload(parsed) || !isObjectPayload(parsed.progress)) {
    throw new Error('Draft JSON is missing a valid progress block.');
  }
  const sensitive = scanSensitiveEstablishmentInput(parsed.progress);
  if (!sensitive.safe) {
    throw new Error(sensitive.message);
  }
  const clinical = detectClinicalOrQualityPrompt(parsed.progress);
  if (clinical.refused) {
    throw new Error(clinical.notice);
  }

  const next = sanitizeProgress(parsed.progress, currentFacility);
  const sourceChanged = Boolean(
    currentFacility &&
      ((next.facilityId && next.facilityId !== currentFacility.id) ||
        next.facilityRevision !== currentFacility.revision)
  );

  return {
    progress: sourceChanged
      ? {
          ...next,
          facilityId: currentFacility.id,
          facilityRevision: currentFacility.revision,
          effectiveFrom: currentFacility.effectiveFrom,
          jurisdictionLabel: currentFacility.jurisdictionLabel || next.jurisdictionLabel,
          completedChecklistIds: [],
          status: 'in_progress',
        }
      : next,
    sourceChanged,
  };
}

function isObjectPayload(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}
