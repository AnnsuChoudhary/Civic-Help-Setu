/**
 * issue3342AccessiblePollingStationDirectoryService.js
 *
 * Issue #3342: Accessible Polling Station Facility Verification Directory.
 *
 * Official-source directory of polling-station accessibility facilities
 * (ramps, accessible toilets, signage, assistance arrangements, wheelchairs,
 * Braille overlays, drinking water, shaded seating, and accessible drop-off),
 * supporting ECI/CEO/DEO data ingestion with source timestamps, strict
 * provenance separation between officially listed facilities and moderated
 * citizen observations, and a privacy-safe correction/reporting workflow.
 *
 * Mandatory guardrails:
 * 1. Import published ECI/CEO/DEO facility records strictly from verified
 *    HTTPS `.gov.in` / `.nic.in` sources with valid ISO-8601 source timestamps
 *    and freshness tracking (90-day freshness window).
 * 2. Strictly distinguish `OFFICIAL_SOURCE` listings (ECI/CEO/DEO) from
 *    `CITIZEN_OBSERVATION` field reports; citizen observations never mutate
 *    or overwrite official facility truth.
 * 3. Provide a moderated correction/reporting workflow where submissions are
 *    held in `SUBMITTED_PENDING_MODERATION` until reviewed by an authorized
 *    moderator role, with immutable audit trails and official ECI/CEO/DEO
 *    escalation links.
 * 4. Privacy & Non-Inference Guarantee: NEVER collect, store, infer, or
 *    expose voter identities (names, EPIC numbers, roll serials, Aadhaar,
 *    phone, email, reporter identities) OR infer/classify any person's
 *    disability, medical diagnosis, impairment, or UDID status.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3342_METADATA = Object.freeze({
  issueNumber: 3342,
  title: 'Accessible Polling Station Facility Verification Directory',
  domain: 'elections-accessibility-facility-directory',
  statutoryBasis:
    'Rights of Persons with Disabilities Act, 2016 (Sections 29 & 40); Representation of the People Act, 1951 (Section 128 — Secrecy of Voting); Conduct of Elections Rules, 1961 (Rule 49N); ECI Assured Minimum Facilities (AMF) & Accessible Elections Guidelines',
  lastVerified: '2026-12-17',
  exposesVoterIdentities: false,
  infersPersonDisability: false,
  separatesOfficialFromCitizenObservations: true,
  requiresModerationBeforePublicDisplay: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_DESCRIPTION_LENGTH = 600;
export const MIN_DESCRIPTION_LENGTH = 10;
export const MIN_MODERATION_NOTE_LENGTH = 8;

export const PROVENANCE_TYPES = Object.freeze({
  OFFICIAL_SOURCE: 'OFFICIAL_SOURCE',
  CITIZEN_OBSERVATION: 'CITIZEN_OBSERVATION',
});

export const PROVENANCE_BADGE_LABELS = Object.freeze({
  [PROVENANCE_TYPES.OFFICIAL_SOURCE]:
    'Official ECI / CEO / DEO Published Facility Listing',
  [PROVENANCE_TYPES.CITIZEN_OBSERVATION]:
    'Moderated Citizen Field Observation (Non-Official)',
});

export const OFFICIAL_ISSUER_TIERS = Object.freeze({
  ECI: 'ECI',
  CEO: 'CEO',
  DEO: 'DEO',
});

export const FACILITY_CATEGORIES = Object.freeze({
  RAMP: 'ramp',
  ACCESSIBLE_TOILET: 'accessible_toilet',
  SIGNAGE: 'signage',
  ASSISTANCE_ARRANGEMENT: 'assistance_arrangement',
  WHEELCHAIR: 'wheelchair',
  DRINKING_WATER: 'drinking_water',
  SHADED_SEATING: 'shaded_seating',
  BRAILLE_AND_TACTILE: 'braille_and_tactile',
  PARKING_DROP_OFF: 'parking_drop_off',
  COMMUNICATION_SUPPORT: 'communication_support',
});

export const FACILITY_CATEGORY_LABELS = Object.freeze({
  [FACILITY_CATEGORIES.RAMP]: 'Ramp (Permanent / Portable with Handrail)',
  [FACILITY_CATEGORIES.ACCESSIBLE_TOILET]: 'Accessible Toilet (Divyangjan-Friendly)',
  [FACILITY_CATEGORIES.SIGNAGE]: 'Accessible Wayfinding & Large-Print Signage',
  [FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT]:
    'Assistance Arrangement (PwD Helpdesk, Volunteers & Priority Entry)',
  [FACILITY_CATEGORIES.WHEELCHAIR]: 'On-Site Wheelchair Availability',
  [FACILITY_CATEGORIES.DRINKING_WATER]: 'Accessible Drinking Water Facility',
  [FACILITY_CATEGORIES.SHADED_SEATING]: 'Shaded Waiting & Seating Area',
  [FACILITY_CATEGORIES.BRAILLE_AND_TACTILE]: 'Braille Ballot Overlay & Tactile Guides',
  [FACILITY_CATEGORIES.PARKING_DROP_OFF]: 'Accessible Drop-Off / Designated Parking',
  [FACILITY_CATEGORIES.COMMUNICATION_SUPPORT]:
    'Sign-Language / Visual Queue & Audio Guidance',
});

export const CORE_AMF_FACILITIES = Object.freeze([
  FACILITY_CATEGORIES.RAMP,
  FACILITY_CATEGORIES.ACCESSIBLE_TOILET,
  FACILITY_CATEGORIES.SIGNAGE,
  FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT,
]);

export const FACILITY_LISTING_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  PARTIAL: 'PARTIAL',
  UNAVAILABLE: 'UNAVAILABLE',
  NOT_REPORTED: 'NOT_REPORTED',
});

export const REPORT_TYPES = Object.freeze({
  MISSING_FACILITY: 'MISSING_FACILITY',
  INACCURATE_LISTING: 'INACCURATE_LISTING',
  DAMAGED_OR_BLOCKED: 'DAMAGED_OR_BLOCKED',
  ASSISTANCE_ARRANGEMENT_GAP: 'ASSISTANCE_ARRANGEMENT_GAP',
  SIGNAGE_DEFICIENCY: 'SIGNAGE_DEFICIENCY',
  VERIFIED_FUNCTIONAL: 'VERIFIED_FUNCTIONAL',
});

export const MODERATION_STATUSES = Object.freeze({
  SUBMITTED_PENDING_MODERATION: 'SUBMITTED_PENDING_MODERATION',
  UNDER_MODERATOR_REVIEW: 'UNDER_MODERATOR_REVIEW',
  APPROVED_PUBLIC_OBSERVATION: 'APPROVED_PUBLIC_OBSERVATION',
  ESCALATED_TO_DEO_CEO: 'ESCALATED_TO_DEO_CEO',
  REJECTED_MODERATOR: 'REJECTED_MODERATOR',
  RESOLVED_OFFICIAL_SYNC: 'RESOLVED_OFFICIAL_SYNC',
});

export const MODERATOR_ROLES = Object.freeze({
  DEO_DATA_MODERATOR: 'DEO_DATA_MODERATOR',
  CEO_ACCESSIBILITY_NODAL: 'CEO_ACCESSIBILITY_NODAL',
  CIVIC_DIRECTORY_MODERATOR: 'CIVIC_DIRECTORY_MODERATOR',
});

export const ALLOWED_MODERATION_TRANSITIONS = Object.freeze({
  [MODERATION_STATUSES.SUBMITTED_PENDING_MODERATION]: Object.freeze([
    MODERATION_STATUSES.UNDER_MODERATOR_REVIEW,
    MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
    MODERATION_STATUSES.ESCALATED_TO_DEO_CEO,
    MODERATION_STATUSES.REJECTED_MODERATOR,
  ]),
  [MODERATION_STATUSES.UNDER_MODERATOR_REVIEW]: Object.freeze([
    MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
    MODERATION_STATUSES.ESCALATED_TO_DEO_CEO,
    MODERATION_STATUSES.REJECTED_MODERATOR,
  ]),
  [MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION]: Object.freeze([
    MODERATION_STATUSES.ESCALATED_TO_DEO_CEO,
    MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC,
    MODERATION_STATUSES.REJECTED_MODERATOR,
  ]),
  [MODERATION_STATUSES.ESCALATED_TO_DEO_CEO]: Object.freeze([
    MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC,
    MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
    MODERATION_STATUSES.REJECTED_MODERATOR,
  ]),
  [MODERATION_STATUSES.REJECTED_MODERATOR]: Object.freeze([
    MODERATION_STATUSES.UNDER_MODERATOR_REVIEW,
  ]),
  [MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC]: Object.freeze([]),
});

export const PUBLIC_VISIBLE_OBSERVATION_STATUSES = Object.freeze([
  MODERATION_STATUSES.APPROVED_PUBLIC_OBSERVATION,
  MODERATION_STATUSES.RESOLVED_OFFICIAL_SYNC,
]);

export const PRIVACY_AND_NON_INFERENCE_NOTICE =
  'PRIVACY & NON-INFERENCE GUARANTEE: This directory tracks physical polling-station accessibility infrastructure only. It never requests, stores, infers, or publishes voter identities (names, EPIC numbers, electoral-roll serials, Aadhaar, contact numbers, or reporter identities) and never infers or records any person’s disability, impairment, UDID, or medical condition.';

export const OFFICIAL_VS_CITIZEN_PROVENANCE_NOTICE =
  'PROVENANCE SEPARATION: Official ECI/CEO/DEO facility listings reflect published government datasets with source timestamps. Citizen observations reflect moderated field feedback only and never overwrite official facility records until re-imported from an updated official ECI/CEO/DEO source.';

export const PROHIBITED_VOTER_IDENTITY_FIELDS = Object.freeze([
  'voterId',
  'epicNumber',
  'epicNo',
  'voterName',
  'electorName',
  'electorId',
  'fatherName',
  'motherName',
  'spouseName',
  'relativeName',
  'serialNumberInRoll',
  'partSerialNo',
  'houseNumber',
  'aadhaar',
  'pan',
  'phone',
  'mobile',
  'email',
  'otp',
  'password',
  'biometric',
  'bankAccount',
  'ifsc',
  'reporterName',
  'reporterEmail',
  'reporterPhone',
  'reporterEpic',
  'submitterName',
  'submitterId',
  'userId',
  'ipAddress',
  'deviceId',
  'sessionToken',
]);

export const PROHIBITED_DISABILITY_INFERENCE_FIELDS = Object.freeze([
  'disabilityType',
  'inferredDisability',
  'predictedDisability',
  'disabilityCategory',
  'medicalDiagnosis',
  'diagnosis',
  'udid',
  'udidNumber',
  'disabilityCertificate',
  'disabilityCertificateNumber',
  'benchmarkDisabilityPercent',
  'disabilityPercent',
  'impairmentType',
  'impairmentProfile',
  'healthCondition',
  'medicalCondition',
  'mobilityScore',
  'sensoryProfile',
  'cognitiveProfile',
  'voterDisability',
  'personDisability',
  'assistiveNeedInference',
]);

const VOTER_IDENTITY_TEXT_PATTERNS = Object.freeze([
  { code: 'AADHAAR_PATTERN', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { code: 'PAN_PATTERN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { code: 'EPIC_PATTERN', regex: /\b[A-Z]{3}\d{7}\b/ },
  { code: 'EMAIL_PATTERN', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i },
  { code: 'INDIAN_PHONE_PATTERN', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/ },
  {
    code: 'VOTER_ROLL_IDENTITY_PHRASE',
    regex: /\b(voter\s+name|elector\s+name|epic\s*(?:no|number)|roll\s+serial)\s*[:=]/i,
  },
]);

const DISABILITY_INFERENCE_TEXT_PATTERNS = Object.freeze([
  {
    code: 'PERSON_DISABILITY_ATTRIBUTION',
    regex:
      /\b(voter|elector|citizen|person|visitor|reporter|he|she|they)\s+(?:has|have|is|appears|looks|seems)\s+(?:a\s+|an\s+)?(blind|visually\s+impaired|deaf|hard\s+of\s+hearing|orthopedic|locomotor|intellectual|mental\s+illness|autis(?:m|tic)|cerebral\s+palsy|disabled|handicapped|wheelchair[- ]bound|speech\s+impaired)\b/i,
  },
  {
    code: 'UDID_OR_CERTIFICATE_REFERENCE',
    regex: /\b(udid|disability\s+certificate|benchmark\s+disability\s+of\s+\d+%)\b/i,
  },
  {
    code: 'EXPLICIT_DISABILITY_INFERENCE',
    regex: /\binfer(?:red|ring)?\s+(?:person'?s\s+|voter'?s\s+)?disability\b/i,
  },
]);

export const OFFICIAL_ECI_ACCESSIBILITY_PORTALS = Object.freeze([
  Object.freeze({
    id: 'eci-pwd-portal',
    title: 'Election Commission of India — Persons with Disabilities (PwD) & AMF Portal',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    url: 'https://www.eci.gov.in/persons-with-disabilities',
    covers:
      'Official Assured Minimum Facilities (AMF) norms, Saksham-ECI guidance, accessible polling station instructions, and Rule 49N companion rules.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-voters-portal',
    title: "ECI Voters' Service Portal",
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    url: 'https://voters.eci.gov.in',
    covers:
      'Official polling-station lookup, electoral services, and accessibility/assistance service requests.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-electoral-search',
    title: 'ECI Polling Station & Electoral Roll Search',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    url: 'https://electoralsearch.eci.gov.in',
    covers:
      'Official constituency and polling-station location verification directly on ECI infrastructure.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-cvigil',
    title: 'ECI cVIGIL Official Reporting Channel',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    url: 'https://cvigil.eci.gov.in',
    covers: 'Official election conduct and polling-day grievance reporting channel.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-delhi',
    title: 'Chief Electoral Officer (CEO), NCT of Delhi',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.CEO,
    url: 'https://ceodelhi.gov.in',
    covers: 'State/UT CEO polling-station facility lists and DEO accessibility nodal contacts.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-maharashtra',
    title: 'Chief Electoral Officer (CEO), Maharashtra',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.CEO,
    url: 'https://ceo.maharashtra.gov.in',
    covers: 'Maharashtra CEO district-wise polling-station accessibility disclosures.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-up',
    title: 'Chief Electoral Officer (CEO), Uttar Pradesh',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.CEO,
    url: 'https://ceouttarpradesh.nic.in',
    covers: 'Uttar Pradesh CEO polling-station AMF and DEO contact directory.',
    lastVerifiedAt: '2026-12-17',
  }),
  Object.freeze({
    id: 'indiacode-rpwd',
    title: 'India Code — Rights of Persons with Disabilities Act, 2016',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    url: 'https://www.indiacode.nic.in',
    covers: 'Statutory mandate for accessible voting and public building accessibility.',
    lastVerifiedAt: '2026-12-17',
  }),
]);

export const OFFICIAL_ACCESSIBILITY_HELPLINES = Object.freeze([
  Object.freeze({
    id: 'voter-helpline-1950',
    name: 'National Voter Helpline',
    contactNumber: '1950',
    purpose:
      'Official ECI toll-free helpline for polling-station facility confirmation, wheelchair/assistance requests, and DEO nodal officer contacts.',
  }),
  Object.freeze({
    id: 'saksham-eci-app',
    name: 'Saksham-ECI Official App',
    contactNumber: 'Official ECI Mobile App',
    purpose:
      'Official ECI application for polling-station accessibility facilities, wheelchair/pick-and-drop requests, and DEO accessibility support.',
  }),
  Object.freeze({
    id: 'vha-app',
    name: 'Voter Helpline App (VHA)',
    contactNumber: 'Official ECI Mobile App',
    purpose: 'Official ECI portal app for polling-station details and official grievance submission.',
  }),
  Object.freeze({
    id: 'erss-112',
    name: 'Emergency Response Support System',
    contactNumber: '112',
    purpose: 'Immediate emergency assistance at or near a polling location.',
  }),
]);

export const SEED_OFFICIAL_POLLING_STATIONS = Object.freeze([
  Object.freeze({
    stationId: 'DL-AC40-PS012',
    stateCode: 'DL',
    districtName: 'New Delhi',
    acNumber: 40,
    acName: 'New Delhi',
    partNumber: '12',
    stationName: 'NDMC Navyug School, Peshwa Road (Room 1)',
    localityAddress: 'Peshwa Road, Gole Market, New Delhi - 110001',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.CEO,
    officialSourceUrl: 'https://ceodelhi.gov.in/AccessiblePollingStations2026.aspx',
    sourceDatasetId: 'CEO-DL-AMF-2026-Q4',
    sourceTimestamp: '2026-11-28T09:30:00Z',
    lastVerifiedAt: '2026-11-28T09:30:00Z',
    facilities: Object.freeze({
      [FACILITY_CATEGORIES.RAMP]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Permanent concrete ramp at main gate with bilateral steel handrails.',
      },
      [FACILITY_CATEGORIES.ACCESSIBLE_TOILET]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Ground-floor wide-door accessible toilet block near courtyard.',
      },
      [FACILITY_CATEGORIES.SIGNAGE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'High-contrast bilingual directional signage from gate to booth room.',
      },
      [FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Dedicated Voter Facilitation Desk, 2 trained NSS volunteers, priority entry lane.',
      },
      [FACILITY_CATEGORIES.WHEELCHAIR]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: '2 folding wheelchairs stationed at entrance helpdesk.',
      },
      [FACILITY_CATEGORIES.DRINKING_WATER]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Low-height drinking water dispenser near shaded waiting area.',
      },
      [FACILITY_CATEGORIES.SHADED_SEATING]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Covered verandah with 16 chairs for priority waiting.',
      },
      [FACILITY_CATEGORIES.BRAILLE_AND_TACTILE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Dummy Braille ballot sheet and tactile EVM overlay issued at booth.',
      },
      [FACILITY_CATEGORIES.PARKING_DROP_OFF]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Step-free drop-off bay adjacent to Gate 1.',
      },
      [FACILITY_CATEGORIES.COMMUNICATION_SUPPORT]: {
        status: FACILITY_LISTING_STATUS.PARTIAL,
        details: 'Visual queue display board available; ISL interpreter on sector roster.',
      },
    }),
  }),
  Object.freeze({
    stationId: 'MH-AC187-PS045',
    stateCode: 'MH',
    districtName: 'Mumbai City',
    acNumber: 187,
    acName: 'Colaba',
    partNumber: '45',
    stationName: 'BMC Municipal Primary School, Cuffe Parade (Ground Hall)',
    localityAddress: 'Cuffe Parade, Colaba, Mumbai - 400005',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.DEO,
    officialSourceUrl: 'https://ceo.maharashtra.gov.in/deo-mumbai-city-amf-list',
    sourceDatasetId: 'DEO-MUM-AMF-2026-11',
    sourceTimestamp: '2026-11-18T11:15:00Z',
    lastVerifiedAt: '2026-11-18T11:15:00Z',
    facilities: Object.freeze({
      [FACILITY_CATEGORIES.RAMP]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Permanent 1:12 slope ramp leading directly to Ground Hall.',
      },
      [FACILITY_CATEGORIES.ACCESSIBLE_TOILET]: {
        status: FACILITY_LISTING_STATUS.PARTIAL,
        details: 'Ground-floor toilet available; grab bar installation scheduled per DEO circular.',
      },
      [FACILITY_CATEGORIES.SIGNAGE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Marathi/English directional boards and tactile room numbers.',
      },
      [FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Booth helpdesk with priority entry and Rule 49N companion briefing.',
      },
      [FACILITY_CATEGORIES.WHEELCHAIR]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: '1 wheelchair available at school entrance.',
      },
      [FACILITY_CATEGORIES.DRINKING_WATER]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Filtered drinking water counter on ground floor.',
      },
      [FACILITY_CATEGORIES.SHADED_SEATING]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Shaded courtyard canopy with seating.',
      },
      [FACILITY_CATEGORIES.BRAILLE_AND_TACTILE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Braille EVM unit numerals and dummy ballot sheet.',
      },
      [FACILITY_CATEGORIES.PARKING_DROP_OFF]: {
        status: FACILITY_LISTING_STATUS.PARTIAL,
        details: 'Curb-cut drop-off at main gate; no dedicated internal parking bay.',
      },
      [FACILITY_CATEGORIES.COMMUNICATION_SUPPORT]: {
        status: FACILITY_LISTING_STATUS.NOT_REPORTED,
        details: 'Not separately reported in DEO Q4 dataset.',
      },
    }),
  }),
  Object.freeze({
    stationId: 'UP-AC173-PS108',
    stateCode: 'UP',
    districtName: 'Lucknow',
    acNumber: 173,
    acName: 'Lucknow East',
    partNumber: '108',
    stationName: 'Rajkiya Inter College, Gomti Nagar (East Wing)',
    localityAddress: 'Vibhuti Khand, Gomti Nagar, Lucknow - 226010',
    issuerAuthority: OFFICIAL_ISSUER_TIERS.ECI,
    officialSourceUrl: 'https://www.eci.gov.in/persons-with-disabilities/amf-sample-lucknow',
    sourceDatasetId: 'ECI-AMF-UP-2026-12',
    sourceTimestamp: '2026-12-05T08:00:00Z',
    lastVerifiedAt: '2026-12-05T08:00:00Z',
    facilities: Object.freeze({
      [FACILITY_CATEGORIES.RAMP]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Permanent ramp with non-slip chequered tiles and double-height rails.',
      },
      [FACILITY_CATEGORIES.ACCESSIBLE_TOILET]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Separate accessible toilet unit with ramp access.',
      },
      [FACILITY_CATEGORIES.SIGNAGE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Hindi/English large-print signage and illuminated booth indicator.',
      },
      [FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Dedicated Saksham volunteer desk and priority queue management.',
      },
      [FACILITY_CATEGORIES.WHEELCHAIR]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: '2 wheelchairs verified at entrance.',
      },
      [FACILITY_CATEGORIES.DRINKING_WATER]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Accessible water tap point outside East Wing.',
      },
      [FACILITY_CATEGORIES.SHADED_SEATING]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Pandals with benches and chairs for priority waiting.',
      },
      [FACILITY_CATEGORIES.BRAILLE_AND_TACTILE]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Braille dummy ballot paper and EVM tactile overlay.',
      },
      [FACILITY_CATEGORIES.PARKING_DROP_OFF]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Designated accessible vehicle drop-off lane inside campus.',
      },
      [FACILITY_CATEGORIES.COMMUNICATION_SUPPORT]: {
        status: FACILITY_LISTING_STATUS.AVAILABLE,
        details: 'Visual token board and district sign-language support helpline.',
      },
    }),
  }),
]);

/**
 * Validates that a URL is an HTTPS official Indian government domain (.gov.in or .nic.in).
 */
