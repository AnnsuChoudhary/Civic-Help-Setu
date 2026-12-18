/**
 * Public Weighbridge and Municipal Market Measurement Complaint Guide Service
 * Issue #3612
 *
 * Privacy-by-design & Neutrality guarantees:
 * - Minimises personal data: never requires or stores names, phone numbers,
 *   emails, Aadhaar, PAN, OTPs, or bank account numbers.
 * - Never infers fraud or tampering from a resident's estimate.
 * - Never fabricates fees, deadlines, contacts, or legal requirements;
 *   unverified or state-specific items are explicitly labelled as unknown/unverified.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const WEIGHBRIDGE_GUIDE_PROVENANCE = Object.freeze({
  issueNumber: 3612,
  title: 'Public Weighbridge and Municipal Market Measurement Complaint Guide',
  statute: 'Legal Metrology Act, 2009 & Legal Metrology (General) Rules, 2011',
  jurisdiction: 'India (Central Legal Metrology Framework + State/UT Legal Metrology & Municipal Market Authorities)',
  lastVerified: '2026-12-18',
  disclaimer:
    'Informational guidance only. Civic Help Setu does not inspect instruments, adjudicate disputes, or submit complaints on your behalf. A resident’s weight estimate does not establish defect, fraud, or tampering.',
});

export const WEIGHBRIDGE_DRAFTS_STORAGE_KEY = 'civic_help_setu_weighbridge_drafts_v1';

export const INSTRUMENT_SETTINGS = Object.freeze([
  Object.freeze({
    id: 'public_weighbridge',
    label: 'Public Weighbridge (Dharmakanta / Lorry Weighbridge)',
    description: 'Roadside or market-yard electronic/mechanical platform weighbridge used for bulk vehicles or produce.',
    primaryAuthorityRole: 'State/UT Controller of Legal Metrology (Weights & Measures Inspector)',
    secondaryAuthorityRole: 'Market Committee / Local Municipal Licensing Office (if inside a regulated market)',
  }),
  Object.freeze({
    id: 'market_retail_scale',
    label: 'Municipal Market Retail Counter Scale (Electronic or Beam/Counter)',
    description: 'Counter-top digital scale, beam balance, or hanging scale used at municipal market stalls.',
    primaryAuthorityRole: 'State/UT Legal Metrology Inspector & Municipal Market Superintendent',
    secondaryAuthorityRole: 'Local Urban Body (Municipal Corporation / Nagar Palika) Market Wing',
  }),
  Object.freeze({
    id: 'market_bulk_platform',
    label: 'Municipal Market Wholesale Platform Scale',
    description: 'Floor/platform weighing scale used for sacks, crates, or wholesale lots inside a municipal market.',
    primaryAuthorityRole: 'State/UT Legal Metrology Inspector & Municipal Market Superintendent',
    secondaryAuthorityRole: 'APMC / Market Yard Secretary (where applicable)',
  }),
]);

export const OFFICIAL_METROLOGY_SOURCES = Object.freeze([
  Object.freeze({
    id: 'doca-legal-metrology',
    name: 'Department of Consumer Affairs — Legal Metrology Division (Government of India)',
    url: 'https://consumeraffairs.gov.in',
    jurisdiction: 'National (India)',
    covers: 'Legal Metrology Act, 2009, Legal Metrology (General) Rules, 2011, and national calibration/verification framework.',
    lastVerified: '2026-12-18',
    verificationStatus: 'verified',
  }),
  Object.freeze({
    id: 'national-consumer-helpline',
    name: 'National Consumer Helpline (NCH)',
    url: 'https://consumerhelpline.gov.in',
    helpline: '1915',
    jurisdiction: 'National (India)',
    covers: 'Central consumer grievance intake and referral channel (helpline 1915 / portal) for measurement and trade concerns.',
    lastVerified: '2026-12-18',
    verificationStatus: 'verified',
  }),
  Object.freeze({
    id: 'cpgrams',
    name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    url: 'https://pgportal.gov.in',
    jurisdiction: 'National / Administrative Escalation',
    covers: 'Official public grievance escalation portal when administrative follow-up is needed.',
    lastVerified: '2026-12-18',
    verificationStatus: 'verified',
  }),
]);

export const INSTRUMENT_VERIFICATION_CHECKS = Object.freeze([
  Object.freeze({
    id: 'verification-certificate',
    title: 'Displayed Verification Certificate',
    whatToLookFor:
      'A framed or posted Verification Certificate issued by a Legal Metrology Officer showing the verification date, next verification due date, and instrument capacity/class.',
    safeObservationRule:
      'Read from the public customer viewing area or weighbridge window. Do not step into restricted operator areas or handle posted documents.',
    ifUnclearOrMissing:
      'Record status as "Not visible / Unknown" or "Expired / Unclear" without assuming whether a valid certificate is held elsewhere.',
    applicableSettings: Object.freeze(['public_weighbridge', 'market_retail_scale', 'market_bulk_platform']),
    lastVerified: '2026-12-18',
    verificationStatus: 'verified-statutory-principle',
  }),
  Object.freeze({
    id: 'inspector-seal-stamp',
    title: 'Verification Stamp & Seal Presence (Visual Only)',
    whatToLookFor:
      'Official Legal Metrology Inspector verification stamp, lead seal, or hologram sticker on the instrument body or indicator housing.',
    safeObservationRule:
      'Observe visually from a safe distance only. Never touch, pull, test, or disturb any seal, wire, or junction box.',
    ifUnclearOrMissing:
      'Note "Seal not visible from viewing area" or "Unknown" in your observation log; only an authorized Legal Metrology Inspector may open or test seals.',
    applicableSettings: Object.freeze(['public_weighbridge', 'market_retail_scale', 'market_bulk_platform']),
    lastVerified: '2026-12-18',
    verificationStatus: 'verified-statutory-principle',
  }),
  Object.freeze({
    id: 'zero-and-display-visibility',
    title: 'Pre-Weighment Zero Reading & Customer Display',
    whatToLookFor:
      'Whether the display is visible to the customer/resident and shows zero (0 / 0.00) before the vehicle or goods are placed on the platform.',
    safeObservationRule:
      'Observe the public display screen without obstructing the operator or stepping onto active vehicle weighbridge decks.',
    ifUnclearOrMissing:
      'Record objectively whether the display was obstructed, turned away, or showed a non-zero starting reading before loading.',
    applicableSettings: Object.freeze(['public_weighbridge', 'market_retail_scale', 'market_bulk_platform']),
    lastVerified: '2026-12-18',
    verificationStatus: 'verified-statutory-principle',
  }),
  Object.freeze({
    id: 'weighment-slip-fields',
    title: 'Printed Weighbridge Slip / Receipt Details',
    whatToLookFor:
      'Date and time, weighbridge location/name, gross weight, tare weight, net weight, and unit of measurement on any printed slip.',
    safeObservationRule:
      'Keep any slip issued to you; avoid photographing other customers, staff faces, or personal identity documents.',
    ifUnclearOrMissing:
      'Note which printed fields were omitted or handwritten (for example, tare weight omitted) as factual omissions only.',
    applicableSettings: Object.freeze(['public_weighbridge', 'market_bulk_platform']),
    lastVerified: '2026-12-18',
    verificationStatus: 'verified-statutory-principle',
  }),
  Object.freeze({
    id: 'standard-marked-weights',
    title: 'Marked Standard Weights vs. Unmarked Objects',
    whatToLookFor:
      'Standard metal weights carrying denomination markings and inspector stamps, rather than unmarked stones, bricks, or improvised counterweights.',
    safeObservationRule:
      'Observe from across the counter without picking up or moving the vendor’s weights or goods.',
    ifUnclearOrMissing:
      'Describe factually what was observed (e.g., "unmarked stone used on counter pan") without alleging intent.',
    applicableSettings: Object.freeze(['market_retail_scale', 'market_bulk_platform']),
    lastVerified: '2026-12-18',
    verificationStatus: 'verified-statutory-principle',
  }),
]);

export const SAFE_OBSERVATION_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'obs-no-tampering',
    label: 'I did not touch, calibrate, test-load, or tamper with any scale, weighbridge deck, seal, or wiring.',
    mandatory: true,
  }),
  Object.freeze({
    id: 'obs-no-confrontation',
    label: 'I will avoid on-site arguments or accusations and use official reporting channels safely.',
    mandatory: true,
  }),
  Object.freeze({
    id: 'obs-no-fraud-inference',
    label: 'I understand a personal estimate does not prove fraud or tampering; I am recording observations only.',
    mandatory: true,
  }),
  Object.freeze({
    id: 'obs-factual-notes',
    label: 'I recorded objective details (date, setting, certificate visibility, display/slip observations) and marked unknowns clearly.',
    mandatory: true,
  }),
  Object.freeze({
    id: 'obs-privacy-minimized',
    label: 'I excluded personal identifiers (names, phone numbers, Aadhaar, PAN, emails, and bystanders’ details).',
    mandatory: true,
  }),
]);

export const CERTIFICATE_STATUS_OPTIONS = Object.freeze([
  Object.freeze({ id: 'visible_valid', label: 'Verification certificate visible & within stated date' }),
  Object.freeze({ id: 'expired_or_unclear', label: 'Certificate visible but date expired or illegible' }),
  Object.freeze({ id: 'not_visible_unknown', label: 'Certificate / stamp not visible from public area (Unknown)' }),
]);

const BASE_UNVERIFIED_FIELDS = Object.freeze({
  feeGuidance: 'Unknown / State-specific (unverified) — confirm any applicable complaint or re-verification rules directly with the State Legal Metrology Department.',
  deadlineGuidance: 'Unknown / State-specific (unverified) — inspection and response timelines vary by State Legal Metrology Rules and are not centrally fixed.',
  localContactGuidance: 'Unverified — look up your District Legal Metrology Officer / Assistant Controller (Weights & Measures) via the official State Government directory or District Collectorate.',
});

export const STATE_METROLOGY_CHANNELS = Object.freeze([
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    jurisdiction: 'State of Maharashtra',
    stateAuthority: 'Controller of Legal Metrology (Vajan Map), Government of Maharashtra',
    municipalBody: 'Municipal Corporation / Municipal Council Market Department (for municipal market premises)',
    verifiedStatePortal: Object.freeze({
      name: 'Aaple Sarkar Grievance Redressal Portal (Government of Maharashtra)',
      url: 'https://grievances.maharashtra.gov.in',
      verificationStatus: 'verified',
      lastVerified: '2026-12-18',
    }),
    dedicatedMetrologyPortalStatus: 'Unverified — confirm specific Legal Metrology district office directory through Maharashtra State Portal.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    jurisdiction: 'National Capital Territory of Delhi',
    stateAuthority: 'Department of Weights & Measures (Controller of Legal Metrology), Government of NCT of Delhi',
    municipalBody: 'MCD / NDMC / Delhi Cantonment Board Market Licensing & Enforcement Wing (where municipal market applies)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm the active Delhi Weights & Measures grievance link via the official Delhi Government directory before submitting.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    jurisdiction: 'State of Karnataka',
    stateAuthority: 'Department of Legal Metrology, Government of Karnataka',
    municipalBody: 'BBMP / City Corporation / Municipality Market Department (for municipal market stalls)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm the active Karnataka Legal Metrology district office contact via the official State Government portal.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    jurisdiction: 'State of Uttar Pradesh',
    stateAuthority: 'Office of the Controller of Legal Metrology (Weights & Measures), Government of Uttar Pradesh',
    municipalBody: 'Nagar Nigam / Nagar Palika Market Cell (for municipal markets) or Mandi Samiti Secretary (if inside a Mandi yard)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm active UP Legal Metrology district contacts via the official State Government directory.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    jurisdiction: 'State of Tamil Nadu',
    stateAuthority: 'Controller of Legal Metrology (Labour Department), Government of Tamil Nadu',
    municipalBody: 'Corporation / Municipality Market Superintendent (for municipal market premises)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm active Tamil Nadu Legal Metrology district office details via the official State Government portal.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    jurisdiction: 'State of West Bengal',
    stateAuthority: 'Directorate of Legal Metrology, Department of Consumer Affairs, Government of West Bengal',
    municipalBody: 'KMC / Municipal Market Department (for municipal market premises)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm active West Bengal Legal Metrology office contacts via the official State Government directory.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    jurisdiction: 'State of Gujarat',
    stateAuthority: 'Office of the Controller of Legal Metrology, Food, Civil Supplies & Consumer Affairs Dept., Gujarat',
    municipalBody: 'Municipal Corporation / Nagarpalika Market Branch (for municipal markets)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm active Gujarat Legal Metrology district office contacts via the official State Government portal.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    jurisdiction: 'State of Rajasthan',
    stateAuthority: 'Legal Metrology Cell, Consumer Affairs Department, Government of Rajasthan',
    municipalBody: 'Municipal Corporation / Nagar Parishad Market Wing (for municipal markets)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — confirm active Rajasthan Legal Metrology office contacts via the official State Government directory.',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'OTHER',
    stateName: 'Other State / Union Territory',
    jurisdiction: 'Selected State / Union Territory (India)',
    stateAuthority: 'State/UT Controller of Legal Metrology (Weights & Measures Department)',
    municipalBody: 'Local Municipal Body / Market Superintendent (for municipal market stalls)',
    verifiedStatePortal: null,
    dedicatedMetrologyPortalStatus: 'Unverified — state-specific Legal Metrology portals and district inspector contacts vary by State/UT; verify via your State Government portal or National Consumer Helpline (1915).',
    ...BASE_UNVERIFIED_FIELDS,
    lastVerified: '2026-12-18',
  }),
]);

const EXTRA_PII_PATTERNS = Object.freeze([
  { id: 'email', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { id: 'phone', label: 'phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { id: 'aadhaar', label: 'Aadhaar-like 12-digit number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { id: 'bank_account', label: 'long bank/account number', regex: /\b(?![6-9]\d{9}\b)\d{9,18}\b/ },
  { id: 'self_name', label: 'personal name declaration', regex: /\b(?:my name is|i am|s\/o|d\/o|w\/o)\s+[A-Z][a-z]{1,25}\b/i },
  { id: 'otp', label: 'OTP or PIN reference', regex: /\b(?:otp|pin\s*code|passcode)\s*[:=]?\s*\d{4,8}\b/i },
]);

const ACCUSATORY_LANGUAGE_PATTERNS = Object.freeze([
  { term: 'fraud', pattern: /\bfraud(?:ulent)?\b/i, replacement: 'discrepancy concern' },
  { term: 'cheat', pattern: /\bcheat(?:ing|ed|s)?\b/i, replacement: 'potential measurement discrepancy' },
  { term: 'scam', pattern: /\bscam(?:mer|ming|s)?\b/i, replacement: 'unverified measurement concern' },
  { term: 'thief / stealing', pattern: /\b(?:thief|thieves|stealing|stole|stolen)\b/i, replacement: 'shortage observation' },
  { term: 'rigged', pattern: /\brigged\b/i, replacement: 'unverified reading concern' },
  { term: 'tampered', pattern: /\btamper(?:ed|ing)?\b/i, replacement: 'seal/verification check requested' },
  { term: 'corrupt', pattern: /\bcorrupt(?:ion)?\b/i, replacement: 'service verification concern' },
]);

/**
 * Detects personal identifiers so drafts and summaries stay privacy-minimised.
 */
