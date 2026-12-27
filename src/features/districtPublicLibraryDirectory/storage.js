/**
 * @file storage.js
 * @description Consent-gated local browser storage with safe in-memory fallback
 * for the District Public Library Directory (#6495).
 * Always sanitizes user-entered feedback drafts before persisting.
 */

import { sanitizeFeedbackDraft } from './privacy.js';

export const STORAGE_KEY = 'chs_district_library_dir_v1';
const memoryStore = new Map();

function createEmptyState() {
  return {
    consentGranted: false,
    feedbackDrafts: [],
  };
}

function resolveDriver(explicitStorage) {
  if (explicitStorage) {
    return { driver: explicitStorage, mode: 'injected' };
  }
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = `${STORAGE_KEY}__probe__`;
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return { driver: window.localStorage, mode: 'localStorage' };
    }
  } catch {
    // Private browsing or blocked storage falls back to memory.
  }
  return { driver: null, mode: 'memory' };
}

function sanitizeStoredEntries(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && typeof entry === 'object' && entry.id && entry.previewCode)
    .map((entry) => {
      const cleaned = sanitizeFeedbackDraft(entry).draft;
      return {
        ...entry,
        locationZone: cleaned.locationZone,
        description: cleaned.description,
        userReferenceNote: cleaned.userReferenceNote,
        evidenceUrl: cleaned.evidenceUrlStripped || cleaned.evidenceUrl,
        submissionStatus: 'draft_local',
        submittedToGovernment: false,
        eligibilityVerified: false,
      };
    });
}

export function loadDirectoryState(explicitStorage) {
  const { driver, mode } = resolveDriver(explicitStorage);
  try {
    const raw = driver ? driver.getItem(STORAGE_KEY) : memoryStore.get(STORAGE_KEY) || null;
    if (!raw) {
      return { ok: true, state: createEmptyState(), storageMode: mode, error: '' };
    }
    const parsed = JSON.parse(raw);
    const consentGranted = Boolean(parsed?.consentGranted);
    return {
      ok: true,
      state: {
        consentGranted,
        feedbackDrafts: consentGranted ? sanitizeStoredEntries(parsed?.feedbackDrafts) : [],
      },
      storageMode: mode,
      error: '',
    };
  } catch {
    return {
      ok: false,
      state: createEmptyState(),
      storageMode: mode,
      error: 'Saved local drafts could not be read (corrupt browser storage). You can continue or clear local data.',
    };
  }
}

export function saveDirectoryState(nextState, explicitStorage) {
  const safeState = {
    consentGranted: Boolean(nextState?.consentGranted),
    feedbackDrafts: nextState?.consentGranted ? sanitizeStoredEntries(nextState?.feedbackDrafts) : [],
  };
  const { driver, mode } = resolveDriver(explicitStorage);
  try {
    const serialized = JSON.stringify(safeState);
    if (driver) {
      driver.setItem(STORAGE_KEY, serialized);
    } else {
      memoryStore.set(STORAGE_KEY, serialized);
    }
    return { ok: true, storageMode: mode, state: safeState };
  } catch {
    memoryStore.set(STORAGE_KEY, JSON.stringify(safeState));
    return { ok: false, storageMode: 'memory', state: safeState };
  }
}

export function clearDirectoryState(explicitStorage) {
  memoryStore.delete(STORAGE_KEY);
  const { driver } = resolveDriver(explicitStorage);
  if (driver) {
    try {
      driver.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanup errors.
    }
  }
  return createEmptyState();
}