export function isValidOfficialGovUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    return /^[a-z0-9.-]+\.(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates real ISO-8601 date or timestamp strings (rejecting impossible calendar dates like 2026-02-30).
 */
export function isValidIsoTimestamp(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(
    trimmed,
  );
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return false;
  }
  return !Number.isNaN(Date.parse(trimmed));
}

/**
 * Evaluates whether an official source timestamp is fresh (<= 90 days) or stale.
 */
export function evaluateSourceFreshness(sourceTimestamp, referenceDate = new Date()) {
  if (!isValidIsoTimestamp(sourceTimestamp)) {
    return {
      fresh: false,
      ageDays: null,
      status: 'INVALID_TIMESTAMP',
    };
  }
  const sourceMs = Date.parse(sourceTimestamp);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);
  if (Number.isNaN(refMs)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }
  const ageDays = Math.max(0, Math.floor((refMs - sourceMs) / (1000 * 60 * 60 * 24)));
  const fresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    fresh,
    ageDays,
    status: fresh ? 'FRESH' : 'STALE',
  };
}

function normalizeKeyForLookup(key) {
  return String(key || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
}

const PROHIBITED_VOTER_KEY_SET = new Set(
  PROHIBITED_VOTER_IDENTITY_FIELDS.map((k) => normalizeKeyForLookup(k)),
);

const PROHIBITED_DISABILITY_KEY_SET = new Set(
  PROHIBITED_DISABILITY_INFERENCE_FIELDS.map((k) => normalizeKeyForLookup(k)),
);

/**
 * Recursively scans an object/payload for prohibited voter identity fields/patterns
 * and prohibited person-disability inference fields/patterns.
 *
 * Returns `{ valid, violations, sanitized }`.
 */
export function enforcePrivacyAndNonDisabilityInference(payload = {}) {
  const violations = [];

  function inspectAndSanitize(node, path = 'root') {
    if (node === null || node === undefined) return node;
    if (typeof node === 'string') {
      const trimmed = node.trim();
      for (const rule of VOTER_IDENTITY_TEXT_PATTERNS) {
        if (rule.regex.test(trimmed)) {
          violations.push({
            category: 'VOTER_IDENTITY_PROHIBITED',
            code: rule.code,
            path,
            message: `Voter identity or personal contact data detected at ${path} (${rule.code}).`,
          });
        }
      }
      for (const rule of DISABILITY_INFERENCE_TEXT_PATTERNS) {
        if (rule.regex.test(trimmed)) {
          violations.push({
            category: 'DISABILITY_INFERENCE_PROHIBITED',
            code: rule.code,
            path,
            message: `Person disability inference or medical classification detected at ${path} (${rule.code}).`,
          });
        }
      }
      return trimmed;
    }

    if (Array.isArray(node)) {
      return node.map((item, idx) => inspectAndSanitize(item, `${path}[${idx}]`));
    }

    if (typeof node === 'object') {
      const out = {};
      for (const [key, value] of Object.entries(node)) {
        const normalizedKey = normalizeKeyForLookup(key);
        if (PROHIBITED_VOTER_KEY_SET.has(normalizedKey)) {
          violations.push({
            category: 'VOTER_IDENTITY_PROHIBITED',
            code: 'PROHIBITED_VOTER_IDENTITY_FIELD',
            path: path === 'root' ? key : `${path}.${key}`,
            message: `Prohibited voter/reporter identity field "${key}" is never accepted or stored.`,
          });
          continue;
        }
        if (PROHIBITED_DISABILITY_KEY_SET.has(normalizedKey)) {
          violations.push({
            category: 'DISABILITY_INFERENCE_PROHIBITED',
            code: 'PROHIBITED_DISABILITY_INFERENCE_FIELD',
            path: path === 'root' ? key : `${path}.${key}`,
            message: `Prohibited person-disability inference field "${key}" is never accepted or stored.`,
          });
          continue;
        }
        out[key] = inspectAndSanitize(value, path === 'root' ? key : `${path}.${key}`);
      }
      return out;
    }

    return node;
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      violations: [
        {
          category: 'INVALID_PAYLOAD',
          code: 'NON_OBJECT_PAYLOAD',
          path: 'root',
          message: 'Payload must be a non-null plain object.',
        },
      ],
      sanitized: null,
    };
  }

  const sanitized = inspectAndSanitize(payload);
  return {
    valid: violations.length === 0,
    violations,
    sanitized,
  };
}

