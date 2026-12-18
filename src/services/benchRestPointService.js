/**
 * src/services/benchRestPointService.js
 *
 * Domain logic, validation, privacy-by-design guards, verification freshness &
 * confidence scoring, user data correction/deletion, and ward-level accessibility
 * export for Issue #3610 (Municipal Public Bench and Rest-Point Accessibility Inventory).
 *
 * Privacy & Safety Invariants:
 * - Never lists private seating (rejects private/commercial/gated seating).
 * - Never collects or stores personal identity fields (name, phone, email, Aadhaar, PAN).
 * - Unknown or unverified metadata is explicitly labelled, never fabricated.
 * - Never fabricates fees, repair deadlines, contacts, or legal requirements.
 */

import {
  BENCH_OWNERSHIP_TYPES,
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  DISALLOWED_OWNERSHIP_TYPES,
  SEATING_CONDITIONS,
  SEED_PUBLIC_REST_POINTS,
  SHADE_STATUSES,
  STEP_FREE_OPTIONS,
} from '../data/benchRestPointSeed.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export const BENCH_USER_STORAGE_KEY = 'civic_bench_inventory_user_data_v1';

const VALID_OWNERSHIP_IDS = new Set(BENCH_OWNERSHIP_TYPES.map((item) => item.id));
const VALID_CONDITION_IDS = new Set(SEATING_CONDITIONS.map((item) => item.id));
const VALID_SHADE_IDS = new Set(SHADE_STATUSES.map((item) => item.id));
const VALID_STEP_FREE_IDS = new Set(STEP_FREE_OPTIONS.map((item) => item.id));
const VALID_DEFECT_CATEGORY_IDS = new Set(DEFECT_CATEGORIES.map((item) => item.id));
const VALID_DEFECT_SEVERITY_IDS = new Set(DEFECT_SEVERITIES.map((item) => item.id));

const PRIVATE_SEATING_PHRASES = [
  /\bprivate\s+(?:bench|seating|chair|chairs|cafe|shop|mall|patio|property|premises|courtyard)\b/i,
  /\bcustomers?\s+only\b/i,
  /\bpaid\s+seating\b/i,
  /\bgated\s+(?:residential|society|complex|colony)\b/i,
  /\bshopfront\s+seating\b/i,
  /\brestaurant\s+seating\b/i,
];

const SENSITIVE_PII_PATTERNS = [
  { label: 'Aadhaar-like number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, mask: '[REDACTED-ID]' },
  { label: 'PAN identifier', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, mask: '[REDACTED-PAN]' },
  { label: 'phone number', regex: /(?:\+91[\s-]?[6-9]\d{9}\b|\b[6-9]\d{9}\b)/g, mask: '[REDACTED-PHONE]' },
  { label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, mask: '[REDACTED-EMAIL]' },
  { label: 'bank/account number', regex: /\b\d{9,18}\b/g, mask: '[REDACTED-NUMBER]' },
];

const FORMULA_START = /^[\s]*[=+\-@]|^[\t\r]/;
const STALE_THRESHOLD_DAYS = 90;

export class BenchInventoryError extends Error {
  constructor(code, message, details = []) {
    super(message);
    this.name = 'BenchInventoryError';
    this.code = code;
    this.details = details;
  }
}

export function detectSensitivePII(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const hits = [];
  for (const rule of SENSITIVE_PII_PATTERNS) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(text)) {
      hits.push(rule.label);
    }
  }
  return hits;
}

export function redactSensitivePII(text) {
  if (typeof text !== 'string') return '';
  let out = sanitizePlainText(text, { max: 600, multiline: true });
  for (const rule of SENSITIVE_PII_PATTERNS) {
    rule.regex.lastIndex = 0;
    out = out.replace(rule.regex, rule.mask);
  }
  return out;
}

export function isPrivateSeatingRecord(record) {
  if (!record || typeof record !== 'object') return false;
  if (record.isPrivate === true) return true;
  const ownership = String(record.ownershipType || '').trim().toLowerCase();
  if (DISALLOWED_OWNERSHIP_TYPES.includes(ownership) || ownership.startsWith('private')) {
    return true;
  }
  const combinedText = [record.corridorName, record.landmark, record.notes, record.description]
    .filter((v) => typeof v === 'string')
    .join(' ');
  return PRIVATE_SEATING_PHRASES.some((pattern) => pattern.test(combinedText));
}

