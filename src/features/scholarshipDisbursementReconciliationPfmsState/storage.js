/**
 * @file storage.js
 * @description Local-only privacy-safe persistence with automatic in-memory
 * fallback when localStorage is unavailable or blocked. Zero network transmission.
 */

import { FEATURE_ID, SCHEMA_VERSION } from './schema.js';
import { redactSensitiveText } from './privacy.js';

const STORAGE_KEY = `chs:${FEATURE_ID}:v1`;

let memoryFallback = null;

export function createEmptyState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    checkedDocs: [],
    entries: [],
    correctionDrafts: [],
  };
}

function sanitizeStoredState(raw) {
  if (!raw || typeof raw !== 'object') return createEmptyState();
  const checkedDocs = Array.isArray(raw.checkedDocs)
    ? raw.checkedDocs.filter((id) => typeof id === 'string').slice(0, 40)
    : [];
  const entries = Array.isArray(raw.entries)
    ? raw.entries
        .filter((item) => item && typeof item === 'object' && typeof item.maskedCaseRef === 'string')
        .slice(0, 100)
        .map((item) => ({
          ...item,
          notes: redactSensitiveText(item.notes || '', 600).text,
        }))
    : [];
  const correctionDrafts = Array.isArray(raw.correctionDrafts)
    ? raw.correctionDrafts
        .filter((item) => item && typeof item === 'object' && typeof item.draftId === 'string')
        .slice(0, 25)
        .map((item) => ({
          ...item,
          summary: redactSensitiveText(item.summary || '', 600).text,
          transmitted: false,
        }))
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    checkedDocs,
    entries,
    correctionDrafts,
  };
}

export function loadReconciliationState() {
  if (typeof window === 'undefined' || !window.localStorage) {
    return memoryFallback ? sanitizeStoredState(memoryFallback) : createEmptyState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    return sanitizeStoredState(JSON.parse(raw));
  } catch {
    return memoryFallback ? sanitizeStoredState(memoryFallback) : createEmptyState();
  }
}

export function saveReconciliationState(nextState) {
  const safe = sanitizeStoredState(nextState);
  if (typeof window === 'undefined' || !window.localStorage) {
    memoryFallback = safe;
    return { state: safe, mode: 'memory' };
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe));
    memoryFallback = safe;
    return { state: safe, mode: 'localStorage' };
  } catch {
    memoryFallback = safe;
    return { state: safe, mode: 'memory' };
  }
}

export function clearReconciliationState() {
  memoryFallback = null;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage denial errors
    }
  }
  return createEmptyState();
}

export function resetMemoryFallbackForTests() {
  memoryFallback = null;
}
