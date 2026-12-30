/**
 * @file storage.js
 * @description Versioned browser-only localStorage persistence for Issue #6939
 * with corrupt-payload recovery and SSR/private-mode memory fallback.
 * Never transmits any data over the network.
 */

import { SCHEMA_VERSION, validateChecklistEntry } from './schema.js';

export const STORAGE_KEY = 'chs.competitive_exam_accommodation_navigator.v1';

let memoryFallback = null;

function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    entries: [],
    lastSavedAt: null,
  };
}

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const probe = '__chs_exam_nav_probe__';
      window.localStorage.setItem(probe, '1');
      window.localStorage.removeItem(probe);
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function sanitizeLoadedPayload(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyState();
  const entries = Array.isArray(raw.entries)
    ? raw.entries.filter((item) => validateChecklistEntry(item).valid)
    : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    entries,
    lastSavedAt:
      typeof raw.lastSavedAt === 'string' ? raw.lastSavedAt : null,
  };
}

export function loadTrackerState() {
  const storage = getSafeStorage();
  if (!storage) {
    return {
      state: sanitizeLoadedPayload(memoryFallback),
      mode: 'memory',
      recovered: false,
    };
  }
  try {
    const text = storage.getItem(STORAGE_KEY);
    if (!text) {
      return { state: createEmptyState(), mode: 'localStorage', recovered: false };
    }
    const parsed = JSON.parse(text);
    const valid = sanitizeLoadedPayload(parsed);
    const recovered =
      parsed?.schemaVersion !== SCHEMA_VERSION ||
      !Array.isArray(parsed?.entries) ||
      valid.entries.length !== parsed.entries.length;
    return { state: valid, mode: 'localStorage', recovered };
  } catch {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup failures in restricted modes.
    }
    return { state: createEmptyState(), mode: 'localStorage', recovered: true };
  }
}

export function saveTrackerState(entries) {
  const payload = {
    schemaVersion: SCHEMA_VERSION,
    entries: Array.isArray(entries)
      ? entries.filter((item) => validateChecklistEntry(item).valid)
      : [],
    lastSavedAt: new Date().toISOString(),
  };
  const storage = getSafeStorage();
  if (!storage) {
    memoryFallback = payload;
    return { state: payload, mode: 'memory', ok: true };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return { state: payload, mode: 'localStorage', ok: true };
  } catch {
    memoryFallback = payload;
    return { state: payload, mode: 'memory', ok: false };
  }
}

export function clearTrackerState() {
  memoryFallback = createEmptyState();
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore removal error.
    }
  }
  return createEmptyState();
}
