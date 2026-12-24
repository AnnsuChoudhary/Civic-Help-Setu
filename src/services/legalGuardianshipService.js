/**
 * @file legalGuardianshipService.js
 * @description Domain engine, provenance & staleness verification, jurisdiction filtering,
 * step-by-step Local Level Committee (LLC) application planner, translation fallback,
 * and privacy-boundary helpers for the National Trust Legal Guardianship Planner (#3708).
 */

import {
  AGE_STAGE_OPTIONS,
  APPLICANT_ROLE_OPTIONS,
  CONDITION_OPTIONS,
  GUARDIANSHIP_SCOPE_OPTIONS,
  INDIAN_STATES_AND_UTS,
  LEGAL_GUARDIANSHIP_RULES,
  LEGAL_GUARDIANSHIP_STATUSES,
  LLC_JURISDICTION_RECORDS,
  NON_LEGAL_ADVICE_DISCLAIMER,
  RESIDENCE_CONFIRMATION_OPTIONS,
  ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES,
  RULE_CATEGORIES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SUPPORTING_DOCUMENT_CHECKLIST,
} from '../data/legalGuardianshipData.js';
import {
  checkSourceUrl,
  istDay,
  parseDay,
} from './issue2346ResearchFellowshipService.js';
import { matchesJurisdiction, validateJurisdiction } from './jurisdictionService.js';
import { safeHttpUrl } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeSearchQuery } from '../utils/searchParams.js';

export {
  AGE_STAGE_OPTIONS,
  APPLICANT_ROLE_OPTIONS,
  CONDITION_OPTIONS,
  GUARDIANSHIP_SCOPE_OPTIONS,
  INDIAN_STATES_AND_UTS,
  LEGAL_GUARDIANSHIP_RULES,
  LEGAL_GUARDIANSHIP_STATUSES,
  LLC_JURISDICTION_RECORDS,
  NON_LEGAL_ADVICE_DISCLAIMER,
  RESIDENCE_CONFIRMATION_OPTIONS,
  ROLE_BOUNDARY_AND_GRIEVANCE_ROUTES,
  RULE_CATEGORIES,
  STALE_SOURCE_MAX_AGE_DAYS,
  SUPPORTING_DOCUMENT_CHECKLIST,
};

export const PRIVATE_PLANNER_PRIVACY_NOTE =
  'Your planner selections, document checklist ticks, application stage, and private notes stay in browser memory or consent-gated local storage only. They are never added to public maps, analytics, or shareable URLs.';

export const STATUS_LABELS = Object.freeze({
  active: 'Active',
  expired: 'Expired',
  paused: 'Paused',
  unavailable: 'Unavailable',
  awaiting_verification: 'Awaiting Verification',
  awaiting_reverification: 'Needs Re-verification (Stale)',
});

