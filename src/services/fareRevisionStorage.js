/**
 * Consent-gated, leak-guarded browser storage for Passenger Checklists and
 * Private Evidence Notes (#3824).
 *
 * Privacy boundaries:
 * - Zero writes until explicit user consent is granted.
 * - Rejects personal identifiers, credentials, pass/smartcard serials, phone, email, Aadhaar, PAN, UPI.
 * - Supports per-record deletion, full wipe on consent withdrawal, and sanitized JSON export.
 */

import { MAX_NOTE_LENGTH } from '../data/fareRevisionContract.js';
import { PASSENGER_CHECKLIST_ITEMS } from '../data/fareRevisionRecords.js';
import { isValidIsoDate } from '../data/fareRevisionContract.js';
import { cleanSafeText, detectSensitiveOrCredentialInput } from './fareRevisionExplainerService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const FARE_REVISION_STORAGE_KEY = 'civic_fare_revision_notes_v1';
export const FARE_STORAGE_SCHEMA_VERSION = '1.0.0';

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function emptyEnvelope() {
  return {
    schemaVersion: FARE_STORAGE_SCHEMA_VERSION,
    consentGranted: false,
    updatedAt: null,
    cases: {},
  };
}

function normalizeCaseEntry(raw) {
  const completed =
    raw?.completed && typeof raw.completed === 'object' && !Array.isArray(raw.completed)
      ? Object.fromEntries(PASSENGER_CHECKLIST_ITEMS.map(([key]) => [key, raw.completed[key] === true]))
      : {};
  const notes = cleanSafeText(typeof raw?.notes === 'string' ? raw.notes : '', MAX_NOTE_LENGTH);
  return {
    travelDate: isValidIsoDate(raw?.travelDate) ? raw.travelDate : '',
    completed,
    notes: detectSensitiveOrCredentialInput(notes).detected ? '' : notes,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export function readFareStorageEnvelope(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) return emptyEnvelope();
  try {
    const raw = store.getItem(FARE_REVISION_STORAGE_KEY);
    if (!raw) return emptyEnvelope();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return emptyEnvelope();
    }
    const cases =
      parsed.cases && typeof parsed.cases === 'object' && !Array.isArray(parsed.cases)
        ? Object.fromEntries(Object.entries(parsed.cases).map(([id, entry]) => [id, normalizeCaseEntry(entry)]))
        : {};
    return {
      schemaVersion: FARE_STORAGE_SCHEMA_VERSION,
      consentGranted: parsed.consentGranted === true,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      cases,
    };
  } catch {
    return emptyEnvelope();
  }
}

export function setFareStorageConsent(granted, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  if (!granted) {
    store.removeItem(FARE_REVISION_STORAGE_KEY);
    return emptyEnvelope();
  }
  const current = readFareStorageEnvelope(store);
  const next = {
    ...current,
    consentGranted: true,
    updatedAt: new Date().toISOString(),
  };
  const ok = safeStorageWrite(FARE_REVISION_STORAGE_KEY, next, store);
  if (!ok) {
    throw new Error('Unable to save local storage preference safely.');
  }
  return next;
}

export function saveFareCaseNotes(recordId, entry, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  if (typeof recordId !== 'string' || !/^[a-z0-9-]{2,100}$/.test(recordId)) {
    throw new Error('Select a valid transit notice before saving checklist notes.');
  }
  const current = readFareStorageEnvelope(store);
  if (!current.consentGranted) {
    throw new Error('Enable local device saving consent before saving checklist notes.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Checklist payload is invalid.');
  }

  const cleanNotes = cleanSafeText(entry.notes || '', MAX_NOTE_LENGTH);
  const sensitiveCheck = detectSensitiveOrCredentialInput(cleanNotes);
  if (sensitiveCheck.detected) {
    throw new Error(
      `Private notes cannot contain sensitive identifiers or credentials (${sensitiveCheck.matchedRules.map((r) => r.label).join(', ')}).`
    );
  }

  const nextEntry = {
    travelDate: isValidIsoDate(entry.travelDate) ? entry.travelDate : '',
    completed: Object.fromEntries(
      PASSENGER_CHECKLIST_ITEMS.map(([key]) => [key, Boolean(entry.completed?.[key])])
    ),
    notes: cleanNotes,
    updatedAt: new Date().toISOString(),
  };

  const nextEnvelope = {
    ...current,
    updatedAt: nextEntry.updatedAt,
    cases: {
      ...current.cases,
      [recordId]: nextEntry,
    },
  };

  const ok = safeStorageWrite(FARE_REVISION_STORAGE_KEY, nextEnvelope, store);
  if (!ok) {
    throw new Error('Blocked unsafe write to browser storage.');
  }
  return nextEntry;
}

export function deleteFareCaseNotes(recordId, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  const current = readFareStorageEnvelope(store);
  if (!current.consentGranted) return emptyEnvelope();
  const nextCases = { ...current.cases };
  delete nextCases[recordId];
  const nextEnvelope = {
    ...current,
    updatedAt: new Date().toISOString(),
    cases: nextCases,
  };
  safeStorageWrite(FARE_REVISION_STORAGE_KEY, nextEnvelope, store);
  return nextEnvelope;
}

export function clearAllFareCaseNotes(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  store.removeItem(FARE_REVISION_STORAGE_KEY);
  return emptyEnvelope();
}

export function exportFareCaseNotesJson(storage = getStorage()) {
  const envelope = readFareStorageEnvelope(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNote: 'Device-local passenger verification notes. Do not attach credentials or personal identifiers.',
      consentGranted: envelope.consentGranted,
      cases: envelope.cases,
    },
    null,
    2
  );
}
