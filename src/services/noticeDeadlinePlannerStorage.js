/**
 * Consent-gated browser storage adapter for the Government Notice Deadline Planner (#3579).
 *
 * Uses `sensitiveStorageGuardService` allowlist (`chs_notice_deadline_planner_progress`)
 * so nothing is ever stored without explicit player consent, and no sensitive
 * identity numbers, tokens, or raw document bytes can ever be written.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const PLANNER_STORAGE_KEY = 'chs_notice_deadline_planner_progress';
export const PLANNER_STORAGE_SCHEMA_VERSION = 1;

function resolveStorage(customStorage) {
  if (customStorage !== undefined) return customStorage;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function sanitizeProgressPayload(payload = {}) {
  const safeInterpretations = {};
  if (payload.interpretations && typeof payload.interpretations === 'object') {
    Object.entries(payload.interpretations).forEach(([k, v]) => {
      if (typeof k === 'string' && typeof v === 'string') {
        safeInterpretations[k.slice(0, 64)] = v.slice(0, 64);
      }
    });
  }

  const safeChecklistTicks = {};
  if (payload.checklistTicks && typeof payload.checklistTicks === 'object') {
    Object.entries(payload.checklistTicks).forEach(([k, v]) => {
      if (typeof k === 'string') {
        safeChecklistTicks[k.slice(0, 64)] = Boolean(v);
      }
    });
  }

  const safeCalcInputs = payload.calcInputs && typeof payload.calcInputs === 'object'
    ? {
        ruleId: String(payload.calcInputs.ruleId || '').slice(0, 64),
        eventDate: String(payload.calcInputs.eventDate || '').slice(0, 16),
        periodDays: Number.isFinite(Number(payload.calcInputs.periodDays))
          ? Number(payload.calcInputs.periodDays)
          : '',
        countingMode: payload.calcInputs.countingMode === 'working_days' ? 'working_days' : 'calendar_days',
        excludeStartDay: payload.calcInputs.excludeStartDay !== false,
        excludeSaturdays: Boolean(payload.calcInputs.excludeSaturdays),
        holidaysText: String(payload.calcInputs.holidaysText || '').slice(0, 240),
        excludedGapDays: Number(payload.calcInputs.excludedGapDays || 0),
        graceDays: Number(payload.calcInputs.graceDays || 0),
        allowUnverifiedPreview: Boolean(payload.calcInputs.allowUnverifiedPreview),
      }
    : null;

  return {
    schemaVersion: PLANNER_STORAGE_SCHEMA_VERSION,
    consentGranted: Boolean(payload.consentGranted),
    scenarioSlug: String(payload.scenarioSlug || '').slice(0, 80),
    stage: String(payload.stage || 'interpret').slice(0, 32),
    interpretations: safeInterpretations,
    calcInputs: safeCalcInputs,
    calculationVerified: Boolean(payload.calculationVerified),
    branchChoices: Array.isArray(payload.branchChoices)
      ? payload.branchChoices.filter((c) => typeof c === 'string').map((c) => c.slice(0, 64))
      : [],
    checklistTicks: safeChecklistTicks,
    hintsUsed: Math.max(0, Math.trunc(Number(payload.hintsUsed || 0))),
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt.slice(0, 40) : new Date().toISOString(),
  };
}

/**
 * Loads saved progress from storage only if consentGranted === true in the stored record.
 */
export function loadPlannerProgress(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ok: true, data: null };

  try {
    const raw = storage.getItem(PLANNER_STORAGE_KEY);
    if (!raw) return { ok: true, data: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== PLANNER_STORAGE_SCHEMA_VERSION) {
      return { ok: false, error: 'Saved practice progress could not be read. Reset saved data to start fresh.' };
    }
    if (!parsed.consentGranted) {
      return { ok: true, data: null };
    }
    return { ok: true, data: sanitizeProgressPayload(parsed) };
  } catch {
    return { ok: false, error: 'Saved practice progress was corrupted. Reset saved data to continue.' };
  }
}

/**
 * Saves progress ONLY when explicit consent is granted.
 */
export function savePlannerProgress(payload, customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage || !payload?.consentGranted) return false;
  const sanitized = sanitizeProgressPayload(payload);
  return safeStorageWrite(PLANNER_STORAGE_KEY, sanitized, storage);
}

/**
 * Clears any saved progress and removes consent state from browser storage.
 */
export function clearPlannerProgress(customStorage) {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;
  try {
    storage.removeItem(PLANNER_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
