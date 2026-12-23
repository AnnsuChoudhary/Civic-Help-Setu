/**
 * Consent-gated, leak-guarded browser-local storage for DDRS Service Provider Directory (#3709).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_ddrs_directory_notes_v1`.
 * - Every write passes through `safeStorageWrite` and `checkDdrsPrivacyBoundary`.
 * - Rejects personal identifiers (Aadhaar, UDID number, PAN, phone, email, bank/IFSC,
 *   passwords, OTPs, clinical diagnosis, beneficiary names).
 * - Supports explicit storage consent toggle, per-entry delete, delete-all,
 *   JSON export, and consent-withdrawal purge.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { sanitizePlainText } from '../utils/safeContent.js';
import { MAX_NOTE_LENGTH, checkDdrsPrivacyBoundary } from './ddrsDirectoryService.js';

export const DDRS_NOTES_STORAGE_KEY = 'chs_ddrs_directory_notes_v1';

export const DDRS_ENQUIRY_STATUSES = Object.freeze([
  'not_contacted',
  'verifying_with_district_office',
  'contacted_centre_directly',
  'awaiting_intake_response',
]);

export const DDRS_PREP_CHECKLIST_ITEMS = Object.freeze([
  { id: 'udid_ready', label: 'UDID card or UDID enrolment slip checked' },
  { id: 'current_sanction_checked', label: 'Confirmed current-year DDRS status with District Welfare Office / e-Anudaan' },
  { id: 'rci_staff_and_fees_asked', label: 'Asked centre directly about RCI-registered staff, timings, fees, and vacancies' },
]);

const RECORD_ID_RE = /^[a-z0-9-]{1,100}$/;

const EMPTY_ENVELOPE = Object.freeze({
  schemaVersion: 1,
  consentGranted: false,
  consentUpdatedAt: '',
  notes: {},
});

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function readEnvelope(storage) {
  if (!storage) return { ...EMPTY_ENVELOPE, notes: {} };
  const raw = storage.getItem(DDRS_NOTES_STORAGE_KEY);
  if (!raw) return { ...EMPTY_ENVELOPE, notes: {} };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved DDRS enquiry notes are corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved DDRS enquiry notes format is invalid.');
  }

  const notes = {};
  if (parsed.notes && typeof parsed.notes === 'object' && !Array.isArray(parsed.notes)) {
    for (const [id, value] of Object.entries(parsed.notes)) {
      if (!RECORD_ID_RE.test(id) || !value || typeof value !== 'object' || Array.isArray(value)) {
        continue;
      }
      const enquiryStatus = DDRS_ENQUIRY_STATUSES.includes(value.enquiryStatus)
        ? value.enquiryStatus
        : 'not_contacted';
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
      notes[id] = {
        enquiryStatus,
        note,
        completedChecklist,
        updatedAt,
      };
    }
  }

  return {
    schemaVersion: 1,
    consentGranted: Boolean(parsed.consentGranted),
    consentUpdatedAt:
      typeof parsed.consentUpdatedAt === 'string' ? parsed.consentUpdatedAt.slice(0, 32) : '',
    notes,
  };
}

function writeEnvelope(envelope, storage) {
  if (!storage) {
    throw new Error('Local browser storage is unavailable.');
  }
  const ok = safeStorageWrite(DDRS_NOTES_STORAGE_KEY, envelope, storage);
  if (!ok) {
    throw new Error('Storage write was blocked by privacy guard. Remove any sensitive numbers or tokens.');
  }
}

export function readDdrsLocalData(storage = resolveStorage()) {
  return readEnvelope(storage);
}

export function setDdrsStorageConsent(granted, storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local browser storage is unavailable.');
  }
  if (!granted) {
    storage.removeItem(DDRS_NOTES_STORAGE_KEY);
    return { ...EMPTY_ENVELOPE, notes: {} };
  }
  const current = readEnvelope(storage);
  const next = {
    ...current,
    consentGranted: true,
    consentUpdatedAt: new Date().toISOString().slice(0, 10),
  };
  writeEnvelope(next, storage);
  return next;
}

export function saveDdrsEnquiryNote(
  recordId,
  entry,
  storage = resolveStorage(),
  { allowImplicitConsent = false } = {}
) {
  if (!storage) {
    throw new Error('Local browser storage is unavailable.');
  }
  if (typeof recordId !== 'string' || !RECORD_ID_RE.test(recordId)) {
    throw new Error('Choose a valid DDRS directory entry before saving a note.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Invalid enquiry note payload.');
  }

  const envelope = readEnvelope(storage);
  if (!envelope.consentGranted && !allowImplicitConsent) {
    throw new Error('Grant browser-local storage consent before saving private enquiry notes.');
  }

  const cleanedNote = sanitizePlainText(typeof entry.note === 'string' ? entry.note : '', {
    max: MAX_NOTE_LENGTH,
    multiline: true,
  });

  const privacyCheck = checkDdrsPrivacyBoundary(cleanedNote);
  if (privacyCheck.blocked) {
    throw new Error(
      `Cannot save note: remove ${privacyCheck.reasons.join(', ')}. Never store Aadhaar, UDID numbers, phone numbers, emails, bank details, or clinical records.`
    );
  }

  const nextEntry = {
    enquiryStatus: DDRS_ENQUIRY_STATUSES.includes(entry.enquiryStatus)
      ? entry.enquiryStatus
      : 'not_contacted',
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

  const nextEnvelope = {
    schemaVersion: 1,
    consentGranted: true,
    consentUpdatedAt: envelope.consentUpdatedAt || new Date().toISOString().slice(0, 10),
    notes: {
      ...envelope.notes,
      [recordId]: nextEntry,
    },
  };

  writeEnvelope(nextEnvelope, storage);
  return nextEnvelope;
}

export function deleteDdrsEnquiryNote(recordId, storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local browser storage is unavailable.');
  }
  const envelope = readEnvelope(storage);
  const nextNotes = { ...envelope.notes };
  delete nextNotes[recordId];
  const nextEnvelope = {
    ...envelope,
    notes: nextNotes,
  };
  writeEnvelope(nextEnvelope, storage);
  return nextEnvelope;
}

export function deleteAllDdrsLocalData(storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local browser storage is unavailable.');
  }
  storage.removeItem(DDRS_NOTES_STORAGE_KEY);
  return { ...EMPTY_ENVELOPE, notes: {} };
}

export function exportDdrsNotesPayload(storage = resolveStorage()) {
  const envelope = readEnvelope(storage);
  return {
    exportedAt: new Date().toISOString(),
    scope: 'browser-local-only',
    privacyNotice:
      'Contains only browser-local DDRS enquiry checklists and non-PII notes. Never uploaded, mapped, or embedded in shareable URLs.',
    consentGranted: envelope.consentGranted,
    notes: envelope.notes,
  };
}