function normalizeOfficialFacilitiesMap(rawFacilities = {}) {
  const normalized = {};
  const validStatuses = new Set(Object.values(FACILITY_LISTING_STATUS));
  for (const category of Object.values(FACILITY_CATEGORIES)) {
    const entry = rawFacilities && rawFacilities[category];
    if (entry && typeof entry === 'object') {
      const status = validStatuses.has(entry.status)
        ? entry.status
        : FACILITY_LISTING_STATUS.NOT_REPORTED;
      normalized[category] = {
        category,
        label: FACILITY_CATEGORY_LABELS[category],
        status,
        details: typeof entry.details === 'string' ? entry.details.trim() : '',
        provenance: PROVENANCE_TYPES.OFFICIAL_SOURCE,
      };
    } else {
      normalized[category] = {
        category,
        label: FACILITY_CATEGORY_LABELS[category],
        status: FACILITY_LISTING_STATUS.NOT_REPORTED,
        details: '',
        provenance: PROVENANCE_TYPES.OFFICIAL_SOURCE,
      };
    }
  }
  return normalized;
}

/**
 * Validates a single official ECI/CEO/DEO polling-station accessibility record.
 */
export function validateOfficialFacilityRecord(rawRecord = {}, options = {}) {
  const referenceDate = options.referenceDate || new Date();
  const privacyCheck = enforcePrivacyAndNonDisabilityInference(rawRecord);
  if (!privacyCheck.valid) {
    return {
      valid: false,
      errors: privacyCheck.violations.map((v) => v.message),
      violations: privacyCheck.violations,
      record: null,
    };
  }

  const record = privacyCheck.sanitized;
  const errors = [];

  if (!record.stationId || String(record.stationId).trim().length < 3) {
    errors.push('stationId is required (minimum 3 characters).');
  }
  if (!record.stationName || String(record.stationName).trim().length < 3) {
    errors.push('stationName is required.');
  }
  if (!record.stateCode || !/^[A-Z]{2,4}$/.test(String(record.stateCode).trim())) {
    errors.push('stateCode must be a 2-4 uppercase letter jurisdiction code (e.g., DL, MH, UP).');
  }
  if (!record.districtName || String(record.districtName).trim().length < 2) {
    errors.push('districtName is required.');
  }
  if (!OFFICIAL_ISSUER_TIERS[record.issuerAuthority]) {
    errors.push('issuerAuthority must be one of ECI, CEO, or DEO.');
  }
  if (!isValidOfficialGovUrl(record.officialSourceUrl)) {
    errors.push('officialSourceUrl must be a valid https://*.gov.in or https://*.nic.in URL.');
  }
  if (!record.sourceDatasetId || String(record.sourceDatasetId).trim().length < 3) {
    errors.push('sourceDatasetId is required to trace the published ECI/CEO/DEO release.');
  }
  if (!isValidIsoTimestamp(record.sourceTimestamp)) {
    errors.push('sourceTimestamp must be a valid ISO-8601 date/timestamp.');
  }

  // Reject any attempt to smuggle citizen observations inside an official facility import.
  if (record.citizenObservations !== undefined || record.provenance === PROVENANCE_TYPES.CITIZEN_OBSERVATION) {
    errors.push(
      'Official import records cannot carry citizenObservations or CITIZEN_OBSERVATION provenance.',
    );
  }

  if (errors.length > 0) {
    return { valid: false, errors, violations: [], record: null };
  }

  const lastVerifiedAt = isValidIsoTimestamp(record.lastVerifiedAt)
    ? record.lastVerifiedAt
    : record.sourceTimestamp;
  const freshness = evaluateSourceFreshness(record.sourceTimestamp, referenceDate);

  const normalizedRecord = {
    stationId: String(record.stationId).trim(),
    stateCode: String(record.stateCode).trim(),
    districtName: String(record.districtName).trim(),
    acNumber: record.acNumber !== undefined ? Number(record.acNumber) : null,
    acName: record.acName ? String(record.acName).trim() : '',
    partNumber: record.partNumber ? String(record.partNumber).trim() : '',
    stationName: String(record.stationName).trim(),
    localityAddress: record.localityAddress ? String(record.localityAddress).trim() : '',
    provenance: PROVENANCE_TYPES.OFFICIAL_SOURCE,
    provenanceLabel: PROVENANCE_BADGE_LABELS[PROVENANCE_TYPES.OFFICIAL_SOURCE],
    issuerAuthority: record.issuerAuthority,
    officialSourceUrl: String(record.officialSourceUrl).trim(),
    sourceDatasetId: String(record.sourceDatasetId).trim(),
    sourceTimestamp: String(record.sourceTimestamp).trim(),
    lastVerifiedAt,
    importedAt:
      options.importedAt && isValidIsoTimestamp(options.importedAt)
        ? options.importedAt
        : new Date().toISOString(),
    freshness,
    facilities: normalizeOfficialFacilitiesMap(record.facilities),
  };

  return {
    valid: true,
    errors: [],
    violations: [],
    record: normalizedRecord,
  };
}

