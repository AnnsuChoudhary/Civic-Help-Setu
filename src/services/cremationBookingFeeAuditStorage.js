/**
 * Consent-Gated Browser Storage for Cremation & Burial Ground Booking Transparency
 * and Fee Receipt Audit (#3830).
 *
 * Privacy-by-Default Guarantees:
 * - Zero writes occur until explicit consent is granted (`consent === true`).
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_cremation_booking_fee_audit_v1`.
 * - Every write runs through `detectSensitiveSubmissionData` and `safeStorageWrite`.
 * - Supports JSON export, individual report deletion, and full purge on consent withdrawal.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectSensitiveSubmissionData } from './cremationBookingFeeAuditService.js';

export const CREMATION_AUDIT_STORAGE_KEY = 'chs_cremation_booking_fee_audit_v1';
const SCHEMA_VERSION = 1;

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function createEmptyAuditEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSION,
    consent: Boolean(consent),
    updatedAt: new Date().toISOString(),
    checkedDocIds: [],
    checkedReceiptIds: [],
    userReports: [],
    correctionHistory: [],
    lowBandwidthMode: false,
  };
}

function sanitizeEnvelopeArrays(parsed) {
  const checkedDocIds = Array.isArray(parsed?.checkedDocIds)
    ? parsed.checkedDocIds.filter((x) => typeof x === 'string')
    : [];
  const checkedReceiptIds = Array.isArray(parsed?.checkedReceiptIds)
    ? parsed.checkedReceiptIds.filter((x) => typeof x === 'string')
    : [];
  const userReports = Array.isArray(parsed?.userReports)
    ? parsed.userReports.filter(
        (rep) => rep && typeof rep === 'object' && !detectSensitiveSubmissionData(rep).hasSensitiveData
      )
    : [];
  const correctionHistory = Array.isArray(parsed?.correctionHistory)
    ? parsed.correctionHistory.filter(
        (entry) => entry && typeof entry === 'object' && !detectSensitiveSubmissionData(entry).hasSensitiveData
      )
    : [];

  return {
    checkedDocIds,
    checkedReceiptIds,
    userReports,
    correctionHistory,
    lowBandwidthMode: Boolean(parsed?.lowBandwidthMode),
  };
}

export function loadCremationAuditEnvelope(storage = getDefaultStorage()) {
  if (!storage) return createEmptyAuditEnvelope(false);
  try {
    const raw = storage.getItem(CREMATION_AUDIT_STORAGE_KEY);
    if (!raw) return createEmptyAuditEnvelope(false);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.consent !== true) {
      return createEmptyAuditEnvelope(false);
    }
    return {
      schemaVersion: SCHEMA_VERSION,
      consent: true,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      ...sanitizeEnvelopeArrays(parsed),
    };
  } catch {
    return createEmptyAuditEnvelope(false);
  }
}

export function saveCremationAuditEnvelope(nextState, storage = getDefaultStorage()) {
  if (!nextState || nextState.consent !== true) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  const cleanPayload = {
    schemaVersion: SCHEMA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    ...sanitizeEnvelopeArrays(nextState),
  };

  if (detectSensitiveSubmissionData(cleanPayload).hasSensitiveData) {
    return { saved: false, reason: 'SENSITIVE_DATA_BLOCKED' };
  }

  const saved = safeStorageWrite(CREMATION_AUDIT_STORAGE_KEY, cleanPayload, storage);
  return {
    saved,
    reason: saved ? 'SAVED' : 'WRITE_FAILED',
    envelope: saved ? cleanPayload : createEmptyAuditEnvelope(false),
  };
}

export function grantCremationAuditConsent(currentState = {}, storage = getDefaultStorage()) {
  return saveCremationAuditEnvelope(
    {
      ...createEmptyAuditEnvelope(true),
      ...currentState,
      consent: true,
    },
    storage
  );
}

export function withdrawCremationAuditConsent(storage = getDefaultStorage()) {
  if (storage) {
    try {
      storage.removeItem(CREMATION_AUDIT_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  }
  return createEmptyAuditEnvelope(false);
}

export function exportCremationAuditJson(state = {}) {
  const safeData = sanitizeEnvelopeArrays(state);
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      schemaVersion: SCHEMA_VERSION,
      privacyNotice: 'Zero PII exported (no OTPs, passwords, Aadhaar, PAN, phone, email, or deceased details).',
      ...safeData,
    },
    null,
    2
  );
}
