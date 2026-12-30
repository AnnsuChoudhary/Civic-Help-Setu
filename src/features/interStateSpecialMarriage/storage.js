/**
 * @file storage.js
 * @description Safe localStorage wrapper with in-memory fallback for SSR,
 * private browsing, and restricted storage environments (#6929).
 * All loaded and saved entries pass through PII redaction before persisting.
 */

import { SCHEMA_VERSION } from './schema.js';
import { sanitizeTrackerEntry } from './privacy.js';

export const STORAGE_KEY = 'chs_inter_state_special_marriage_v1';

const DEFAULT_STATE = Object.freeze({
  schemaVersion: SCHEMA_VERSION,
  checkedDocs: [],
  entries: [],
});

let memoryFallback = {
  schemaVersion: SCHEMA_VERSION,
  checkedDocs: [],
  entries: [],
};

function getSafeStorage() {
  if (typeof window === 'undefined') return null;
  try {
    const ls = window.localStorage;
    if (!ls) return null;
    const probeKey = `${STORAGE_KEY}__probe`;
    ls.setItem(probeKey, '1');
    ls.removeItem(probeKey);
    return ls;
  } catch {
    return null;
  }
}

function normalizeState(raw) {
  if (!raw || typeof raw !== 'object') {
    return {
      schemaVersion: SCHEMA_VERSION,
      checkedDocs: [],
      entries: [],
    };
  }

  const checkedDocs = Array.isArray(raw.checkedDocs)
    ? Array.from(
        new Set(
          raw.checkedDocs
            .filter((item) => typeof item === 'string' && /^[a-z0-9_-]{1,64}$/i.test(item)),
        ),
      )
    : [];

  const entries = Array.isArray(raw.entries)
    ? raw.entries
        .map((entry) => sanitizeTrackerEntry(entry))
        .filter(Boolean)
        .slice(0, 50)
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    checkedDocs,
    entries,
  };
}

export function loadWorkspaceState() {
  const storage = getSafeStorage();
  if (!storage) {
    return {
      state: normalizeState(memoryFallback),
      mode: 'memory',
    };
  }

  try {
    const rawText = storage.getItem(STORAGE_KEY);
    if (!rawText) {
      return {
        state: { ...DEFAULT_STATE, checkedDocs: [], entries: [] },
        mode: 'localStorage',
      };
    }
    const parsed = JSON.parse(rawText);
    const normalized = normalizeState(parsed);
    return { state: normalized, mode: 'localStorage' };
  } catch {
    return {
      state: normalizeState(memoryFallback),
      mode: 'memory',
    };
  }
}

export function saveWorkspaceState(nextState) {
  const normalized = normalizeState(nextState);
  memoryFallback = normalized;

  const storage = getSafeStorage();
  if (!storage) {
    return { state: normalized, mode: 'memory' };
  }

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return { state: normalized, mode: 'localStorage' };
  } catch {
    return { state: normalized, mode: 'memory' };
  }
}

export function clearWorkspaceState() {
  const empty = {
    schemaVersion: SCHEMA_VERSION,
    checkedDocs: [],
    entries: [],
  };
  memoryFallback = empty;

  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors in locked environments.
    }
  }
  return { state: empty, mode: storage ? 'localStorage' : 'memory' };
}

export function resetMemoryFallbackForTests() {
  memoryFallback = {
    schemaVersion: SCHEMA_VERSION,
    checkedDocs: [],
    entries: [],
  };
}
