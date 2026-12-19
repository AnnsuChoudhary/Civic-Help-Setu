/**
 * Consent-gated device-local storage for the Municipal Trade Licence Renewal
 * and Multi-Department NOC Dependency Planner (#3829).
 *
 * - Registered in `STORAGE_INVENTORY_ALLOWLIST` under `chs_trade_licence_noc_planner_v1`.
 * - Enforces explicit consent before persisting to localStorage via `safeStorageWrite`.
 * - Rejects OTPs, passwords, Aadhaar, PAN, GSTIN, phone numbers, emails, and base64 docs.
 * - Supports clean JSON export and full deletion/consent withdrawal purge.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import {
  cleanPlannerText,
  hasProhibitedSensitiveData,
  INITIAL_AUDITABLE_CORRECTION_HISTORY,
} from './tradeLicenceNocPlannerService.js';

export const TRADE_PLANNER_STORAGE_KEY = 'chs_trade_licence_noc_planner_v1';

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function getDefaultPlannerStorageState() {
  return {
    consentGranted: false,
    jurisdictionId: 'IN-DL-MCD',
    financialYear: '2026-27',
    serviceId: 'renewal',
    categoryId: 'retail_general',
    areaSqFt: 250,
    motorHp: 0,
    establishmentLabel: '',
    wardLabel: '',
    checkedDocs: {},
    citizenReports: [],
    correctionHistory: [...INITIAL_AUDITABLE_CORRECTION_HISTORY],
    updatedAt: null,
  };
}

export function loadPlannerState(customStorage) {
  const store = resolveStorage(customStorage);
  const fallback = getDefaultPlannerStorageState();
  if (!store || typeof store.getItem !== 'function') {
    return { state: fallback, error: null };
  }
  try {
    const raw = store.getItem(TRADE_PLANNER_STORAGE_KEY);
    if (!raw) return { state: fallback, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { state: fallback, error: 'Saved local planner state was invalid and reset.' };
    }
    return {
      state: {
        ...fallback,
        ...parsed,
        checkedDocs:
          parsed.checkedDocs && typeof parsed.checkedDocs === 'object' && !Array.isArray(parsed.checkedDocs)
            ? parsed.checkedDocs
            : {},
        citizenReports: Array.isArray(parsed.citizenReports) ? parsed.citizenReports : [],
        correctionHistory: Array.isArray(parsed.correctionHistory)
          ? parsed.correctionHistory
          : [...INITIAL_AUDITABLE_CORRECTION_HISTORY],
      },
      error: null,
    };
  } catch {
    return { state: fallback, error: 'Unable to parse saved local planner progress.' };
  }
}

export function savePlannerState(nextState, customStorage, { hasConsent = Boolean(nextState?.consentGranted) } = {}) {
  if (!hasConsent) {
    return {
      ok: false,
      error: 'Local storage consent is required before saving planner progress on this device.',
    };
  }
  if (
    hasProhibitedSensitiveData(nextState?.establishmentLabel || '') ||
    hasProhibitedSensitiveData(nextState?.wardLabel || '') ||
    hasProhibitedSensitiveData(nextState?.citizenReports || [])
  ) {
    return {
      ok: false,
      error: 'Cannot save state containing OTPs, passwords, Aadhaar, PAN, GSTIN, phone numbers, or emails.',
    };
  }

  const sanitized = {
    consentGranted: true,
    jurisdictionId: cleanPlannerText(nextState?.jurisdictionId || 'IN-DL-MCD', 40),
    financialYear: cleanPlannerText(nextState?.financialYear || '2026-27', 16),
    serviceId: cleanPlannerText(nextState?.serviceId || 'renewal', 40),
    categoryId: cleanPlannerText(nextState?.categoryId || 'retail_general', 40),
    areaSqFt: Number(nextState?.areaSqFt) > 0 ? Number(nextState.areaSqFt) : 250,
    motorHp: Number(nextState?.motorHp) >= 0 ? Number(nextState.motorHp) : 0,
    establishmentLabel: cleanPlannerText(nextState?.establishmentLabel || '', 80),
    wardLabel: cleanPlannerText(nextState?.wardLabel || '', 60),
    checkedDocs:
      nextState?.checkedDocs && typeof nextState.checkedDocs === 'object' ? nextState.checkedDocs : {},
    citizenReports: Array.isArray(nextState?.citizenReports) ? nextState.citizenReports.slice(0, 50) : [],
    correctionHistory: Array.isArray(nextState?.correctionHistory)
      ? nextState.correctionHistory.slice(0, 100)
      : [...INITIAL_AUDITABLE_CORRECTION_HISTORY],
    updatedAt: new Date().toISOString(),
  };

  const store = resolveStorage(customStorage);
  if (!store) {
    return { ok: false, error: 'Browser storage is unavailable on this device.' };
  }

  const written = safeStorageWrite(TRADE_PLANNER_STORAGE_KEY, sanitized, store);
  if (!written) {
    return { ok: false, error: 'Storage leak guard blocked saving this payload.' };
  }
  return { ok: true, state: sanitized };
}

export function clearPlannerState(customStorage) {
  const store = resolveStorage(customStorage);
  if (store && typeof store.removeItem === 'function') {
    store.removeItem(TRADE_PLANNER_STORAGE_KEY);
  }
  return getDefaultPlannerStorageState();
}

export function exportPlannerStateJson(state) {
  const safeExport = {
    exportedAt: new Date().toISOString(),
    privacyNote:
      'Device-local planning snapshot only. Contains zero OTPs, passwords, Aadhaar, PAN, GSTIN, or uploaded documents.',
    jurisdictionId: state?.jurisdictionId || 'IN-DL-MCD',
    financialYear: state?.financialYear || '2026-27',
    serviceId: state?.serviceId || 'renewal',
    categoryId: state?.categoryId || 'retail_general',
    establishmentLabel: cleanPlannerText(state?.establishmentLabel || '', 80),
    wardLabel: cleanPlannerText(state?.wardLabel || '', 60),
    checkedDocs: state?.checkedDocs || {},
    citizenReports: state?.citizenReports || [],
    correctionHistory: state?.correctionHistory || [],
  };
  return JSON.stringify(safeExport, null, 2);
}
