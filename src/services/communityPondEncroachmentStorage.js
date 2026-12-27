/**
 * @file communityPondEncroachmentStorage.js
 * @description Consent-gated, account-isolated browser storage for Community Pond
 * Encroachment Complaint Evidence and Restoration Follow-Up (#6088).
 *
 * Uses allowlisted key `chs_pond_encroachment_v1` via sensitiveStorageGuardService.
 * Never persists raw files, passwords, OTPs, Aadhaar, PAN, phone, email, IFSC, or
 * exact GPS coordinates.
 */

import {
  POND_SCHEMA_VERSION,
  createEmptyPondDraft,
  detectSensitiveLocationExposure,
  hasForbiddenPondPII,
  migratePondDraftState,
} from './communityPondEncroachmentService.js';
import { inspectStorageWrite, safeStorageWrite } from './sensitiveStorageGuardService.js';

export const POND_ENCROACHMENT_STORAGE_KEY = 'chs_pond_encroachment_v1';

function getBrowserStorage(customStorage) {
  if (customStorage) return customStorage;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) return globalThis.localStorage;
  return null;
}

function actorBucketKey(actorId) {
  return actorId ? `user:${String(actorId).slice(0, 64)}` : 'guest';
}

function readEnvelope(storage) {
  if (!storage) return { version: POND_SCHEMA_VERSION, accounts: {} };
  try {
    const raw = storage.getItem(POND_ENCROACHMENT_STORAGE_KEY);
    if (!raw) return { version: POND_SCHEMA_VERSION, accounts: {} };
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.accounts && typeof parsed.accounts === 'object') {
      return parsed;
    }
    if (parsed && typeof parsed === 'object') {
      const migrated = migratePondDraftState(parsed);
      return {
        version: POND_SCHEMA_VERSION,
        accounts: { [actorBucketKey(migrated.actorId)]: migrated },
      };
    }
  } catch {
    return { version: POND_SCHEMA_VERSION, accounts: {} };
  }
  return { version: POND_SCHEMA_VERSION, accounts: {} };
}

export function loadPondDraftState({ storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  const envelope = readEnvelope(storage);
  const raw = envelope.accounts?.[actorBucketKey(actorId)] || null;
  return migratePondDraftState(raw ? { ...raw, actorId } : { actorId });
}

export function savePondDraftState(draft, { storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) {
    return { ok: false, reason: 'STORAGE_UNAVAILABLE' };
  }

  const normalized = migratePondDraftState({
    ...draft,
    actorId: actorId || null,
    updatedAt: draft?.updatedAt || new Date().toISOString(),
  });

  if (!normalized.consentGranted) {
    return { ok: false, reason: 'CONSENT_REQUIRED' };
  }
  if (hasForbiddenPondPII(normalized)) {
    return { ok: false, reason: 'PII_BLOCKED' };
  }
  if (detectSensitiveLocationExposure(normalized).exposed) {
    return { ok: false, reason: 'SENSITIVE_LOCATION_BLOCKED' };
  }

  const envelope = readEnvelope(storage);
  const nextEnvelope = {
    version: POND_SCHEMA_VERSION,
    accounts: {
      ...envelope.accounts,
      [actorBucketKey(actorId)]: normalized,
    },
  };

  const serialized = JSON.stringify(nextEnvelope);
  const guard = inspectStorageWrite(POND_ENCROACHMENT_STORAGE_KEY, serialized);
  if (!guard.allowed) {
    return { ok: false, reason: guard.violations?.[0] || 'STORAGE_GUARD_BLOCKED' };
  }

  if (customStorage) {
    try {
      customStorage.setItem(POND_ENCROACHMENT_STORAGE_KEY, serialized);
      return { ok: true, state: normalized };
    } catch {
      return { ok: false, reason: 'STORAGE_WRITE_FAILED' };
    }
  }

  const written = safeStorageWrite(POND_ENCROACHMENT_STORAGE_KEY, serialized);
  return written ? { ok: true, state: normalized } : { ok: false, reason: 'STORAGE_WRITE_FAILED' };
}

export function clearPondDraftState({ storage: customStorage, actorId = null } = {}) {
  const storage = getBrowserStorage(customStorage);
  if (!storage) return { ok: false, reason: 'STORAGE_UNAVAILABLE' };

  const envelope = readEnvelope(storage);
  const bucket = actorBucketKey(actorId);
  if (envelope.accounts && bucket in envelope.accounts) {
    const rest = { ...envelope.accounts };
    delete rest[bucket];
    try {
      if (Object.keys(rest).length === 0) {
        storage.removeItem(POND_ENCROACHMENT_STORAGE_KEY);
      } else {
        storage.setItem(
          POND_ENCROACHMENT_STORAGE_KEY,
          JSON.stringify({ version: POND_SCHEMA_VERSION, accounts: rest })
        );
      }
      return { ok: true, state: createEmptyPondDraft(actorId) };
    } catch {
      return { ok: false, reason: 'STORAGE_CLEAR_FAILED' };
    }
  }
  return { ok: true, state: createEmptyPondDraft(actorId) };
}
