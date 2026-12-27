/**
 * @file storage.js
 * @description Offline-first localStorage helper for citizen reference notes
 * and checklist progress (#6488), with pre-save PII redaction and safe
 * in-memory fallback when browser storage is blocked.
 */

import { sanitizeReferenceEntry } from './privacy.js';

const STORAGE_PREFIX = 'chs_landslide_road_closure_v1_';
const memoryFallback = new Map();

function resolveStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probeKey = `${STORAGE_PREFIX}__probe__`;
      window.localStorage.setItem(probeKey, '1');
      window.localStorage.removeItem(probeKey);
      return { driver: window.localStorage, mode: 'localStorage' };
    }
  } catch {
    // Private browsing or blocked storage falls back to in-memory session storage.
  }
  return { driver: null, mode: 'memory' };
}

export function loadTrackerState(keySuffix = 'default') {
  const key = `${STORAGE_PREFIX}${keySuffix}`;
  const { driver, mode } = resolveStorage();
  try {
    const raw = driver ? driver.getItem(key) : memoryFallback.get(key) || null;
    if (!raw) return { data: null, storageMode: mode };
    return { data: JSON.parse(raw), storageMode: mode };
  } catch {
    return { data: null, storageMode: mode };
  }
}

export function saveTrackerState(keySuffix = 'default', payload = {}) {
  const key = `${STORAGE_PREFIX}${keySuffix}`;
  const safeEntries = Array.isArray(payload.referenceEntries)
    ? payload.referenceEntries.map((item) => sanitizeReferenceEntry(item).entry)
    : [];
  const sanitized = {
    ...payload,
    referenceEntries: safeEntries,
  };
  const { driver, mode } = resolveStorage();
  try {
    const serialized = JSON.stringify(sanitized);
    if (driver) {
      driver.setItem(key, serialized);
    } else {
      memoryFallback.set(key, serialized);
    }
    return { ok: true, storageMode: mode };
  } catch {
    memoryFallback.set(key, JSON.stringify(sanitized));
    return { ok: false, storageMode: 'memory' };
  }
}

export function clearTrackerState(keySuffix = 'default') {
  const key = `${STORAGE_PREFIX}${keySuffix}`;
  memoryFallback.delete(key);
  const { driver } = resolveStorage();
  if (driver) {
    try {
      driver.removeItem(key);
    } catch {
      // Ignore storage cleanup errors.
    }
  }
}
