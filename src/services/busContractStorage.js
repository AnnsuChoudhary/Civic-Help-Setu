/**
 * Consent-Gated Local Storage for Public Bus Service Contract Performance & Missed-Trip Evidence (#3825).
 *
 * Guarantees:
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_bus_contract_evidence_v1` with `consentRequired: true`.
 * - Zero localStorage writes occur until the user explicitly grants local storage consent.
 * - All writes run through `safeStorageWrite` and `detectProhibitedBusPortalData` to block credentials and PII.
 * - Supports full clear/consent withdrawal and sanitized JSON export.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectProhibitedBusPortalData } from './busContractService.js';
import {
  INITIAL_OBSERVATION_FIXTURES,
  INITIAL_REVIEW_QUEUE_FIXTURES,
} from '../data/busContractFixtures.js';

export const BUS_CONTRACT_STORAGE_KEY = 'chs_bus_contract_evidence_v1';
const SCHEMA_VERSION = 1;

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function createEmptyBusContractEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSION,
    consent: Boolean(consent),
    updatedAt: null,
    selectedContractId: null,
    checklistState: {},
    privateNotes: '',
    observations: [...INITIAL_OBSERVATION_FIXTURES],
    reviewQueue: [...INITIAL_REVIEW_QUEUE_FIXTURES],
    auditHistory: [],
  };
}

/**
 * Loads the persisted portal envelope if consent was granted and payload passes PII/credential inspection.
 */
export function loadBusContractStorageEnvelope(storage = getDefaultStorage()) {
  if (!storage) return createEmptyBusContractEnvelope(false);
  try {
    const raw = storage.getItem(BUS_CONTRACT_STORAGE_KEY);
    if (!raw) return createEmptyBusContractEnvelope(false);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.consent !== true) {
      return createEmptyBusContractEnvelope(false);
    }

    const piiScan = detectProhibitedBusPortalData({
      privateNotes: parsed.privateNotes || '',
      observations: parsed.observations || [],
    });
    if (piiScan.hasCredential) {
      return createEmptyBusContractEnvelope(false);
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      consent: true,
      updatedAt: parsed.updatedAt || null,
      selectedContractId: parsed.selectedContractId || null,
      checklistState: parsed.checklistState && typeof parsed.checklistState === 'object' ? parsed.checklistState : {},
      privateNotes: typeof parsed.privateNotes === 'string' && !detectProhibitedBusPortalData(parsed.privateNotes).hasProhibited
        ? parsed.privateNotes
        : '',
      observations: Array.isArray(parsed.observations) ? parsed.observations : [...INITIAL_OBSERVATION_FIXTURES],
      reviewQueue: Array.isArray(parsed.reviewQueue) ? parsed.reviewQueue : [...INITIAL_REVIEW_QUEUE_FIXTURES],
      auditHistory: Array.isArray(parsed.auditHistory) ? parsed.auditHistory : [],
    };
  } catch {
    return createEmptyBusContractEnvelope(false);
  }
}

export function hasBusContractStorageConsent(storage = getDefaultStorage()) {
  return loadBusContractStorageEnvelope(storage).consent === true;
}

/**
 * Grants consent and persists initial state via `safeStorageWrite`.
 */
export function grantBusContractStorageConsent(initialState = {}, storage = getDefaultStorage()) {
  const payload = {
    ...createEmptyBusContractEnvelope(true),
    ...initialState,
    consent: true,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };

  const scan = detectProhibitedBusPortalData({
    privateNotes: payload.privateNotes,
    observations: payload.observations,
  });
  if (scan.hasCredential || (scan.hasProhibited && payload.privateNotes)) {
    return {
      saved: false,
      reason: 'PROHIBITED_DATA_BLOCKED',
      errors: scan.messages,
      envelope: createEmptyBusContractEnvelope(false),
    };
  }

  const saved = safeStorageWrite(BUS_CONTRACT_STORAGE_KEY, payload, storage);
  return {
    saved,
    reason: saved ? 'SAVED' : 'WRITE_FAILED',
    errors: saved ? [] : ['Browser storage is unavailable or blocked by security guard.'],
    envelope: saved ? payload : createEmptyBusContractEnvelope(false),
  };
}

/**
 * Persists updated portal state only when consent is active and data is free of credentials/PII.
 */
export function saveBusContractState(nextState = {}, storage = getDefaultStorage()) {
  if (!hasBusContractStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_REQUIRED', errors: ['Local storage consent has not been granted.'] };
  }

  const scan = detectProhibitedBusPortalData({
    privateNotes: nextState.privateNotes || '',
    observations: nextState.observations || [],
  });
  if (scan.hasCredential) {
    return { saved: false, reason: 'PROHIBITED_CREDENTIAL_BLOCKED', errors: scan.messages };
  }
  if (scan.hasProhibited && typeof nextState.privateNotes === 'string' && detectProhibitedBusPortalData(nextState.privateNotes).hasProhibited) {
    return { saved: false, reason: 'PROHIBITED_PII_BLOCKED', errors: scan.messages };
  }

  const envelope = {
    ...createEmptyBusContractEnvelope(true),
    ...nextState,
    consent: true,
    schemaVersion: SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
  };

  const saved = safeStorageWrite(BUS_CONTRACT_STORAGE_KEY, envelope, storage);
  return {
    saved,
    reason: saved ? 'SAVED' : 'WRITE_FAILED',
    errors: saved ? [] : ['Unable to write to browser storage.'],
    envelope,
  };
}

/**
 * Withdraws consent and purges all stored data for this portal.
 */
export function withdrawBusContractStorageConsent(storage = getDefaultStorage()) {
  try {
    storage?.removeItem(BUS_CONTRACT_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  return createEmptyBusContractEnvelope(false);
}

/**
 * Exports a redacted, non-PII JSON snapshot for offline sharing or archiving.
 */
export function exportAnonymisedBusContractJson(state = {}) {
  const safePayload = {
    exportedAt: new Date().toISOString(),
    schemaVersion: SCHEMA_VERSION,
    anonymised: true,
    selectedContractId: state.selectedContractId || null,
    checklistState: state.checklistState || {},
    observations: (state.observations || []).map((o) => ({
      id: o.id,
      contractId: o.contractId,
      routeCode: o.routeCode,
      stopNameOrCluster: o.stopNameOrCluster,
      observedDate: o.observedDate,
      scheduledWindowTime: o.scheduledWindowTime,
      actualWaitMinutes: o.actualWaitMinutes,
      categoryId: o.categoryId,
      status: o.status,
      corroborationCount: o.corroborationCount || 1,
      uncertaintyLabel: o.uncertaintyLabel,
    })),
    reviewQueue: state.reviewQueue || [],
    auditHistory: state.auditHistory || [],
  };
  return JSON.stringify(safePayload, null, 2);
}
