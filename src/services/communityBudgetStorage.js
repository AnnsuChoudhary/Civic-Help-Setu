/**
 * Consent-gated local storage for Community Budget Assembly Game (#3565).
 *
 * Guarantees:
 * - Zero browser storage writes unless explicit user consent is stored inside the
 *   allowlisted key (`chs_community_budget_game_progress`) after user clicks "Allow".
 * - Passes every write through `safeStorageWrite` and `detectSensitiveInput` to block
 *   accidental Aadhaar/PAN/OTP/password/UPI/JWT values.
 * - Never stores personal identities or links an anonymous practice ballot slip to a user account.
 * - Provides per-scenario reset and full delete/consent-revocation purge.
 */
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectSensitiveInput } from './communityBudgetGameService.js';

export const COMMUNITY_BUDGET_STORAGE_KEY = 'chs_community_budget_game_progress';
const SCHEMA_VERSION = 1;

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function emptyEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSION,
    consent: Boolean(consent),
    updatedAt: new Date().toISOString(),
    scenarios: {},
  };
}

/**
 * Reads stored progress envelope safely. Returns default (consent=false) when absent or invalid.
 */
export function readGameStorageEnvelope(storage = getDefaultStorage()) {
  if (!storage) return emptyEnvelope(false);
  try {
    const raw = storage.getItem(COMMUNITY_BUDGET_STORAGE_KEY);
    if (!raw) return emptyEnvelope(false);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.consent !== true) {
      return emptyEnvelope(false);
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      consent: true,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      scenarios: parsed.scenarios && typeof parsed.scenarios === 'object' ? parsed.scenarios : {},
    };
  } catch {
    return emptyEnvelope(false);
  }
}

/**
 * Returns whether the player has granted explicit local storage consent for game progress.
 */
export function hasStorageConsent(storage = getDefaultStorage()) {
  return readGameStorageEnvelope(storage).consent === true;
}

/**
 * Explicitly grants local storage consent and initializes the allowlisted record.
 */
export function grantStorageConsent(storage = getDefaultStorage()) {
  const existing = readGameStorageEnvelope(storage);
  const envelope = {
    ...existing,
    consent: true,
    updatedAt: new Date().toISOString(),
  };
  return safeStorageWrite(COMMUNITY_BUDGET_STORAGE_KEY, envelope, storage);
}

/**
 * Saves progress for a single scenario ONLY if consent is explicitly granted.
 * Sanitizes and blocks sensitive patterns before persisting.
 */
export function saveScenarioProgress(scenarioId, runState, storage = getDefaultStorage()) {
  if (!scenarioId || !runState || !hasStorageConsent(storage)) {
    return { saved: false, reason: hasStorageConsent(storage) ? 'INVALID_INPUT' : 'CONSENT_REQUIRED' };
  }

  const rationale = typeof runState.rationaleText === 'string' ? runState.rationaleText : '';
  const sensitiveCheck = detectSensitiveInput(rationale);
  if (sensitiveCheck.hasSensitiveData) {
    return { saved: false, reason: 'SENSITIVE_DATA_BLOCKED', matches: sensitiveCheck.matches };
  }

  const envelope = readGameStorageEnvelope(storage);
  const sanitizedRun = {
    stageIndex: Number.isInteger(runState.stageIndex) ? runState.stageIndex : 0,
    scrutinyClassifications: runState.scrutinyClassifications || {},
    scrutinyChecked: Boolean(runState.scrutinyChecked),
    rankOrder: Array.isArray(runState.rankOrder) ? runState.rankOrder : [],
    fundedIds: Array.isArray(runState.fundedIds) ? runState.fundedIds : [],
    branchOptionId: runState.branchOptionId || '',
    ballotChoices: Array.isArray(runState.ballotChoices) ? runState.ballotChoices : [],
    ballotCast: Boolean(runState.ballotCast),
    selectedReasonTags: Array.isArray(runState.selectedReasonTags) ? runState.selectedReasonTags : [],
    rationaleText: rationale,
    hintsRevealedByStage: runState.hintsRevealedByStage || {},
    hintsUsed: Number(runState.hintsUsed) || 0,
    savedAt: new Date().toISOString(),
  };

  const nextEnvelope = {
    ...envelope,
    consent: true,
    updatedAt: new Date().toISOString(),
    scenarios: {
      ...envelope.scenarios,
      [scenarioId]: sanitizedRun,
    },
  };

  const ok = safeStorageWrite(COMMUNITY_BUDGET_STORAGE_KEY, nextEnvelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

/**
 * Loads saved progress for a single scenario if consent was granted.
 */
export function loadScenarioProgress(scenarioId, storage = getDefaultStorage()) {
  if (!scenarioId) return null;
  const envelope = readGameStorageEnvelope(storage);
  if (!envelope.consent) return null;
  return envelope.scenarios?.[scenarioId] || null;
}

/**
 * Deletes saved progress for a single scenario while keeping consent preference intact.
 */
export function resetScenarioProgress(scenarioId, storage = getDefaultStorage()) {
  if (!storage || !scenarioId) return false;
  const envelope = readGameStorageEnvelope(storage);
  if (!envelope.consent) return true;
  const remaining = { ...envelope.scenarios };
  delete remaining[scenarioId];
  return safeStorageWrite(
    COMMUNITY_BUDGET_STORAGE_KEY,
    {
      ...envelope,
      updatedAt: new Date().toISOString(),
      scenarios: remaining,
    },
    storage
  );
}

/**
 * Completely deletes all saved game progress and revokes consent.
 */
export function revokeConsentAndDeleteProgress(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(COMMUNITY_BUDGET_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
