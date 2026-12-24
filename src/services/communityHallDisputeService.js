/**
 * @file communityHallDisputeService.js
 * @description Domain engine for the Public Community Hall Booking, Fee and
 * Cancellation Dispute Assistant (#4347).
 *
 * Covers:
 * - Deterministic intake validation (dates, ranges, non-negative fees, URLs, authorities, PII rejection)
 * - Deterministic fee overcharge, security deposit delay/withholding, and cancellation slab calculation
 *   (strictly reporting unavailable when official circular lacks slabs — never guessing)
 * - Source governance (stale/conflict/missing-field/awaiting-verification checks, volatility-based review
 *   intervals, duplicate-fingerprint rejection, moderation queue, appeals, RBAC-enforced mutations,
 *   and tamper-evident hash-chained audit trail)
 * - Multi-filter & transparent sorting with explicit ordering & match reasons + one-step reset
 * - Public-view PII/allegation scrubbing & neutral observation wording
 * - Private evidence sanitization via attachmentSafeUploadService (#2845)
 * - Review-before-copy/share summary gate, non-login cited Markdown/JSON exports
 * - Schema migration & safe rollback snapshot
 */

import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  DISPUTE_TYPES,
  EVENT_PURPOSES,
  FACILITY_CATEGORIES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  HALL_AUTHORITY_PROFILES,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  NON_LIVE_AVAILABILITY_NOTICE,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PREP_CHECKLIST_ITEMS,
  RESIDUAL_UPLOAD_RISKS,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
} from '../data/communityHallDisputeData.js';
import { requirePermission } from './accessControl.js';
import { DEFAULT_POLICY, prepareAttachment } from './attachmentSafeUploadService.js';
import { minimizeForExternal } from '../utils/dataMinimization.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';

export {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  DISPUTE_TYPES,
  EVENT_PURPOSES,
  FACILITY_CATEGORIES,
  FEATURE_SPEC,
  GLOSSARY_TERMS,
  HALL_AUTHORITY_PROFILES,
  JOURNEY_STATES,
  NO_GUARANTEE_DISCLAIMER,
  NON_LIVE_AVAILABILITY_NOTICE,
  OFFICIAL_HANDOFF_NOTICE,
  OFFICIAL_SOURCES,
  PREP_CHECKLIST_ITEMS,
  RESIDUAL_UPLOAD_RISKS,
  RESPONSIBLE_AUTHORITIES,
  SCHEMA_VERSION,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
  UPLOAD_PRIVACY_DISCLOSURE,
};

const VALID_FACILITY_IDS = new Set(FACILITY_CATEGORIES.map((c) => c.id));
const VALID_PURPOSE_IDS = new Set(EVENT_PURPOSES.map((p) => p.id));
const VALID_PROFILE_IDS = new Set(HALL_AUTHORITY_PROFILES.map((p) => p.id));
const VALID_DISPUTE_IDS = new Set(DISPUTE_TYPES.map((d) => d.id));
const VALID_JOURNEY_IDS = new Set(JOURNEY_STATES.map((j) => j.id));
const VALID_AUTHORITY_LEVELS = new Set(AUTHORITY_LEVELS.map((a) => a.id));
const VALID_AUTHORITY_IDS = new Set(RESPONSIBLE_AUTHORITIES.map((a) => a.id));
const VALID_BINDING_NATURES = new Set(Object.values(BINDING_NATURE));
const VALID_REVIEW_STATES = new Set(Object.values(SOURCE_REVIEW_STATES));

const MODERATION_TRANSITIONS = Object.freeze({
  [SOURCE_REVIEW_STATES.AWAITING_VERIFICATION]: new Set([
    SOURCE_REVIEW_STATES.APPROVED,
    SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
    SOURCE_REVIEW_STATES.REJECTED,
    SOURCE_REVIEW_STATES.RETIRED,
  ]),
  [SOURCE_REVIEW_STATES.APPROVED]: new Set([
    SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
    SOURCE_REVIEW_STATES.REJECTED,
    SOURCE_REVIEW_STATES.RETIRED,
  ]),
  [SOURCE_REVIEW_STATES.NEEDS_CORRECTION]: new Set([
    SOURCE_REVIEW_STATES.APPROVED,
    SOURCE_REVIEW_STATES.REJECTED,
    SOURCE_REVIEW_STATES.RETIRED,
    SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  ]),
  [SOURCE_REVIEW_STATES.REJECTED]: new Set([
    SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    SOURCE_REVIEW_STATES.RETIRED,
  ]),
  [SOURCE_REVIEW_STATES.RETIRED]: new Set([
    SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  ]),
});

