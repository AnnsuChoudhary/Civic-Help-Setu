/**
 * Consent-gated, encrypted, actor-scoped local storage for Indian Family Emergency Contact
 * and Overseas Document Access Vault (#3961).
 *
 * - Allowlisted in `STORAGE_INVENTORY_ALLOWLIST` under `chs_family_emergency_vault_v1`.
 * - Persists ONLY after explicit opt-in consent (`storageConsentGranted: true`).
 * - Encrypts the emergency profile at rest using AES-256-GCM + PBKDF2-HMAC-SHA256 (`vaultCryptoService`).
 * - Passphrases are held strictly in memory while unlocked and NEVER persisted to storage or logs.
 * - Supports bounded retention (`7`, `30`, `90` days), auto-expiry purge on read,
 *   lock/unlock lifecycle, revocable scoped share grants, sanitized access logs, and full deletion.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  ACCESS_LOG_ACTIONS,
  ALLOWED_RETENTION_DAYS,
  CONSENT_STATUS,
  DEFAULT_RETENTION_DAYS,
  MAX_ACCESS_LOGS,
  SCHEMA_VERSION,
} from '../data/familyEmergencyVaultData.js';
import {
  appendAccessLog,
  buildFamilyEmergencyBrief,
  createDefaultConsentModel,
  createDefaultEmergencyProfile,
  createFamilyShareGrant,
  decryptEmergencyProfile,
  encryptEmergencyProfile,
  evaluateConsentStatus,
  isEncryptedVaultEnvelope,
  parseDateToUtcMs,
  revokeFamilyShareGrant,
  rotateEmergencyProfilePassphrase,
  validateNoCredentialsOrSensitiveData,
  validateVaultPassphrase,
} from './familyEmergencyVaultService.js';

export const FAMILY_EMERGENCY_VAULT_STORAGE_KEY = 'chs_family_emergency_vault_v1';

// In-memory unlocked session map keyed by actorScope. Never written to browser storage.
const unlockedSessions = new Map();

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveActorScope(actorId) {
  if (actorId) return String(actorId);
  return getCurrentActor()?.id || 'guest';
}

function readEnvelope(storage) {
  if (!storage) return { version: SCHEMA_VERSION, actors: {} };
  try {
    const raw = storage.getItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, actors: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.actors !== 'object') {
      return { version: SCHEMA_VERSION, actors: {} };
    }
    return parsed;
  } catch {
    return { version: SCHEMA_VERSION, actors: {} };
  }
}

function writeEnvelope(storage, envelope) {
  if (!storage) return false;
  return safeStorageWrite(FAMILY_EMERGENCY_VAULT_STORAGE_KEY, envelope, storage);
}

function removeOrUpdateActor(storage, env, scope) {
  const actors = { ...(env.actors || {}) };
  delete actors[scope];
  unlockedSessions.delete(scope);
  if (Object.keys(actors).length === 0) {
    try {
      storage.removeItem(FAMILY_EMERGENCY_VAULT_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  return writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
}

function appendEnvelopeAccessLog(existingLogs = [], entryInput = {}) {
  const tempProfile = { accessLogs: Array.isArray(existingLogs) ? existingLogs : [] };
  return appendAccessLog(tempProfile, entryInput).slice(-MAX_ACCESS_LOGS);
}

export function clearInMemoryVaultSessions() {
  unlockedSessions.clear();
}

export function getFamilyVaultConsent({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return createDefaultConsentModel(scope);
  const env = readEnvelope(storage);
  const consent = env.actors?.[scope]?.consent;
  if (!consent) return createDefaultConsentModel(scope);

  const evaluated = evaluateConsentStatus(consent, now);
  if (evaluated.isExpired) {
    return { ...consent, status: CONSENT_STATUS.EXPIRED };
  }
  return { ...consent, status: evaluated.status };
}

export function getFamilyVaultStateSummary({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) {
    return {
      consent: createDefaultConsentModel(scope),
      hasEncryptedProfile: false,
      isLocked: false,
      expired: false,
      accessLogs: [],
      offlineCachedContext: null,
    };
  }

  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  if (!actorRecord || !actorRecord.consent) {
    unlockedSessions.delete(scope);
    return {
      consent: createDefaultConsentModel(scope),
      hasEncryptedProfile: false,
      isLocked: false,
      expired: false,
      accessLogs: [],
      offlineCachedContext: null,
    };
  }

  const evaluated = evaluateConsentStatus(actorRecord.consent, now);
  if (evaluated.isExpired) {
    removeOrUpdateActor(storage, env, scope);
    return {
      consent: {
        ...createDefaultConsentModel(scope),
        status: CONSENT_STATUS.EXPIRED,
      },
      hasEncryptedProfile: false,
      isLocked: false,
      expired: true,
      accessLogs: [],
      offlineCachedContext: null,
    };
  }

  const hasEncryptedProfile = isEncryptedVaultEnvelope(actorRecord.encryptedProfile);
  const session = unlockedSessions.get(scope);
  const isLocked = hasEncryptedProfile && (!session || !session.profile);

  return {
    consent: { ...actorRecord.consent, status: evaluated.status },
    hasEncryptedProfile,
    isLocked,
    expired: false,
    accessLogs: Array.isArray(actorRecord.accessLogs) ? [...actorRecord.accessLogs] : [],
    offlineCachedContext: actorRecord.offlineCachedContext || null,
  };
}

export function setFamilyVaultConsent({
  granted,
  shareOptIn = false,
  retentionDays = DEFAULT_RETENTION_DAYS,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) {
    return { consent: createDefaultConsentModel(scope), persisted: false };
  }

  const env = readEnvelope(storage);
  const actors = { ...(env.actors || {}) };

  if (!granted) {
    const persisted = removeOrUpdateActor(storage, env, scope);
    return {
      consent: {
        ...createDefaultConsentModel(scope),
        status: CONSENT_STATUS.REVOKED,
        revokedAt: now,
      },
      persisted,
    };
  }

  const validRetention = ALLOWED_RETENTION_DAYS.includes(Number(retentionDays))
    ? Number(retentionDays)
    : DEFAULT_RETENTION_DAYS;
  const nowMs = parseDateToUtcMs(now) ?? Date.now();
  const grantedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + validRetention * 24 * 60 * 60 * 1000).toISOString();

  const existingRecord = actors[scope] || {};
  const consent = {
    schemaVersion: SCHEMA_VERSION,
    actorScope: scope,
    storageConsentGranted: true,
    encryptedAtRest: true,
    shareOptIn: Boolean(shareOptIn),
    retentionDays: validRetention,
    grantedAt,
    expiresAt,
    revokedAt: null,
    status: CONSENT_STATUS.ACTIVE,
  };

  const accessLogs = appendEnvelopeAccessLog(existingRecord.accessLogs, {
    action: ACCESS_LOG_ACTIONS.CONSENT_GRANTED,
    outcome: 'SUCCESS',
    actorScope: scope,
    summary: `Opt-in storage consent enabled (${validRetention}d retention; share=${Boolean(shareOptIn)})`,
    now,
  });

  actors[scope] = {
    ...existingRecord,
    consent,
    accessLogs,
  };

  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consent, persisted };
}

export async function saveEncryptedFamilyVaultProfile({
  profile,
  passphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
  logAction = ACCESS_LOG_ACTIONS.VAULT_ENCRYPTED_SAVE,
  logSummary = 'Encrypted emergency profile saved locally (AES-256-GCM)',
  cryptoOptions = {},
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { saved: false, reason: 'STORAGE_UNAVAILABLE' };

  const env = readEnvelope(storage);
  const existingRecord = env.actors?.[scope];
  const consent = existingRecord?.consent;
  const evaluated = evaluateConsentStatus(consent, now);
  if (!evaluated.isActive) {
    return {
      saved: false,
      reason: evaluated.isExpired ? 'CONSENT_EXPIRED' : 'CONSENT_REQUIRED',
    };
  }

  const activePassphrase = passphrase || unlockedSessions.get(scope)?.passphrase || '';
  const passCheck = validateVaultPassphrase(activePassphrase);
  if (!passCheck.valid) {
    return { saved: false, reason: 'WEAK_OR_MISSING_PASSPHRASE', error: passCheck.error };
  }

  const baseProfile = profile || createDefaultEmergencyProfile({
    now,
    retentionDays: consent.retentionDays,
  });

  const safety = validateNoCredentialsOrSensitiveData(baseProfile);
  if (!safety.safe) {
    return {
      saved: false,
      reason: 'PROHIBITED_SENSITIVE_DATA',
      violations: safety.violations,
      error: `Blocked prohibited data (${safety.violations.join(', ')})`,
    };
  }

  const nextLogs = appendEnvelopeAccessLog(
    baseProfile.accessLogs?.length ? baseProfile.accessLogs : existingRecord?.accessLogs,
    {
      action: logAction,
      outcome: 'SUCCESS',
      actorScope: scope,
      summary: logSummary,
      now,
    }
  );

  const normalizedProfile = {
    ...baseProfile,
    passportScansStored: false,
    financialCredentialsStored: false,
    expiresAt: consent.expiresAt,
    updatedAt: now,
    accessLogs: nextLogs,
  };

  let encryptedProfile;
  try {
    encryptedProfile = await encryptEmergencyProfile(normalizedProfile, activePassphrase, cryptoOptions);
  } catch (err) {
    return { saved: false, reason: 'ENCRYPTION_FAILED', error: err.message };
  }

  const actors = { ...(env.actors || {}) };
  actors[scope] = {
    ...existingRecord,
    consent,
    encryptedProfile,
    accessLogs: nextLogs,
    offlineCachedContext: {
      countryCode: normalizedProfile.countryCode,
      languageCode: normalizedProfile.languageCode,
      cachedAt: now,
    },
  };

  const written = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  if (!written) {
    return { saved: false, reason: 'STORAGE_WRITE_BLOCKED' };
  }

  unlockedSessions.set(scope, {
    passphrase: activePassphrase,
    profile: normalizedProfile,
  });

  return {
    saved: true,
    profile: normalizedProfile,
    accessLogs: nextLogs,
  };
}

export async function unlockFamilyEmergencyVault({
  passphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { unlocked: false, reason: 'STORAGE_UNAVAILABLE', profile: null };

  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  if (!record || !record.consent) {
    return { unlocked: false, reason: 'CONSENT_REQUIRED', profile: null };
  }

  const evaluated = evaluateConsentStatus(record.consent, now);
  if (evaluated.isExpired) {
    removeOrUpdateActor(storage, env, scope);
    return { unlocked: false, reason: 'CONSENT_EXPIRED', profile: null, expired: true };
  }
  if (!evaluated.isActive) {
    return { unlocked: false, reason: 'CONSENT_INACTIVE', profile: null };
  }
  if (!isEncryptedVaultEnvelope(record.encryptedProfile)) {
    return { unlocked: false, reason: 'NO_ENCRYPTED_PROFILE', profile: null };
  }

  try {
    const profile = await decryptEmergencyProfile(record.encryptedProfile, passphrase);
    const nextLogs = appendEnvelopeAccessLog(record.accessLogs, {
      action: ACCESS_LOG_ACTIONS.VAULT_UNLOCKED,
      outcome: 'SUCCESS',
      actorScope: scope,
      summary: 'Encrypted emergency profile unlocked in memory',
      now,
    });
    const updatedProfile = { ...profile, accessLogs: nextLogs };

    const actors = { ...(env.actors || {}) };
    actors[scope] = { ...record, accessLogs: nextLogs };
    writeEnvelope(storage, { version: SCHEMA_VERSION, actors });

    unlockedSessions.set(scope, { passphrase, profile: updatedProfile });
    return {
      unlocked: true,
      profile: updatedProfile,
      accessLogs: nextLogs,
      consent: record.consent,
    };
  } catch (err) {
    const nextLogs = appendEnvelopeAccessLog(record.accessLogs, {
      action: ACCESS_LOG_ACTIONS.VAULT_UNLOCKED,
      outcome: 'DENIED',
      actorScope: scope,
      summary: 'Unlock rejected: wrong passphrase or integrity mismatch',
      now,
    });
    const actors = { ...(env.actors || {}) };
    actors[scope] = { ...record, accessLogs: nextLogs };
    writeEnvelope(storage, { version: SCHEMA_VERSION, actors });

    return {
      unlocked: false,
      reason: 'WRONG_PASSPHRASE_OR_TAMPERED',
      error: err.message,
      profile: null,
      accessLogs: nextLogs,
    };
  }
}

export function lockFamilyEmergencyVault({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  unlockedSessions.delete(scope);

  if (!storage) return { locked: true, accessLogs: [] };
  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  if (!record) return { locked: true, accessLogs: [] };

  const nextLogs = appendEnvelopeAccessLog(record.accessLogs, {
    action: ACCESS_LOG_ACTIONS.VAULT_LOCKED,
    outcome: 'SUCCESS',
    actorScope: scope,
    summary: 'Emergency vault locked; in-memory key and plaintext cleared',
    now,
  });

  const actors = { ...(env.actors || {}) };
  actors[scope] = { ...record, accessLogs: nextLogs };
  writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { locked: true, accessLogs: nextLogs };
}

export function getUnlockedSessionProfile({ actorId = null } = {}) {
  const scope = resolveActorScope(actorId);
  return unlockedSessions.get(scope)?.profile || null;
}

export async function rotateFamilyVaultPassphrase({
  currentPassphrase,
  newPassphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
  cryptoOptions = {},
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { rotated: false, reason: 'STORAGE_UNAVAILABLE' };

  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  if (!record || !isEncryptedVaultEnvelope(record.encryptedProfile)) {
    return { rotated: false, reason: 'NO_ENCRYPTED_PROFILE' };
  }

  try {
    const newEnvelope = await rotateEmergencyProfilePassphrase(
      record.encryptedProfile,
      currentPassphrase,
      newPassphrase,
      cryptoOptions
    );
    const decrypted = await decryptEmergencyProfile(newEnvelope, newPassphrase);
    const nextLogs = appendEnvelopeAccessLog(record.accessLogs, {
      action: ACCESS_LOG_ACTIONS.VAULT_ENCRYPTED_SAVE,
      outcome: 'SUCCESS',
      actorScope: scope,
      summary: 'Vault encryption passphrase rotated with fresh salt & IV',
      now,
    });
    const actors = { ...(env.actors || {}) };
    actors[scope] = {
      ...record,
      encryptedProfile: newEnvelope,
      accessLogs: nextLogs,
    };
    const written = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    if (written) {
      unlockedSessions.set(scope, {
        passphrase: newPassphrase,
        profile: { ...decrypted, accessLogs: nextLogs },
      });
    }
    return { rotated: written, accessLogs: nextLogs };
  } catch (err) {
    return { rotated: false, reason: 'ROTATION_FAILED', error: err.message };
  }
}

export async function issueStoredFamilyShareGrant({
  recipientLabel,
  allowedScopes,
  expiryHours = 72,
  passphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
  cryptoOptions = {},
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { issued: false, reason: 'STORAGE_UNAVAILABLE', grant: null };

  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  const consent = record?.consent;
  const evaluated = evaluateConsentStatus(consent, now);
  if (!evaluated.isActive) return { issued: false, reason: 'CONSENT_REQUIRED', grant: null };
  if (!consent.shareOptIn) return { issued: false, reason: 'SHARE_OPT_IN_REQUIRED', grant: null };

  const session = unlockedSessions.get(scope);
  const profile = session?.profile;
  if (!profile) return { issued: false, reason: 'VAULT_LOCKED', grant: null };

  const grant = createFamilyShareGrant({
    recipientLabel,
    allowedScopes,
    expiryHours,
    consentExpiresAt: consent.expiresAt,
    existingCount: profile.shareGrants?.length || 0,
    now,
  });

  const nextProfile = {
    ...profile,
    shareGrants: [...(profile.shareGrants || []), grant],
  };

  const saved = await saveEncryptedFamilyVaultProfile({
    profile: nextProfile,
    passphrase: passphrase || session.passphrase,
    storage,
    actorId: scope,
    now,
    logAction: ACCESS_LOG_ACTIONS.SHARE_GRANT_CREATED,
    logSummary: `Issued revocable family share grant (${grant.allowedScopes.length} scopes)`,
    cryptoOptions,
  });

  if (!saved.saved) return { issued: false, reason: saved.reason, grant: null };
  return { issued: true, grant, profile: saved.profile, accessLogs: saved.accessLogs };
}

export async function accessStoredFamilyShareBrief({
  grantId,
  routedResult,
  passphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
  cryptoOptions = {},
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { allowed: false, reason: 'STORAGE_UNAVAILABLE', brief: null };

  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  const consent = record?.consent;
  const session = unlockedSessions.get(scope);
  const profile = session?.profile;

  if (!profile) return { allowed: false, reason: 'VAULT_LOCKED', brief: null };

  const idx = (profile.shareGrants || []).findIndex((g) => g.grantId === grantId);
  if (idx === -1) return { allowed: false, reason: 'GRANT_NOT_FOUND', brief: null };

  const grant = profile.shareGrants[idx];
  const result = buildFamilyEmergencyBrief({ profile, grant, consent, routedResult, now });
  if (!result.allowed) {
    const nextLogs = appendEnvelopeAccessLog(record.accessLogs, {
      action: ACCESS_LOG_ACTIONS.SHARE_GRANT_ACCESSED,
      outcome: 'DENIED',
      actorScope: scope,
      grantId,
      summary: `Family brief access blocked (${result.reason})`,
      now,
    });
    const actors = { ...(env.actors || {}) };
    actors[scope] = { ...record, accessLogs: nextLogs };
    writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    return { ...result, accessLogs: nextLogs };
  }

  const updatedGrant = {
    ...grant,
    accessCount: (grant.accessCount || 0) + 1,
    lastAccessedAt: now,
  };
  const nextGrants = [...profile.shareGrants];
  nextGrants[idx] = updatedGrant;

  const saved = await saveEncryptedFamilyVaultProfile({
    profile: { ...profile, shareGrants: nextGrants },
    passphrase: passphrase || session.passphrase,
    storage,
    actorId: scope,
    now,
    logAction: ACCESS_LOG_ACTIONS.SHARE_GRANT_ACCESSED,
    logSummary: `Generated scoped family brief (${grant.allowedScopes.join(', ')})`,
    cryptoOptions,
  });

  return {
    allowed: true,
    status: result.status,
    brief: result.brief,
    grant: updatedGrant,
    profile: saved.profile,
    accessLogs: saved.accessLogs,
  };
}

export async function revokeStoredFamilyShareGrant({
  grantId,
  passphrase,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
  cryptoOptions = {},
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { revoked: false, reason: 'STORAGE_UNAVAILABLE' };

  const session = unlockedSessions.get(scope);
  const profile = session?.profile;
  if (!profile) return { revoked: false, reason: 'VAULT_LOCKED' };

  const idx = (profile.shareGrants || []).findIndex((g) => g.grantId === grantId);
  if (idx === -1) return { revoked: false, reason: 'GRANT_NOT_FOUND' };

  const updatedGrant = revokeFamilyShareGrant(profile.shareGrants[idx], now);
  const nextGrants = [...profile.shareGrants];
  nextGrants[idx] = updatedGrant;

  const saved = await saveEncryptedFamilyVaultProfile({
    profile: { ...profile, shareGrants: nextGrants },
    passphrase: passphrase || session.passphrase,
    storage,
    actorId: scope,
    now,
    logAction: ACCESS_LOG_ACTIONS.SHARE_GRANT_REVOKED,
    logSummary: 'Revoked family share grant immediately',
    cryptoOptions,
  });

  return {
    revoked: saved.saved,
    grant: updatedGrant,
    profile: saved.profile,
    accessLogs: saved.accessLogs,
  };
}

export function deleteAndPurgeFamilyEmergencyVault({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  unlockedSessions.delete(scope);

  if (!storage) {
    return {
      purged: false,
      consent: {
        ...createDefaultConsentModel(scope),
        status: CONSENT_STATUS.REVOKED,
        revokedAt: now,
      },
    };
  }

  const env = readEnvelope(storage);
  const purged = removeOrUpdateActor(storage, env, scope);

  return {
    purged,
    consent: {
      ...createDefaultConsentModel(scope),
      status: CONSENT_STATUS.REVOKED,
      revokedAt: now,
    },
  };
}

export function cacheOfflineGuidanceContext({
  countryCode,
  languageCode,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) return { cached: false };
  const env = readEnvelope(storage);
  const record = env.actors?.[scope];
  const evaluated = evaluateConsentStatus(record?.consent, now);
  if (!evaluated.isActive) return { cached: false, reason: 'CONSENT_REQUIRED' };

  const actors = { ...(env.actors || {}) };
  actors[scope] = {
    ...record,
    offlineCachedContext: {
      countryCode: String(countryCode || 'AE').toUpperCase(),
      languageCode: String(languageCode || 'en').toLowerCase(),
      cachedAt: now,
    },
  };
  const written = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { cached: written, offlineCachedContext: actors[scope].offlineCachedContext };
}
