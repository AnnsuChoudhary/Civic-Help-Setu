/**
 * @file engine.js
 * @description Pure domain logic for source freshness auditing, structural
 * 14-digit FSSAI licence/registration inspection, jurisdiction-aware routing,
 * privacy-safe complaint draft generation, correction drafts, and exports
 * (#6935).
 */

import {
  EVIDENCE_CHECKLIST,
  GUIDE_META,
  ISSUE_CATEGORIES,
  OFFICIAL_SOURCES,
  PARTIAL_FSSAI_STATE_CODE_HINTS,
  STATE_PROFILES,
} from './catalog.js';
import {
  escapeCsvCell,
  redactFoodSafetyNote,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  isValidIsoDate,
  STALE_THRESHOLD_DAYS,
  validateFssaiInput,
} from './schema.js';

function daysBetweenIso(earlierIso, laterIso) {
  const [y1, m1, d1] = earlierIso.split('-').map(Number);
  const [y2, m2, d2] = laterIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.floor((t2 - t1) / 86400000);
}

/**
 * Evaluates freshness and reliability of an official source record.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const refDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  if (!source || typeof source !== 'object') {
    return { status: 'unavailable', isFresh: false, ageDays: null, label: 'Missing source record', safeUrl: '' };
  }
  const safeUrl = safeHttpsUrl(source.url);
  if (source.dataStatus === 'unavailable') {
    return { status: 'unavailable', isFresh: false, ageDays: null, label: 'Official link unavailable / verification pending', safeUrl: '' };
  }
  if (source.dataStatus === 'conflicting') {
    return { status: 'conflicting', isFresh: false, ageDays: null, label: 'Conflicting guidance flagged — check official portal', safeUrl };
  }
  if (source.dataStatus === 'expired' || source.dataStatus === 'superseded') {
    return { status: source.dataStatus, isFresh: false, ageDays: null, label: `Marked ${source.dataStatus} — review newer order`, safeUrl };
  }
  if (!safeUrl) {
    return { status: 'unavailable', isFresh: false, ageDays: null, label: 'Missing or non-HTTPS URL', safeUrl: '' };
  }
  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return { status: 'stale', isFresh: false, ageDays: null, label: 'Missing or invalid last-verified date', safeUrl };
  }
  const ageDays = daysBetweenIso(source.lastVerifiedDate, refDate);
  if (ageDays < 0) {
    return { status: 'conflicting', isFresh: false, ageDays, label: 'Verification date is after reference date', safeUrl };
  }
  if (source.dataStatus === 'stale' || ageDays > STALE_THRESHOLD_DAYS) {
    return {
      status: 'stale',
      isFresh: false,
      ageDays,
      label: `Stale (${ageDays} days since verified — >${STALE_THRESHOLD_DAYS} days)`,
      safeUrl,
    };
  }
  return {
    status: 'fresh',
    isFresh: true,
    ageDays,
    label: `Verified ${ageDays === 0 ? 'today' : `${ageDays}d ago`}`,
    safeUrl,
  };
}

/**
 * Performs an OFFLINE structural format check of a 14-digit FSSAI licence or
 * registration number. NEVER claims official active/valid/cancelled status.
 */