export function detectSensitivePII(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  const matches = [];
  for (const item of EXTRA_PII_PATTERNS) {
    if (item.regex.test(text)) {
      matches.push(item.label);
    }
  }
  return matches;
}

/**
 * Redacts personal data and secrets using the shared repo dataMinimization utility.
 */
export function sanitizeObservationText(text) {
  if (typeof text !== 'string') return '';
  return minimizeForExternal(text).trim();
}

/**
 * Flags accusatory/fraud-inferring terms so summaries remain neutral and factual.
 */
export function detectAccusatoryLanguage(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return ACCUSATORY_LANGUAGE_PATTERNS.filter((entry) => entry.pattern.test(text)).map((entry) => entry.term);
}

/**
 * Neutralizes accusatory phrasing into objective Legal Metrology observation wording.
 */
export function reframeToNeutralText(text) {
  if (typeof text !== 'string') return '';
  let out = sanitizeObservationText(text);
  for (const entry of ACCUSATORY_LANGUAGE_PATTERNS) {
    out = out.replace(new RegExp(entry.pattern.source, 'gi'), entry.replacement);
  }
  return out.trim();
}

/**
 * Filters state channels by search text (used by UI search & empty-state handling).
 */
export function filterMetrologyChannels(query = '') {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!q) return [...STATE_METROLOGY_CHANNELS];
  return STATE_METROLOGY_CHANNELS.filter(
    (c) =>
      c.stateName.toLowerCase().includes(q) ||
      c.stateCode.toLowerCase().includes(q) ||
      c.stateAuthority.toLowerCase().includes(q)
  );
}

