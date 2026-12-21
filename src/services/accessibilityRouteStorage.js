/**
 * @file accessibilityRouteStorage.js
 * @description Explicit-consent client-side persistence for the Accessibility Route Builder
 * Challenge (#3537). Supports both guest mode and authenticated Civic Help Setu user scoping
 * via `getCurrentActor()` without collecting personal identity documents or sensitive PII.
 */

import {
  ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  findSensitivePersonalData,
  validatePersistedProgress,
} from '../data/accessibilityRouteSchema.js';
import { getCurrentActor } from './accessControl.js';

export const ACCESSIBILITY_ROUTE_STORAGE_PREFIX = Object.freeze({
  consent: 'civic_accessibility_route_consent_v1',
  progress: 'civic_accessibility_route_progress_v1',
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
 * Never stores raw email, phone, or identity documents.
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
    consentKey: `${ACCESSIBILITY_ROUTE_STORAGE_PREFIX.consent}:${safeScope}`,
    progressKey: `${ACCESSIBILITY_ROUTE_STORAGE_PREFIX.progress}:${safeScope}`,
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
        schemaVersion: ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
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
    expectedSchemaVersion: session?.schemaVersion || ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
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
    return { ok: false, reason: 'write_failed' };
  }
}

export function loadProgressIfConsented(
  expectedDataVersion,
  expectedSchemaVersion = ACCESSIBILITY_ROUTE_SCHEMA_VERSION,
  { storage = null, actor = undefined } = {}
) {
  const store = resolveStorage(storage);
  if (!store) return { status: 'storage_unavailable', session: null };
  if (!readStorageConsent({ storage: store, actor })) {
    return { status: 'no_consent', session: null };
  }

  const { progressKey } = getScopedStorageKeys(resolveStorageScope(actor));
  try {
    const raw = store.getItem(progressKey);
    if (!raw) return { status: 'empty', session: null };

    const parsed = JSON.parse(raw);
    const sensitiveFindings = findSensitivePersonalData(parsed);
    if (sensitiveFindings.length > 0) {
      return { status: 'sensitive_data_rejected', session: null };
    }

    const validation = validatePersistedProgress(parsed, {
      expectedSchemaVersion,
      expectedDataVersion,
    });
    if (!validation.valid) {
      return {
        status: validation.reason,
        session: null,
        errors: validation.errors,
      };
    }

    return { status: 'loaded', session: parsed };
  } catch {
    return { status: 'corrupt_data', session: null };
  }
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

export function deleteAllChallengeData({ storage = null, actor = undefined } = {}) {
  const resetOk = resetProgressOnly({ storage, actor });
  const revokeOk = revokeStorageConsent({ storage, actor });
  return resetOk && revokeOk;
}
