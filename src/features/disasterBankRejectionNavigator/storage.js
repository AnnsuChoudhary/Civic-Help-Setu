/**
 * @file storage.js
 * @description Versioned browser localStorage draft persistence with corrupt-payload recovery
 * and SSR/private-mode memory fallback for Issue #6485.
 */

export const STORAGE_KEY = 'civic_help_setu_disaster_bank_rejection_v1';
export const STORAGE_VERSION = 1;

const memoryStore = new Map();

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function createEmptyDraft() {
  return {
    version: STORAGE_VERSION,
    locale: 'en',
    lowBandwidth: false,
    config: {
      schemeId: 'sdrf_ndrf_ex_gratia',
      stateId: 'national_default',
      districtId: 'generic_district',
      departmentId: 'revenue_relief',
      reasonId: 'aadhaar_not_seeded_npci',
      referenceAlias: '',
      failureDate: '',
    },
    checkedDocIds: [],
    entries: [],
    updatedAt: null,
  };
}

function normalizeDraft(parsed) {
  const fallback = createEmptyDraft();
  if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION) {
    return fallback;
  }
  return {
    version: STORAGE_VERSION,
    locale: parsed.locale === 'hi' ? 'hi' : 'en',
    lowBandwidth: Boolean(parsed.lowBandwidth),
    config: {
      ...fallback.config,
      ...(parsed.config && typeof parsed.config === 'object' ? parsed.config : {}),
    },
    checkedDocIds: Array.isArray(parsed.checkedDocIds)
      ? parsed.checkedDocIds.filter((id) => typeof id === 'string')
      : [],
    entries: Array.isArray(parsed.entries)
      ? parsed.entries.filter((e) => e && typeof e === 'object' && typeof e.id === 'string')
      : [],
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
  };
}

export function loadDraft() {
  const storage = getStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryStore.get(STORAGE_KEY);
    if (!raw) return { draft: createEmptyDraft(), recoveredCorrupt: false };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION) {
      return { draft: createEmptyDraft(), recoveredCorrupt: true };
    }
    return { draft: normalizeDraft(parsed), recoveredCorrupt: false };
  } catch {
    return { draft: createEmptyDraft(), recoveredCorrupt: true };
  }
}

export function saveDraft(draft) {
  const payload = JSON.stringify({
    ...normalizeDraft(draft),
    updatedAt: new Date().toISOString(),
  });
  const storage = getStorage();
  try {
    if (storage) {
      storage.setItem(STORAGE_KEY, payload);
    } else {
      memoryStore.set(STORAGE_KEY, payload);
    }
    return { ok: true, usedMemoryFallback: !storage };
  } catch {
    memoryStore.set(STORAGE_KEY, payload);
    return { ok: false, usedMemoryFallback: true };
  }
}

export function clearDraft() {
  const storage = getStorage();
  try {
    if (storage) {
      storage.removeItem(STORAGE_KEY);
    }
  } catch {
    // ignore storage removal errors in restricted environments
  }
  memoryStore.delete(STORAGE_KEY);
  return createEmptyDraft();
}
