import { isOfficialSource } from './correctionBannerService.js';
import { formatVerificationDate } from './sourceVerificationService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { redactPersonalData, redactSecrets } from '../utils/dataMinimization.js';
import {
  COLLECTION_OPTION_TYPES,
  DEVICE_CATEGORIES,
  REPORT_TYPES,
} from '../data/ewasteCollectionPoints.js';

export const STALE_CHECK_DAYS = 180;
export const AGING_CHECK_DAYS = 90;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i;
const PHONE_OR_IMEI_RE = /(?:\d[\s-]?){10,}/;
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/i;

const VALID_OPTION_TYPES = new Set(COLLECTION_OPTION_TYPES.map((item) => item.id));
const VALID_CATEGORIES = new Set(DEVICE_CATEGORIES.map((item) => item.id));
const VALID_REPORT_TYPES = new Set(REPORT_TYPES.map((item) => item.id));

const clean = (value, max = 300) => sanitizePlainText(value ?? '', { max, multiline: false });
const cleanMultiline = (value, max = 600) => sanitizePlainText(value ?? '', { max, multiline: true });

/**
 * Parses a strict YYYY-MM-DD calendar date into UTC midnight ms, or NaN if invalid.
 */
export function parseStrictIsoDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value.trim())) return Number.NaN;
  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return Number.NaN;
  if (parsed.toISOString().slice(0, 10) !== trimmed) return Number.NaN;
  return parsed.getTime();
}

function toUtcDayMs(referenceDate) {
  const date = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(date.getTime())) return Date.parse(new Date().toISOString().slice(0, 10) + 'T00:00:00Z');
  return Date.parse(`${date.toISOString().slice(0, 10)}T00:00:00Z`);
}

/**
 * Evaluates how fresh a collection point's lastChecked date is.
 */
export function evaluateLastCheckedFreshness(lastChecked, referenceDate = new Date()) {
  const checkedMs = parseStrictIsoDate(lastChecked);
  if (Number.isNaN(checkedMs)) {
    return {
      status: 'unknown',
      ageDays: null,
      needsRecheck: true,
      isInvalidDate: true,
      formattedDate: null,
      label: 'Last-checked date missing or invalid',
    };
  }

  const refMs = toUtcDayMs(referenceDate);
  const ageDays = Math.floor((refMs - checkedMs) / (1000 * 60 * 60 * 24));
  const formattedDate = formatVerificationDate(lastChecked) || lastChecked;

  if (ageDays < 0) {
    return {
      status: 'future-dated',
      ageDays,
      needsRecheck: true,
      isInvalidDate: true,
      formattedDate,
      label: 'Future-dated verification (invalid)',
    };
  }
  if (ageDays <= AGING_CHECK_DAYS) {
    return {
      status: 'fresh',
      ageDays,
      needsRecheck: false,
      isInvalidDate: false,
      formattedDate,
      label: 'Recently checked',
    };
  }
  if (ageDays <= STALE_CHECK_DAYS) {
    return {
      status: 'aging',
      ageDays,
      needsRecheck: false,
      isInvalidDate: false,
      formattedDate,
      label: 'Check recommended soon',
    };
  }
  return {
    status: 'stale',
    ageDays,
    needsRecheck: true,
    isInvalidDate: false,
    formattedDate,
    label: `Stale (${ageDays} days since last check)`,
  };
}

/**
 * Detects phone numbers, 10+ digit IDs/IMEIs/Aadhaar, PAN, emails, or secret tokens.
 */
export function containsSensitiveIdentifier(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  return (
    EMAIL_RE.test(value) ||
    PHONE_OR_IMEI_RE.test(value) ||
    PAN_RE.test(value) ||
    redactPersonalData(value) !== value ||
    redactSecrets(value) !== value
  );
}

/**
 * Validates a collection point / take-back record and enforces that NO entry
 * can be described as authorised without verifiable official source + evidence.
 */