const PII_PATTERNS = Object.freeze([
  { label: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { label: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { label: 'indian_phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/ },
  { label: 'email_address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { label: 'ifsc_code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/i },
  { label: 'bank_account_digits', regex: /\b\d{9,18}\b/ },
  { label: 'upi_id', regex: /\b[A-Za-z0-9._-]{3,}@(?:oksbi|okaxis|okicici|okhdfcbank|ybl|ibl|paytm|upi|axl)\b/i },
  { label: 'otp_or_password', regex: /\b(?:otp|password|pin|cvv)\s*[:=#-]\s*\S+/i },
]);

const ACCUSATORY_TERMS = Object.freeze([
  { term: 'fraud', regex: /\bfraud(?:ulent|ster)?\b/i, replacement: 'fee or billing discrepancy' },
  { term: 'cheat', regex: /\bcheat(?:ing|ed|s|er)?\b/i, replacement: 'tariff calculation difference' },
  { term: 'scam', regex: /\bscam(?:mer|ming|s)?\b/i, replacement: 'unverified booking charge concern' },
  { term: 'corrupt', regex: /\bcorrupt(?:ion)?\b/i, replacement: 'procedural compliance question' },
  { term: 'bribe', regex: /\bbrib(?:e|ery|ing|ed)?\b/i, replacement: 'unreceipted fee demand requiring verification' },
  { term: 'extort', regex: /\bextort(?:ion|ed|ing)?\b/i, replacement: 'unauthorised extra demand report' },
  { term: 'steal/theft', regex: /\b(?:thief|thieves|steal(?:ing)?|stole|stolen)\b/i, replacement: 'withheld deposit or excess fee report' },
]);

function flattenStrings(value, depth = 0, out = []) {
  if (depth > 8 || value === null || value === undefined) return out;
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) flattenStrings(item, depth + 1, out);
    return out;
  }
  if (typeof value === 'object') {
    for (const v of Object.values(value)) flattenStrings(v, depth + 1, out);
  }
  return out;
}

export function detectCommunityHallPII(value) {
  const strings = flattenStrings(value);
  const hits = new Set();
  for (const str of strings) {
    for (const pattern of PII_PATTERNS) {
      if (pattern.regex.test(str)) hits.add(pattern.label);
    }
  }
  return [...hits];
}

export function hasForbiddenCommunityHallPII(value) {
  return detectCommunityHallPII(value).length > 0;
}

export function detectAccusatoryTerms(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return ACCUSATORY_TERMS.filter((t) => t.regex.test(text)).map((t) => t.term);
}

export function neutralizeObservationText(text) {
  const clean = sanitizePlainText(minimizeForExternal(text || ''), { max: 900, multiline: true });
  if (!clean) return '';
  let neutralized = clean;
  for (const entry of ACCUSATORY_TERMS) {
    neutralized = neutralized.replace(new RegExp(entry.regex.source, 'gi'), entry.replacement);
  }
  return neutralized;
}

function stableSortObject(value) {
  if (Array.isArray(value)) return value.map(stableSortObject);
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .reduce((acc, k) => {
        acc[k] = stableSortObject(value[k]);
        return acc;
      }, {});
  }
  return value;
}

/**
 * Deterministic 64-bit hex fingerprint usable synchronously in browser and Node.
 */
export function computeRecordFingerprint(payload) {
  const serialized = JSON.stringify(stableSortObject(payload));
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < serialized.length; i += 1) {
    const code = serialized.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= code + ((h1 << 5) >>> 0);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function computeStableId(prefix = 'chd', seed = {}) {
  return `${prefix}-${computeRecordFingerprint(seed)}`;
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function parseIsoTimestamp(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isNaN(ms) ? null : ms;
}

function toDayString(value) {
  if (isValidIsoDate(value)) return value;
  const ms = parseIsoTimestamp(value);
  if (ms !== null) return new Date(ms).toISOString().slice(0, 10);
  return DEFAULT_REFERENCE_DATE;
}

function diffDays(laterDay, earlierDay) {
  const t1 = Date.parse(`${toDayString(laterDay)}T00:00:00.000Z`);
  const t2 = Date.parse(`${toDayString(earlierDay)}T00:00:00.000Z`);
  return Math.floor((t1 - t2) / (1000 * 60 * 60 * 24));
}

function parseOptionalNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : Number.NaN;
}

export function validateCaseIntake(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const fieldErrors = {};
  const errors = [];
  const today = toDayString(referenceDate);

  const addErr = (field, message) => {
    if (!fieldErrors[field]) fieldErrors[field] = message;
    errors.push(message);
  };

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, errors: ['Case details must be an object.'], fieldErrors: { _root: 'Invalid input' } };
  }

  const piiHits = detectCommunityHallPII(input);
  if (piiHits.length > 0) {
    addErr(
      'observationNotes',
      `Remove personal identifiers (${piiHits.join(', ')}) before continuing. Keep notes masked or anonymous.`
    );
  }

  if (input.facilityCategory && !VALID_FACILITY_IDS.has(input.facilityCategory)) {
    addErr('facilityCategory', 'Select a valid municipal facility category.');
  }
  if (input.eventPurpose && !VALID_PURPOSE_IDS.has(input.eventPurpose)) {
    addErr('eventPurpose', 'Select a valid event purpose.');
  }
  if (input.authorityProfileId && !VALID_PROFILE_IDS.has(input.authorityProfileId)) {
    addErr('authorityProfileId', 'Select a valid managing municipal authority profile.');
  }
  if (input.disputeType && !VALID_DISPUTE_IDS.has(input.disputeType)) {
    addErr('disputeType', 'Select a valid booking, fee, or cancellation dispute type.');
  }
  if (input.journeyState && !VALID_JOURNEY_IDS.has(input.journeyState)) {
    addErr('journeyState', 'Select a valid case journey state.');
  }

  const dateFields = ['bookingDate', 'eventDate', 'cancellationDate', 'inspectionDate'];
  for (const df of dateFields) {
    if (input[df] && !isValidIsoDate(input[df])) {
      addErr(df, `Enter a valid YYYY-MM-DD calendar date for ${df}.`);
    }
  }

  if (input.bookingDate && input.eventDate && isValidIsoDate(input.bookingDate) && isValidIsoDate(input.eventDate)) {
    if (input.bookingDate > input.eventDate) {
      addErr('bookingDate', 'Booking date cannot be later than the scheduled event date.');
    }
  }

  if (input.disputeType === 'cancellation_refund_dispute' && !input.cancellationDate) {
    addErr('cancellationDate', 'Provide the cancellation acknowledgement date to evaluate refund slabs.');
  }

  if (input.cancellationDate && input.eventDate && isValidIsoDate(input.cancellationDate) && isValidIsoDate(input.eventDate)) {
    if (input.cancellationDate > input.eventDate) {
      addErr('cancellationDate', 'Cancellation date cannot be after the event date.');
    }
  }

  if (input.inspectionDate && input.eventDate && isValidIsoDate(input.inspectionDate) && isValidIsoDate(input.eventDate)) {
    if (input.inspectionDate < input.eventDate) {
      addErr('inspectionDate', 'Exit inspection date cannot precede the event date.');
    }
    if (input.inspectionDate > today) {
      addErr('inspectionDate', 'Exit inspection date cannot be in the future.');
    }
  }

  const moneyFields = [
    ['quotedTariffInr', 'Published / Quoted Tariff (₹)'],
    ['paidAmountInr', 'Total Tariff Paid (₹)'],
    ['depositPaidInr', 'Security Deposit Paid (₹)'],
    ['depositRefundedInr', 'Security Deposit Refunded (₹)'],
    ['refundReceivedInr', 'Cancellation Tariff Refund Received (₹)'],
  ];

  const parsedAmounts = {};
  for (const [key, label] of moneyFields) {
    const val = parseOptionalNumber(input[key]);
    parsedAmounts[key] = val;
    if (Number.isNaN(val) || (val !== null && (val < 0 || val > 50000000))) {
      addErr(key, `${label} must be a valid non-negative rupee amount.`);
    }
  }

  if (
    parsedAmounts.depositPaidInr !== null &&
    parsedAmounts.depositRefundedInr !== null &&
    parsedAmounts.depositRefundedInr > parsedAmounts.depositPaidInr
  ) {
    addErr('depositRefundedInr', 'Refunded deposit cannot exceed security deposit paid.');
  }

  if (
    parsedAmounts.paidAmountInr !== null &&
    parsedAmounts.refundReceivedInr !== null &&
    parsedAmounts.refundReceivedInr > parsedAmounts.paidAmountInr
  ) {
    addErr('refundReceivedInr', 'Cancellation refund received cannot exceed tariff amount paid.');
  }

  if (input.localBodyOrHall && String(input.localBodyOrHall).length > 140) {
    addErr('localBodyOrHall', 'Hall or ward name must be 140 characters or fewer.');
  }

  if (input.maskedReceiptRef && String(input.maskedReceiptRef).length > 40) {
    addErr('maskedReceiptRef', 'Masked receipt reference must be 40 characters or fewer.');
  }

  return {
    ok: errors.length === 0,
    errors,
    fieldErrors,
  };
}

function matchCancellationSlab(slabs, daysBeforeEvent) {
  if (!Array.isArray(slabs) || slabs.length === 0 || daysBeforeEvent === null) return null;
  for (const slab of slabs) {
    const minOk = daysBeforeEvent >= slab.minDaysBefore;
    const maxOk = slab.maxDaysBefore === null || daysBeforeEvent <= slab.maxDaysBefore;
    if (minOk && maxOk) return slab;
  }
  return null;
}

export function analyzeCommunityHallDispute(input = {}, referenceDate = DEFAULT_REFERENCE_DATE, sources = OFFICIAL_SOURCES) {
  const validation = validateCaseIntake(input, referenceDate);
  if (!validation.ok) {
    return {
      ok: false,
      validation,
    };
  }

  const today = toDayString(referenceDate);
  const profile =
    HALL_AUTHORITY_PROFILES.find((p) => p.id === input.authorityProfileId) ||
    HALL_AUTHORITY_PROFILES.find((p) => p.jurisdiction === input.jurisdiction) ||
    HALL_AUTHORITY_PROFILES[HALL_AUTHORITY_PROFILES.length - 1];

  const disputeMeta = DISPUTE_TYPES.find((d) => d.id === input.disputeType) || DISPUTE_TYPES[0];
  const facilityMeta = FACILITY_CATEGORIES.find((f) => f.id === input.facilityCategory) || FACILITY_CATEGORIES[0];
  const purposeMeta = EVENT_PURPOSES.find((p) => p.id === input.eventPurpose) || EVENT_PURPOSES[0];

  const sourceList = Array.isArray(sources) && sources.length > 0 ? sources : OFFICIAL_SOURCES;
  const primarySourceRaw =
    sourceList.find((s) => s.id === profile.primarySourceId) ||
    sourceList.find((s) => s.jurisdiction === profile.jurisdiction) ||
    sourceList[0];

  const sourceEval = evaluateSourceGovernance(primarySourceRaw, today);

  const daysBeforeEvent =
    input.cancellationDate && input.eventDate ? diffDays(input.eventDate, input.cancellationDate) : null;
  const leadDaysAtBooking =
    input.bookingDate && input.eventDate ? diffDays(input.eventDate, input.bookingDate) : null;

  const anchorInspectionOrEvent = input.inspectionDate || input.eventDate || '';
  const daysSinceInspectionOrEvent = anchorInspectionOrEvent ? diffDays(today, anchorInspectionOrEvent) : null;

  const quotedTariff = parseOptionalNumber(input.quotedTariffInr);
  const paidTariff = parseOptionalNumber(input.paidAmountInr);
  const depositPaid = parseOptionalNumber(input.depositPaidInr);
  const depositRefunded = parseOptionalNumber(input.depositRefundedInr) ?? 0;
  const refundReceived = parseOptionalNumber(input.refundReceivedInr) ?? 0;

  const tariffOverchargeInr =
    quotedTariff !== null && paidTariff !== null && paidTariff > quotedTariff ? paidTariff - quotedTariff : 0;

  const matchedSlab = matchCancellationSlab(profile.cancellationSlabs, daysBeforeEvent);
  const expectedCancellationRefundInr =
    matchedSlab && quotedTariff !== null
      ? Math.round((quotedTariff * matchedSlab.refundPercent) / 100)
      : matchedSlab && paidTariff !== null
        ? Math.round((paidTariff * matchedSlab.refundPercent) / 100)
        : null;

  const cancellationShortfallInr =
    expectedCancellationRefundInr !== null && expectedCancellationRefundInr > refundReceived
      ? expectedCancellationRefundInr - refundReceived
      : 0;

  const depositWithheldInr =
    depositPaid !== null && depositPaid > depositRefunded ? depositPaid - depositRefunded : 0;

  const depositSlaExceeded =
    Boolean(
      profile.depositRefundTimelineDays !== null &&
        depositWithheldInr > 0 &&
        daysSinceInspectionOrEvent !== null &&
        daysSinceInspectionOrEvent > profile.depositRefundTimelineDays
    );

  const findings = [];

  findings.push({
    id: 'finding-non-live',
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    title: 'Availability Disclosure Boundary',
    detail: NON_LIVE_AVAILABILITY_NOTICE,
  });

  findings.push({
    id: 'finding-receipt-rule',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    title: 'Official Receipt & Fee Separation Standard',
    detail: profile.receiptRules,
  });

  if (input.hasOfficialReceipt === false) {
    findings.push({
      id: 'finding-missing-receipt',
      bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
      title: 'Missing Official Receipt / Unreceipted Collection Alert',
      detail:
        'An unreceipted payment lacks an official ULB treasury/portal voucher. Document any bank/UPI transaction reference, date, and hall counter details immediately and escalate to the Municipal Estate Officer / Chief Auditor.',
    });
  }

  if (tariffOverchargeInr > 0) {
    findings.push({
      id: 'finding-tariff-overcharge',
      bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
      title: `Tariff Discrepancy Detected: ₹${tariffOverchargeInr.toLocaleString('en-IN')} above quoted/published tariff`,
      detail: `Paid tariff (₹${paidTariff.toLocaleString('en-IN')}) exceeds published/quoted tariff (₹${quotedTariff.toLocaleString('en-IN')}). Check whether statutory GST or notified utility/DG add-ons are itemized on the receipt.`,
    });
  }

  if (daysBeforeEvent !== null) {
    if (matchedSlab) {
      findings.push({
        id: 'finding-cancellation-slab',
        bindingNature: sourceEval.bindingNature,
        title: `Cancellation Notice Window: ${daysBeforeEvent} day(s) before event (${matchedSlab.refundPercent}% tariff slab)`,
        detail: `${matchedSlab.label}. ${
          expectedCancellationRefundInr !== null
            ? `Indicative tariff refund on base amount: ₹${expectedCancellationRefundInr.toLocaleString('en-IN')} (received: ₹${refundReceived.toLocaleString('en-IN')}).`
            : 'Enter quoted or paid tariff to compute the indicative rupee refund.'
        }`,
      });
    } else {
      findings.push({
        id: 'finding-cancellation-unavailable',
        bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
        title: `Cancellation Notice Window: ${daysBeforeEvent} day(s) before event (Official slab unavailable)`,
        detail:
          'Exact cancellation refund percentages are not published in the cited source for this authority. Verify the signed council resolution at the municipal booking desk rather than assuming a percentage.',
      });
    }
  }

  if (depositPaid !== null) {
    const slaNote =
      profile.depositRefundTimelineDays !== null
        ? `Cited circular SLA: ${profile.depositRefundTimelineDays} days (${profile.depositRefundBasis}).`
        : `Deposit refund timeline is not published in the cited source (${profile.depositRefundBasis}).`;

    findings.push({
      id: 'finding-deposit-status',
      bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
      title:
        depositWithheldInr > 0
          ? `Security Deposit Unrefunded / Withheld Balance: ₹${depositWithheldInr.toLocaleString('en-IN')}${depositSlaExceeded ? ' (SLA window exceeded)' : ''}`
          : 'Security Deposit Fully Reconciled',
      detail: `${slaNote} ${
        input.hasJointInspectionSlip
          ? 'Joint exit inspection slip marked available — attach sanitized copy as primary proof against unverified damage claims.'
          : 'Without a signed exit inspection slip, request the caretaker/engineer inspection register copy in writing.'
      }`,
    });
  }

  if (input.disputeType === 'availability_or_priority_displacement') {
    findings.push({
      id: 'finding-priority-displacement',
      bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
      title: 'Priority / Administrative Requisition Displacement Guidance',
      detail: `${profile.priorityCancellationRule} Demand a written requisition/cancellation memo from the Estate Officer before accepting partial deductions.`,
    });
  }

  const matchedAuthorityLevels = new Set([
    ...(disputeMeta.recommendedAuthorityLevels || ['municipal']),
    ...(sourceEval.authorityMappings || []).map(
      (id) => RESPONSIBLE_AUTHORITIES.find((a) => a.id === id)?.level || 'municipal'
    ),
  ]);

  const matchedAuthorities = RESPONSIBLE_AUTHORITIES.filter(
    (auth) =>
      matchedAuthorityLevels.has(auth.level) ||
      (sourceEval.authorityMappings || []).includes(auth.id)
  );

  const sourceWarnings = [];
  if (sourceEval.isStale) {
    sourceWarnings.push(`Primary source is stale (${sourceEval.ageDays} days since last check; review interval ${sourceEval.reviewIntervalDays} days).`);
  }
  if (sourceEval.reviewStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION) {
    sourceWarnings.push('Primary source is awaiting reviewer verification.');
  }
  if (sourceEval.hasConflict) {
    sourceWarnings.push(`Source conflict flagged: ${sourceEval.conflictNote}`);
  }
  if (sourceEval.hasMissingFields) {
    sourceWarnings.push(`Missing official fields: ${sourceEval.missingFields.join(', ')}.`);
  }

  const neutralizedNotes = neutralizeObservationText(input.observationNotes || '');
  const accusatoryTermsDetected = detectAccusatoryTerms(input.observationNotes || '');

  return {
    ok: true,
    schemaVersion: SCHEMA_VERSION,
    evaluatedAt: today,
    facilityCategory: facilityMeta,
    eventPurpose: purposeMeta,
    profile,
    disputeType: disputeMeta,
    primarySource: sourceEval,
    leadDaysAtBooking,
    daysBeforeEvent,
    daysSinceInspectionOrEvent,
    financialMetrics: {
      quotedTariffInr: quotedTariff,
      paidAmountInr: paidTariff,
      tariffOverchargeInr,
      matchedCancellationRefundPercent: matchedSlab ? matchedSlab.refundPercent : null,
      expectedCancellationRefundInr,
      refundReceivedInr: refundReceived,
      cancellationShortfallInr,
      depositPaidInr: depositPaid,
      depositRefundedInr: depositRefunded,
      depositWithheldInr,
      depositSlaExceeded,
    },
    findings,
    matchedAuthorities,
    sourceWarnings,
    neutralizedNotes,
    accusatoryTermsDetected,
    handoffNotice: OFFICIAL_HANDOFF_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
  };
}

export function validateSourceRecordPayload(payload = {}) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { ok: false, errors: ['Source payload must be an object.'] };
  }
  if (hasForbiddenCommunityHallPII(payload)) {
    errors.push('Source records must never contain personal data (Aadhaar, PAN, phone, email, bank/IFSC, UPI, OTP).');
  }
  if (!sanitizePlainText(payload.sourceName || '', { max: 200 })) {
    errors.push('Source name is required.');
  }
  if (!sanitizePlainText(payload.authority || '', { max: 160 })) {
    errors.push('Issuing authority name is required.');
  }
  if (!VALID_AUTHORITY_LEVELS.has(payload.authorityLevel)) {
    errors.push('Authority level must be one of central, state, district, municipal, or institutional.');
  }
  if (!sanitizePlainText(payload.jurisdiction || '', { max: 80 })) {
    errors.push('Jurisdiction is required.');
  }
  if (!safeHttpUrl(payload.url || '')) {
    errors.push('Source URL must be a valid http(s) URL without embedded credentials.');
  }
  if (!isValidIsoDate(payload.issueDate)) {
    errors.push('Issue date must be a valid YYYY-MM-DD date.');
  }
  if (!isValidIsoDate(payload.lastCheckedAt)) {
    errors.push('Last-checked date must be a valid YYYY-MM-DD date.');
  }
  if (
    isValidIsoDate(payload.issueDate) &&
    isValidIsoDate(payload.lastCheckedAt) &&
    payload.issueDate > payload.lastCheckedAt
  ) {
    errors.push('Issue date cannot be later than last-checked date.');
  }
  const interval = Number(payload.reviewIntervalDays);
  if (!Number.isFinite(interval) || interval < 7 || interval > 365) {
    errors.push('Review interval must be between 7 and 365 days.');
  }
  if (payload.bindingNature && !VALID_BINDING_NATURES.has(payload.bindingNature)) {
    errors.push('Binding nature must be binding_requirement, explanatory_note, or unverified_submission.');
  }
  if (Array.isArray(payload.authorityMappings)) {
    const invalidMap = payload.authorityMappings.find((m) => !VALID_AUTHORITY_IDS.has(m));
    if (invalidMap) errors.push(`Unknown authority mapping: ${invalidMap}`);
  }
  return { ok: errors.length === 0, errors };
}

