/**
 * Consent-gated, actor-scoped local storage for Cross-Border Online Scam and
 * Cybercrime Reporting Guide (#3960).
 *
 * - Allowlisted in `STORAGE_INVENTORY_ALLOWLIST` under `chs_cross_border_scam_guide_v1`.
 * - Persists ONLY after explicit opt-in user consent (`storageConsentGranted: true`).
 * - Enforces bounded retention (`7`, `30`, `90` days) with auto-expiry on read.
 * - Supports opt-in revocable share grants, per-grant revocation, and immediate full purge.
 * - Blocks OTPs, passwords, PINs, CVVs, full card numbers, Aadhaar, PAN, passport numbers,
 *   phone numbers, emails, IFSC codes, remote-access codes, JWTs, and base64 scans.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  ALLOWED_RETENTION_DAYS,
  CONSENT_STATUS,
  DEFAULT_RETENTION_DAYS,
  SCHEMA_VERSION,
  SHARE_SCOPES,
} from '../data/crossBorderScamGuideData.js';
import {
  createDefaultConsentModel,
  createShareGrant,
  createUserControlledDataModel,
  evaluateConsentStatus,
  evaluateShareGrantAccess,
  parseIsoDateToUtcMs,
  revokeShareGrant,
  validateNoProhibitedSecretsOrPII,
  validateUserControlledDataModel,
} from './crossBorderScamGuideService.js';

export const CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY = 'chs_cross_border_scam_guide_v1';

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
    const raw = storage.getItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY);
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
  return safeStorageWrite(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY, envelope, storage);
}

export function getCrossBorderScamConsent({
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
  return { ...consent, status: evaluated.status };
}

export function setCrossBorderScamConsent({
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
    delete actors[scope];
    let persisted;
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY);
        persisted = true;
      } catch {
        persisted = false;
      }
    } else {
      persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    }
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
  const nowMs = parseIsoDateToUtcMs(now) ?? Date.now();
  const grantedAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + validRetention * 24 * 60 * 60 * 1000).toISOString();

  const existingData = actors[scope]?.data || createUserControlledDataModel();
  const consent = {
    schemaVersion: SCHEMA_VERSION,
    actorScope: scope,
    storageConsentGranted: true,
    shareOptIn: Boolean(shareOptIn),
    retentionDays: validRetention,
    grantedAt,
    expiresAt,
    revokedAt: null,
    status: CONSENT_STATUS.ACTIVE,
  };

  actors[scope] = { consent, data: existingData };
  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consent, persisted };
}

export function saveCrossBorderScamUserData({
  userData,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  if (!storage || !userData || typeof userData !== 'object') {
    return { saved: false, reason: 'INVALID_INPUT' };
  }

  const secretCheck = validateNoProhibitedSecretsOrPII(userData);
  if (!secretCheck.safe) {
    return {
      saved: false,
      reason: `PROHIBITED_SENSITIVE_DATA:${secretCheck.violations.join(',')}`,
    };
  }

  const scope = resolveActorScope(actorId);
  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  const consentEval = evaluateConsentStatus(actorRecord?.consent, now);
  if (!consentEval.isActive) {
    if (consentEval.isExpired) {
      delete env.actors[scope];
      writeEnvelope(storage, { version: SCHEMA_VERSION, actors: env.actors });
      return { saved: false, reason: 'CONSENT_EXPIRED' };
    }
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }

  const normalizedData = createUserControlledDataModel({
    ...(actorRecord.data || {}),
    ...userData,
    updatedAt: now,
  });

  const modelValidation = validateUserControlledDataModel(normalizedData);
  if (!modelValidation.valid) {
    return { saved: false, reason: modelValidation.errors.join('; ') };
  }

  const nextActors = {
    ...env.actors,
    [scope]: {
      consent: actorRecord.consent,
      data: normalizedData,
    },
  };
  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
  return {
    saved: persisted,
    reason: persisted ? null : 'STORAGE_GUARD_BLOCKED',
    data: persisted ? normalizedData : null,
  };
}

export function loadCrossBorderScamUserData({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) {
    return {
      consent: createDefaultConsentModel(scope),
      data: null,
      expired: false,
    };
  }

  const env = readEnvelope(storage);
  const actorRecord = env.actors?.[scope];
  if (!actorRecord || !actorRecord.consent) {
    return {
      consent: createDefaultConsentModel(scope),
      data: null,
      expired: false,
    };
  }

  const consentEval = evaluateConsentStatus(actorRecord.consent, now);
  if (consentEval.isExpired) {
    const nextActors = { ...(env.actors || {}) };
    delete nextActors[scope];
    if (Object.keys(nextActors).length === 0) {
      try {
        storage.removeItem(CROSS_BORDER_SCAM_GUIDE_STORAGE_KEY);
      } catch {
        // ignore remove failure
      }
    } else {
      writeEnvelope(storage, { version: SCHEMA_VERSION, actors: nextActors });
    }
    return {
      consent: { ...actorRecord.consent, status: CONSENT_STATUS.EXPIRED },
      data: null,
      expired: true,
    };
  }

  if (!consentEval.isActive) {
    return {
      consent: { ...actorRecord.consent, status: consentEval.status },
      data: null,
      expired: false,
    };
  }

  const loaded = actorRecord.data || createUserControlledDataModel();
  const activeGrants = (loaded.shareGrants || []).map((g) => ({
    ...g,
    status: evaluateShareGrantAccess(g, now).status,
  }));

  return {
    consent: { ...actorRecord.consent, status: CONSENT_STATUS.ACTIVE },
    data: { ...loaded, shareGrants: activeGrants },
    expired: false,
  };
}

export function issueStoredShareGrant({
  scope = SHARE_SCOPES.CHECKLIST_ONLY,
  ttlHours = 24,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const loaded = loadCrossBorderScamUserData({ storage, actorId, now });
  if (loaded.consent.status !== CONSENT_STATUS.ACTIVE) {
    return { issued: false, reason: 'CONSENT_REQUIRED' };
  }
  if (!loaded.consent.shareOptIn) {
    return { issued: false, reason: 'SHARE_OPT_IN_REQUIRED' };
  }

  const grant = createShareGrant({ scope, ttlHours, now });
  const nextGrants = [...(loaded.data?.shareGrants || []), grant];
  const saved = saveCrossBorderScamUserData({
    userData: { shareGrants: nextGrants },
    storage,
    actorId,
    now,
  });

  return {
    issued: saved.saved,
    reason: saved.reason,
    grant: saved.saved ? grant : null,
    data: saved.data || null,
  };
}

export function revokeStoredShareGrant({
  grantId,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const loaded = loadCrossBorderScamUserData({ storage, actorId, now });
  if (loaded.consent.status !== CONSENT_STATUS.ACTIVE || !loaded.data) {
    return { revoked: false, reason: 'CONSENT_REQUIRED' };
  }

  const nextGrants = revokeShareGrant(loaded.data.shareGrants || [], grantId, now);
  const saved = saveCrossBorderScamUserData({
    userData: { shareGrants: nextGrants },
    storage,
    actorId,
    now,
  });
  return {
    revoked: saved.saved,
    data: saved.data || null,
  };
}

export function revokeAllCrossBorderScamDataAndPurge({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  return setCrossBorderScamConsent({
    granted: false,
    storage,
    actorId,
    now,
  });
}
