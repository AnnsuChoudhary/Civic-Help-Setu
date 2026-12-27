/**
 * @file storage.js
 * @description Versioned, privacy-safe browser `localStorage` persistence for
 * Issue #6482 with corrupt-payload recovery and SSR/private-mode memory fallback.
 *
 * All user-entered case entries are saved strictly on the user's device and
 * explicitly marked `origin: 'user_entered'` and `officiallyConfirmed: false`.
 */

import { CASE_STAGES } from './catalog.js';
import { redactSensitiveText, validateMaskedReference } from './privacy.js';

export const STORAGE_KEY = 'chs_wetland_encroachment_tracker_v1';
export const STORAGE_VERSION = 1;

const VALID_STAGE_IDS = new Set(CASE_STAGES.map((s) => s.id));
const memoryFallback = new Map();

function getBrowserStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function sanitizeStoredEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;

  const refCheck = validateMaskedReference(entry.maskedReference);
  if (!refCheck.valid) return null;

  const stageId = VALID_STAGE_IDS.has(entry.stageId) ? entry.stageId : 'observation_logged';
  const notesResult = redactSensitiveText(entry.sanitizedNotes || '');
  const titleResult = redactSensitiveText(entry.title || 'Wetland case note');

  return {
    id: typeof entry.id === 'string' && entry.id.trim() ? entry.id.trim().slice(0, 64) : `case-${Date.now()}`,
    maskedReference: refCheck.value,
    title: titleResult.sanitized.slice(0, 120) || 'Wetland case note',
    stateCode: typeof entry.stateCode === 'string' ? entry.stateCode.slice(0, 10) : 'OTHER',
    districtName: typeof entry.districtName === 'string' ? entry.districtName.slice(0, 80) : 'Verify locally',
    wetlandCategoryId: typeof entry.wetlandCategoryId === 'string' ? entry.wetlandCategoryId : 'inventory_only',
    issueTypeId: typeof entry.issueTypeId === 'string' ? entry.issueTypeId : 'boundary_dispute_record',
    authorityName: redactSensitiveText(entry.authorityName || 'State / UT Wetland Authority').sanitized.slice(0, 120),
    stageId,
    submittedDate: typeof entry.submittedDate === 'string' ? entry.submittedDate.slice(0, 10) : '',
    lastUpdatedDate: typeof entry.lastUpdatedDate === 'string' ? entry.lastUpdatedDate.slice(0, 10) : '',
    sanitizedNotes: notesResult.sanitized.slice(0, 600),
    origin: entry.isIllustrativeSample ? 'illustrative_sample' : 'user_entered',
    officiallyConfirmed: false,
    isIllustrativeSample: Boolean(entry.isIllustrativeSample),
  };
}

export function loadTrackerState() {
  const storage = getBrowserStorage();
  const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback.get(STORAGE_KEY) || null;

  if (!raw) {
    return {
      entries: [],
      checklistDone: {},
      recoveredFromCorruption: false,
      usedFallbackStorage: !storage,
    };
  }

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== STORAGE_VERSION) {
      return {
        entries: [],
        checklistDone: {},
        recoveredFromCorruption: true,
        usedFallbackStorage: !storage,
      };
    }

    const entries = Array.isArray(parsed.entries)
      ? parsed.entries.map(sanitizeStoredEntry).filter(Boolean)
      : [];
    const checklistDone =
      parsed.checklistDone && typeof parsed.checklistDone === 'object'
        ? parsed.checklistDone
        : {};

    return {
      entries,
      checklistDone,
      recoveredFromCorruption: false,
      usedFallbackStorage: !storage,
    };
  } catch {
    return {
      entries: [],
      checklistDone: {},
      recoveredFromCorruption: true,
      usedFallbackStorage: !storage,
    };
  }
}

export function saveTrackerState({ entries = [], checklistDone = {} }) {
  const cleanEntries = Array.isArray(entries)
    ? entries.map(sanitizeStoredEntry).filter(Boolean)
    : [];
  const payload = JSON.stringify({
    version: STORAGE_VERSION,
    entries: cleanEntries,
    checklistDone: checklistDone && typeof checklistDone === 'object' ? checklistDone : {},
  });

  const storage = getBrowserStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, payload);
      return { saved: true, usedFallbackStorage: false };
    } catch {
      memoryFallback.set(STORAGE_KEY, payload);
      return { saved: true, usedFallbackStorage: true };
    }
  }

  memoryFallback.set(STORAGE_KEY, payload);
  return { saved: true, usedFallbackStorage: true };
}

export function clearTrackerState() {
  const storage = getBrowserStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }
  memoryFallback.delete(STORAGE_KEY);
}
