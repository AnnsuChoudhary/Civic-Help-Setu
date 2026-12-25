/**
 * @file dataQualityPortalStorage.js
 * @description Consent-gated, account-isolated browser storage for the Public Civic Data
 * Quality, Correction Request and Dataset Version Lineage Portal (#4906).
 *
 * Uses STORAGE_INVENTORY_ALLOWLIST key `chs_data_quality_portal_v1` via
 * `inspectStorageWrite` / `safeStorageWrite` and isolates drafts by `actorId`.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenDataQualityPII,
  migrateDataQualityPortalState,
  rollbackDataQualityPortalState,
} from './dataQualityPortalService.js';
import { inspectStorageWrite, safeStorageWrite } from './sensitiveStorageGuardService.js';

export const DATA_QUALITY_PORTAL_STORAGE_KEY = 'chs_data_quality_portal_v1';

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
    const raw = storage.getItem(DATA_QUALITY_PORTAL_STORAGE_KEY);
    if (!raw) return { version: SCHEMA_VERSION, accounts: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.accounts && typeof parsed.accounts === 'object') {
      return parsed;
    }
    if (parsed && typeof parsed === 'object') {
      const migrated = migrateDataQualityPortalState(parsed);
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

export function loadDataQualityPortalState({ storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  const envelope = readRootEnvelope(storage);
  const bucket = actorBucketKey(actorId);
  const rawAccountState = envelope.accounts?.[bucket] || null;
  return migrateDataQualityPortalState(
    rawAccountState ? { ...rawAccountState, actorId } : { actorId }
  );
}

export function saveDataQualityPortalState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) {
    return { ok: false, reason: 'STORAGE_UNAVAILABLE' };
  }

  const normalized = migrateDataQualityPortalState({
    ...state,
    actorId: actorId || null,
    updatedAt: state?.updatedAt || new Date().toISOString(),
  });

  if (!normalized.consentGranted) {
    return { ok: false, reason: 'CONSENT_REQUIRED' };
  }

  if (hasForbiddenDataQualityPII(normalized)) {
    return { ok: false, reason: 'PII_BLOCKED' };
  }

  const envelope = readRootEnvelope(storage);
  const nextEnvelope = {
    version: SCHEMA_VERSION,
    accounts: {
      ...(envelope.accounts || {}),
      [actorBucketKey(actorId)]: normalized,
    },
  };

  const guardCheck = inspectStorageWrite(
    DATA_QUALITY_PORTAL_STORAGE_KEY,
    nextEnvelope,
    'localStorage'
  );
  if (!guardCheck.allowed) {
    return {
      ok: false,
      reason: guardCheck.violationType || 'STORAGE_GUARD_BLOCKED',
      patternMatched: guardCheck.patternMatched || null,
    };
  }

  const wrote = safeStorageWrite(DATA_QUALITY_PORTAL_STORAGE_KEY, nextEnvelope, storage);
  return wrote ? { ok: true, state: normalized } : { ok: false, reason: 'WRITE_FAILED' };
}

export function clearDataQualityPortalState({
  storage: customStorage,
  actorId = null,
  clearAll = false,
} = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) return false;
  if (clearAll) {
    storage.removeItem(DATA_QUALITY_PORTAL_STORAGE_KEY);
    return true;
  }
  const envelope = readRootEnvelope(storage);
  const bucket = actorBucketKey(actorId);
  if (!envelope.accounts || !(bucket in envelope.accounts)) return true;
  const remaining = { ...envelope.accounts };
  delete remaining[bucket];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(DATA_QUALITY_PORTAL_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    DATA_QUALITY_PORTAL_STORAGE_KEY,
    { version: SCHEMA_VERSION, accounts: remaining },
    storage
  );
}

export function rollbackStoredDataQualityPortalState({ storage: customStorage, actorId = null } = {}) {
  const current = loadDataQualityPortalState({ storage: customStorage, actorId });
  return rollbackDataQualityPortalState(current);
}
