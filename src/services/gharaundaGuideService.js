/**
 * @file gharaundaGuideService.js
 * @description Domain rules, provenance/staleness validator, official-vs-unverified
 * directory separator, adult admission readiness evaluator, localization fallback,
 * listing-report validator, and privacy boundary helpers for the National Trust
 * Gharaunda Group-Home Availability and Admission Guide (#3706).
 */

import {
  GHARAUNDA_ADMISSION_STEPS,
  GHARAUNDA_COST_SCHEDULE,
  GHARAUNDA_DIRECTORY_RECORDS,
  GHARAUNDA_DOCUMENT_CHECKLIST,
  GHARAUNDA_REGISTRATION_TIERS,
  GHARAUNDA_REPORT_REASONS,
  GHARAUNDA_RULE_CATEGORIES,
  GHARAUNDA_SCHEME_RULES,
  GHARAUNDA_STATUSES,
  INDIA_STATES_AND_UTS,
} from '../data/gharaundaGuideData.js';
import {
  MAX_VERIFICATION_AGE_DAYS,
  checkSourceUrl,
  istDay,
  parseDay,
} from './issue2346ResearchFellowshipService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isSensitiveShareText } from '../utils/searchParams.js';

export {
  GHARAUNDA_ADMISSION_STEPS,
  GHARAUNDA_COST_SCHEDULE,
  GHARAUNDA_DIRECTORY_RECORDS,
  GHARAUNDA_DOCUMENT_CHECKLIST,
  GHARAUNDA_REGISTRATION_TIERS,
  GHARAUNDA_REPORT_REASONS,
  GHARAUNDA_RULE_CATEGORIES,
  GHARAUNDA_SCHEME_RULES,
  GHARAUNDA_STATUSES,
  INDIA_STATES_AND_UTS,
  MAX_VERIFICATION_AGE_DAYS,
};

export const NO_VACANCY_GUARANTEE_DISCLAIMER =
  'No Vacancy or Admission Guarantee: Listing the Gharaunda scheme, a State/UT, or a Registered Organisation does NOT mean a bed is currently vacant. Each Gharaunda Centre is capped at 20 standard residents (26 maximum) with a 1:1 BPL/LIG to Above-LIG ratio. Only an active National Trust Registered Organisation (and District Local Level Committee) can confirm live vacancies and run the Individual Assessment Test.';

export const STATUS_LABELS = Object.freeze({
  [GHARAUNDA_STATUSES.ACTIVE]: 'Active',
  [GHARAUNDA_STATUSES.EXPIRED]: 'Expired',
  [GHARAUNDA_STATUSES.PAUSED]: 'Paused',
  [GHARAUNDA_STATUSES.UNAVAILABLE]: 'Unavailable',
  [GHARAUNDA_STATUSES.AWAITING_VERIFICATION]: 'Awaiting Verification',
});

export const REGISTRATION_TIER_LABELS = Object.freeze({
  [GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE]: 'Official Registered Centre Reference',
  [GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION]: 'Unverified / Awaiting RO Verification',
});

const EXTRA_OFFICIAL_HOSTS = Object.freeze([
  'myscheme.gov.in',
  'depwd.gov.in',
  'swavlambancard.gov.in',
  'ngodarpan.gov.in',
]);

const SHAREABLE_FILTER_KEYS = Object.freeze([
  'q',
  'type',
  'status',
  'tier',
  'cat',
  'state',
]);

