/**
 * @file busPassNavigatorStorage.js
 * @description Consent-gated, account-isolated local browser storage for the Government
 * Bus Pass Eligibility, Renewal and Concession Dispute Navigator (#4348).
 *
 * Security & Privacy Guarantees:
 * - Key `chs_bus_pass_navigator_v1` is registered in `STORAGE_INVENTORY_ALLOWLIST`.
 * - Storage envelope isolates `guest_local` and `acct_<actorId>` scopes so switching
 *   accounts on a shared device never leaks private drafts or evidence indexes.
 * - Uses `safeStorageWrite` and rejects any payload containing PII or raw bytes.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenBusPassPII,
  migrateBusPassNavigatorState,
  rollbackBusPassNavigatorState,
} from './busPassNavigatorService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const BUS_PASS_NAVIGATOR_STORAGE_KEY = 'chs_bus_pass_navigator_v1';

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
    const raw = storage.getItem(BUS_PASS_NAVIGATOR_STORAGE_KEY);
    if (!raw) return { schemaVersion: SCHEMA_VERSION, scopes: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
      return parsed;
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      scopes: {
        guest_local: migrateBusPassNavigatorState(parsed),
      },
    };
  } catch {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
}

export function createDefaultBusPassNavigatorState() {
  return migrateBusPassNavigatorState(null);
}

export function loadBusPassNavigatorState({ storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  const scopeKey = resolveScopeKey(actorId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scopeKey];
  if (!scoped) return createDefaultBusPassNavigatorState();
  return migrateBusPassNavigatorState(scoped);
}

export function saveBusPassNavigatorState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'storage_unavailable' };

  if (hasForbiddenBusPassPII(state)) {
    return { ok: false, reason: 'forbidden_pii' };
  }

  const normalized = migrateBusPassNavigatorState(state);
  if (!normalized.consentGranted) {
    return { ok: false, reason: 'consent_required' };
  }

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

  const written = safeStorageWrite(BUS_PASS_NAVIGATOR_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, reason: written ? 'saved' : 'guard_rejected' };
}

export function clearBusPassNavigatorState({ storage: customStorage, actorId = null, allScopes = false } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return false;
  if (allScopes) {
    storage.removeItem(BUS_PASS_NAVIGATOR_STORAGE_KEY);
    return true;
  }
  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  if (!envelope.scopes || !(scopeKey in envelope.scopes)) return true;
  const remaining = { ...envelope.scopes };
  delete remaining[scopeKey];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(BUS_PASS_NAVIGATOR_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    BUS_PASS_NAVIGATOR_STORAGE_KEY,
    { schemaVersion: SCHEMA_VERSION, scopes: remaining },
    storage
  );
}

export function rollbackStoredBusPassNavigatorState({ storage: customStorage, actorId = null } = {}) {
  const current = loadBusPassNavigatorState({ storage: customStorage, actorId });
  return rollbackBusPassNavigatorState(current);
}
