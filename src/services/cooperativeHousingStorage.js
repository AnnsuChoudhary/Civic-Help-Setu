/**
 * @file cooperativeHousingStorage.js
 * @description Consent-gated, account-isolated browser storage for Cooperative Housing Society
 * Public Record and Registrar Complaint Preparation (#4350).
 *
 * Uses STORAGE_INVENTORY_ALLOWLIST key `chs_cooperative_housing_v1` via
 * `inspectStorageWrite` / `safeStorageWrite` and isolates drafts by `actorId`.
 * Never persists raw file bytes, Aadhaar, PAN, phone numbers, email, IFSC, or tokens.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenCooperativePII,
  migrateCooperativeHousingState,
  rollbackCooperativeHousingState,
} from './cooperativeHousingService.js';
import { inspectStorageWrite, safeStorageWrite } from './sensitiveStorageGuardService.js';

export const COOPERATIVE_HOUSING_STORAGE_KEY = 'chs_cooperative_housing_v1';

function getBrowserStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

function actorBucketKey(actorId) {
  return actorId ? `user:${String(actorId).slice(0, 64)}` : 'guest';
}

function readRootEnvelope(storage) {
  if (!storage) return { version: SCHEMA_VERSION, accounts: {} };
  try {
    const raw = storage.getItem(COOPERATIVE_HOUSING_STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, accounts: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.accounts && typeof parsed.accounts === 'object') {
      return parsed;
    }
    if (parsed && typeof parsed === 'object') {
      const migrated = migrateCooperativeHousingState(parsed);
      return {
        version: SCHEMA_VERSION,
        accounts: {
          [actorBucketKey(migrated.actorId)]: migrated,
        },
      };
    }
  } catch {
    return { version: SCHEMA_VERSION, accounts: {} };
  }
  return { version: SCHEMA_VERSION, accounts: {} };
}

/**
 * Loads only the active actor's (or guest session's) workspace state; never leaks across accounts.
 */
export function loadCooperativeHousingState({ storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  const envelope = readRootEnvelope(storage);
  const bucket = actorBucketKey(actorId);
  const rawAccountState = envelope.accounts?.[bucket] || null;
  const migrated = migrateCooperativeHousingState(
    rawAccountState ? { ...rawAccountState, actorId } : { actorId }
  );
  return migrated;
}

/**
 * Saves sanitized workspace metadata under consent gate + sensitiveStorageGuardService inspection.
 */
export function saveCooperativeHousingState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) {
    return { ok: false, reason: 'STORAGE_UNAVAILABLE' };
  }

  const normalized = migrateCooperativeHousingState({
    ...state,
    actorId: actorId || null,
    updatedAt: state?.updatedAt || new Date().toISOString(),
  });

  if (!normalized.consentGranted) {
    return { ok: false, reason: 'CONSENT_REQUIRED' };
  }

  // Strip raw binary file buffers before serialization so raw documents never enter localStorage.
  const sanitizedForStorage = {
    ...normalized,
    attachments: (normalized.attachments || []).map((att) => ({
      id: att.id,
      displayName: att.displayName,
      mime: att.mime,
      finalBytes: att.finalBytes,
      sha256: att.sha256,
      metadataRemoved: Array.isArray(att.metadataRemoved) ? [...att.metadataRemoved] : [],
      residualRiskNotice: att.residualRiskNotice || '',
      preparedAt: att.preparedAt || '',
    })),
  };

  if (hasForbiddenCooperativePII(sanitizedForStorage)) {
    return { ok: false, reason: 'PII_BLOCKED' };
  }

  const envelope = readRootEnvelope(storage);
  const nextEnvelope = {
    version: SCHEMA_VERSION,
    accounts: {
      ...(envelope.accounts || {}),
      [actorBucketKey(actorId)]: sanitizedForStorage,
    },
  };

  const guardCheck = inspectStorageWrite(COOPERATIVE_HOUSING_STORAGE_KEY, nextEnvelope, 'localStorage');
  if (!guardCheck.allowed) {
    return {
      ok: false,
      reason: guardCheck.violationType || 'STORAGE_GUARD_BLOCKED',
      patternMatched: guardCheck.patternMatched || null,
    };
  }

  const wrote = safeStorageWrite(COOPERATIVE_HOUSING_STORAGE_KEY, nextEnvelope, storage);
  return wrote ? { ok: true, state: sanitizedForStorage } : { ok: false, reason: 'WRITE_FAILED' };
}

/**
 * Clears only the specified actor's isolated bucket, or all buckets when clearAll is true.
 */
export function clearCooperativeHousingState({ storage: customStorage, actorId = null, clearAll = false } = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) return false;
  if (clearAll) {
    storage.removeItem(COOPERATIVE_HOUSING_STORAGE_KEY);
    return true;
  }
  const envelope = readRootEnvelope(storage);
  const bucket = actorBucketKey(actorId);
  if (!envelope.accounts || !(bucket in envelope.accounts)) return true;
  const remaining = { ...envelope.accounts };
  delete remaining[bucket];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(COOPERATIVE_HOUSING_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    COOPERATIVE_HOUSING_STORAGE_KEY,
    { version: SCHEMA_VERSION, accounts: remaining },
    storage
  );
}

/**
 * Rolls back a migrated stored state to its v0 snapshot without dropping draft text or checklist state.
 */
export function rollbackStoredCooperativeHousingState({ storage: customStorage, actorId = null } = {}) {
  const current = loadCooperativeHousingState({ storage: customStorage, actorId });
  return rollbackCooperativeHousingState(current);
}
