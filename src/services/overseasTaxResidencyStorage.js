/**
 * Consent-Gated Local Storage for Overseas Indian Tax Residency Navigator (#3948)
 *
 * - Allowlisted in `STORAGE_INVENTORY_ALLOWLIST` as `chs_overseas_tax_residency_v1`.
 * - Persists ONLY after explicit opt-in consent (`storageConsentGranted: true`).
 * - Enforces bounded retention (`7`, `30`, or `90` days) and auto-purges expired records on read.
 * - Supports opt-in revocable share grants and immediate purge on consent withdrawal.
 * - Rejects passwords, OTPs, PAN, Aadhaar, SSN/ITIN, passport numbers, phone/email, IFSC, and scans.
 */

import { getCurrentActor } from './accessControl.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  ALLOWED_RETENTION_DAYS,
  CONSENT_STATUS,
  DEFAULT_RETENTION_DAYS,
  SCHEMA_VERSION,
  SHARE_SCOPES,
} from '../data/overseasTaxResidencyData.js';
import {
  createDefaultConsentModel,
  createShareGrant,
  createUserControlledDataModel,
  evaluateConsentStatus,
  evaluateShareGrantAccess,
  parseIsoDateUtcMs,
  revokeShareGrant,
  validateNoCredentialsOrSensitiveData,
  validateUserControlledDataModel,
} from './overseasTaxResidencyService.js';

export const OVERSEAS_TAX_RESIDENCY_STORAGE_KEY = 'chs_overseas_tax_residency_v1';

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
    const raw = storage.getItem(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY);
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
  return safeStorageWrite(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY, envelope, storage);
}

