/**
 * Consent-Gated Client-Side Persistence for Disability Benefit Journey Simulator (#3554).
 *
 * Privacy & consent rules:
 * - Never writes simulator progress unless explicit user consent is granted.
 * - Rejects payloads containing Aadhaar, bank account, IFSC, password, or OTP data.
 * - Validates schemaVersion before resuming stored sessions so stale schemas reset safely.
 * - Exposes explicit reset (keep consent, clear progress) and permanent delete controls.
 */

import {
  DISABILITY_JOURNEY_SCHEMA_VERSION,
  SUPPORTED_SCHEMA_VERSIONS,
  findSensitivePersonalData,
} from '../data/disabilityJourneySchema.js';

export const DISABILITY_JOURNEY_CONSENT_KEY = 'civicbridge_disability_sim_consent_v1';
export const DISABILITY_JOURNEY_PROGRESS_KEY = 'civicbridge_disability_sim_progress_v1';

const getDefaultStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function readStorageConsent(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    const raw = storage.getItem(DISABILITY_JOURNEY_CONSENT_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.consentGranted === true;
  } catch {
    return false;
  }
}

export function grantStorageConsent(storage = getDefaultStorage()) {
  if (!storage) return { ok: false, reason: 'storage_unavailable' };
  try {
    storage.setItem(
      DISABILITY_JOURNEY_CONSENT_KEY,
      JSON.stringify({
        consentGranted: true,
        schemaVersion: DISABILITY_JOURNEY_SCHEMA_VERSION,
        grantedAt: new Date().toISOString(),
      })
    );
    return { ok: true, consentGranted: true };
  } catch {
    return { ok: false, reason: 'storage_error' };
  }
}

export function revokeStorageConsentAndDelete(storage = getDefaultStorage()) {
  if (!storage) return { ok: false, reason: 'storage_unavailable' };
  try {
    storage.removeItem(DISABILITY_JOURNEY_CONSENT_KEY);
    storage.removeItem(DISABILITY_JOURNEY_PROGRESS_KEY);
    return { ok: true, consentGranted: false };
  } catch {
    return { ok: false, reason: 'storage_error' };
  }
}

export function saveProgressWithConsent(session, storage = getDefaultStorage()) {
  if (!storage) return { ok: false, reason: 'storage_unavailable' };
  if (!readStorageConsent(storage)) {
    return { ok: false, reason: 'consent_required' };
  }
  if (!session || typeof session !== 'object') {
    return { ok: false, reason: 'invalid_session' };
  }

  const sensitive = findSensitivePersonalData(session);
  if (sensitive.length > 0) {
    return {
      ok: false,
      reason: 'sensitive_data_rejected',
      findings: sensitive,
    };
  }

  try {
    const payload = {
      schemaVersion: session.schemaVersion || DISABILITY_JOURNEY_SCHEMA_VERSION,
      dataVersion: session.dataVersion || '',
      savedAt: new Date().toISOString(),
      session,
    };
    storage.setItem(DISABILITY_JOURNEY_PROGRESS_KEY, JSON.stringify(payload));
    return { ok: true, savedAt: payload.savedAt };
  } catch {
    return { ok: false, reason: 'storage_error' };
  }
}

export function loadProgressIfConsented(
  expectedDataVersion = null,
  storage = getDefaultStorage()
) {
  if (!storage) return { status: 'unavailable', session: null };
  if (!readStorageConsent(storage)) {
    return { status: 'consent_not_granted', session: null };
  }

  try {
    const raw = storage.getItem(DISABILITY_JOURNEY_PROGRESS_KEY);
    if (!raw) return { status: 'empty', session: null };

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.session) {
      return { status: 'invalid', session: null };
    }
    if (!SUPPORTED_SCHEMA_VERSIONS.includes(parsed.schemaVersion)) {
      return { status: 'incompatible_schema', session: null };
    }
    if (findSensitivePersonalData(parsed.session).length > 0) {
      storage.removeItem(DISABILITY_JOURNEY_PROGRESS_KEY);
      return { status: 'rejected_sensitive', session: null };
    }

    const versionChanged = Boolean(
      expectedDataVersion && parsed.dataVersion && parsed.dataVersion !== expectedDataVersion
    );

    return {
      status: versionChanged ? 'version_migrated' : 'resumed',
      savedAt: parsed.savedAt || null,
      previousDataVersion: parsed.dataVersion || null,
      session: parsed.session,
    };
  } catch {
    return { status: 'corrupted', session: null };
  }
}

export function resetProgressOnly(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(DISABILITY_JOURNEY_PROGRESS_KEY);
    return true;
  } catch {
    return false;
  }
}

export function deleteAllSimulatorData(storage = getDefaultStorage()) {
  return revokeStorageConsentAndDelete(storage);
}
