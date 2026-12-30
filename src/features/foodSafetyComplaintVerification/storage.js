/**
 * @file storage.js
 * @description Offline-first localStorage persistence with pre-save redaction,
 * safe JSON parsing, and in-memory fallback when storage is unavailable
 * (#6935).
 */

import { sanitizeFollowUpForStorage, sanitizePublicFssaiNumber } from './privacy.js';

export const STORAGE_KEY = 'chs_food_safety_complaint_verification_v1';

let memoryFallback = null;

export function getDefaultGuideState() {
  return {
    stateId: 'maharashtra',
    issueCategory: 'adulteration_foreign',
    businessScope: 'unknown',
    fssaiNumber: '',
    hasAcuteSymptoms: false,
    checkedChecklistIds: [],
    followUpEntries: [],
  };
}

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

export function loadGuideState() {
  const fallback = getDefaultGuideState();
  const storage = getStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return {
      stateId: typeof parsed.stateId === 'string' ? parsed.stateId : fallback.stateId,
      issueCategory: typeof parsed.issueCategory === 'string' ? parsed.issueCategory : fallback.issueCategory,
      businessScope: typeof parsed.businessScope === 'string' ? parsed.businessScope : fallback.businessScope,
      fssaiNumber: sanitizePublicFssaiNumber(parsed.fssaiNumber || ''),
      hasAcuteSymptoms: Boolean(parsed.hasAcuteSymptoms),
      checkedChecklistIds: Array.isArray(parsed.checkedChecklistIds)
        ? parsed.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
        : [],
      followUpEntries: Array.isArray(parsed.followUpEntries)
        ? parsed.followUpEntries
            .filter((item) => item && typeof item === 'object')
            .slice(0, 100)
            .map(sanitizeFollowUpForStorage)
        : [],
    };
  } catch {
    return fallback;
  }
}

export function saveGuideState(state) {
  const safeState = {
    stateId: typeof state?.stateId === 'string' ? state.stateId : 'maharashtra',
    issueCategory: typeof state?.issueCategory === 'string' ? state.issueCategory : 'adulteration_foreign',
    businessScope: typeof state?.businessScope === 'string' ? state.businessScope : 'unknown',
    fssaiNumber: sanitizePublicFssaiNumber(state?.fssaiNumber || ''),
    hasAcuteSymptoms: Boolean(state?.hasAcuteSymptoms),
    checkedChecklistIds: Array.isArray(state?.checkedChecklistIds)
      ? state.checkedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [],
    followUpEntries: Array.isArray(state?.followUpEntries)
      ? state.followUpEntries
          .filter((item) => item && typeof item === 'object')
          .slice(0, 100)
          .map(sanitizeFollowUpForStorage)
      : [],
  };
  const serialized = JSON.stringify(safeState);
  const storage = getStorage();
  try {
    if (storage) {
      storage.setItem(STORAGE_KEY, serialized);
      memoryFallback = null;
      return true;
    }
  } catch {
    // Fall back to in-memory copy when quota or privacy mode blocks localStorage.
  }
  memoryFallback = serialized;
  return false;
}

export function clearGuideState() {
  memoryFallback = null;
  const storage = getStorage();
  try {
    if (storage) storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors in restricted environments.
  }
  return getDefaultGuideState();
}
