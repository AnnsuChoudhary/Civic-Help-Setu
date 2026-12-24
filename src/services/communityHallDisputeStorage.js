/**
 * @file communityHallDisputeStorage.js
 * @description Consent-gated, account-isolated local browser storage for the
 * Public Community Hall Booking, Fee and Cancellation Dispute Assistant (#4347).
 *
 * Security & Privacy Guarantees:
 * - Key `chs_community_hall_dispute_v1` is registered in `STORAGE_INVENTORY_ALLOWLIST`.
 * - Storage envelope isolates `guest_local` and `acct_<actorId>` scopes so switching
 *   accounts on a shared browser never leaks private drafts or evidence indexes.
 * - Uses `safeStorageWrite` and rejects any payload containing PII or raw bytes.
 */

import {
  SCHEMA_VERSION,
  hasForbiddenCommunityHallPII,
  migrateCommunityHallDisputeState,
  rollbackCommunityHallDisputeState,
} from './communityHallDisputeService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const COMMUNITY_HALL_DISPUTE_STORAGE_KEY = 'chs_community_hall_dispute_v1';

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
    const raw = storage.getItem(COMMUNITY_HALL_DISPUTE_STORAGE_KEY);
    if (!raw) return { schemaVersion: SCHEMA_VERSION, scopes: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.scopes && typeof parsed.scopes === 'object') {
      return parsed;
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      scopes: {
        guest_local: migrateCommunityHallDisputeState(parsed),
      },
    };
  } catch {
    return { schemaVersion: SCHEMA_VERSION, scopes: {} };
  }
}

export function createDefaultCommunityHallDisputeState() {
  return migrateCommunityHallDisputeState(null);
}

export function loadCommunityHallDisputeState({ storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  const scopeKey = resolveScopeKey(actorId);
  const envelope = readEnvelope(storage);
  const scoped = envelope.scopes?.[scopeKey];
  if (!scoped) return createDefaultCommunityHallDisputeState();
  return migrateCommunityHallDisputeState(scoped);
}

export function saveCommunityHallDisputeState(state, { storage: customStorage, actorId = null } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'storage_unavailable' };

  if (hasForbiddenCommunityHallPII(state)) {
    return { ok: false, reason: 'forbidden_pii' };
  }

  const normalized = migrateCommunityHallDisputeState(state);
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

  const written = safeStorageWrite(COMMUNITY_HALL_DISPUTE_STORAGE_KEY, nextEnvelope, storage);
  return { ok: written, reason: written ? 'saved' : 'guard_rejected' };
}

export function clearCommunityHallDisputeState({ storage: customStorage, actorId = null, allScopes = false } = {}) {
  const storage = resolveBrowserStorage(customStorage);
  if (!storage) return false;
  if (allScopes) {
    storage.removeItem(COMMUNITY_HALL_DISPUTE_STORAGE_KEY);
    return true;
  }
  const envelope = readEnvelope(storage);
  const scopeKey = resolveScopeKey(actorId);
  if (!envelope.scopes || !(scopeKey in envelope.scopes)) return true;
  const remaining = { ...envelope.scopes };
  delete remaining[scopeKey];
  if (Object.keys(remaining).length === 0) {
    storage.removeItem(COMMUNITY_HALL_DISPUTE_STORAGE_KEY);
    return true;
  }
  return safeStorageWrite(
    COMMUNITY_HALL_DISPUTE_STORAGE_KEY,
    { schemaVersion: SCHEMA_VERSION, scopes: remaining },
    storage
  );
}

export function rollbackStoredCommunityHallDisputeState({ storage: customStorage, actorId = null } = {}) {
  const current = loadCommunityHallDisputeState({ storage: customStorage, actorId });
  return rollbackCommunityHallDisputeState(current);
}
