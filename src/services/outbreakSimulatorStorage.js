/**
 * @file outbreakSimulatorStorage.js
 * @description Explicit-consent client-side persistence for the Public Health Outbreak
 * Information Simulator (#3540). Supports local guest mode and authenticated Civic Help
 * Setu actor scoping via `getCurrentActor()` without collecting sensitive personal data.
 */

import {
  OUTBREAK_SIM_SCHEMA_VERSION,
  findSensitivePersonalData,
  validatePersistedProgress,
} from '../data/outbreakSimulatorSchema.js';
import { getCurrentActor } from './accessControl.js';

export const OUTBREAK_SIM_STORAGE_PREFIX = Object.freeze({
  consent: 'civic_outbreak_sim_consent_v1',
  progress: 'civic_outbreak_sim_progress_v1',
});

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Resolves a non-sensitive storage namespace (`guest` or `user:<actorId>`).
 * Never stores raw email, phone, Aadhaar, or identity documents.
 */
export function resolveStorageScope(actor = undefined) {
  const active = actor === undefined ? getCurrentActor() : actor;
  if (active && typeof active.id === 'string' && active.id.trim().length > 0) {
    return `user:${active.id.trim()}`;
  }
  return 'guest';
}

export function getScopedStorageKeys(scope = resolveStorageScope()) {
  const safeScope = String(scope || 'guest').replace(/[^a-zA-Z0-9:_-]/g, '_');
  return {
    scope: safeScope,
    consentKey: `${OUTBREAK_SIM_STORAGE_PREFIX.consent}:${safeScope}`,
    progressKey: `${OUTBREAK_SIM_STORAGE_PREFIX.progress}:${safeScope}`,
  };
}

export function readStorageConsent({ storage = null, actor = undefined } = {}) {
  const store = resolveStorage(storage);
  if (!store) return false;
  const { consentKey } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    const raw = store.getItem(consentKey);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.granted === true;
  } catch {
    return false;
  }
}

export function grantStorageConsent({ storage = null, actor = undefined } = {}) {
  const store = resolveStorage(storage);
  if (!store) return false;
  const { consentKey, scope } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    store.setItem(
      consentKey,
      JSON.stringify({
        granted: true,
        scope,
        schemaVersion: OUTBREAK_SIM_SCHEMA_VERSION,
        grantedAt: new Date().toISOString(),
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function revokeStorageConsent({ storage = null, actor = undefined } = {}) {
  const store = resolveStorage(storage);
  if (!store) return false;
  const { consentKey } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    store.removeItem(consentKey);
    return true;
  } catch {
    return false;
  }
}

export function saveProgressWithConsent(session, { storage = null, actor = undefined } = {}) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, reason: 'storage_unavailable' };
  if (!readStorageConsent({ storage: store, actor })) {
    return { ok: false, reason: 'consent_required' };
  }

  const sensitiveFindings = findSensitivePersonalData(session);
  if (sensitiveFindings.length > 0) {
    return {
      ok: false,
      reason: 'sensitive_data_rejected',
      findings: sensitiveFindings,
    };
  }

  const validation = validatePersistedProgress(session, {
    expectedSchemaVersion: session?.schemaVersion || OUTBREAK_SIM_SCHEMA_VERSION,
  });
  if (!validation.valid) {
    return {
      ok: false,
      reason: validation.reason,
      errors: validation.errors,
    };
  }

  const { progressKey, scope } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    store.setItem(
      progressKey,
      JSON.stringify({
        ...session,
        storageScope: scope,
        savedAt: new Date().toISOString(),
      })
    );
    return { ok: true, scope };
  } catch {
    return { ok: false, reason: 'storage_write_failed' };
  }
}

export function loadProgressIfConsented(
  expectedDataVersion,
  expectedSchemaVersion = OUTBREAK_SIM_SCHEMA_VERSION,
  { storage = null, actor = undefined } = {}
) {
  const store = resolveStorage(storage);
  if (!store) return { status: 'storage_unavailable', session: null };

  const scope = resolveStorageScope(actor);
  if (!readStorageConsent({ storage: store, actor })) {
    return { status: 'no_consent', session: null, scope };
  }

  const { progressKey } = getScopedStorageKeys(scope);
  let raw;
  try {
    raw = store.getItem(progressKey);
  } catch {
    return { status: 'storage_unavailable', session: null, scope };
  }

  if (!raw) return { status: 'empty', session: null, scope };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    store.removeItem(progressKey);
    return { status: 'corrupted', session: null, scope };
  }

  const validation = validatePersistedProgress(parsed, {
    expectedSchemaVersion,
    expectedDataVersion,
  });

  if (!validation.valid) {
    store.removeItem(progressKey);
    return {
      status: validation.reason,
      errors: validation.errors,
      session: null,
      scope,
    };
  }

  return { status: 'loaded', session: parsed, scope };
}

export function resetProgressOnly({ storage = null, actor = undefined } = {}) {
  const store = resolveStorage(storage);
  if (!store) return false;
  const { progressKey } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    store.removeItem(progressKey);
    return true;
  } catch {
    return false;
  }
}

export function deleteAllSimulatorData({ storage = null, actor = undefined } = {}) {
  const progressCleared = resetProgressOnly({ storage, actor });
  const consentCleared = revokeStorageConsent({ storage, actor });
  return progressCleared && consentCleared;
}