const EXTRA_SENSITIVE_PATTERNS = [
  /\b[A-Z]{2}\d{14,18}\b/i, // UDID card number pattern
  /\b[A-Z]{4}0[A-Z0-9]{6}\b/i, // IFSC code pattern
  /\b(?:udid|aadhaar|aadhar|pan|ifsc|account|acct|bank|passbook|disability\s*cert|certificate|form\s*[ab]|ack|acknowledgement|acknowledgment)\s*[:#=-]?\s*(?=[\w-]*\d)[A-Z0-9-]{4,}/i,
];

const SENSITIVE_OBJECT_KEY_RE =
  /^(?:aadhaar|aadhar|udid|udidNumber|pan|phone|mobile|email|otp|password|passcode|pin|bankAccount|ifsc|medicalRecord|dob|dateOfBirth|fullName|homeAddress|privateNotes|note)$/i;

const SHAREABLE_KEYS = Object.freeze(['tab', 'category', 'status', 'state', 'q']);
const ALLOWED_ANALYTICS_KEYS = Object.freeze([
  'tab',
  'category',
  'status',
  'state',
  'locale',
  'stepCount',
  'pathway',
]);

const dayDiff = (fromDay, toDay) => {
  const start = new Date(`${fromDay}T00:00:00Z`).getTime();
  const end = new Date(`${toDay}T00:00:00Z`).getTime();
  return Math.round((end - start) / 86400000);
};

export function hasSensitivePersonalData(input) {
  if (input === null || input === undefined) return false;
  if (typeof input === 'string') {
    if (!input.trim()) return false;
    if (isSensitiveShareText(input)) return true;
    return EXTRA_SENSITIVE_PATTERNS.some((pattern) => pattern.test(input));
  }
  if (Array.isArray(input)) {
    return input.some((item) => hasSensitivePersonalData(item));
  }
  if (typeof input === 'object') {
    return Object.entries(input).some(([key, val]) => {
      if (SENSITIVE_OBJECT_KEY_RE.test(key) && val !== null && val !== undefined && String(val).trim() !== '') {
        return true;
      }
      return hasSensitivePersonalData(val);
    });
  }
  return false;
}

export function evaluateRecordProvenance(record, referenceDate = new Date(), options = {}) {
  if (!record || typeof record !== 'object') {
    return {
      provenanceValid: false,
      displayStatus: 'unavailable',
      effectiveLabel: 'unavailable',
      statusLabel: STATUS_LABELS.unavailable,
      isStale: false,
      detailsVisible: false,
      reasons: ['missing_record'],
      transparencyNotice: 'Unavailable: Record data is missing or malformed.',
    };
  }

  const maxAgeDays = options.maxVerificationAgeDays ?? STALE_SOURCE_MAX_AGE_DAYS;
  const today = istDay(referenceDate);
  const reasons = [];

  if (!record.issuingAuthority || !String(record.issuingAuthority).trim()) {
    reasons.push('missing_issuing_authority');
  }

  const sourceCheck = checkSourceUrl(record.officialSourceUrl);
  if (!sourceCheck.ok || !safeHttpUrl(record.officialSourceUrl)) {
    reasons.push(sourceCheck.reason || 'invalid_source_url');
  }

  if (record.publicationDate !== undefined && record.publicationDate !== null && !parseDay(record.publicationDate)) {
    reasons.push('invalid_publication_date');
  }
  if (record.effectiveDate !== undefined && record.effectiveDate !== null && !parseDay(record.effectiveDate)) {
    reasons.push('invalid_effective_date');
  }

  const jErrors = validateJurisdiction(record.jurisdiction);
  if (jErrors.length > 0) {
    reasons.push('invalid_jurisdiction');
  }

  let isStale = false;
  const verifiedDay = parseDay(record.lastVerifiedAt);
  if (!verifiedDay) {
    reasons.push('missing_or_invalid_last_verified_date');
  } else if (verifiedDay > today) {
    reasons.push('verified_in_future');
  } else if (dayDiff(verifiedDay, today) > maxAgeDays) {
    isStale = true;
    reasons.push('stale_source');
  }

  const provenanceValid = reasons.length === 0;
  const rawStatus = LEGAL_GUARDIANSHIP_STATUSES.includes(record.status)
    ? record.status
    : 'unavailable';

  let displayStatus = rawStatus;
  if (isStale && (rawStatus === 'active' || rawStatus === 'unavailable')) {
    displayStatus = 'awaiting_verification';
  } else if (!provenanceValid && !isStale && rawStatus === 'active') {
    displayStatus = 'awaiting_verification';
  }

  const effectiveLabel =
    isStale && rawStatus === 'active' ? 'awaiting_reverification' : displayStatus;

  let transparencyNotice = '';
  if (rawStatus === 'expired') {
    transparencyNotice =
      'Expired: This statutory notice or guideline version has expired. Verify the active rule on thenationaltrust.gov.in.';
  } else if (rawStatus === 'paused') {
    transparencyNotice =
      'Paused: This workflow or channel is temporarily paused pending an official circular.';
  } else if (rawStatus === 'unavailable') {
    transparencyNotice =
      'Unavailable: Verified local LLC details could not be confirmed for this entry.';
  } else if (displayStatus === 'awaiting_verification' && isStale) {
    transparencyNotice = `Needs re-verification: Source verification is older than ${maxAgeDays} days. Confirm current rules on thenationaltrust.gov.in before acting.`;
  } else if (displayStatus === 'awaiting_verification') {
    transparencyNotice =
      'Awaiting verification: Local LLC office details, schedules, or fee rules are pending verification against an official directory and are never inferred.';
  }

  const detailsVisible = displayStatus === 'active' && provenanceValid && !isStale;

  return {
    provenanceValid,
    displayStatus,
    effectiveLabel,
    statusLabel: STATUS_LABELS[effectiveLabel] || STATUS_LABELS.awaiting_verification,
    isStale,
    detailsVisible,
    reasons,
    transparencyNotice,
  };
}

export function getLocalizedRuleContent(rule, locale = 'en') {
  const normalized = typeof locale === 'string' ? locale.toLowerCase().split('-')[0] : 'en';
  if (normalized === 'en') {
    return {
      title: rule?.title || '',
      plainLanguageSummary: rule?.plainLanguageSummary || '',
      isFallback: false,
      fallbackNotice: '',
    };
  }
  const translated = rule?.translations?.[normalized];
  if (translated && (translated.title || translated.plainLanguageSummary)) {
    return {
      title: translated.title || rule?.title || '',
      plainLanguageSummary: translated.plainLanguageSummary || rule?.plainLanguageSummary || '',
      isFallback: false,
      fallbackNotice: 'Detailed legal clauses below stay in English to preserve statutory accuracy.',
    };
  }
  return {
    title: rule?.title || '',
    plainLanguageSummary: rule?.plainLanguageSummary || '',
    isFallback: true,
    fallbackNotice: `No reviewed ${normalized.toUpperCase()} translation is available yet; showing verified English guidance.`,
  };
}

export function filterGuardianshipRules({
  rules = LEGAL_GUARDIANSHIP_RULES,
  category = 'all',
  status = 'all',
  state = 'all',
  query = '',
  referenceDate = new Date(),
} = {}) {
  const list = Array.isArray(rules) ? rules : [];
  const normalizedQuery = normalizeSearchQuery(query).trim();

  if (hasSensitivePersonalData(normalizedQuery)) {
    return {
      items: [],
      validationError:
        'Search blocked: Please do not enter Aadhaar, UDID numbers, PAN, phone numbers, emails, or case/reference IDs.',
    };
  }

  const q = normalizedQuery.toLowerCase();
  const stateFilter = !state || state === 'all' ? 'All' : state;

  const items = list
    .map((rule) => ({
      rule,
      evaluation: evaluateRecordProvenance(rule, referenceDate),
    }))
    .filter(({ rule, evaluation }) => {
      if (category && category !== 'all' && rule.category !== category) return false;
      if (status && status !== 'all') {
        if (evaluation.effectiveLabel !== status && evaluation.displayStatus !== status) return false;
      }
      if (!matchesJurisdiction(rule, { state: stateFilter })) return false;
      if (q) {
        const haystack = [
          rule.title,
          rule.plainLanguageSummary,
          rule.issuingAuthority,
          rule.publicationBasis,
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

export function filterLlcJurisdictions({
  records = LLC_JURISDICTION_RECORDS,
  state = 'all',
  jurisdictionType = 'all',
  status = 'all',
  query = '',
  referenceDate = new Date(),
} = {}) {
  const list = Array.isArray(records) ? records : [];
  const normalizedQuery = normalizeSearchQuery(query).trim();

  if (hasSensitivePersonalData(normalizedQuery)) {
    return {
      items: [],
      validationError:
        'Search blocked: Please do not enter personal identifiers such as Aadhaar, UDID numbers, phone numbers, or emails.',
    };
  }

  const q = normalizedQuery.toLowerCase();
  const stateFilter = !state || state === 'all' ? 'All' : state;

  const items = list
    .map((record) => ({
      record,
      evaluation: evaluateRecordProvenance(record, referenceDate),
    }))
    .filter(({ record, evaluation }) => {
      if (jurisdictionType && jurisdictionType !== 'all' && record.jurisdictionType !== jurisdictionType) {
        return false;
      }
      if (stateFilter !== 'All') {
        if (stateFilter === 'IN-CENTRAL') {
          if (record.jurisdictionCode !== 'IN-CENTRAL') return false;
        } else {
          // When filtering by a specific State/UT, match exact state or central statutory baseline unless type restricts it
          if (record.jurisdiction?.level === 'state') {
            if (!matchesJurisdiction(record, { state: stateFilter })) return false;
          } else if (jurisdictionType === 'state_or_ut') {
            return false;
          }
        }
      }
      if (status && status !== 'all') {
        if (evaluation.effectiveLabel !== status && evaluation.displayStatus !== status) return false;
      }
      if (q) {
        const haystack = [
          record.jurisdictionName,
          record.jurisdictionCode,
          record.issuingAuthority,
          record.plainLanguageSummary,
          record.llcContactSummary,
          record.grievanceRoute,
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

export function generateGuardianshipApplicationPlan({
  condition = '',
  ageStage = '',
  applicantRole = '',
  scope = 'unsure',
  wardFemaleWithMarriedMaleApplicant = 'no',
  residenceStatus = 'same_district',
  state = 'all',
} = {}) {
  const missingFields = [];
  if (!condition) missingFields.push('disability category');
  if (!ageStage) missingFields.push('age stage');
  if (!applicantRole) missingFields.push('applicant or review role');

  if (missingFields.length > 0) {
    return {
      status: 'incomplete',
      validationError: `Please select: ${missingFields.join(', ')}.`,
      headline: 'Complete the required non-identifying selections above',
      steps: [],
      documents: [],
      warnings: [],
      disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
    };
  }

  const condMeta = CONDITION_OPTIONS.find((item) => item.id === condition);
  if (!condMeta) {
    return {
      status: 'invalid',
      validationError: 'Selected disability category is not recognized.',
      headline: 'Unrecognized selection',
      steps: [],
      documents: [],
      warnings: [],
      disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
    };
  }

  const stateLabel = state && state !== 'all' ? state : 'your State / UT (confirm district)';

  if (condition === 'other_rpwd') {
    return {
      status: 'outside_national_trust_act',
      validationError: '',
      headline: 'Outside National Trust Act Section 14 — Check RPwD Act Section 14 Limited Guardianship',
      summary:
        'The National Trust Act, 1999 (and Local Level Committees) covers only Autism, Cerebral Palsy, Intellectual Disability, and Multiple Disabilities. For other benchmark or specified disabilities, check limited guardianship under Section 14 of the RPwD Act, 2016 before the District Court or State-notified Designated Authority.',
      steps: [
        {
          stepNumber: 1,
          title: 'Confirm exact disability classification on the UDID / Disability Certificate',
          detail:
            'If one of the four National Trust conditions is also present alongside another condition (Multiple Disabilities), ask the medical board whether the certificate reflects Multiple Disabilities under the National Trust framework.',
          sourceRef: 'https://swavlambancard.gov.in/',
        },
        {
          stepNumber: 2,
          title: 'Explore RPwD Act, 2016 Section 14 Limited Guardianship',
          detail:
            'Under RPwD Act Section 14, a District Court or State-notified Designated Authority considers joint decision-making (limited guardianship) or total support where required.',
          sourceRef: 'https://depwd.gov.in/',
        },
        {
          stepNumber: 3,
          title: 'Seek free legal aid before filing a court petition',
          detail:
            'Visit your District Legal Services Authority (DLSA) or Civic Help Setu’s Legal Aid Guide (/legal-aid-guide) before initiating court proceedings.',
          sourceRef: 'https://depwd.gov.in/',
        },
      ],
      documents: [
        'Valid Disability Certificate / UDID Card',
        'Identity and residence proof (present only to official court / DLSA officer)',
      ],
      warnings: [
        'Do not submit a National Trust Form A to an LLC unless one of the four covered National Trust conditions applies.',
      ],
      disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
    };
  }

  if (ageStage === 'minor_under_18') {
    return {
      status: 'minor_natural_guardian_context',
      validationError: '',
      headline: 'Under Age 18: Natural Guardianship Applies Before Majority',
      summary:
        'While a person with disability is under 18, parents act as natural guardians under applicable minority/family laws. National Trust legal guardianship under Section 14 is designed for adults (18+) once minority guardianship ends.',
      steps: [
        {
          stepNumber: 1,
          title: 'Verify UDID & Disability Certificate records early',
          detail:
            'Ensure the Disability Certificate / UDID reflects the National Trust condition accurately and track any age-based reassessment dates.',
          sourceRef: 'https://swavlambancard.gov.in/',
        },
        {
          stepNumber: 2,
          title: 'Plan ahead for transition at age 18',
          detail:
            'Review Local Level Committee (LLC) requirements for ' +
            stateLabel +
            ' ahead of the ward’s 18th birthday; confirm with the district LLC when Form A may be submitted.',
          sourceRef: 'https://nationaltrust.nic.in/faqs-on-legal-guardianship/',
        },
        {
          stepNumber: 3,
          title: 'Check related support schemes in the meantime',
          detail:
            'Parents of minors can check Niramaya Health Insurance (/niramaya-guide) and Caregiver Benefits (/caregiver-benefits) without waiting for adult guardianship.',
          sourceRef: 'https://thenationaltrust.gov.in/',
        },
      ],
      documents: [
        'UDID Card / Disability Certificate',
        'Birth Certificate / age record',
      ],
      warnings: [
        'If neither parent is alive or available for a minor, consult the Child Welfare Committee / District Legal Services Authority (/legal-aid-guide) under applicable minority guardianship law.',
      ],
      disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
    };
  }

  if (applicantRole === 'existing_review_or_removal') {
    return {
      status: 'review_or_removal_pathway',
      validationError: '',
      headline: 'Review, Modification, or Section 17 Removal Pathway',
      summary:
        'Existing Form B guardianship orders remain governed by the issuing Local Level Committee (LLC). For guardian changes, relocation updates, Section 16 returns, or abuse/neglect concerns under Section 17, approach the competent LLC directly.',
      steps: [
        {
          stepNumber: 1,
          title: 'Inspect the existing Form B certificate & authorized scope',
          detail:
            'Check the exact scope recorded on Form B (care of person, property management, or both), any conditions stated in the order, and the issuing LLC district.',
          sourceRef: 'https://nationaltrust.nic.in/guardianship/',
        },
        {
          stepNumber: 2,
          title: 'Check Section 16 compliance (Forms C & D)',
          detail:
            'Confirm whether the 6-month initial property inventory (Form C) and annual financial-year accounts (Form D, within 3 months of FY close) have been filed with the LLC.',
          sourceRef: 'https://www.indiacode.nic.in/handle/123456789/1951',
        },
        {
          stepNumber: 3,
          title: 'File modification, replacement, or Section 17 removal application',
          detail:
            'Under Section 17, a parent, relative, or Registered Organisation may petition the LLC to remove a guardian for abuse, neglect, or misuse of property. If a guardian died or the ward moved districts, request replacement/transfer instructions from the LLC.',
          sourceRef: 'https://nationaltrust.nic.in/faqs-on-legal-guardianship/',
        },
        {
          stepNumber: 4,
          title: 'Escalate inaction or rights violations if unresolved',
          detail:
            'Escalate unresolved LLC delays to the District Magistrate/Collector (LLC Chair), National Trust Head Office (thenationaltrust.gov.in), Disability Commissioner (/disability-grievance-navigator), CPGRAMS, or DLSA (/legal-aid-guide).',
          sourceRef: 'https://pgportal.gov.in/',
        },
      ],
      documents: [
        'Copy of existing Form B Guardianship Certificate (do not share publicly)',
        'Records of Form C / Form D filings or written factual chronology (for Section 17 petition)',
        'Official acknowledgement receipts from the issuing LLC',
      ],
      warnings: [
        'No fixed national expiry date applies universally to Form B; always confirm local order conditions with the issuing LLC.',
      ],
      disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
    };
  }

  const applicantNotes = {
    parent_joint_or_single:
      'Parents may apply jointly under Regulation 11, or singly where the other parent is deceased, divorced, legally separated, deserted, or convicted (keep supporting proof ready).',
    sibling_or_relative:
      'Siblings or other relatives may apply under Regulation 11 when parents are deceased, deserted, or unable to act; confirm relationship and absence proof required by the LLC.',
    registered_organisation:
      'A National Trust Registered Organisation may apply under Section 14(2), subject to guardian consent unless the person is destitute/abandoned under the Regulations.',
    unsure:
      'Confirm whether a parent, eligible relative, or Registered Organisation is applying under Regulation 11 before completing Form A.',
  };

  const jurisdictionDetail =
    residenceStatus === 'same_district'
      ? `Confirm the active District Magistrate / Collector-chaired LLC for ${stateLabel} on thenationaltrust.gov.in where the person with disability ordinarily resides.`
      : 'Jurisdiction needs confirmation before filing: do not rely on a past address. Confirm with the National Trust portal or both District Collector offices which district LLC covers the ward’s current ordinary residence.';

  const includesProperty = scope === 'person_and_property' || scope === 'property_only' || scope === 'unsure';

  const documents = [
    'Disability Certificate or UDID Card confirming Autism, Cerebral Palsy, Intellectual Disability, or Multiple Disabilities',
    'Proof of Date of Birth / age (18+ for adult guardianship; or advance prep if approaching 18)',
    'Current residence proof for both the person with disability and the proposed guardian',
    'Form A (Part A) with proposed guardian written consent, Indian citizenship & sound-mind declarations',
  ];

  if (applicantRole === 'sibling_or_relative' || applicantRole === 'registered_organisation') {
    documents.push(
      'Parent absence/consent proof required under Regulation 11 / Section 14(2)'
    );
  }
  if (wardFemaleWithMarriedMaleApplicant === 'yes') {
    documents.push(
      'Spouse co-guardian consent & particulars (per National Trust guideline where a married male relative applies for a female ward — verify with LLC)'
    );
  }
  if (includesProperty) {
    documents.push(
      'Form A (Part B) movable/immovable property details with local revenue authority certification (confirm exact revenue officer endorsement with LLC)'
    );
  }

  const warnings = [];
  if (condition === 'unsure') {
    warnings.push(
      'Verify that the official Disability Certificate / UDID specifically records one of the four National Trust Act conditions before filing Form A.'
    );
  }
  if (ageStage === 'approaching_18') {
    warnings.push(
      'Because the person is not yet 18, prepare checklists now and confirm with your district LLC when Form A intake is accepted around the 18th birthday.'
    );
  }
  if (wardFemaleWithMarriedMaleApplicant === 'yes') {
    warnings.push(
      'National Trust guidelines specify that a single male is not appointed sole guardian for a female ward; if a married male applicant applies, confirm spouse co-guardian requirements with the LLC.'
    );
  }
  if (residenceStatus !== 'same_district') {
    warnings.push(
      'LLC territorial jurisdiction is not inferred automatically; verify the district LLC on thenationaltrust.gov.in before filing.'
    );
  }

  const steps = [
    {
      stepNumber: 1,
      title: 'Confirm National Trust statutory scope & the person’s preferences',
      detail: `${condMeta.detail} Under Section 14(3), the LLC checks whether a guardian is needed and for which specific purposes—respect the person’s independent choices wherever possible.`,
      sourceRef: 'https://www.indiacode.nic.in/handle/123456789/1951',
    },
    {
      stepNumber: 2,
      title: 'Verify District Local Level Committee (LLC) Jurisdiction',
      detail: jurisdictionDetail,
      sourceRef: 'https://nationaltrust.nic.in/about-local-level-committee/',
    },
    {
      stepNumber: 3,
      title: 'Confirm eligible applicant & proposed guardian (Regulations 11–12)',
      detail: `${applicantNotes[applicantRole] || applicantNotes.unsure} Proposed guardians must be Indian citizens aged 18+, of sound mind, and live in proximity to support care.`,
      sourceRef: 'https://nationaltrust.nic.in/guardianship/',
    },
    {
      stepNumber: 4,
      title: 'Assemble Form A (Part A & Part B if property) and supporting enclosures',
      detail: includesProperty
        ? 'Prepare Form A Part A and Part B (asset inventory certified by local revenue authority as required by the LLC), plus UDID/Disability Certificate, age, residence, and consent records.'
        : 'Prepare Form A Part A with UDID/Disability Certificate, age proof, residence proof, and signed proposed-guardian consent.',
      sourceRef: 'https://thenationaltrust.gov.in/',
    },
    {
      stepNumber: 5,
      title: 'Submit via official National Trust portal / LLC & attend verification',
      detail:
        'Check whether your district LLC requires online filing on thenationaltrust.gov.in, physical copies, or both. The LLC (DM/DC Chair, RO member, PwD member) may conduct counseling or a home inquiry before issuing Form B.',
      sourceRef: 'https://nationaltrust.nic.in/about-local-level-committee/',
    },
    {
      stepNumber: 6,
      title: 'Follow Form B role boundaries & file Forms C and D on time',
      detail:
        'Act strictly within the care/property limits in Form B (Section 15). Under Section 16 & Rule 27, submit Form C within 6 months of appointment and Form D annually within 3 months of each financial year close.',
      sourceRef: 'https://nationaltrust.nic.in/faqs-on-legal-guardianship/',
    },
  ];

  return {
    status: 'llc_application_plan_ready',
    validationError: '',
    headline: `Prepared ${steps.length}-Step National Trust LLC Application Plan (${stateLabel})`,
    summary:
      'Use this non-identifying preparation plan to verify jurisdiction, assemble Form A enclosures, understand guardian role limits, and track post-appointment Form C/D compliance.',
    steps,
    documents,
    warnings,
    disclaimer: NON_LEGAL_ADVICE_DISCLAIMER,
  };
}

export function buildSafeGuardianshipShareUrl(
  basePath = '/legal-guardianship-planner',
  state = {}
) {
  const params = new URLSearchParams();
  const omitted = [];

  for (const [key, value] of Object.entries(state || {})) {
    if (value === undefined || value === null || value === '' || value === 'all') {
      continue;
    }
    if (!SHAREABLE_KEYS.includes(key)) {
      omitted.push(key);
      continue;
    }
    const text = String(value).trim();
    if (hasSensitivePersonalData(text)) {
      omitted.push(key);
      continue;
    }
    if (key === 'state' && text !== 'IN-CENTRAL' && !INDIAN_STATES_AND_UTS.includes(text)) {
      omitted.push(key);
      continue;
    }
    params.set(key, text.slice(0, 100));
  }

  const query = params.toString();
  return {
    path: query ? `${basePath}?${query}` : basePath,
    omitted,
  };
}

export function buildSafeGuardianshipAnalyticsEvent(eventName, payload = {}) {
  const safe = {
    event: typeof eventName === 'string' && eventName.trim() ? eventName.trim() : 'lgp_event',
  };

  for (const [key, value] of Object.entries(payload || {})) {
    if (!ALLOWED_ANALYTICS_KEYS.includes(key)) continue;
    if (value === null || value === undefined || value === '') continue;
    if (typeof value === 'string' && hasSensitivePersonalData(value)) continue;
    safe[key] = typeof value === 'string' ? value.slice(0, 80) : value;
  }

  return safe;
}
