/**
 * Consent-gated, leak-guarded browser storage for the Procurement Tender Accessibility Monitor (#3826).
 *
 * Stores ONLY supplier checklists, non-sensitive private evidence notes, and UI preferences.
 * Any attempt to store credentials, Aadhaar, PAN, tokens, bank details, or bid quotes is blocked.
 */

import { detectSensitivePersonalData } from '../data/procurementMonitorModels.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const PROCUREMENT_MONITOR_STORAGE_KEY = 'chs_procurement_monitor_v1';
export const PROCUREMENT_MONITOR_STORAGE_SCHEMA = '1.0.0';

function getStorage(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function createEmptyMonitorStorageState(consent = false) {
  return {
    schemaVersion: PROCUREMENT_MONITOR_STORAGE_SCHEMA,
    consent: Boolean(consent),
    updatedAt: null,
    lowBandwidthMode: false,
    byNotice: {},
  };
}

export function loadMonitorStorageState(storage) {
  const store = getStorage(storage);
  if (!store) {
    return { state: createEmptyMonitorStorageState(false), error: null };
  }

  try {
    const raw = store.getItem(PROCUREMENT_MONITOR_STORAGE_KEY);
    if (!raw) {
      return { state: createEmptyMonitorStorageState(false), error: null };
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== PROCUREMENT_MONITOR_STORAGE_SCHEMA) {
      return {
        state: createEmptyMonitorStorageState(false),
        error: 'Saved browser draft version was incompatible and reset safely.',
      };
    }
    return {
      state: {
        schemaVersion: PROCUREMENT_MONITOR_STORAGE_SCHEMA,
        consent: Boolean(parsed.consent),
        updatedAt: parsed.updatedAt || null,
        lowBandwidthMode: Boolean(parsed.lowBandwidthMode),
        byNotice: parsed.byNotice && typeof parsed.byNotice === 'object' ? parsed.byNotice : {},
      },
      error: null,
    };
  } catch {
    return {
      state: createEmptyMonitorStorageState(false),
      error: 'Saved browser draft could not be parsed and was reset.',
    };
  }
}

export function saveMonitorStorageState(nextState, storage) {
  const store = getStorage(storage);
  if (!store) {
    return { ok: false, reason: 'unavailable', error: 'Browser storage is unavailable.' };
  }
  if (!nextState?.consent) {
    return {
      ok: false,
      reason: 'consent_required',
      error: 'Explicit local-storage consent is required before saving checklists or private notes.',
    };
  }

  const sensitivity = detectSensitivePersonalData(nextState);
  if (sensitivity.hasSensitiveData) {
    return {
      ok: false,
      reason: 'sensitive_data_blocked',
      error: `Blocked saving sensitive data (${sensitivity.findings.map((f) => f.label).join(', ')}). Never store credentials, Aadhaar, PAN, or bid amounts.`,
    };
  }

  const envelope = {
    schemaVersion: PROCUREMENT_MONITOR_STORAGE_SCHEMA,
    consent: true,
    updatedAt: new Date().toISOString(),
    lowBandwidthMode: Boolean(nextState.lowBandwidthMode),
    byNotice: nextState.byNotice && typeof nextState.byNotice === 'object' ? nextState.byNotice : {},
  };

  const written = safeStorageWrite(PROCUREMENT_MONITOR_STORAGE_KEY, envelope, store);
  if (!written) {
    return {
      ok: false,
      reason: 'leak_guard_blocked',
      error: 'Browser storage guard rejected the write.',
    };
  }

  return { ok: true, state: envelope };
}

export function grantMonitorStorageConsent(currentState, storage) {
  const next = {
    ...(currentState || createEmptyMonitorStorageState(true)),
    consent: true,
  };
  return saveMonitorStorageState(next, storage);
}

export function revokeMonitorStorageConsentAndPurge(storage) {
  const store = getStorage(storage);
  if (store) {
    try {
      store.removeItem(PROCUREMENT_MONITOR_STORAGE_KEY);
    } catch {
      // ignore cleanup failure
    }
  }
  return createEmptyMonitorStorageState(false);
}

export function resetNoticeLocalNotes(currentState, noticeId, storage) {
  const nextByNotice = { ...(currentState?.byNotice || {}) };
  delete nextByNotice[noticeId];
  const next = {
    ...(currentState || createEmptyMonitorStorageState(false)),
    byNotice: nextByNotice,
  };
  if (next.consent) {
    return saveMonitorStorageState(next, storage);
  }
  return { ok: true, state: next };
}