/**
 * Creates an initialized, immutable-style directory state container.
 * Official station records and citizen observations are stored in strictly
 * separated collections.
 */
export function createPollingStationDirectory(initialOfficialRecords = SEED_OFFICIAL_POLLING_STATIONS, options = {}) {
  const emptyState = {
    metadata: ISSUE_3342_METADATA,
    officialStationsById: {},
    citizenObservations: [],
    importHistory: [],
  };
  if (!Array.isArray(initialOfficialRecords) || initialOfficialRecords.length === 0) {
    return emptyState;
  }
  const imported = importOfficialFacilityRecords(emptyState, initialOfficialRecords, options);
  return imported.directory;
}

/**
 * Imports published ECI/CEO/DEO polling-station facility records with source
 * timestamps and freshness metadata. Enforces timestamp precedence so older
 * snapshots never silently overwrite newer official records.
 */
export function importOfficialFacilityRecords(directoryState, rawRecords = [], options = {}) {
  if (!directoryState || typeof directoryState !== 'object') {
    throw new Error('Valid directoryState is required.');
  }
  if (!Array.isArray(rawRecords)) {
    throw new Error('rawRecords must be an array of official facility records.');
  }

  const importedAt =
    options.importedAt && isValidIsoTimestamp(options.importedAt)
      ? options.importedAt
      : new Date().toISOString();

  const nextOfficialById = { ...(directoryState.officialStationsById || {}) };
  const importedIds = [];
  const updatedIds = [];
  const skippedOlderIds = [];
  const rejected = [];

  for (let index = 0; index < rawRecords.length; index += 1) {
    const raw = rawRecords[index];
    const validation = validateOfficialFacilityRecord(raw, {
      ...options,
      importedAt,
    });

    if (!validation.valid) {
      rejected.push({
        index,
        stationId: raw && raw.stationId ? String(raw.stationId) : null,
        errors: validation.errors,
        violations: validation.violations,
      });
      continue;
    }

    const candidate = validation.record;
    const existing = nextOfficialById[candidate.stationId];

    if (existing) {
      const existingMs = Date.parse(existing.sourceTimestamp);
      const candidateMs = Date.parse(candidate.sourceTimestamp);
      if (candidateMs < existingMs) {
        skippedOlderIds.push(candidate.stationId);
        continue;
      }
      nextOfficialById[candidate.stationId] = candidate;
      updatedIds.push(candidate.stationId);
    } else {
      nextOfficialById[candidate.stationId] = candidate;
      importedIds.push(candidate.stationId);
    }
  }

  const importLogEntry = {
    importedAt,
    totalSubmitted: rawRecords.length,
    importedCount: importedIds.length,
    updatedCount: updatedIds.length,
    skippedOlderCount: skippedOlderIds.length,
    rejectedCount: rejected.length,
    importedIds,
    updatedIds,
    skippedOlderIds,
  };

  return {
    directory: {
      ...directoryState,
      officialStationsById: nextOfficialById,
      importHistory: [...(directoryState.importHistory || []), importLogEntry],
    },
    summary: importLogEntry,
    rejected,
  };
}

