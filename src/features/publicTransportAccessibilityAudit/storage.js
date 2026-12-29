/**
 * @file storage.js
 * @description Offline-first localStorage persistence with automatic pre-save
 * redaction and safe in-memory fallback when browser storage is blocked (#7285).
 */

import { MAX_EVIDENCE_ITEMS, MAX_LOCAL_RECORDS, SCHEMA_VERSION } from './schema.js';
import {
  redactCivicNote,
  sanitizeEvidenceItemForStorage,
  sanitizeFollowUpForStorage,
} from './privacy.js';

export const STORAGE_KEY = 'chs_public_transport_accessibility_audit_v1';

let memoryFallback = null;

function getSafeStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probeKey = `${STORAGE_KEY}__probe`;
    window.localStorage.setItem(probeKey, '1');
    window.localStorage.removeItem(probeKey);
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getDefaultDraft() {
  return {
    jurisdictionId: 'delhi',
    assetType: 'station',
    barrierType: 'step_free_entrance_missing',
    operatorMode: 'metro_rail',
    severity: 'access_blocked',
    generalLocation: '',
    routeOrLine: '',
    observedDate: '2026-12-29',
    description: '',
    isSafetyHazard: false,
    hasImmediateTravelNeed: false,
    isSystemicBarrier: false,
  };
}

export function getDefaultWorkspaceState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    draft: getDefaultDraft(),
    evidenceItems: [],
    followUpEntries: [],
  };
}

export function loadWorkspaceState() {
  const defaults = getDefaultWorkspaceState();
  const storage = getSafeStorage();
  try {
    const raw = storage ? storage.getItem(STORAGE_KEY) : memoryFallback;
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const rawDraft = parsed.draft && typeof parsed.draft === 'object' ? parsed.draft : {};
    const draft = {
      jurisdictionId: typeof rawDraft.jurisdictionId === 'string' ? rawDraft.jurisdictionId : defaults.draft.jurisdictionId,
      assetType: typeof rawDraft.assetType === 'string' ? rawDraft.assetType : defaults.draft.assetType,
      barrierType: typeof rawDraft.barrierType === 'string' ? rawDraft.barrierType : defaults.draft.barrierType,
      operatorMode: typeof rawDraft.operatorMode === 'string' ? rawDraft.operatorMode : defaults.draft.operatorMode,
      severity: typeof rawDraft.severity === 'string' ? rawDraft.severity : defaults.draft.severity,
      generalLocation: redactCivicNote(rawDraft.generalLocation || '', { max: 160, multiline: false }),
      routeOrLine: redactCivicNote(rawDraft.routeOrLine || '', { max: 80, multiline: false }),
      observedDate: typeof rawDraft.observedDate === 'string' ? rawDraft.observedDate.slice(0, 10) : defaults.draft.observedDate,
      description: redactCivicNote(rawDraft.description || '', { max: 800, multiline: true }),
      isSafetyHazard: Boolean(rawDraft.isSafetyHazard),
      hasImmediateTravelNeed: Boolean(rawDraft.hasImmediateTravelNeed),
      isSystemicBarrier: Boolean(rawDraft.isSystemicBarrier),
    };

    const evidenceItems = Array.isArray(parsed.evidenceItems)
      ? parsed.evidenceItems.slice(0, MAX_EVIDENCE_ITEMS).map(sanitizeEvidenceItemForStorage)
      : [];

    const followUpEntries = Array.isArray(parsed.followUpEntries)
      ? parsed.followUpEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeFollowUpForStorage)
      : [];

    return {
      schemaVersion: SCHEMA_VERSION,
      draft,
      evidenceItems,
      followUpEntries,
    };
  } catch {
    return defaults;
  }
}

export function saveWorkspaceState(state) {
  const defaults = getDefaultWorkspaceState();
  const rawDraft = state?.draft && typeof state.draft === 'object' ? state.draft : defaults.draft;

  const safePayload = {
    schemaVersion: SCHEMA_VERSION,
    draft: {
      jurisdictionId: typeof rawDraft.jurisdictionId === 'string' ? rawDraft.jurisdictionId : defaults.draft.jurisdictionId,
      assetType: typeof rawDraft.assetType === 'string' ? rawDraft.assetType : defaults.draft.assetType,
      barrierType: typeof rawDraft.barrierType === 'string' ? rawDraft.barrierType : defaults.draft.barrierType,
      operatorMode: typeof rawDraft.operatorMode === 'string' ? rawDraft.operatorMode : defaults.draft.operatorMode,
      severity: typeof rawDraft.severity === 'string' ? rawDraft.severity : defaults.draft.severity,
      generalLocation: redactCivicNote(rawDraft.generalLocation || '', { max: 160, multiline: false }),
      routeOrLine: redactCivicNote(rawDraft.routeOrLine || '', { max: 80, multiline: false }),
      observedDate: typeof rawDraft.observedDate === 'string' ? rawDraft.observedDate.slice(0, 10) : defaults.draft.observedDate,
      description: redactCivicNote(rawDraft.description || '', { max: 800, multiline: true }),
      isSafetyHazard: Boolean(rawDraft.isSafetyHazard),
      hasImmediateTravelNeed: Boolean(rawDraft.hasImmediateTravelNeed),
      isSystemicBarrier: Boolean(rawDraft.isSystemicBarrier),
    },
    evidenceItems: Array.isArray(state?.evidenceItems)
      ? state.evidenceItems.slice(0, MAX_EVIDENCE_ITEMS).map(sanitizeEvidenceItemForStorage)
      : [],
    followUpEntries: Array.isArray(state?.followUpEntries)
      ? state.followUpEntries.slice(0, MAX_LOCAL_RECORDS).map(sanitizeFollowUpForStorage)
      : [],
  };

  const serialized = JSON.stringify(safePayload);
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.setItem(STORAGE_KEY, serialized);
      return { persisted: true, backend: 'localStorage' };
    } catch {
      memoryFallback = serialized;
      return { persisted: false, backend: 'memory' };
    }
  }
  memoryFallback = serialized;
  return { persisted: false, backend: 'memory' };
}

export function clearWorkspaceState() {
  memoryFallback = null;
  const storage = getSafeStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors in restricted environments.
    }
  }
}
