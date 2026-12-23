/**
 * Device-local storage for parent/caregiver preparation notes & checklists (#3699).
 *
 * Privacy boundary:
 * - Data stays exclusively in browser localStorage and is never sent to servers,
 *   public maps, analytics, or shareable URLs.
 * - Rejects notes containing child names, student IDs, clinical diagnoses, Aadhaar,
 *   PAN, phone numbers, or emails.
 * - Provides explicit JSON export and per-item / full deletion controls.
 */

import {
  cleanSafeText,
  hasForbiddenChildOrPiiData,
  isValidIsoDate,
  MAX_NOTE_LENGTH,
} from './inclusiveEducationLocatorService.js';

export const INCLUSIVE_EDU_NOTES_STORAGE_KEY = 'civic_inclusive_edu_prep_notes_v1';

export const PREP_CHECKLIST_ITEMS = Object.freeze([
  ['referral_path', 'Confirm referral route with school Head / BRC / DEO'],
  ['accessibility_check', 'Confirm ramp, toilet, and ground-floor access before visiting'],
  ['official_circular', 'Check latest official circular / portal timings'],
  ['documents_physical', 'Keep physical copies of address/school records ready (do not upload here)'],
]);

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeEntry(raw) {
  const completed =
    raw?.completed && typeof raw.completed === 'object' && !Array.isArray(raw.completed)
      ? Object.fromEntries(
          PREP_CHECKLIST_ITEMS.map(([key]) => [key, raw.completed[key] === true])
        )
      : {};

  return {
    visitDate: isValidIsoDate(raw?.visitDate) ? raw.visitDate : '',
    completed,
    notes: cleanSafeText(typeof raw?.notes === 'string' ? raw.notes : '', MAX_NOTE_LENGTH),
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export function readPrepNotesMap(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) return {};
  const raw = store.getItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY);
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved preparation notes data is invalid.');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([key, value]) => [key, normalizeEntry(value)])
  );
}

export function savePrepNote(scopeId, entry, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  if (typeof scopeId !== 'string' || !/^[a-z0-9-]{1,100}$/.test(scopeId)) {
    throw new Error('Select a facility or district entry before saving notes.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Preparation note payload is invalid.');
  }

  const noteText = cleanSafeText(entry.notes || '', MAX_NOTE_LENGTH);
  if (hasForbiddenChildOrPiiData(noteText)) {
    throw new Error(
      'Private notes cannot include a child’s name, student/UDID ID, clinical diagnosis, Aadhaar, phone number, or email.'
    );
  }

  const currentMap = readPrepNotesMap(store);
  const nextEntry = {
    visitDate: isValidIsoDate(entry.visitDate) ? entry.visitDate : '',
    completed: Object.fromEntries(
      PREP_CHECKLIST_ITEMS.map(([key]) => [key, Boolean(entry.completed?.[key])])
    ),
    notes: noteText,
    updatedAt: new Date().toISOString(),
  };

  currentMap[scopeId] = nextEntry;
  store.setItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY, JSON.stringify(currentMap));
  return nextEntry;
}

export function deletePrepNote(scopeId, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  const currentMap = readPrepNotesMap(store);
  delete currentMap[scopeId];
  if (Object.keys(currentMap).length > 0) {
    store.setItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY, JSON.stringify(currentMap));
  } else {
    store.removeItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY);
  }
}

export function deleteAllPrepNotes(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  store.removeItem(INCLUSIVE_EDU_NOTES_STORAGE_KEY);
}

/**
 * Exports device-only notes as a clean JSON string with a privacy disclaimer.
 */
export function exportPrepNotesJson(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  const entries = readPrepNotesMap(store);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Device-only preparation notes from Civic Help Setu Inclusive Education Locator. Private export stored unencrypted in your browser — check before sharing and clear shared devices.',
      entries,
    },
    null,
    2
  );
}
