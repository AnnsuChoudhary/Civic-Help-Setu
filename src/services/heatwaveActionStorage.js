/**
 * Consent-gated, leak-guarded browser storage adapter for
 * Heatwave Relief, Cooling-Shelter and Worker Protection Action Dashboard (#3813).
 *
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_heatwave_action_dashboard_v1`.
 * - Never writes to localStorage unless explicit storage consent is granted.
 * - Falls back cleanly to deterministic in-memory state for SSR/tests or no-consent sessions.
 * - Every persisted write passes through safeStorageWrite().
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const HEATWAVE_ACTION_STORAGE_KEY = 'chs_heatwave_action_dashboard_v1';

export function createDefaultDashboardState() {
  return {
    schemaVersion: 1,
    consentGranted: false,
    observations: [],
    milestones: [],
    reviewDecisions: {},
    auditHistory: [],
  };
}

let memoryState = createDefaultDashboardState();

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

export function resetHeatwaveActionStorageForTesting() {
  memoryState = createDefaultDashboardState();
  const storage = getStorage();
  if (storage && typeof storage.removeItem === 'function') {
    try {
      storage.removeItem(HEATWAVE_ACTION_STORAGE_KEY);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}

export function readHeatwaveActionState(customStorage) {
  const storage = getStorage(customStorage);
  if (!storage || typeof storage.getItem !== 'function') {
    return clone(memoryState);
  }
  try {
    const raw = storage.getItem(HEATWAVE_ACTION_STORAGE_KEY);
    if (!raw) {
      return clone(memoryState);
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return clone(memoryState);
    }
    return {
      schemaVersion: 1,
      consentGranted: Boolean(parsed.consentGranted),
      observations: Array.isArray(parsed.observations) ? parsed.observations : [],
      milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
      reviewDecisions:
        parsed.reviewDecisions && typeof parsed.reviewDecisions === 'object'
          ? parsed.reviewDecisions
          : {},
      auditHistory: Array.isArray(parsed.auditHistory) ? parsed.auditHistory : [],
    };
  } catch {
    return clone(memoryState);
  }
}

export function writeHeatwaveActionState(nextState, customStorage) {
  const sanitized = {
    schemaVersion: 1,
    consentGranted: Boolean(nextState?.consentGranted),
    observations: Array.isArray(nextState?.observations) ? nextState.observations : [],
    milestones: Array.isArray(nextState?.milestones) ? nextState.milestones : [],
    reviewDecisions:
      nextState?.reviewDecisions && typeof nextState.reviewDecisions === 'object'
        ? nextState.reviewDecisions
        : {},
    auditHistory: Array.isArray(nextState?.auditHistory) ? nextState.auditHistory : [],
  };

  memoryState = clone(sanitized);

  if (!sanitized.consentGranted) {
    return { persistedToBrowser: false, state: clone(memoryState) };
  }

  const storage = getStorage(customStorage);
  if (!storage) {
    return { persistedToBrowser: false, state: clone(memoryState) };
  }

  const result = safeStorageWrite(
    HEATWAVE_ACTION_STORAGE_KEY,
    JSON.stringify(sanitized),
    storage
  );
  return {
    persistedToBrowser: Boolean(result?.success),
    blockedReason: result?.success ? null : result?.reason || 'STORAGE_WRITE_BLOCKED',
    state: clone(memoryState),
  };
}

export function setHeatwaveStorageConsent(granted, customStorage) {
  const current = readHeatwaveActionState(customStorage);
  if (!granted) {
    memoryState = createDefaultDashboardState();
    const storage = getStorage(customStorage);
    if (storage && typeof storage.removeItem === 'function') {
      try {
        storage.removeItem(HEATWAVE_ACTION_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
    return { consentGranted: false, cleared: true, state: clone(memoryState) };
  }

  const updated = { ...current, consentGranted: true };
  const writeRes = writeHeatwaveActionState(updated, customStorage);
  return { consentGranted: true, cleared: false, ...writeRes };
}
