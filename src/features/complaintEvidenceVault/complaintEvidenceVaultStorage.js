/**
 * Civic Complaint Evidence Vault — Consent-gated, leak-guarded local storage adapter (#7340)
 *
 * Uses the exact allowlisted key `chs_complaint_evidence_vault_v1` in
 * `sensitiveStorageGuardService.js` and keeps isolated per-scope records inside an envelope.
 * Refuses to write unless opt-in consent is granted, runs leak-guard inspection before every
 * write, and handles corrupted JSON / storage failures transparently.
 */

import { inspectStorageWrite } from '../../services/sensitiveStorageGuardService.js';
import { createEmptyVaultState, VAULT_SCHEMA_VERSION } from './complaintEvidenceVaultEngine.js';

export const VAULT_STORAGE_KEY = 'chs_complaint_evidence_vault_v1';

const sanitizeScope = (scopeId) => {
  const cleaned = String(scopeId || 'guest').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 48);
  return cleaned || 'guest';
};

const getDefaultStorage = () => {
  try {
    return typeof globalThis !== 'undefined' && globalThis.localStorage ? globalThis.localStorage : null;
  } catch {
    return null;
  }
};

function readEnvelope(storage) {
  if (!storage) return { ok: false, error: 'storage_unavailable', envelope: { schemaVersion: VAULT_SCHEMA_VERSION, scopes: {} } };
  let raw;
  try {
    raw = storage.getItem(VAULT_STORAGE_KEY);
  } catch {
    return { ok: false, error: 'storage_read_failed', envelope: { schemaVersion: VAULT_SCHEMA_VERSION, scopes: {} } };
  }
  if (!raw) {
    return { ok: true, empty: true, envelope: { schemaVersion: VAULT_SCHEMA_VERSION, scopes: {} } };
  }
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.scopes !== 'object' || Array.isArray(parsed.scopes)) {
      return { ok: false, error: 'corrupted_data', envelope: { schemaVersion: VAULT_SCHEMA_VERSION, scopes: {} } };
    }
    return { ok: true, empty: false, envelope: parsed };
  } catch {
    return { ok: false, error: 'corrupted_data', envelope: { schemaVersion: VAULT_SCHEMA_VERSION, scopes: {} } };
  }
}

/**
 * Loads the isolated vault state for the given scope.
 */
export function loadVaultState(scopeId = 'guest', options = {}) {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  const nowMs = typeof options.now === 'function' ? options.now() : Date.now();
  const scope = sanitizeScope(scopeId);
  const env = readEnvelope(storage);
  if (!env.ok) {
    return {
      ok: false,
      error: env.error,
      state: createEmptyVaultState(nowMs),
      corrupted: env.error === 'corrupted_data',
    };
  }
  const saved = env.envelope.scopes[scope];
  if (!saved || typeof saved !== 'object' || saved.schemaVersion !== VAULT_SCHEMA_VERSION) {
    return { ok: true, empty: true, state: createEmptyVaultState(nowMs) };
  }
  return { ok: true, empty: false, state: saved };
}

/**
 * Persists the isolated vault state ONLY when opt-in consent is granted and leak guard passes.
 */
export function saveVaultState(state, scopeId = 'guest', options = {}) {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  if (!state?.consent?.granted || !state?.consent?.purposes?.localStorage) {
    return { ok: false, error: 'consent_required', message: 'Consent must be granted before saving to browser storage.' };
  }
  if (!storage) {
    return { ok: false, error: 'storage_unavailable', message: 'Browser local storage is unavailable in this environment.' };
  }

  const scope = sanitizeScope(scopeId);
  const env = readEnvelope(storage);
  const nextEnvelope = {
    schemaVersion: VAULT_SCHEMA_VERSION,
    scopes: {
      ...(env.ok ? env.envelope.scopes : {}),
      [scope]: state,
    },
  };

  const payload = JSON.stringify(nextEnvelope);
  const guard = inspectStorageWrite(VAULT_STORAGE_KEY, payload, 'localStorage');
  if (!guard.allowed) {
    return {
      ok: false,
      error: guard.violationType || 'leak_guard_blocked',
      message: guard.reason || 'Leak guard blocked this storage write.',
    };
  }

  try {
    storage.setItem(VAULT_STORAGE_KEY, payload);
    return { ok: true };
  } catch {
    return { ok: false, error: 'storage_write_failed', message: 'Could not save to browser storage (quota exceeded or restricted mode).' };
  }
}

/**
 * Removes ONLY the current scope's vault state without affecting other scopes.
 */
export function clearVaultScope(scopeId = 'guest', options = {}) {
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();
  if (!storage) return { ok: false, error: 'storage_unavailable' };
  const scope = sanitizeScope(scopeId);
  const env = readEnvelope(storage);
  if (!env.ok && env.error === 'corrupted_data') {
    try {
      storage.removeItem(VAULT_STORAGE_KEY);
      return { ok: true, recoveredFromCorruption: true };
    } catch {
      return { ok: false, error: 'storage_write_failed' };
    }
  }
  const scopes = { ...(env.envelope.scopes || {}) };
  delete scopes[scope];
  try {
    if (Object.keys(scopes).length === 0) {
      storage.removeItem(VAULT_STORAGE_KEY);
    } else {
      storage.setItem(
        VAULT_STORAGE_KEY,
        JSON.stringify({ schemaVersion: VAULT_SCHEMA_VERSION, scopes })
      );
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'storage_write_failed' };
  }
}