export function evaluateSourceGovernance(source = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const today = toDayString(referenceDate);
  const reviewIntervalDays = Number(source.reviewIntervalDays) || 90;
  const lastCheckedValid = isValidIsoDate(source.lastCheckedAt);
  const ageDays = lastCheckedValid ? diffDays(today, source.lastCheckedAt) : null;
  const isFutureDated = ageDays !== null && ageDays < 0;
  const isStale = ageDays === null || isFutureDated || ageDays > reviewIntervalDays;
  const missingFields = Array.isArray(source.missingFields) ? source.missingFields.filter(Boolean) : [];
  const hasMissingFields = missingFields.length > 0;
  const hasConflict = Boolean(source.conflictNote || source.conflictsWith);
  const reviewStatus = VALID_REVIEW_STATES.has(source.reviewStatus)
    ? source.reviewStatus
    : SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;

  const needsAttention =
    isStale ||
    hasConflict ||
    hasMissingFields ||
    reviewStatus === SOURCE_REVIEW_STATES.AWAITING_VERIFICATION ||
    reviewStatus === SOURCE_REVIEW_STATES.NEEDS_CORRECTION;

  return {
    ...source,
    url: safeHttpUrl(source.url || ''),
    reviewIntervalDays,
    ageDays,
    isFutureDated,
    isStale,
    missingFields,
    hasMissingFields,
    hasConflict,
    reviewStatus,
    needsAttention,
    bindingNature: VALID_BINDING_NATURES.has(source.bindingNature)
      ? source.bindingNature
      : BINDING_NATURE.UNVERIFIED_SUBMISSION,
  };
}

