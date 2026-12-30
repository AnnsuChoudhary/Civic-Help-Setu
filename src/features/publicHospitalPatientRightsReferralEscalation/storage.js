/**
 * @file storage.js
 * @description Offline-first, privacy-redacted localStorage persistence with
 * corrupt-payload recovery and SSR/private-mode memory fallback for issue #6930.
 * Nothing entered by the resident leaves the device.
 */

import {
  CASE_LOG_STATUSES,
  DEFAULT_REFERENCE_DATE,
  HOSPITAL_TIERS,
  isValidIsoDate,
  ISSUE_CATEGORIES,
  LOCAL_BODY_TYPES,
  MAX_CASE_LOG_ENTRIES,
  RECORD_PROVENANCE_TYPES,
  RECORD_REQUEST_TYPES,
  SCHEMA_VERSION,
  validateCaseLogEntry,
} from './schema.js';
import { sanitizePatientNote, sanitizePlainLine } from './privacy.js';

export const STORAGE_KEY = 'chs.public_hospital_patient_rights_referral_escalation.v1';

let memoryFallback = null;

export function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: 'DL',
    hospitalTier: 'district_hospital',
    issueCategory: 'medical_records_delay',
    localBodyType: 'municipal_corporation',
    recordRequestType: 'indoor_ipd_case_papers',
    isEmergencyNow: false,
    hasWrittenRequest: false,
    isMlcOrThirdParty: false,
    hasAbhaOrIdBarrier: false,
    eventDate: DEFAULT_REFERENCE_DATE,
    checkedDocIds: [],
    caseEntries: [],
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
    shortLabel: sanitizePatientNote(raw.shortLabel, { max: 140, multiline: false }),
    stateId: sanitizePlainLine(raw.stateId, 24),
    hospitalTier: HOSPITAL_TIERS.includes(raw.hospitalTier)
      ? raw.hospitalTier
      : 'district_hospital',
    issueCategory: ISSUE_CATEGORIES.includes(raw.issueCategory)
      ? raw.issueCategory
      : 'medical_records_delay',
    localBodyType: LOCAL_BODY_TYPES.includes(raw.localBodyType)
      ? raw.localBodyType
      : 'municipal_corporation',
    statusId: CASE_LOG_STATUSES.includes(raw.statusId)
      ? raw.statusId
      : 'preparing_documents',
    eventDate: isValidIsoDate(raw.eventDate)
      ? raw.eventDate
      : DEFAULT_REFERENCE_DATE,
    followUpDate: isValidIsoDate(raw.followUpDate) ? raw.followUpDate : '',
    notes: sanitizePatientNote(raw.notes || '', { max: 500, multiline: true }),
    provenance:
      raw.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        ? RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        : RECORD_PROVENANCE_TYPES.USER_ENTERED,
    officiallyConfirmed: false,
  };
  return validateCaseLogEntry(candidate).valid ? candidate : null;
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

  const caseEntries = Array.isArray(parsed.caseEntries)
    ? parsed.caseEntries
        .map(sanitizeStoredEntry)
        .filter(Boolean)
        .slice(0, MAX_CASE_LOG_ENTRIES)
    : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    stateId: sanitizePlainLine(parsed.stateId || defaults.stateId, 24) || defaults.stateId,
    hospitalTier: HOSPITAL_TIERS.includes(parsed.hospitalTier)
      ? parsed.hospitalTier
      : defaults.hospitalTier,
    issueCategory: ISSUE_CATEGORIES.includes(parsed.issueCategory)
      ? parsed.issueCategory
      : defaults.issueCategory,
    localBodyType: LOCAL_BODY_TYPES.includes(parsed.localBodyType)
      ? parsed.localBodyType
      : defaults.localBodyType,
    recordRequestType: RECORD_REQUEST_TYPES.includes(parsed.recordRequestType)
      ? parsed.recordRequestType
      : defaults.recordRequestType,
    isEmergencyNow: Boolean(parsed.isEmergencyNow),
    hasWrittenRequest: Boolean(parsed.hasWrittenRequest),
    isMlcOrThirdParty: Boolean(parsed.isMlcOrThirdParty),
    hasAbhaOrIdBarrier: Boolean(parsed.hasAbhaOrIdBarrier),
    eventDate: isValidIsoDate(parsed.eventDate)
      ? parsed.eventDate
      : defaults.eventDate,
    checkedDocIds,
    caseEntries,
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
