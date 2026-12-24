/**
 * Domain service for the DDRS Service Provider Directory (#3709).
 *
 * Design & verification guarantees:
 * - Deterministic, pure functions with injectable `referenceDate` for reproducible
 *   180-day staleness detection and status labelling.
 * - Strictly distinguishes DDRS-funded / recognised non-governmental organisations
 *   (`ddrs_funded_ngo`) from government offices, DDRCs, and statutory bodies.
 * - Never implies that DDRS Grant-in-Aid guarantees service quality, staffing,
 *   or seat vacancies.
 * - Enforces minimum personal-data collection and isolates private enquiry notes
 *   and sensitive patterns from shareable URLs, public maps, and analytics.
 */

import { INDIAN_STATES_AND_UTS } from '../data/jurisdictions.js';
import {
  DDRS_CORRECTION_REASONS,
  DDRS_DIRECTORY_RECORDS,
  DDRS_ENTITY_TYPES,
  DDRS_SCHEME_RULES,
  DDRS_SERVICE_CATEGORIES,
  DDRS_STATUSES,
  STALE_SOURCE_MAX_AGE_DAYS,
} from '../data/ddrsDirectoryData.js';
import {
  getApplicabilityLabel,
  getApplicabilityLevel,
  matchesJurisdiction,
  normalizeJurisdiction,
  validateJurisdiction,
} from './jurisdictionService.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isSensitiveShareText, normalizeSearchQuery } from '../utils/searchParams.js';

export const MAX_NOTE_LENGTH = 800;

export const NON_GUARANTEE_DISCLAIMER =
  'Informational guide only. DDRS Grant-in-Aid listing never guarantees service quality, current specialist staffing, admission, or open vacancies; confirm current status directly with the organisation or District Welfare Office.';

export const NGO_VS_GOVT_DISCLAIMER =
  'Organisations funded under DDRS are independent non-governmental Implementing Agencies (NGOs/VOs) — NOT government offices, District Hospitals, or statutory authorities.';

export const PRIVATE_NOTES_BOUNDARY_NOTE =
  'Private enquiry notes, checklist ticks, and readiness answers stay strictly on this device and are excluded from shareable URLs, public maps, and analytics.';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86400000;

