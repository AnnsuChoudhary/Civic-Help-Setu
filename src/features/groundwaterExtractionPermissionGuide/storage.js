/**
 * @file storage.js
 * @description Versioned `localStorage` persistence for the Groundwater
 * Extraction Permission and Borewell Compliance Guide (#7282), with automatic
 * redaction, corrupt-JSON recovery, entry capping, and SSR/private-mode memory
 * fallback.
 */

import { sanitizeEntryForStorage } from './privacy.js';
import {
  BOREWELL_STATUS_IDS,
  MAX_LOCAL_ENTRIES,
  STRESS_ZONE_IDS,
  USAGE_CATEGORY_IDS,
} from './schema.js';

export const STORAGE_KEY = 'chs.groundwater_extraction_permission_guide.v1';

let memoryFallback = null;

export function createDefaultState() {
  return {
    version: 1,
    stateId: 'CENTRAL_CGWA',
    stressZone: 'unknown',
    usageCategory: 'domestic_individual',
    borewellStatus: 'unknown_status',
    hasSafetyHazard: false,
    checkedObligationIds: [],
    checkedEvidenceIds: [],
    entries: [],
  };
}

function getSafeStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

function normalizeLoadedState(parsed) {
  const defaults = createDefaultState();
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return defaults;
  }
  return {
    version: 1,
    stateId: typeof parsed.stateId === 'string' && parsed.stateId ? parsed.stateId : defaults.stateId,
    stressZone: STRESS_ZONE_IDS.includes(parsed.stressZone) ? parsed.stressZone : defaults.stressZone,
    usageCategory: USAGE_CATEGORY_IDS.includes(parsed.usageCategory)
      ? parsed.usageCategory
      : defaults.usageCategory,
    borewellStatus: BOREWELL_STATUS_IDS.includes(parsed.borewellStatus)
      ? parsed.borewellStatus
      : defaults.borewellStatus,
    hasSafetyHazard: Boolean(parsed.hasSafetyHazard),
    checkedObligationIds: Array.isArray(parsed.checkedObligationIds)
      ? parsed.checkedObligationIds.filter((x) => typeof x === 'string').slice(0, 60)
      : [],
    checkedEvidenceIds: Array.isArray(parsed.checkedEvidenceIds)
      ? parsed.checkedEvidenceIds.filter((x) => typeof x === 'string').slice(0, 60)
      : [],
    entries: Array.isArray(parsed.entries)
      ? parsed.entries
          .filter((e) => e && typeof e === 'object')
          .slice(0, MAX_LOCAL_ENTRIES)
          .map((e) => sanitizeEntryForStorage(e))
      : [],
  };
}

export function loadGuideState() {
  const storage = getSafeStorage();
  if (storage) {
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      return normalizeLoadedState(parsed);
    } catch {
      return { ...createDefaultState(), recoveredFromCorruptStorage: true };
    }
  }
  return memoryFallback ? normalizeLoadedState(memoryFallback) : createDefaultState();
}

export function saveGuideState(nextState) {
  const normalized = normalizeLoadedState(nextState);
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
      return true;
    } catch {
      memoryFallback = normalized;
      return false;
    }
  }
  memoryFallback = normalized;
  return true;
}

export function clearGuideState() {
  memoryFallback = null;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore private-mode storage removal failures.
    }
  }
}
