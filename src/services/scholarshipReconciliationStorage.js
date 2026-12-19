/**
 * @file scholarshipReconciliationStorage.js
 * @description Consent-gated, PII-safe local persistence for Scholarship Disbursement
 * Reconciliation and Institution Verification Workflow (#3832).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_scholarship_reconciliation_v1`.
 * - Persists only when explicit storage consent is granted.
 * - Rejects Aadhaar, PAN, IFSC, bank account numbers, phone, email, OTP, password, or biometrics.
 * - Validates and bounds loaded JSON safely; corrupted JSON throws a clear error or recovers safely.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  INITIAL_CORRECTION_HISTORY,
  INITIAL_USER_REPORTS,
  hasForbiddenScholarshipPII,
} from './scholarshipReconciliationService.js';

export const SCHOLARSHIP_RECONCILIATION_STORAGE_KEY = 'chs_scholarship_reconciliation_v1';

const MAX_CHRONOLOGY_ITEMS = 60;
const MAX_REPORT_ITEMS = 40;
const MAX_HISTORY_ITEMS = 60;

export function createDefaultReconciliationState() {
  return {
    schemaVersion: 1,
    consentGranted: false,
    jurisdictionCode: 'ALL_INDIA',
    schemeYear: '2026-27',
    selectedRecordId: 'nsp-post-matric-sc-2026-27',
    applicationMode: 'fresh',
    completedChecklistIds: [],
    institutionCheck: {
      instituteListed: 'yes',
      inoActive: 'yes',
      feeMasterLocked: 'yes',
      affiliationValid: 'yes',
      defectReturned: 'no',
    },
    paymentCheck: {
      portalStatus: 'sanctioned',
      pfmsStatus: 'not_found',
      bankCreditStatus: 'not_credited',
    },
    chronology: [],
    userReports: [...INITIAL_USER_REPORTS],
    correctionHistory: [...INITIAL_CORRECTION_HISTORY],
    updatedAt: '',
  };
}

const getStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

export function readScholarshipReconciliationState(storage = getStorage()) {
  const defaults = createDefaultReconciliationState();
  if (!storage) return defaults;

  const raw = storage.getItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY);
  if (!raw) return defaults;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Saved scholarship reconciliation progress is corrupted and could not be read.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Saved scholarship reconciliation progress has an invalid structure.');
  }

  if (hasForbiddenScholarshipPII(parsed)) {
    throw new Error('Blocked loading local state because forbidden personal identifiers were detected.');
  }

  return {
    ...defaults,
    consentGranted: Boolean(parsed.consentGranted),
    jurisdictionCode:
      typeof parsed.jurisdictionCode === 'string' && parsed.jurisdictionCode.trim()
        ? parsed.jurisdictionCode.slice(0, 24)
        : defaults.jurisdictionCode,
    schemeYear:
      typeof parsed.schemeYear === 'string' && parsed.schemeYear.trim()
        ? parsed.schemeYear.slice(0, 16)
        : defaults.schemeYear,
    selectedRecordId:
      typeof parsed.selectedRecordId === 'string' && parsed.selectedRecordId.trim()
        ? parsed.selectedRecordId.slice(0, 80)
        : defaults.selectedRecordId,
    applicationMode: parsed.applicationMode === 'renewal' ? 'renewal' : 'fresh',
    completedChecklistIds: Array.isArray(parsed.completedChecklistIds)
      ? parsed.completedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [],
    institutionCheck:
      parsed.institutionCheck && typeof parsed.institutionCheck === 'object'
        ? { ...defaults.institutionCheck, ...parsed.institutionCheck }
        : defaults.institutionCheck,
    paymentCheck:
      parsed.paymentCheck && typeof parsed.paymentCheck === 'object'
        ? { ...defaults.paymentCheck, ...parsed.paymentCheck }
        : defaults.paymentCheck,
    chronology: Array.isArray(parsed.chronology) ? parsed.chronology.slice(0, MAX_CHRONOLOGY_ITEMS) : [],
    userReports: Array.isArray(parsed.userReports)
      ? parsed.userReports.slice(0, MAX_REPORT_ITEMS)
      : defaults.userReports,
    correctionHistory: Array.isArray(parsed.correctionHistory)
      ? parsed.correctionHistory.slice(0, MAX_HISTORY_ITEMS)
      : defaults.correctionHistory,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt.slice(0, 32) : '',
  };
}

export function saveScholarshipReconciliationState(state, storage = getStorage()) {
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    throw new Error('Invalid scholarship reconciliation state.');
  }
  if (!state.consentGranted) {
    return { saved: false, reason: 'consent_not_granted' };
  }
  if (hasForbiddenScholarshipPII(state)) {
    throw new Error(
      'Rejected: Do not store Aadhaar, PAN, IFSC, bank account numbers, phone numbers, emails, OTPs, or passwords.'
    );
  }
  if (!storage) {
    return { saved: false, reason: 'storage_unavailable' };
  }

  const sanitizedPayload = {
    schemaVersion: 1,
    consentGranted: true,
    jurisdictionCode: String(state.jurisdictionCode || 'ALL_INDIA').slice(0, 24),
    schemeYear: String(state.schemeYear || '2026-27').slice(0, 16),
    selectedRecordId: String(state.selectedRecordId || 'nsp-post-matric-sc-2026-27').slice(0, 80),
    applicationMode: state.applicationMode === 'renewal' ? 'renewal' : 'fresh',
    completedChecklistIds: Array.isArray(state.completedChecklistIds)
      ? state.completedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
      : [],
    institutionCheck: state.institutionCheck || createDefaultReconciliationState().institutionCheck,
    paymentCheck: state.paymentCheck || createDefaultReconciliationState().paymentCheck,
    chronology: Array.isArray(state.chronology) ? state.chronology.slice(0, MAX_CHRONOLOGY_ITEMS) : [],
    userReports: Array.isArray(state.userReports) ? state.userReports.slice(0, MAX_REPORT_ITEMS) : [],
    correctionHistory: Array.isArray(state.correctionHistory)
      ? state.correctionHistory.slice(0, MAX_HISTORY_ITEMS)
      : [],
    updatedAt: new Date().toISOString(),
  };

  const ok = safeStorageWrite(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY, sanitizedPayload, storage);
  if (!ok) {
    throw new Error('Storage leak guard blocked write due to unapproved key or sensitive pattern.');
  }

  return { saved: true, payload: sanitizedPayload };
}

export function clearScholarshipReconciliationState(storage = getStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(SCHOLARSHIP_RECONCILIATION_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportScholarshipReconciliationState(state) {
  if (hasForbiddenScholarshipPII(state)) {
    throw new Error('Export blocked: state contains forbidden personal identifiers.');
  }
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      privacyNote: 'Applicant-recorded non-PII local progress export (no Aadhaar/PAN/bank/OTP data).',
      data: state,
    },
    null,
    2
  );
}
