/**
 * Consent-gated local draft storage for Municipal ABC Programme Coverage Map.
 *
 * Enforces:
 * - Allowlisted storage key `chs_abc_coverage_map_v1` via sensitiveStorageGuardService
 * - Explicit user consent before persisting any drafts or checklist state
 * - Account-scoped isolation (anonymous vs signed-in opaque scope id)
 * - Automatic PII & exact GPS coordinate refusal before writing to localStorage
 * - Clean draft recovery, immediate clear, and full purge on consent withdrawal
 */

import { safeStorageWrite, inspectStorageWrite } from './sensitiveStorageGuardService.js';
import {
  detectSensitiveData,
  redactSensitiveText,
  USER_NOTE_LABEL,
} from './abcCoverageMapService.js';

export const STORAGE_KEY = 'chs_abc_coverage_map_v1';
export const STORAGE_SCHEMA_VERSION = '1.0.0';

function getStorage(storageArg) {
  if (storageArg) return storageArg;
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  return null;
}

function normalizeScope(accountScope) {
  const cleaned = String(accountScope || 'local-device')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 48);
  return cleaned || 'local-device';
}

function readEnvelope(storage) {
  if (!storage) return { schemaVersion: STORAGE_SCHEMA_VERSION, consentGranted: false, scopes: {} };
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { schemaVersion: STORAGE_SCHEMA_VERSION, consentGranted: false, scopes: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { schemaVersion: STORAGE_SCHEMA_VERSION, consentGranted: false, scopes: {} };
    }
    return {
      schemaVersion: STORAGE_SCHEMA_VERSION,
      consentGranted: Boolean(parsed.consentGranted),
      scopes: parsed.scopes && typeof parsed.scopes === 'object' ? parsed.scopes : {},
    };
  } catch {
    return { schemaVersion: STORAGE_SCHEMA_VERSION, consentGranted: false, scopes: {} };
  }
}

export function createEmptyDraft() {
  return {
    checkedIds: [],
    selectedJurisdiction: 'all',
    selectedZoneId: 'all',
    selectedLocalityLabel: '',
    userNotes: [],
    lowBandwidth: false,
    updatedAt: null,
  };
}

export function loadDraftState(accountScope = 'local-device', storageArg) {
  const storage = getStorage(storageArg);
  const envelope = readEnvelope(storage);
  const scope = normalizeScope(accountScope);
  const scoped = envelope.scopes[scope];
  return {
    consentGranted: envelope.consentGranted,
    draft: scoped
      ? {
          checkedIds: Array.isArray(scoped.checkedIds) ? scoped.checkedIds : [],
          selectedJurisdiction: typeof scoped.selectedJurisdiction === 'string' ? scoped.selectedJurisdiction : 'all',
          selectedZoneId: typeof scoped.selectedZoneId === 'string' ? scoped.selectedZoneId : 'all',
          selectedLocalityLabel: redactSensitiveText(scoped.selectedLocalityLabel || '', 60),
          userNotes: Array.isArray(scoped.userNotes)
            ? scoped.userNotes.map((n) => ({
                id: String(n.id || ''),
                text: redactSensitiveText(n.text || '', 500),
                category: String(n.category || 'observation'),
                createdAt: String(n.createdAt || ''),
                label: USER_NOTE_LABEL,
              }))
            : [],
          lowBandwidth: Boolean(scoped.lowBandwidth),
          updatedAt: scoped.updatedAt || null,
        }
      : createEmptyDraft(),
  };
}

