/**
 * @file storage.js
 * @description Offline-first local draft storage with pre-save privacy redaction
 * and safe in-memory fallback (for SSR, private browsing, or quota errors).
 */

import { sanitizeReportDraft } from './privacy.js';

const STORAGE_PREFIX = 'chs_iti_affiliation_draft_v1_';
const memoryFallback = new Map();

function getKey(scope = 'default') {
  return `${STORAGE_PREFIX}${scope}`;
}

export function saveReportDraft(draft, scope = 'default') {
  const { draft: safeDraft, redactedKinds, hadSensitiveData } = sanitizeReportDraft(draft);
  const payload = JSON.stringify({
    savedAt: new Date().toISOString(),
    draft: safeDraft,
  });

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(getKey(scope), payload);
      return { saved: true, storage: 'localStorage', redactedKinds, hadSensitiveData, draft: safeDraft };
    }
  } catch {
    // Fall through to in-memory store
  }

  memoryFallback.set(getKey(scope), payload);
  return { saved: true, storage: 'memory', redactedKinds, hadSensitiveData, draft: safeDraft };
}

export function loadReportDraft(scope = 'default') {
  try {
    const raw =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(getKey(scope))
        : memoryFallback.get(getKey(scope));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.draft) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearReportDraft(scope = 'default') {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(getKey(scope));
    }
  } catch {
    // Ignore storage removal errors
  }
  memoryFallback.delete(getKey(scope));
}
