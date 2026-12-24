import { sanitizePlainText } from '../utils/safeContent.js';
import { hasSensitivePersonalData } from './womenDisabilitySupportService.js';

export const WOMEN_DISABILITY_NOTES_STORAGE_KEY =
  'civic_women_disability_support_notes_v1';

export const NOTE_STATUSES = Object.freeze([
  'considering',
  'preparing_documents',
  'applied_on_official_portal',
]);

const MAX_NOTE_LENGTH = 1000;
const RECORD_ID_RE = /^[a-z0-9-]{1,100}$/;

const EMPTY_ENTRY = Object.freeze({
  applicationStatus: 'considering',
  note: '',
  completedChecklist: {},
  updatedAt: '',
});

const getStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function readPrivateSupportNotes(storage = getStorage()) {
  if (!storage) return {};
  const raw = storage.getItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY);
  if (!raw) return {};

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved private application notes are corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved private application notes format is invalid.');
  }

  const out = {};
  for (const [id, value] of Object.entries(parsed)) {
    if (!RECORD_ID_RE.test(id) || !value || typeof value !== 'object' || Array.isArray(value)) {
      continue;
    }
    const status = NOTE_STATUSES.includes(value.applicationStatus)
      ? value.applicationStatus
      : 'considering';
    const note = sanitizePlainText(typeof value.note === 'string' ? value.note : '', {
      max: MAX_NOTE_LENGTH,
      multiline: true,
    });
    const completedChecklist =
      value.completedChecklist &&
      typeof value.completedChecklist === 'object' &&
      !Array.isArray(value.completedChecklist)
        ? Object.fromEntries(
            Object.entries(value.completedChecklist).filter(
              ([k, done]) => typeof k === 'string' && typeof done === 'boolean'
            )
          )
        : {};
    const updatedAt = typeof value.updatedAt === 'string' ? value.updatedAt.slice(0, 32) : '';
    out[id] = {
      applicationStatus: status,
      note,
      completedChecklist,
      updatedAt,
    };
  }
  return out;
}

export function savePrivateSupportNote(recordId, entry, storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  if (typeof recordId !== 'string' || !RECORD_ID_RE.test(recordId)) {
    throw new Error('Select a valid scheme or facility before saving private notes.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Invalid private note entry.');
  }

  const cleanedNote = sanitizePlainText(typeof entry.note === 'string' ? entry.note : '', {
    max: MAX_NOTE_LENGTH,
    multiline: true,
  });

  if (hasSensitivePersonalData(cleanedNote)) {
    throw new Error(
      'Do not enter Aadhaar, PAN, UDID numbers, phone numbers, email addresses, or bank/IFSC details in application notes.'
    );
  }

  const existing = readPrivateSupportNotes(storage);
  const nextEntry = {
    applicationStatus: NOTE_STATUSES.includes(entry.applicationStatus)
      ? entry.applicationStatus
      : EMPTY_ENTRY.applicationStatus,
    note: cleanedNote,
    completedChecklist:
      entry.completedChecklist &&
      typeof entry.completedChecklist === 'object' &&
      !Array.isArray(entry.completedChecklist)
        ? Object.fromEntries(
            Object.entries(entry.completedChecklist).filter(
              ([k, done]) => typeof k === 'string' && typeof done === 'boolean'
            )
          )
        : {},
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  existing[recordId] = nextEntry;
  storage.setItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY, JSON.stringify(existing));
  return nextEntry;
}

export function deletePrivateSupportNote(recordId, storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  const existing = readPrivateSupportNotes(storage);
  delete existing[recordId];
  if (Object.keys(existing).length > 0) {
    storage.setItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY, JSON.stringify(existing));
  } else {
    storage.removeItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY);
  }
}

export function deleteAllPrivateSupportNotes(storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  storage.removeItem(WOMEN_DISABILITY_NOTES_STORAGE_KEY);
}

export function exportPrivateSupportNotesPayload(storage = getStorage()) {
  const notes = readPrivateSupportNotes(storage);
  return {
    exportedAt: new Date().toISOString(),
    scope: 'browser-local-only',
    entryCount: Object.keys(notes).length,
    privacyNotice:
      'Contains only browser-local application status and notes. Never uploaded or shared in URLs.',
    entries: notes,
  };
}