export function saveDraftState({ consentGranted, draft, accountScope = 'local-device' }, storageArg) {
  const storage = getStorage(storageArg);
  if (!consentGranted) {
    return { saved: false, reason: 'CONSENT_REQUIRED' };
  }
  if (!storage) {
    return { saved: false, reason: 'STORAGE_UNAVAILABLE' };
  }

  const piiCheck = detectSensitiveData({
    selectedLocalityLabel: draft?.selectedLocalityLabel || '',
    userNotes: (draft?.userNotes || []).map((n) => n.text),
  });
  if (piiCheck.hasSensitiveData) {
    return {
      saved: false,
      reason: 'SENSITIVE_DATA_BLOCKED',
      matches: piiCheck.matches,
    };
  }

  const envelope = readEnvelope(storage);
  const scope = normalizeScope(accountScope);
  const sanitizedDraft = {
    checkedIds: Array.isArray(draft?.checkedIds) ? [...new Set(draft.checkedIds)] : [],
    selectedJurisdiction: typeof draft?.selectedJurisdiction === 'string' ? draft.selectedJurisdiction : 'all',
    selectedZoneId: typeof draft?.selectedZoneId === 'string' ? draft.selectedZoneId : 'all',
    selectedLocalityLabel: redactSensitiveText(draft?.selectedLocalityLabel || '', 60),
    userNotes: Array.isArray(draft?.userNotes)
      ? draft.userNotes.slice(0, 50).map((n) => ({
          id: String(n.id || ''),
          text: redactSensitiveText(n.text || '', 500),
          category: String(n.category || 'observation'),
          createdAt: String(n.createdAt || ''),
          label: USER_NOTE_LABEL,
        }))
      : [],
    lowBandwidth: Boolean(draft?.lowBandwidth),
    updatedAt: new Date().toISOString(),
  };

  const nextEnvelope = {
    schemaVersion: STORAGE_SCHEMA_VERSION,
    consentGranted: true,
    scopes: {
      ...envelope.scopes,
      [scope]: sanitizedDraft,
    },
  };

  const inspection = inspectStorageWrite(STORAGE_KEY, nextEnvelope, 'localStorage');
  if (!inspection.allowed) {
    return {
      saved: false,
      reason: inspection.violationType || 'GUARD_REJECTED',
      patternMatched: inspection.patternMatched || null,
    };
  }

  const ok = safeStorageWrite(STORAGE_KEY, nextEnvelope, storage);
  return ok
    ? { saved: true, updatedAt: sanitizedDraft.updatedAt, draft: sanitizedDraft }
    : { saved: false, reason: 'STORAGE_WRITE_FAILED' };
}

export function clearScopedDraft(accountScope = 'local-device', storageArg) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  const envelope = readEnvelope(storage);
  const scope = normalizeScope(accountScope);
  if (!envelope.scopes[scope]) return true;
  const nextScopes = { ...envelope.scopes };
  delete nextScopes[scope];
  return safeStorageWrite(STORAGE_KEY, { ...envelope, scopes: nextScopes }, storage);
}

export function purgeAllOnConsentWithdrawal(storageArg) {
  const storage = getStorage(storageArg);
  if (!storage) return false;
  try {
    storage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}

export function exportRedactedDraftJson(draft = {}) {
  const payload = {
    exportType: 'municipal_abc_coverage_map_private_draft',
    schemaVersion: STORAGE_SCHEMA_VERSION,
    officialStatus: false,
    notice: 'USER-ENTERED NOTES AND CHECKLIST ONLY — NOT AN OFFICIAL MUNICIPAL RECORD OR COMPLAINT RECEIPT',
    exportedAt: new Date().toISOString(),
    selectedJurisdiction: draft.selectedJurisdiction || 'all',
    selectedZoneId: draft.selectedZoneId || 'all',
    selectedLocalityLabel: redactSensitiveText(draft.selectedLocalityLabel || '', 60),
    checkedIds: Array.isArray(draft.checkedIds) ? draft.checkedIds : [],
    userNotes: Array.isArray(draft.userNotes)
      ? draft.userNotes.map((n) => ({
          category: String(n.category || 'observation'),
          createdAt: String(n.createdAt || ''),
          label: USER_NOTE_LABEL,
          text: redactSensitiveText(n.text || '', 500),
        }))
      : [],
  };
  return JSON.stringify(payload, null, 2);
}