export function evaluateVerificationFreshness(verificationDate, referenceDate = new Date()) {
  if (!verificationDate || typeof verificationDate !== 'string' || !verificationDate.trim()) {
    return {
      status: 'unverified',
      ageDays: null,
      label: 'Unverified — no verification date recorded',
    };
  }
  const parsed = new Date(`${verificationDate.trim().slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return {
      status: 'unverified',
      ageDays: null,
      label: 'Unverified — invalid verification date',
    };
  }
  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const ageDays = Math.floor((refUtc - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return {
      status: 'unverified',
      ageDays,
      label: 'Unverified — verification date cannot be in the future',
    };
  }
  if (ageDays <= STALE_THRESHOLD_DAYS) {
    return {
      status: 'verified',
      ageDays,
      label: `Verified (${ageDays === 0 ? 'today' : `${ageDays} day${ageDays === 1 ? '' : 's'} ago`})`,
    };
  }
  return {
    status: 'stale',
    ageDays,
    label: `Stale verification (${ageDays} days old — re-verification needed)`,
  };
}

export function computeRestPointConfidence(record, referenceDate = new Date()) {
  const freshness = evaluateVerificationFreshness(record?.verificationDate, referenceDate);
  const officialUrl = safeHttpUrl(record?.officialSourceUrl || '');
  const hasAllCoreFields =
    record?.seatingCondition &&
    record.seatingCondition !== 'unknown' &&
    record?.shadeStatus &&
    record.shadeStatus !== 'unknown' &&
    record?.stepFreeApproach &&
    record.stepFreeApproach !== 'unknown';

  if (freshness.status === 'unverified' && !officialUrl) {
    if (record?.sourceOrigin === 'community' && hasAllCoreFields) {
      return {
        level: 'low',
        label: 'Low confidence — community observation awaiting official verification',
        freshness,
      };
    }
    return {
      level: 'unverified',
      label: 'Unverified — missing verification date and official source',
      freshness,
    };
  }

  if (freshness.status === 'verified' && officialUrl && hasAllCoreFields) {
    return {
      level: 'high',
      label: 'High confidence — official source and recent verification date',
      freshness,
    };
  }

  if (freshness.status === 'verified' && (officialUrl || hasAllCoreFields)) {
    return {
      level: 'medium',
      label: 'Medium confidence — verified recently with partial source/attribute coverage',
      freshness,
    };
  }

  if (freshness.status === 'stale') {
    return {
      level: 'low',
      label: 'Low confidence — verification is older than 90 days',
      freshness,
    };
  }

  return {
    level: 'unverified',
    label: 'Unverified — incomplete verification metadata',
    freshness,
  };
}

export function normalizeRestPoint(raw, referenceDate = new Date()) {
  const ownershipType = VALID_OWNERSHIP_IDS.has(raw.ownershipType)
    ? raw.ownershipType
    : 'public_municipal';
  const seatingCondition = VALID_CONDITION_IDS.has(raw.seatingCondition)
    ? raw.seatingCondition
    : 'unknown';
  const shadeStatus = VALID_SHADE_IDS.has(raw.shadeStatus) ? raw.shadeStatus : 'unknown';
  const stepFreeApproach = VALID_STEP_FREE_IDS.has(raw.stepFreeApproach)
    ? raw.stepFreeApproach
    : 'unknown';

  const officialSourceUrl = safeHttpUrl(raw.officialSourceUrl || '');
  const officialSourceLabel = sanitizePlainText(raw.officialSourceLabel || '', {
    max: 140,
    multiline: false,
  });

  const verificationDate =
    typeof raw.verificationDate === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw.verificationDate.trim())
      ? raw.verificationDate.trim().slice(0, 10)
      : null;

  const base = {
    id: sanitizePlainText(raw.id || `bench-${Date.now()}`, { max: 80, multiline: false }),
    corridorName: sanitizePlainText(raw.corridorName || '', { max: 140, multiline: false }),
    ward: sanitizePlainText(raw.ward || 'Unknown ward', { max: 80, multiline: false }),
    landmark: sanitizePlainText(raw.landmark || '', { max: 160, multiline: false }),
    jurisdiction:
      sanitizePlainText(raw.jurisdiction || '', { max: 140, multiline: false }) ||
      'Unknown / Unverified jurisdiction',
    ownershipType,
    seatingCondition,
    shadeStatus,
    stepFreeApproach,
    officialSourceLabel: officialSourceUrl
      ? officialSourceLabel || 'Recorded official source'
      : 'Unverified — no official source recorded',
    officialSourceUrl,
    verificationDate,
    isSampleData: Boolean(raw.isSampleData),
    sourceOrigin: raw.sourceOrigin === 'community' ? 'community' : 'municipal_seed',
    notes: redactSensitivePII(raw.notes || ''),
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };

  const confidence = computeRestPointConfidence(base, referenceDate);
  return {
    ...base,
    confidenceLevel: confidence.level,
    confidenceLabel: confidence.label,
    freshnessStatus: confidence.freshness.status,
    freshnessLabel: confidence.freshness.label,
  };
}

export function listPublicRestPoints(records = SEED_PUBLIC_REST_POINTS, referenceDate = new Date()) {
  if (!Array.isArray(records)) return [];
  return records
    .filter((record) => record && typeof record === 'object' && !isPrivateSeatingRecord(record))
    .map((record) => normalizeRestPoint(record, referenceDate));
}

export function validatePublicObservationInput(input, referenceDate = new Date()) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Observation payload must be an object.'] };
  }

  if (isPrivateSeatingRecord(input)) {
    errors.push(
      'Private seating cannot be listed. Only public municipal or civic-corridor seating is permitted.'
    );
  }

  if (input.ownershipType && !VALID_OWNERSHIP_IDS.has(input.ownershipType)) {
    errors.push('Select a valid public seating ownership type.');
  }

  const ward = sanitizePlainText(input.ward || '', { max: 80, multiline: false });
  if (!ward || ward.length < 2) {
    errors.push('Ward is required (at least 2 characters).');
  }

  const corridorName = sanitizePlainText(input.corridorName || '', { max: 140, multiline: false });
  if (!corridorName || corridorName.length < 4) {
    errors.push('Walking corridor name is required (at least 4 characters).');
  }

  const landmark = sanitizePlainText(input.landmark || '', { max: 160, multiline: false });
  if (!landmark || landmark.length < 4) {
    errors.push('Public landmark or footpath position is required (at least 4 characters).');
  }

  if (input.seatingCondition && !VALID_CONDITION_IDS.has(input.seatingCondition)) {
    errors.push('Invalid seating condition value.');
  }
  if (input.shadeStatus && !VALID_SHADE_IDS.has(input.shadeStatus)) {
    errors.push('Invalid shade status value.');
  }
  if (input.stepFreeApproach && !VALID_STEP_FREE_IDS.has(input.stepFreeApproach)) {
    errors.push('Invalid step-free approach value.');
  }

  if (input.officialSourceUrl && String(input.officialSourceUrl).trim()) {
    if (!safeHttpUrl(String(input.officialSourceUrl).trim())) {
      errors.push('Official source URL must be a valid http:// or https:// URL.');
    }
  }

  if (input.verificationDate && String(input.verificationDate).trim()) {
    const trimmed = String(input.verificationDate).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      errors.push('Verification date must use YYYY-MM-DD format.');
    } else {
      const freshness = evaluateVerificationFreshness(trimmed, referenceDate);
      if (freshness.ageDays !== null && freshness.ageDays < 0) {
        errors.push('Verification date cannot be in the future.');
      }
    }
  }

  const textFields = [ward, corridorName, landmark, input.jurisdiction, input.notes]
    .filter((v) => typeof v === 'string')
    .join(' ');
  const piiHits = detectSensitivePII(textFields);
  if (piiHits.length > 0) {
    errors.push(
      `Personal data (${piiHits.join(', ')}) is not permitted in public corridor records.`
    );
  }

  return { valid: errors.length === 0, errors };
}

export function validateDefectReportInput(input, availableRestPoints = []) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Defect report payload must be an object.'] };
  }

  const restPointId = sanitizePlainText(input.restPointId || '', { max: 80, multiline: false });
  if (!restPointId) {
    errors.push('Select a public bench or rest point to report a defect.');
  } else if (Array.isArray(availableRestPoints) && availableRestPoints.length > 0) {
    const match = availableRestPoints.find((rp) => rp.id === restPointId);
    if (!match) {
      errors.push('Selected rest point was not found in the public inventory.');
    } else if (isPrivateSeatingRecord(match)) {
      errors.push('Defect reports cannot be filed for private seating.');
    }
  }

  if (!VALID_DEFECT_CATEGORY_IDS.has(input.category)) {
    errors.push('Select a valid defect category.');
  }

  if (!VALID_DEFECT_SEVERITY_IDS.has(input.severity)) {
    errors.push('Select a valid defect severity.');
  }

  const description = sanitizePlainText(input.description || '', { max: 500, multiline: true });
  if (!description || description.length < 8) {
    errors.push('Defect description must be at least 8 characters.');
  }

  const piiHits = detectSensitivePII(description);
  if (piiHits.length > 0) {
    errors.push(
      `Remove personal data (${piiHits.join(', ')}) before submitting. Do not enter contact details.`
    );
  }

  return { valid: errors.length === 0, errors };
}

function defaultStorage() {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function readUserBenchData(storage = defaultStorage()) {
  const empty = { observations: [], defectReports: [] };
  if (!storage || typeof storage.getItem !== 'function') return empty;
  try {
    const raw = storage.getItem(BENCH_USER_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return empty;
    const observations = Array.isArray(parsed.observations)
      ? parsed.observations.filter((o) => !isPrivateSeatingRecord(o))
      : [];
    const defectReports = Array.isArray(parsed.defectReports) ? parsed.defectReports : [];
    return { observations, defectReports };
  } catch {
    return empty;
  }
}

export function writeUserBenchData(data, storage = defaultStorage()) {
  if (!storage || typeof storage.setItem !== 'function') return false;
  try {
    const safeObservations = (Array.isArray(data?.observations) ? data.observations : []).filter(
      (o) => !isPrivateSeatingRecord(o)
    );
    const safeDefects = Array.isArray(data?.defectReports) ? data.defectReports : [];
    storage.setItem(
      BENCH_USER_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        observations: safeObservations,
        defectReports: safeDefects,
      })
    );
    return true;
  } catch {
    throw new BenchInventoryError('STORAGE_WRITE_FAILED', 'Could not save local observation data.');
  }
}

export function createBenchInventoryStore({
  storage = defaultStorage(),
  seedRecords = SEED_PUBLIC_REST_POINTS,
  now = () => new Date(),
} = {}) {
  const getReferenceDate = () => {
    const val = now();
    return val instanceof Date ? val : new Date(val);
  };

  const listRestPoints = () => {
    const userData = readUserBenchData(storage);
    const combined = [...seedRecords, ...userData.observations];
    return listPublicRestPoints(combined, getReferenceDate());
  };

  const listDefectReports = () => {
    const userData = readUserBenchData(storage);
    return userData.defectReports.map((item) => ({ ...item }));
  };

  const listUserObservations = () => {
    const userData = readUserBenchData(storage);
    return listPublicRestPoints(userData.observations, getReferenceDate());
  };

  const addObservation = (input) => {
    const refDate = getReferenceDate();
    const validation = validatePublicObservationInput(input, refDate);
    if (!validation.valid) {
      const code = isPrivateSeatingRecord(input)
        ? 'PRIVATE_SEATING_NOT_ALLOWED'
        : 'VALIDATION_ERROR';
      throw new BenchInventoryError(code, validation.errors[0], validation.errors);
    }

    const userData = readUserBenchData(storage);
    const timestamp = refDate.toISOString();
    const record = normalizeRestPoint(
      {
        id: `bench-obs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        corridorName: input.corridorName,
        ward: input.ward,
        landmark: input.landmark,
        jurisdiction: input.jurisdiction || 'Unknown / Unverified jurisdiction',
        ownershipType: input.ownershipType || 'public_municipal',
        seatingCondition: input.seatingCondition || 'unknown',
        shadeStatus: input.shadeStatus || 'unknown',
        stepFreeApproach: input.stepFreeApproach || 'unknown',
        officialSourceLabel: input.officialSourceLabel || '',
        officialSourceUrl: input.officialSourceUrl || '',
        verificationDate: input.verificationDate || null,
        isSampleData: false,
        sourceOrigin: 'community',
        notes: input.notes || '',
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      refDate
    );

    userData.observations.push(record);
    writeUserBenchData(userData, storage);
    return record;
  };

  const updateObservation = (id, patch) => {
    const refDate = getReferenceDate();
    const userData = readUserBenchData(storage);
    const index = userData.observations.findIndex((obs) => obs.id === id);
    if (index === -1) {
      throw new BenchInventoryError(
        'NOT_FOUND',
        'Only locally stored user observations can be edited.'
      );
    }
    const merged = { ...userData.observations[index], ...patch };
    const validation = validatePublicObservationInput(merged, refDate);
    if (!validation.valid) {
      const code = isPrivateSeatingRecord(merged)
        ? 'PRIVATE_SEATING_NOT_ALLOWED'
        : 'VALIDATION_ERROR';
      throw new BenchInventoryError(code, validation.errors[0], validation.errors);
    }
    const updated = normalizeRestPoint(
      {
        ...merged,
        id,
        isSampleData: false,
        sourceOrigin: 'community',
        updatedAt: refDate.toISOString(),
      },
      refDate
    );
    userData.observations[index] = updated;
    writeUserBenchData(userData, storage);
    return updated;
  };

  const deleteObservation = (id) => {
    const userData = readUserBenchData(storage);
    const before = userData.observations.length;
    userData.observations = userData.observations.filter((obs) => obs.id !== id);
    if (userData.observations.length === before) {
      return false;
    }
    userData.defectReports = userData.defectReports.filter((rep) => rep.restPointId !== id);
    writeUserBenchData(userData, storage);
    return true;
  };

  const submitDefectReport = (input) => {
    const allPublic = listRestPoints();
    const validation = validateDefectReportInput(input, allPublic);
    if (!validation.valid) {
      throw new BenchInventoryError('VALIDATION_ERROR', validation.errors[0], validation.errors);
    }
    const target = allPublic.find((rp) => rp.id === input.restPointId);
    const refDate = getReferenceDate();
    const timestamp = refDate.toISOString();
    const report = {
      id: `defect-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      restPointId: target.id,
      ward: target.ward,
      corridorName: target.corridorName,
      category: input.category,
      severity: input.severity,
      observedCondition: VALID_CONDITION_IDS.has(input.observedCondition)
        ? input.observedCondition
        : 'unknown',
      observedShade: VALID_SHADE_IDS.has(input.observedShade) ? input.observedShade : 'unknown',
      observedStepFree: VALID_STEP_FREE_IDS.has(input.observedStepFree)
        ? input.observedStepFree
        : 'unknown',
      description: redactSensitivePII(input.description),
      status: 'reported_unverified',
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    const userData = readUserBenchData(storage);
    userData.defectReports.push(report);
    writeUserBenchData(userData, storage);
    return report;
  };

  const updateDefectReport = (id, patch) => {
    const userData = readUserBenchData(storage);
    const index = userData.defectReports.findIndex((rep) => rep.id === id);
    if (index === -1) {
      throw new BenchInventoryError('NOT_FOUND', 'Defect report not found in local storage.');
    }
    const merged = { ...userData.defectReports[index], ...patch };
    const validation = validateDefectReportInput(merged, listRestPoints());
    if (!validation.valid) {
      throw new BenchInventoryError('VALIDATION_ERROR', validation.errors[0], validation.errors);
    }
    const updated = {
      ...merged,
      id,
      observedCondition: VALID_CONDITION_IDS.has(merged.observedCondition)
        ? merged.observedCondition
        : 'unknown',
      observedShade: VALID_SHADE_IDS.has(merged.observedShade) ? merged.observedShade : 'unknown',
      observedStepFree: VALID_STEP_FREE_IDS.has(merged.observedStepFree)
        ? merged.observedStepFree
        : 'unknown',
      description: redactSensitivePII(merged.description),
      updatedAt: getReferenceDate().toISOString(),
    };
    userData.defectReports[index] = updated;
    writeUserBenchData(userData, storage);
    return updated;
  };

  const deleteDefectReport = (id) => {
    const userData = readUserBenchData(storage);
    const before = userData.defectReports.length;
    userData.defectReports = userData.defectReports.filter((rep) => rep.id !== id);
    if (userData.defectReports.length === before) return false;
    writeUserBenchData(userData, storage);
    return true;
  };

  const clearUserStoredData = () => {
    const userData = readUserBenchData(storage);
    const clearedObservations = userData.observations.length;
    const clearedDefectReports = userData.defectReports.length;
    if (storage && typeof storage.removeItem === 'function') {
      storage.removeItem(BENCH_USER_STORAGE_KEY);
    }
    return { clearedObservations, clearedDefectReports };
  };

  return {
    listRestPoints,
    listDefectReports,
    listUserObservations,
    addObservation,
    updateObservation,
    deleteObservation,
    submitDefectReport,
    updateDefectReport,
    deleteDefectReport,
    clearUserStoredData,
  };
}

export function filterRestPoints(restPoints, filters = {}) {
  const list = listPublicRestPoints(restPoints);
  const query = sanitizePlainText(filters.query || '', { max: 120, multiline: false }).toLowerCase();
  return list.filter((item) => {
    if (filters.ward && filters.ward !== 'all' && item.ward !== filters.ward) return false;
    if (filters.condition && filters.condition !== 'all' && item.seatingCondition !== filters.condition) {
      return false;
    }
    if (filters.shade && filters.shade !== 'all' && item.shadeStatus !== filters.shade) {
      return false;
    }
    if (filters.stepFree && filters.stepFree !== 'all' && item.stepFreeApproach !== filters.stepFree) {
      return false;
    }
    if (filters.confidence && filters.confidence !== 'all' && item.confidenceLevel !== filters.confidence) {
      return false;
    }
    if (query) {
      const hay = `${item.corridorName} ${item.ward} ${item.landmark} ${item.jurisdiction} ${item.notes}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });
}

