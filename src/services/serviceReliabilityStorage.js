/**
 * Consent-gated, leak-guarded, versioned local storage for
 * Digital Public Service Reliability Quest (#3558).
 *
 * Guarantees:
 * - Zero writes until explicit player consent is granted.
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_service_reliability_quest_v1`.
 * - Every write passes through `safeStorageWrite` and `detectSensitiveInput`.
 * - Every read passes through `migrateProgressEnvelope` for safe data-version upgrades.
 * - Exposes per-level reset, full delete, and consent revocation purge controls.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  SCHEMA_VERSIONS,
  createEmptyProgressEnvelope,
  migrateProgressEnvelope,
} from './serviceReliabilitySchemas.js';
import { detectSensitiveInput } from './serviceReliabilityQuestService.js';

export const SERVICE_RELIABILITY_STORAGE_KEY = 'chs_service_reliability_quest_v1';

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Reads and migrates the progress envelope safely. Never throws on corrupt data.
 */
export function readProgressEnvelope(storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: true, migrated: false, migratedFrom: null, envelope: createEmptyProgressEnvelope(false) };
  }
  try {
    const raw = storage.getItem(SERVICE_RELIABILITY_STORAGE_KEY);
    if (!raw) {
      return { ok: true, migrated: false, migratedFrom: null, envelope: createEmptyProgressEnvelope(false) };
    }
    const parsed = JSON.parse(raw);
    const result = migrateProgressEnvelope(parsed);
    return result;
  } catch {
    return { ok: false, migrated: false, migratedFrom: null, reason: 'CORRUPT_JSON', envelope: createEmptyProgressEnvelope(false) };
  }
}

/**
 * Checks whether explicit learner consent is stored.
 */
export function hasStorageConsent(storage = getDefaultStorage()) {
  const { envelope } = readProgressEnvelope(storage);
  return envelope.consent === true;
}

/**
 * Explicitly grants local storage consent and initializes the allowlisted v1 envelope.
 */
export function grantStorageConsent(storage = getDefaultStorage()) {
  const { envelope } = readProgressEnvelope(storage);
  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSIONS.progress,
    consent: true,
    updatedAt: new Date().toISOString(),
    levels: envelope.levels || {},
  };
  return safeStorageWrite(SERVICE_RELIABILITY_STORAGE_KEY, nextEnvelope, storage);
}

/**
 * Saves one level's sanitized run state ONLY if explicit consent is granted and no sensitive input is detected.
 */
export function saveLevelProgress(scenarioId, runState, storage = getDefaultStorage()) {
  if (!scenarioId || !runState || typeof runState !== 'object') {
    return { saved: false, reason: 'INVALID_INPUT' };
  }

  const readRes = readProgressEnvelope(storage);
  if (!readRes.envelope.consent) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }

  const learnerNote = typeof runState.learnerNote === 'string' ? runState.learnerNote : '';
  const sensitiveCheck = detectSensitiveInput(learnerNote);
  if (sensitiveCheck.hasSensitiveData) {
    return {
      saved: false,
      reason: 'SENSITIVE_DATA_BLOCKED',
      matches: sensitiveCheck.matches,
    };
  }

  const snapshot = {
    stageIndex: Number.isInteger(runState.stageIndex) ? Math.max(0, Math.min(4, runState.stageIndex)) : 0,
    inspectedClueIds: Array.isArray(runState.inspectedClueIds) ? runState.inspectedClueIds : [],
    selectedCategory: typeof runState.selectedCategory === 'string' ? runState.selectedCategory : '',
    citedEvidenceIds: Array.isArray(runState.citedEvidenceIds) ? runState.citedEvidenceIds : [],
    diagnosisChecked: Boolean(runState.diagnosisChecked),
    branchOptionId: typeof runState.branchOptionId === 'string' ? runState.branchOptionId : '',
    branchChecked: Boolean(runState.branchChecked),
    selectedRetryId: typeof runState.selectedRetryId === 'string' ? runState.selectedRetryId : '',
    selectedSupportId: typeof runState.selectedSupportId === 'string' ? runState.selectedSupportId : '',
    safetyChecklistIds: Array.isArray(runState.safetyChecklistIds) ? runState.safetyChecklistIds : [],
    supportChecked: Boolean(runState.supportChecked),
    revealedHintIds: Array.isArray(runState.revealedHintIds) ? runState.revealedHintIds : [],
    completed: Boolean(runState.completed),
    lastScore: typeof runState.lastScore === 'number' && Number.isFinite(runState.lastScore) ? runState.lastScore : null,
    learnerNote,
    savedAt: new Date().toISOString(),
  };

  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSIONS.progress,
    consent: true,
    updatedAt: new Date().toISOString(),
    levels: {
      ...(readRes.envelope.levels || {}),
      [scenarioId]: snapshot,
    },
  };

  const ok = safeStorageWrite(SERVICE_RELIABILITY_STORAGE_KEY, nextEnvelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

/**
 * Loads one level's saved snapshot if consent is active. Automatically returns null without consent.
 */
export function loadLevelProgress(scenarioId, storage = getDefaultStorage()) {
  if (!scenarioId) return null;
  const readRes = readProgressEnvelope(storage);
  if (!readRes.envelope.consent) return null;
  return readRes.envelope.levels?.[scenarioId] || null;
}

/**
 * Deletes progress for a single level while retaining the learner's consent preference.
 */
export function resetLevelProgress(scenarioId, storage = getDefaultStorage()) {
  if (!storage || !scenarioId) return false;
  const readRes = readProgressEnvelope(storage);
  if (!readRes.envelope.consent) return true;
  const remaining = { ...(readRes.envelope.levels || {}) };
  delete remaining[scenarioId];
  return safeStorageWrite(
    SERVICE_RELIABILITY_STORAGE_KEY,
    {
      schemaVersion: SCHEMA_VERSIONS.progress,
      consent: true,
      updatedAt: new Date().toISOString(),
      levels: remaining,
    },
    storage
  );
}

/**
 * Clears all saved level progress while optionally keeping consent active.
 */
export function deleteAllQuestProgress(storage = getDefaultStorage(), keepConsent = false) {
  if (!storage) return false;
  if (!keepConsent) return revokeConsentAndDeleteProgress(storage);
  return safeStorageWrite(
    SERVICE_RELIABILITY_STORAGE_KEY,
    createEmptyProgressEnvelope(true),
    storage
  );
}

/**
 * Deletes all stored quest data and revokes local storage consent completely.
 */
export function revokeConsentAndDeleteProgress(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(SERVICE_RELIABILITY_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
