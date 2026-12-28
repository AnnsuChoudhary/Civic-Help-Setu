/**
 * @file storage.js
 * @description Local-only browser storage for saved EPR verification note drafts
 * with automatic pre-save privacy redaction and safe in-memory fallback.
 */

import { redactDraftObject } from './privacy.js';

export const STORAGE_KEY = 'chs_plastic_waste_epr_draft_v1';

let memoryFallback = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Ignore storage access errors in private/restricted browsers
  }
  return null;
}

export function loadDraft() {
  const storage = getStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return redactDraftObject(parsed).draft;
  } catch {
    return null;
  }
}

export function saveDraft(draft) {
  const { draft: sanitized, redactedFields } = redactDraftObject(draft);
  const payload = JSON.stringify({
    ...sanitized,
    savedAt: new Date().toISOString(),
  });
  const storage = getStorage();
  try {
    if (storage) {
      storage.setItem(STORAGE_KEY, payload);
    } else {
      memoryFallback = payload;
    }
    return { saved: true, draft: sanitized, redactedFields, storageMode: storage ? 'localStorage' : 'memory' };
  } catch {
    memoryFallback = payload;
    return { saved: true, draft: sanitized, redactedFields, storageMode: 'memory' };
  }
}

export function clearDraft() {
  const storage = getStorage();
  try {
    if (storage) storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore removal errors
  }
  memoryFallback = null;
}
