/**
 * Consent-gated local storage persistence for the Municipal Property Tax
 * Assessment Objection and Reassessment Planner (#3828).
 *
 * Privacy rules:
 * - Registered in STORAGE_INVENTORY_ALLOWLIST under `chs_property_tax_reassessment_planner_v1`.
 * - Enforces PII/credential check before writing.
 * - Uses `safeStorageWrite` so consent withdrawal and leak guard rules are honored.
 */

import { sanitizePlainText } from '../utils/safeContent.js';
import { hasForbiddenSensitiveData } from './propertyTaxReassessmentModels.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const PROPERTY_TAX_PLANNER_STORAGE_KEY = 'chs_property_tax_reassessment_planner_v1';

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function emptyState() {
  return {
    selectedAuthorityId: 'IN-DL-MCD',
    selectedGeographyId: 'DL-MCD-CAT-C',
    selectedCategoryId: 'self_occupied_residential',
    checkedMap: {},
    notes: [],
    cases: [],
    humanReviewItems: [],
    lowBandwidthMode: false,
    savedAt: null,
  };
}

export function savePlannerState(state, storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, error: 'Browser local storage is unavailable in this environment.' };
  }

  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    selectedAuthorityId: sanitizePlainText(state?.selectedAuthorityId || 'IN-DL-MCD', { max: 64, multiline: false }),
    selectedGeographyId: sanitizePlainText(state?.selectedGeographyId || 'DL-MCD-CAT-C', { max: 64, multiline: false }),
    selectedCategoryId: sanitizePlainText(state?.selectedCategoryId || 'self_occupied_residential', { max: 64, multiline: false }),
    checkedMap: state?.checkedMap && typeof state.checkedMap === 'object' ? state.checkedMap : {},
    notes: Array.isArray(state?.notes) ? state.notes.slice(0, 30) : [],
    cases: Array.isArray(state?.cases) ? state.cases.slice(0, 25) : [],
    humanReviewItems: Array.isArray(state?.humanReviewItems) ? state.humanReviewItems.slice(0, 30) : [],
    lowBandwidthMode: Boolean(state?.lowBandwidthMode),
  };

  if (hasForbiddenSensitiveData(payload)) {
    return {
      ok: false,
      error: 'Save blocked: remove credentials, OTPs, Aadhaar, PAN, or bank details before storing locally.',
    };
  }

  const wrote = safeStorageWrite(PROPERTY_TAX_PLANNER_STORAGE_KEY, payload, storage);
  if (!wrote) {
    return {
      ok: false,
      error: 'Could not save locally: storage consent is required or storage guard blocked the write.',
    };
  }

  return { ok: true, savedAt: payload.savedAt, error: null };
}

export function loadPlannerState(storage = getDefaultStorage()) {
  const empty = emptyState();
  if (!storage) {
    return { ok: false, state: empty, error: 'Browser local storage is unavailable.' };
  }

  try {
    const raw = storage.getItem(PROPERTY_TAX_PLANNER_STORAGE_KEY);
    if (!raw) return { ok: true, state: empty, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, state: empty, error: 'Saved planner data was malformed and reset.' };
    }

    return {
      ok: true,
      error: null,
      state: {
        selectedAuthorityId:
          typeof parsed.selectedAuthorityId === 'string' && parsed.selectedAuthorityId
            ? parsed.selectedAuthorityId
            : empty.selectedAuthorityId,
        selectedGeographyId:
          typeof parsed.selectedGeographyId === 'string' && parsed.selectedGeographyId
            ? parsed.selectedGeographyId
            : empty.selectedGeographyId,
        selectedCategoryId:
          typeof parsed.selectedCategoryId === 'string' && parsed.selectedCategoryId
            ? parsed.selectedCategoryId
            : empty.selectedCategoryId,
        checkedMap:
          parsed.checkedMap && typeof parsed.checkedMap === 'object' && !Array.isArray(parsed.checkedMap)
            ? parsed.checkedMap
            : {},
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        cases: Array.isArray(parsed.cases) ? parsed.cases : [],
        humanReviewItems: Array.isArray(parsed.humanReviewItems) ? parsed.humanReviewItems : [],
        lowBandwidthMode: Boolean(parsed.lowBandwidthMode),
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
      },
    };
  } catch {
    return { ok: false, state: empty, error: 'Could not read saved planner data.' };
  }
}

export function clearPlannerState(storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, error: 'Browser local storage is unavailable.' };
  }
  try {
    storage.removeItem(PROPERTY_TAX_PLANNER_STORAGE_KEY);
    return { ok: true, error: null };
  } catch {
    return { ok: false, error: 'Failed to clear local planner data.' };
  }
}
