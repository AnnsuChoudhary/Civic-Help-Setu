/**
 * @file storage.js
 * @description Offline-first, privacy-redacted localStorage persistence with
 * corrupt-payload recovery and SSR/private-mode memory fallback for issue #6932.
 * Nothing entered by the resident is sent off-device.
 */

import {
  DEFAULT_REFERENCE_DATE,
  FACILITY_TIERS,
  FOLLOW_UP_STATUSES,
  isValidIsoDate,
  LOCAL_BODY_TYPES,
  MAX_FOLLOW_UP_ENTRIES,
  RECORD_PROVENANCE_TYPES,
  REPORTING_CATEGORIES,
  SCHEMA_VERSION,
  validateFollowUpEntry,
} from './schema.js';
import { sanitizeMedicineNote, sanitizePlainLine } from './privacy.js';

export const STORAGE_KEY = 'chs.essential_medicine_stock_out_reporting.v1';

let memoryFallback = null;

export function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: 'MH',
    facilityTier: 'sdh_district_hospital',
    categoryId: 'formulary_stock_out',
    localBodyType: 'municipality',
    isCentralHospital: false,
    isUrgentClinicalNeed: false,
    hasWrittenNaSlip: false,
    observedDate: DEFAULT_REFERENCE_DATE,
    checkedDocIds: [],
    followUpEntries: [],
    savedAt: null,
  };
}

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeStoredEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = {
    id: sanitizePlainLine(raw.id, 64),
    shortLabel: sanitizeMedicineNote(raw.shortLabel, { max: 140, multiline: false }),
    stateId: sanitizePlainLine(raw.stateId, 20),
    facilityTier: FACILITY_TIERS.includes(raw.facilityTier)
      ? raw.facilityTier
      : 'sdh_district_hospital',
    categoryId: REPORTING_CATEGORIES.includes(raw.categoryId)
      ? raw.categoryId
      : 'formulary_stock_out',
    localBodyType: LOCAL_BODY_TYPES.includes(raw.localBodyType)
      ? raw.localBodyType
      : 'municipality',
    statusId: FOLLOW_UP_STATUSES.includes(raw.statusId)
      ? raw.statusId
      : 'preparing_enquiry',
    observedDate: isValidIsoDate(raw.observedDate)
      ? raw.observedDate
      : DEFAULT_REFERENCE_DATE,
    nextReviewDate: isValidIsoDate(raw.nextReviewDate) ? raw.nextReviewDate : '',
    notes: sanitizeMedicineNote(raw.notes || '', { max: 500, multiline: true }),
    provenance:
      raw.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        ? RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        : RECORD_PROVENANCE_TYPES.USER_ENTERED,
    officiallyConfirmed: false,
  };
  return validateFollowUpEntry(candidate).valid ? candidate : null;
}

function normalizeState(parsed) {
  const defaults = createDefaultState();
  if (!parsed || typeof parsed !== 'object') return defaults;

  const checkedDocIds = Array.isArray(parsed.checkedDocIds)
    ? Array.from(
        new Set(
          parsed.checkedDocIds
            .map((id) => sanitizePlainLine(id, 80))
            .filter(Boolean),
        ),
      )
    : [];

  const followUpEntries = Array.isArray(parsed.followUpEntries)
    ? parsed.followUpEntries
        .map(sanitizeStoredEntry)
        .filter(Boolean)
        .slice(0, MAX_FOLLOW_UP_ENTRIES)
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: sanitizePlainLine(parsed.stateId || defaults.stateId, 24) || defaults.stateId,
    facilityTier: FACILITY_TIERS.includes(parsed.facilityTier)
      ? parsed.facilityTier
      : defaults.facilityTier,
    categoryId: REPORTING_CATEGORIES.includes(parsed.categoryId)
      ? parsed.categoryId
      : defaults.categoryId,
    localBodyType: LOCAL_BODY_TYPES.includes(parsed.localBodyType)
      ? parsed.localBodyType
      : defaults.localBodyType,
    isCentralHospital: Boolean(parsed.isCentralHospital),
    isUrgentClinicalNeed: Boolean(parsed.isUrgentClinicalNeed),
    hasWrittenNaSlip: Boolean(parsed.hasWrittenNaSlip),
    observedDate: isValidIsoDate(parsed.observedDate)
      ? parsed.observedDate
      : defaults.observedDate,
    checkedDocIds,
    followUpEntries,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
  };
}

export function loadReporterState() {
  const storage = getStorage();
  if (!storage) {
    return memoryFallback ? normalizeState(memoryFallback) : createDefaultState();
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return createDefaultState();
  }
}

export function saveReporterState(state) {
  const normalized = normalizeState({
    ...state,
    savedAt: new Date().toISOString(),
  });
  const storage = getStorage();
  if (!storage) {
    memoryFallback = normalized;
    return { saved: true, backend: 'memory', state: normalized };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return { saved: true, backend: 'localStorage', state: normalized };
  } catch {
    memoryFallback = normalized;
    return { saved: true, backend: 'memory', state: normalized };
  }
}

export function clearReporterState() {
  memoryFallback = null;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors in restricted browsers.
    }
  }
  return createDefaultState();
}