export function projectPublicSources(
  sources = OFFICIAL_SOURCES,
  submissions = [],
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const evaluatedSources = (Array.isArray(sources) ? sources : [])
    .map((s) => evaluateSourceGovernance(s, referenceDate))
    .filter((s) => s.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED);

  const publicFlags = (Array.isArray(submissions) ? submissions : [])
    .filter((sub) => sub && sub.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED)
    .map((sub) => ({
      id: sub.id,
      sourceName: `Community Observation: ${sanitizePlainText(sub.reportedIssueSummary || sub.reportedIssue || '', { max: 120, multiline: false })}`,
      authority: sanitizePlainText(sub.authority || 'Reported Community Note', { max: 100, multiline: false }),
      authorityLevel: VALID_AUTHORITY_LEVELS.has(sub.authorityLevel) ? sub.authorityLevel : 'municipal',
      jurisdiction: sanitizePlainText(sub.jurisdiction || 'All India', { max: 80, multiline: false }),
      localBody: sanitizePlainText(sub.localBody || 'Local Municipal Counter', { max: 100, multiline: false }),
      url: safeHttpUrl(sub.referenceUrl || ''),
      issueDate: isValidIsoDate(sub.submittedAt?.slice(0, 10)) ? sub.submittedAt.slice(0, 10) : toDayString(referenceDate),
      lastCheckedAt: isValidIsoDate(sub.submittedAt?.slice(0, 10)) ? sub.submittedAt.slice(0, 10) : toDayString(referenceDate),
      reviewIntervalDays: 30,
      volatilityTier: 'high',
      bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
      reviewStatus: sub.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      uncertaintyNote: 'User-submitted observation awaiting moderator verification against official municipal circulars.',
      conflictNote: '',
      conflictsWith: '',
      missingFields: sub.referenceUrl ? [] : ['official_reference_url'],
      authoritativeExcerpt: neutralizeObservationText(sub.reportedIssue || ''),
      plainExplanation: neutralizeObservationText(sub.proposedCorrection || sub.reportedIssue || ''),
      authorityMappings: ['auth-municipal-estate-revenue'],
    }))
    .map((flag) => evaluateSourceGovernance(flag, referenceDate));

  return [...evaluatedSources, ...publicFlags];
}

export function createDefaultFilters() {
  return {
    query: '',
    jurisdiction: 'All',
    placeQuery: '',
    authorityLevel: 'all',
    bindingNature: 'all',
    reviewStatus: 'all',
    issuedFrom: '',
    issuedTo: '',
    attentionFilter: 'all',
    sortBy: 'relevance',
  };
}

export function searchAndFilterSources(
  sources = OFFICIAL_SOURCES,
  rawFilters = {},
  referenceDate = DEFAULT_REFERENCE_DATE
) {
  const filters = { ...createDefaultFilters(), ...(rawFilters || {}) };
  const queryTerms = sanitizePlainText(filters.query || '', { max: 120, multiline: false })
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  const placeTerm = sanitizePlainText(filters.placeQuery || '', { max: 80, multiline: false })
    .toLowerCase()
    .trim();

  const evaluated = (Array.isArray(sources) ? sources : []).map((s) =>
    evaluateSourceGovernance(s, referenceDate)
  );

  const matched = [];
  for (const src of evaluated) {
    if (filters.jurisdiction && filters.jurisdiction !== 'All' && src.jurisdiction !== filters.jurisdiction) {
      continue;
    }
    if (filters.authorityLevel && filters.authorityLevel !== 'all' && src.authorityLevel !== filters.authorityLevel) {
      continue;
    }
    if (filters.bindingNature && filters.bindingNature !== 'all' && src.bindingNature !== filters.bindingNature) {
      continue;
    }
    if (filters.reviewStatus && filters.reviewStatus !== 'all' && src.reviewStatus !== filters.reviewStatus) {
      continue;
    }
    if (filters.issuedFrom && isValidIsoDate(filters.issuedFrom) && src.issueDate < filters.issuedFrom) {
      continue;
    }
    if (filters.issuedTo && isValidIsoDate(filters.issuedTo) && src.issueDate > filters.issuedTo) {
      continue;
    }
    if (filters.attentionFilter === 'fresh_approved' && (src.isStale || src.reviewStatus !== SOURCE_REVIEW_STATES.APPROVED)) {
      continue;
    }
    if (filters.attentionFilter === 'needs_attention' && !src.needsAttention) {
      continue;
    }
    if (placeTerm) {
      const placeHay = `${src.jurisdiction} ${src.localBody || ''} ${src.authority}`.toLowerCase();
      if (!placeHay.includes(placeTerm)) continue;
    }

    const matchReasons = [];
    let score = 0;

    if (queryTerms.length > 0) {
      const titleHay = `${src.sourceName} ${src.authority}`.toLowerCase();
      const bodyHay = `${src.authoritativeExcerpt || ''} ${src.plainExplanation || ''} ${src.localBody || ''} ${src.jurisdiction}`.toLowerCase();
      let termHits = 0;
      for (const term of queryTerms) {
        if (titleHay.includes(term)) {
          score += 3;
          termHits += 1;
          matchReasons.push(`title/authority matches "${term}"`);
        } else if (bodyHay.includes(term)) {
          score += 1;
          termHits += 1;
          matchReasons.push(`circular text/place matches "${term}"`);
        }
      }
      if (termHits < queryTerms.length) continue;
    } else {
      matchReasons.push('matches active jurisdiction/authority/date filters');
    }

    if (src.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT) {
      score += 2;
      matchReasons.push('binding official rule (+2)');
    }
    if (src.reviewStatus === SOURCE_REVIEW_STATES.APPROVED && !src.isStale) {
      score += 2;
      matchReasons.push('approved & fresh (+2)');
    }
    if (src.isStale) {
      score -= 1;
      matchReasons.push('flagged stale (-1)');
    }

    matched.push({
      ...src,
      relevanceScore: score,
      matchReasons,
    });
  }

  const tierOrder = { central: 1, state: 2, district: 3, municipal: 4, institutional: 5 };
  let orderingExplanation =
    'Ordered transparently by keyword relevance score + binding official status + fresh approval, with newest last-checked date as tie-breaker.';
  if (filters.sortBy === 'newest_checked') {
    orderingExplanation = 'Ordered strictly by newest Last-Checked date descending (tie-breaker: source name).';
  } else if (filters.sortBy === 'oldest_checked') {
    orderingExplanation = 'Ordered strictly by oldest Last-Checked date ascending to surface records needing review first.';
  } else if (filters.sortBy === 'issue_date_desc') {
    orderingExplanation = 'Ordered strictly by official circular Issue Date descending.';
  } else if (filters.sortBy === 'authority_tier') {
    orderingExplanation = 'Ordered by 5-tier authority hierarchy (Central -> State -> District -> Municipal -> Institutional).';
  }

  matched.sort((a, b) => {
    if (filters.sortBy === 'newest_checked') {
      return b.lastCheckedAt.localeCompare(a.lastCheckedAt) || a.sourceName.localeCompare(b.sourceName);
    }
    if (filters.sortBy === 'oldest_checked') {
      return a.lastCheckedAt.localeCompare(b.lastCheckedAt) || a.sourceName.localeCompare(b.sourceName);
    }
    if (filters.sortBy === 'issue_date_desc') {
      return b.issueDate.localeCompare(a.issueDate) || a.sourceName.localeCompare(b.sourceName);
    }
    if (filters.sortBy === 'authority_tier') {
      return (tierOrder[a.authorityLevel] || 99) - (tierOrder[b.authorityLevel] || 99) || a.sourceName.localeCompare(b.sourceName);
    }
    return b.relevanceScore - a.relevanceScore || b.lastCheckedAt.localeCompare(a.lastCheckedAt);
  });

  return {
    items: matched,
    totalCount: evaluated.length,
    filteredCount: matched.length,
    orderingExplanation,
    appliedFilters: filters,
  };
}

