import {
  SITE_DIARY_DATA_VERSION,
  SITE_DIARY_SCHEMA_VERSION,
  findSensitivePersonalData,
  validatePersistedProgress,
} from '../data/siteDiarySchema.js';

export const SITE_DIARY_CONSENT_KEY = 'civicbridge_site_diary_consent';
export const SITE_DIARY_PROGRESS_KEY = 'civicbridge_site_diary_progress';

function getStorage(storageArg) {
  if (storageArg) return storageArg;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function hasStorageConsent(storageArg = null) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    return storage.getItem(SITE_DIARY_CONSENT_KEY) === 'granted';
  } catch {
    return false;
  }
}

export function grantStorageConsent(storageArg = null) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    storage.setItem(SITE_DIARY_CONSENT_KEY, 'granted');
    return true;
  } catch {
    return false;
  }
}

export function revokeStorageConsent(storageArg = null) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    storage.removeItem(SITE_DIARY_CONSENT_KEY);
    return true;
  } catch {
    return false;
  }
}

export function saveProgressWithConsent(
  session,
  {
    schemaVersion = SITE_DIARY_SCHEMA_VERSION,
    dataVersion = SITE_DIARY_DATA_VERSION,
    storage: storageArg = null,
  } = {}
) {
  const storage = getStorage(storageArg);
  if (!storage || !hasStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_NOT_GRANTED' };
  }

  const piiFindings = findSensitivePersonalData(session);
  if (piiFindings.length > 0) {
    return {
      saved: false,
      reason: 'PROHIBITED_SENSITIVE_DATA',
      findings: piiFindings,
    };
  }

  const payload = {
    consentGranted: true,
    schemaVersion,
    dataVersion,
    savedAt: new Date().toISOString(),
    session,
  };

  const validation = validatePersistedProgress(payload, schemaVersion, dataVersion);
  if (!validation.valid) {
    return {
      saved: false,
      reason: 'VALIDATION_FAILED',
      errors: validation.errors,
    };
  }

  try {
    storage.setItem(SITE_DIARY_PROGRESS_KEY, JSON.stringify(payload));
    return { saved: true };
  } catch {
    return { saved: false, reason: 'STORAGE_WRITE_ERROR' };
  }
}

export function loadProgressIfConsented({
  expectedSchemaVersion = SITE_DIARY_SCHEMA_VERSION,
  expectedDataVersion = SITE_DIARY_DATA_VERSION,
  storage: storageArg = null,
} = {}) {
  const storage = getStorage(storageArg);
  if (!storage || !hasStorageConsent(storage)) {
    return { status: 'no_consent', session: null };
  }

  try {
    const raw = storage.getItem(SITE_DIARY_PROGRESS_KEY);
    if (!raw) return { status: 'empty', session: null };

    const parsed = JSON.parse(raw);
    const validation = validatePersistedProgress(
      parsed,
      expectedSchemaVersion,
      expectedDataVersion
    );
    if (!validation.valid) {
      return {
        status: 'invalid_or_outdated',
        session: null,
        errors: validation.errors,
      };
    }

    return {
      status: 'loaded',
      session: parsed.session,
      savedAt: parsed.savedAt || null,
    };
  } catch {
    return { status: 'corrupted', session: null };
  }
}

export function resetProgressOnly(storageArg = null) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    storage.removeItem(SITE_DIARY_PROGRESS_KEY);
    return true;
  } catch {
    return false;
  }
}

export function deleteAllInvestigatorData(storageArg = null) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    storage.removeItem(SITE_DIARY_PROGRESS_KEY);
    storage.removeItem(SITE_DIARY_CONSENT_KEY);
    return true;
  } catch {
    return false;
  }
}
