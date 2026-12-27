/**
 * Safe offline-first local draft storage with in-memory fallback and
 * automatic privacy redaction before writing.
 */

import { normalizeDraft } from './engine.js';

export const DRAFT_STORAGE_KEY = 'chs_state_exam_support_guide_draft_v1';
let memoryFallback = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Restricted storage environment (private mode / sandbox)
  }
  return null;
}

export function loadDraft() {
  const storage = getStorage();
  try {
    const raw = storage ? storage.getItem(DRAFT_STORAGE_KEY) : memoryFallback;
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return normalizeDraft(parsed);
  } catch {
    return null;
  }
}

export function saveDraft(draft) {
  const safe = normalizeDraft(draft);
  const serialized = JSON.stringify(safe);
  const storage = getStorage();
  try {
    if (storage) {
      storage.setItem(DRAFT_STORAGE_KEY, serialized);
    } else {
      memoryFallback = serialized;
    }
    return safe;
  } catch {
    memoryFallback = serialized;
    return safe;
  }
}

export function clearDraft() {
  const storage = getStorage();
  memoryFallback = null;
  try {
    if (storage) {
      storage.removeItem(DRAFT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage removal errors in restricted environments
  }
}
