/**
 * Browser-only localStorage persistence for optional compliance reminders
 * in the Groundwater Extraction Permission and Borewell Compliance Guide (#6856).
 *
 * Guarantees:
 *  - Pre-save PII & identifier redaction via privacy.js
 *  - Graceful fallback to in-memory storage when localStorage is unavailable (SSR / privacy mode)
 *  - Safe recovery from corrupted JSON or quota errors
 *  - One-click deletion of individual entries or all saved data
 */

import { sanitizeComplianceLogEntry } from './privacy.js';
import { ALLOWED_LOG_CATEGORIES, ALLOWED_LOG_STATUSES, isValidIsoDate } from './schema.js';

export const STORAGE_KEY = 'civic-help-setu.groundwater-compliance-guide.v1';

const MAX_ENTRIES = 100;
let memoryFallback = [];

function resolveStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  try {
    return typeof globalThis !== 'undefined' ? globalThis.localStorage ?? null : null;
  } catch {
    return null;
  }
}

function normalizeStoredEntries(rawEntries) {
  if (!Array.isArray(rawEntries)) return [];
  const valid = [];
  for (const raw of rawEntries.slice(0, MAX_ENTRIES)) {
    if (!raw || typeof raw !== 'object') continue;
    const { entry } = sanitizeComplianceLogEntry(raw);
    if (!entry.id || entry.label.length < 3) continue;
    if (!ALLOWED_LOG_CATEGORIES.has(entry.category)) continue;
    if (!ALLOWED_LOG_STATUSES.has(entry.status)) continue;
    if (entry.dueDate && !isValidIsoDate(entry.dueDate)) {
      entry.dueDate = '';
    }
    valid.push(entry);
  }
  return valid;
}

/**
 * Loads compliance log entries from localStorage (or memory fallback).
 */
export function loadComplianceLog(explicitStorage) {
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return {
      entries: [...memoryFallback],
      storageMode: 'memory',
      error: null,
    };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) {
      return { entries: [], storageMode: 'localStorage', error: null };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
      return {
        entries: [],
        storageMode: 'localStorage',
        error: 'Saved compliance log format was unrecognized. Starting with a clean list.',
      };
    }
    return {
      entries: normalizeStoredEntries(parsed.entries),
      storageMode: 'localStorage',
      error: null,
    };
  } catch {
    return {
      entries: [],
      storageMode: 'localStorage',
      error: 'Saved compliance log could not be read. You can continue safely or clear browser data.',
    };
  }
}

/**
 * Redacts and persists compliance log entries.
 */
export function saveComplianceLog(entries, explicitStorage) {
  const normalized = normalizeStoredEntries(entries);
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    memoryFallback = normalized;
    return {
      ok: true,
      entries: normalized,
      storageMode: 'memory',
      error: null,
    };
  }
  try {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 1,
        updatedAt: new Date().toISOString(),
        entries: normalized,
      })
    );
    return {
      ok: true,
      entries: normalized,
      storageMode: 'localStorage',
      error: null,
    };
  } catch {
    memoryFallback = normalized;
    return {
      ok: false,
      entries: normalized,
      storageMode: 'memory',
      error:
        'Browser storage is blocked or full. Changes are kept temporarily in memory for this tab only.',
    };
  }
}

/**
 * Clears all locally persisted compliance log entries.
 */
export function clearComplianceLog(explicitStorage) {
  memoryFallback = [];
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return { ok: true, error: null };
  }
  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Could not remove saved data from browser storage. Clear site data in browser settings.',
    };
  }
}

export function resetMemoryFallbackForTests() {
  memoryFallback = [];
}
