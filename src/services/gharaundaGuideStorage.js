/**
 * @file gharaundaGuideStorage.js
 * @description Consent-gated, PII-screened browser-local storage for Gharaunda
 * private family/guardian notes, admission checklist progress, and local
 * outdated/inaccessible listing reports (#3706).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` as `chs_gharaunda_guide_v1` (`consentRequired: true`).
 * - All writes pass through `safeStorageWrite` and never sync to shareable URLs, public maps, or analytics.
 * - Supports JSON export, per-entry deletion, report deletion, and full consent-withdrawal purge.
 */

import { sanitizePlainText } from '../utils/safeContent.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { hasForbiddenPersonalData } from './gharaundaGuideService.js';

export const GHARAUNDA_STORAGE_KEY = 'chs_gharaunda_guide_v1';

export const GHARAUNDA_ADMISSION_STAGES = Object.freeze([
  'not_started',
  'verifying_ro_and_ngo_darpan',
  'confirming_vacancy_ratio',
  'preparing_docs_and_llc',
  'assessment_scheduled',
]);

const MAX_NOTE_LENGTH = 600;

export const EMPTY_GHARAUNDA_STORAGE_STATE = Object.freeze({
  consentGranted: false,
  checklistProgress: {},
  privateNotes: {},
  listingReports: [],
  updatedAt: '',
});

const resolveStorage = (customStorage) => {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof globalThis.localStorage !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
};

const emptyState = () => ({
  consentGranted: false,
  checklistProgress: {},
  privateNotes: {},
  listingReports: [],
  updatedAt: '',
});

function normalizeNotesMap(rawNotes) {
  if (!rawNotes || typeof rawNotes !== 'object' || Array.isArray(rawNotes)) return {};
  const cleaned = {};
  for (const [code, entry] of Object.entries(rawNotes)) {
    if (!entry || typeof entry !== 'object') continue;
    const upperCode = sanitizePlainText(code, { max: 16, multiline: false }).toUpperCase();
    if (!upperCode) continue;
    cleaned[upperCode] = {
      jurisdictionCode: upperCode,
      admissionStage: GHARAUNDA_ADMISSION_STAGES.includes(entry.admissionStage)
        ? entry.admissionStage
        : 'not_started',
      noteText: sanitizePlainText(typeof entry.noteText === 'string' ? entry.noteText : '', {
        max: MAX_NOTE_LENGTH,
        multiline: true,
      }),
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt.slice(0, 32) : '',
    };
  }
  return cleaned;
}

function normalizeReportsList(rawReports) {
  if (!Array.isArray(rawReports)) return [];
  return rawReports
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
    .slice(0, 50)
    .map((item) => ({
      id: sanitizePlainText(item.id, { max: 64, multiline: false }),
      listingId: sanitizePlainText(item.listingId || '', { max: 80, multiline: false }),
      listingName: sanitizePlainText(item.listingName || '', { max: 140, multiline: false }),
      jurisdictionCode: sanitizePlainText(item.jurisdictionCode || '', {
        max: 16,
        multiline: false,
      }).toUpperCase(),
      reasonCategory: sanitizePlainText(item.reasonCategory || '', { max: 60, multiline: false }),
      summary: sanitizePlainText(item.summary || '', { max: 800, multiline: true }),
      officialSourceUrl:
        typeof item.officialSourceUrl === 'string' ? item.officialSourceUrl.slice(0, 300) : null,
      sourceUnavailableConfirmed: Boolean(item.sourceUnavailableConfirmed),
      observedDate: sanitizePlainText(item.observedDate || '', { max: 16, multiline: false }),
      status: sanitizePlainText(item.status || 'awaiting_verification', {
        max: 40,
        multiline: false,
      }),
      createdAt: typeof item.createdAt === 'string' ? item.createdAt.slice(0, 32) : '',
    }));
}

export function readGharaundaLocalState(storage = resolveStorage()) {
  if (!storage) return emptyState();
  const raw = storage.getItem(GHARAUNDA_STORAGE_KEY);
  if (!raw) return emptyState();

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved Gharaunda guide data is corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.consentGranted) {
    return emptyState();
  }

  const checklistProgress =
    parsed.checklistProgress &&
    typeof parsed.checklistProgress === 'object' &&
    !Array.isArray(parsed.checklistProgress)
      ? Object.fromEntries(
          Object.entries(parsed.checklistProgress).filter(
            ([k, done]) => typeof k === 'string' && typeof done === 'boolean'
          )
        )
      : {};

  return {
    consentGranted: true,
    checklistProgress,
    privateNotes: normalizeNotesMap(parsed.privateNotes),
    listingReports: normalizeReportsList(parsed.listingReports),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt.slice(0, 32) : '',
  };
}