export function buildWardAccessibilitySummary(restPoints = [], defectReports = []) {
  const publicPoints = listPublicRestPoints(restPoints);
  const safeReports = Array.isArray(defectReports) ? defectReports : [];
  const wardMap = new Map();

  for (const point of publicPoints) {
    const wardName = point.ward || 'Unknown ward';
    if (!wardMap.has(wardName)) {
      wardMap.set(wardName, {
        ward: wardName,
        jurisdictions: new Set(),
        totalPublicRestPoints: 0,
        conditionCounts: { good: 0, fair: 0, damaged: 0, missing: 0, unknown: 0 },
        shadedCount: 0,
        unshadedCount: 0,
        shadeUnknownCount: 0,
        stepFreeCount: 0,
        partialBarrierCount: 0,
        notStepFreeCount: 0,
        stepFreeUnknownCount: 0,
        verifiedCount: 0,
        staleCount: 0,
        unverifiedCount: 0,
        confidenceCounts: { high: 0, medium: 0, low: 0, unverified: 0 },
        openDefectReportCount: 0,
        latestVerificationDate: null,
      });
    }
    const row = wardMap.get(wardName);
    row.totalPublicRestPoints += 1;
    if (point.jurisdiction) row.jurisdictions.add(point.jurisdiction);
    row.conditionCounts[point.seatingCondition] =
      (row.conditionCounts[point.seatingCondition] || 0) + 1;

    if (point.shadeStatus === 'full_shade' || point.shadeStatus === 'partial_shade') {
      row.shadedCount += 1;
    } else if (point.shadeStatus === 'unshaded') {
      row.unshadedCount += 1;
    } else {
      row.shadeUnknownCount += 1;
    }

    if (point.stepFreeApproach === 'step_free') {
      row.stepFreeCount += 1;
    } else if (point.stepFreeApproach === 'partial_barrier') {
      row.partialBarrierCount += 1;
    } else if (point.stepFreeApproach === 'not_step_free') {
      row.notStepFreeCount += 1;
    } else {
      row.stepFreeUnknownCount += 1;
    }

    if (point.freshnessStatus === 'verified') row.verifiedCount += 1;
    else if (point.freshnessStatus === 'stale') row.staleCount += 1;
    else row.unverifiedCount += 1;

    row.confidenceCounts[point.confidenceLevel] =
      (row.confidenceCounts[point.confidenceLevel] || 0) + 1;

    if (
      point.verificationDate &&
      (!row.latestVerificationDate || point.verificationDate > row.latestVerificationDate)
    ) {
      row.latestVerificationDate = point.verificationDate;
    }
  }

  for (const report of safeReports) {
    const matchingPoint = publicPoints.find((rp) => rp.id === report.restPointId);
    const wardName = matchingPoint?.ward || report.ward || 'Unknown ward';
    if (wardMap.has(wardName)) {
      wardMap.get(wardName).openDefectReportCount += 1;
    }
  }

  return Array.from(wardMap.values())
    .map((entry) => {
      const jurisdictions = Array.from(entry.jurisdictions);
      return {
        ward: entry.ward,
        jurisdiction:
          jurisdictions.length === 1
            ? jurisdictions[0]
            : jurisdictions.length > 1
              ? 'Multiple municipal authorities'
              : 'Unknown / Unverified jurisdiction',
        totalPublicRestPoints: entry.totalPublicRestPoints,
        conditionCounts: entry.conditionCounts,
        shadedCount: entry.shadedCount,
        unshadedCount: entry.unshadedCount,
        shadeUnknownCount: entry.shadeUnknownCount,
        stepFreeCount: entry.stepFreeCount,
        partialBarrierCount: entry.partialBarrierCount,
        notStepFreeCount: entry.notStepFreeCount,
        stepFreeUnknownCount: entry.stepFreeUnknownCount,
        verifiedCount: entry.verifiedCount,
        staleCount: entry.staleCount,
        unverifiedCount: entry.unverifiedCount,
        confidenceCounts: entry.confidenceCounts,
        openDefectReportCount: entry.openDefectReportCount,
        latestVerificationDate: entry.latestVerificationDate || 'Unverified',
      };
    })
    .sort((a, b) => a.ward.localeCompare(b.ward));
}