/**
 * Validates and submits a citizen facility correction/verification observation.
 * Held in `SUBMITTED_PENDING_MODERATION` (`isPubliclyVisible: false`) until
 * explicitly approved by a moderator. Never modifies official facility data.
 */
export function submitFacilityCorrectionReport(directoryState, reportInput = {}, options = {}) {
  if (!directoryState || typeof directoryState !== 'object') {
    throw new Error('Valid directoryState is required.');
  }

  const privacyCheck = enforcePrivacyAndNonDisabilityInference(reportInput);
  if (!privacyCheck.valid) {
    return {
      accepted: false,
      errors: privacyCheck.violations.map((v) => v.message),
      violations: privacyCheck.violations,
      observation: null,
      directory: directoryState,
    };
  }

  const input = privacyCheck.sanitized;
  const errors = [];
  const stationId = input.stationId ? String(input.stationId).trim() : '';

  if (!stationId || !directoryState.officialStationsById?.[stationId]) {
    errors.push('stationId must reference an existing official polling station in the directory.');
  }

  const validCategories = new Set(Object.values(FACILITY_CATEGORIES));
  if (!validCategories.has(input.facilityCategory)) {
    errors.push('facilityCategory must be a valid polling-station facility category.');
  }

  const validReportTypes = new Set(Object.values(REPORT_TYPES));
  if (!validReportTypes.has(input.reportType)) {
    errors.push('reportType must be a valid facility observation/correction type.');
  }

  const description = typeof input.description === 'string' ? input.description.trim() : '';
  if (description.length < MIN_DESCRIPTION_LENGTH || description.length > MAX_DESCRIPTION_LENGTH) {
    errors.push(
      `description must be between ${MIN_DESCRIPTION_LENGTH} and ${MAX_DESCRIPTION_LENGTH} characters describing the physical facility condition only.`,
    );
  }

  if (input.observedDate !== undefined) {
    if (!isValidIsoTimestamp(input.observedDate)) {
      errors.push('observedDate must be a valid ISO-8601 date (YYYY-MM-DD).');
    } else {
      const refMs =
        options.referenceDate instanceof Date
          ? options.referenceDate.getTime()
          : Date.now();
      if (Date.parse(input.observedDate) > refMs + 24 * 60 * 60 * 1000) {
        errors.push('observedDate cannot be in the future.');
      }
    }
  }

  if (errors.length > 0) {
    return {
      accepted: false,
      errors,
      violations: [],
      observation: null,
      directory: directoryState,
    };
  }

  const submittedAt =
    options.submittedAt && isValidIsoTimestamp(options.submittedAt)
      ? options.submittedAt
      : new Date().toISOString();
  const nextIndex = (directoryState.citizenObservations || []).length + 1;
  const observationId = `OBS-${stationId}-${String(nextIndex).padStart(4, '0')}`;

  const observation = {
    observationId,
    stationId,
    provenance: PROVENANCE_TYPES.CITIZEN_OBSERVATION,
    provenanceLabel: PROVENANCE_BADGE_LABELS[PROVENANCE_TYPES.CITIZEN_OBSERVATION],
    facilityCategory: input.facilityCategory,
    facilityCategoryLabel: FACILITY_CATEGORY_LABELS[input.facilityCategory],
    reportType: input.reportType,
    description,
    observedDate: input.observedDate || submittedAt.slice(0, 10),
    submittedAt,
    moderationStatus: MODERATION_STATUSES.SUBMITTED_PENDING_MODERATION,
    isPubliclyVisible: false,
    escalatedToOfficialPortal: false,
    auditTrail: [
      {
        action: 'CITIZEN_REPORT_SUBMITTED',
        fromStatus: null,
        toStatus: MODERATION_STATUSES.SUBMITTED_PENDING_MODERATION,
        actorRole: 'ANONYMIZED_CITIZEN_SUBMISSION',
        note: 'Held pending moderation; reporter identity not collected.',
        timestamp: submittedAt,
      },
    ],
  };

  return {
    accepted: true,
    errors: [],
    violations: [],
    observation,
    directory: {
      ...directoryState,
      citizenObservations: [...(directoryState.citizenObservations || []), observation],
    },
  };
}