export function getTaxNavigatorConsent({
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

export function setTaxNavigatorConsent({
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
        storage.removeItem(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY);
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

  const boundedDays = ALLOWED_RETENTION_DAYS.includes(retentionDays)
    ? retentionDays
    : DEFAULT_RETENTION_DAYS;
  const nowMs = parseIsoDateUtcMs(now) ?? Date.now();
  const expiresAt = new Date(nowMs + boundedDays * 24 * 60 * 60 * 1000).toISOString();

  const consent = {
    actorId: scope,
    storageConsentGranted: true,
    shareOptIn: Boolean(shareOptIn),
    retentionDays: boundedDays,
    status: CONSENT_STATUS.ACTIVE,
    grantedAt: new Date(nowMs).toISOString(),
    expiresAt,
    revokedAt: null,
  };

  actors[scope] = {
    consent,
    data: actors[scope]?.data || createUserControlledDataModel(),
  };

  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return { consent, persisted };
}

export function saveTaxNavigatorProgress({
  userData,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  const consent = getTaxNavigatorConsent({ storage, actorId: scope, now });
  if (consent.status !== CONSENT_STATUS.ACTIVE) {
    return { saved: false, reason: 'CONSENT_REQUIRED', consent };
  }

  const normalized = createUserControlledDataModel({
    ...(userData || {}),
    updatedAt: now,
  });

  const pii = validateNoCredentialsOrSensitiveData(normalized);
  if (!pii.valid) {
    return {
      saved: false,
      reason: 'PROHIBITED_SENSITIVE_DATA',
      violations: pii.violations,
    };
  }

  const validation = validateUserControlledDataModel(normalized);
  if (!validation.valid) {
    return {
      saved: false,
      reason: 'VALIDATION_FAILED',
      errors: validation.errors,
    };
  }

  const env = readEnvelope(storage);
  const actors = {
    ...(env.actors || {}),
    [scope]: {
      consent,
      data: normalized,
    },
  };

  const persisted = writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
  return {
    saved: persisted,
    reason: persisted ? 'SAVED' : 'STORAGE_WRITE_BLOCKED',
    data: persisted ? normalized : null,
  };
}

export function loadTaxNavigatorProgress({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const scope = resolveActorScope(actorId);
  if (!storage) {
    return { consent: createDefaultConsentModel(scope), data: null, expired: false };
  }

  const env = readEnvelope(storage);
  const entry = env.actors?.[scope];
  if (!entry || !entry.consent) {
    return { consent: createDefaultConsentModel(scope), data: null, expired: false };
  }

  const evalConsent = evaluateConsentStatus(entry.consent, now);
  if (evalConsent.isExpired) {
    const actors = { ...(env.actors || {}) };
    delete actors[scope];
    if (Object.keys(actors).length === 0) {
      try {
        storage.removeItem(OVERSEAS_TAX_RESIDENCY_STORAGE_KEY);
      } catch {
        // Ignore cleanup failure
      }
    } else {
      writeEnvelope(storage, { version: SCHEMA_VERSION, actors });
    }
    return {
      consent: { ...entry.consent, status: CONSENT_STATUS.EXPIRED },
      data: null,
      expired: true,
    };
  }

  if (!evalConsent.isActive) {
    return {
      consent: { ...entry.consent, status: evalConsent.status },
      data: null,
      expired: false,
    };
  }

  const activeData = entry.data ? createUserControlledDataModel(entry.data) : createUserControlledDataModel();
  const updatedGrants = (activeData.shareGrants || []).map((grant) => {
    const access = evaluateShareGrantAccess(grant, now);
    return access.status === grant.status ? grant : { ...grant, status: access.status };
  });

  return {
    consent: { ...entry.consent, status: CONSENT_STATUS.ACTIVE },
    data: { ...activeData, shareGrants: updatedGrants },
    expired: false,
  };
}

export function issueTaxShareGrant({
  scope = SHARE_SCOPES.CHECKLIST_ONLY,
  ttlHours = 24,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const actorScope = resolveActorScope(actorId);
  const loaded = loadTaxNavigatorProgress({ storage, actorId: actorScope, now });
  if (loaded.consent.status !== CONSENT_STATUS.ACTIVE) {
    return { issued: false, reason: 'CONSENT_REQUIRED' };
  }
  if (!loaded.consent.shareOptIn) {
    return { issued: false, reason: 'SHARE_OPT_IN_REQUIRED' };
  }

  const grant = createShareGrant({ scope, ttlHours, now });
  const nextData = {
    ...(loaded.data || createUserControlledDataModel()),
    shareGrants: [...(loaded.data?.shareGrants || []), grant],
    updatedAt: now,
  };
  const saved = saveTaxNavigatorProgress({
    userData: nextData,
    storage,
    actorId: actorScope,
    now,
  });

  return {
    issued: saved.saved,
    reason: saved.saved ? 'ISSUED' : saved.reason,
    grant: saved.saved ? grant : null,
    data: saved.data,
  };
}

export function revokeTaxShareGrant({
  grantId,
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const actorScope = resolveActorScope(actorId);
  const loaded = loadTaxNavigatorProgress({ storage, actorId: actorScope, now });
  if (loaded.consent.status !== CONSENT_STATUS.ACTIVE || !loaded.data) {
    return { revoked: false, reason: 'NO_ACTIVE_DATA' };
  }

  const nextGrants = revokeShareGrant(loaded.data.shareGrants || [], grantId, now);
  const nextData = {
    ...loaded.data,
    shareGrants: nextGrants,
    updatedAt: now,
  };
  const saved = saveTaxNavigatorProgress({
    userData: nextData,
    storage,
    actorId: actorScope,
    now,
  });

  return {
    revoked: saved.saved,
    data: saved.data,
  };
}

export function revokeAllTaxNavigatorDataAndPurge({
  storage = resolveStorage(),
  actorId = null,
  now = new Date().toISOString(),
} = {}) {
  const result = setTaxNavigatorConsent({
    granted: false,
    storage,
    actorId,
    now,
  });
  return { purged: result.persisted, consent: result.consent };
}
