/**
 * @file niramayaGuideStorage.js
 * @description Privacy-safe browser-local storage for Niramaya enrolment/claim checklist
 * progress and personal notes (#3702). Never syncs to analytics, public maps, or share URLs.
 */

import { NIRAMAYA_CLAIM_CHECKLIST_ITEMS } from '../data/niramayaGuideData.js';
import { sanitizePlainText } from '../utils/safeContent.js';
import { hasSensitivePersonalData } from './niramayaGuideService.js';

export const NIRAMAYA_NOTES_STORAGE_KEY = 'civic_niramaya_guide_notes_v1';

export const NIRAMAYA_PROGRESS_STATUSES = Object.freeze([
  'not_started',
  'udid_consent_ready',
  'enrolled_active',
  'claim_preparing',
  'claim_submitted',
]);

const MAX_NOTE_LENGTH = 1000;

const EMPTY_PROGRESS = Object.freeze({
  progressStatus: 'not_started',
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

export function readNiramayaProgress(storage = getStorage()) {
  if (!storage) return { ...EMPTY_PROGRESS };
  const raw = storage.getItem(NIRAMAYA_NOTES_STORAGE_KEY);
  if (!raw) return { ...EMPTY_PROGRESS };

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved Niramaya progress notes are corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved Niramaya progress format is invalid.');
  }

  const progressStatus = NIRAMAYA_PROGRESS_STATUSES.includes(parsed.progressStatus)
    ? parsed.progressStatus
    : 'not_started';
  const note = sanitizePlainText(typeof parsed.note === 'string' ? parsed.note : '', {
    max: MAX_NOTE_LENGTH,
    multiline: true,
  });
  const completedChecklist =
    parsed.completedChecklist &&
    typeof parsed.completedChecklist === 'object' &&
    !Array.isArray(parsed.completedChecklist)
      ? Object.fromEntries(
          Object.entries(parsed.completedChecklist).filter(
            ([k, done]) => NIRAMAYA_CLAIM_CHECKLIST_ITEMS.some(item => item.id === k) && typeof done === 'boolean'
          )
        )
      : {};
  const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt.slice(0, 32) : '';

  return {
    progressStatus,
    note,
    completedChecklist,
    updatedAt,
  };
}

export function saveNiramayaProgress(entry, storage = getStorage()) {
  if (!storage) {
    throw new Error('Local storage is unavailable in this browser.');
  }
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    throw new Error('Invalid progress entry.');
  }

  const rawNote = typeof entry.note === 'string' ? entry.note : '';
  if (hasSensitivePersonalData(rawNote)) {
    throw new Error(
      'Do not store Aadhaar, UDID numbers, phone numbers, email addresses, or bank/IFSC details in local notes.'
    );
  }

  const sanitized = {
    progressStatus: NIRAMAYA_PROGRESS_STATUSES.includes(entry.progressStatus)
      ? entry.progressStatus
      : 'not_started',
    note: sanitizePlainText(rawNote, { max: MAX_NOTE_LENGTH, multiline: true }),
    completedChecklist:
      entry.completedChecklist &&
      typeof entry.completedChecklist === 'object' &&
      !Array.isArray(entry.completedChecklist)
        ? Object.fromEntries(
            Object.entries(entry.completedChecklist).filter(
              ([k, done]) => NIRAMAYA_CLAIM_CHECKLIST_ITEMS.some(item => item.id === k) && typeof done === 'boolean'
            )
          )
        : {},
    updatedAt: new Date().toISOString(),
  };

  storage.setItem(NIRAMAYA_NOTES_STORAGE_KEY, JSON.stringify(sanitized));
  return sanitized;
}

export function deleteNiramayaProgress(storage = getStorage()) {
  if (!storage) throw new Error('Storage unavailable');
  storage.removeItem(NIRAMAYA_NOTES_STORAGE_KEY);
}

export function exportNiramayaProgress(storage = getStorage()) {
  if (!storage) throw new Error('Storage unavailable');
  const data = readNiramayaProgress(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Local-only Niramaya progress export. Do not share publicly.',
      progress: data,
    },
    null,
    2
  );
}
