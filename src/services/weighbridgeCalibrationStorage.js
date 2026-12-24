/**
 * @file weighbridgeCalibrationStorage.js
 * @description Consent-gated, account-isolated local browser storage for the Public Weighbridge
 * Calibration and Market Measurement Complaint Guide (#4349).
 *
 * Security & Privacy Guarantees:
 * - Key `chs_weighbridge_calibration_v1` is registered in `STORAGE_INVENTORY_ALLOWLIST`.
 * - Storage envelope isolates `guest_local` and `acct_<actorId>` scopes so switching accounts
 *   on the same device never leaks private weighment slips, drafts, or evidence summaries.
 * - Uses `safeStorageWrite` and rejects any payload containing personal identifiers or raw bytes.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenWeighbridgePII,
  migrateWeighbridgeState,
  rollbackWeighbridgeState,
} from './weighbridgeCalibrationService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const WEIGHBRIDGE_CALIBRATION_STORAGE_KEY = 'chs_weighbridge_calibration_v1';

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
    const raw = storage.getItem(WEIGHBRIDGE_CALIBRATION_STORAGE_KEY);
    if (!raw) return { schemaVersion: SCHEMA_VERSION, scopes: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
      return parsed;
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      scopes: {
        guest_local: migrateWeighbridgeState(parsed),
      },
    };
  } catch {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
}

export function createDefaultWeighbridgeState() {
  return migrateWeighbridgeState(null);
}

/**
 * Loads consent-gated state strictly for the requested account scope.
 */
export function loadWeighbridgeState({ storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  const scopeKey = resolveScopeKey(actorId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scopeKey];
  if (!scoped) return createDefaultWeighbridgeState();
  return migrateWeighbridgeState(scoped);
}

/**
 * Saves state only when explicit storage consent is granted and zero PII/raw bytes are present.
 */
export function saveWeighbridgeState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'storage_unavailable' };

  if (hasForbiddenWeighbridgePII(state)) {
    return { ok: false, reason: 'forbidden_pii' };
  }

  const normalized = migrateWeighbridgeState(state);
  if (!normalized.consentGranted) {
    return { ok: false, reason: 'consent_required' };
  }

  // Strip any accidental binary fields before persistence.
  const sanitizedState = {
    ...normalized,
    attachmentSummaries: (normalized.attachmentSummaries || []).map((a) => ({
      id: a.id,
      displayName: a.displayName,
      mime: a.mime,
      finalBytes: a.finalBytes,
      sha256: a.sha256,
      removed: Array.isArray(a.removed) ? a.removed : [],
      preparedAt: a.preparedAt || '',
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

  const written = safeStorageWrite(WEIGHBRIDGE_CALIBRATION_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, reason: written ? 'saved' : 'guard_rejected' };
}

/**
 * Clears storage for a single account scope (or all scopes when `allScopes: true`).
 */
export function clearWeighbridgeState({ storage: customStorage, actorId = null, allScopes = false } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return false;
  if (allScopes) {
    storage.removeItem(WEIGHBRIDGE_CALIBRATION_STORAGE_KEY);
    return true;
  }
  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  if (!envelope.scopes || !(scopeKey in envelope.scopes)) return true;
  const remaining = { ...envelope.scopes };
  delete remaining[scopeKey];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(WEIGHBRIDGE_CALIBRATION_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    WEIGHBRIDGE_CALIBRATION_STORAGE_KEY,
    { schemaVersion: SCHEMA_VERSION, scopes: remaining },
    storage
  );
}

/**
 * Rolls back a migrated state snapshot for the current account scope.
 */
export function rollbackStoredWeighbridgeState({ storage: customStorage, actorId = null } = {}) {
  const current = loadWeighbridgeState({ storage: customStorage, actorId });
  return rollbackWeighbridgeState(current);
}
