/**
 * Consent-gated local persistence for Municipal Animal Carcass Removal Requests (#3592).
 *
 * Privacy & Safety Guarantees:
 * - Requests work completely without sign-in (`noLogin: true`).
 * - Zero browser storage writes occur until the resident explicitly grants local storage consent.
 * - Every write goes through `safeStorageWrite` and `detectProhibitedCarcassData` to block
 *   personal identifiers, residential flat/house numbers, and precise GPS coordinates.
 * - Residents can correct, delete individual requests, export JSON, or wipe all stored data.
 */

import { safeStorageWrite } from './sensitiveStorageGuardService.js';
import { detectProhibitedCarcassData } from './animalCarcassRemovalService.js';

export const CARCASS_STORAGE_KEY = 'chs_animal_carcass_removal_v1';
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
    requests: [],
  };
}

function requestContainsProhibitedData(request) {
  if (!request || typeof request !== 'object') return false;
  const fieldsToScan = [
    request.customJurisdiction,
    request.approximateLocation?.wardOrLocality,
    request.approximateLocation?.publicLandmark,
    request.observationNotes,
    request.milestones?.acknowledged?.docketReference,
    request.milestones?.acknowledged?.channelUsed,
    request.milestones?.acknowledged?.note,
    request.milestones?.removalDispatched?.crewReference,
    request.milestones?.removalDispatched?.dispatchNote,
    request.milestones?.removalConfirmed?.crewOrUnitRef,
    request.milestones?.removalConfirmed?.confirmationNotes,
    request.completionReceipt?.supersededReason,
  ];
  return fieldsToScan.some((val) => typeof val === 'string' && detectProhibitedCarcassData(val).hasProhibited);
}

export function loadCarcassStorageEnvelope(storage = getDefaultStorage()) {
  if (!storage) return emptyEnvelope(false);
  try {
    const raw = storage.getItem(CARCASS_STORAGE_KEY);
    if (!raw) return emptyEnvelope(false);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.consent !== true) {
      return emptyEnvelope(false);
    }
    const requests = Array.isArray(parsed.requests)
      ? parsed.requests.filter(
          (item) =>
            item &&
            typeof item === 'object' &&
            item.publicPreciseLocationShared === false &&
            !requestContainsProhibitedData(item)
        )
      : [];
    return {
      schemaVersion: SCHEMA_VERSION,
      consent: true,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
      requests,
    };
  } catch {
    return emptyEnvelope(false);
  }
}

export function hasCarcassStorageConsent(storage = getDefaultStorage()) {
  return loadCarcassStorageEnvelope(storage).consent === true;
}

export function grantCarcassStorageConsent(initialRequests = [], storage = getDefaultStorage()) {
  const existing = loadCarcassStorageEnvelope(storage);
  const safeInitial = Array.isArray(initialRequests)
    ? initialRequests.filter((item) => item && typeof item === 'object' && !requestContainsProhibitedData(item))
    : [];
  const merged = safeInitial.length > 0 ? safeInitial : existing.requests;

  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    requests: merged,
  };
  const saved = safeStorageWrite(CARCASS_STORAGE_KEY, envelope, storage);
  return {
    saved,
    reason: saved ? 'SAVED' : 'WRITE_FAILED',
    envelope: saved ? envelope : emptyEnvelope(false),
  };
}

export function saveCarcassRequestsList(requests, storage = getDefaultStorage()) {
  if (!hasCarcassStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  const safeList = Array.isArray(requests) ? requests : [];
  for (const item of safeList) {
    if (requestContainsProhibitedData(item)) {
      return { saved: false, reason: 'PROHIBITED_DATA_BLOCKED' };
    }
  }
  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    consent: true,
    updatedAt: new Date().toISOString(),
    requests: safeList,
  };
  const ok = safeStorageWrite(CARCASS_STORAGE_KEY, envelope, storage);
  return { saved: ok, reason: ok ? 'SAVED' : 'WRITE_FAILED' };
}

export function upsertCarcassRequestInStorage(request, storage = getDefaultStorage()) {
  if (!request || typeof request !== 'object') {
    return { saved: false, reason: 'INVALID_REQUEST' };
  }
  if (requestContainsProhibitedData(request)) {
    return { saved: false, reason: 'PROHIBITED_DATA_BLOCKED' };
  }
  if (!hasCarcassStorageConsent(storage)) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  const envelope = loadCarcassStorageEnvelope(storage);
  const idx = envelope.requests.findIndex((item) => item.id === request.id);
  const nextRequests =
    idx >= 0
      ? envelope.requests.map((item, i) => (i === idx ? request : item))
      : [request, ...envelope.requests];

  return saveCarcassRequestsList(nextRequests, storage);
}

export function deleteCarcassRequestFromStorage(requestId, storage = getDefaultStorage()) {
  if (!requestId || !hasCarcassStorageConsent(storage)) {
    return {
      deleted: false,
      reason: hasCarcassStorageConsent(storage) ? 'INVALID_ID' : 'CONSENT_REQUIRED',
      requests: [],
    };
  }
  const envelope = loadCarcassStorageEnvelope(storage);
  const nextRequests = envelope.requests.filter((item) => item.id !== requestId);
  const result = saveCarcassRequestsList(nextRequests, storage);
  return { deleted: result.saved, reason: result.reason, requests: nextRequests };
}

export function clearAllCarcassRequests(storage = getDefaultStorage()) {
  if (!storage) return false;
  try {
    storage.removeItem(CARCASS_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function withdrawCarcassStorageConsent(storage = getDefaultStorage()) {
  return clearAllCarcassRequests(storage);
}

export function exportCarcassRequestsJson(requests = []) {
  return JSON.stringify(
    {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      issueNumber: 3592,
      noLogin: true,
      publicPreciseLocationShared: false,
      requests: Array.isArray(requests) ? requests : [],
    },
    null,
    2
  );
}
