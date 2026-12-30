/**
 * @file storage.js
 * @description Offline-first localStorage persistence with automatic pre-save
 * redaction and safe in-memory fallback when browser storage is blocked (#6933).
 */

import { sanitizeFollowUpForStorage } from './privacy.js';
import { MAX_LOCAL_RECORDS, SCHEMA_VERSION } from './schema.js';

export const STORAGE_KEY = 'chs_ambulance_access_navigator_v1';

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
    serviceTier: 'emergency_108_112',
    issueType: 'no_dispatch_or_delay',
    localContext: 'district_hospital',
    isEmergency: false,
    hasWrittenSlip: false,
    checkedChecklistIds: [],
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

    const checkedIds = Array.isArray(parsed.checkedChecklistIds)
      ? parsed.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [];

    return {
      schemaVersion: SCHEMA_VERSION,
      stateId: typeof parsed.stateId === 'string' ? parsed.stateId : defaults.stateId,
      serviceTier: typeof parsed.serviceTier === 'string' ? parsed.serviceTier : defaults.serviceTier,
      issueType: typeof parsed.issueType === 'string' ? parsed.issueType : defaults.issueType,
      localContext: typeof parsed.localContext === 'string' ? parsed.localContext : defaults.localContext,
      isEmergency: Boolean(parsed.isEmergency),
      hasWrittenSlip: Boolean(parsed.hasWrittenSlip),
      checkedChecklistIds: checkedIds,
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
    serviceTier: typeof state?.serviceTier === 'string' ? state.serviceTier : defaults.serviceTier,
    issueType: typeof state?.issueType === 'string' ? state.issueType : defaults.issueType,
    localContext: typeof state?.localContext === 'string' ? state.localContext : defaults.localContext,
    isEmergency: Boolean(state?.isEmergency),
    hasWrittenSlip: Boolean(state?.hasWrittenSlip),
    checkedChecklistIds: Array.isArray(state?.checkedChecklistIds)
      ? state.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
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
      // Ignore storage errors in restricted environments.
    }
  }
}