export async function validateAndPrepareEvidenceFile({
  file,
  disclosureConfirmed,
  existingHashes = [],
  policy = DEFAULT_POLICY,
  encoder,
  lowBandwidth = false,
} = {}) {
  if (!disclosureConfirmed) {
    return {
      ok: false,
      code: 'disclosure_required',
      error: 'Confirm the pre-upload storage, retention, and privacy disclosure before selecting a file.',
    };
  }
  if (!file) {
    return { ok: false, code: 'missing_file', error: 'Select a receipt, photo, or PDF document.' };
  }

  const effectivePolicy = lowBandwidth
    ? {
        ...policy,
        maxImageEdgePx: Math.min(policy.maxImageEdgePx || 2048, 1280),
        targetImageBytes: Math.min(policy.targetImageBytes || 1500000, 450 * 1024),
      }
    : policy;

  try {
    const result = await prepareAttachment(file, effectivePolicy, { encoder });
    if (!result || !result.ok || !result.attachment) {
      return {
        ok: false,
        code: result?.error?.code || 'invalid_upload',
        error: result?.error?.message || 'The selected file failed local safety validation.',
        fix:
          result?.error?.fix ||
          'Use a valid unencrypted JPEG, PNG, WebP photo or clean PDF without scripts.',
      };
    }
    const prepared = result.attachment;
    if (existingHashes.includes(prepared.sha256)) {
      return {
        ok: false,
        code: 'duplicate_file',
        error: 'This exact file (matching SHA-256 hash) is already added to your evidence list.',
      };
    }
    return {
      ok: true,
      attachment: {
        id: `att-${prepared.sha256.slice(0, 12)}`,
        displayName: prepared.displayName,
        mime: prepared.mime,
        originalBytes: prepared.originalBytes,
        finalBytes: prepared.finalBytes,
        sha256: prepared.sha256,
        removed: Array.isArray(prepared.metadata?.removed) ? prepared.metadata.removed : [],
        warnings: Array.isArray(prepared.warnings) ? prepared.warnings : [],
        preparedAt: new Date().toISOString().slice(0, 10),
      },
    };
  } catch (err) {
    return {
      ok: false,
      code: err?.code || 'invalid_upload',
      error: err?.message || 'The selected file failed local safety validation.',
      fix: err?.fix || 'Use a valid unencrypted JPEG, PNG, WebP photo or clean PDF without scripts.',
    };
  }
}

export function buildStructuredDisputeSummary({
  intake = {},
  analysis = null,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const today = toDayString(referenceDate);
  const resolvedAnalysis = analysis?.ok ? analysis : analyzeCommunityHallDispute(intake, today, sources);
  const facilityLabel = resolvedAnalysis?.ok
    ? resolvedAnalysis.facilityCategory.label
    : sanitizePlainText(intake.facilityCategory || 'Municipal Community Hall', { max: 120 });
  const profileName = resolvedAnalysis?.ok
    ? resolvedAnalysis.profile.authorityName
    : sanitizePlainText(intake.authorityProfileId || 'Municipal Authority', { max: 140 });
  const disputeLabel = resolvedAnalysis?.ok
    ? resolvedAnalysis.disputeType.label
    : sanitizePlainText(intake.disputeType || 'Fee / Cancellation Inquiry', { max: 140 });

  const cleanLocalHall = neutralizeObservationText(intake.localBodyOrHall || 'Not specified');
  const cleanReceiptRef = sanitizePlainText(minimizeForExternal(intake.maskedReceiptRef || 'Not entered (keep personal IDs omitted)'), {
    max: 40,
    multiline: false,
  });
  const cleanNotes = neutralizeObservationText(intake.observationNotes || 'No additional citizen observation entered.');

  const checkedList = PREP_CHECKLIST_ITEMS.map((item) => {
    const done = Array.isArray(checkedIds) && checkedIds.includes(item.id);
    return `- [${done ? 'x' : ' '}] ${item.label}`;
  }).join('\n');

  const evidenceLines =
    Array.isArray(attachmentSummaries) && attachmentSummaries.length > 0
      ? attachmentSummaries
          .map(
            (a) =>
              `- ${a.displayName} (${a.mime}, ${a.finalBytes} bytes, SHA-256: ${a.sha256.slice(0, 16)}..., metadata stripped: ${(a.removed || []).join(', ') || 'checked clean'})`
          )
          .join('\n')
      : '- No local evidence files attached yet (raw files stay strictly in your browser).';

  const metrics = resolvedAnalysis?.ok ? resolvedAnalysis.financialMetrics : null;
  const metricsLines = metrics
    ? [
        `- Published / Quoted Tariff: ${metrics.quotedTariffInr !== null ? `₹${metrics.quotedTariffInr}` : 'Not entered'}`,
        `- Total Tariff Paid: ${metrics.paidAmountInr !== null ? `₹${metrics.paidAmountInr}` : 'Not entered'} (Overcharge delta: ₹${metrics.tariffOverchargeInr})`,
        `- Cancellation Refund Slab: ${metrics.matchedCancellationRefundPercent !== null ? `${metrics.matchedCancellationRefundPercent}% (Indicative refund: ₹${metrics.expectedCancellationRefundInr ?? 'N/A'})` : 'Not available / not applicable'}`,
        `- Security Deposit Paid: ${metrics.depositPaidInr !== null ? `₹${metrics.depositPaidInr}` : 'Not entered'} | Refunded: ₹${metrics.depositRefundedInr} | Withheld Balance: ₹${metrics.depositWithheldInr}${metrics.depositSlaExceeded ? ' [SLA Exceeded]' : ''}`,
      ].join('\n')
    : '- Financial discrepancy metrics unavailable due to incomplete dates/inputs.';

  const citations = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES)
    .slice(0, 6)
    .map((s) => {
      const gov = evaluateSourceGovernance(s, today);
      const flags = [];
      if (gov.isStale) flags.push('STALE');
      if (gov.reviewStatus !== SOURCE_REVIEW_STATES.APPROVED) flags.push(gov.reviewStatus.toUpperCase());
      if (gov.hasConflict) flags.push('CONFLICT');
      return `- ${gov.sourceName} (${gov.authority}, ${gov.jurisdiction}) | Issue: ${gov.issueDate} | Last Checked: ${gov.lastCheckedAt}${flags.length ? ` [${flags.join(', ')}]` : ''} | URL: ${safeHttpUrl(gov.url)}`;
    })
    .join('\n');

  return [
    '# Public Community Hall Booking, Fee & Cancellation Dispute Packet (Draft for User Review)',
    `Generated Date: ${today}`,
    `Notice: ${OFFICIAL_HANDOFF_NOTICE}`,
    `Disclaimer: ${NO_GUARANTEE_DISCLAIMER}`,
    '',
    '## 1. Facility, Jurisdiction & Dispute Details',
    `- Facility Category: ${facilityLabel}`,
    `- Managing Municipal Authority: ${profileName}`,
    `- Jurisdiction: ${sanitizePlainText(intake.jurisdiction || 'All India', { max: 80 })} | Hall / Ward: ${cleanLocalHall}`,
    `- Dispute / Inquiry Type: ${disputeLabel}`,
    `- Masked Receipt / Booking Ref: ${cleanReceiptRef}`,
    `- Key Dates: Booking ${intake.bookingDate || 'N/A'} | Event ${intake.eventDate || 'N/A'} | Cancellation ${intake.cancellationDate || 'N/A'} | Inspection ${intake.inspectionDate || 'N/A'}`,
    '',
    '## 2. Neutral Observation Summary',
    cleanNotes,
    '',
    '## 3. Fee, Deposit & Cancellation Discrepancy Snapshot',
    metricsLines,
    '',
    '## 4. Preparation Checklist',
    checkedList,
    '',
    '## 5. Sanitized Local Evidence Index (Zero Raw Uploads Sent)',
    evidenceLines,
    '',
    '## 6. Official Sources & Verification Dates',
    citations,
  ].join('\n');
}