export function validateCollectionPoint(raw, referenceDate = new Date()) {
  if (!raw || typeof raw !== 'object') {
    return { ok: false, structuralErrors: ['Collection point entry must be an object.'], unverifiedReasons: [] };
  }

  const structuralErrors = [];
  const id = clean(raw.id, 80);
  const name = clean(raw.name, 160);
  const optionType = clean(raw.optionType, 40);
  const city = clean(raw.city, 120);

  if (!id) structuralErrors.push('Missing collection point identifier.');
  if (!name) structuralErrors.push('Missing collection point name.');
  if (!VALID_OPTION_TYPES.has(optionType)) structuralErrors.push('Unsupported collection option type.');
  if (!city) structuralErrors.push('Missing city or region.');

  const sourceName = clean(raw.sourceName, 160);
  const safeUrl = safeHttpUrl(raw.sourceUrl);
  const officialSource = Boolean(safeUrl) && isOfficialSource(safeUrl);
  const freshness = evaluateLastCheckedFreshness(raw.lastChecked, referenceDate);
  const evidenceReference = clean(raw.evidenceReference, 200);
  const evidenceType = clean(raw.evidenceType, 80);
  const evidenceVerified = raw.evidenceVerified === true;

  const unverifiedReasons = [];
  if (!sourceName || !safeUrl) {
    unverifiedReasons.push('Missing valid source name or HTTPS URL.');
  } else if (!officialSource) {
    unverifiedReasons.push('Source URL is not on an official .gov.in or .nic.in domain.');
  }
  if (!evidenceReference || evidenceReference.length < 6 || !evidenceType) {
    unverifiedReasons.push('Missing authorisation evidence reference or evidence type.');
  }
  if (!evidenceVerified) {
    unverifiedReasons.push('Authorisation evidence has not been verified.');
  }
  if (freshness.isInvalidDate) {
    unverifiedReasons.push('Missing or invalid last-checked date.');
  }

  const isAuthorised = structuralErrors.length === 0 && unverifiedReasons.length === 0;

  return {
    ok: structuralErrors.length === 0,
    isAuthorised,
    authorisationStatus: isAuthorised ? 'authorised' : 'unverified',
    structuralErrors,
    unverifiedReasons,
    freshness,
    safeUrl,
    officialSource,
  };
}

/**
 * Classifies directory records into authorised (evidence-backed), unverified, and rejected.
 */
export function buildCollectionDirectory(entries = [], referenceDate = new Date()) {
  const list = Array.isArray(entries) ? entries : [];
  const authorised = [];
  const unverified = [];
  const rejected = [];

  for (const raw of list) {
    const check = validateCollectionPoint(raw, referenceDate);
    if (!check.ok) {
      rejected.push({ raw, errors: check.structuralErrors });
      continue;
    }

    const categories = Array.isArray(raw.acceptedCategories)
      ? raw.acceptedCategories.filter((cat) => VALID_CATEGORIES.has(cat))
      : [];

    const normalized = {
      id: clean(raw.id, 80),
      name: clean(raw.name, 160),
      optionType: clean(raw.optionType, 40),
      city: clean(raw.city, 120),
      area: clean(raw.area, 120),
      accessNote: clean(raw.accessNote, 300),
      acceptedCategories: categories,
      hours: clean(raw.hours, 160) || 'Confirm timings with official source',
      sourceName: clean(raw.sourceName, 160) || 'Source not specified',
      sourceUrl: check.safeUrl,
      lastChecked: clean(raw.lastChecked, 20),
      formattedLastChecked: check.freshness.formattedDate || 'Not verified',
      freshness: check.freshness,
      evidenceReference: check.isAuthorised ? clean(raw.evidenceReference, 200) : '',
      evidenceType: check.isAuthorised ? clean(raw.evidenceType, 80) : '',
      isAuthorised: check.isAuthorised,
      authorisationStatus: check.authorisationStatus,
      authorisationLabel: check.isAuthorised
        ? 'Authorised (evidence verified)'
        : 'Unverified (no verified authorisation evidence)',
      unverifiedReasons: check.unverifiedReasons,
      claimedWithoutEvidence: Boolean(raw.claimedAuthorised) && !check.isAuthorised,
    };

    if (normalized.isAuthorised) {
      authorised.push(normalized);
    } else {
      unverified.push(normalized);
    }
  }

  const allValid = [...authorised, ...unverified];
  const staleCount = allValid.filter((item) => item.freshness.needsRecheck).length;

  return {
    authorised,
    unverified,
    allValid,
    rejected,
    staleCount,
    counts: {
      totalValid: allValid.length,
      authorised: authorised.length,
      unverified: unverified.length,
      rejected: rejected.length,
      stale: staleCount,
    },
  };
}

