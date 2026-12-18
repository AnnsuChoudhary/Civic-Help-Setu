/**
 * Municipal Construction Debris Collection Rules and Authorised Drop-Off Finder Service
 * Issue #3618
 *
 * Principles:
 * 1. Evidence-only facility listing: Facilities without verifiable official source URLs,
 *    authorising body, evidence reference, and verification date are never listed as authorised.
 * 2. Anti-fabrication: Unknown local fees, deadlines, contacts, or missing local facilities are
 *    explicitly labelled as unknown/missing rather than invented.
 * 3. Privacy-by-design: Minimises personal data; blocks Aadhaar, PAN, phone, email, and bank
 *    account numbers in user notes, complaint drafts, and stored records.
 */

import {
  AUTHORISED_FACILITIES,
  DATASET_METADATA,
  NATIONAL_BASELINE_RULES,
  RECEIPT_CHECKLIST_ITEMS,
  UNKNOWN_FIELD_LABEL,
  VERIFIED_JURISDICTIONS,
  WASTE_STREAMS,
} from '../data/constructionDebrisRulesData.js';
import { isOfficialSource } from './correctionBannerService.js';
import { sanitizePlainText } from '../utils/safeContent.js';

export const RECORD_STATUS_OPTIONS = Object.freeze([
  { id: 'planned', label: 'Planned / Segregating On-Site' },
  { id: 'handed_over', label: 'Handed Over to Authorised Service' },
  { id: 'receipt_verified', label: 'Receipt / Challan Retained' },
  { id: 'grievance_filed', label: 'Grievance / Mismatch Noted' },
]);

export const DISPOSAL_MODES = Object.freeze([
  { id: 'ulb_pickup', label: 'Municipal / Authorised Pickup' },
  { id: 'authorised_dropoff', label: 'Authorised Drop-Off / Processing Centre' },
  { id: 'pending_verification', label: 'Pending Local ULB Verification' },
]);

export const ISSUE_TYPES = Object.freeze([
  { id: 'illegal_dumping', label: 'Illegal Roadside / Drain Dumping' },
  { id: 'missed_pickup', label: 'Authorised C&D Pickup Missed or Delayed' },
  { id: 'missing_receipt', label: 'No Weighbridge / Disposal Receipt Issued' },
  { id: 'missing_info', label: 'Local Rules or Drop-Off List Missing on ULB Portal' },
]);

export const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const cleanText = (value, max = 240) =>
  sanitizePlainText(typeof value === 'string' ? value : '', { max, multiline: false });

export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const parsed = new Date(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value.trim();
}

export function evaluateFreshness(verifiedDate, referenceDate = new Date()) {
  if (!isValidIsoDate(verifiedDate)) {
    return { state: 'unknown', ageDays: null, needsReview: true, label: 'Verification date unknown' };
  }
  const parsed = new Date(`${verifiedDate}T00:00:00Z`);
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true, label: 'Verification date unknown' };
  }
  const diffDays = Math.floor((ref.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { state: 'future-dated', ageDays: diffDays, needsReview: true, label: 'Future-dated — verify record' };
  }
  if (diffDays <= 30) {
    return { state: 'fresh', ageDays: diffDays, needsReview: false, label: `Verified ${diffDays}d ago` };
  }
  if (diffDays <= 90) {
    return { state: 'aging', ageDays: diffDays, needsReview: false, label: `Verified ${diffDays}d ago (aging)` };
  }
  return { state: 'stale', ageDays: diffDays, needsReview: true, label: `Stale (${diffDays}d old — re-verify)` };
}

export function formatMaybeUnknown(value, fallbackLabel = UNKNOWN_FIELD_LABEL) {
  if (typeof value === 'string' && value.trim()) {
    return { isKnown: true, value: value.trim(), label: value.trim() };
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return { isKnown: true, value: String(value), label: String(value) };
  }
  return { isKnown: false, value: null, label: fallbackLabel };
}

