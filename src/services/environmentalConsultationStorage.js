/**
 * Consent-gated, leak-guarded browser storage adapter for
 * Environmental Public Consultation Impact Comment Builder (#3812).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_environmental_consultation_builder_v1`.
 * - Never writes to localStorage unless explicit storage consent is granted.
 * - Every persisted write passes through safeStorageWrite().
 * - Falls back cleanly to deterministic in-memory state when localStorage is unavailable or consent is off.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const ENVIRONMENTAL_CONSULTATION_STORAGE_KEY = 'chs_environmental_consultation_builder_v1';

export function createDefaultConsultationState() {
  return {
    schemaVersion: 1,
    consentGranted: false,
    observations: [],
    commentDrafts: [],
    milestones: [],
    reviewDecisions: {},
    submittedReviewItems: [],
    auditHistory: [],
  };
}

let memoryState = createDefaultConsultationState();

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function normalizeState(raw) {
  const base = createDefaultConsultationState();
  if (!raw || typeof raw !== 'object') return base;
  return {
    schemaVersion: 1,
    consentGranted: Boolean(raw.consentGranted),
    observations: Array.isArray(raw.observations) ? raw.observations : [],
    commentDrafts: Array.isArray(raw.commentDrafts) ? raw.commentDrafts : [],
    milestones: Array.isArray(raw.milestones) ? raw.milestones : [],
    reviewDecisions:
      raw.reviewDecisions && typeof raw.reviewDecisions === 'object' && !Array.isArray(raw.reviewDecisions)
        ? raw.reviewDecisions
        : {},
    submittedReviewItems: Array.isArray(raw.submittedReviewItems) ? raw.submittedReviewItems : [],
    auditHistory: Array.isArray(raw.auditHistory) ? raw.auditHistory : [],
  };
}

export function resetConsultationStorageForTesting(customStorage) {
  memoryState = createDefaultConsultationState();
  const storage = getStorage(customStorage);
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}

export function readConsultationState(customStorage) {
  const storage = getStorage(customStorage);
  if (!storage || typeof storage.getItem !== 'function') {
    return clone(memoryState);
  }
  try {
    const raw = storage.getItem(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY);
    if (!raw) return clone(memoryState);
    return normalizeState(JSON.parse(raw));
  } catch {
    return clone(memoryState);
  }
}

export function writeConsultationState(nextState, customStorage) {
  const sanitized = normalizeState(nextState);
  memoryState = clone(sanitized);

  if (!sanitized.consentGranted) {
    return { persistedToBrowser: false, state: clone(memoryState) };
  }

  const storage = getStorage(customStorage);
  const ok = safeStorageWrite(ENVIRONMENTAL_CONSULTATION_STORAGE_KEY, sanitized, storage);
  return { persistedToBrowser: ok, state: clone(memoryState) };
}

export function clearConsultationStorage(customStorage) {
  resetConsultationStorageForTesting(customStorage);
  return clone(memoryState);
}
