/**
 * @file storage.js
 * @description Local-only browser persistence for Issue #6491 with SSR-safe in-memory
 * fallback. Never transmits user notes or references off-device and never writes
 * before an explicit user action.
 */

const STORAGE_PREFIX = 'civic-help-setu:state-open-school-navigator:v1:';
const memoryStore = new Map();

function hasWorkingLocalStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probeKey = `${STORAGE_PREFIX}__probe__`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return true;
  } catch {
    return false;
  }
}

export function loadNavigatorState(key = 'workspace') {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  if (hasWorkingLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(fullKey);
      return { state: raw ? JSON.parse(raw) : null, backend: 'localStorage' };
    } catch {
      return { state: memoryStore.get(fullKey) ?? null, backend: 'memory' };
    }
  }
  return { state: memoryStore.get(fullKey) ?? null, backend: 'memory' };
}

export function saveNavigatorState(key = 'workspace', value = {}) {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  if (hasWorkingLocalStorage()) {
    try {
      window.localStorage.setItem(fullKey, JSON.stringify(value));
      return { saved: true, backend: 'localStorage' };
    } catch {
      memoryStore.set(fullKey, value);
      return { saved: true, backend: 'memory' };
    }
  }
  memoryStore.set(fullKey, value);
  return { saved: true, backend: 'memory' };
}

export function clearNavigatorState(key = 'workspace') {
  const fullKey = `${STORAGE_PREFIX}${key}`;
  memoryStore.delete(fullKey);
  if (hasWorkingLocalStorage()) {
    try {
      window.localStorage.removeItem(fullKey);
    } catch {
      // ignore storage removal errors in restricted environments
    }
  }
  return { cleared: true };
}
