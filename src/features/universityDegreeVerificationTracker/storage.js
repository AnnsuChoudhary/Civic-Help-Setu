/**
 * @file storage.js
 * @description Local-only browser storage for user-entered dispatch tracker entries and
 * checklist progress (#6493), with safe in-memory fallback when localStorage is unavailable.
 * All saved entries are sanitized and redacted before persistence.
 */

import { sanitizeTrackerEntry } from './privacy.js';

const STORAGE_KEY = 'chs_univ_degree_verification_v1';
const memoryFallback = new Map();

function getStorageDriver() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = `${STORAGE_KEY}__probe`;
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return { driver: window.localStorage, mode: 'localStorage' };
    }
  } catch {
    // Blocked or private browsing mode falls back to memory.
  }
  return { driver: null, mode: 'memory' };
}

export function loadTrackerState(keySuffix = 'default') {
  const key = `${STORAGE_KEY}_${keySuffix}`;
  const { driver, mode } = getStorageDriver();
  try {
    const raw = driver ? driver.getItem(key) : memoryFallback.get(key) || null;
    if (!raw) return { state: null, storageMode: mode };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: null, storageMode: mode };
    return { state: parsed, storageMode: mode };
  } catch {
    return { state: null, storageMode: mode };
  }
}

export function saveTrackerState(keySuffix = 'default', state = {}) {
  const key = `${STORAGE_KEY}_${keySuffix}`;
  const safeEntries = Array.isArray(state.entries)
    ? state.entries.map((item) => sanitizeTrackerEntry(item).entry)
    : [];
  const payload = {
    version: 1,
    entries: safeEntries,
    checkedDocs: state.checkedDocs && typeof state.checkedDocs === 'object' ? state.checkedDocs : {},
  };
  const { driver, mode } = getStorageDriver();
  try {
    const serialized = JSON.stringify(payload);
    if (driver) {
      driver.setItem(key, serialized);
    } else {
      memoryFallback.set(key, serialized);
    }
    return { ok: true, storageMode: mode };
  } catch {
    memoryFallback.set(key, JSON.stringify(payload));
    return { ok: false, storageMode: 'memory' };
  }
}

export function clearTrackerState(keySuffix = 'default') {
  const key = `${STORAGE_KEY}_${keySuffix}`;
  memoryFallback.delete(key);
  const { driver } = getStorageDriver();
  if (driver) {
    try {
      driver.removeItem(key);
    } catch {
      // Ignore cleanup errors.
    }
  }
}