export function inspectFssaiNumber(rawValue, referenceDate = DEFAULT_REFERENCE_DATE) {
  const inputCheck = validateFssaiInput(rawValue);
  const officialVerifyUrl = 'https://foscos.fssai.gov.in/';
  if (!inputCheck.valid) {
    return {
      formatValid: false,
      status: 'incomplete',
      officialStatusVerified: false,
      normalized: '',
      strippedSeparators: false,
      category: 'unknown',
      categoryLabel: 'Cannot classify',
      warnings: [inputCheck.message],
      segments: null,
      officialVerifyUrl,
      disclaimer:
        'Offline structural format check only. Civic Help Setu does NOT query FoSCoS live and cannot confirm whether a licence is active, expired, suspended, or genuine.',
    };
  }

  const raw = inputCheck.raw;
  const hadSeparators = /[\s-]/.test(raw);
  const stripped = raw.replace(/[\s-]/g, '');

  if (!/^\d+$/.test(stripped)) {
    return {
      formatValid: false,
      status: 'invalid_characters',
      officialStatusVerified: false,
      normalized: '',
      strippedSeparators: hadSeparators,
      category: 'unknown',
      categoryLabel: 'Invalid characters',
      warnings: ['FSSAI licence/registration numbers contain only numeric digits (0–9). Remove letters or symbols.'],
      segments: null,
      officialVerifyUrl,
      disclaimer:
        'Offline structural format check only. Verify the business directly on FoSCoS (foscos.fssai.gov.in).',
    };
  }

  if (stripped.length !== 14) {
    return {
      formatValid: false,
      status: stripped.length < 14 ? 'incomplete' : 'invalid_length',
      officialStatusVerified: false,
      normalized: stripped,
      strippedSeparators: hadSeparators,
      category: 'unknown',
      categoryLabel: stripped.length < 14 ? `Too short (${stripped.length}/14 digits)` : `Too long (${stripped.length}/14 digits)`,
      warnings: [`Expected exactly 14 numeric digits, got ${stripped.length}. Check the label or signboard carefully.`],
      segments: null,
      officialVerifyUrl,
      disclaimer:
        'Offline structural format check only. Do not assume a typo means the business is unlicensed — confirm on FoSCoS.',
    };
  }

  const warnings = [];
  const allSame = /^(\d)\1{13}$/.test(stripped);
  if (allSame) {
    warnings.push('All 14 digits are identical — this looks like a placeholder or dummy number, not a typical issued ID.');
  }

  const typeDigit = stripped.slice(0, 1);
  const stateCode = stripped.slice(1, 3);
  const yearCode = stripped.slice(3, 5);
  const authorityCode = stripped.slice(5, 8);
  const serialNumber = stripped.slice(8, 14);

  const refYear = isValidIsoDate(referenceDate)
    ? Number(referenceDate.slice(0, 4))
    : Number(DEFAULT_REFERENCE_DATE.slice(0, 4));
  const issuedYearFull = 2000 + Number(yearCode);

  let category = 'unknown_prefix';
  let categoryLabel = 'Unrecognized prefix (verify on FoSCoS)';

  if (typeDigit === '1') {
    if (stateCode === '00') {
      category = 'central_licence';
      categoryLabel = 'Format matches Central Licence (prefix 1, code 00)';
    } else {
      category = 'state_licence';
      categoryLabel = 'Format matches State Licence (prefix 1, non-00 state/UT code)';
    }
  } else if (typeDigit === '2') {
    category = 'basic_registration';
    categoryLabel = 'Format matches Basic Registration (prefix 2, petty food business)';
    if (stateCode === '00') {
      category = 'conflicting_format';
      categoryLabel = 'Unusual / conflicting combination (Registration prefix 2 with code 00)';
      warnings.push('Code "00" normally indicates a Central Licence (prefix 1), not a Basic Registration (prefix 2). Verify on FoSCoS.');
    }
  } else {
    warnings.push(`Leading digit "${typeDigit}" is unusual. Standard FSSAI numbers begin with 1 (Licence) or 2 (Registration).`);
  }

  if (issuedYearFull < 2006 || issuedYearFull > refYear + 1) {
    warnings.push(`Year digits "${yearCode}" (${issuedYearFull}) look outside the expected FSSA 2006–${refYear} issue range. Confirm carefully on FoSCoS.`);
  }

  const stateHint = PARTIAL_FSSAI_STATE_CODE_HINTS[stateCode] || 'State/UT code — confirm exact state mapping on FoSCoS';
  const formatValid = !allSame && (typeDigit === '1' || typeDigit === '2') && category !== 'conflicting_format';

  return {
    formatValid,
    status: formatValid ? 'format_plausible_unverified' : 'format_warning',
    officialStatusVerified: false,
    normalized: stripped,
    strippedSeparators: hadSeparators,
    category,
    categoryLabel,
    warnings,
    segments: {
      typeDigit: { value: typeDigit, meaning: typeDigit === '1' ? 'Licence (Central or State)' : typeDigit === '2' ? 'Basic Registration' : 'Unexpected prefix' },
      stateCode: { value: stateCode, meaning: stateHint },
      yearCode: { value: yearCode, meaning: `Approximate issue year digits (20${yearCode})` },
      authorityCode: { value: authorityCode, meaning: 'Sub-division / Designated or Registering Officer code' },
      serialNumber: { value: serialNumber, meaning: '6-digit sequential enrolment number' },
    },
    officialVerifyUrl,
    disclaimer:
      'Format check only — NEVER guarantees an active, valid, or genuine licence. Confirm live status, business name, premises address, and validity date directly on FoSCoS.',
  };
}

/**
 * Resolves central, state, district, and local-body guidance transparently.
 */