function writeState(nextState, storage) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  const payload = {
    consentGranted: true,
    checklistProgress: nextState.checklistProgress || {},
    privateNotes: normalizeNotesMap(nextState.privateNotes),
    listingReports: normalizeReportsList(nextState.listingReports),
    updatedAt: new Date().toISOString(),
  };

  if (hasForbiddenPersonalData(payload.privateNotes) || hasForbiddenPersonalData(payload.listingReports)) {
    throw new Error(
      'Blocked for family privacy: Do not store Aadhaar, PAN, UDID numbers, phone numbers, emails, bank details, or OTPs locally.'
    );
  }

  const ok = safeStorageWrite(GHARAUNDA_STORAGE_KEY, payload, storage);
  if (!ok) {
    throw new Error('Storage write was blocked by the sensitive-data guard.');
  }
  return payload;
}

export function setGharaundaStorageConsent(granted, storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  if (!granted) {
    storage.removeItem(GHARAUNDA_STORAGE_KEY);
    return emptyState();
  }

  let existing;
  try {
    existing = readGharaundaLocalState(storage);
  } catch {
    existing = emptyState();
  }

  return writeState(existing, storage);
}

export function saveGharaundaChecklist(checklistProgress, storage = resolveStorage()) {
  const current = readGharaundaLocalState(storage);
  if (!current.consentGranted) {
    throw new Error('Enable local browser storage consent before saving checklist progress.');
  }
  return writeState({ ...current, checklistProgress }, storage);
}

export function saveGharaundaPrivateNote(
  jurisdictionCode,
  payload,
  storage = resolveStorage()
) {
  const code = sanitizePlainText(jurisdictionCode || '', {
    max: 16,
    multiline: false,
  }).toUpperCase();
  if (!code) {
    throw new Error('Select a valid State/UT or Central jurisdiction.');
  }
  if (hasForbiddenPersonalData(payload)) {
    throw new Error(
      'Blocked for family privacy: Do not store Aadhaar, PAN, UDID numbers, phone numbers, emails, bank details, or personal identifiers in local notes.'
    );
  }

  const current = readGharaundaLocalState(storage);
  if (!current.consentGranted) {
    throw new Error('Enable local browser storage consent before saving private notes.');
  }

  const nextNotes = {
    ...current.privateNotes,
    [code]: {
      jurisdictionCode: code,
      admissionStage: GHARAUNDA_ADMISSION_STAGES.includes(payload?.admissionStage)
        ? payload.admissionStage
        : 'not_started',
      noteText: sanitizePlainText(typeof payload?.noteText === 'string' ? payload.noteText : '', {
        max: MAX_NOTE_LENGTH,
        multiline: true,
      }),
      updatedAt: new Date().toISOString(),
    },
  };

  return writeState({ ...current, privateNotes: nextNotes }, storage);
}

export function deleteGharaundaPrivateNote(jurisdictionCode, storage = resolveStorage()) {
  const code = sanitizePlainText(jurisdictionCode || '', {
    max: 16,
    multiline: false,
  }).toUpperCase();
  const current = readGharaundaLocalState(storage);
  if (!current.consentGranted) return emptyState();
  const nextNotes = { ...current.privateNotes };
  delete nextNotes[code];
  return writeState({ ...current, privateNotes: nextNotes }, storage);
}

export function saveGharaundaListingReport(sanitizedReport, storage = resolveStorage()) {
  if (!sanitizedReport || typeof sanitizedReport !== 'object') {
    throw new Error('Invalid listing report payload.');
  }
  if (hasForbiddenPersonalData(sanitizedReport)) {
    throw new Error(
      'Blocked for privacy: Listing reports cannot contain personal identifiers.'
    );
  }
  const current = readGharaundaLocalState(storage);
  if (!current.consentGranted) {
    throw new Error(
      'Enable local browser storage consent to save listing reports in your browser queue.'
    );
  }
  const nextReports = [sanitizedReport, ...current.listingReports].slice(0, 50);
  return writeState({ ...current, listingReports: nextReports }, storage);
}

export function deleteGharaundaListingReport(reportId, storage = resolveStorage()) {
  const current = readGharaundaLocalState(storage);
  if (!current.consentGranted) return emptyState();
  const nextReports = current.listingReports.filter((r) => r.id !== reportId);
  return writeState({ ...current, listingReports: nextReports }, storage);
}

export function deleteAllGharaundaLocalData(storage = resolveStorage()) {
  if (!storage) return;
  storage.removeItem(GHARAUNDA_STORAGE_KEY);
}

export function exportGharaundaLocalData(
  storage = resolveStorage(),
  sessionFallbackState = null
) {
  let state;
  try {
    state = readGharaundaLocalState(storage);
  } catch {
    state = emptyState();
  }
  const effective = state.consentGranted ? state : sessionFallbackState || state;
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      storageScope: state.consentGranted ? 'browser_local_only' : 'session_only',
      privacyNotice:
        'Private family/guardian notes are kept strictly local and separated from public listing-correction drafts. Do not share privateNotes publicly.',
      checklistProgress: effective.checklistProgress || {},
      privateNotes: effective.privateNotes || {},
      listingReports: effective.listingReports || [],
    },
    null,
    2
  );
}
