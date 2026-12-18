/**
 * Browser-side privacy-minimized storage for Public Office Signage Clarity Reports (#3621).
 *
 * - Keeps stored visitor reports strictly on-device under `civicbridge_signage_clarity_reports_v1`.
 * - Rejects any accidental personal or case-detail patterns before writing.
 * - Preserves corrupt storage on read failure with an explicit error so users can retry or clear.
 * - Provides correction (update), individual deletion, and full record erasure.
 */

import { detectPersonalOrCaseDetails, SCHEMA_VERSION } from './signageClarityReporterService.js';

export const SIGNAGE_STORAGE_KEY = 'civicbridge_signage_clarity_reports_v1';
const MAX_STORED_REPORTS = 100;

let memoryFallback = [];

function resolveStorage(explicitStorage) {
  if (explicitStorage) return explicitStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    // Storage access may be blocked by privacy settings.
  }
  return null;
}

function sanitizeStoredRecordList(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim())
    .slice(0, MAX_STORED_REPORTS)
    .map((item) => ({ ...item, schemaVersion: item.schemaVersion || SCHEMA_VERSION }));
}

function assertNoSensitivePayload(reports) {
  for (const r of reports) {
    const sample = [
      r.customBuildingName,
      r.customJurisdiction,
      r.counterOrZone,
      r.description,
      r.signLanguageObserved,
      r.expectedLanguage,
      ...(Array.isArray(r.history) ? r.history.map((h) => h.note) : []),
    ]
      .filter(Boolean)
      .join(' ');
    const violations = detectPersonalOrCaseDetails(sample);
    if (violations.length > 0) {
      return violations;
    }
  }
  return [];
}

/**
 * Loads stored signage reports.
 * @returns {{ ok: boolean, reports: Array, error: string }}
 */
export function loadSignageReports(explicitStorage = null) {
  const storage = resolveStorage(explicitStorage);
  if (storage) {
    try {
      const raw = storage.getItem(SIGNAGE_STORAGE_KEY);
      if (!raw) {
        return { ok: true, reports: [...memoryFallback], error: '' };
      }
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.reports)) {
        throw new Error('Unexpected signage report storage format.');
      }
      const reports = sanitizeStoredRecordList(parsed.reports);
      memoryFallback = reports;
      return { ok: true, reports, error: '' };
    } catch {
      return {
        ok: false,
        reports: [],
        error: 'Saved signage reports on this device could not be read. Your existing data was left untouched.',
      };
    }
  }
  return { ok: true, reports: [...memoryFallback], error: '' };
}

/**
 * Persists the report list to storage (or memory fallback if storage is blocked).
 * @returns {{ ok: boolean, reports: Array, error: string }}
 */
export function saveSignageReports(reports, explicitStorage = null) {
  const cleanList = sanitizeStoredRecordList(reports);
  const violations = assertNoSensitivePayload(cleanList);
  if (violations.length > 0) {
    return {
      ok: false,
      reports: cleanList,
      error: `Blocked save to protect privacy: detected ${violations.join(', ')}.`,
    };
  }

  memoryFallback = cleanList;
  const storage = resolveStorage(explicitStorage);
  if (!storage) {
    return { ok: true, reports: cleanList, error: '' };
  }

  try {
    storage.setItem(
      SIGNAGE_STORAGE_KEY,
      JSON.stringify({ schemaVersion: SCHEMA_VERSION, updatedAt: new Date().toISOString(), reports: cleanList }),
    );
    return { ok: true, reports: cleanList, error: '' };
  } catch {
    return {
      ok: false,
      reports: cleanList,
      error: 'Browser storage is full or blocked; changes are kept for this session only.',
    };
  }
}

export function upsertSignageReport(report, currentReports, explicitStorage = null) {
  const list = Array.isArray(currentReports) ? currentReports : [];
  const exists = list.some((item) => item.id === report.id);
  const next = exists ? list.map((item) => (item.id === report.id ? report : item)) : [report, ...list];
  return saveSignageReports(next, explicitStorage);
}

export function deleteSignageReport(reportId, currentReports, explicitStorage = null) {
  const list = Array.isArray(currentReports) ? currentReports : [];
  const next = list.filter((item) => item.id !== reportId);
  return saveSignageReports(next, explicitStorage);
}

export function clearAllSignageReports(explicitStorage = null) {
  memoryFallback = [];
  const storage = resolveStorage(explicitStorage);
  if (!storage) return { ok: true, reports: [], error: '' };
  try {
    storage.removeItem(SIGNAGE_STORAGE_KEY);
    return { ok: true, reports: [], error: '' };
  } catch {
    return {
      ok: false,
      reports: [],
      error: 'Could not clear browser storage due to privacy restrictions.',
    };
  }
}
