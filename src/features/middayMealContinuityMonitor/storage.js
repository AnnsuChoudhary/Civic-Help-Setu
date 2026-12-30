/**
 * Consent-gated, privacy-sanitized local storage wrapper for the
 * Public School Mid-Day Meal Quality and Service Continuity Monitor (#6936).
 *
 * Uses unique key `chs_midday_meal_continuity_monitor_v1`. Falls back seamlessly
 * to in-memory state when localStorage is unavailable (SSR, private mode, quota).
 */

import {
  MAX_MONITOR_ENTRIES,
  SCHEMA_VERSION,
  createEmptyState,
} from './schema.js';
import { redactSensitiveText, sanitizeMonitorEntry } from './privacy.js';

export const STORAGE_KEY = 'chs_midday_meal_continuity_monitor_v1';

let memoryStore = createEmptyState();

function getStorageAdapter() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probeKey = `${STORAGE_KEY}__probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

function normalizeState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== 'object') return base;
  if (raw.schemaVersion !== SCHEMA_VERSION) return base;

  const entries = (Array.isArray(raw.entries) ? raw.entries : [])
    .slice(0, MAX_MONITOR_ENTRIES)
    .map((item) => sanitizeMonitorEntry(item).entry)
    .filter((item) => Boolean(item.id && item.title));

  const checkedDocs = Array.isArray(raw.checkedDocs)
    ? Array.from(new Set(raw.checkedDocs.filter((x) => typeof x === 'string').slice(0, 40)))
    : [];

  const checkedSafetySteps = Array.isArray(raw.checkedSafetySteps)
    ? Array.from(new Set(raw.checkedSafetySteps.filter((x) => typeof x === 'string').slice(0, 40)))
    : [];

  const correctionDrafts = (Array.isArray(raw.correctionDrafts) ? raw.correctionDrafts : [])
    .slice(0, 20)
    .map((draft) => ({
      id: String(draft?.id || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64),
      sourceId: String(draft?.sourceId || '').slice(0, 80),
      sourceTitle: String(draft?.sourceTitle || '').slice(0, 140),
      issueType: String(draft?.issueType || '').slice(0, 40),
      summary: redactSensitiveText(draft?.summary || '').text.slice(0, 500),
      suggestedUrl:
        typeof draft?.suggestedUrl === 'string' ? draft.suggestedUrl.trim().slice(0, 240) : '',
      referenceDate: typeof draft?.referenceDate === 'string' ? draft.referenceDate.slice(0, 10) : '',
      submittedExternally: false,
      createdAt: typeof draft?.createdAt === 'string' ? draft.createdAt.slice(0, 32) : '',
    }))
    .filter((draft) => Boolean(draft.id && draft.sourceId));

  return {
    schemaVersion: SCHEMA_VERSION,
    storageConsent: Boolean(raw.storageConsent),
    checkedDocs,
    checkedSafetySteps,
    entries,
    correctionDrafts,
    lastUpdated: typeof raw.lastUpdated === 'string' ? raw.lastUpdated : null,
  };
}

export function loadMonitorState() {
  const storage = getStorageAdapter();
  if (!storage) {
    return { state: normalizeState(memoryStore), mode: 'memory' };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { state: createEmptyState(), mode: 'localStorage' };
    const parsed = JSON.parse(raw);
    const normalized = normalizeState(parsed);
    memoryStore = normalized;
    return { state: normalized, mode: 'localStorage' };
  } catch {
    return { state: normalizeState(memoryStore), mode: 'memory' };
  }
}

export function saveMonitorState(nextState) {
  const normalized = normalizeState({
    ...nextState,
    schemaVersion: SCHEMA_VERSION,
    lastUpdated: new Date().toISOString(),
  });
  memoryStore = normalized;

  if (!normalized.storageConsent) {
    const storage = getStorageAdapter();
    if (storage) {
      try {
        storage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore removal errors in constrained contexts.
      }
    }
    return { state: normalized, mode: 'memory' };
  }

  const storage = getStorageAdapter();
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

export function clearMonitorState() {
  const empty = createEmptyState();
  memoryStore = empty;
  const storage = getStorageAdapter();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage cleanup error.
    }
  }
  return { state: empty, mode: storage ? 'localStorage' : 'memory' };
}

export function resetMemoryStoreForTests() {
  memoryStore = createEmptyState();
}
