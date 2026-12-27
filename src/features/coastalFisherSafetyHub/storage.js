/**
 * @file storage.js
 * @description Privacy-safe local persistence for user-entered check logs and
 * masked reference codes (#6484). Raw reference codes and unredacted personal
 * text are NEVER written to localStorage.
 */

import { maskReferenceCode, redactFisherText } from './privacy.js';
import { sanitizePlainText } from '../../utils/safeContent.js';

export const STORAGE_KEY = 'chs_coastal_fisher_safety_hub_v1';
export const MAX_SAVED_LOGS = 20;

let memoryFallback = [];

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = '__chs_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeStoredLog(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const id = sanitizePlainText(entry.id, { max: 80, multiline: false });
  const state = sanitizePlainText(entry.state, { max: 80, multiline: false });
  const district = sanitizePlainText(entry.district, { max: 80, multiline: false });
  const situation = sanitizePlainText(entry.situation, { max: 80, multiline: false });
  const checkedDate = sanitizePlainText(entry.checkedDate, { max: 20, multiline: false });
  if (!id || !state || !situation || !checkedDate) return null;

  const { text: redactedNote } = redactFisherText(entry.redactedNote || '', { max: 600 });
  const maskedReference = sanitizePlainText(entry.maskedReference || '', {
    max: 32,
    multiline: false,
  });

  return {
    id,
    state,
    district,
    situation,
    checkedDate,
    maskedReference,
    redactedNote,
    savedAt: sanitizePlainText(entry.savedAt || '', { max: 40, multiline: false }),
  };
}

export function loadSavedLogs() {
  const store = getSafeStorage();
  if (!store) return [...memoryFallback];
  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeStoredLog).filter(Boolean).slice(0, MAX_SAVED_LOGS);
  } catch {
    return [...memoryFallback];
  }
}

export function saveTrackerLog(draft) {
  const { text: redactedNote, findings, wasRedacted } = redactFisherText(draft.note || '', {
    max: 600,
    multiline: true,
  });
  const mask = maskReferenceCode(draft.referenceCode || '');

  const record = sanitizeStoredLog({
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    state: draft.state,
    district: draft.district || '',
    situation: draft.situation,
    checkedDate: draft.checkedDate,
    maskedReference: mask.masked,
    redactedNote,
    savedAt: new Date().toISOString(),
  });

  const existing = loadSavedLogs();
  const next = [record, ...existing].slice(0, MAX_SAVED_LOGS);
  const store = getSafeStorage();
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      memoryFallback = next;
    }
  } else {
    memoryFallback = next;
  }

  return {
    record,
    logs: next,
    wasRedacted,
    findings,
    maskedReference: mask.masked,
  };
}

export function removeTrackerLog(id) {
  const next = loadSavedLogs().filter((item) => item.id !== id);
  const store = getSafeStorage();
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      memoryFallback = next;
    }
  } else {
    memoryFallback = next;
  }
  return next;
}

export function clearSavedLogs() {
  memoryFallback = [];
  const store = getSafeStorage();
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore quota/security errors during cleanup
    }
  }
  return [];
}
