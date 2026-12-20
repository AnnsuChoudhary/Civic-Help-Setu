/**
 * Device-local storage for Abandoned & Unclaimed Property Private Evidence Notes & Checklists (#3822).
 *
 * Privacy & Security Guarantees:
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_unclaimed_property_notes_v1` (`consentRequired: true`).
 * - Stored strictly on-device in localStorage (never sent to servers, analytics, or shareable URLs).
 * - Blocks passwords, OTPs, PINs, Aadhaar, PAN, bank account numbers, IFSCs, phone numbers, and emails.
 * - Supports JSON export, per-case deletion, and full purge.
 */

import {
  MAX_NOTE_LENGTH,
  cleanSafeText,
  containsProhibitedCredentialOrPii,
} from './unclaimedPropertyGuideService.js';
import { PROPERTY_CATEGORIES } from './unclaimedPropertyModels.js';

export const UNCLAIMED_PROPERTY_STORAGE_KEY = 'chs_unclaimed_property_notes_v1';

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeCaseNote(raw = {}) {
  const categoryId = Object.values(PROPERTY_CATEGORIES).includes(raw.categoryId)
    ? raw.categoryId
    : PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS;

  const checkedIds = Array.isArray(raw.checkedIds)
    ? raw.checkedIds.map((id) => cleanSafeText(id, 60)).filter(Boolean)
    : [];

  return {
    caseId: cleanSafeText(raw.caseId || 'general', 80),
    categoryId,
    state: cleanSafeText(raw.state || 'all', 80),
    noticeRef: cleanSafeText(raw.noticeRef || '', 80),
    notes: cleanSafeText(raw.notes || '', MAX_NOTE_LENGTH),
    checkedIds,
    origin: 'user_observation',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export function readCaseNotesMap(storage = resolveStorage()) {
  const store = resolveStorage(storage);
  if (!store) return {};
  const raw = store.getItem(UNCLAIMED_PROPERTY_STORAGE_KEY);
  if (!raw) return {};
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved private evidence notes data is malformed.');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([key, val]) => [key, normalizeCaseNote({ ...val, caseId: key })])
  );
}

export function saveCaseNote(caseId, payload = {}, storage = resolveStorage()) {
  const store = resolveStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  if (typeof caseId !== 'string' || !/^[a-z0-9_-]{1,80}$/i.test(caseId)) {
    throw new Error('Select a valid category or notice scope before saving private notes.');
  }

  const safeNotes = cleanSafeText(payload.notes || '', MAX_NOTE_LENGTH);
  const safeNoticeRef = cleanSafeText(payload.noticeRef || '', 80);

  const noteCheck = containsProhibitedCredentialOrPii(safeNotes);
  if (noteCheck.blocked) {
    throw new Error(noteCheck.reason);
  }
  const refCheck = containsProhibitedCredentialOrPii(safeNoticeRef);
  if (refCheck.blocked) {
    throw new Error(refCheck.reason);
  }

  const current = readCaseNotesMap(store);
  const nextEntry = normalizeCaseNote({
    ...payload,
    caseId,
    noticeRef: safeNoticeRef,
    notes: safeNotes,
    updatedAt: new Date().toISOString(),
  });

  current[caseId] = nextEntry;
  store.setItem(UNCLAIMED_PROPERTY_STORAGE_KEY, JSON.stringify(current));
  return nextEntry;
}

export function deleteCaseNote(caseId, storage = resolveStorage()) {
  const store = resolveStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  const current = readCaseNotesMap(store);
  delete current[caseId];
  if (Object.keys(current).length > 0) {
    store.setItem(UNCLAIMED_PROPERTY_STORAGE_KEY, JSON.stringify(current));
  } else {
    store.removeItem(UNCLAIMED_PROPERTY_STORAGE_KEY);
  }
}

export function clearAllCaseNotes(storage = resolveStorage()) {
  const store = resolveStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  store.removeItem(UNCLAIMED_PROPERTY_STORAGE_KEY);
}

export function exportCaseNotesJson(storage = resolveStorage()) {
  const entries = readCaseNotesMap(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      origin: 'user_observation',
      privacyNotice:
        'Device-only private evidence notes from Civic Help Setu Unclaimed Property Guide. Unverified user notes; contains no server credentials or personal identity numbers.',
      entries,
    },
    null,
    2
  );
}
