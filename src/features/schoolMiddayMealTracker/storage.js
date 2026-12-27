/**
 * @file storage.js
 * @description Offline-first localStorage draft persistence with automatic
 * student-privacy redaction and safe in-memory fallback (#6490).
 * Only local unverified drafts and masked references are stored.
 */

import { redactSensitiveText, sanitizeComplaintDraft } from './privacy.js';

export const STORAGE_KEY = 'chs_school_midday_meal_tracker_v1';
const MEMORY_FALLBACK = new Map();

function hasLocalStorage() {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadTrackerState(scope = 'default') {
  const key = `${STORAGE_KEY}:${scope}`;
  try {
    if (hasLocalStorage()) {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          return { data: parsed, storageMode: 'localStorage' };
        }
      }
      return { data: null, storageMode: 'localStorage' };
    }
  } catch {
    // Fall through to in-memory storage when blocked/corrupt.
  }
  return {
    data: MEMORY_FALLBACK.get(key) || null,
    storageMode: 'memory',
  };
}

export function saveTrackerState(payload, scope = 'default') {
  const key = `${STORAGE_KEY}:${scope}`;
  const redactedKinds = new Set();

  const sanitizedCurrentDraft = sanitizeComplaintDraft(payload.draft || {});
  sanitizedCurrentDraft.redactedKinds.forEach((k) => redactedKinds.add(k));

  const safeDrafts = Array.isArray(payload.savedDrafts)
    ? payload.savedDrafts.map((entry) => {
        const res = sanitizeComplaintDraft(entry);
        res.redactedKinds.forEach((k) => redactedKinds.add(k));
        return {
          ...res.draft,
          // Never persist raw unmasked reference code inside saved log history
          referenceCode: '',
          id: redactSensitiveText(entry.id || '', { maxLength: 60 }).text,
          createdAt: entry.createdAt || new Date().toISOString(),
        };
      })
    : [];

  const safeRecord = {
    schemaVersion: 1,
    savedAt: new Date().toISOString(),
    completedSteps: Array.isArray(payload.completedSteps) ? payload.completedSteps.slice(0, 12) : [],
    checkedEvidence: Array.isArray(payload.checkedEvidence) ? payload.checkedEvidence.slice(0, 12) : [],
    draft: {
      ...sanitizedCurrentDraft.draft,
      // Mask reference before writing to disk
      referenceCode: '',
    },
    savedDrafts: safeDrafts.slice(0, 25),
  };

  try {
    if (hasLocalStorage()) {
      window.localStorage.setItem(key, JSON.stringify(safeRecord));
      return {
        saved: true,
        storageMode: 'localStorage',
        data: safeRecord,
        redactedKinds: Array.from(redactedKinds),
      };
    }
  } catch {
    // Fall back to memory.
  }

  MEMORY_FALLBACK.set(key, safeRecord);
  return {
    saved: true,
    storageMode: 'memory',
    data: safeRecord,
    redactedKinds: Array.from(redactedKinds),
  };
}

export function clearTrackerState(scope = 'default') {
  const key = `${STORAGE_KEY}:${scope}`;
  MEMORY_FALLBACK.delete(key);
  try {
    if (hasLocalStorage()) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage removal errors.
  }
}