/**
 * Validates that a drop-off/processing facility has verifiable official evidence.
 * Facilities missing official source URLs, evidence reference, authorising body, or valid date
 * are rejected rather than displayed as authorised.
 */
export function validateFacilityEvidence(facility, referenceDate = new Date()) {
  const errors = [];
  if (!facility || typeof facility !== 'object') {
    return { valid: false, errors: ['Facility record must be an object.'], freshness: evaluateFreshness(null), normalized: null };
  }

  const id = cleanText(facility.id, 80);
  const name = cleanText(facility.name, 140);
  const jurisdictionId = cleanText(facility.jurisdictionId, 80);
  const wardOrZone = cleanText(facility.wardOrZone, 100);
  const authorisingBody = cleanText(facility.authorisingBody, 140);
  const evidenceRef = cleanText(facility.evidenceRef, 140);
  const sourceUrl = typeof facility.sourceUrl === 'string' ? facility.sourceUrl.trim() : '';
  const sourceName = cleanText(facility.sourceName, 140);
  const verifiedAt = typeof facility.verifiedAt === 'string' ? facility.verifiedAt.trim() : '';

  if (!id) errors.push('Facility identifier is required.');
  if (!name) errors.push('Facility name is required.');
  if (!jurisdictionId) errors.push('Jurisdiction identifier is required.');
  if (!wardOrZone) errors.push('Ward or zone is required.');
  if (!authorisingBody) errors.push('Authorising body is required.');
  if (!evidenceRef) errors.push('Official authorisation or permit reference is required.');
  if (!sourceName) errors.push('Official source name is required.');
  if (!isOfficialSource(sourceUrl)) {
    errors.push('Official source URL must use https:// on a .gov.in or .nic.in domain.');
  }

  const freshness = evaluateFreshness(verifiedAt, referenceDate);
  if (freshness.state === 'unknown' || freshness.state === 'future-dated') {
    errors.push('Facility verification date must be a valid non-future YYYY-MM-DD date.');
  }

  const acceptedStreams = Array.isArray(facility.acceptedStreams)
    ? facility.acceptedStreams.filter((stream) => WASTE_STREAMS.some((w) => w.id === stream))
    : [];

  if (errors.length > 0) {
    return { valid: false, errors, freshness, normalized: null };
  }

  return {
    valid: true,
    errors: [],
    freshness,
    normalized: {
      id,
      name,
      jurisdictionId,
      wardOrZone,
      authorisingBody,
      evidenceRef,
      sourceName,
      sourceUrl,
      verifiedAt,
      freshness,
      acceptedStreams,
      dropOffAddress: formatMaybeUnknown(facility.dropOffAddress),
      feeSchedule: formatMaybeUnknown(facility.feeSchedule),
      operatingHours: formatMaybeUnknown(facility.operatingHours),
      pickupDeadline: formatMaybeUnknown(facility.pickupDeadline),
      contactChannel: formatMaybeUnknown(facility.contactChannel),
    },
  };
}

export function evaluateFacilityDirectory(
  facilities = AUTHORISED_FACILITIES,
  { jurisdictionId = 'all', stream = 'all', query = '', referenceDate = new Date() } = {}
) {
  const list = Array.isArray(facilities) ? facilities : [];
  const authorised = [];
  const rejectedUnverified = [];

  for (const item of list) {
    const check = validateFacilityEvidence(item, referenceDate);
    if (!check.valid) {
      rejectedUnverified.push({ raw: item, errors: check.errors });
      continue;
    }
    const fac = check.normalized;
    if (jurisdictionId && jurisdictionId !== 'all' && jurisdictionId !== 'national-baseline' && fac.jurisdictionId !== jurisdictionId) {
      continue;
    }
    if (stream && stream !== 'all' && fac.acceptedStreams.length > 0 && !fac.acceptedStreams.includes(stream)) {
      continue;
    }
    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      const hay = `${fac.name} ${fac.wardOrZone} ${fac.authorisingBody} ${fac.evidenceRef}`.toLowerCase();
      if (!hay.includes(q)) continue;
    }
    authorised.push(fac);
  }

  return {
    authorised,
    rejectedUnverified,
    hasVerifiedFacilities: authorised.length > 0,
  };
}

