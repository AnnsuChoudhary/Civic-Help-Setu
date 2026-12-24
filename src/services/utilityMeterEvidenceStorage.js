/**
 * @file utilityMeterEvidenceStorage.js
 * @description Consent-gated, account-isolated local storage for the Public Utility Meter
 * Reading and Estimated Bill Correction Evidence Workspace (#4351).
 *
 * Privacy & Isolation Guarantees:
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_utility_meter_evidence_v1`.
 * - Scoped by `actorId` (`acct_<id>` or `guest_local`) so switching accounts on the same
 *   browser never exposes another account's readings, inspection notes, or drafts.
 * - Uses `safeStorageWrite` to enforce zero raw file bytes, data URLs, Aadhaar, PAN,
 *   full account numbers, phone numbers, emails, or JWTs.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenUtilityPII,
  migrateUtilityMeterState,
  rollbackUtilityMeterState,
} from './utilityMeterEvidenceService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const UTILITY_METER_STORAGE_KEY = 'chs_utility_meter_evidence_v1';

function resolveBrowserStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function resolveScopeKey(actorId) {
  if (!actorId || typeof actorId !== 'string') return 'guest_local';
  const clean = actorId.trim().replace(/[^A-Za-z0-9_.-]/g, '_').slice(0, 64);
  return clean ? `acct_${clean}` : 'guest_local';
}

function readEnvelope(storage) {
  if (!storage || typeof storage.getItem !== 'function') {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
  try {
    const raw = storage.getItem(UTILITY_METER_STORAGE_KEY);
    if (!raw) return { schemaVersion: SCHEMA_VERSION, scopes: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
      return parsed;
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      scopes: {
        guest_local: migrateUtilityMeterState(parsed),
      },
    };
  } catch {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
}

export function createDefaultUtilityMeterState() {
  return migrateUtilityMeterState(null);
}

/**
 * Loads consent-gated state for a specific account scope (never leaks across accounts).
 */
export function loadUtilityMeterState({ storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  const scopeKey = resolveScopeKey(actorId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scopeKey];
  if (!scoped) return createDefaultUtilityMeterState();
  return migrateUtilityMeterState(scoped);
}

/**
 * Saves state only when consentGranted is true and payload passes PII/guard checks.
 */
export function saveUtilityMeterState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'storage_unavailable' };

  if (hasForbiddenUtilityPII(state)) {
    return { ok: false, reason: 'forbidden_pii' };
  }

  const normalized = migrateUtilityMeterState(state);
  if (!normalized.consentGranted) {
    return { ok: false, reason: 'consent_required' };
  }

  const sanitizedState = {
    ...normalized,
    attachmentSummaries: (normalized.attachmentSummaries || []).map((a) => ({
      id: a.id,
      displayName: a.displayName,
      mimeType: a.mimeType,
      finalBytes: a.finalBytes,
      sha256: a.sha256,
      removed: Array.isArray(a.metadata?.removed) ? a.metadata.removed : Array.isArray(a.removed) ? a.removed : [],
    })),
  };

  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  const nextEnvelope = {
    schemaVersion: SCHEMA_VERSION,
    scopes: {
      ...(envelope.scopes || {}),
      [scopeKey]: sanitizedState,
    },
  };

  const written = safeStorageWrite(UTILITY_METER_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, reason: written ? 'saved' : 'guard_rejected' };
}

/**
 * Clears only the specified account scope (or all scopes if `allScopes: true`).
 */
export function clearUtilityMeterState({ storage: customStorage, actorId = null, allScopes = false } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return false;
  if (allScopes) {
    storage.removeItem(UTILITY_METER_STORAGE_KEY);
    return true;
  }
  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  if (!envelope.scopes || !(scopeKey in envelope.scopes)) return true;
  const remaining = { ...envelope.scopes };
  delete remaining[scopeKey];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(UTILITY_METER_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    UTILITY_METER_STORAGE_KEY,
    { schemaVersion: SCHEMA_VERSION, scopes: remaining },
    storage
  );
}

/**
 * Rolls back a migrated stored state to its pre-migration snapshot.
 */
export function rollbackStoredUtilityMeterState({ storage: customStorage, actorId = null } = {}) {
  const current = loadUtilityMeterState({ storage: customStorage, actorId });
  return rollbackUtilityMeterState(current);
}