export function resolveFoodSafetyRoute({
  stateId = 'maharashtra',
  issueCategory = 'adulteration_foreign',
  businessScope = 'unknown',
  fssaiNumber = '',
  hasAcuteSymptoms = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const refDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const state = STATE_PROFILES.find((s) => s.id === stateId) || STATE_PROFILES[STATE_PROFILES.length - 1];
  const issue = ISSUE_CATEGORIES.find((i) => i.id === issueCategory) || ISSUE_CATEGORIES[0];
  const sourceById = (id) => OFFICIAL_SOURCES.find((s) => s.id === id) || null;

  const fssaiCheck = fssaiNumber && String(fssaiNumber).trim()
    ? inspectFssaiNumber(fssaiNumber, refDate)
    : null;

  const isEmergency = Boolean(hasAcuteSymptoms || issue.triggersEmergency);
  const centralTrigger =
    businessScope === 'central_operator' ||
    businessScope === 'railway_airport_port' ||
    issue.id === 'ecommerce_delivery' ||
    issue.id === 'misleading_ads' ||
    fssaiCheck?.category === 'central_licence';

  let primaryLevel = centralTrigger ? 'central' : issue.defaultLevel;
  if (state.id === 'other_state_ut' && !centralTrigger) {
    primaryLevel = 'state';
  }

  const primarySource = centralTrigger
    ? sourceById('src-foscos')
    : sourceById(state.primarySourceId) || sourceById('src-food-safety-connect');

  const secondarySource = sourceById(state.secondarySourceId) || sourceById('src-food-safety-connect');
  const grievanceSource = sourceById('src-food-safety-connect');

  const primaryFreshness = evaluateSourceFreshness(primarySource, refDate);
  const secondaryFreshness = evaluateSourceFreshness(secondarySource, refDate);
  const grievanceFreshness = evaluateSourceFreshness(grievanceSource, refDate);

  const uncertaintyWarnings = [];
  if (businessScope === 'unknown') {
    uncertaintyWarnings.push('Business licensing tier is unclear. Start with Food Safety Connect / district Designated Officer; authorities can transfer between Central, State, and District desks.');
  }
  if (state.id === 'other_state_ut') {
    uncertaintyWarnings.push('No state-specific portal profile is stored in this static catalog. Verify your state Commissionerate and district Designated Officer on FoSCoS.');
  }
  if (!primaryFreshness.isFresh) {
    uncertaintyWarnings.push(`Primary source warning: ${primaryFreshness.label}. Use FoSCoS Food Safety Connect as a fallback.`);
  }
  if (issue.pdsWarning) {
    uncertaintyWarnings.push('PDS / Ration shop distinction: Quantity, card, biometric, or entitlement disputes belong to the State Food & Civil Supplies Department (NFSA), not solely FSSAI. Only food safety/contamination issues engage Food Safety authorities.');
  }
  if (fssaiCheck && fssaiCheck.category === 'central_licence' && businessScope === 'local_retail_petty') {
    uncertaintyWarnings.push('Conflict detected: The entered number format indicates a Central Licence (prefix 1, code 00), whereas you selected a local petty seller. Verify the licence belongs to the right premises on FoSCoS.');
  }
  if (fssaiCheck && fssaiCheck.warnings.length > 0 && !fssaiCheck.formatValid) {
    uncertaintyWarnings.push(`Entered FSSAI number warning: ${fssaiCheck.warnings[0]}`);
  }

  const primaryAuthority = centralTrigger
    ? 'FSSAI Central Licensing Authority / Regional Office'
    : `${state.authority} (State) & District Designated Officer (DO)`;

  return {
    isEmergency,
    primaryLevel,
    primaryAuthority,
    state,
    issue,
    businessScope,
    centralTrigger,
    pdsDistinctionActive: Boolean(issue.pdsWarning),
    primarySource,
    primaryFreshness,
    secondarySource,
    secondaryFreshness,
    grievanceSource,
    grievanceFreshness,
    districtRole: state.districtNote,
    localBodyRole: state.localBodyNote,
    uncertaintyWarnings,
    fssaiCheck,
    ruleVersion: GUIDE_META.ruleVersion,
    referenceDate: refDate,
  };
}

/**
 * Generates a privacy-safe, non-binding draft note for manual submission on an
 * official FSSAI / State portal. Never contains raw PII or implies filing.
 */
export function buildPrivacySafeComplaintDraft({
  stateId,
  issueCategory,
  businessScope,
  fssaiNumber = '',
  establishmentName = '',
  areaHint = '',
  observedDate = '',
  observationNotes = '',
  checkedChecklistIds = [],
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const route = resolveFoodSafetyRoute({
    stateId,
    issueCategory,
    businessScope,
    fssaiNumber,
    referenceDate,
  });
  const safeEstablishment = redactFoodSafetyNote(establishmentName, { max: 120, multiline: false }) || '[Establishment name not entered]';
  const safeArea = redactFoodSafetyNote(areaHint, { max: 120, multiline: false }) || '[Locality / district not entered]';
  const safeNotes = redactFoodSafetyNote(observationNotes, { max: 600, multiline: true }) || '[Describe factual observation without personal data]';
  const safeDate = isValidIsoDate(observedDate) ? observedDate : '[Date not entered]';
  const fssaiLine = route.fssaiCheck?.normalized
    ? `${route.fssaiCheck.normalized} (Offline check: ${route.fssaiCheck.categoryLabel}; NOT officially verified)`
    : '[Not provided]';

  const checkedLabels = EVIDENCE_CHECKLIST
    .filter((item) => checkedChecklistIds.includes(item.id))
    .map((item) => `- [x] ${item.label}`);

  const lines = [
    'FOOD SAFETY ENQUIRY DRAFT (UNVERIFIED — LOCAL PREPARATION ONLY)',
    'Notice: Prepared using Civic Help Setu. NOT submitted to any government authority.',
    `Rule version: ${GUIDE_META.ruleVersion} | Prepared on: ${route.referenceDate}`,
    '',
    `Suggested authority: ${route.primaryAuthority}`,
    `Jurisdiction level: ${route.primaryLevel.toUpperCase()}`,
    `State/UT: ${route.state.name}`,
    `Issue category: ${route.issue.label}`,
    `Establishment (public name): ${safeEstablishment}`,
    `Locality / ward / district: ${safeArea}`,
    `Observation / purchase date: ${safeDate}`,
    `Displayed 14-digit FSSAI ID: ${fssaiLine}`,
    '',
    'Factual observation (redacted of personal identifiers):',
    safeNotes,
    '',
    'Prepared evidence checklist:',
    ...(checkedLabels.length > 0 ? checkedLabels : ['- [ ] No items checked yet']),
    '',
    `Official intake URL: ${safeShareableHttpsUrl(route.grievanceSource?.url) || 'https://foscos.fssai.gov.in/consumergrievance/'}`,
    'Reminder: Attach unmasked receipts/medical records ONLY inside the official government portal if required.',
  ];

  return lines.join('\n');
}

/**
 * Formats a sanitized source-correction / data-gap report for maintainers.
 */
export function buildSourceCorrectionDraft({
  correctionType = 'broken_or_moved_link',
  sourceId = '',
  stateId = '',
  summary = '',
  suggestedUrl = '',
}) {
  const safeSummary = redactFoodSafetyNote(summary, { max: 600, multiline: true });
  const safeSuggested = suggestedUrl ? safeShareableHttpsUrl(suggestedUrl) : '';
  const source = OFFICIAL_SOURCES.find((s) => s.id === sourceId);
  const state = STATE_PROFILES.find((s) => s.id === stateId);

  return [
    'SOURCE CORRECTION / DATA GAP REPORT (NO PERSONAL DATA)',
    `Guide: Food Safety Complaint & FSSAI Verification (${GUIDE_META.issueRef})`,
    `Rule version: ${GUIDE_META.ruleVersion}`,
    `Category: ${correctionType}`,
    `Affected source: ${source ? `${source.title} (${source.id})` : 'General / unspecified'}`,
    `State / UT: ${state ? state.name : 'All / unspecified'}`,
    `Suggested HTTPS URL: ${safeSuggested || '[None provided]'}`,
    '',
    'Details (redacted):',
    safeSummary || '[No details provided]',
  ].join('\n');
}

/**
 * Exports local follow-up records as formatted JSON with provenance tag.
 */
export function exportFollowUpJson(entries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  return JSON.stringify(
    {
      exportedAt: isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE,
      ruleVersion: GUIDE_META.ruleVersion,
      dataKind: 'local_draft_unverified',
      disclaimer: GUIDE_META.disclaimerShort,
      entries: Array.isArray(entries) ? entries : [],
    },
    null,
    2
  );
}

/**
 * Exports local follow-up records as formula-injection-safe CSV.
 */
export function exportFollowUpCsv(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'stateId',
    'areaHint',
    'issueCategory',
    'businessScope',
    'fssaiNumber',
    'stage',
    'observedDate',
    'nextReviewDate',
    'sealedSamplePreserved',
    'dataKind',
    'publicObservationNotes',
  ];
  const rows = [headers.map(escapeCsvCell).join(',')];
  for (const item of Array.isArray(entries) ? entries : []) {
    rows.push(
      headers
        .map((key) => escapeCsvCell(item?.[key] ?? ''))
        .join(',')
    );
  }
  return rows.join('\n');
}