export function getJurisdictionOverview(
  jurisdictionId,
  { jurisdictions = VERIFIED_JURISDICTIONS, referenceDate = new Date() } = {}
) {
  const list = Array.isArray(jurisdictions) && jurisdictions.length > 0 ? jurisdictions : VERIFIED_JURISDICTIONS;
  const found = list.find((j) => j.id === jurisdictionId) || null;
  if (!found) {
    return {
      found: false,
      jurisdiction: {
        id: jurisdictionId || 'unknown-jurisdiction',
        name: 'Unlisted Jurisdiction (Local Data Missing)',
        state: 'Unknown',
        authorityName: 'Local Urban Local Body (ULB) — verify locally',
        coverageStatus: 'missing_local_data',
        missingInformationFlags: [
          'This jurisdiction is not in the verified directory. Do not rely on unverified private haulers or guessed fees.',
        ],
        sourceName: DATASET_METADATA.officialSourceName,
        sourceUrl: DATASET_METADATA.officialSourceUrl,
        lastVerified: DATASET_METADATA.lastVerified,
        localRulesSummary: 'National C&D Waste Management Rules, 2016 apply; local municipal details are missing.',
      },
      freshness: evaluateFreshness(DATASET_METADATA.lastVerified, referenceDate),
      fields: {
        feeSchedule: formatMaybeUnknown(null),
        pickupDeadline: formatMaybeUnknown(null),
        officialContact: formatMaybeUnknown(null),
        grievanceChannel: formatMaybeUnknown(null),
      },
      baselineRules: NATIONAL_BASELINE_RULES,
    };
  }

  return {
    found: true,
    jurisdiction: found,
    freshness: evaluateFreshness(found.lastVerified, referenceDate),
    fields: {
      feeSchedule: formatMaybeUnknown(found.feeSchedule),
      pickupDeadline: formatMaybeUnknown(found.pickupDeadline),
      officialContact: formatMaybeUnknown(found.officialContact),
      grievanceChannel: formatMaybeUnknown(found.grievanceChannel),
    },
    baselineRules: NATIONAL_BASELINE_RULES,
  };
}

export function evaluateGeneratorObligations({
  dailyTonnes = 0,
  totalProjectTonnes = 0,
  isSegregated = true,
  storageLocation = 'within_premises',
} = {}) {
  const errors = [];
  const daily = Number(dailyTonnes);
  const total = Number(totalProjectTonnes);

  if (!Number.isFinite(daily) || daily < 0 || daily > 50000) {
    errors.push('Daily C&D waste estimate must be a non-negative number up to 50,000 tonnes.');
  }
  if (!Number.isFinite(total) || total < 0 || total > 1000000) {
    errors.push('Total project C&D waste estimate must be a non-negative number up to 1,000,000 tonnes.');
  }
  if (errors.length > 0) {
    return { valid: false, errors, evaluation: null };
  }

  const isBulk =
    daily > NATIONAL_BASELINE_RULES.bulkDailyThresholdTonnes ||
    total > NATIONAL_BASELINE_RULES.bulkMonthlyProjectThresholdTonnes;

  const warnings = [];
  if (!isSegregated) {
    warnings.push('Unsegregated C&D debris may be rejected at authorised plants or attract municipal penalties; separate into 4 streams before handover.');
  }
  if (storageLocation === 'road_or_footpath') {
    warnings.push('Storing debris on footpaths, carriageways, or storm drains violates C&D Rules 2016 Rule 4(1). Move material inside site boundaries immediately.');
  }

  return {
    valid: true,
    errors: [],
    evaluation: {
      generatorCategory: isBulk ? 'bulk_generator' : 'small_or_household',
      categoryLabel: isBulk
        ? 'Bulk Generator (>20 tonnes/day or >300 tonnes/project in a month)'
        : 'Small / Household Generator (Within standard threshold)',
      statutoryBasis: isBulk
        ? 'Rule 4(3), C&D Waste Management Rules, 2016 (Mandatory Waste Management Plan)'
        : 'Rule 4(1)–(2), C&D Waste Management Rules, 2016 (Segregate & deposit at authorised facility/pickup)',
      requiresWasteManagementPlan: isBulk,
      actions: isBulk
        ? [
            'Submit a C&D Waste Management Plan to your local Urban Local Body (ULB) before starting work.',
            'Segregate debris into concrete, soil/sand, bricks/mortar, and steel/wood/plastics.',
            'Transport strictly to authorised processing/recycling centres and keep weighbridge receipts.',
          ]
        : [
            'Keep debris inside your property boundary and covered to prevent dust.',
            'Segregate into the 4 statutory C&D streams; never mix with household wet waste.',
            'Use only ULB-authorised collection pickups or verified C&D drop-off points and retain a dated receipt.',
          ],
      warnings,
      feeNote: UNKNOWN_FIELD_LABEL,
      sourceUrl: NATIONAL_BASELINE_RULES.sourceUrl,
      lastVerified: NATIONAL_BASELINE_RULES.lastVerified,
    },
  };
}