export function getStateChannelByCode(stateCode) {
  return STATE_METROLOGY_CHANNELS.find((c) => c.stateCode === stateCode) || STATE_METROLOGY_CHANNELS[STATE_METROLOGY_CHANNELS.length - 1];
}

export function getSettingById(settingId) {
  return INSTRUMENT_SETTINGS.find((s) => s.id === settingId) || INSTRUMENT_SETTINGS[0];
}

/**
 * Builds submission steps for the selected state channel and instrument setting.
 */
export function buildSubmissionSteps(stateCode, settingId) {
  const channel = getStateChannelByCode(stateCode);
  const setting = getSettingById(settingId);
  const isMarket = setting.id !== 'public_weighbridge';

  return [
    {
      step: 1,
      title: 'Record Safe, Objective Observations Only',
      detail:
        'Note the date, approximate time, general facility location, and whether the verification certificate/stamp and zero display were visible. Do not touch the instrument or argue on-site.',
    },
    {
      step: 2,
      title: `Submit to ${channel.stateAuthority}`,
      detail: channel.verifiedStatePortal
        ? `File a neutral verification/inspection request via ${channel.verifiedStatePortal.name} (${channel.verifiedStatePortal.url}) or the District Legal Metrology Office. (${channel.dedicatedMetrologyPortalStatus})`
        : `Submit your neutral observation summary to the District Legal Metrology Officer / Assistant Controller (${channel.localContactGuidance}).`,
    },
    ...(isMarket
      ? [
          {
            step: 3,
            title: 'Notify Municipal Market Authority (If Inside a Municipal Market)',
            detail: `Share the same factual summary with the ${channel.municipalBody} so market management can coordinate inspection without on-site confrontation.`,
          },
        ]
      : []),
    {
      step: isMarket ? 4 : 3,
      title: 'Use National Consumer Helpline (1915) as Referral Channel',
      detail:
        'If state office details are unclear or unverified locally, log the concern via National Consumer Helpline (https://consumerhelpline.gov.in or toll-free 1915) or CPGRAMS (https://pgportal.gov.in) and retain only the reference number.',
    },
  ];
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Validates resident observation input with PII minimization and non-inference checks.
 */
export function validateObservationInput(input, referenceDate = new Date()) {
  const fieldErrors = {};
  const errors = [];

  if (!input || typeof input !== 'object') {
    return {
      valid: false,
      fieldErrors: { form: 'Observation data must be provided.' },
      errors: ['Observation data must be provided.'],
      hasPII: false,
      hasAccusatoryTerms: false,
    };
  }

  const stateMatch = STATE_METROLOGY_CHANNELS.find((c) => c.stateCode === input.stateCode);
  if (!stateMatch) {
    fieldErrors.stateCode = 'Please select a valid State or Union Territory jurisdiction.';
    errors.push(fieldErrors.stateCode);
  }

  const settingMatch = INSTRUMENT_SETTINGS.find((s) => s.id === input.instrumentSetting);
  if (!settingMatch) {
    fieldErrors.instrumentSetting = 'Please select the weighing instrument setting.';
    errors.push(fieldErrors.instrumentSetting);
  }

  if (!isValidIsoDate(input.observationDate)) {
    fieldErrors.observationDate = 'Enter a valid observation date in YYYY-MM-DD format.';
    errors.push(fieldErrors.observationDate);
  } else {
    const todayIso = referenceDate.toISOString().slice(0, 10);
    if (input.observationDate > todayIso) {
      fieldErrors.observationDate = 'Observation date cannot be in the future.';
      errors.push(fieldErrors.observationDate);
    }
  }

  const location = typeof input.facilityLocation === 'string' ? input.facilityLocation.trim() : '';
  if (location.length < 4 || location.length > 140) {
    fieldErrors.facilityLocation = 'Enter a general market or weighbridge area description (4 to 140 characters).';
    errors.push(fieldErrors.facilityLocation);
  }

  const certMatch = CERTIFICATE_STATUS_OPTIONS.find((c) => c.id === input.certificateStatus);
  if (!certMatch) {
    fieldErrors.certificateStatus = 'Select what was observed regarding the verification certificate.';
    errors.push(fieldErrors.certificateStatus);
  }

  const details = typeof input.observationDetails === 'string' ? input.observationDetails.trim() : '';
  if (details.length < 10 || details.length > 600) {
    fieldErrors.observationDetails = 'Enter an objective observation description (10 to 600 characters).';
    errors.push(fieldErrors.observationDetails);
  }

  const estimate = typeof input.residentEstimate === 'string' ? input.residentEstimate.trim() : '';
  if (estimate.length > 160) {
    fieldErrors.residentEstimate = 'Resident reference estimate must be 160 characters or fewer.';
    errors.push(fieldErrors.residentEstimate);
  }

  // PII checks across all free-text fields
  let hasPII = false;
  for (const [key, value] of [
    ['facilityLocation', location],
    ['observationDetails', details],
    ['residentEstimate', estimate],
  ]) {
    const piiHits = detectSensitivePII(value);
    if (piiHits.length > 0) {
      hasPII = true;
      const msg = `Remove personal data (${piiHits.join(', ')}) to protect privacy.`;
      fieldErrors[key] = fieldErrors[key] ? `${fieldErrors[key]} ${msg}` : msg;
      errors.push(msg);
    }
  }

  // Check for accusatory/fraud-inferring terms
  const accusatoryHits = [
    ...detectAccusatoryLanguage(location),
    ...detectAccusatoryLanguage(details),
    ...detectAccusatoryLanguage(estimate),
  ];
  const hasAccusatoryTerms = accusatoryHits.length > 0;
  if (hasAccusatoryTerms) {
    const msg = `Use neutral observation language instead of inferring intent or fraud (flagged: ${[...new Set(accusatoryHits)].join(', ')}).`;
    fieldErrors.observationDetails = fieldErrors.observationDetails
      ? `${fieldErrors.observationDetails} ${msg}`
      : msg;
    errors.push(msg);
  }

  return {
    valid: errors.length === 0,
    fieldErrors,
    errors,
    hasPII,
    hasAccusatoryTerms,
  };
}

/**
 * Generates a neutral, privacy-minimised complaint summary without inferring fraud.
 */
export function buildNeutralComplaintSummary(input, options = {}) {
  const referenceDate = options.referenceDate instanceof Date ? options.referenceDate : new Date();
  const validation = validateObservationInput(input, referenceDate);

  if (!validation.valid) {
    return {
      ok: false,
      fieldErrors: validation.fieldErrors,
      errors: validation.errors,
    };
  }

  const channel = getStateChannelByCode(input.stateCode);
  const setting = getSettingById(input.instrumentSetting);
  const certOption = CERTIFICATE_STATUS_OPTIONS.find((c) => c.id === input.certificateStatus);
  const cleanLocation = sanitizeObservationText(input.facilityLocation);
  const cleanDetails = reframeToNeutralText(input.observationDetails);
  const cleanEstimate = typeof input.residentEstimate === 'string' ? reframeToNeutralText(input.residentEstimate) : '';

  const lines = [
    `SUBJECT: Request for Routine Legal Metrology Verification / Inspection (${setting.label})`,
    `JURISDICTION: ${channel.jurisdiction} (${channel.stateAuthority})`,
    `GUIDE VERIFICATION DATE: ${WEIGHBRIDGE_GUIDE_PROVENANCE.lastVerified}`,
    `OBSERVATION DATE: ${input.observationDate}`,
    `LOCATION / FACILITY AREA: ${cleanLocation}`,
    `VERIFICATION CERTIFICATE / SEAL OBSERVED: ${certOption.label}`,
    '',
    'OBJECTIVE OBSERVATIONS:',
    `- ${cleanDetails}`,
    '',
    ...(cleanEstimate
      ? [
          'RESIDENT REFERENCE ESTIMATE (UNVERIFIED):',
          `- ${cleanEstimate}`,
          '- Disclaimer: This estimate is an unverified personal reference only and does not establish defect, fraud, or tampering.',
          '',
        ]
      : []),
    'REQUESTED ACTION:',
    '- Kindly conduct a routine verification/calibration check of the weighing instrument and confirm whether valid verification stamping and customer display requirements are met.',
    '- No allegation of intent, fraud, or tampering is asserted by this observation.',
    '',
    'UNKNOWN / UNVERIFIED LOCAL DETAILS:',
    `- Applicable fees / inspection timelines / local officer contact: ${channel.feeGuidance}`,
    '',
    'OFFICIAL REFERENCE SOURCES:',
    ...OFFICIAL_METROLOGY_SOURCES.map((src) => `- ${src.name}: ${src.url} (verified ${src.lastVerified})`),
  ];

  return {
    ok: true,
    jurisdiction: channel.jurisdiction,
    verificationDate: WEIGHBRIDGE_GUIDE_PROVENANCE.lastVerified,
    officialSources: OFFICIAL_METROLOGY_SOURCES,
    channel,
    setting,
    summaryText: lines.join('\n'),
  };
}

function resolveStorage(storageOverride) {
  if (storageOverride) return storageOverride;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Loads saved, privacy-minimised observation drafts safely.
 */
export function loadObservationDrafts(storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return { ok: true, drafts: [] };
  }
  try {
    const raw = storage.getItem(WEIGHBRIDGE_DRAFTS_STORAGE_KEY);
    if (!raw) return { ok: true, drafts: [] };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return { ok: false, drafts: [], error: 'Saved draft storage format is invalid.' };
    }
    const sanitized = parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        id: item.id,
        stateCode: typeof item.stateCode === 'string' ? item.stateCode : 'OTHER',
        instrumentSetting: typeof item.instrumentSetting === 'string' ? item.instrumentSetting : 'public_weighbridge',
        observationDate: typeof item.observationDate === 'string' ? item.observationDate : '',
        facilityLocation: sanitizeObservationText(item.facilityLocation || ''),
        certificateStatus: typeof item.certificateStatus === 'string' ? item.certificateStatus : 'not_visible_unknown',
        observationDetails: sanitizeObservationText(item.observationDetails || ''),
        residentEstimate: sanitizeObservationText(item.residentEstimate || ''),
        checkedSafetyIds: Array.isArray(item.checkedSafetyIds) ? item.checkedSafetyIds.filter((x) => typeof x === 'string') : [],
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : '',
        correctedCount: Number.isFinite(item.correctedCount) ? item.correctedCount : 0,
      }));
    return { ok: true, drafts: sanitized };
  } catch {
    return { ok: false, drafts: [], error: 'Unable to read saved observation drafts from local browser storage.' };
  }
}

