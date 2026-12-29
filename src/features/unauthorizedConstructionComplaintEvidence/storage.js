/**
 * @file storage.js
 * @description Versioned, privacy-safe browser localStorage persistence with
 * corrupt-payload recovery and SSR/private-mode memory fallback.
 * Stores metadata and redacted notes ONLY — never raw image bytes or sensitive PII.
 */

import {
  RECORD_PROVENANCE_TYPES,
  SCHEMA_VERSION,
  validateComplaintEntrySchema,
} from './schema.js';
import {
  inspectEvidenceFileMeta,
  redactSensitiveText,
  sanitizePlainLine,
} from './privacy.js';

export const STORAGE_KEY = 'chs.unauthorized_construction_complaint_evidence.v1';

let memoryFallback = null;

function createDefaultState() {
  return {
    schemaVersion: SCHEMA_VERSION,
    entries: [],
    checkedEvidence: [],
    savedAt: null,
  };
}

function getStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

function sanitizeEvidenceMeta(rawList) {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .slice(0, 10)
    .map((item) => {
      const check = inspectEvidenceFileMeta(item);
      if (!check.valid) return null;
      return {
        id: sanitizePlainLine(item.id, 40) || 'ev-meta',
        category: sanitizePlainLine(item.category, 32) || 'exterior_photo',
        name: check.sanitizedName,
        mimeType: check.mimeType,
        sizeBytes: check.sizeBytes,
        note: redactSensitiveText(sanitizePlainLine(item.note, 200)).sanitized,
      };
    })
    .filter(Boolean);
}

function sanitizeStoredEntry(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = {
    id: sanitizePlainLine(raw.id, 64),
    maskedRef: sanitizePlainLine(raw.maskedRef, 40).toUpperCase(),
    stateCode: sanitizePlainLine(raw.stateCode, 8).toUpperCase(),
    districtLabel: redactSensitiveText(sanitizePlainLine(raw.districtLabel, 100)).sanitized,
    areaGovernanceType:
      sanitizePlainLine(raw.areaGovernanceType, 40) || 'municipal_corporation',
    issueTypeId: sanitizePlainLine(raw.issueTypeId, 48),
    sanctionCertainty: sanitizePlainLine(raw.sanctionCertainty, 40),
    stageId: sanitizePlainLine(raw.stageId, 40) || 'observation_logged',
    observedDate: sanitizePlainLine(raw.observedDate, 10),
    submittedDate: sanitizePlainLine(raw.submittedDate, 10),
    followUpDueDate: sanitizePlainLine(raw.followUpDueDate, 10),
    publicLocationLabel: redactSensitiveText(
      sanitizePlainLine(raw.publicLocationLabel, 140),
    ).sanitized,
    approxCoords: sanitizePlainLine(raw.approxCoords, 32),
    officialChannelUsed: redactSensitiveText(
      sanitizePlainLine(raw.officialChannelUsed, 120),
    ).sanitized,
    acknowledgementRef: sanitizePlainLine(raw.acknowledgementRef, 40).toUpperCase(),
    observationNotes: redactSensitiveText(
      sanitizePlainLine(raw.observationNotes, 900),
    ).sanitized,
    evidenceMeta: sanitizeEvidenceMeta(raw.evidenceMeta),
    provenance:
      raw.provenance === RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        ? RECORD_PROVENANCE_TYPES.ILLUSTRATIVE_SAMPLE
        : RECORD_PROVENANCE_TYPES.USER_ENTERED,
    isIllustrativeSample: Boolean(raw.isIllustrativeSample),
    officiallyConfirmed: false,
    violationDeclared: false,
  };
  return validateComplaintEntrySchema(candidate).valid ? candidate : null;
}

function normalizeState(parsed) {
  if (!parsed || typeof parsed !== 'object') return createDefaultState();
  const entries = Array.isArray(parsed.entries)
    ? parsed.entries.map(sanitizeStoredEntry).filter(Boolean).slice(0, 100)
    : [];
  const checkedEvidence = Array.isArray(parsed.checkedEvidence)
    ? [
        ...new Set(
          parsed.checkedEvidence
            .map((id) => sanitizePlainLine(id, 64))
            .filter(Boolean),
        ),
      ]
    : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    entries,
    checkedEvidence,
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
  };
}

export function loadWorkflowState() {
  const storage = getStorage();
  if (!storage) {
    return memoryFallback ? normalizeState(memoryFallback) : createDefaultState();
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    return normalizeState(parsed);
  } catch {
    return createDefaultState();
  }
}

export function saveWorkflowState(nextState) {
  const normalized = normalizeState({
    ...nextState,
    savedAt: new Date().toISOString(),
  });
  const storage = getStorage();
  if (!storage) {
    memoryFallback = normalized;
    return { state: normalized, mode: 'memory', persisted: false };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return { state: normalized, mode: 'localStorage', persisted: true };
  } catch {
    memoryFallback = normalized;
    return { state: normalized, mode: 'memory', persisted: false };
  }
}

export function clearWorkflowState() {
  memoryFallback = null;
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors in restricted browsers.
    }
  }
  return createDefaultState();
}