const EXTRA_PRIVACY_PATTERNS = Object.freeze([
  {
    code: 'udid_number',
    label: 'UDID / state disability card identifier',
    regex: /\b(?:[A-Z]{2}\d{14,18}|(?:udid|swavlamban|disability\s*id|crr)\s*(?:no\.?|number|id|#)?\s*[:=#-]?\s*[A-Z0-9/-]{5,})\b/i,
  },
  {
    code: 'bank_or_ifsc',
    label: 'bank account or IFSC details',
    regex: /\b(?:ifsc\s*[:=#-]?\s*[A-Z]{4}0[A-Z0-9]{6}|bank\s*(?:account|a\/c|no\.?)\s*[:=#-]?\s*\d{6,})\b/i,
  },
  {
    code: 'beneficiary_or_dob',
    label: 'personal name or date of birth',
    regex: /\b(?:beneficiary\s+name|applicant\s+name|child(?:'s)?\s+name|patient\s+name|dob|date\s+of\s+birth|born\s+on)\s*[:=#-]?\s*[A-Za-z0-9./-]{2,}/i,
  },
  {
    code: 'clinical_diagnosis',
    label: 'clinical diagnosis or medical record details',
    regex: /\b(?:diagnosed\s+with|clinical\s+diagnosis|iq\s+score|dsm-?5|icd-?1[01]|mri\s+report|prescription)\b/i,
  },
  {
    code: 'base64_attachment',
    label: 'embedded file or document bytes',
    regex: /data:(?:application|image)\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]{24,}/i,
  },
]);

/**
 * Checks user-entered text for personal identifiers, bank details, or clinical notes
 * so private data is never stored or leaked into URLs, maps, or correction requests.
 */
export function checkDdrsPrivacyBoundary(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return { blocked: false, reasons: [] };

  const reasons = [];
  for (const rule of EXTRA_PRIVACY_PATTERNS) {
    if (rule.regex.test(text)) {
      reasons.push(rule.label);
    }
  }
  // Allow factual ISO calendar dates (YYYY-MM-DD) in notes and correction requests
  // while still blocking DOBs (caught above) and 8+ digit IDs/phones/Aadhaar.
  const withoutIsoDates = text.replace(
    /\b(?:19|20)\d{2}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b/g,
    ' '
  );
  if (isSensitiveShareText(withoutIsoDates)) {
    reasons.push('personal identifier, Aadhaar/PAN, phone, email, or credential');
  }
  return {
    blocked: reasons.length > 0,
    reasons: [...new Set(reasons)],
  };
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string') return false;
  const match = ISO_DATE_RE.exec(value.trim());
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

export function getSourceAgeDays(lastVerifiedDate, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerifiedDate)) return null;
  const verifiedMs = Date.parse(`${lastVerifiedDate}T00:00:00Z`);
  const ref =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate}T00:00:00Z`)
        : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) return null;
  const refDayMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  return Math.floor((refDayMs - verifiedMs) / DAY_MS);
}

export function isSourceStale(
  lastVerifiedDate,
  referenceDate = new Date(),
  maxAgeDays = STALE_SOURCE_MAX_AGE_DAYS
) {
  const ageDays = getSourceAgeDays(lastVerifiedDate, referenceDate);
  if (ageDays === null || ageDays < 0) return true;
  return ageDays > maxAgeDays;
}

/**
 * Computes transparent effective lifecycle status, 180-day staleness flag,
 * and whether un-rechecked operational details may be relied upon.
 */
export function evaluateDdrsRecordStatus(
  record,
  referenceDate = new Date(),
  maxAgeDays = STALE_SOURCE_MAX_AGE_DAYS
) {
  if (!record || typeof record !== 'object') {
    return {
      effectiveStatus: 'unavailable',
      isStale: true,
      ageDays: null,
      hasValidSourceUrl: false,
      canShowVerifiedOperationalDetails: false,
      transparencyMessage: 'Record metadata is unavailable.',
    };
  }

  const safeUrl = safeHttpUrl(record.officialSourceUrl);
  const hasValidSourceUrl = Boolean(safeUrl);
  const rawStatus = DDRS_STATUSES.includes(record.status) ? record.status : 'awaiting_verification';
  const hasVerifiedDate = isValidIsoDate(record.lastVerifiedDate);
  const ageDays = getSourceAgeDays(record.lastVerifiedDate, referenceDate);
  const isStale = isSourceStale(record.lastVerifiedDate, referenceDate, maxAgeDays);

  let effectiveStatus = rawStatus;
  if (!hasValidSourceUrl) {
    effectiveStatus = 'unavailable';
  } else if (rawStatus === 'active' && !hasVerifiedDate) {
    effectiveStatus = 'awaiting_verification';
  }

  let canShowVerifiedOperationalDetails = false;
  let transparencyMessage;

  if (effectiveStatus === 'active' && !isStale) {
    canShowVerifiedOperationalDetails = true;
    transparencyMessage = `Verified against official record on ${record.lastVerifiedDate}.`;
  } else if (effectiveStatus === 'active' && isStale) {
    transparencyMessage = `Needs re-verification: last verified ${ageDays ?? 'unknown'} days ago (exceeds ${maxAgeDays}-day threshold). Do not rely on older operational details until re-checked.`;
  } else if (effectiveStatus === 'awaiting_verification') {
    transparencyMessage =
      'Awaiting verification: official historical grant release is documented, while live current-year sanction, staffing, and seat availability require confirmation with DEPwD e-Anudaan or the District Welfare Office.';
  } else if (effectiveStatus === 'paused') {
    transparencyMessage =
      'Paused / conditional: public listing is paused pending current State scrutiny or compliance confirmation. Confirm directly with the District Social Welfare Office.';
  } else if (effectiveStatus === 'expired') {
    transparencyMessage =
      'Expired / superseded: this guideline or grant cycle is no longer current. Refer to the active October 2024 DDRS guidelines.';
  } else {
    transparencyMessage =
      'Unavailable: official operational data (such as live vacancies or fee schedules) is not published here and is never estimated.';
  }

  return {
    effectiveStatus,
    isStale,
    ageDays,
    hasValidSourceUrl,
    canShowVerifiedOperationalDetails,
    transparencyMessage,
  };
}

/**
 * Validates provenance fields on an individual factual DDRS scheme rule.
 */
export function validateDdrsRuleProvenance(rule) {
  const errors = [];
  if (!rule || typeof rule !== 'object') {
    return ['Rule entry must be an object.'];
  }
  if (!rule.id || typeof rule.id !== 'string') errors.push('Missing rule id.');
  if (!rule.title || typeof rule.title !== 'string') errors.push('Missing rule title.');
  if (!rule.issuingAuthority || typeof rule.issuingAuthority !== 'string') {
    errors.push('Missing issuingAuthority.');
  }
  if (!safeHttpUrl(rule.officialSourceUrl)) errors.push('Invalid officialSourceUrl.');
  if (rule.publicationDate !== null && !isValidIsoDate(rule.publicationDate)) {
    errors.push('publicationDate must be YYYY-MM-DD or null.');
  }
  if (rule.effectiveDate !== null && !isValidIsoDate(rule.effectiveDate)) {
    errors.push('effectiveDate must be YYYY-MM-DD or null.');
  }
  if (!isValidIsoDate(rule.lastVerifiedDate)) errors.push('Invalid lastVerifiedDate.');
  if (!DDRS_STATUSES.includes(rule.status)) errors.push('Invalid lifecycle status.');
  const jErrors = validateJurisdiction(rule.jurisdiction);
  jErrors.forEach((msg) => errors.push(`Rule jurisdiction: ${msg}`));
  return errors;
}

/**
 * Validates provenance, entity-type separation, and non-guarantee invariants on a directory record.
 */
export function validateDdrsRecordProvenance(record) {
  const errors = [];
  if (!record || typeof record !== 'object') {
    return ['Record must be an object.'];
  }
  if (!record.id || typeof record.id !== 'string') errors.push('Missing record id.');
  if (!record.organisationName || typeof record.organisationName !== 'string') {
    errors.push('Missing organisationName.');
  }
  if (!record.projectTitle || typeof record.projectTitle !== 'string') {
    errors.push('Missing projectTitle.');
  }
  if (!DDRS_ENTITY_TYPES.includes(record.entityType)) {
    errors.push('Invalid entityType; must distinguish funded NGO from government/statutory entities.');
  }
  if (record.entityType === 'ddrs_funded_ngo' && record.isGovernmentOffice !== false) {
    errors.push('DDRS-funded NGO records must explicitly set isGovernmentOffice: false.');
  }
  if (record.qualityGuaranteed !== false) {
    errors.push('Directory records must never imply guaranteed service quality (qualityGuaranteed must be false).');
  }
  if (record.beneficiaryAccess?.vacancies !== null && record.beneficiaryAccess?.vacancies !== undefined) {
    errors.push('Directory records must not claim live vacancies unless backed by an authoritative live feed (vacancies must be null).');
  }
  if (!Array.isArray(record.serviceCategories) || record.serviceCategories.length === 0) {
    errors.push('Missing serviceCategories.');
  } else {
    const validIds = new Set(DDRS_SERVICE_CATEGORIES.map((c) => c.id));
    record.serviceCategories.forEach((cat) => {
      if (!validIds.has(cat)) errors.push(`Unknown DDRS service category "${cat}".`);
    });
  }
  if (!record.issuingAuthority || typeof record.issuingAuthority !== 'string') {
    errors.push('Missing issuingAuthority.');
  }
  if (!safeHttpUrl(record.officialSourceUrl)) errors.push('Invalid officialSourceUrl.');
  if (record.publicationDate !== null && !isValidIsoDate(record.publicationDate)) {
    errors.push('publicationDate must be YYYY-MM-DD or null.');
  }
  if (record.effectiveDate !== null && !isValidIsoDate(record.effectiveDate)) {
    errors.push('effectiveDate must be YYYY-MM-DD or null.');
  }
  if (!isValidIsoDate(record.lastVerifiedDate)) errors.push('Invalid lastVerifiedDate.');
  if (!DDRS_STATUSES.includes(record.status)) errors.push('Invalid lifecycle status.');

  const jErrors = validateJurisdiction(record.jurisdiction);
  jErrors.forEach((msg) => errors.push(`Record jurisdiction: ${msg}`));
  return errors;
}

/**
 * Returns all 36 States/UTs plus districts available in the dataset for `selectedState`.
 */
export function getDdrsJurisdictionOptions(
  records = DDRS_DIRECTORY_RECORDS,
  selectedState = 'All'
) {
  const states = [...INDIAN_STATES_AND_UTS];
  const districts = new Set();

  if (selectedState && selectedState !== 'All') {
    for (const rec of records) {
      const j = normalizeJurisdiction(rec?.jurisdiction);
      if (j && j.states.some((s) => s.toLowerCase() === selectedState.toLowerCase())) {
        j.districts.forEach((d) => districts.add(d));
      }
    }
  }

  return {
    states,
    districts: [...districts].sort((a, b) => a.localeCompare(b)),
  };
}

/**
 * Filters DDRS records by entity type, jurisdiction (state + district), category,
 * verification status, stale-source hiding, and privacy-screened search text.
 */
export function filterDdrsRecords(
  records = DDRS_DIRECTORY_RECORDS,
  filters = {},
  referenceDate = new Date()
) {
  const {
    entityType = 'all',
    state = 'All',
    district = 'All',
    includeNational = true,
    category = 'all',
    status = 'all',
    hideStale = false,
    query = '',
  } = filters;

  const cleanQuery = checkDdrsPrivacyBoundary(query).blocked
    ? ''
    : normalizeSearchQuery(query).trim().toLowerCase();

  return records
    .map((rec) => ({
      ...rec,
      officialSourceUrl: safeHttpUrl(rec?.officialSourceUrl),
      jurisdictionLabel: getApplicabilityLabel(rec),
      verification: evaluateDdrsRecordStatus(rec, referenceDate),
    }))
    .filter((entry) => {
      if (entityType !== 'all' && entry.entityType !== entityType) return false;

      const level = getApplicabilityLevel(entry);
      if (level === 'unknown') return false;
      if (state && state !== 'All') {
        if (level === 'national') {
          if (!includeNational) return false;
        } else if (!matchesJurisdiction(entry, { state, district: district || 'All' })) {
          return false;
        }
      }

      if (category !== 'all') {
        if (!Array.isArray(entry.serviceCategories) || !entry.serviceCategories.includes(category)) {
          return false;
        }
      }

      if (status !== 'all' && entry.verification.effectiveStatus !== status) return false;
      if (hideStale && entry.verification.isStale) return false;

      if (cleanQuery) {
        const haystack = [
          entry.organisationName,
          entry.projectTitle,
          entry.jurisdictionLabel,
          entry.issuingAuthority,
          entry.plainLanguageSummary,
          entry.statusDetail,
          ...(entry.serviceCategories || []),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(cleanQuery)) return false;
      }

      return true;
    });
}

/**
 * Evaluates beneficiary access readiness or NGO applicant eligibility transparently,
 * without ever promising admission, vacancies, service quality, or grant sanction.
 */
export function evaluateDdrsEligibilityAndAccess(
  record,
  {
    role = 'beneficiary_family',
    state = 'All',
    hasUdid = 'unsure',
    ngoEntityType = 'society_trust_section8',
    hasNgoDarpanId = 'unsure',
  } = {},
  referenceDate = new Date()
) {
  const verification = evaluateDdrsRecordStatus(record, referenceDate);
  const base = {
    recordId: record?.id || '',
    role,
    effectiveStatus: verification.effectiveStatus,
    isGovernmentOffice: Boolean(record?.isGovernmentOffice),
    guaranteesAdmissionOrGrant: false,
    guaranteesQualityOrVacancies: false,
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };

  if (role !== 'beneficiary_family' && role !== 'ngo_applicant') {
    return {
      ...base,
      outcome: 'invalid_input',
      summary: 'Select whether you are checking beneficiary access or NGO grant eligibility.',
    };
  }

  if (state && state !== 'All') {
    const level = getApplicabilityLevel(record);
    if (level !== 'national' && !matchesJurisdiction(record, { state, district: 'All' })) {
      return {
        ...base,
        outcome: 'outside_jurisdiction',
        summary: `This entry applies to ${getApplicabilityLabel(record)}, not ${state}. Check State-specific records or contact your District Social Welfare Office.`,
      };
    }
  }

  if (verification.effectiveStatus === 'expired' || verification.effectiveStatus === 'unavailable') {
    return {
      ...base,
      outcome: 'cannot_evaluate',
      summary: `Cannot rely on this record (${verification.effectiveStatus}): ${verification.transparencyMessage}`,
    };
  }

  if (verification.isStale) {
    return {
      ...base,
      outcome: 'stale_reverification_needed',
      summary: `Source check is older than ${STALE_SOURCE_MAX_AGE_DAYS} days. Re-verify current DDRS status on e-Anudaan or with the District Welfare Office before relying on it.`,
    };
  }

  if (role === 'ngo_applicant') {
    if (ngoEntityType === 'individual_or_for_profit') {
      return {
        ...base,
        outcome: 'ineligible_entity_type',
        summary:
          'DDRS Grant-in-Aid under DEPwD is limited to registered not-for-profit entities (Societies, Public Charitable Trusts, or Section 8 companies), not individuals or for-profit businesses.',
      };
    }
    if (hasNgoDarpanId === 'no') {
      return {
        ...base,
        outcome: 'ngo_darpan_required',
        summary:
          'Prior NITI Aayog NGO-Darpan Unique ID registration and State/UT Government recommendation are required before submitting DDRS proposals on e-Anudaan.',
      };
    }
    return {
      ...base,
      outcome: 'ngo_ready_to_check_portal',
      summary:
        'Not-for-profit entity scope aligns with published DDRS guidelines (effective 2024-10-01). Final grant sanction depends on State inspection, RCI CRR compliance, UDID beneficiary records, and DEPwD Screening Committee review.',
    };
  }

  if (hasUdid === 'no') {
    return {
      ...base,
      outcome: 'udid_required_notice',
      summary:
        'DEPwD requires a valid UDID card or UDID enrolment ID for beneficiaries counted under DDRS grants. Apply via swavlambancard.gov.in or your District Hospital UDID desk, and confirm admission criteria directly with the centre.',
    };
  }

  if (verification.effectiveStatus === 'awaiting_verification' || verification.effectiveStatus === 'paused') {
    return {
      ...base,
      outcome: 'direct_verification_required',
      summary: `Official record exists (${verification.effectiveStatus}), but live vacancies, fees, and current-year sanction must be confirmed directly with the organisation and District Social Welfare / PwD Office before visiting.`,
    };
  }

  return {
    ...base,
    outcome: 'ready_to_contact_authority',
    summary:
      'Verification channel is active. Confirm current NGO sanction status, RCI-certified staffing, and seat availability directly; funding never guarantees vacancies or service quality.',
  };
}

/**
 * Parses URL query parameters while discarding any private or sensitive values.
 */
export function parseDdrsShareParams(searchParams) {
  const rawEntity = searchParams.get('entity') || 'all';
  const rawState = searchParams.get('state') || 'All';
  const rawDistrict = searchParams.get('district') || 'All';
  const rawCategory = searchParams.get('cat') || 'all';
  const rawStatus = searchParams.get('status') || 'all';
  const rawQuery = searchParams.get('q') || '';
  const queryBlocked = checkDdrsPrivacyBoundary(rawQuery).blocked;

  const validCategory = DDRS_SERVICE_CATEGORIES.some((c) => c.id === rawCategory)
    ? rawCategory
    : 'all';

  return {
    entityType: DDRS_ENTITY_TYPES.includes(rawEntity) ? rawEntity : 'all',
    state: INDIAN_STATES_AND_UTS.includes(rawState) ? rawState : 'All',
    district: checkDdrsPrivacyBoundary(rawDistrict).blocked ? 'All' : sanitizePlainText(rawDistrict, { max: 80, multiline: false }) || 'All',
    category: validCategory,
    status: DDRS_STATUSES.includes(rawStatus) ? rawStatus : 'all',
    hideStale: searchParams.get('hideStale') === '1',
    query: queryBlocked ? '' : normalizeSearchQuery(rawQuery),
    queryBlockedForPrivacy: queryBlocked,
  };
}

/**
 * Builds a shareable URL containing ONLY allowlisted non-sensitive directory filters.
 * Private notes, readiness selections, and PII-like search terms are strictly excluded.
 */
export function buildSafeDdrsShareUrl(basePath = '/ddrs-directory', filters = {}) {
  const params = new URLSearchParams();
  const omitted = [];

  if (filters.entityType && filters.entityType !== 'all' && DDRS_ENTITY_TYPES.includes(filters.entityType)) {
    params.set('entity', filters.entityType);
  }
  if (filters.state && filters.state !== 'All' && INDIAN_STATES_AND_UTS.includes(filters.state)) {
    params.set('state', filters.state);
  }
  if (filters.district && filters.district !== 'All' && !checkDdrsPrivacyBoundary(filters.district).blocked) {
    params.set('district', sanitizePlainText(filters.district, { max: 80, multiline: false }));
  }
  if (filters.category && filters.category !== 'all' && DDRS_SERVICE_CATEGORIES.some((c) => c.id === filters.category)) {
    params.set('cat', filters.category);
  }
  if (filters.status && filters.status !== 'all' && DDRS_STATUSES.includes(filters.status)) {
    params.set('status', filters.status);
  }
  if (filters.hideStale) {
    params.set('hideStale', '1');
  }

  const cleanQ = normalizeSearchQuery(filters.query || '');
  if (cleanQ) {
    if (checkDdrsPrivacyBoundary(cleanQ).blocked) {
      omitted.push('search');
    } else {
      params.set('q', cleanQ);
    }
  }

  if (filters.hasPrivateNotes) omitted.push('privateNotes');
  if (filters.hasPersonalReadinessAnswers) omitted.push('readinessAnswers');

  const qs = params.toString();
  return {
    path: qs ? `${basePath}?${qs}` : basePath,
    omitted,
  };
}

/**
 * Builds a strictly non-PII analytics event containing only coarse filter counts/dimensions.
 */
export function buildSafeDdrsAnalyticsEvent(filters = {}) {
  return {
    feature: 'ddrs_service_provider_directory',
    entityType: DDRS_ENTITY_TYPES.includes(filters.entityType) ? filters.entityType : 'all',
    stateScope: INDIAN_STATES_AND_UTS.includes(filters.state) ? filters.state : 'All',
    category: DDRS_SERVICE_CATEGORIES.some((c) => c.id === filters.category) ? filters.category : 'all',
    status: DDRS_STATUSES.includes(filters.status) ? filters.status : 'all',
  };
}

/**
 * Validates and builds a source-backed correction request draft for maintainer review.
 * Never alters verified directory records automatically and blocks personal data.
 */
export function buildDdrsCorrectionRequest(record, form = {}) {
  const errors = {};
  if (!record || !record.id) {
    errors.record = 'Choose an organisation, project, or rule entry to correct.';
  }

  const reason = typeof form.reason === 'string' ? form.reason : '';
  if (!DDRS_CORRECTION_REASONS.includes(reason)) {
    errors.reason = 'Choose a valid correction reason.';
  }

  const proposedChange = sanitizePlainText(form.proposedChange || '', {
    max: 1000,
    multiline: true,
  });
  if (proposedChange.length < 12) {
    errors.proposedChange = 'Describe the factual discrepancy or update in at least 12 characters.';
  } else {
    const privacy = checkDdrsPrivacyBoundary(proposedChange);
    if (privacy.blocked) {
      errors.proposedChange = `Remove personal or medical information (${privacy.reasons.join(', ')}) before generating a correction request.`;
    }
  }

  const sourceUrl = safeHttpUrl(form.officialSourceUrl || '');
  if (!sourceUrl || !sourceUrl.startsWith('https://')) {
    errors.officialSourceUrl = 'Provide a valid HTTPS official government or statutory source URL.';
  }

  const sourceDate = typeof form.sourceDate === 'string' ? form.sourceDate.trim() : '';
  if (!isValidIsoDate(sourceDate)) {
    errors.sourceDate = 'Enter a valid official source or verification date (YYYY-MM-DD).';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors, request: null };
  }

  return {
    ok: true,
    errors: {},
    request: {
      recordId: record.id,
      organisationName: record.organisationName,
      jurisdiction: getApplicabilityLabel(record),
      reason,
      proposedChange,
      officialSourceUrl: sourceUrl,
      sourceDate,
      createdAt: new Date().toISOString().slice(0, 10),
      status: 'pending_maintainer_review',
    },
  };
}

/**
 * Returns factual rules filtered optionally by topic (`scheme_purpose`, `complaint_routes`, etc.).
 */
export function getDdrsSchemeRules(topic = 'all', rules = DDRS_SCHEME_RULES, referenceDate = new Date()) {
  return rules
    .filter((r) => topic === 'all' || r.topic === topic)
    .map((r) => ({
      ...r,
      officialSourceUrl: safeHttpUrl(r.officialSourceUrl),
      jurisdictionLabel: getApplicabilityLabel(r),
      verification: evaluateDdrsRecordStatus(r, referenceDate),
    }));
}

/**
 * Validates the entire bundled dataset for provenance and non-guarantee invariants.
 */
export function auditAllDdrsBundledRecords() {
  const issues = [];
  for (const rule of DDRS_SCHEME_RULES) {
    const ruleErrs = validateDdrsRuleProvenance(rule);
    if (ruleErrs.length) issues.push({ id: rule.id, errors: ruleErrs });
  }
  for (const rec of DDRS_DIRECTORY_RECORDS) {
    const recErrs = validateDdrsRecordProvenance(rec);
    if (recErrs.length) issues.push({ id: rec.id, errors: recErrs });
  }
  return issues;
}