/**
 * Saves a new draft or corrects an existing draft (updating only minimised non-PII fields).
 */
export function saveObservationDraft(input, options = {}) {
  const referenceDate = options.referenceDate instanceof Date ? options.referenceDate : new Date();
  const validation = validateObservationInput(input, referenceDate);
  if (!validation.valid) {
    return {
      ok: false,
      fieldErrors: validation.fieldErrors,
      errors: validation.errors,
    };
  }

  const storage = resolveStorage(options.storage);
  if (!storage) {
    return { ok: false, errors: ['Local browser storage is unavailable.'] };
  }

  const current = loadObservationDrafts(storage);
  if (!current.ok) {
    return { ok: false, errors: [current.error] };
  }

  const nowIso = referenceDate.toISOString();
  const existingIndex = input.id ? current.drafts.findIndex((d) => d.id === input.id) : -1;
  const existing = existingIndex >= 0 ? current.drafts[existingIndex] : null;

  const minimizedRecord = {
    id: existing ? existing.id : `wm-obs-${Date.now()}`,
    stateCode: input.stateCode,
    instrumentSetting: input.instrumentSetting,
    observationDate: input.observationDate,
    facilityLocation: sanitizeObservationText(input.facilityLocation),
    certificateStatus: input.certificateStatus,
    observationDetails: reframeToNeutralText(input.observationDetails),
    residentEstimate: typeof input.residentEstimate === 'string' ? reframeToNeutralText(input.residentEstimate) : '',
    checkedSafetyIds: Array.isArray(input.checkedSafetyIds) ? [...new Set(input.checkedSafetyIds)] : [],
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
    correctedCount: existing ? (existing.correctedCount || 0) + 1 : 0,
  };

  const nextDrafts =
    existingIndex >= 0
      ? current.drafts.map((d, idx) => (idx === existingIndex ? minimizedRecord : d))
      : [minimizedRecord, ...current.drafts];

  try {
    storage.setItem(WEIGHBRIDGE_DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    return {
      ok: true,
      draft: minimizedRecord,
      drafts: nextDrafts,
      isCorrection: existingIndex >= 0,
    };
  } catch {
    return { ok: false, errors: ['Failed to save draft to local browser storage.'] };
  }
}

/**
 * Deletes a single saved observation draft by ID.
 */
export function deleteObservationDraft(id, storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return { ok: false, errors: ['Local browser storage is unavailable.'] };
  }
  const current = loadObservationDrafts(storage);
  if (!current.ok) {
    return { ok: false, errors: [current.error] };
  }
  const nextDrafts = current.drafts.filter((d) => d.id !== id);
  try {
    storage.setItem(WEIGHBRIDGE_DRAFTS_STORAGE_KEY, JSON.stringify(nextDrafts));
    return { ok: true, drafts: nextDrafts };
  } catch {
    return { ok: false, errors: ['Failed to delete draft from local browser storage.'] };
  }
}

/**
 * Deletes all locally saved observation drafts.
 */
export function clearAllObservationDrafts(storageOverride) {
  const storage = resolveStorage(storageOverride);
  if (!storage) {
    return { ok: false, errors: ['Local browser storage is unavailable.'] };
  }
  try {
    storage.removeItem(WEIGHBRIDGE_DRAFTS_STORAGE_KEY);
    return { ok: true, drafts: [] };
  } catch {
    return { ok: false, errors: ['Failed to clear saved drafts from local browser storage.'] };
  }
}
