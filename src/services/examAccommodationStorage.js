/**
 * Consent-gated, device-only private progress tracker for Public Examination
 * Accommodation Requests & Appeals (#3833).
 *
 * Privacy-by-default:
 * - Stored under allowlisted key `chs_exam_accommodation_tracker_v1` in browser localStorage.
 * - Never transmitted to servers, analytics, or shareable URLs.
 * - Rejects OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll numbers,
 *   admit card IDs, and clinical diagnoses.
 * - Supports explicit consent grant/revoke, per-case delete, full purge, and JSON export.
 */

import {
  cleanSafeText,
  hasForbiddenSensitiveData,
  isValidIsoDate,
  MAX_NOTE_LENGTH,
  TRACKER_REQUEST_STAGES,
} from './examAccommodationService.js';

export const EXAM_ACCOMMODATION_STORAGE_KEY = 'chs_exam_accommodation_tracker_v1';

const VALID_STAGES = new Set(TRACKER_REQUEST_STAGES.map((s) => s.id));

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizeCase(raw) {
  const checklistCompleted =
    raw?.checklistCompleted && typeof raw.checklistCompleted === 'object' && !Array.isArray(raw.checklistCompleted)
      ? Object.fromEntries(
          Object.entries(raw.checklistCompleted)
            .slice(0, 25)
            .map(([k, v]) => [cleanSafeText(k, 40), v === true])
        )
      : {};

  return {
    caseId: cleanSafeText(String(raw?.caseId || ''), 80),
    ruleId: cleanSafeText(String(raw?.ruleId || ''), 100),
    examBoardLabel: cleanSafeText(String(raw?.examBoardLabel || ''), 120),
    jurisdictionState: cleanSafeText(String(raw?.jurisdictionState || ''), 80),
    examYear: cleanSafeText(String(raw?.examYear || ''), 20),
    serviceType: cleanSafeText(String(raw?.serviceType || 'scribe'), 40) || 'scribe',
    requestStage: VALID_STAGES.has(raw?.requestStage) ? raw.requestStage : 'drafting',
    requestDate: isValidIsoDate(raw?.requestDate) ? raw.requestDate : '',
    decisionDate: isValidIsoDate(raw?.decisionDate) ? raw.decisionDate : '',
    appealDeadlineDate: isValidIsoDate(raw?.appealDeadlineDate) ? raw.appealDeadlineDate : '',
    evidenceRefLabels: cleanSafeText(String(raw?.evidenceRefLabels || ''), 240),
    notes: cleanSafeText(String(raw?.notes || ''), MAX_NOTE_LENGTH),
    checklistCompleted,
    updatedAt: typeof raw?.updatedAt === 'string' ? raw.updatedAt : '',
  };
}

export function readTrackerState(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) return { consentGranted: false, cases: {} };
  const raw = store.getItem(EXAM_ACCOMMODATION_STORAGE_KEY);
  if (!raw) return { consentGranted: false, cases: {} };
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved tracker data is invalid.');
  }
  const cases =
    parsed.cases && typeof parsed.cases === 'object' && !Array.isArray(parsed.cases)
      ? Object.fromEntries(
          Object.entries(parsed.cases).map(([id, entry]) => [id, normalizeCase({ ...entry, caseId: id })])
        )
      : {};
  return {
    consentGranted: parsed.consentGranted === true,
    cases,
  };
}

export function setTrackerConsent(consentGranted, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');

  if (!consentGranted) {
    store.removeItem(EXAM_ACCOMMODATION_STORAGE_KEY);
    return { consentGranted: false, cases: {} };
  }

  const current = readTrackerState(store);
  const next = { consentGranted: true, cases: current.cases };
  store.setItem(EXAM_ACCOMMODATION_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function saveTrackerCase(caseId, payload, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');

  if (typeof caseId !== 'string' || !/^[a-z0-9_-]{1,80}$/i.test(caseId)) {
    throw new Error('Provide a valid tracker case identifier.');
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Tracker payload is invalid.');
  }

  const current = readTrackerState(store);
  if (!current.consentGranted) {
    throw new Error('Enable device-only storage consent before saving private progress.');
  }

  if (
    hasForbiddenSensitiveData(payload.notes || '') ||
    hasForbiddenSensitiveData(payload.evidenceRefLabels || '')
  ) {
    throw new Error(
      'Private tracker cannot store OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll numbers, or clinical diagnoses.'
    );
  }

  const normalized = normalizeCase({
    ...payload,
    caseId,
    updatedAt: new Date().toISOString(),
  });

  const next = {
    consentGranted: true,
    cases: {
      ...current.cases,
      [caseId]: normalized,
    },
  };
  store.setItem(EXAM_ACCOMMODATION_STORAGE_KEY, JSON.stringify(next));
  return normalized;
}

export function deleteTrackerCase(caseId, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  const current = readTrackerState(store);
  const remaining = { ...current.cases };
  delete remaining[caseId];
  const next = { consentGranted: current.consentGranted, cases: remaining };
  store.setItem(EXAM_ACCOMMODATION_STORAGE_KEY, JSON.stringify(next));
  return next;
}

export function clearAllTrackerData(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  store.removeItem(EXAM_ACCOMMODATION_STORAGE_KEY);
}

export function exportTrackerJson(storage = getStorage()) {
  const state = readTrackerState(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNotice:
        'Device-only private exam accommodation tracker from Civic Help Setu. Contains no OTPs, passwords, Aadhaar, roll numbers, or clinical diagnoses.',
      ...state,
    },
    null,
    2
  );
}