export function buildComplaintGuidanceDraft(
  { jurisdictionId = 'national-baseline', issueType = 'illegal_dumping', wardOrLandmark = '', observedDate = '', wasteStream = 'concrete', receiptRef = '', summary = '' } = {},
  today = new Date().toISOString().slice(0, 10)
) {
  const errors = [];
  const overview = getJurisdictionOverview(jurisdictionId);
  const cleanLandmark = cleanText(wardOrLandmark, 120);
  const cleanSummary = cleanText(summary, 500);
  const cleanReceiptRef = cleanText(receiptRef, 60);

  if (!cleanLandmark || cleanLandmark.length < 3) {
    errors.push('Enter a non-personal ward, street corner, or public landmark (at least 3 characters).');
  }
  if (!isValidIsoDate(observedDate)) {
    errors.push('Provide a valid observation date (YYYY-MM-DD).');
  } else if (observedDate > today) {
    errors.push('Observation date cannot be in the future.');
  }
  if (!cleanSummary || cleanSummary.length < 10) {
    errors.push('Describe the issue clearly (at least 10 characters).');
  }
  if (containsSensitivePII(cleanLandmark) || containsSensitivePII(cleanSummary) || containsSensitivePII(cleanReceiptRef)) {
    errors.push('Remove phone numbers, emails, Aadhaar, PAN, or bank account numbers before preparing the note.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, text: '', checklist: RECEIPT_CHECKLIST_ITEMS };
  }

  const issueLabel = ISSUE_TYPES.find((t) => t.id === issueType)?.label || issueType;
  const streamLabel = WASTE_STREAMS.find((s) => s.id === wasteStream)?.label || wasteStream;
  const channel = overview.fields.grievanceChannel.isKnown
    ? overview.fields.grievanceChannel.value
    : 'Official ULB grievance portal (verify active link on municipal website)';

  const lines = [
    'C&D Waste Civic Grievance / Verification Note (Privacy-Minimised)',
    `Jurisdiction: ${overview.jurisdiction.name}`,
    `Issue Category: ${issueLabel}`,
    `Ward / Public Landmark: ${cleanLandmark}`,
    `Date Observed: ${observedDate}`,
    `Waste Stream: ${streamLabel}`,
    cleanReceiptRef ? `Receipt / Challan Ref: ${cleanReceiptRef}` : 'Receipt / Challan Ref: Not provided / None issued',
    `Details: ${redactSensitiveText(cleanSummary)}`,
    `Official Source Reference: ${overview.jurisdiction.sourceName} (${overview.jurisdiction.sourceUrl})`,
    `Suggested Channel: ${channel}`,
  ];

  return {
    ok: true,
    errors: [],
    text: lines.join('\n'),
    checklist: RECEIPT_CHECKLIST_ITEMS,
  };
}

export function validateUserRecordInput(input) {
  const errors = {};
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { _form: 'Record payload must be an object.' } };
  }

  const siteLabel = cleanText(input.siteLabel, 80);
  const wardOrArea = cleanText(input.wardOrArea, 80);
  const quantityEstimate = cleanText(input.quantityEstimate, 60);
  const facilityName = cleanText(input.facilityName, 120);
  const receiptRef = cleanText(input.receiptRef, 60);
  const notes = cleanText(input.notes, 300);
  const recordedDate = typeof input.recordedDate === 'string' ? input.recordedDate.trim() : '';

  if (!siteLabel || siteLabel.length < 3) {
    errors.siteLabel = 'Provide a short non-personal project or site label (e.g., "Kitchen tile repair").';
  }
  if (!wardOrArea || wardOrArea.length < 2) {
    errors.wardOrArea = 'Provide a ward or neighbourhood name (avoid full home address).';
  }
  if (!WASTE_STREAMS.some((w) => w.id === input.wasteStream)) {
    errors.wasteStream = 'Select a valid C&D waste stream.';
  }
  if (!DISPOSAL_MODES.some((m) => m.id === input.disposalMode)) {
    errors.disposalMode = 'Select a disposal or verification mode.';
  }
  if (!RECORD_STATUS_OPTIONS.some((s) => s.id === input.status)) {
    errors.status = 'Select a valid record status.';
  }
  if (!isValidIsoDate(recordedDate)) {
    errors.recordedDate = 'Provide a valid record date (YYYY-MM-DD).';
  }

  const combinedText = [siteLabel, wardOrArea, quantityEstimate, facilityName, receiptRef, notes].join(' ');
  if (containsSensitivePII(combinedText)) {
    errors.pii = 'Do not enter Aadhaar, PAN, phone numbers, emails, or bank account numbers.';
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function normalizeUserRecord(input, existingRecord = null, nowIso = new Date().toISOString()) {
  const validation = validateUserRecordInput(input);
  if (!validation.valid) {
    const err = new Error(Object.values(validation.errors).join(' '));
    err.code = 'ERR_VALIDATION';
    err.details = validation.errors;
    throw err;
  }

  const id =
    existingRecord?.id ||
    cleanText(input.id, 64) ||
    `cdrec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    id,
    jurisdictionId: cleanText(input.jurisdictionId, 80) || 'national-baseline',
    siteLabel: redactSensitiveText(cleanText(input.siteLabel, 80)),
    wardOrArea: redactSensitiveText(cleanText(input.wardOrArea, 80)),
    wasteStream: input.wasteStream,
    quantityEstimate: redactSensitiveText(cleanText(input.quantityEstimate, 60)) || 'Not specified',
    disposalMode: input.disposalMode,
    facilityName: redactSensitiveText(cleanText(input.facilityName, 120)) || 'Unverified / Pending ULB check',
    receiptRef: redactSensitiveText(cleanText(input.receiptRef, 60)) || '',
    recordedDate: input.recordedDate.trim(),
    status: input.status,
    notes: redactSensitiveText(cleanText(input.notes, 300)),
    createdAt: existingRecord?.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export async function loadDebrisDirectory({
  jurisdictions = VERIFIED_JURISDICTIONS,
  facilities = AUTHORISED_FACILITIES,
  simulateError = false,
} = {}) {
  if (simulateError) {
    throw new Error('Unable to load municipal C&D rules directory. Please retry.');
  }
  return {
    metadata: DATASET_METADATA,
    jurisdictions: Array.isArray(jurisdictions) ? jurisdictions : [],
    facilities: Array.isArray(facilities) ? facilities : [],
    streams: WASTE_STREAMS,
    baselineRules: NATIONAL_BASELINE_RULES,
  };
}
