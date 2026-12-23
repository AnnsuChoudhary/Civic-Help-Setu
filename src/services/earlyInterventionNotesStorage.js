/**
 * Device-local storage for private caregiver preparation notes and referral checklists (#3700).
 *
 * Privacy boundaries:
 * - Stored strictly in browser `localStorage` under `EARLY_INTERVENTION_NOTES_STORAGE_KEY`.
 * - Never included in shareable URLs, analytics, or public maps.
 * - Rejects child PII, UDID/Aadhaar numbers, phone/email, and diagnostic/medical report text.
 * - Provides explicit per-entry delete, delete-all, and redacted JSON export controls.
 */

import {
  checkPrivacyAndDiagnosticBoundary,
  MAX_NOTE_LENGTH,
} from './earlyInterventionDirectoryService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export const EARLY_INTERVENTION_NOTES_STORAGE_KEY = 'civic_early_intervention_notes_v1';

export const CAREGIVER_CHECKLIST_ITEMS = Object.freeze([
  { id: 'confirm_status_and_hours', label: 'Confirm current centre timings or scheme window with official authority' },
  { id: 'check_referral_slip', label: 'Check whether an ASHA / Anganwadi / hospital referral slip is needed' },
  { id: 'verify_appointment_rule', label: 'Verify whether walk-in or advance appointment token is required' },
  { id: 'prepare_age_address_docs', label: 'Keep basic age/residence documents ready for official counter only' },
]);

const ENTRY_ID_RE = /^[a-z0-9-]{1,100}$/;

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function emptyEntryNote() {
  return {
    checklist: {},
    note: '',
    updatedAt: null,
  };
}

export function readAllCaregiverNotes(storage = getStorage()) {
  if (!storage) return {};
  const raw = storage.getItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY);
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved preparation notes are corrupted or invalid.');
  }

  const sanitized = {};
  for (const [id, entry] of Object.entries(parsed)) {
    if (!ENTRY_ID_RE.test(id) || !entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const checklist =
      entry.checklist && typeof entry.checklist === 'object' && !Array.isArray(entry.checklist)
        ? Object.fromEntries(
            Object.entries(entry.checklist).filter(
              ([itemId, checked]) =>
                CAREGIVER_CHECKLIST_ITEMS.some((item) => item.id === itemId) && typeof checked === 'boolean'
            )
          )
        : {};
    const note = typeof entry.note === 'string' ? sanitizePlainText(entry.note, { max: MAX_NOTE_LENGTH }) : '';
    if (checkPrivacyAndDiagnosticBoundary(note).blocked) continue;
    sanitized[id] = {
      checklist,
      note,
      updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : null,
    };
  }
  return sanitized;
}

export function readCaregiverNote(entryId, storage = getStorage()) {
  if (!ENTRY_ID_RE.test(String(entryId || ''))) return emptyEntryNote();
  return readAllCaregiverNotes(storage)[entryId] || emptyEntryNote();
}

export function saveCaregiverNote(entryId, payload = {}, storage = getStorage(), nowIso = new Date().toISOString()) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  if (!ENTRY_ID_RE.test(String(entryId || ''))) {
    throw new Error('Select a valid facility or scheme entry before saving notes.');
  }

  const rawNote = typeof payload.note === 'string' ? payload.note : '';
  const cleanedNote = sanitizePlainText(rawNote, { max: MAX_NOTE_LENGTH, multiline: true });
  if (rawNote.length > MAX_NOTE_LENGTH) {
    throw new Error(`Preparation notes must be ${MAX_NOTE_LENGTH} characters or fewer.`);
  }

  const privacy = checkPrivacyAndDiagnosticBoundary(cleanedNote);
  if (privacy.blocked) {
    throw new Error(
      `Cannot save note containing ${privacy.reasons.join(', ')}. Keep child identifiers and medical records out of browser notes.`
    );
  }

  const checklist =
    payload.checklist && typeof payload.checklist === 'object' && !Array.isArray(payload.checklist)
      ? Object.fromEntries(
          Object.entries(payload.checklist).filter(
            ([itemId, checked]) =>
              CAREGIVER_CHECKLIST_ITEMS.some((item) => item.id === itemId) && typeof checked === 'boolean'
          )
        )
      : {};

  const allNotes = readAllCaregiverNotes(storage);
  allNotes[entryId] = {
    checklist,
    note: cleanedNote,
    updatedAt: nowIso,
  };
  storage.setItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY, JSON.stringify(allNotes));
  return allNotes[entryId];
}

export function deleteCaregiverNote(entryId, storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  const allNotes = readAllCaregiverNotes(storage);
  delete allNotes[entryId];
  if (Object.keys(allNotes).length === 0) {
    storage.removeItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY);
  } else {
    storage.setItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY, JSON.stringify(allNotes));
  }
  return allNotes;
}

export function deleteAllCaregiverNotes(storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable on this browser.');
  }
  storage.removeItem(EARLY_INTERVENTION_NOTES_STORAGE_KEY);
  return {};
}

export function exportCaregiverNotesJson(storage = getStorage(), exportedAt = new Date().toISOString()) {
  if (!storage) throw new Error('Browser storage unavailable.');
  const notes = readAllCaregiverNotes(storage);
  const payload = {
    schemaVersion: 1,
    scope: 'civic-help-setu-early-intervention-caregiver-notes',
    exportedAt,
    privacyNotice:
      'Device-local preparation notes only. Private export. Check for personal information before sharing.',
    entries: notes,
  };
  return JSON.stringify(payload, null, 2);
}