/**
 * Moderates a citizen facility observation with strict role validation,
 * transition enforcement, privacy checks on moderation notes, and audit logging.
 */
export function moderateFacilityReport(
  directoryState,
  observationId,
  actionInput = {},
  options = {},
) {
  if (!directoryState || typeof directoryState !== 'object') {
    throw new Error('Valid directoryState is required.');
  }

  const privacyCheck = enforcePrivacyAndNonDisabilityInference(actionInput);
  if (!privacyCheck.valid) {
    throw new Error(
      `Moderation action rejected by privacy/non-inference safeguard: ${privacyCheck.violations
        .map((v) => v.message)
        .join(' ')}`,
    );
  }

  const { targetStatus, moderatorRole, moderationNote = '' } = privacyCheck.sanitized;

  if (!MODERATOR_ROLES[moderatorRole]) {
    throw new Error('Valid moderatorRole is required (DEO_DATA_MODERATOR, CEO_ACCESSIBILITY_NODAL, or CIVIC_DIRECTORY_MODERATOR).');
  }
  if (!MODERATION_STATUSES[targetStatus]) {
    throw new Error(`Unsupported moderation targetStatus: ${targetStatus}`);
  }

  const observations = directoryState.citizenObservations || [];
  const targetIndex = observations.findIndex((o) => o.observationId === observationId);
  if (targetIndex === -1) {
    throw new Error(`Observation not found: ${observationId}`);
  }

  const current = observations[targetIndex];
  const allowedNext = ALLOWED_MODERATION_TRANSITIONS[current.moderationStatus] || [];
  if (!allowedNext.includes(targetStatus)) {
    throw new Error(
      `Invalid moderation transition from ${current.moderationStatus} to ${targetStatus}.`,
    );
  }

  const cleanedNote = typeof moderationNote === 'string' ? moderationNote.trim() : '';
  if (
    (targetStatus === MODERATION_STATUSES.REJECTED_MODERATOR ||
      targetStatus === MODERATION_STATUSES.ESCALATED_TO_DEO_CEO) &&
    cleanedNote.length < MIN_MODERATION_NOTE_LENGTH
  ) {
    throw new Error(
      `moderationNote of at least ${MIN_MODERATION_NOTE_LENGTH} characters is required when rejecting or escalating a report.`,
    );
  }

  const timestamp =
    options.moderatedAt && isValidIsoTimestamp(options.moderatedAt)
      ? options.moderatedAt
      : new Date().toISOString();

  const updatedObservation = {
    ...current,
    moderationStatus: targetStatus,
    isPubliclyVisible: PUBLIC_VISIBLE_OBSERVATION_STATUSES.includes(targetStatus),
    escalatedToOfficialPortal:
      current.escalatedToOfficialPortal ||
      targetStatus === MODERATION_STATUSES.ESCALATED_TO_DEO_CEO,
    lastModeratedAt: timestamp,
    lastModeratorRole: moderatorRole,
    moderationNote: cleanedNote || current.moderationNote || '',
    auditTrail: [
      ...(current.auditTrail || []),
      {
        action: `MODERATED_TO_${targetStatus}`,
        fromStatus: current.moderationStatus,
        toStatus: targetStatus,
        actorRole: moderatorRole,
        note: cleanedNote || 'Status updated by moderator.',
        timestamp,
      },
    ],
  };

  const nextObservations = [...observations];
  nextObservations[targetIndex] = updatedObservation;

  return {
    directory: {
      ...directoryState,
      citizenObservations: nextObservations,
    },
    observation: updatedObservation,
  };
}