const EXTRA_PII_PATTERNS = [
  /\b[A-Z]{2}\d{14,18}\b/i, // UDID-like alphanumeric ID
  /\b(?:udid|aadhaar|aadhar|pan|ifsc|account|bank|guardian|medical|hospital|patient)\s*(?:no\.?|number|id|#|:|=)\s*[A-Z0-9-]{4,}/i,
  /\b(?:otp|password|passcode|pin|mpin)\b\s*[:=-]?\s*\S+/i,
  /\b\d{9,18}\b/,
];

const dayDiff = (fromDay, toDay) => {
  const start = new Date(`${fromDay}T00:00:00Z`).getTime();
  const end = new Date(`${toDay}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
};

const ISO_DATE_IN_TEXT_RE = /\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g;

const SYSTEM_DATE_KEYS = new Set([
  'updatedAt',
  'createdAt',
  'observedDate',
  'lastVerifiedDate',
  'publicationDate',
  'effectiveDate',
]);

export function hasForbiddenPersonalData(input) {
  if (input === null || input === undefined) return false;
  if (typeof input === 'string') {
    if (!input.trim()) return false;
    const withoutDates = input.replace(ISO_DATE_IN_TEXT_RE, ' ');
    if (isSensitiveShareText(withoutDates)) return true;
    return EXTRA_PII_PATTERNS.some((re) => re.test(withoutDates));
  }
  if (Array.isArray(input)) {
    return input.some((item) => hasForbiddenPersonalData(item));
  }
  if (typeof input === 'object') {
    return Object.entries(input).some(([key, val]) => {
      if (SYSTEM_DATE_KEYS.has(key)) return false;
      if (
        /\b(aadhaar|pan|phone|mobile|email|otp|password|biometric|bankAccount|ifsc|udidNumber|medicalRecord|residentName|guardianName)\b/i.test(
          key
        )
      ) {
        if (val !== null && val !== undefined && String(val).trim() !== '') return true;
      }
      return hasForbiddenPersonalData(val);
    });
  }
  return false;
}

function evaluateProvenanceAndFreshness(item, now = new Date(), options = {}) {
  if (!item || typeof item !== 'object') {
    return {
      displayStatus: GHARAUNDA_STATUSES.AWAITING_VERIFICATION,
      statusLabel: STATUS_LABELS[GHARAUNDA_STATUSES.AWAITING_VERIFICATION],
      isStale: false,
      provenanceValid: false,
      reasons: ['missing_record'],
      detailsVisible: false,
      transparencyNotice:
        'Awaiting verification: Record metadata is missing.',
    };
  }

  const maxAge = options.maxVerificationAgeDays ?? MAX_VERIFICATION_AGE_DAYS;
  const today = istDay(now);
  const reasons = [];

  if (!item.issuingAuthority || !String(item.issuingAuthority).trim()) {
    reasons.push('missing_issuing_authority');
  }

  const sourceCheck = checkSourceUrl(item.officialSourceUrl, {
    extraHosts: EXTRA_OFFICIAL_HOSTS,
  });
  if (!sourceCheck.ok) {
    reasons.push(sourceCheck.reason);
  }

  let isStale = false;
  const verifiedDay = parseDay(item.lastVerifiedDate);
  if (!verifiedDay) {
    reasons.push('missing_or_invalid_last_verified_date');
  } else if (verifiedDay > today) {
    reasons.push('verified_in_future');
  } else if (dayDiff(verifiedDay, today) > maxAge) {
    isStale = true;
    reasons.push('stale_source');
  }

  if (item.publicationDate) {
    const pubDay = parseDay(item.publicationDate);
    if (!pubDay) reasons.push('invalid_publication_date');
    else if (pubDay > today) reasons.push('published_in_future');
  }

  if (item.effectiveDate) {
    const effDay = parseDay(item.effectiveDate);
    if (!effDay) reasons.push('invalid_effective_date');
  }

  const provenanceValid = reasons.length === 0;
  const rawStatus = Object.values(GHARAUNDA_STATUSES).includes(item.status)
    ? item.status
    : GHARAUNDA_STATUSES.AWAITING_VERIFICATION;

  let displayStatus = rawStatus;
  if (
    isStale &&
    (rawStatus === GHARAUNDA_STATUSES.ACTIVE || rawStatus === GHARAUNDA_STATUSES.UNAVAILABLE)
  ) {
    displayStatus = GHARAUNDA_STATUSES.AWAITING_VERIFICATION;
  } else if (!provenanceValid && !isStale && rawStatus === GHARAUNDA_STATUSES.ACTIVE) {
    displayStatus = GHARAUNDA_STATUSES.AWAITING_VERIFICATION;
  }

  let transparencyNotice = '';
  if (displayStatus === GHARAUNDA_STATUSES.EXPIRED) {
    transparencyNotice =
      'Expired: This rule or listing notice has expired; verify current circulars on thenationaltrust.gov.in.';
  } else if (displayStatus === GHARAUNDA_STATUSES.PAUSED) {
    transparencyNotice =
      'Paused: Admissions or updates under this notice are temporarily paused.';
  } else if (displayStatus === GHARAUNDA_STATUSES.UNAVAILABLE) {
    transparencyNotice =
      'Unavailable / Unverified: Official National Trust RO confirmation is not available for this entry.';
  } else if (displayStatus === GHARAUNDA_STATUSES.AWAITING_VERIFICATION) {
    transparencyNotice = isStale
      ? `Awaiting re-verification: Last verified over ${maxAge} days ago; details are withheld until re-checked against official sources.`
      : 'Awaiting verification: Details are withheld until verified against an official .gov.in / .nic.in source.';
  }

  return {
    displayStatus,
    statusLabel:
      STATUS_LABELS[displayStatus] || STATUS_LABELS[GHARAUNDA_STATUSES.AWAITING_VERIFICATION],
    isStale,
    provenanceValid,
    reasons,
    detailsVisible: displayStatus === GHARAUNDA_STATUSES.ACTIVE && provenanceValid,
    transparencyNotice,
  };
}

export function evaluateGharaundaRule(rule, now = new Date(), options = {}) {
  return evaluateProvenanceAndFreshness(rule, now, options);
}

export function evaluateGharaundaListing(record, now = new Date(), options = {}) {
  const base = evaluateProvenanceAndFreshness(record, now, options);
  const declaredTier =
    record?.registrationTier === GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE
      ? GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE
      : GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION;

  // Never classify an unverified, stale, paused, expired, or non-provenance-valid listing
  // as an active official registered centre.
  const isOfficialRegisteredCentre =
    declaredTier === GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE &&
    base.displayStatus === GHARAUNDA_STATUSES.ACTIVE &&
    base.provenanceValid;

  const effectiveTier = isOfficialRegisteredCentre
    ? GHARAUNDA_REGISTRATION_TIERS.OFFICIAL_REGISTERED_CENTRE
    : GHARAUNDA_REGISTRATION_TIERS.UNVERIFIED_ORGANISATION;

  return {
    ...base,
    registrationTier: effectiveTier,
    registrationTierLabel: REGISTRATION_TIER_LABELS[effectiveTier],
    isOfficialRegisteredCentre,
  };
}

export function getLocalizedGharaundaContent(item, locale = 'en') {
  const normalized =
    typeof locale === 'string' ? locale.toLowerCase().split('-')[0] : 'en';

  if (normalized === 'en') {
    return {
      title: item?.title || '',
      plainTitle: item?.plainTitle || item?.title || '',
      plainLanguageSummary: item?.plainLanguageSummary || '',
      isFallback: false,
      fallbackNotice: '',
    };
  }

  const tr = item?.translations?.[normalized];
  if (tr && (tr.title || tr.plainLanguageSummary)) {
    const missingAny = !tr.title || !tr.plainLanguageSummary;
    return {
      title: tr.title || item?.title || '',
      plainTitle: tr.plainTitle || tr.title || item?.plainTitle || item?.title || '',
      plainLanguageSummary: tr.plainLanguageSummary || item?.plainLanguageSummary || '',
      isFallback: missingAny,
      fallbackNotice: missingAny
        ? `Partial translation in "${normalized}": untranslated rule points remain in English.`
        : 'Summary labels translated; statutory details remain in English for accuracy.',
    };
  }

  return {
    title: item?.title || '',
    plainTitle: item?.plainTitle || item?.title || '',
    plainLanguageSummary: item?.plainLanguageSummary || '',
    isFallback: true,
    fallbackNotice: `Translation unavailable for "${normalized}"; displaying verified English guidance.`,
  };
}

export function filterGharaundaRules(
  rules = GHARAUNDA_SCHEME_RULES,
  { category = 'all', status = 'all', query = '' } = {},
  now = new Date()
) {
  const rawQuery = typeof query === 'string' ? query.trim() : '';
  if (hasForbiddenPersonalData(rawQuery)) {
    return {
      items: [],
      validationError:
        'Search blocked: Do not enter Aadhaar, PAN, UDID numbers, phone numbers, emails, or personal identifiers.',
    };
  }

  const q = rawQuery.toLowerCase();
  const list = Array.isArray(rules) ? rules : [];
  const items = list
    .map((rule) => ({
      rule,
      evaluation: evaluateGharaundaRule(rule, now),
    }))
    .filter(({ rule, evaluation }) => {
      if (category && category !== 'all' && rule.category !== category) return false;
      if (status && status !== 'all' && evaluation.displayStatus !== status) return false;
      if (q) {
        const haystack = [
          rule.title,
          rule.plainTitle,
          rule.plainLanguageSummary,
          rule.summary,
          rule.issuingAuthority,
          ...(Array.isArray(rule.details) ? rule.details : []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

  return { items, validationError: null };
}

export function filterGharaundaListings(
  records = GHARAUNDA_DIRECTORY_RECORDS,
  filters = {},
  now = new Date()
) {
  const rawQuery = typeof filters.query === 'string' ? filters.query.trim() : '';
  if (hasForbiddenPersonalData(rawQuery)) {
    return {
      officialCentres: [],
      unverifiedOrganisations: [],
      allItems: [],
      validationError:
        'Search blocked: Please do not enter Aadhaar, PAN, UDID numbers, phone numbers, emails, or personal identifiers.',
    };
  }

  const q = rawQuery.toLowerCase();
  const jurisdictionType = filters.jurisdictionType || 'all';
  const statusFilter = filters.status || 'all';
  const tierFilter = filters.registrationTier || 'all';
  const jurisdictionCode = (filters.jurisdictionCode || 'all').toUpperCase();

  const evaluated = (Array.isArray(records) ? records : []).map((record) => ({
    record,
    evaluation: evaluateGharaundaListing(record, now),
  }));

  const allItems = evaluated.filter(({ record, evaluation }) => {
    if (jurisdictionType !== 'all' && record.jurisdictionType !== jurisdictionType) {
      return false;
    }
    if (jurisdictionCode !== 'ALL' && record.jurisdictionCode !== jurisdictionCode) {
      return false;
    }
    if (statusFilter !== 'all' && evaluation.displayStatus !== statusFilter) {
      return false;
    }
    if (tierFilter !== 'all' && evaluation.registrationTier !== tierFilter) {
      return false;
    }
    if (q) {
      const haystack = [
        record.jurisdictionCode,
        record.jurisdictionName,
        record.issuingAuthority,
        record.plainLanguageSummary,
        record.capacityDisclosure,
        record.feesDisclosure,
        record.accessibilitySummary,
        ...(Array.isArray(record.facilities)
          ? record.facilities.map((f) => `${f.name} ${f.centreType} ${f.capacityText || ''}`)
          : []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const officialCentres = allItems.filter(
    ({ evaluation }) => evaluation.isOfficialRegisteredCentre
  );
  const unverifiedOrganisations = allItems.filter(
    ({ evaluation }) => !evaluation.isOfficialRegisteredCentre
  );

  return {
    officialCentres,
    unverifiedOrganisations,
    allItems,
    validationError: null,
  };
}

/**
 * Coarse, non-PII admission preparedness check for adults considering Gharaunda.
 * Never predicts admission approval or centre vacancies.
 */
export function evaluateGharaundaAdmissionReadiness(input = {}) {
  const {
    jurisdictionCode = 'IN-CENTRAL',
    ageBand = '18_plus',
    disabilityCategory = 'autism',
    incomeTier = 'bpl_lig',
    hasUdidAndAadhaar = 'yes',
    hasLegalGuardianship = 'unsure',
  } = input;

  if (ageBand === 'under_18') {
    return {
      status: 'under_18_redirect_samarth',
      headline: 'Gharaunda Is for Adults (18+) — Check Samarth or Early Intervention',
      summary:
        'Gharaunda (Group Home for Adults) strictly covers adults aged 18 years and above. For children or adolescents under 18 needing respite or residential care, explore National Trust Samarth or State child-support schemes.',
      documents: ['Proof of Date of Birth', 'Disability Certificate / UDID Card'],
      steps: [
        'Use the Samarth Residential & Respite-Care Navigator (/samarth-navigator) for all-age National Trust respite/residential care norms.',
        'When approaching age 18, apply for a District LLC Legal Guardianship Certificate (Form C/D) if adult guardianship is needed.',
      ],
      disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
    };
  }

  if (disabilityCategory === 'other_rpwd') {
    return {
      status: 'outside_national_trust_act',
      headline: 'Outside the Four National Trust Act, 1999 Disabilities',
      summary:
        'Gharaunda covers Autism, Cerebral Palsy, Intellectual Disability (Mental Retardation), and Multiple Disabilities under the National Trust Act, 1999. Other RPwD Act 2016 disabilities should check State Social Welfare / RPwD adult residential schemes.',
      documents: ['Valid Disability Certificate / UDID Card showing RPwD classification'],
      steps: [
        'Confirm on the UDID card whether Multiple Disabilities including one of the four National Trust conditions applies.',
        'Check your State Disability Commissioner or Social Welfare Department for state-run adult residential homes.',
      ],
      disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
    };
  }

  const documents = [
    'Filled Gharaunda Enrolment Form (from the Registered Organisation)',
    'Proof of Date of Birth (confirming age 18+)',
    'Parent / Guardian Photo ID & Address Proof',
  ];
  const steps = [];

  if (ageBand === 'unsure') {
    steps.push('Verify proof of Date of Birth confirms the applicant is 18 years or older.');
  }

  if (disabilityCategory === 'unsure') {
    steps.push(
      'Confirm the UDID / Disability Certificate lists Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities under the National Trust Act, 1999.'
    );
  }

  if (hasUdidAndAadhaar === 'yes') {
    documents.push('Valid Disability Certificate / UDID Card and Aadhaar Card');
  } else {
    documents.push(
      'Valid Disability Certificate / UDID Card (apply via swavlambancard.gov.in) and Aadhaar Card'
    );
    steps.push(
      'Complete UDID and Aadhaar documentation before formal RO enrolment (exceptions apply only for district-certified orphan/abandoned/crisis cases).'
    );
  }

  if (incomeTier === 'bpl_lig') {
    documents.push('Income Certificate or BPL Ration Card / BPL Certificate');
    steps.push(
      'Confirm with the Registered Organisation whether a BPL/LIG funded seat is currently open under the mandatory 1:1 ratio.'
    );
  } else if (incomeTier === 'orphan_crisis') {
    documents.push(
      'Competent district authority certification of orphan, abandoned, or severe family crisis status'
    );
    steps.push(
      'Ask the Registered Organisation / District LLC to factor the adult into the BPL bracket and trigger concurrent Niramaya Health Insurance enrolment.'
    );
  } else if (incomeTier === 'above_lig') {
    steps.push(
      'Request written Above-LIG terms from the Registered Organisation (monthly fee, security deposit, refund policy, notice period, and medical exclusions) before admission.'
    );
  } else {
    documents.push('Income or BPL Certificate (if applying for subsidized BPL/LIG seats)');
    steps.push('Clarify whether the open slot is BPL/LIG funded or Above-LIG paid under the 1:1 ratio.');
  }

  if (hasLegalGuardianship === 'no' || hasLegalGuardianship === 'unsure') {
    documents.push(
      'District LLC Legal Guardianship Certificate (Form C/D under Section 13(1) of the National Trust Act, 1999, where applicable)'
    );
    steps.push(
      'Check with your District Collectorate Local Level Committee (LLC) whether formal adult legal guardianship is needed before residential admission.'
    );
  } else if (hasLegalGuardianship === 'yes') {
    documents.push('District LLC Legal Guardianship Certificate (Form C/D)');
  }

  steps.push(
    `Verify active National Trust Registered Organisations for ${jurisdictionCode} on thenationaltrust.gov.in and NGO-Darpan, confirm live occupancy against the 20/26 cap, and schedule an Individual PwD Assessment Test with the centre’s Therapist/Counsellor.`
  );

  return {
    status: 'ready_for_assessment_enquiry',
    headline: 'Admission & Assessment Readiness Guide (Subject to Vacancy & Assessment)',
    summary:
      'Use this checklist when approaching an official National Trust Registered Organisation operating a Gharaunda (or Samarth-cum-Gharaunda) Centre. Final admission depends on the Individual Assessment Test and live seat availability within the 20/26 ceiling.',
    documents,
    steps,
    disclaimer: NO_VACANCY_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Validates an outdated or inaccessible listing report.
 * Rejects personal identifiers, requires factual description, and enforces either an official
 * HTTPS source URL (.gov.in/.nic.in) or an explicit `sourceUnavailableConfirmed` acknowledgement.
 */
export function validateListingReportSubmission(form = {}, now = new Date()) {
  const errors = [];

  if (typeof form.website_trap === 'string' && form.website_trap.trim() !== '') {
    errors.push('Automated submission check failed.');
  }

  const listingId = sanitizePlainText(form.listingId || '', { max: 80, multiline: false });
  const listingName = sanitizePlainText(form.listingName || '', { max: 140, multiline: false });
  const jurisdictionCode = sanitizePlainText(form.jurisdictionCode || '', {
    max: 16,
    multiline: false,
  }).toUpperCase();
  const reasonCategory = sanitizePlainText(form.reasonCategory || '', {
    max: 60,
    multiline: false,
  });
  const summary = sanitizePlainText(form.summary || '', { max: 800, multiline: true });
  const rawUrl = typeof form.officialSourceUrl === 'string' ? form.officialSourceUrl.trim() : '';
  const observedDate = typeof form.observedDate === 'string' ? form.observedDate.trim() : '';
  const sourceUnavailableConfirmed = Boolean(form.sourceUnavailableConfirmed);

  if (!listingId) {
    errors.push('Choose a target directory listing or unverified organisation notice.');
  }
  if (!jurisdictionCode) {
    errors.push('Select the State, Union Territory, or Central jurisdiction.');
  }

  const validReasons = new Set(GHARAUNDA_REPORT_REASONS.map((r) => r.id));
  if (!validReasons.has(reasonCategory)) {
    errors.push('Select a valid report reason.');
  }

  if (summary.length < 10) {
    errors.push('Describe the outdated detail or accessibility barrier in at least 10 characters.');
  } else if (hasForbiddenPersonalData(summary)) {
    errors.push(
      'Privacy block: Do not include Aadhaar, PAN, UDID numbers, phone numbers, emails, or personal medical details in a listing report.'
    );
  }

  if (hasForbiddenPersonalData({ listingName, rawUrl })) {
    errors.push('Remove personal identifiers from the report fields.');
  }

  let normalizedSourceUrl = '';
  if (rawUrl) {
    const safeUrl = safeHttpUrl(rawUrl);
    const officialCheck = checkSourceUrl(safeUrl, { extraHosts: EXTRA_OFFICIAL_HOSTS });
    if (!safeUrl || !officialCheck.ok) {
      errors.push(
        'Provide an official HTTPS government/statutory URL (.gov.in or .nic.in), or leave blank and confirm no public official URL is published yet.'
      );
    } else {
      normalizedSourceUrl = safeUrl;
    }
  } else if (!sourceUnavailableConfirmed) {
    errors.push(
      'Provide an official .gov.in / .nic.in source URL or confirm that no updated public circular URL is available yet.'
    );
  }

  let normalizedDate = '';
  if (observedDate) {
    const parsedDay = parseDay(observedDate);
    if (!parsedDay) {
      errors.push('Enter a valid observation or circular date in YYYY-MM-DD format.');
    } else if (parsedDay > istDay(now)) {
      errors.push('Observation or circular date cannot be in the future.');
    } else {
      normalizedDate = parsedDay;
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors, sanitizedReport: null };
  }

  return {
    ok: true,
    errors: [],
    sanitizedReport: {
      id: `gr-rep-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      listingId,
      listingName: listingName || listingId,
      jurisdictionCode,
      reasonCategory,
      summary,
      officialSourceUrl: normalizedSourceUrl || null,
      sourceUnavailableConfirmed,
      observedDate: normalizedDate || istDay(now),
      status: GHARAUNDA_STATUSES.AWAITING_VERIFICATION,
      createdAt: new Date().toISOString(),
    },
  };
}

export function buildShareableGharaundaPath(basePath = '/gharaunda-guide', filters = {}) {
  const params = new URLSearchParams();
  const omitted = [];

  for (const [key, value] of Object.entries(filters || {})) {
    if (!SHAREABLE_FILTER_KEYS.includes(key)) {
      omitted.push(key);
      continue;
    }
    if (value === undefined || value === null || value === '' || value === 'all') {
      continue;
    }
    const str = String(value);
    if (hasForbiddenPersonalData(str)) {
      omitted.push(key);
      continue;
    }
    params.set(key, str);
  }

  const qs = params.toString();
  return {
    urlPath: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

export function buildSafeGharaundaAnalyticsEvent(eventName, payload = {}) {
  const safePayload = {};
  for (const [key, value] of Object.entries(payload || {})) {
    if (
      /note|private|family|guardian|applicant|aadhaar|pan|phone|email|udid|medical|name|summary|report/i.test(
        key
      )
    ) {
      continue;
    }
    if (hasForbiddenPersonalData(value)) {
      continue;
    }
    safePayload[key] = value;
  }
  return {
    event: String(eventName || 'gharaunda_guide_interaction'),
    ...safePayload,
  };
}
