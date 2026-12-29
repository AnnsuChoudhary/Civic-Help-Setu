/**
 * @file storage.js
 * @description Offline-first localStorage persistence with automatic pre-save
 * redaction and safe in-memory fallback when browser storage is blocked (#7283).
 */

import { MAX_LOCAL_RECORDS, SCHEMA_VERSION } from './schema.js';
import { sanitizeCaseLogForStorage } from './privacy.js';

export const STORAGE_KEY = 'chs_elec_billing_case_v1';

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

export function getDefaultCaseState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: 'maharashtra',
    discomId: 'msedcl',
    disputeType: 'abnormal_bill',
    meterType: 'postpaid_electronic',
    consumerCategory: 'domestic',
    checkedChecklistIds: [],
    caseLogs: [],
  };
}

export function loadCaseState() {
  const defaults = getDefaultCaseState();
  const storage = getSafeStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const caseLogs = Array.isArray(parsed.caseLogs)
      ? parsed.caseLogs.slice(0, MAX_LOCAL_RECORDS).map(sanitizeCaseLogForStorage)
      : [];

    const checkedIds = Array.isArray(parsed.checkedChecklistIds)
      ? parsed.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 40)
      : [];

    return {
      schemaVersion: SCHEMA_VERSION,
      stateId: typeof parsed.stateId === 'string' ? parsed.stateId : defaults.stateId,
      discomId: typeof parsed.discomId === 'string' ? parsed.discomId : defaults.discomId,
      disputeType: typeof parsed.disputeType === 'string' ? parsed.disputeType : defaults.disputeType,
      meterType: typeof parsed.meterType === 'string' ? parsed.meterType : defaults.meterType,
      consumerCategory: typeof parsed.consumerCategory === 'string' ? parsed.consumerCategory : defaults.consumerCategory,
      checkedChecklistIds: checkedIds,
      caseLogs,
    };
  } catch {
    return defaults;
  }
}

export function saveCaseState(state) {
  const defaults = getDefaultCaseState();
  const safePayload = {
    schemaVersion: SCHEMA_VERSION,
    stateId: typeof state?.stateId === 'string' ? state.stateId : defaults.stateId,
    discomId: typeof state?.discomId === 'string' ? state.discomId : defaults.discomId,
    disputeType: typeof state?.disputeType === 'string' ? state.disputeType : defaults.disputeType,
    meterType: typeof state?.meterType === 'string' ? state.meterType : defaults.meterType,
    consumerCategory: typeof state?.consumerCategory === 'string' ? state.consumerCategory : defaults.consumerCategory,
    checkedChecklistIds: Array.isArray(state?.checkedChecklistIds)
      ? state.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 40)
      : [],
    caseLogs: Array.isArray(state?.caseLogs)
      ? state.caseLogs.slice(0, MAX_LOCAL_RECORDS).map(sanitizeCaseLogForStorage)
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

export function clearCaseState() {
  memoryFallback = null;
  const storage = getSafeStorage();
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted browser contexts.
  }
}
