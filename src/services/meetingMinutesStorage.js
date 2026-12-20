/**
 * Consent-gated, leak-guarded, versioned local storage for
 * Public Meeting Minutes Reconstruction Game (#3555).
 *
 * Guarantees:
 * - Zero writes to localStorage until explicit learner consent is granted.
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_meeting_minutes_game_v1`.
 * - Every write passes through `safeStorageWrite` and `detectSensitiveInput`.
 * - Every read passes through `migrateProgressEnvelope` for safe data-version upgrades.
 * - Supports per-level reset, full delete, and consent revocation purge.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  SCHEMA_VERSIONS,
  createEmptyProgressEnvelope,
  migrateProgressEnvelope,
} from './meetingMinutesSchemas.js';
import { detectSensitiveInput } from './meetingMinutesGameService.js';

export const MEETING_MINUTES_STORAGE_KEY = 'chs_meeting_minutes_game_v1';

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
    return {
      ok: true,
      migrated: false,
      migratedFrom: null,
      envelope: createEmptyProgressEnvelope(false),
    };
  }
  try {
    const raw = storage.getItem(MEETING_MINUTES_STORAGE_KEY);
    if (!raw) {
      return {
        ok: true,
        migrated: false,
        migratedFrom: null,
        envelope: createEmptyProgressEnvelope(false),
      };
    }
    const parsed = JSON.parse(raw);
    return migrateProgressEnvelope(parsed);
  } catch {
    return {
      ok: false,
      migrated: false,
      migratedFrom: null,
      reason: 'CORRUPT_JSON',
      envelope: createEmptyProgressEnvelope(false),
    };
  }
}

/**
 * Checks whether explicit learner consent is currently granted.
 */
export function hasStorageConsent(storage = getDefaultStorage()) {
  const { envelope } = readProgressEnvelope(storage);
  return envelope.consent === true;
}

/**
 * Grants explicit consent and initializes the allowlisted v1.0.0 envelope.
 */
export function grantStorageConsent(storage = getDefaultStorage()) {
  const { envelope } = readProgressEnvelope(storage);
  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSIONS.progress,
    consent: true,
    updatedAt: new Date().toISOString(),
    levels: envelope.levels || {},
  };
  return safeStorageWrite(MEETING_MINUTES_STORAGE_KEY, nextEnvelope, storage);
}

/**
 * Saves one level's sanitized run state ONLY if consent is granted and no sensitive data is present.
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
    stageIndex: Number.isInteger(runState.stageIndex)
      ? Math.max(0, Math.min(4, runState.stageIndex))
      : 0,
    inspectedRecordIds: Array.isArray(runState.inspectedRecordIds)
      ? runState.inspectedRecordIds
      : [],
    itemStatuses:
      runState.itemStatuses && typeof runState.itemStatuses === 'object'
        ? runState.itemStatuses
        : {},
    itemCitations:
      runState.itemCitations && typeof runState.itemCitations === 'object'
        ? runState.itemCitations
        : {},
    reconstructionChecked: Boolean(runState.reconstructionChecked),
    branchOptionId: typeof runState.branchOptionId === 'string' ? runState.branchOptionId : '',
    branchChecked: Boolean(runState.branchChecked),
    verificationActionId:
      typeof runState.verificationActionId === 'string' ? runState.verificationActionId : '',
    checklistIds: Array.isArray(runState.checklistIds) ? runState.checklistIds : [],
    verificationChecked: Boolean(runState.verificationChecked),
    revealedHintIds: Array.isArray(runState.revealedHintIds) ? runState.revealedHintIds : [],
    completed: Boolean(runState.completed),
    lastScore:
      typeof runState.lastScore === 'number' && Number.isFinite(runState.lastScore)
        ? runState.lastScore
        : null,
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

  const ok = safeStorageWrite(MEETING_MINUTES_STORAGE_KEY, nextEnvelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

/**
 * Loads one level's saved snapshot if consent is active.
 */
export function loadLevelProgress(scenarioId, storage = getDefaultStorage()) {
  if (!scenarioId) return null;
  const readRes = readProgressEnvelope(storage);
  if (!readRes.envelope.consent) return null;
  return readRes.envelope.levels?.[scenarioId] || null;
}

/**
 * Deletes progress for a single level while keeping consent active.
 */
export function resetLevelProgress(scenarioId, storage = getDefaultStorage()) {
  if (!storage || !scenarioId) return false;
  const readRes = readProgressEnvelope(storage);
  if (!readRes.envelope.consent) return true;
  const remaining = { ...(readRes.envelope.levels || {}) };
  delete remaining[scenarioId];
  return safeStorageWrite(
    MEETING_MINUTES_STORAGE_KEY,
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
export function deleteAllProgress(storage = getDefaultStorage(), keepConsent = false) {
  if (!storage) return false;
  if (!keepConsent) return revokeConsentAndDeleteProgress(storage);
  return safeStorageWrite(
    MEETING_MINUTES_STORAGE_KEY,
    createEmptyProgressEnvelope(true),
    storage
  );
}

/**
 * Deletes all stored game data and revokes local storage consent completely.
 */
export function revokeConsentAndDeleteProgress(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(MEETING_MINUTES_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