function toPublicCitizenObservationView(obs) {
  return {
    observationId: obs.observationId,
    stationId: obs.stationId,
    provenance: PROVENANCE_TYPES.CITIZEN_OBSERVATION,
    provenanceLabel: PROVENANCE_BADGE_LABELS[PROVENANCE_TYPES.CITIZEN_OBSERVATION],
    facilityCategory: obs.facilityCategory,
    facilityCategoryLabel: obs.facilityCategoryLabel,
    reportType: obs.reportType,
    description: obs.description,
    observedDate: obs.observedDate,
    moderationStatus: obs.moderationStatus,
    lastModeratedAt: obs.lastModeratedAt || null,
  };
}

function buildFacilityDiscrepancies(officialFacilities, approvedObservations) {
  const discrepancies = [];
  for (const obs of approvedObservations) {
    const officialFacility = officialFacilities[obs.facilityCategory];
    const officialStatus = officialFacility
      ? officialFacility.status
      : FACILITY_LISTING_STATUS.NOT_REPORTED;

    const indicatesGap =
      obs.reportType === REPORT_TYPES.MISSING_FACILITY ||
      obs.reportType === REPORT_TYPES.INACCURATE_LISTING ||
      obs.reportType === REPORT_TYPES.DAMAGED_OR_BLOCKED ||
      obs.reportType === REPORT_TYPES.ASSISTANCE_ARRANGEMENT_GAP ||
      obs.reportType === REPORT_TYPES.SIGNAGE_DEFICIENCY;

    if (indicatesGap && officialStatus === FACILITY_LISTING_STATUS.AVAILABLE) {
      discrepancies.push({
        facilityCategory: obs.facilityCategory,
        facilityCategoryLabel: obs.facilityCategoryLabel,
        officialStatus,
        citizenReportType: obs.reportType,
        observationId: obs.observationId,
        note: 'Official ECI/CEO/DEO listing marks this facility AVAILABLE, while a moderated citizen observation reports a gap or obstruction.',
      });
    }
  }
  return discrepancies;
}

/**
 * Returns the directory entry for a single polling station with strictly separated
 * `officialRecord` and `citizenObservations` sections plus discrepancy flags.
 */
export function getPollingStationDirectoryEntry(directoryState, stationId, options = {}) {
  const station = directoryState?.officialStationsById?.[stationId];
  if (!station) return null;

  const referenceDate = options.referenceDate || new Date();
  const freshness = evaluateSourceFreshness(station.sourceTimestamp, referenceDate);

  const allStationObservations = (directoryState.citizenObservations || []).filter(
    (o) => o.stationId === stationId,
  );
  const approvedObservations = allStationObservations
    .filter((o) => PUBLIC_VISIBLE_OBSERVATION_STATUSES.includes(o.moderationStatus))
    .map(toPublicCitizenObservationView);
  const pendingModerationCount = allStationObservations.filter(
    (o) =>
      o.moderationStatus === MODERATION_STATUSES.SUBMITTED_PENDING_MODERATION ||
      o.moderationStatus === MODERATION_STATUSES.UNDER_MODERATOR_REVIEW,
  ).length;

  const discrepancies = buildFacilityDiscrepancies(station.facilities, approvedObservations);

  return {
    stationId: station.stationId,
    stateCode: station.stateCode,
    districtName: station.districtName,
    acNumber: station.acNumber,
    acName: station.acName,
    partNumber: station.partNumber,
    stationName: station.stationName,
    localityAddress: station.localityAddress,
    officialRecord: {
      provenance: PROVENANCE_TYPES.OFFICIAL_SOURCE,
      badgeLabel: PROVENANCE_BADGE_LABELS[PROVENANCE_TYPES.OFFICIAL_SOURCE],
      issuerAuthority: station.issuerAuthority,
      officialSourceUrl: station.officialSourceUrl,
      sourceDatasetId: station.sourceDatasetId,
      sourceTimestamp: station.sourceTimestamp,
      lastVerifiedAt: station.lastVerifiedAt,
      freshness,
      facilities: station.facilities,
    },
    citizenObservations: {
      provenance: PROVENANCE_TYPES.CITIZEN_OBSERVATION,
      badgeLabel: PROVENANCE_BADGE_LABELS[PROVENANCE_TYPES.CITIZEN_OBSERVATION],
      approvedCount: approvedObservations.length,
      pendingModerationCountHiddenFromPublic: pendingModerationCount,
      observations: approvedObservations,
    },
    discrepancySummary: {
      hasDiscrepancy: discrepancies.length > 0,
      discrepancyCount: discrepancies.length,
      discrepancies,
    },
  };
}

/**
 * Queries the Accessible Polling Station Facility Verification Directory.
 * Enforces privacy/non-inference validation on query filters too.
 */
export function queryPollingStationDirectory(directoryState, filters = {}, options = {}) {
  const privacyCheck = enforcePrivacyAndNonDisabilityInference(filters || {});
  if (!privacyCheck.valid) {
    throw new Error(
      `Query filters rejected by privacy/non-inference safeguard: ${privacyCheck.violations
        .map((v) => v.message)
        .join(' ')}`,
    );
  }

  const cleanFilters = privacyCheck.sanitized;
  const includeStaleOfficial = cleanFilters.includeStaleOfficial !== false;
  const includeDiscrepanciesOnly = Boolean(cleanFilters.includeDiscrepanciesOnly);
  const requiredFacilities = Array.isArray(cleanFilters.requiredFacilities)
    ? cleanFilters.requiredFacilities
    : [];

  const stations = Object.keys(directoryState?.officialStationsById || {})
    .sort()
    .map((id) => getPollingStationDirectoryEntry(directoryState, id, options))
    .filter(Boolean)
    .filter((entry) => {
      if (cleanFilters.stationId && entry.stationId !== cleanFilters.stationId) {
        return false;
      }
      if (cleanFilters.stateCode && entry.stateCode !== cleanFilters.stateCode) {
        return false;
      }
      if (
        cleanFilters.districtName &&
        entry.districtName.toLowerCase() !== String(cleanFilters.districtName).toLowerCase()
      ) {
        return false;
      }
      if (cleanFilters.acNumber !== undefined && entry.acNumber !== Number(cleanFilters.acNumber)) {
        return false;
      }
      if (!includeStaleOfficial && !entry.officialRecord.freshness.fresh) {
        return false;
      }
      if (includeDiscrepanciesOnly && !entry.discrepancySummary.hasDiscrepancy) {
        return false;
      }
      for (const reqFac of requiredFacilities) {
        const fac = entry.officialRecord.facilities[reqFac];
        if (!fac || fac.status !== FACILITY_LISTING_STATUS.AVAILABLE) {
          return false;
        }
      }
      return true;
    });

  return {
    metadata: ISSUE_3342_METADATA,
    privacyNotice: PRIVACY_AND_NON_INFERENCE_NOTICE,
    provenanceNotice: OFFICIAL_VS_CITIZEN_PROVENANCE_NOTICE,
    totalStations: stations.length,
    stations,
  };
}

