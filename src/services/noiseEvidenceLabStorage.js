/**
 * Consent-gated local storage & data-version migration for:
 * Neighbourhood Noise Evidence Lab (#3557).
 *
 * Guarantees:
 * - Zero browser storage writes unless explicit user consent is granted under the
 *   allowlisted key (`chs_noise_evidence_lab_progress`).
 * - Scans every write with `safeStorageWrite` and `detectSensitiveInput` to block
 *   Aadhaar, PAN, OTPs, passwords, bank/UPI handles, or JWTs.
 * - Supports envelope schema migration (v1 -> v2) without losing valid level progress.
 * - Provides per-level reset and full delete + consent revocation.
 */
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  DATA_VERSION,
  SCHEMA_VERSION,
  detectSensitiveInput,
  migrateProgressRecord,
} from './noiseEvidenceLabService.js';

export const NOISE_EVIDENCE_LAB_STORAGE_KEY = 'chs_noise_evidence_lab_progress';
export const STORAGE_ENVELOPE_VERSION = 2;

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function emptyEnvelope(consent = false) {
  return {
    envelopeVersion: STORAGE_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: DATA_VERSION,
    consent: Boolean(consent),
    updatedAt: new Date().toISOString(),
    scenarios: {},
  };
}

/**
 * Migrates stored envelopes from v1 (or legacy unversioned payloads) to v2.
 */
export function migrateStorageEnvelope(rawEnvelope) {
  if (!rawEnvelope || typeof rawEnvelope !== 'object' || rawEnvelope.consent !== true) {
    return emptyEnvelope(false);
  }
  const incomingVersion = Number(rawEnvelope.envelopeVersion || rawEnvelope.schemaVersion || 1);
  const scenarios =
    rawEnvelope.scenarios && typeof rawEnvelope.scenarios === 'object' ? rawEnvelope.scenarios : {};

  return {
    envelopeVersion: STORAGE_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: rawEnvelope.dataVersion || DATA_VERSION,
    migratedFromEnvelopeVersion: incomingVersion < STORAGE_ENVELOPE_VERSION ? incomingVersion : undefined,
    consent: true,
    updatedAt: rawEnvelope.updatedAt || new Date().toISOString(),
    scenarios,
  };
}

export function readGameStorageEnvelope(storage = getDefaultStorage()) {
  if (!storage) return emptyEnvelope(false);
  try {
    const raw = storage.getItem(NOISE_EVIDENCE_LAB_STORAGE_KEY);
    if (!raw) return emptyEnvelope(false);
    const parsed = JSON.parse(raw);
    return migrateStorageEnvelope(parsed);
  } catch {
    return emptyEnvelope(false);
  }
}

export function hasStorageConsent(storage = getDefaultStorage()) {
  return readGameStorageEnvelope(storage).consent === true;
}

export function grantStorageConsent(storage = getDefaultStorage()) {
  const existing = readGameStorageEnvelope(storage);
  const envelope = {
    ...existing,
    envelopeVersion: STORAGE_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: DATA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
  };
  return safeStorageWrite(NOISE_EVIDENCE_LAB_STORAGE_KEY, envelope, storage);
}

export function saveScenarioProgress(scenario, runState, storage = getDefaultStorage()) {
  const scenarioId = typeof scenario === 'string' ? scenario : scenario?.id;
  if (!scenarioId || !runState || !hasStorageConsent(storage)) {
    return { saved: false, reason: hasStorageConsent(storage) ? 'INVALID_INPUT' : 'CONSENT_REQUIRED' };
  }

  const rationale = typeof runState.rationaleText === 'string' ? runState.rationaleText : '';
  const sensitiveCheck = detectSensitiveInput(rationale);
  if (sensitiveCheck.hasSensitiveData) {
    return { saved: false, reason: 'SENSITIVE_DATA_BLOCKED', matches: sensitiveCheck.matches };
  }

  const envelope = readGameStorageEnvelope(storage);
  const normalized =
    typeof scenario === 'object'
      ? migrateProgressRecord({ ...runState, schemaVersion: SCHEMA_VERSION }, scenario)
      : { ...runState, schemaVersion: SCHEMA_VERSION, savedAt: new Date().toISOString() };

  const nextEnvelope = {
    ...envelope,
    envelopeVersion: STORAGE_ENVELOPE_VERSION,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: typeof scenario === 'object' ? scenario.dataVersion || DATA_VERSION : DATA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    scenarios: {
      ...envelope.scenarios,
      [scenarioId]: {
        ...normalized,
        savedAt: new Date().toISOString(),
      },
    },
  };

  const ok = safeStorageWrite(NOISE_EVIDENCE_LAB_STORAGE_KEY, nextEnvelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

export function loadScenarioProgress(scenario, storage = getDefaultStorage()) {
  const scenarioId = typeof scenario === 'string' ? scenario : scenario?.id;
  if (!scenarioId) return null;
  const envelope = readGameStorageEnvelope(storage);
  if (!envelope.consent) return null;
  const rawRecord = envelope.scenarios?.[scenarioId];
  if (!rawRecord) return null;
  return typeof scenario === 'object' ? migrateProgressRecord(rawRecord, scenario) : rawRecord;
}

export function resetScenarioProgress(scenarioId, storage = getDefaultStorage()) {
  if (!storage || !scenarioId) return false;
  const envelope = readGameStorageEnvelope(storage);
  if (!envelope.consent) return true;
  const remaining = { ...envelope.scenarios };
  delete remaining[scenarioId];
  return safeStorageWrite(
    NOISE_EVIDENCE_LAB_STORAGE_KEY,
    {
      ...envelope,
      updatedAt: new Date().toISOString(),
      scenarios: remaining,
    },
    storage
  );
}

export function revokeConsentAndDeleteProgress(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(NOISE_EVIDENCE_LAB_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
