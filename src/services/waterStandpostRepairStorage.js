/**
 * Consent-gated local persistence for Public Drinking-Water Standpost Repair Requests (#3604).
 *
 * Privacy & user-control guarantees:
 * - No login required.
 * - Zero browser storage writes until the resident explicitly grants consent.
 * - Every write goes through `safeStorageWrite` and `detectProhibitedData` to block
 *   personal identifiers, residential unit numbers, auth tokens, and household consumption data.
 * - Residents can inspect, correct/update, export, or delete individual reports or wipe all stored data.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectProhibitedData } from './waterStandpostRepairService.js';

export const STANDPOST_STORAGE_KEY = 'chs_water_standpost_repairs_v1';
const SCHEMA_VERSION = 1;

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function emptyEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSION,
    consent: Boolean(consent),
    updatedAt: new Date().toISOString(),
    reports: [],
  };
}

function reportContainsProhibitedData(report) {
  if (!report || typeof report !== 'object') return false;
  const fieldsToScan = [
    report.customJurisdiction,
    report.wardOrLocality,
    report.publicLandmark,
    report.assetCode,
    report.observationNotes,
    report.milestones?.acknowledged?.docketReference,
    report.milestones?.acknowledged?.channelUsed,
    report.milestones?.acknowledged?.note,
    report.milestones?.repairVisit?.crewNotes,
    report.milestones?.residentConfirmation?.note,
  ];
  return fieldsToScan.some((val) => typeof val === 'string' && detectProhibitedData(val).hasProhibited);
}

export function loadStandpostStorageEnvelope(storage = getDefaultStorage()) {
  if (!storage) return emptyEnvelope(false);
  try {
    const raw = storage.getItem(STANDPOST_STORAGE_KEY);
    if (!raw) return emptyEnvelope(false);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.consent !== true) {
      return emptyEnvelope(false);
    }
    const reports = Array.isArray(parsed.reports)
      ? parsed.reports.filter((item) => item && typeof item === 'object' && !reportContainsProhibitedData(item))
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      consent: true,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      reports,
    };
  } catch {
    return emptyEnvelope(false);
  }
}

export function hasStandpostStorageConsent(storage = getDefaultStorage()) {
  return loadStandpostStorageEnvelope(storage).consent === true;
}

export function grantStandpostStorageConsent(initialReports = [], storage = getDefaultStorage()) {
  const existing = loadStandpostStorageEnvelope(storage);
  const merged = Array.isArray(initialReports) && initialReports.length > 0
    ? initialReports.filter((item) => item && typeof item === 'object' && !reportContainsProhibitedData(item))
    : existing.reports;

  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    reports: merged,
  };
  const saved = safeStorageWrite(STANDPOST_STORAGE_KEY, envelope, storage);
  return { saved, envelope: saved ? envelope : emptyEnvelope(false) };
}

export function saveStandpostReportsList(reports, storage = getDefaultStorage()) {
  if (!hasStandpostStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  const safeList = Array.isArray(reports) ? reports : [];
  for (const report of safeList) {
    if (reportContainsProhibitedData(report)) {
      return { saved: false, reason: 'PROHIBITED_DATA_BLOCKED' };
    }
  }
  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    reports: safeList,
  };
  const ok = safeStorageWrite(STANDPOST_STORAGE_KEY, envelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

export function upsertStandpostReportInStorage(report, storage = getDefaultStorage()) {
  if (!report || typeof report !== 'object') {
    return { saved: false, reason: 'INVALID_REPORT' };
  }
  if (reportContainsProhibitedData(report)) {
    return { saved: false, reason: 'PROHIBITED_DATA_BLOCKED' };
  }
  if (!hasStandpostStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  const envelope = loadStandpostStorageEnvelope(storage);
  const idx = envelope.reports.findIndex((item) => item.id === report.id);
  const nextReports = idx >= 0
    ? envelope.reports.map((item, i) => (i === idx ? report : item))
    : [report, ...envelope.reports];

  return saveStandpostReportsList(nextReports, storage);
}

export function deleteStandpostReportFromStorage(reportId, storage = getDefaultStorage()) {
  if (!reportId || !hasStandpostStorageConsent(storage)) {
    return { deleted: false, reason: hasStandpostStorageConsent(storage) ? 'INVALID_ID' : 'CONSENT_REQUIRED' };
  }
  const envelope = loadStandpostStorageEnvelope(storage);
  const nextReports = envelope.reports.filter((item) => item.id !== reportId);
  const result = saveStandpostReportsList(nextReports, storage);
  return { deleted: result.saved, reports: nextReports };
}

export function clearAllStandpostReports(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(STANDPOST_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function withdrawStandpostStorageConsent(storage = getDefaultStorage()) {
  return clearAllStandpostReports(storage);
}

export function exportStandpostReportsJson(reports = []) {
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      issueNumber: 3604,
      collectsHouseholdConsumption: false,
      reports: Array.isArray(reports) ? reports : [],
    },
    null,
    2,
  );
}