/**
 * Returns the moderation queue for authorized moderators (never exposing voter
 * or reporter identities because none are collected).
 */
export function getModerationQueue(directoryState, statusFilter = null) {
  const all = directoryState?.citizenObservations || [];
  const filtered = statusFilter
    ? all.filter((item) => item.moderationStatus === statusFilter)
    : all;

  return {
    totalInQueue: filtered.length,
    items: filtered.map((item) => ({ ...item })),
  };
}

/**
 * Returns verified HTTPS `.gov.in` / `.nic.in` ECI/CEO portals and official helplines.
 */
export function getOfficialAccessibilityChannels(referenceDate = new Date()) {
  const verifiedPortals = OFFICIAL_ECI_ACCESSIBILITY_PORTALS.filter((portal) =>
    isValidOfficialGovUrl(portal.url),
  ).map((portal) => ({
    ...portal,
    freshness: evaluateSourceFreshness(portal.lastVerifiedAt, referenceDate),
  }));

  return {
    portals: verifiedPortals,
    helplines: OFFICIAL_ACCESSIBILITY_HELPLINES,
  };
}

/**
 * Exports a privacy-safe JSON snapshot of the directory preserving strict
 * separation between official ECI/CEO/DEO records and approved citizen observations.
 */
export function exportDirectoryJson(directoryState, filters = {}, options = {}) {
  const result = queryPollingStationDirectory(directoryState, filters, options);
  const channels = getOfficialAccessibilityChannels(options.referenceDate);
  return JSON.stringify(
    {
      metadata: ISSUE_3342_METADATA,
      privacyNotice: PRIVACY_AND_NON_INFERENCE_NOTICE,
      provenanceNotice: OFFICIAL_VS_CITIZEN_PROVENANCE_NOTICE,
      totalStations: result.totalStations,
      stations: result.stations,
      officialChannels: channels,
    },
    null,
    2,
  );
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}

/**
 * Exports a formula-injection-safe CSV summarizing official station facilities
 * separately from moderated citizen observation counts and discrepancy flags.
 */
export function exportDirectoryCsv(directoryState, filters = {}, options = {}) {
  const result = queryPollingStationDirectory(directoryState, filters, options);
  const headers = [
    'Station ID',
    'State',
    'District',
    'AC Number',
    'Station Name',
    'Official Issuer',
    'Official Source URL',
    'Official Source Timestamp',
    'Source Freshness',
    'Official: Ramp',
    'Official: Accessible Toilet',
    'Official: Signage',
    'Official: Assistance Arrangement',
    'Approved Citizen Observations',
    'Has Official vs Citizen Discrepancy',
  ];

  const rows = result.stations.map((s) => {
    const f = s.officialRecord.facilities;
    return [
      s.stationId,
      s.stateCode,
      s.districtName,
      s.acNumber ?? '',
      s.stationName,
      s.officialRecord.issuerAuthority,
      s.officialRecord.officialSourceUrl,
      s.officialRecord.sourceTimestamp,
      s.officialRecord.freshness.status,
      f[FACILITY_CATEGORIES.RAMP]?.status || FACILITY_LISTING_STATUS.NOT_REPORTED,
      f[FACILITY_CATEGORIES.ACCESSIBLE_TOILET]?.status || FACILITY_LISTING_STATUS.NOT_REPORTED,
      f[FACILITY_CATEGORIES.SIGNAGE]?.status || FACILITY_LISTING_STATUS.NOT_REPORTED,
      f[FACILITY_CATEGORIES.ASSISTANCE_ARRANGEMENT]?.status ||
        FACILITY_LISTING_STATUS.NOT_REPORTED,
      s.citizenObservations.approvedCount,
      s.discrepancySummary.hasDiscrepancy ? 'YES' : 'NO',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Builds an XSS-safe printable HTML directory sheet clearly distinguishing
 * Official ECI/CEO/DEO Facility Listings from Moderated Citizen Observations.
 */
export function buildPrintablePollingDirectoryHtml(directoryState, filters = {}, options = {}) {
  const result = queryPollingStationDirectory(directoryState, filters, options);

  const stationBlocks =
    result.stations.length > 0
      ? result.stations
          .map((s) => {
            const officialRows = CORE_AMF_FACILITIES.map((cat) => {
              const fac = s.officialRecord.facilities[cat];
              return `<tr><td>${escapeHtml(FACILITY_CATEGORY_LABELS[cat])}</td><td>${escapeHtml(
                fac.status,
              )}</td><td>${escapeHtml(fac.details)}</td></tr>`;
            }).join('');

            const obsItems =
              s.citizenObservations.observations.length > 0
                ? s.citizenObservations.observations
                    .map(
                      (o) =>
                        `<li><strong>[${escapeHtml(o.provenanceLabel)}]</strong> ${escapeHtml(
                          o.facilityCategoryLabel,
                        )} (${escapeHtml(o.reportType)}): ${escapeHtml(
                          o.description,
                        )} <em>(Observed ${escapeHtml(o.observedDate)})</em></li>`,
                    )
                    .join('')
                : '<li>No approved citizen field observations recorded.</li>';

            return `<section class="station">
  <h2>${escapeHtml(s.stationName)} (${escapeHtml(s.stationId)})</h2>
  <p>${escapeHtml(s.localityAddress)} — ${escapeHtml(s.districtName)}, ${escapeHtml(s.stateCode)}</p>
  <p><strong>${escapeHtml(s.officialRecord.badgeLabel)}</strong> | Authority: ${escapeHtml(
    s.officialRecord.issuerAuthority,
  )} | Source Timestamp: ${escapeHtml(s.officialRecord.sourceTimestamp)} (${escapeHtml(
    s.officialRecord.freshness.status,
  )}) | Source: ${escapeHtml(s.officialRecord.officialSourceUrl)}</p>
  <table>
    <thead><tr><th>Core Facility (Official Listing)</th><th>Status</th><th>Official Details</th></tr></thead>
    <tbody>${officialRows}</tbody>
  </table>
  <h3>${escapeHtml(s.citizenObservations.badgeLabel)}</h3>
  <ul>${obsItems}</ul>
</section>`;
          })
          .join('')
      : '<p>No polling stations matched the current directory filters.</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3342_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 12px; border-radius: 6px; }
  .station { border-top: 2px solid #e2e8f0; padding-top: 12px; margin-top: 16px; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0 12px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3342_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(PRIVACY_AND_NON_INFERENCE_NOTICE)}</div>
  <div class="notice">${escapeHtml(OFFICIAL_VS_CITIZEN_PROVENANCE_NOTICE)}</div>
  ${stationBlocks}
</body>
</html>`;
}
