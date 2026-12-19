/**
 * @file captionQuestStorage.js
 * @description Explicit-consent client-side persistence for Civic Accessibility Caption Quest (#3551).
 *
 * Nothing is written to localStorage without explicit user consent. Rejects any sensitive PII,
 * validates schemaVersion and dataVersion on load, and provides separate Reset Progress vs
 * Delete Saved Data controls.
 */

import {
  CAPTION_QUEST_SCHEMA_VERSION,
  findSensitivePersonalData,
  validatePersistedProgress,
} from '../data/captionQuestSchema.js';

export const CAPTION_QUEST_STORAGE_KEYS = Object.freeze({
  consent: 'civic_caption_quest_consent_v1',
  progress: 'civic_caption_quest_progress_v1',
});

function resolveStorage(storage) {
  if (storage) return storage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readStorageConsent(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    const raw = store.getItem(CAPTION_QUEST_STORAGE_KEYS.consent);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return parsed?.granted === true;
  } catch {
    return false;
  }
}

export function grantStorageConsent(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.setItem(
      CAPTION_QUEST_STORAGE_KEYS.consent,
      JSON.stringify({
        granted: true,
        schemaVersion: CAPTION_QUEST_SCHEMA_VERSION,
        grantedAt: new Date().toISOString(),
      })
    );
    return true;
  } catch {
    return false;
  }
}

export function revokeStorageConsent(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.removeItem(CAPTION_QUEST_STORAGE_KEYS.consent);
    return true;
  } catch {
    return false;
  }
}

export function saveProgressWithConsent(session, storage = null) {
  const store = resolveStorage(storage);
  if (!store) return { ok: false, reason: 'storage_unavailable' };
  if (!readStorageConsent(store)) {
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
    expectedSchemaVersion: session?.schemaVersion || CAPTION_QUEST_SCHEMA_VERSION,
  });
  if (!validation.valid) {
    return {
      ok: false,
      reason: validation.reason,
      errors: validation.errors,
    };
  }

  try {
    store.setItem(
      CAPTION_QUEST_STORAGE_KEYS.progress,
      JSON.stringify({
        ...session,
        savedAt: new Date().toISOString(),
      })
    );
    return { ok: true };
  } catch {
    return { ok: false, reason: 'write_failed' };
  }
}

export function loadProgressIfConsented(
  expectedDataVersion,
  expectedSchemaVersion = CAPTION_QUEST_SCHEMA_VERSION,
  storage = null
) {
  const store = resolveStorage(storage);
  if (!store) return { status: 'storage_unavailable', session: null };
  if (!readStorageConsent(store)) {
    return { status: 'no_consent', session: null };
  }

  try {
    const raw = store.getItem(CAPTION_QUEST_STORAGE_KEYS.progress);
    if (!raw) {
      return { status: 'empty', session: null };
    }
    const parsed = JSON.parse(raw);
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

    return { status: 'resumed', session: parsed };
  } catch {
    return { status: 'corrupted', session: null };
  }
}

export function resetProgressOnly(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.removeItem(CAPTION_QUEST_STORAGE_KEYS.progress);
    return true;
  } catch {
    return false;
  }
}

export function deleteAllQuestData(storage = null) {
  const store = resolveStorage(storage);
  if (!store) return false;
  try {
    store.removeItem(CAPTION_QUEST_STORAGE_KEYS.progress);
    store.removeItem(CAPTION_QUEST_STORAGE_KEYS.consent);
    return true;
  } catch {
    return false;
  }
}
