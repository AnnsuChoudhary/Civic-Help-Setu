/**
 * Consent-gated, device-only storage for School Transfer & Equivalence
 * private progress tracking and preparation notes (#3831).
 *
 * Privacy boundaries:
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_school_transfer_guide_v1`
 *   with `consentRequired: true`.
 * - Persisted via `safeStorageWrite` (blocks JWTs, Aadhaar, passwords, raw base64).
 * - Rejects notes containing OTPs, passwords, student names, roll/PEN numbers,
 *   Aadhaar, PAN, phone numbers, or emails.
 * - Never transmitted to servers, analytics, or shareable URLs.
 */

import {
  cleanSafeText,
  findSensitiveInputReasons,
  MAX_NOTE_LENGTH,
} from './schoolTransferEquivalenceService.js';
import {
  purgeCitizenStorageOnConsentWithdrawal,
  safeStorageWrite,
} from './sensitiveStorageGuardService.js';

export const SCHOOL_TRANSFER_STORAGE_KEY = 'chs_school_transfer_guide_v1';

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function createEmptyState() {
  return {
    consentGranted: false,
    completedChecklist: {},
    notes: '',
    journeySnapshot: null,
    updatedAt: '',
  };
}

export function readTransferProgress(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) return createEmptyState();
  const raw = store.getItem(SCHOOL_TRANSFER_STORAGE_KEY);
  if (!raw) return createEmptyState();
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createEmptyState();
    }
    const completedChecklist =
      parsed.completedChecklist &&
      typeof parsed.completedChecklist === 'object' &&
      !Array.isArray(parsed.completedChecklist)
        ? Object.fromEntries(
            Object.entries(parsed.completedChecklist).map(([k, v]) => [cleanSafeText(k, 80), v === true])
          )
        : {};
    return {
      consentGranted: parsed.consentGranted === true,
      completedChecklist,
      notes: cleanSafeText(typeof parsed.notes === 'string' ? parsed.notes : '', MAX_NOTE_LENGTH),
      journeySnapshot:
        parsed.journeySnapshot && typeof parsed.journeySnapshot === 'object'
          ? parsed.journeySnapshot
          : null,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
    };
  } catch {
    return createEmptyState();
  }
}

export function saveTransferProgress(payload = {}, storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Invalid progress payload.');
  }
  if (payload.consentGranted !== true) {
    throw new Error('Explicit local storage consent is required before saving progress on this device.');
  }

  const noteText = cleanSafeText(payload.notes || '', MAX_NOTE_LENGTH);
  const sensitiveReasons = findSensitiveInputReasons(noteText);
  if (sensitiveReasons.length > 0) {
    throw new Error(
      `Private notes cannot include sensitive or personal data (${sensitiveReasons.join(', ')}). Never enter OTPs, passwords, Aadhaar, phone numbers, emails, or student names.`
    );
  }

  const completedChecklist =
    payload.completedChecklist &&
    typeof payload.completedChecklist === 'object' &&
    !Array.isArray(payload.completedChecklist)
      ? Object.fromEntries(
          Object.entries(payload.completedChecklist).map(([k, v]) => [cleanSafeText(k, 80), v === true])
        )
      : {};

  const nextState = {
    consentGranted: true,
    completedChecklist,
    notes: noteText,
    journeySnapshot:
      payload.journeySnapshot && typeof payload.journeySnapshot === 'object'
        ? {
            originState: cleanSafeText(payload.journeySnapshot.originState || 'all', 80),
            destState: cleanSafeText(payload.journeySnapshot.destState || 'all', 80),
            originBoard: cleanSafeText(payload.journeySnapshot.originBoard || 'state_board', 40),
            destBoard: cleanSafeText(payload.journeySnapshot.destBoard || 'state_board', 40),
            gradeBand: cleanSafeText(payload.journeySnapshot.gradeBand || 'elementary_1_8', 40),
          }
        : null,
    updatedAt: new Date().toISOString(),
  };

  const ok = safeStorageWrite(SCHOOL_TRANSFER_STORAGE_KEY, nextState, store);
  if (!ok) {
    throw new Error('Storage write blocked by security leak guard.');
  }
  return nextState;
}

export function clearTransferProgress(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) throw new Error('Browser storage is unavailable on this device.');
  store.removeItem(SCHOOL_TRANSFER_STORAGE_KEY);
}

export function revokeConsentAndPurgeTransferProgress(storage = getStorage()) {
  const store = getStorage(storage);
  if (!store) return [];
  return purgeCitizenStorageOnConsentWithdrawal(store);
}

export function exportTransferProgressJson(storage = getStorage()) {
  const data = readTransferProgress(storage);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      privacyNotice: 'Device-only school transfer checklist progress. Contains no server records or sensitive PII.',
      progress: data,
    },
    null,
    2
  );
}
