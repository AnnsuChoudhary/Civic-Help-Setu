/**
 * @file storage.js
 * @description Offline-first localStorage persistence with automatic pre-save
 * redaction and safe in-memory fallback when browser storage is unavailable (#7284).
 */

import { MAX_LOCAL_RECORDS, SCHEMA_VERSION } from './schema.js';
import { sanitizeFollowUpForStorage } from './privacy.js';

export const STORAGE_KEY = 'chs_elec_tenant_nav_v1';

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
    stateId: 'delhi',
    tenancySituation: 'tenant_no_noc',
    areaType: 'metro',
    connectionScenario: 'new_domestic',
    hasExistingLine: true,
    landlordWithholdingPower: false,
    hasPreviousArrears: false,
    hasLiveHazard: false,
    checkedSafetyIds: [],
    followUpEntries: [],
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

    const entries = Array.isArray(parsed.followUpEntries)
      ? parsed.followUpEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeFollowUpForStorage)
      : [];

    const safetyIds = Array.isArray(parsed.checkedSafetyIds)
      ? parsed.checkedSafetyIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [];

    return {
      schemaVersion: SCHEMA_VERSION,
      stateId: typeof parsed.stateId === 'string' ? parsed.stateId : defaults.stateId,
      tenancySituation:
        typeof parsed.tenancySituation === 'string'
          ? parsed.tenancySituation
          : defaults.tenancySituation,
      areaType: typeof parsed.areaType === 'string' ? parsed.areaType : defaults.areaType,
      connectionScenario:
        typeof parsed.connectionScenario === 'string'
          ? parsed.connectionScenario
          : defaults.connectionScenario,
      hasExistingLine: parsed.hasExistingLine !== false,
      landlordWithholdingPower: Boolean(parsed.landlordWithholdingPower),
      hasPreviousArrears: Boolean(parsed.hasPreviousArrears),
      hasLiveHazard: Boolean(parsed.hasLiveHazard),
      checkedSafetyIds: safetyIds,
      followUpEntries: entries,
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
    tenancySituation:
      typeof state?.tenancySituation === 'string'
        ? state.tenancySituation
        : defaults.tenancySituation,
    areaType: typeof state?.areaType === 'string' ? state.areaType : defaults.areaType,
    connectionScenario:
      typeof state?.connectionScenario === 'string'
        ? state.connectionScenario
        : defaults.connectionScenario,
    hasExistingLine: state?.hasExistingLine !== false,
    landlordWithholdingPower: Boolean(state?.landlordWithholdingPower),
    hasPreviousArrears: Boolean(state?.hasPreviousArrears),
    hasLiveHazard: Boolean(state?.hasLiveHazard),
    checkedSafetyIds: Array.isArray(state?.checkedSafetyIds)
      ? state.checkedSafetyIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [],
    followUpEntries: Array.isArray(state?.followUpEntries)
      ? state.followUpEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeFollowUpForStorage)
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
      // Ignore storage removal errors in restricted browser modes.
    }
  }
}
