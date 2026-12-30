/**
 * @file storage.js
 * @description Offline-first, privacy-redacted localStorage persistence with
 * corrupt-payload recovery and SSR/private-mode memory fallback for issue #6931.
 * Nothing entered by the resident leaves the device.
 */

import {
  DEFAULT_REFERENCE_DATE,
  EVIDENCE_STATUSES,
  FACILITY_TYPES,
  isValidIsoDate,
  ISSUE_CATEGORIES,
  LOCAL_BODY_TYPES,
  MAX_EVIDENCE_ENTRIES,
  RECORD_PROVENANCE_TYPES,
  SCHEMA_VERSION,
  validateEvidenceEntry,
} from './schema.js';
import { sanitizeClinicalNote, sanitizePlainLine } from './privacy.js';

export const STORAGE_KEY = 'chs.clinical_establishment_registration_verification.v1';

let memoryFallback = null;

export function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: 'UP',
    facilityType: 'hospital_nursing_home',
    issueCategory: 'verify_registration',
    localBodyType: 'municipal_corporation',
    hasDisplayedCert: false,
    isPublicFacility: false,
    isUrgentClinicalRisk: false,
    hasWrittenBillsOrReceipts: false,
    observedDate: DEFAULT_REFERENCE_DATE,
    checkedDocIds: [],
    evidenceEntries: [],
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
    shortLabel: sanitizeClinicalNote(raw.shortLabel, { max: 140, multiline: false }),
    stateId: sanitizePlainLine(raw.stateId, 24),
    facilityType: FACILITY_TYPES.includes(raw.facilityType)
      ? raw.facilityType
      : 'hospital_nursing_home',
    issueCategory: ISSUE_CATEGORIES.includes(raw.issueCategory)
      ? raw.issueCategory
      : 'verify_registration',
    localBodyType: LOCAL_BODY_TYPES.includes(raw.localBodyType)
      ? raw.localBodyType
      : 'municipal_corporation',
    statusId: EVIDENCE_STATUSES.includes(raw.statusId)
      ? raw.statusId
      : 'preparing_evidence',
    observedDate: isValidIsoDate(raw.observedDate)
      ? raw.observedDate
      : DEFAULT_REFERENCE_DATE,
    nextReviewDate: isValidIsoDate(raw.nextReviewDate) ? raw.nextReviewDate : '',
    notes: sanitizeClinicalNote(raw.notes || '', { max: 500, multiline: true }),
    provenance:
      raw.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        ? RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        : RECORD_PROVENANCE_TYPES.USER_ENTERED,
    officiallyConfirmed: false,
  };
  return validateEvidenceEntry(candidate).valid ? candidate : null;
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

  const evidenceEntries = Array.isArray(parsed.evidenceEntries)
    ? parsed.evidenceEntries
        .map(sanitizeStoredEntry)
        .filter(Boolean)
        .slice(0, MAX_EVIDENCE_ENTRIES)
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: sanitizePlainLine(parsed.stateId || defaults.stateId, 24) || defaults.stateId,
    facilityType: FACILITY_TYPES.includes(parsed.facilityType)
      ? parsed.facilityType
      : defaults.facilityType,
    issueCategory: ISSUE_CATEGORIES.includes(parsed.issueCategory)
      ? parsed.issueCategory
      : defaults.issueCategory,
    localBodyType: LOCAL_BODY_TYPES.includes(parsed.localBodyType)
      ? parsed.localBodyType
      : defaults.localBodyType,
    hasDisplayedCert: Boolean(parsed.hasDisplayedCert),
    isPublicFacility: Boolean(parsed.isPublicFacility),
    isUrgentClinicalRisk: Boolean(parsed.isUrgentClinicalRisk),
    hasWrittenBillsOrReceipts: Boolean(parsed.hasWrittenBillsOrReceipts),
    observedDate: isValidIsoDate(parsed.observedDate)
      ? parsed.observedDate
      : defaults.observedDate,
    checkedDocIds,
    evidenceEntries,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
  };
}

export function loadWorkspaceState() {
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

export function saveWorkspaceState(state) {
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

export function clearWorkspaceState() {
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
