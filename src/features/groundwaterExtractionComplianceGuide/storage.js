/**
 * @file storage.js
 * @description Opt-in, privacy-minimized localStorage helper for Groundwater Extraction
 * Permission and Borewell Compliance Guide (#6856 / #6876).
 *
 * Defaults to zero browser persistence (in-memory only). When the user explicitly
 * enables "Save non-sensitive draft on this device", data is sanitized and redacted
 * before writing, and safely falls back on SSR, quota errors, or blocked storage.
 */

import { GUIDE_META } from './catalog.js';
import { parseAndValidateDraftJson, buildDraftExportJson } from './engine.js';
import { sanitizeComplianceLogEntry } from './privacy.js';
import { ALLOWED_LOG_CATEGORIES, ALLOWED_LOG_STATUSES, isValidIsoDate } from './schema.js';

export const STORAGE_KEY = 'chs.groundwaterGuide6876.v1';
export const LEGACY_LOG_STORAGE_KEY = 'civic-help-setu.groundwater-compliance-guide.v1';

const MAX_ENTRIES = 100;
let memoryFallback = [];

function getStorage(explicitStorage) {
  if (explicitStorage !== undefined) return explicitStorage;
  if (typeof window !== 'undefined') {
    try {
      return window.localStorage || null;
    } catch {
      return null;
    }
  }
  try {
    return typeof globalThis !== 'undefined' ? globalThis.localStorage ?? null : null;
  } catch {
    return null;
  }
}

export function readOptInDraft() {
  const storage = getStorage();
  if (!storage) {
    return { ok: true, found: false, data: null, warning: null };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { ok: true, found: false, data: null, warning: null };
    const parsed = parseAndValidateDraftJson(raw, GUIDE_META.guideVersion);
    if (!parsed.ok) {
      return { ok: false, found: true, data: null, error: parsed.error };
    }
    return {
      ok: true,
      found: true,
      data: parsed.data,
      warning: parsed.warning,
    };
  } catch {
    return {
      ok: false,
      found: false,
      data: null,
      error: 'Browser storage could not be read. Continuing in session-only mode.',
    };
  }
}

export function writeOptInDraft(state) {
  const storage = getStorage();
  if (!storage) {
    return {
      ok: false,
      error: 'Device storage is unavailable in this environment. Changes stay in this session only.',
    };
  }
  try {
    const serialized = buildDraftExportJson(state);
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: true, error: null };
  } catch {
    return {
      ok: false,
      error: 'Could not save draft locally (storage full or blocked). Your work remains in this session.',
    };
  }
}

export function clearOptInDraft() {
  const storage = getStorage();
  if (!storage) return { ok: true, error: null };
  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true, error: null };
  } catch {
    return { ok: false, error: 'Could not clear browser storage entry.' };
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

export function loadComplianceLog(explicitStorage) {
  const storage = getStorage(explicitStorage);
  if (!storage) {
    return { entries: [...memoryFallback], storageMode: 'memory', error: null };
  }
  try {
    const raw = storage.getItem(LEGACY_LOG_STORAGE_KEY);
    if (!raw) return { entries: [], storageMode: 'localStorage', error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.entries)) {
      return {
        entries: [],
        storageMode: 'localStorage',
        error: 'Saved compliance log format was unrecognized. Starting with a clean list.',
      };
    }
    return { entries: normalizeStoredEntries(parsed.entries), storageMode: 'localStorage', error: null };
  } catch {
    return {
      entries: [],
      storageMode: 'localStorage',
      error: 'Saved compliance log could not be read. You can continue safely or clear browser data.',
    };
  }
}

export function saveComplianceLog(entries, explicitStorage) {
  const normalized = normalizeStoredEntries(entries);
  const storage = getStorage(explicitStorage);
  if (!storage) {
    memoryFallback = normalized;
    return { ok: true, entries: normalized, storageMode: 'memory', error: null };
  }
  try {
    storage.setItem(
      LEGACY_LOG_STORAGE_KEY,
      JSON.stringify({ version: 1, updatedAt: new Date().toISOString(), entries: normalized })
    );
    return { ok: true, entries: normalized, storageMode: 'localStorage', error: null };
  } catch {
    memoryFallback = normalized;
    return {
      ok: false,
      entries: normalized,
      storageMode: 'memory',
      error: 'Browser storage is blocked or full. Changes are kept temporarily in memory for this tab only.',
    };
  }
}

export function clearComplianceLog(explicitStorage) {
  memoryFallback = [];
  const storage = getStorage(explicitStorage);
  if (!storage) return { ok: true, error: null };
  try {
    storage.removeItem(LEGACY_LOG_STORAGE_KEY);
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