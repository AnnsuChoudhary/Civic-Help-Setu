/**
 * @file legalGuardianshipStorage.js
 * @description Consent-gated, PII-screened browser-local storage for National Trust
 * Legal Guardianship LLC Application Planner checklists and private preparation notes (#3708).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` as `chs_legal_guardianship_prep_v1` (`consentRequired: true`).
 * - Writes go through `safeStorageWrite` and never sync to shareable URLs, public maps, or analytics.
 * - Supports JSON export, clearing notes, and full removal on consent withdrawal.
 */

import { sanitizePlainText } from '../utils/safeContent.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { hasSensitivePersonalData } from './legalGuardianshipService.js';

export const GUARDIANSHIP_PREP_STORAGE_KEY = 'chs_legal_guardianship_prep_v1';

export const GUARDIANSHIP_PREP_STAGES = Object.freeze([
  'not_started',
  'verifying_llc_jurisdiction',
  'gathering_documents',
  'form_a_prepared',
  'submitted_to_llc',
  'form_b_issued_tracking_returns',
]);

const MAX_NOTE_LENGTH = 1000;

export const EMPTY_GUARDIANSHIP_PREP_STATE = Object.freeze({
  consentGranted: false,
  preparationStage: 'not_started',
  selectedState: 'all',
  note: '',
  completedChecklist: {},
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

function sanitizeChecklist(rawChecklist) {
  if (!rawChecklist || typeof rawChecklist !== 'object' || Array.isArray(rawChecklist)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(rawChecklist).filter(
      ([key, done]) => typeof key === 'string' && key.length <= 64 && typeof done === 'boolean'
    )
  );
}

export function readGuardianshipPrep(storage = resolveStorage()) {
  if (!storage) return { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };
  const raw = storage.getItem(GUARDIANSHIP_PREP_STORAGE_KEY);
  if (!raw) return { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved legal guardianship preparation notes are corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved legal guardianship preparation format is invalid.');
  }

  if (!parsed.consentGranted) {
    return { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };
  }

  const preparationStage = GUARDIANSHIP_PREP_STAGES.includes(parsed.preparationStage)
    ? parsed.preparationStage
    : 'not_started';
  const selectedState =
    typeof parsed.selectedState === 'string' && parsed.selectedState.length <= 64
      ? parsed.selectedState
      : 'all';
  const note = sanitizePlainText(typeof parsed.note === 'string' ? parsed.note : '', {
    max: MAX_NOTE_LENGTH,
    multiline: true,
  });

  return {
    consentGranted: true,
    preparationStage,
    selectedState,
    note,
    completedChecklist: sanitizeChecklist(parsed.completedChecklist),
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt.slice(0, 32) : '',
  };
}

export function setGuardianshipStorageConsent(granted, storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }

  if (!granted) {
    storage.removeItem(GUARDIANSHIP_PREP_STORAGE_KEY);
    return { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };
  }

  let existing;
  try {
    existing = readGuardianshipPrep(storage);
  } catch {
    existing = { ...EMPTY_GUARDIANSHIP_PREP_STATE, completedChecklist: {} };
  }

  const payload = {
    ...existing,
    consentGranted: true,
    updatedAt: new Date().toISOString(),
  };

  const ok = safeStorageWrite(GUARDIANSHIP_PREP_STORAGE_KEY, payload, storage);
  if (!ok) {
    throw new Error('Unable to save browser-local storage preference safely.');
  }
  return payload;
}

export function saveGuardianshipPrep(entry, storage = resolveStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Invalid preparation note entry.');
  }
  if (!entry.consentGranted) {
    throw new Error(
      'Enable browser-local storage consent before saving preparation notes on this device.'
    );
  }

  const rawNote = typeof entry.note === 'string' ? entry.note : '';
  if (hasSensitivePersonalData(rawNote)) {
    throw new Error(
      'Blocked for privacy: Do not store Aadhaar, UDID numbers, PAN, phone numbers, emails, bank/IFSC details, or application IDs in local notes.'
    );
  }

  const payload = {
    consentGranted: true,
    preparationStage: GUARDIANSHIP_PREP_STAGES.includes(entry.preparationStage)
      ? entry.preparationStage
      : 'not_started',
    selectedState:
      typeof entry.selectedState === 'string' && entry.selectedState.length <= 64
        ? entry.selectedState
        : 'all',
    note: sanitizePlainText(rawNote, { max: MAX_NOTE_LENGTH, multiline: true }),
    completedChecklist: sanitizeChecklist(entry.completedChecklist),
    updatedAt: new Date().toISOString(),
  };

  const ok = safeStorageWrite(GUARDIANSHIP_PREP_STORAGE_KEY, payload, storage);
  if (!ok) {
    throw new Error('Storage write blocked by privacy leak guard.');
  }
  return payload;
}

export function deleteGuardianshipPrep(storage = resolveStorage()) {
  if (!storage) return;
  storage.removeItem(GUARDIANSHIP_PREP_STORAGE_KEY);
}

export function exportGuardianshipPrep(storage = resolveStorage()) {
  const data = readGuardianshipPrep(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Local-only National Trust Legal Guardianship preparation export. Keep private and never publish online.',
      preparation: data,
    },
    null,
    2
  );
}