export function prepareSummarySharePayload({
  summaryText,
  userReviewed,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  if (!userReviewed) {
    return {
      ok: false,
      code: 'review_required',
      error: 'You must explicitly confirm that you have reviewed and verified the summary text before copying or sharing.',
    };
  }
  const clean = sanitizePlainText(summaryText || '', { max: 14000, multiline: true });
  if (clean.length < 20) {
    return {
      ok: false,
      code: 'summary_too_short',
      error: 'Summary text is too short. Generate or write your summary before copying.',
    };
  }
  if (hasForbiddenCommunityHallPII(clean)) {
    return {
      ok: false,
      code: 'pii_detected',
      error: 'Personal identifiers (Aadhaar, PAN, phone, email, bank/IFSC, UPI, OTP) detected in summary text. Remove them before sharing.',
    };
  }
  return {
    ok: true,
    reviewedAt: toDayString(referenceDate),
    text: clean,
  };
}

export function exportChecklistMarkdown({
  intake = {},
  analysis = null,
  checkedIds = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  return buildStructuredDisputeSummary({
    intake,
    analysis,
    checkedIds,
    attachmentSummaries: [],
    sources,
    referenceDate,
  });
}

export function exportEvidenceIndexJson({
  intake = {},
  analysis = null,
  checkedIds = [],
  attachmentSummaries = [],
  sources = OFFICIAL_SOURCES,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const today = toDayString(referenceDate);
  const resolvedAnalysis = analysis?.ok ? analysis : analyzeCommunityHallDispute(intake, today, sources);
  const sanitizedSources = (Array.isArray(sources) ? sources : OFFICIAL_SOURCES).map((s) => {
    const gov = evaluateSourceGovernance(s, today);
    return {
      id: gov.id,
      sourceName: gov.sourceName,
      authority: gov.authority,
      authorityLevel: gov.authorityLevel,
      jurisdiction: gov.jurisdiction,
      url: safeHttpUrl(gov.url),
      issueDate: gov.issueDate,
      lastCheckedAt: gov.lastCheckedAt,
      reviewStatus: gov.reviewStatus,
      bindingNature: gov.bindingNature,
      isStale: gov.isStale,
      hasConflict: gov.hasConflict,
      hasMissingFields: gov.hasMissingFields,
    };
  });

  const payload = {
    schemaVersion: SCHEMA_VERSION,
    sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
    exportedAt: `${today}T00:00:00.000Z`,
    handoffNotice: OFFICIAL_HANDOFF_NOTICE,
    disclaimer: NO_GUARANTEE_DISCLAIMER,
    nonLiveAvailabilityNotice: NON_LIVE_AVAILABILITY_NOTICE,
    caseMetadata: {
      facilityCategory: intake.facilityCategory || 'barat_ghar_community_hall',
      eventPurpose: intake.eventPurpose || 'social_wedding_family',
      authorityProfileId: intake.authorityProfileId || 'delhi_mcd_barat_ghar',
      jurisdiction: sanitizePlainText(intake.jurisdiction || 'Delhi', { max: 80, multiline: false }),
      localBodyOrHall: neutralizeObservationText(intake.localBodyOrHall || ''),
      disputeType: intake.disputeType || 'booking_rules_check',
      journeyState: intake.journeyState || 'pre_booking_verification',
      maskedReceiptRef: sanitizePlainText(minimizeForExternal(intake.maskedReceiptRef || ''), { max: 40, multiline: false }),
      bookingDate: isValidIsoDate(intake.bookingDate) ? intake.bookingDate : '',
      eventDate: isValidIsoDate(intake.eventDate) ? intake.eventDate : '',
      cancellationDate: isValidIsoDate(intake.cancellationDate) ? intake.cancellationDate : '',
      inspectionDate: isValidIsoDate(intake.inspectionDate) ? intake.inspectionDate : '',
    },
    financialMetrics: resolvedAnalysis?.ok ? resolvedAnalysis.financialMetrics : null,
    findings: resolvedAnalysis?.ok ? resolvedAnalysis.findings : [],
    checklistCompletedIds: Array.isArray(checkedIds) ? [...new Set(checkedIds)] : [],
    evidenceAttachmentsIndex: (Array.isArray(attachmentSummaries) ? attachmentSummaries : []).map((a) => ({
      id: a.id,
      displayName: a.displayName,
      mime: a.mime,
      finalBytes: a.finalBytes,
      sha256: a.sha256,
      metadataStripped: Array.isArray(a.removed) ? a.removed : [],
      preparedAt: a.preparedAt,
    })),
    officialCitations: sanitizedSources,
  };

  return JSON.stringify(payload, null, 2);
}

/**
 * In-process governance engine for source moderation, duplicate prevention,
 * appeals, RBAC permission checks, and tamper-evident hash-chained audit log.
 */
export function createSourceGovernanceEngine({
  initialSources = OFFICIAL_SOURCES,
  initialSubmissions = [],
  initialAuditLog = [],
  now = () => new Date().toISOString(),
  enforceAccessControl = false,
} = {}) {
  const sources = (Array.isArray(initialSources) ? initialSources : []).map((s) => ({ ...s }));
  const submissions = (Array.isArray(initialSubmissions) ? initialSubmissions : []).map((s) => ({ ...s }));
  const auditLog = (Array.isArray(initialAuditLog) ? initialAuditLog : []).map((a) => ({ ...a }));

  function appendAudit({ actorId, action, targetId, previousStatus, nextStatus, reason }) {
    const prevHash = auditLog.length > 0 ? auditLog[auditLog.length - 1].entryHash : 'GENESIS';
    const timestamp = now();
    const core = {
      id: `aud-${auditLog.length + 1}-${computeRecordFingerprint({ targetId, action, timestamp }).slice(0, 8)}`,
      timestamp,
      actorId: sanitizePlainText(actorId || 'system', { max: 80, multiline: false }),
      action,
      targetId,
      previousStatus,
      nextStatus,
      reason: neutralizeObservationText(reason || ''),
      prevHash,
    };
    const entryHash = computeRecordFingerprint(core);
    const entry = { ...core, entryHash };
    auditLog.push(entry);
    return entry;
  }

  function getSources() {
    return sources.map((s) => ({ ...s }));
  }

  function getSubmissions() {
    return submissions.map((s) => ({ ...s }));
  }

  function getAuditLog() {
    if (enforceAccessControl) {
      requirePermission('communityHallDispute.audit');
    }
    return auditLog.map((a) => ({ ...a }));
  }

  function ingestSource(payload, { actorId = 'moderator' } = {}) {
    if (enforceAccessControl) {
      requirePermission('communityHallDispute.review');
    }
    const validation = validateSourceRecordPayload(payload);
    if (!validation.ok) {
      return { ok: false, code: 'invalid_source', errors: validation.errors };
    }
    const fingerprint = computeRecordFingerprint({
      url: safeHttpUrl(payload.url),
      issueDate: payload.issueDate,
      jurisdiction: payload.jurisdiction.trim().toLowerCase(),
      sourceName: payload.sourceName.trim().toLowerCase(),
    });
    const duplicate = sources.find((s) => s.fingerprint === fingerprint || (payload.id && s.id === payload.id));
    if (duplicate) {
      return {
        ok: false,
        code: 'duplicate_source',
        error: `Duplicate source already registered (${duplicate.id}).`,
      };
    }
    const record = {
      id: payload.id || computeStableId('src', { fingerprint }),
      fingerprint,
      sourceName: sanitizePlainText(payload.sourceName, { max: 200, multiline: false }),
      authority: sanitizePlainText(payload.authority, { max: 160, multiline: false }),
      authorityLevel: payload.authorityLevel,
      jurisdiction: sanitizePlainText(payload.jurisdiction, { max: 80, multiline: false }),
      localBody: sanitizePlainText(payload.localBody || payload.authority, { max: 140, multiline: false }),
      url: safeHttpUrl(payload.url),
      issueDate: payload.issueDate,
      lastCheckedAt: payload.lastCheckedAt,
      reviewIntervalDays: Number(payload.reviewIntervalDays) || 90,
      volatilityTier: Number(payload.reviewIntervalDays) <= 30 ? 'high' : Number(payload.reviewIntervalDays) <= 90 ? 'medium' : 'low',
      bindingNature: payload.bindingNature || BINDING_NATURE.BINDING_REQUIREMENT,
      reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      uncertaintyNote: sanitizePlainText(payload.uncertaintyNote || '', { max: 400 }),
      conflictNote: sanitizePlainText(payload.conflictNote || '', { max: 400 }),
      conflictsWith: sanitizePlainText(payload.conflictsWith || '', { max: 80, multiline: false }),
      missingFields: Array.isArray(payload.missingFields) ? payload.missingFields.map((f) => sanitizePlainText(f, { max: 60, multiline: false })) : [],
      authoritativeExcerpt: sanitizePlainText(payload.authoritativeExcerpt || '', { max: 1200 }),
      plainExplanation: sanitizePlainText(payload.plainExplanation || '', { max: 800 }),
      authorityMappings: Array.isArray(payload.authorityMappings) ? payload.authorityMappings : ['auth-municipal-estate-revenue'],
    };
    sources.push(record);
    const auditEntry = appendAudit({
      actorId,
      action: 'ingest_source',
      targetId: record.id,
      previousStatus: 'none',
      nextStatus: record.reviewStatus,
      reason: 'New source queued for verification',
    });
    return { ok: true, source: { ...record }, auditEntry };
  }

  function submitCorrectionFlag(payload = {}) {
    if (!payload || typeof payload !== 'object') {
      return { ok: false, code: 'invalid_submission', error: 'Submission payload is required.' };
    }
    if (payload.honeypot || payload.website || payload.hpField) {
      return { ok: false, code: 'spam_detected', error: 'Automated spam submission rejected.' };
    }
    if (hasForbiddenCommunityHallPII(payload)) {
      return {
        ok: false,
        code: 'personal_data_rejected',
        error: 'Remove personal identifiers (Aadhaar, PAN, phone, email, bank/IFSC, UPI, OTP) from public correction submissions.',
      };
    }
    const issueText = neutralizeObservationText(payload.reportedIssue || '');
    if (issueText.length < 10) {
      return {
        ok: false,
        code: 'invalid_submission',
        error: 'Describe the stale rule, fee mismatch, or missing detail in at least 10 characters.',
      };
    }
    if (payload.referenceUrl && !safeHttpUrl(payload.referenceUrl)) {
      return {
        ok: false,
        code: 'invalid_url',
        error: 'Reference URL must start with http:// or https://.',
      };
    }
    const fingerprint = computeRecordFingerprint({
      sourceId: payload.sourceId || '',
      jurisdiction: (payload.jurisdiction || '').toLowerCase(),
      issue: issueText.toLowerCase(),
    });
    const dup = submissions.find((s) => s.fingerprint === fingerprint);
    if (dup) {
      return {
        ok: false,
        code: 'duplicate_submission',
        error: `An identical correction flag (${dup.id}) is already queued for moderation.`,
      };
    }
    const sub = {
      id: computeStableId('sub', { fingerprint, count: submissions.length }),
      fingerprint,
      sourceId: sanitizePlainText(payload.sourceId || '', { max: 80, multiline: false }),
      jurisdiction: sanitizePlainText(payload.jurisdiction || 'All India', { max: 80, multiline: false }),
      localBody: sanitizePlainText(payload.localBody || 'Local Municipal Counter', { max: 100, multiline: false }),
      authority: sanitizePlainText(payload.authority || 'Municipal Hall Office', { max: 120, multiline: false }),
      authorityLevel: VALID_AUTHORITY_LEVELS.has(payload.authorityLevel) ? payload.authorityLevel : 'municipal',
      reportedIssue: issueText,
      reportedIssueSummary: issueText.slice(0, 120),
      proposedCorrection: neutralizeObservationText(payload.proposedCorrection || ''),
      referenceUrl: safeHttpUrl(payload.referenceUrl || ''),
      reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      submittedAt: now(),
      appealHistory: [],
    };
    submissions.push(sub);
    const auditEntry = appendAudit({
      actorId: 'public_submitter',
      action: 'submit_correction_flag',
      targetId: sub.id,
      previousStatus: 'none',
      nextStatus: sub.reviewStatus,
      reason: 'Public correction/staleness observation submitted',
    });
    return { ok: true, submission: { ...sub }, auditEntry };
  }

  function reviewItem(targetId, { nextStatus, reason = '', actorId = 'moderator', actorRole = 'reviewer' } = {}) {
    if (enforceAccessControl) {
      requirePermission('communityHallDispute.review');
    }
    if (!['admin', 'reviewer', 'approver'].includes(String(actorRole || '').toLowerCase())) {
      return { ok: false, code: 'forbidden', error: 'Reviewer or administrator authorization is required.' };
    }
    if (!VALID_REVIEW_STATES.has(nextStatus)) {
      return { ok: false, code: 'invalid_status', error: 'Invalid moderation review status.' };
    }
    const cleanReason = neutralizeObservationText(reason);
    if (cleanReason.length < 5) {
      return { ok: false, code: 'reason_required', error: 'Moderation reason (min 5 chars) is required.' };
    }
    const target =
      sources.find((s) => s.id === targetId) || submissions.find((s) => s.id === targetId);
    if (!target) {
      return { ok: false, code: 'not_found', error: 'Target source or submission not found.' };
    }
    const currentStatus = target.reviewStatus || SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
    const allowed = MODERATION_TRANSITIONS[currentStatus];
    if (!allowed || !allowed.has(nextStatus)) {
      return {
        ok: false,
        code: 'invalid_transition',
        error: `Cannot transition from "${currentStatus}" to "${nextStatus}".`,
      };
    }
    target.reviewStatus = nextStatus;
    target.moderationReason = cleanReason;
    target.moderatedAt = now();
    if (nextStatus === SOURCE_REVIEW_STATES.APPROVED && target.lastCheckedAt) {
      target.lastCheckedAt = now().slice(0, 10);
    }
    const auditEntry = appendAudit({
      actorId,
      action: `moderate_${nextStatus}`,
      targetId: target.id,
      previousStatus: currentStatus,
      nextStatus,
      reason: cleanReason,
    });
    return { ok: true, item: { ...target }, auditEntry };
  }

  function appealItem(targetId, { reason = '', evidenceUrl = '', actorId = 'citizen' } = {}) {
    if (hasForbiddenCommunityHallPII(reason) || hasForbiddenCommunityHallPII(evidenceUrl)) {
      return { ok: false, code: 'personal_data_rejected', error: 'Appeals must not contain personal data.' };
    }
    const cleanReason = neutralizeObservationText(reason);
    if (cleanReason.length < 10) {
      return { ok: false, code: 'reason_required', error: 'Provide at least 10 characters explaining the appeal.' };
    }
    if (evidenceUrl && !safeHttpUrl(evidenceUrl)) {
      return { ok: false, code: 'invalid_url', error: 'Appeal reference URL must start with http:// or https://.' };
    }
    const target =
      sources.find((s) => s.id === targetId) || submissions.find((s) => s.id === targetId);
    if (!target) {
      return { ok: false, code: 'not_found', error: 'Item not found.' };
    }
    if (
      target.reviewStatus !== SOURCE_REVIEW_STATES.REJECTED &&
      target.reviewStatus !== SOURCE_REVIEW_STATES.NEEDS_CORRECTION
    ) {
      return {
        ok: false,
        code: 'appeal_not_eligible',
        error: 'Appeals are available only for rejected or needs_correction records.',
      };
    }
    const prevStatus = target.reviewStatus;
    target.reviewStatus = SOURCE_REVIEW_STATES.AWAITING_VERIFICATION;
    target.appealHistory = [
      ...(Array.isArray(target.appealHistory) ? target.appealHistory : []),
      {
        appealedAt: now(),
        reason: cleanReason,
        evidenceUrl: safeHttpUrl(evidenceUrl),
      },
    ];
    const auditEntry = appendAudit({
      actorId,
      action: 'appeal_submitted',
      targetId: target.id,
      previousStatus: prevStatus,
      nextStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
      reason: cleanReason,
    });
    return { ok: true, item: { ...target }, auditEntry };
  }

  function getReviewQueue() {
    if (enforceAccessControl) {
      requirePermission('communityHallDispute.review');
    }
    return {
      sources: getSources(),
      submissions: getSubmissions(),
    };
  }

  return {
    getSources,
    getSubmissions,
    getAuditLog,
    getReviewQueue,
    ingestSource,
    submitCorrectionFlag,
    reviewItem,
    appealItem,
  };
}

/**
 * Upgrades legacy/v0 state into SCHEMA_VERSION while preserving a rollback snapshot.
 */
export function migrateCommunityHallDisputeState(raw) {
  const base = {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: false,
    intake: {
      facilityCategory: 'barat_ghar_community_hall',
      eventPurpose: 'social_wedding_family',
      authorityProfileId: 'delhi_mcd_barat_ghar',
      jurisdiction: 'Delhi',
      localBodyOrHall: '',
      disputeType: 'booking_rules_check',
      journeyState: 'pre_booking_verification',
      maskedReceiptRef: '',
      bookingDate: '',
      eventDate: '',
      cancellationDate: '',
      inspectionDate: '',
      quotedTariffInr: '',
      paidAmountInr: '',
      depositPaidInr: '',
      depositRefundedInr: '',
      refundReceivedInr: '',
      hasOfficialReceipt: true,
      hasJointInspectionSlip: false,
      observationNotes: '',
    },
    checkedChecklistIds: [],
    attachmentSummaries: [],
    savedDrafts: [],
    summaryDraftText: '',
    userReviewedSummary: false,
    previousVersionSnapshot: null,
  };

  if (!raw || typeof raw !== 'object') return base;

  const isLegacy = raw.schemaVersion !== SCHEMA_VERSION;
  const legacyIntake = raw.intake && typeof raw.intake === 'object' ? raw.intake : raw;
  const rawChecked = Array.isArray(raw.checkedChecklistIds)
    ? raw.checkedChecklistIds
    : Array.isArray(raw.checkedIds)
      ? raw.checkedIds
      : [];

  return {
    schemaVersion: SCHEMA_VERSION,
    consentGranted: Boolean(raw.consentGranted),
    intake: {
      ...base.intake,
      facilityCategory: VALID_FACILITY_IDS.has(legacyIntake.facilityCategory)
        ? legacyIntake.facilityCategory
        : base.intake.facilityCategory,
      eventPurpose: VALID_PURPOSE_IDS.has(legacyIntake.eventPurpose)
        ? legacyIntake.eventPurpose
        : base.intake.eventPurpose,
      authorityProfileId: VALID_PROFILE_IDS.has(legacyIntake.authorityProfileId)
        ? legacyIntake.authorityProfileId
        : base.intake.authorityProfileId,
      jurisdiction:
        typeof legacyIntake.jurisdiction === 'string' && legacyIntake.jurisdiction
          ? sanitizePlainText(legacyIntake.jurisdiction, { max: 80, multiline: false })
          : base.intake.jurisdiction,
      localBodyOrHall: sanitizePlainText(legacyIntake.localBodyOrHall || legacyIntake.hallName || '', {
        max: 140,
        multiline: false,
      }),
      disputeType: VALID_DISPUTE_IDS.has(legacyIntake.disputeType)
        ? legacyIntake.disputeType
        : base.intake.disputeType,
      journeyState: VALID_JOURNEY_IDS.has(legacyIntake.journeyState)
        ? legacyIntake.journeyState
        : base.intake.journeyState,
      maskedReceiptRef: sanitizePlainText(legacyIntake.maskedReceiptRef || '', { max: 40, multiline: false }),
      bookingDate: isValidIsoDate(legacyIntake.bookingDate) ? legacyIntake.bookingDate : '',
      eventDate: isValidIsoDate(legacyIntake.eventDate) ? legacyIntake.eventDate : '',
      cancellationDate: isValidIsoDate(legacyIntake.cancellationDate) ? legacyIntake.cancellationDate : '',
      inspectionDate: isValidIsoDate(legacyIntake.inspectionDate) ? legacyIntake.inspectionDate : '',
      quotedTariffInr: legacyIntake.quotedTariffInr ?? '',
      paidAmountInr: legacyIntake.paidAmountInr ?? '',
      depositPaidInr: legacyIntake.depositPaidInr ?? '',
      depositRefundedInr: legacyIntake.depositRefundedInr ?? '',
      refundReceivedInr: legacyIntake.refundReceivedInr ?? '',
      hasOfficialReceipt:
        typeof legacyIntake.hasOfficialReceipt === 'boolean' ? legacyIntake.hasOfficialReceipt : true,
      hasJointInspectionSlip: Boolean(legacyIntake.hasJointInspectionSlip),
      observationNotes: sanitizePlainText(legacyIntake.observationNotes || '', { max: 900, multiline: true }),
    },
    checkedChecklistIds: [...new Set(rawChecked.filter((x) => typeof x === 'string'))],
    attachmentSummaries: Array.isArray(raw.attachmentSummaries)
      ? raw.attachmentSummaries.map((a) => ({
          id: a.id,
          displayName: a.displayName,
          mime: a.mime || a.mimeType,
          finalBytes: Number(a.finalBytes) || 0,
          sha256: a.sha256,
          removed: Array.isArray(a.removed) ? a.removed : [],
          preparedAt: a.preparedAt || '',
        }))
      : [],
    savedDrafts: Array.isArray(raw.savedDrafts) ? raw.savedDrafts.slice(0, 25) : [],
    summaryDraftText: sanitizePlainText(raw.summaryDraftText || '', { max: 14000, multiline: true }),
    userReviewedSummary: Boolean(raw.userReviewedSummary),
    previousVersionSnapshot: isLegacy
      ? {
          schemaVersion: raw.schemaVersion || 'v0',
          migratedAt: DEFAULT_REFERENCE_DATE,
          payload: {
            facilityCategory: legacyIntake.facilityCategory || '',
            authorityProfileId: legacyIntake.authorityProfileId || '',
            jurisdiction: legacyIntake.jurisdiction || '',
            observationNotes: legacyIntake.observationNotes || '',
            checkedIds: rawChecked,
          },
        }
      : raw.previousVersionSnapshot || null,
  };
}

export function rollbackCommunityHallDisputeState(state) {
  if (!state || typeof state !== 'object' || !state.previousVersionSnapshot) {
    return { ok: false, reason: 'no_snapshot_available', state: migrateCommunityHallDisputeState(state) };
  }
  const snap = state.previousVersionSnapshot;
  return {
    ok: true,
    restoredSchemaVersion: snap.schemaVersion || 'v0',
    payload: { ...snap.payload },
  };
}

/**
 * RBAC-enforced service wrappers checked by accessControl.test.js and client governance views.
 */
export function moderateCommunityHallSource(
  engine,
  targetId,
  { nextStatus, reason = '', actorId = 'admin', actorRole = 'admin' } = {}
) {
  requirePermission('communityHallDispute.review');
  const activeEngine = engine || createSourceGovernanceEngine();
  return activeEngine.reviewItem(targetId, { nextStatus, reason, actorId, actorRole });
}

export function readCommunityHallAuditLog(engine) {
  requirePermission('communityHallDispute.audit');
  const activeEngine = engine || createSourceGovernanceEngine();
  return activeEngine.getAuditLog();
}