function escapeCsvCell(value) {
  let text = value === null || value === undefined ? '' : String(value);
  if (typeof value === 'string' && FORMULA_START.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export function exportWardObservationsJson(
  restPoints,
  defectReports = [],
  { wardFilter = 'all', generatedAt = new Date().toISOString() } = {}
) {
  const filteredPoints = filterRestPoints(restPoints, { ward: wardFilter });
  const wards = buildWardAccessibilitySummary(filteredPoints, defectReports);
  return JSON.stringify(
    {
      schemaVersion: '1.0',
      generatedAt,
      scope: 'public_municipal_corridor_seating_only',
      excludesPrivateSeating: true,
      containsPersonalData: false,
      wardFilter,
      wards,
      publicRestPoints: filteredPoints.map((rp) => ({
        id: rp.id,
        ward: rp.ward,
        corridorName: rp.corridorName,
        landmark: rp.landmark,
        jurisdiction: rp.jurisdiction,
        ownershipType: rp.ownershipType,
        seatingCondition: rp.seatingCondition,
        shadeStatus: rp.shadeStatus,
        stepFreeApproach: rp.stepFreeApproach,
        verificationDate: rp.verificationDate || 'Unverified',
        confidenceLevel: rp.confidenceLevel,
        officialSourceUrl: rp.officialSourceUrl || null,
        isSampleData: rp.isSampleData,
      })),
    },
    null,
    2
  );
}

export function exportWardObservationsCsv(
  restPoints,
  defectReports = [],
  { wardFilter = 'all' } = {}
) {
  const filteredPoints = filterRestPoints(restPoints, { ward: wardFilter });
  const wards = buildWardAccessibilitySummary(filteredPoints, defectReports);
  const headers = [
    'ward',
    'jurisdiction',
    'total_public_rest_points',
    'good_condition',
    'fair_condition',
    'damaged_or_missing',
    'unknown_condition',
    'shaded_points',
    'unshaded_points',
    'shade_unknown_points',
    'step_free_points',
    'partial_barrier_points',
    'not_step_free_points',
    'step_free_unknown_points',
    'verified_points',
    'stale_points',
    'unverified_points',
    'open_defect_reports',
    'latest_verification_date',
  ];
  const rows = [headers];
  for (const w of wards) {
    rows.push([
      w.ward,
      w.jurisdiction,
      w.totalPublicRestPoints,
      w.conditionCounts.good,
      w.conditionCounts.fair,
      w.conditionCounts.damaged + w.conditionCounts.missing,
      w.conditionCounts.unknown,
      w.shadedCount,
      w.unshadedCount,
      w.shadeUnknownCount,
      w.stepFreeCount,
      w.partialBarrierCount,
      w.notStepFreeCount,
      w.stepFreeUnknownCount,
      w.verifiedCount,
      w.staleCount,
      w.unverifiedCount,
      w.openDefectReportCount,
      w.latestVerificationDate,
    ]);
  }
  return `${rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n')}\r\n`;
}