/**
 * Filters normalized collection points by search query, option type, category, and evidence flag.
 */
export function filterCollectionPoints(points = [], criteria = {}) {
  const list = Array.isArray(points) ? points : [];
  const query = clean(criteria.query || '', 100).toLowerCase();
  const optionType = clean(criteria.optionType || 'all', 40);
  const category = clean(criteria.category || 'all', 40);
  const authorisedOnly = Boolean(criteria.authorisedOnly);

  return list.filter((point) => {
    if (authorisedOnly && !point.isAuthorised) return false;
    if (optionType && optionType !== 'all' && point.optionType !== optionType) return false;
    if (category && category !== 'all' && !point.acceptedCategories.includes(category)) return false;
    if (query) {
      const haystack = [
        point.name,
        point.city,
        point.area,
        point.sourceName,
        point.accessNote,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Validates optional handover receipt inputs and rejects PII, IMEI/10+ digit numbers, or device content uploads.
 */
export function validateReceiptRecord(input = {}, referenceDate = new Date()) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Receipt payload must be an object.'] };
  }

  if (input.files || input.fileData || input.deviceContents) {
    errors.push('Do not attach or upload device contents or personal files.');
  }

  const collectionPointName = clean(input.collectionPointName, 140);
  const handoverDate = clean(input.handoverDate, 20);
  const deviceCategory = clean(input.deviceCategory, 40);
  const itemCountNum = Number(input.itemCount);
  const receiptRef = clean(input.receiptRef, 40);
  const notes = cleanMultiline(input.notes, 240);

  if (!collectionPointName || collectionPointName.length < 3) {
    errors.push('Enter the collection point or take-back channel name (at least 3 characters).');
  }

  const parsedMs = parseStrictIsoDate(handoverDate);
  if (Number.isNaN(parsedMs)) {
    errors.push('Give a valid handover date (YYYY-MM-DD).');
  } else if (parsedMs > toUtcDayMs(referenceDate)) {
    errors.push('Handover date cannot be in the future.');
  }

  if (!VALID_CATEGORIES.has(deviceCategory)) {
    errors.push('Choose a valid device category.');
  }

  if (!Number.isInteger(itemCountNum) || itemCountNum < 1 || itemCountNum > 50) {
    errors.push('Item count must be a whole number between 1 and 50.');
  }

  if (
    containsSensitiveIdentifier(collectionPointName) ||
    containsSensitiveIdentifier(receiptRef) ||
    containsSensitiveIdentifier(notes)
  ) {
    errors.push('Remove personal phone numbers, email addresses, Aadhaar/PAN, or 10+ digit serial/IMEI numbers.');
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

/**
 * Builds an optional in-memory handover receipt record and printable summary text.
 */
export function buildHandoverReceipt(input = {}, referenceDate = new Date()) {
  const validation = validateReceiptRecord(input, referenceDate);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors, receipt: null, text: '' };
  }

  const categoryLabel =
    DEVICE_CATEGORIES.find((cat) => cat.id === input.deviceCategory)?.label || input.deviceCategory;

  const receipt = {
    collectionPointName: clean(input.collectionPointName, 140),
    handoverDate: clean(input.handoverDate, 20),
    deviceCategory: clean(input.deviceCategory, 40),
    deviceCategoryLabel: categoryLabel,
    itemCount: Number(input.itemCount),
    receiptRef: clean(input.receiptRef, 40) || 'Not provided',
    notes: cleanMultiline(input.notes, 240),
    wipeConfirmed: Boolean(input.wipeConfirmed),
  };

  const lines = [
    'E-Waste Safe Handover Receipt Record (Personal Copy)',
    `Collection Point / Channel: ${receipt.collectionPointName}`,
    `Handover Date: ${receipt.handoverDate}`,
    `Device Category: ${receipt.deviceCategoryLabel}`,
    `Item Count: ${receipt.itemCount}`,
    `Collector Receipt / Token Ref: ${receipt.receiptRef}`,
    `Data Wipe & Removal Confirmed: ${receipt.wipeConfirmed ? 'Yes' : 'Not marked'}`,
  ];
  if (receipt.notes) lines.push(`Notes: ${receipt.notes}`);
  lines.push('Privacy Boundary: Stored in browser memory only. No device contents, IMEI, or ID numbers included.');

  return {
    ok: true,
    errors: [],
    receipt,
    text: lines.join('\n'),
  };
}

/**
 * Validates a report draft for unverified dumping or misleading authorisation claims.
 */
export function validateIncidentReport(input = {}, referenceDate = new Date()) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Report payload must be an object.'] };
  }

  if (input.files || input.fileData || input.deviceContents) {
    errors.push('Do not attach or upload device contents or personal files.');
  }

  const reportType = clean(input.reportType, 40);
  const area = clean(input.area, 120);
  const observedDate = clean(input.observedDate, 20);
  const pointName = clean(input.pointName, 140);
  const claimedSource = clean(input.claimedSource, 160);
  const description = cleanMultiline(input.description, 400);

  if (!VALID_REPORT_TYPES.has(reportType)) {
    errors.push('Choose what kind of issue you are reporting.');
  }
  if (!area || area.length < 3) {
    errors.push('Name the ward, locality, or city where this was observed.');
  }

  const parsedMs = parseStrictIsoDate(observedDate);
  if (Number.isNaN(parsedMs)) {
    errors.push('Give a valid observation date (YYYY-MM-DD).');
  } else if (parsedMs > toUtcDayMs(referenceDate)) {
    errors.push('Observation date cannot be in the future.');
  }

  if (!description || description.length < 10) {
    errors.push('Describe what was observed in at least 10 characters.');
  }

  if (
    containsSensitiveIdentifier(area) ||
    containsSensitiveIdentifier(pointName) ||
    containsSensitiveIdentifier(claimedSource) ||
    containsSensitiveIdentifier(description)
  ) {
    errors.push('Remove phone numbers, email addresses, Aadhaar/PAN, or 10+ digit identifiers before preparing the report.');
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}

/**
 * Prepares a plain-text report draft in page memory for the resident to copy and send
 * to an official municipal, SPCB, CPCB, or CPGRAMS grievance channel.
 */
export function buildIncidentReport(input = {}, referenceDate = new Date()) {
  const validation = validateIncidentReport(input, referenceDate);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors, report: null, text: '' };
  }

  const typeLabel = REPORT_TYPES.find((item) => item.id === input.reportType)?.label || input.reportType;
  const report = {
    reportType: clean(input.reportType, 40),
    reportTypeLabel: typeLabel,
    area: clean(input.area, 120),
    observedDate: clean(input.observedDate, 20),
    pointName: clean(input.pointName, 140),
    claimedSource: clean(input.claimedSource, 160),
    description: cleanMultiline(input.description, 400),
  };

  const lines = [
    'Public E-Waste Compliance / Unverified Collection Report',
    `Issue Category: ${report.reportTypeLabel}`,
    `Area / Locality: ${report.area}`,
    `Date Observed: ${report.observedDate}`,
  ];
  if (report.pointName) lines.push(`Facility / Collector Mentioned: ${report.pointName}`);
  if (report.claimedSource) lines.push(`Claimed Authorisation / Notice: ${report.claimedSource}`);
  lines.push(`Observation Details: ${report.description}`);
  lines.push('Prepared locally for manual submission to your Municipal Office, SPCB, CPCB, or CPGRAMS.');

  return {
    ok: true,
    errors: [],
    report,
    text: lines.join('\n'),
  };
}
