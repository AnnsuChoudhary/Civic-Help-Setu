/**
 * @file storage.js
 * @description Offline-first localStorage persistence with pre-save redaction
 * and safe in-memory fallback when browser storage is blocked (#7281).
 */

import { MAX_LOCAL_RECORDS, SCHEMA_VERSION } from './schema.js';
import { sanitizeReportEntryForStorage } from './privacy.js';

export const STORAGE_KEY = 'chs_drinking_water_testing_nav_v1';

let memoryFallback = null;

function getSafeStorage() {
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

export function getDefaultNavigatorState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: 'maharashtra',
    supplySetting: 'urban_piped',
    issueCategory: 'discoloured_turbid_water',
    hasAcuteSymptoms: false,
    multipleHouseholdsAffected: false,
    testPurpose: 'bacteriological',
    isChlorinatedSupply: true,
    checkedEvidenceIds: [],
    reportEntries: [],
  };
}

export function loadNavigatorState() {
  const defaults = getDefaultNavigatorState();
  const storage = getSafeStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const reportEntries = Array.isArray(parsed.reportEntries)
      ? parsed.reportEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeReportEntryForStorage)
      : [];

    const checkedEvidenceIds = Array.isArray(parsed.checkedEvidenceIds)
      ? parsed.checkedEvidenceIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [];

    return {
      schemaVersion: SCHEMA_VERSION,
      stateId: typeof parsed.stateId === 'string' ? parsed.stateId : defaults.stateId,
      supplySetting:
        typeof parsed.supplySetting === 'string' ? parsed.supplySetting : defaults.supplySetting,
      issueCategory:
        typeof parsed.issueCategory === 'string' ? parsed.issueCategory : defaults.issueCategory,
      hasAcuteSymptoms: Boolean(parsed.hasAcuteSymptoms),
      multipleHouseholdsAffected: Boolean(parsed.multipleHouseholdsAffected),
      testPurpose:
        typeof parsed.testPurpose === 'string' ? parsed.testPurpose : defaults.testPurpose,
      isChlorinatedSupply:
        typeof parsed.isChlorinatedSupply === 'boolean'
          ? parsed.isChlorinatedSupply
          : defaults.isChlorinatedSupply,
      checkedEvidenceIds,
      reportEntries,
    };
  } catch {
    return defaults;
  }
}

export function saveNavigatorState(state) {
  const defaults = getDefaultNavigatorState();
  const safePayload = {
    schemaVersion: SCHEMA_VERSION,
    stateId: typeof state?.stateId === 'string' ? state.stateId : defaults.stateId,
    supplySetting:
      typeof state?.supplySetting === 'string' ? state.supplySetting : defaults.supplySetting,
    issueCategory:
      typeof state?.issueCategory === 'string' ? state.issueCategory : defaults.issueCategory,
    hasAcuteSymptoms: Boolean(state?.hasAcuteSymptoms),
    multipleHouseholdsAffected: Boolean(state?.multipleHouseholdsAffected),
    testPurpose:
      typeof state?.testPurpose === 'string' ? state.testPurpose : defaults.testPurpose,
    isChlorinatedSupply:
      typeof state?.isChlorinatedSupply === 'boolean'
        ? state.isChlorinatedSupply
        : defaults.isChlorinatedSupply,
    checkedEvidenceIds: Array.isArray(state?.checkedEvidenceIds)
      ? state.checkedEvidenceIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [],
    reportEntries: Array.isArray(state?.reportEntries)
      ? state.reportEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeReportEntryForStorage)
      : [],
  };

  const serialized = JSON.stringify(safePayload);
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, serialized);
      return { persisted: true, backend: 'localStorage' };
    } catch {
      memoryFallback = serialized;
      return { persisted: false, backend: 'memory' };
    }
  }
  memoryFallback = serialized;
  return { persisted: false, backend: 'memory' };
}

export function clearNavigatorState() {
  memoryFallback = null;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanup failures in restricted storage contexts.
    }
  }
}
