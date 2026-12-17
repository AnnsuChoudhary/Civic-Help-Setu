/**
 * issue3340ElectoralRollRightsNavigatorService.js
 *
 * Issue #3340: Electoral Roll Name Inclusion, Deletion and Correction Rights Navigator.
 *
 * Non-partisan civic procedural navigator grounded in current Election Commission of
 * India (ECI) rules for checking electoral roll entries and understanding inclusion,
 * objection/deletion, shifting, and correction rights:
 * 1. Explains Form 6, Form 7, and Form 8 purposes under the Representation of the
 *    People Act, 1950 and Registration of Electors Rules, 1960 (as amended w.e.f.
 *    1 August 2022, consolidating shifting/correction/replacement/PwD into Form 8).
 * 2. Keeps Electoral Roll / EPIC procedures strictly distinct from general
 *    identity-document correction services (Aadhaar, PAN, Passport, Driving Licence,
 *    Ration Card), including the voluntary-Aadhaar rule under Sec. 23(4)/(5) RP Act.
 * 3. Provides State/UT and constituency-specific official ECI & CEO lookup and
 *    application links across strictly verified HTTPS `.gov.in` / `.nic.in` domains.
 * 4. Explains Summary Revision (SSR) & continuous claims/objections windows, mandatory
 *    notice/hearing safeguards before deletion, Sec. 23(3) election freeze, Sec. 24
 *    statutory appeals, and supported Reference ID tracking channels.
 * 5. Privacy & non-inference by design: never collects or stores voter credentials
 *    or PII, and never infers eligibility or roll status from incomplete data.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3340_METADATA = Object.freeze({
  issueNumber: 3340,
  title: 'Electoral Roll Name Inclusion, Deletion and Correction Rights Navigator',
  domain: 'elections-electoral-roll-rights',
  statutoryBasis:
    'Constitution of India (Article 326); Representation of the People Act, 1950 (Sections 14-24, 27A); Election Laws (Amendment) Act, 2021; Registration of Electors Rules, 1960 (as amended by Registration of Electors (Amendment) Rules, 2022 w.e.f. 1 August 2022 — Rules 10-27, Forms 6, 7, 8); ECI Manual on Electoral Rolls',
  lastVerified: '2026-12-17',
  nonPartisan: true,
  collectsVoterCredentials: false,
  infersEligibilityFromIncompleteData: false,
  submitsOfficialForms: false,
  distinctFromGeneralIdCorrection: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NON_PARTISAN_GUIDANCE_DISCLAIMER =
  'Non-Partisan Guidance Only: Civic Help Setu explains official Election Commission of India (ECI) electoral-roll procedures and links to verified .gov.in / .nic.in portals. Official roll lookup, Form 6 / Form 7 / Form 8 submission, verification, and application tracking must be done directly on https://voters.eci.gov.in, https://electoralsearch.eci.gov.in, or with your Booth Level Officer (BLO) / Electoral Registration Officer (ERO).';

export const CREDENTIAL_NON_COLLECTION_NOTICE =
  'Zero Credentials & PII Collection: Do not enter EPIC numbers, passwords, OTPs, captchas, session tokens, Aadhaar, PAN, Passport, Driving Licence, mobile numbers, emails, dates of birth, house addresses, or application Reference IDs. Any prohibited credential or PII supplied in input is stripped and never stored or exported.';

export const NON_INFERENCE_NOTICE =
  'No Inference from Incomplete Data: This navigator never guesses or infers your voter eligibility, citizenship, age qualification, ordinary residence, or whether a name exists or was deleted from an electoral roll when required facts are omitted or unknown. Always verify live roll status directly on https://electoralsearch.eci.gov.in.';

export const GENERAL_ID_DISTINCTION_NOTICE =
  'Distinct from General Identity-Document Correction Services: Updating your Electoral Roll / EPIC via ECI Form 8 does NOT update Aadhaar (UIDAI), PAN, Passport, Driving Licence, or Ration Card—and updating those general IDs does NOT add or correct your name on the Electoral Roll. Submitting Aadhaar in electoral forms is strictly voluntary under Section 23(4)/(5) of the RP Act, 1950.';

export const PROHIBITED_CREDENTIAL_AND_PII_FIELDS = Object.freeze([
  'epicNumber',
  'voterId',
  'electorId',
  'aadhaar',
  'aadhaarNumber',
  'uidai',
  'pan',
  'passportNumber',
  'drivingLicenceNumber',
  'rationCardNumber',
  'password',
  'passcode',
  'pin',
  'otp',
  'captcha',
  'sessionToken',
  'authToken',
  'cookie',
  'mobile',
  'phone',
  'email',
  'dateOfBirth',
  'dob',
  'fullAddress',
  'houseNumber',
  'referenceId',
  'applicationReferenceId',
  'acknowledgementNumber',
]);

export const ACTION_INTENTS = Object.freeze({
  CHECK_ROLL: 'check_roll',
  INCLUSION: 'inclusion',
  DELETION_OR_OBJECTION: 'deletion_or_objection',
  SHIFTING_RESIDENCE: 'shifting_residence',
  CORRECTION_OF_ENTRY: 'correction_of_entry',
  REPLACEMENT_EPIC: 'replacement_epic',
  MARK_PWD: 'mark_pwd',
  TRACK_REFERENCE: 'track_reference',
  APPEAL: 'appeal',
});

export const ELIGIBILITY_ASSESSMENT_STATUSES = Object.freeze({
  INDETERMINATE_INCOMPLETE_DATA: 'INDETERMINATE_INCOMPLETE_DATA',
  PROCEDURAL_PATH_IDENTIFIED: 'PROCEDURAL_PATH_IDENTIFIED',
  PREREQUISITE_NOT_MET: 'PREREQUISITE_NOT_MET',
});

const EPIC_TEXT_RE = /\b[A-Z]{3}\d{7}\b/i;
const AADHAAR_TEXT_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_TEXT_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_TEXT_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/;
const EMAIL_TEXT_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const CREDENTIAL_KEYWORD_RE = /\b(?:otp|password|passcode|captcha|session[_-]?token|auth[_-]?token|cookie|bearer)\b/i;
const REF_ID_TEXT_RE = /\b[A-Z]\d{2,3}[A-Z0-9]{7,20}\b/;

/**
 * Validates that a URL is strictly HTTPS and hosted on an official `.gov.in` or `.nic.in` domain.
 */
export function isValidOfficialGovUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || !parsed.hostname) return false;
    return /^[a-z0-9.-]+\.(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates a strict YYYY-MM-DD calendar date and rejects impossible dates.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/**
 * Evaluates whether a verification date falls within the 90-day freshness window.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = '2026-12-17') {
  if (!isValidIsoDate(lastVerified) || !isValidIsoDate(referenceDate)) {
    return { status: 'INVALID', isFresh: false, ageDays: null };
  }
  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    status: isFresh ? 'FRESH' : 'STALE',
    isFresh,
    ageDays,
  };
}

function scrubCredentialPatterns(text) {
  const value = String(text ?? '').trim();
  if (!value) return { cleaned: '', flags: [] };

  const flags = [];
  const checks = [
    ['EPIC_NUMBER', EPIC_TEXT_RE],
    ['AADHAAR_PATTERN', AADHAAR_TEXT_RE],
    ['PAN_PATTERN', PAN_TEXT_RE],
    ['PHONE_PATTERN', PHONE_TEXT_RE],
    ['EMAIL_PATTERN', EMAIL_TEXT_RE],
    ['CREDENTIAL_KEYWORD', CREDENTIAL_KEYWORD_RE],
    ['REFERENCE_ID_PATTERN', REF_ID_TEXT_RE],
  ];

  let cleaned = value;
  for (const [flagName, pattern] of checks) {
    if (pattern.test(cleaned)) {
      flags.push(flagName);
      cleaned = cleaned.replace(new RegExp(pattern.source, pattern.flags.includes('i') ? 'gi' : 'g'), '[REDACTED]');
    }
  }
  return { cleaned, flags };
}

/**
 * Strips prohibited credential/PII fields and redacts embedded credential patterns
 * from geography or query inputs without persisting or echoing raw values.
 */
export function sanitizeNavigatorInput(input = {}) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  const blockedCredentialFields = [];
  const redactedPatterns = new Set();
  const sanitized = {};

  const prohibitedSet = new Set(PROHIBITED_CREDENTIAL_AND_PII_FIELDS.map((f) => f.toLowerCase()));

  for (const [key, val] of Object.entries(source)) {
    if (prohibitedSet.has(key.toLowerCase())) {
      if (val !== undefined && val !== null && val !== '') {
        blockedCredentialFields.push(key);
      }
      continue;
    }

    if (typeof val === 'string') {
      const { cleaned, flags } = scrubCredentialPatterns(val);
      flags.forEach((f) => redactedPatterns.add(f));
      sanitized[key] = cleaned;
    } else {
      sanitized[key] = val;
    }
  }

  return {
    sanitized,
    blockedCredentialFields,
    redactedPatterns: [...redactedPatterns],
    credentialsRejected: blockedCredentialFields.length > 0 || redactedPatterns.size > 0,
  };
}

export const ECI_FORMS_CATALOG = Object.freeze({
  form_6: Object.freeze({
    formCode: 'Form 6',
    officialTitle: 'Application Form for New Voters (Inclusion of Name in Electoral Roll)',
    legalBasis:
      'Article 326, Constitution of India; Sections 14(b), 19 & 23, Representation of the People Act, 1950; Rules 13(1) & 26, Registration of Electors Rules, 1960 (as amended w.e.f. 1 August 2022)',
    primaryPurpose:
      'Inclusion of a person as a new/first-time elector who is not already enrolled in any constituency electoral roll in India (including 17+ advance applications linked to the four annual qualifying dates: 1 January, 1 April, 1 July, 1 October).',
    keyChange2022:
      'Since 1 August 2022, Form 6 is strictly for first-time / previously unenrolled electors. Shifting residence from one constituency to another was moved out of Form 6 into Form 8.',
    whoShouldUse: Object.freeze([
      'Indian citizens aged 18+ on a qualifying date (1 Jan, 1 Apr, 1 Jul, 1 Oct) whose name is not enrolled anywhere in India.',
      'Youth aged 17+ applying in advance for enrolment upon turning 18 on an upcoming qualifying date in the year.',
    ]),
    whenNotToUse: Object.freeze([
      'Do NOT use Form 6 if you are already enrolled in another constituency and shifted residence — use Form 8 instead.',
      'Do NOT use Form 6 to correct spelling, age, address, or photograph in an existing entry — use Form 8 instead.',
      'Do NOT use Form 6 if you are an Overseas (NRI) Indian citizen — use Form 6A instead.',
    ]),
    requiredDocumentsSummary: Object.freeze([
      'One recent passport-size colour photograph (4.5 cm x 3.5 cm)',
      'Proof of Date of Birth / Age (e.g., Birth Certificate, Class 10/12 Certificate, Indian Passport, PAN, Driving Licence; Aadhaar is strictly voluntary)',
      'Proof of Ordinary Residence (e.g., utility bill <= 1 year, Bank/Post Office passbook, Passport, Revenue record, registered Rent/Lease/Sale deed; BLO field verification for houseless applicants)',
    ]),
    officialApplicationPortal: 'https://voters.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
  form_7: Object.freeze({
    formCode: 'Form 7',
    officialTitle:
      'Application Form for Objection to Proposed Inclusion / Deletion of Name in Existing Electoral Roll',
    legalBasis:
      'Sections 16, 17, 18, 22 & 23, Representation of the People Act, 1950; Rules 13(2), 18, 20 & 26, Registration of Electors Rules, 1960',
    primaryPurpose:
      'Objecting to a proposed inclusion listed during draft roll revision OR requesting deletion of an existing entry (own name or another elector in the same constituency) on statutory grounds.',
    validStatutoryGrounds: Object.freeze([
      { id: 'death', label: 'Death of the enrolled elector' },
      {
        id: 'shifted_or_not_resident',
        label: 'Permanently shifted / no longer ordinarily resident in the constituency (Sec. 19/20)',
      },
      {
        id: 'duplicate_entry',
        label: 'Name already enrolled elsewhere / duplicate entry in violation of Sec. 17 or Sec. 18',
      },
      {
        id: 'disqualified',
        label: 'Statutory disqualification under Section 16 RP Act, 1950 (e.g., non-citizenship or unsound mind declared by competent court)',
      },
      {
        id: 'self_deletion_request',
        label: 'Request by the elector themselves to delete their own entry',
      },
    ]),
    whoCanFile:
      'An existing registered elector of the same constituency (for objecting to another entry or proposed inclusion), or the elector requesting deletion of their own name.',
    proceduralSafeguards: Object.freeze([
      'No name may be deleted arbitrarily: under Rules 18–20 & 26, the Electoral Registration Officer (ERO) must display the notice (Form 10/11) for 7 clear days, issue written notice to the affected elector (unless confirmed deceased/duplicate after due verification), conduct BLO field verification, and afford an opportunity of hearing.',
      'Particulars and supporting facts rest with the objector; frivolous or bulk unsubstantiated objections are rejected by the ERO.',
      'Any person aggrieved by an ERO deletion or rejection order has statutory appeal rights under Section 24 RP Act, 1950 (15 days to DM/DEO; 30 days second appeal to CEO).',
    ]),
    whenNotToUse: Object.freeze([
      'Do NOT file Form 7 before shifting via Form 8 — approval of Form 8 for shifting residence automatically deletes the entry from the old constituency.',
      'Do NOT use Form 7 to fix spelling or address mistakes — use Form 8 instead.',
    ]),
    officialApplicationPortal: 'https://voters.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
  form_8: Object.freeze({
    formCode: 'Form 8',
    officialTitle:
      'Application Form for Shifting of Residence / Correction of Entries / Replacement of EPIC / Marking as Person with Disability (PwD)',
    legalBasis:
      'Sections 22 & 23, Representation of the People Act, 1950; Rules 13(3) & 26, Registration of Electors Rules, 1960 (consolidated Form 8 w.e.f. 1 August 2022, merging abolished Form 8A)',
    primaryPurpose:
      'Four consolidated services for an elector whose name is already on an electoral roll: (1) Shifting of Residence (within or outside constituency), (2) Correction of Existing Roll Entries, (3) Replacement of EPIC without correction, and (4) Marking as Person with Disability (PwD).',
    keyChange2022:
      'Form 8A (transposition within constituency) was abolished on 1 August 2022; both intra-constituency and inter-constituency shifting are now filed via Form 8.',
    fourSubPurposes: Object.freeze([
      {
        id: 'shifting_residence',
        label: 'Shifting of Residence (Within Same Constituency OR to Another Constituency)',
        requirement: 'Proof of new ordinary residence; automatically transfers/deletes previous constituency entry upon ERO approval.',
      },
      {
        id: 'correction_of_entry',
        label: 'Correction of Entries in Existing Electoral Roll',
        requirement:
          'Select up to the permitted fields per application (Name, Gender, Date of Birth / Age, Relation Type, Relation Name, Address, Mobile Number, Photograph) with supporting proof for the corrected field.',
      },
      {
        id: 'replacement_epic',
        label: 'Issue of Replacement EPIC without Correction',
        requirement:
          'For lost/stolen EPIC (attach copy of police report/FIR), or mutilated/damaged EPIC (surrender damaged card).',
      },
      {
        id: 'mark_pwd',
        label: 'Request for Marking as Person with Disability (PwD)',
        requirement:
          'Optional accessibility flag (Locomotor, Visual, Deaf & Dumb, or Other) to request polling-day wheelchair/ramp/postal ballot support where applicable.',
      },
    ]),
    whenNotToUse: Object.freeze([
      'Do NOT use Form 8 if you have never been enrolled in any electoral roll in India — verify on https://electoralsearch.eci.gov.in first and use Form 6 if unenrolled.',
      'Do NOT use Form 8 to object to or delete someone else’s entry — use Form 7.',
      'Do NOT expect Form 8 to update Aadhaar, PAN, Passport, Driving Licence, or Ration Card — each general ID must be updated separately with its issuing agency.',
    ]),
    officialApplicationPortal: 'https://voters.eci.gov.in',
    lastVerified: '2026-12-17',
  }),
});

export const RELATED_FORMS_BOUNDARIES = Object.freeze([
  Object.freeze({
    formCode: 'Form 6A',
    scope: 'Overseas (NRI) Indian citizens residing abroad who have not acquired foreign citizenship.',
    distinction: 'Not for domestic residents; domestic first-time voters use Form 6.',
  }),
  Object.freeze({
    formCode: 'Form 6B',
    scope: 'Voluntary intimation of Aadhaar number by existing electors under Sec. 23(4)/(5) RP Act, 1950.',
    distinction: 'Strictly optional; non-submission cannot lead to deletion or denial of enrolment.',
  }),
  Object.freeze({
    formCode: 'Form 8A (Abolished)',
    scope: 'Formerly used for transposition within the same constituency.',
    distinction: 'Merged into consolidated Form 8 w.e.f. 1 August 2022.',
  }),
]);

export const IDENTITY_DOCUMENT_DISTINCTION_MATRIX = Object.freeze([
  Object.freeze({
    id: 'electoral_roll_epic',
    serviceName: 'Electoral Roll Entry & EPIC (Voter ID)',
    authority: 'Election Commission of India (ECI) / State CEO / ERO',
    governingLaw: 'RP Act, 1950 & Registration of Electors Rules, 1960',
    correctionForm: 'Form 8 (or Form 6 for new enrolment)',
    officialPortal: 'https://voters.eci.gov.in',
    updatesElectoralRoll: true,
    note: 'Electoral Roll entry confers the legal right to vote (Sec. 62 RP Act, 1951); EPIC is an electoral identity card.',
  }),
  Object.freeze({
    id: 'aadhaar_uidai',
    serviceName: 'Aadhaar Card Demographic / Address Update',
    authority: 'Unique Identification Authority of India (UIDAI)',
    governingLaw: 'Aadhaar Act, 2016',
    correctionForm: 'UIDAI Demographic / Address Update',
    officialPortal: 'https://myaadhaar.uidai.gov.in',
    updatesElectoralRoll: false,
    note: 'Updating Aadhaar does NOT update the Electoral Roll. Also, Aadhaar is strictly voluntary for Form 6 / Form 8.',
  }),
  Object.freeze({
    id: 'pan_income_tax',
    serviceName: 'PAN Card Correction / Reprint',
    authority: 'Income Tax Department (CBDT)',
    governingLaw: 'Income-tax Act, 1961 (Sec. 139A)',
    correctionForm: 'PAN Change Request',
    officialPortal: 'https://www.incometax.gov.in',
    updatesElectoralRoll: false,
    note: 'Tax identity only; updating PAN name/DOB never changes your voter roll entry.',
  }),
  Object.freeze({
    id: 'passport_mea',
    serviceName: 'Indian Passport Re-issue / Particulars Change',
    authority: 'Ministry of External Affairs (Passport Seva)',
    governingLaw: 'Passports Act, 1967',
    correctionForm: 'Passport Re-issue Application',
    officialPortal: 'https://www.passportindia.gov.in',
    updatesElectoralRoll: false,
    note: 'Travel document; can serve as supporting proof for Form 6/8, but does not auto-sync with ECI rolls.',
  }),
  Object.freeze({
    id: 'driving_licence_parivahan',
    serviceName: 'Driving Licence Address / Name Change',
    authority: 'Ministry of Road Transport & Highways / State RTO',
    governingLaw: 'Motor Vehicles Act, 1988',
    correctionForm: 'Sarathi Parivahan DL Change Service',
    officialPortal: 'https://parivahan.gov.in',
    updatesElectoralRoll: false,
    note: 'Transport credential; independent of electoral roll records.',
  }),
]);

export const NATIONAL_ECI_PORTALS = Object.freeze([
  Object.freeze({
    id: 'eci-electoral-search',
    name: 'ECI National Electoral Roll Search',
    authority: 'Election Commission of India (ECI)',
    category: 'roll_lookup',
    url: 'https://electoralsearch.eci.gov.in',
    purpose:
      'Search whether a name appears in the current Electoral Roll by EPIC, by Personal Details (State, District, Assembly Constituency), or by Mobile on ECI’s official site.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-voters-service-portal',
    name: "ECI Voters' Service Portal (Form 6 / 7 / 8, Constituency Roll PDFs, Tracking, BLO/ERO)",
    authority: 'Election Commission of India (ECI)',
    category: 'application_and_tracking',
    url: 'https://voters.eci.gov.in',
    purpose:
      'Submit Form 6, Form 7, and Form 8 online; download Draft/Final Electoral Roll PDFs by State, District & Assembly Constituency; track Reference ID; and locate your BLO/ERO.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-main-portal',
    name: 'Election Commission of India — Official Rules & Revision Schedules',
    authority: 'Election Commission of India (ECI)',
    category: 'official_rules',
    url: 'https://www.eci.gov.in',
    purpose:
      'Current Special Summary Revision (SSR) schedules, Manual on Electoral Rolls, downloadable Form 6/7/8 PDFs, and State CEO directory.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-rp-act',
    name: 'India Code — Representation of the People Act, 1950 & Rules',
    authority: 'Ministry of Law & Justice',
    category: 'statutory_reference',
    url: 'https://www.indiacode.nic.in',
    purpose:
      'Authoritative text for Sections 14–24 (qualifying dates, disqualifications, registration, deletion, appeals) and Registration of Electors Rules, 1960.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-sveep',
    name: 'ECI SVEEP — Voter Education Portal',
    authority: 'Election Commission of India (ECI)',
    category: 'voter_education',
    url: 'https://ecisveep.nic.in',
    purpose: 'Non-partisan voter awareness guides, FAQs, and electoral literacy resources.',
    lastVerified: '2026-12-17',
  }),
]);

export const STATE_UT_CEO_PORTALS = Object.freeze([
  Object.freeze({ stateCode: 'AN', stateName: 'Andaman and Nicobar Islands', type: 'UT', aliases: ['andaman', 'nicobar'], ceoPortalUrl: 'https://ceoandaman.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'AP', stateName: 'Andhra Pradesh', type: 'State', aliases: ['andhra'], ceoPortalUrl: 'https://ceoandhra.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'AR', stateName: 'Arunachal Pradesh', type: 'State', aliases: ['arunachal'], ceoPortalUrl: 'https://ceoarunachal.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'AS', stateName: 'Assam', type: 'State', aliases: [], ceoPortalUrl: 'https://ceoassam.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'BR', stateName: 'Bihar', type: 'State', aliases: [], ceoPortalUrl: 'https://ceobihar.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'CH', stateName: 'Chandigarh', type: 'UT', aliases: [], ceoPortalUrl: 'https://ceochandigarh.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'CG', stateName: 'Chhattisgarh', type: 'State', aliases: [], ceoPortalUrl: 'https://ceochhattisgarh.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'DN', stateName: 'Dadra and Nagar Haveli and Daman and Diu', type: 'UT', aliases: ['dnhdd', 'daman', 'diu', 'dadra'], ceoPortalUrl: 'https://ceodnhdd.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'DL', stateName: 'Delhi', type: 'UT', aliases: ['nct of delhi', 'new delhi'], ceoPortalUrl: 'https://ceodelhi.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'GA', stateName: 'Goa', type: 'State', aliases: [], ceoPortalUrl: 'https://ceogoa.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'GJ', stateName: 'Gujarat', type: 'State', aliases: [], ceoPortalUrl: 'https://ceogujarat.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'HR', stateName: 'Haryana', type: 'State', aliases: [], ceoPortalUrl: 'https://ceoharyana.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'HP', stateName: 'Himachal Pradesh', type: 'State', aliases: ['himachal'], ceoPortalUrl: 'https://ceohimachal.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'JK', stateName: 'Jammu and Kashmir', type: 'UT', aliases: ['j&k', 'jammu', 'kashmir'], ceoPortalUrl: 'https://ceojk.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'JH', stateName: 'Jharkhand', type: 'State', aliases: [], ceoPortalUrl: 'https://ceojharkhand.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'KA', stateName: 'Karnataka', type: 'State', aliases: [], ceoPortalUrl: 'https://ceo.karnataka.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'KL', stateName: 'Kerala', type: 'State', aliases: [], ceoPortalUrl: 'https://ceo.kerala.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'LA', stateName: 'Ladakh', type: 'UT', aliases: [], ceoPortalUrl: 'https://ceo.ladakh.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'LD', stateName: 'Lakshadweep', type: 'UT', aliases: [], ceoPortalUrl: 'https://ceolakshadweep.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'MP', stateName: 'Madhya Pradesh', type: 'State', aliases: [], ceoPortalUrl: 'https://ceomp.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'MH', stateName: 'Maharashtra', type: 'State', aliases: [], ceoPortalUrl: 'https://ceomaharashtra.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'MN', stateName: 'Manipur', type: 'State', aliases: [], ceoPortalUrl: 'https://ceomanipur.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'ML', stateName: 'Meghalaya', type: 'State', aliases: [], ceoPortalUrl: 'https://ceomeghalaya.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'MZ', stateName: 'Mizoram', type: 'State', aliases: [], ceoPortalUrl: 'https://ceomizoram.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'NL', stateName: 'Nagaland', type: 'State', aliases: [], ceoPortalUrl: 'https://ceonagaland.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'OR', stateName: 'Odisha', type: 'State', aliases: ['orissa', 'od'], ceoPortalUrl: 'https://ceoodisha.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'PY', stateName: 'Puducherry', type: 'UT', aliases: ['pondicherry'], ceoPortalUrl: 'https://ceopuducherry.py.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'PB', stateName: 'Punjab', type: 'State', aliases: [], ceoPortalUrl: 'https://ceopunjab.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'RJ', stateName: 'Rajasthan', type: 'State', aliases: [], ceoPortalUrl: 'https://ceorajasthan.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'SK', stateName: 'Sikkim', type: 'State', aliases: [], ceoPortalUrl: 'https://ceosikkim.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'TN', stateName: 'Tamil Nadu', type: 'State', aliases: ['tamilnadu'], ceoPortalUrl: 'https://www.elections.tn.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'TS', stateName: 'Telangana', type: 'State', aliases: ['tg'], ceoPortalUrl: 'https://ceotelangana.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'TR', stateName: 'Tripura', type: 'State', aliases: [], ceoPortalUrl: 'https://ceotripura.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'UP', stateName: 'Uttar Pradesh', type: 'State', aliases: ['up'], ceoPortalUrl: 'https://ceouttarpradesh.nic.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'UK', stateName: 'Uttarakhand', type: 'State', aliases: ['ua', 'uttaranchal'], ceoPortalUrl: 'https://ceo.uk.gov.in', lastVerified: '2026-12-17' }),
  Object.freeze({ stateCode: 'WB', stateName: 'West Bengal', type: 'State', aliases: [], ceoPortalUrl: 'https://ceowestbengal.nic.in', lastVerified: '2026-12-17' }),
]);

export const CLAIMS_OBJECTIONS_WINDOWS = Object.freeze([
  Object.freeze({
    id: 'special_summary_revision',
    title: 'Special Summary Revision (SSR) — Draft Roll & Claims/Objections Window',
    statutoryBasis: 'Rules 10–22, Registration of Electors Rules, 1960',
    typicalWindow:
      'Ordinarily 30 days from Draft Roll publication (minimum 15 days if shortened by ECI under Rule 12 proviso), with designated weekend special camps at polling stations.',
    citizenActions: Object.freeze([
      'Inspect the Draft Electoral Roll for your Assembly Constituency & Polling Part on https://voters.eci.gov.in or your State CEO portal.',
      'File Form 6 (new inclusion), Form 7 (objection/deletion), or Form 8 (correction/shifting/replacement/PwD) within the notified window.',
      'Check published Form 9/10/11/11A/11B lists displayed on the ERO notice board and State CEO site for 7 clear days.',
    ]),
  }),
  Object.freeze({
    id: 'continuous_updation',
    title: 'Continuous Updation (Outside Summary Revision)',
    statutoryBasis: 'Sections 22 & 23, Representation of the People Act, 1950; Rule 26',
    typicalWindow: 'Open year-round for Form 6, Form 7, and Form 8 outside election freeze periods.',
    citizenActions: Object.freeze([
      'Submit Form 6, Form 7, or Form 8 online at https://voters.eci.gov.in or through your BLO/ERO at any time of the year.',
      'Track disposal through BLO verification and ERO order using your acknowledgement Reference ID on the official ECI portal.',
    ]),
  }),
  Object.freeze({
    id: 'election_freeze_cutoff',
    title: 'Pre-Election Statutory Freeze Window',
    statutoryBasis: 'Section 23(3), Representation of the People Act, 1950',
    typicalWindow:
      'No direction for inclusion, deletion, or transposition may be given after the last date for making nominations for an election in that constituency until election completion.',
    citizenActions: Object.freeze([
      'Check your entry well before election notification; ECI typically announces a processing cut-off ~10 days prior to the last nomination date for that election.',
      'Applications submitted after the statutory freeze are held and processed after completion of the election.',
    ]),
  }),
  Object.freeze({
    id: 'deletion_notice_hearing',
    title: 'Mandatory Notice & Hearing Safeguard Before Deletion',
    statutoryBasis: 'Rules 18–20 & 26, Registration of Electors Rules, 1960; ECI Roll Revision Guidelines',
    typicalWindow:
      '7 clear days notice-board display + written notice to the affected elector before an ERO orders deletion on objection or shifting.',
    citizenActions: Object.freeze([
      'If you receive a Form 7 objection/deletion notice, appear before the ERO on the hearing date with ordinary residence proof.',
      'If your name was deleted without notice, inspect the ASD/deletion list with your BLO/ERO and file Form 6/appeal as advised by the ERO.',
    ]),
  }),
]);

export const STATUTORY_APPEALS_LADDER = Object.freeze([
  Object.freeze({
    level: 'First Appeal',
    authority: 'District Magistrate / District Election Officer (DM / DEO) / Appellate Officer',
    statutoryBasis: 'Section 24(a), RP Act, 1950; Rules 23 & 27, Registration of Electors Rules, 1960',
    filingWindow: 'Within 15 days from the date of the ERO’s order (during revision or continuous updation).',
    requiredItems: 'Written memorandum of appeal, copy of ERO order/rejection summary, and supporting documentary proof.',
  }),
  Object.freeze({
    level: 'Second Appeal',
    authority: 'Chief Electoral Officer (CEO) of the State / Union Territory',
    statutoryBasis: 'Section 24(b), RP Act, 1950; Rule 27',
    filingWindow: 'Within 30 days from the date of the First Appellate Authority’s order.',
    requiredItems: 'Written second appeal memorandum, copies of both ERO and First Appellate orders, and supporting proof.',
  }),
]);

export const REFERENCE_TRACKING_GUIDE = Object.freeze({
  summary:
    'Upon submitting Form 6, Form 7, or Form 8 on an official ECI channel or through a BLO/ERO, you receive an acknowledgement Reference ID. Civic Help Setu does NOT collect Reference IDs or query live ECI databases; use the official channels below where tracking is supported.',
  supportedChannels: Object.freeze([
    Object.freeze({
      id: 'eci_web_tracker',
      channel: "ECI Voters' Service Portal — Track Application Status",
      url: 'https://voters.eci.gov.in',
      supportedFor: 'Online Form 6, Form 6A, Form 7, Form 8 submissions and digitized BLO/ERO entries',
      howToUse: 'Sign in directly on https://voters.eci.gov.in, open "Track Application Status", select your State, and enter your acknowledgement Reference ID.',
    }),
    Object.freeze({
      id: 'voter_helpline_app',
      channel: 'ECI Voter Helpline Mobile App',
      url: 'https://voters.eci.gov.in',
      supportedFor: 'Digitized online & app submissions linked to your Reference ID',
      howToUse: 'Download the official Voter Helpline App linked from ECI, open "Status of Application", select State, and enter your Reference ID.',
    }),
    Object.freeze({
      id: 'helpline_and_ero',
      channel: 'National Voter Helpline (1950) & Local ERO / BLO Office',
      url: 'https://www.eci.gov.in',
      supportedFor: 'Offline paper acknowledgements, pre-digitization receipts, or applications paused during election freeze windows',
      howToUse: 'Call 1950 (toll-free) or visit your local ERO/BLO with your signed acknowledgement slip when online status is unavailable.',
    }),
  ]),
  statusStages: Object.freeze([
    Object.freeze({ stage: 'Submitted', meaning: 'Application registered with Reference ID; waiting for BLO assignment.' }),
    Object.freeze({ stage: 'BLO Appointed', meaning: 'Booth Level Officer assigned for field verification of residence/objection particulars.' }),
    Object.freeze({ stage: 'Field Verified', meaning: 'BLO verification report submitted to the ERO; if Form 7 objection, 7-day notice/hearing applies.' }),
    Object.freeze({ stage: 'Accepted / Rejected', meaning: 'ERO passed final order. If Rejected, inspect order reasons and consider 15-day First Appeal under Sec. 24.' }),
    Object.freeze({ stage: 'Roll Updated / EPIC Generated', meaning: 'Entry included, deleted, or corrected on roll; e-EPIC available on https://voters.eci.gov.in.' }),
  ]),
  trackingLimitations: Object.freeze([
    'Offline paper forms handed to a BLO/ERO may show status online only after digitization into ERONET.',
    'During a Section 23(3) election freeze window, disposal pauses until after the election concludes.',
    'Civic Help Setu never accepts, validates, or stores Reference IDs, EPIC numbers, mobile OTPs, or ECI login credentials.',
  ]),
});

export const OFFICIAL_HELPLINE_CHANNELS = Object.freeze({
  nationalVoterHelpline: '1950 (Toll-Free)',
  officialAppsNotice: 'Official ECI Voter Helpline & Saksham-ECI apps are linked via https://voters.eci.gov.in',
});

/**
 * Returns Form 6, Form 7, and Form 8 explanations grounded in current ECI rules,
 * plus the explicit distinction from general identity-document correction services.
 */
export function getFormsGuide({
  formCode = null,
  referenceDate = '2026-12-17',
} = {}) {
  const normalizedCode = typeof formCode === 'string' ? formCode.trim().toLowerCase().replace(/\s+/g, '_') : '';
  const allForms = Object.values(ECI_FORMS_CATALOG).map((form) => ({
    ...form,
    freshness: evaluateSourceFreshness(form.lastVerified, referenceDate),
    validPortalUrl: isValidOfficialGovUrl(form.officialApplicationPortal),
  }));

  const selectedForm =
    allForms.find(
      (f) =>
        f.formCode.toLowerCase().replace(/\s+/g, '_') === normalizedCode ||
        f.formCode.toLowerCase().replace(/[^a-z0-9]/g, '') === normalizedCode.replace(/[^a-z0-9]/g, ''),
    ) || null;

  return {
    selectedForm,
    forms: allForms,
    relatedBoundaries: [...RELATED_FORMS_BOUNDARIES],
    generalIdDistinctionNotice: GENERAL_ID_DISTINCTION_NOTICE,
    identityDocumentDistinctionMatrix: IDENTITY_DOCUMENT_DISTINCTION_MATRIX.map((row) => ({
      ...row,
      validOfficialPortal: isValidOfficialGovUrl(row.officialPortal),
    })),
  };
}

function findStateCeoPortal(stateInput) {
  if (typeof stateInput !== 'string' || !stateInput.trim()) return null;
  const query = stateInput.trim().toLowerCase();
  return (
    STATE_UT_CEO_PORTALS.find(
      (entry) =>
        entry.stateCode.toLowerCase() === query ||
        entry.stateName.toLowerCase() === query ||
        entry.aliases.some((alias) => alias.toLowerCase() === query),
    ) || null
  );
}

/**
 * Returns State/UT and constituency-specific official ECI lookup and application links
 * strictly limited to verified HTTPS `.gov.in` / `.nic.in` portals.
 */
export function getConstituencyLookupAndApplicationLinks({
  state = '',
  district = '',
  assemblyConstituency = '',
  referenceDate = '2026-12-17',
} = {}) {
  const guard = sanitizeNavigatorInput({ state, district, assemblyConstituency });
  const cleanState = guard.sanitized.state || '';
  const cleanDistrict = guard.sanitized.district || '';
  const cleanConstituency = guard.sanitized.assemblyConstituency || '';

  const matchedState = findStateCeoPortal(cleanState);

  const validNationalPortals = [];
  let excludedInvalidUrlCount = 0;

  for (const portal of NATIONAL_ECI_PORTALS) {
    if (!isValidOfficialGovUrl(portal.url)) {
      excludedInvalidUrlCount += 1;
      continue;
    }
    validNationalPortals.push({
      ...portal,
      freshness: evaluateSourceFreshness(portal.lastVerified, referenceDate),
    });
  }

  const verifiedStatePortals = [];
  for (const entry of STATE_UT_CEO_PORTALS) {
    if (!isValidOfficialGovUrl(entry.ceoPortalUrl)) {
      excludedInvalidUrlCount += 1;
      continue;
    }
    verifiedStatePortals.push({
      ...entry,
      freshness: evaluateSourceFreshness(entry.lastVerified, referenceDate),
    });
  }

  const resolvedStateEntry = matchedState
    ? verifiedStatePortals.find((s) => s.stateCode === matchedState.stateCode) || null
    : null;

  const constituencyContextLabel = [
    resolvedStateEntry ? resolvedStateEntry.stateName : cleanState || null,
    cleanDistrict || null,
    cleanConstituency || null,
  ]
    .filter(Boolean)
    .join(' > ');

  const lookupSteps = [
    'Open https://electoralsearch.eci.gov.in to check roll status by EPIC, by Personal Details, or by Mobile directly on ECI.',
    resolvedStateEntry
      ? `Select State/UT "${resolvedStateEntry.stateName}"${cleanDistrict ? `, District "${cleanDistrict}"` : ''}${cleanConstituency ? `, and Assembly Constituency "${cleanConstituency}"` : ''} to narrow down your Part/Polling Station.`
      : 'Select your State/UT, District, and Assembly Constituency (AC) on the ECI portal — do not guess constituency boundaries from PIN codes alone.',
    resolvedStateEntry
      ? `For Draft/Final Electoral Roll PDFs, revision notices, and DEO/ERO/BLO lists in ${resolvedStateEntry.stateName}, visit ${resolvedStateEntry.ceoPortalUrl} or "Download Electoral Roll" on https://voters.eci.gov.in.`
      : 'Visit your State/UT Chief Electoral Officer (CEO) portal or https://voters.eci.gov.in ("Download Electoral Roll") for AC/Part-wise PDFs and DEO/ERO/BLO directories.',
  ];

  const applicationLinks = [
    {
      purpose: 'Check Name in Electoral Roll (Lookup)',
      portalUrl: 'https://electoralsearch.eci.gov.in',
      form: 'Roll Search',
    },
    {
      purpose: 'New Inclusion (Form 6)',
      portalUrl: 'https://voters.eci.gov.in',
      form: 'Form 6',
    },
    {
      purpose: 'Objection / Deletion (Form 7)',
      portalUrl: 'https://voters.eci.gov.in',
      form: 'Form 7',
    },
    {
      purpose: 'Shifting / Correction / Replacement EPIC / PwD (Form 8)',
      portalUrl: 'https://voters.eci.gov.in',
      form: 'Form 8',
    },
    {
      purpose: 'Track Application Status / Know Your BLO & ERO / Download e-EPIC',
      portalUrl: 'https://voters.eci.gov.in',
      form: 'Portal Services',
    },
  ];

  return {
    stateMatchStatus: resolvedStateEntry
      ? 'MATCHED'
      : cleanState
        ? 'UNMATCHED_STATE_INPUT'
        : 'NO_STATE_SPECIFIED',
    constituencyContext: {
      state: resolvedStateEntry ? resolvedStateEntry.stateName : cleanState || null,
      stateCode: resolvedStateEntry ? resolvedStateEntry.stateCode : null,
      district: cleanDistrict || null,
      assemblyConstituency: cleanConstituency || null,
      displayPath: constituencyContextLabel || null,
    },
    stateCeoPortal: resolvedStateEntry,
    nationalPortals: validNationalPortals,
    allStateCeoPortals: verifiedStatePortals,
    applicationLinks,
    constituencyLookupSteps: lookupSteps,
    helplines: OFFICIAL_HELPLINE_CHANNELS,
    excludedInvalidUrlCount,
    blockedCredentialFields: guard.blockedCredentialFields,
    redactedPatterns: guard.redactedPatterns,
  };
}

/**
 * Returns claims/objections windows, Section 23(3) election freeze rules,
 * Section 24 appeal deadlines, and supported Reference ID tracking guidance.
 */
export function getClaimsObjectionsAndTrackingGuide({ contextPhase = null } = {}) {
  const normalizedPhase = typeof contextPhase === 'string' ? contextPhase.trim().toLowerCase() : '';
  const selectedWindow =
    CLAIMS_OBJECTIONS_WINDOWS.find((w) => w.id === normalizedPhase) || null;

  return {
    selectedWindow,
    windows: CLAIMS_OBJECTIONS_WINDOWS.map((w) => ({ ...w })),
    appealsLadder: STATUTORY_APPEALS_LADDER.map((a) => ({ ...a })),
    referenceTracking: REFERENCE_TRACKING_GUIDE,
  };
}

function isExplicitBoolean(val) {
  return typeof val === 'boolean';
}

function buildIndeterminateAssessment({
  actionIntent,
  missingConfirmations,
  reason,
  candidateForms,
}) {
  return {
    eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.INDETERMINATE_INCOMPLETE_DATA,
    eligibilityInferred: false,
    canRecommendSpecificForm: false,
    advisoryOnly: true,
    actionIntent: actionIntent || null,
    candidateForms,
    recommendedForm: null,
    missingConfirmations,
    reason,
    nextVerificationAction:
      'Confirm your current roll status on https://electoralsearch.eci.gov.in and verify the missing statutory confirmations above before choosing a form.',
    nonInferenceNotice: NON_INFERENCE_NOTICE,
  };
}

/**
 * Evaluates procedural path ONLY from explicit complete confirmations.
 * Strictly refuses to infer eligibility, age, citizenship, ordinary residence,
 * or roll presence when inputs are missing, null, or 'unknown'.
 */
export function assessElectoralRollAction(rawInput = {}) {
  const guard = sanitizeNavigatorInput(rawInput);
  const input = guard.sanitized;
  const intent = typeof input.actionIntent === 'string' ? input.actionIntent.trim().toLowerCase() : '';

  if (!intent || !Object.values(ACTION_INTENTS).includes(intent)) {
    return buildIndeterminateAssessment({
      actionIntent: intent || null,
      missingConfirmations: ['actionIntent'],
      candidateForms: ['Form 6', 'Form 7', 'Form 8'],
      reason:
        'No specific procedural action intent was provided. Cannot infer eligibility or choose between Form 6, Form 7, and Form 8 from incomplete data.',
    });
  }

  if (intent === ACTION_INTENTS.CHECK_ROLL) {
    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
      eligibilityInferred: false,
      canRecommendSpecificForm: false,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Roll Search (no form needed to inspect)'],
      recommendedForm: 'Electoral Roll Lookup',
      missingConfirmations: [],
      reason:
        'Checking whether a name appears on the Electoral Roll does not require filing a form. Use https://electoralsearch.eci.gov.in or your State CEO Part-wise PDF directly.',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  if (intent === ACTION_INTENTS.TRACK_REFERENCE) {
    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
      eligibilityInferred: false,
      canRecommendSpecificForm: false,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Track Application Status'],
      recommendedForm: 'Official Reference Tracking',
      missingConfirmations: [],
      reason:
        'Use your acknowledgement Reference ID directly on https://voters.eci.gov.in, the Voter Helpline App, Helpline 1950, or your ERO/BLO office. Civic Help Setu does not collect Reference IDs.',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  if (intent === ACTION_INTENTS.APPEAL) {
    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
      eligibilityInferred: false,
      canRecommendSpecificForm: true,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Section 24 First/Second Appeal'],
      recommendedForm: 'Statutory Appeal (Sec. 24 RP Act, 1950)',
      missingConfirmations: [],
      reason:
        'Appeals against an ERO rejection or deletion order lie to the DM/DEO within 15 days (First Appeal) and to the State/UT CEO within 30 days (Second Appeal).',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  if (intent === ACTION_INTENTS.INCLUSION) {
    const requiredFlags = [
      ['isIndianCitizen', 'Confirmation of Indian citizenship (Art. 326)'],
      ['meetsAgeQualifyingRule', 'Confirmation of age 18+ on a qualifying date or 17+ advance eligibility (Sec. 14(b)/19)'],
      ['isOrdinarilyResidentAtAddress', 'Confirmation of ordinary residence in the target constituency (Sec. 20)'],
      ['notAlreadyEnrolledElsewhere', 'Confirmation that you are not already enrolled in any constituency roll (Sec. 17/18)'],
    ];
    const missing = requiredFlags
      .filter(([key]) => !isExplicitBoolean(input[key]))
      .map(([key]) => key);

    if (missing.length > 0) {
      return buildIndeterminateAssessment({
        actionIntent: intent,
        missingConfirmations: missing,
        candidateForms: ['Form 6', 'Form 8'],
        reason:
          'Incomplete eligibility confirmations for new inclusion. Civic Help Setu will not infer citizenship, age, ordinary residence, or whether you are already enrolled elsewhere.',
      });
    }

    if (input.notAlreadyEnrolledElsewhere === false) {
      return {
        eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PREREQUISITE_NOT_MET,
        eligibilityInferred: false,
        canRecommendSpecificForm: true,
        advisoryOnly: true,
        actionIntent: intent,
        candidateForms: ['Form 8'],
        recommendedForm: 'Form 8 (Shifting of Residence / Correction)',
        missingConfirmations: [],
        reason:
          'Because you confirmed you are already enrolled elsewhere, do NOT file Form 6 (single-roll rule under Sec. 17/18). Use Form 8 for shifting residence or correcting existing entries.',
        finalDeterminationBy: 'Electoral Registration Officer (ERO) after verification',
        nonInferenceNotice: NON_INFERENCE_NOTICE,
      };
    }

    if (!input.isIndianCitizen || !input.meetsAgeQualifyingRule || !input.isOrdinarilyResidentAtAddress) {
      return {
        eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PREREQUISITE_NOT_MET,
        eligibilityInferred: false,
        canRecommendSpecificForm: false,
        advisoryOnly: true,
        actionIntent: intent,
        candidateForms: [],
        recommendedForm: null,
        missingConfirmations: [],
        reason:
          'Based on your explicit responses, one or more statutory prerequisites under Article 326 / Sections 16 & 19 RP Act, 1950 are not presently met for Form 6.',
        finalDeterminationBy: 'Electoral Registration Officer (ERO)',
        nonInferenceNotice: NON_INFERENCE_NOTICE,
      };
    }

    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
      eligibilityInferred: false,
      canRecommendSpecificForm: true,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Form 6'],
      recommendedForm: 'Form 6',
      missingConfirmations: [],
      reason:
        'Based strictly on your complete explicit confirmations, Form 6 on https://voters.eci.gov.in applies for first-time inclusion. Final eligibility is verified by the ERO/BLO.',
      finalDeterminationBy: 'Electoral Registration Officer (ERO)',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  if (intent === ACTION_INTENTS.DELETION_OR_OBJECTION) {
    const validGrounds = ECI_FORMS_CATALOG.form_7.validStatutoryGrounds.map((g) => g.id);
    const missing = [];
    const isSelf = input.isSelfDeletion === true;
    if (!isSelf && !isExplicitBoolean(input.isExistingElectorInConstituency)) {
      missing.push('isExistingElectorInConstituency');
    }
    const ground = typeof input.statutoryGround === 'string' ? input.statutoryGround.trim() : '';
    if (!validGrounds.includes(ground)) {
      missing.push('statutoryGround');
    }

    if (missing.length > 0) {
      return buildIndeterminateAssessment({
        actionIntent: intent,
        missingConfirmations: missing,
        candidateForms: ['Form 7'],
        reason:
          'Incomplete facts for Form 7 objection/deletion. Civic Help Setu will not infer objector standing or statutory grounds from partial data.',
      });
    }

    if (!isSelf && input.isExistingElectorInConstituency === false) {
      return {
        eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PREREQUISITE_NOT_MET,
        eligibilityInferred: false,
        canRecommendSpecificForm: false,
        advisoryOnly: true,
        actionIntent: intent,
        candidateForms: [],
        recommendedForm: null,
        missingConfirmations: [],
        reason:
          'Under Rule 13(2) of the Registration of Electors Rules, 1960, an objection or request to delete another person’s name in Form 7 must be filed by an existing elector of the same constituency.',
        finalDeterminationBy: 'Electoral Registration Officer (ERO) after notice & hearing',
        nonInferenceNotice: NON_INFERENCE_NOTICE,
      };
    }

    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
      eligibilityInferred: false,
      canRecommendSpecificForm: true,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Form 7'],
      recommendedForm: 'Form 7',
      statutoryGround: ground,
      missingConfirmations: [],
      reason:
        'Form 7 applies for an objection or deletion request on the specified statutory ground. Deletion requires ERO written notice, 7-day display, BLO verification, and hearing under Rules 18–20 & 26.',
      finalDeterminationBy: 'Electoral Registration Officer (ERO) after notice & hearing',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  // Form 8 intents: shifting_residence, correction_of_entry, replacement_epic, mark_pwd
  if (!isExplicitBoolean(input.isAlreadyEnrolledOnRoll)) {
    return buildIndeterminateAssessment({
      actionIntent: intent,
      missingConfirmations: ['isAlreadyEnrolledOnRoll'],
      candidateForms: ['Form 8', 'Form 6'],
      reason:
        'Whether your name is already on an Electoral Roll was not confirmed. Check https://electoralsearch.eci.gov.in first—Form 8 applies only to existing electors, whereas unenrolled applicants must follow Form 6.',
    });
  }

  if (input.isAlreadyEnrolledOnRoll === false) {
    return {
      eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PREREQUISITE_NOT_MET,
      eligibilityInferred: false,
      canRecommendSpecificForm: false,
      advisoryOnly: true,
      actionIntent: intent,
      candidateForms: ['Form 6'],
      recommendedForm: null,
      missingConfirmations: [],
      reason:
        'Form 8 requires an existing Electoral Roll entry. If your name is not enrolled anywhere in India, review Form 6 (first-time inclusion) instead of Form 8; if it was deleted, check deletion status and appeal/re-inclusion rules.',
      finalDeterminationBy: 'Electoral Registration Officer (ERO)',
      nonInferenceNotice: NON_INFERENCE_NOTICE,
    };
  }

  return {
    eligibilityStatus: ELIGIBILITY_ASSESSMENT_STATUSES.PROCEDURAL_PATH_IDENTIFIED,
    eligibilityInferred: false,
    canRecommendSpecificForm: true,
    advisoryOnly: true,
    actionIntent: intent,
    candidateForms: ['Form 8'],
    recommendedForm: 'Form 8',
    missingConfirmations: [],
    reason:
      'Based on your explicit confirmation of an existing roll entry, consolidated Form 8 on https://voters.eci.gov.in covers shifting residence (within or across constituencies), entry corrections, replacement EPIC, and PwD marking.',
    finalDeterminationBy: 'Electoral Registration Officer (ERO)',
    nonInferenceNotice: NON_INFERENCE_NOTICE,
  };
}

/**
 * Builds the complete non-partisan Electoral Roll Rights Navigator payload.
 */
export function buildElectoralRollRightsNavigator(input = {}) {
  const guard = sanitizeNavigatorInput(input);
  const clean = guard.sanitized;
  const referenceDate = isValidIsoDate(clean.referenceDate) ? clean.referenceDate : '2026-12-17';

  const actionAssessment = assessElectoralRollAction(clean);
  const formsGuide = getFormsGuide({ formCode: clean.formCode, referenceDate });
  const constituencyLookupAndLinks = getConstituencyLookupAndApplicationLinks({
    state: clean.state,
    district: clean.district,
    assemblyConstituency: clean.assemblyConstituency,
    referenceDate,
  });
  const claimsObjectionsAndTracking = getClaimsObjectionsAndTrackingGuide({
    contextPhase: clean.contextPhase,
    referenceDate,
  });

  return {
    metadata: ISSUE_3340_METADATA,
    disclaimers: Object.freeze({
      nonPartisanGuidance: NON_PARTISAN_GUIDANCE_DISCLAIMER,
      credentialNonCollection: CREDENTIAL_NON_COLLECTION_NOTICE,
      nonInference: NON_INFERENCE_NOTICE,
      generalIdDistinction: GENERAL_ID_DISTINCTION_NOTICE,
    }),
    credentialGuard: {
      credentialsRejected: guard.credentialsRejected,
      blockedCredentialFields: guard.blockedCredentialFields,
      redactedPatterns: guard.redactedPatterns,
    },
    actionAssessment,
    formsGuide,
    constituencyLookupAndLinks,
    claimsObjectionsAndTracking,
  };
}

/**
 * Exports a credential-free, privacy-safe JSON guide.
 */
export function exportElectoralRollGuideJson(inputOrGuide = {}) {
  const guide =
    inputOrGuide &&
    inputOrGuide.metadata &&
    inputOrGuide.metadata.issueNumber === 3340
      ? inputOrGuide
      : buildElectoralRollRightsNavigator(inputOrGuide);

  return JSON.stringify(guide, null, 2);
}

/**
 * Generates an XSS-safe printable HTML Electoral Roll Rights Navigator guide.
 */
export function buildPrintableElectoralRollGuideHtml(inputOrGuide = {}) {
  const guide =
    inputOrGuide &&
    inputOrGuide.metadata &&
    inputOrGuide.metadata.issueNumber === 3340
      ? inputOrGuide
      : buildElectoralRollRightsNavigator(inputOrGuide);

  const formRows = guide.formsGuide.forms
    .map(
      (f) =>
        `<tr><td><strong>${escapeHtml(f.formCode)}</strong></td><td>${escapeHtml(f.officialTitle)}</td><td>${escapeHtml(f.primaryPurpose)}</td><td>${escapeHtml(f.officialApplicationPortal)}</td></tr>`,
    )
    .join('');

  const idDistinctionRows = guide.formsGuide.identityDocumentDistinctionMatrix
    .map(
      (row) =>
        `<tr><td>${escapeHtml(row.serviceName)}</td><td>${escapeHtml(row.authority)}</td><td>${escapeHtml(row.updatesElectoralRoll ? 'Yes (ECI Roll)' : 'No')}</td><td>${escapeHtml(row.officialPortal)}</td></tr>`,
    )
    .join('');

  const windowItems = guide.claimsObjectionsAndTracking.windows
    .map(
      (w) =>
        `<li><strong>${escapeHtml(w.title)}</strong> (${escapeHtml(w.statutoryBasis)}): ${escapeHtml(w.typicalWindow)}</li>`,
    )
    .join('');

  const appealRows = guide.claimsObjectionsAndTracking.appealsLadder
    .map(
      (a) =>
        `<tr><td>${escapeHtml(a.level)}</td><td>${escapeHtml(a.authority)}</td><td>${escapeHtml(a.filingWindow)}</td></tr>`,
    )
    .join('');

  const trackingRows = guide.claimsObjectionsAndTracking.referenceTracking.supportedChannels
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.channel)}</td><td>${escapeHtml(c.supportedFor)}</td><td>${escapeHtml(c.howToUse)}</td></tr>`,
    )
    .join('');

  const statePortal = guide.constituencyLookupAndLinks.stateCeoPortal;
  const ctx = guide.constituencyLookupAndLinks.constituencyContext;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3340_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  h1, h2 { color: #0f172a; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 12px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3340_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(guide.disclaimers.nonPartisanGuidance)}</div>
  <div class="notice">${escapeHtml(guide.disclaimers.credentialNonCollection)}</div>
  <div class="notice">${escapeHtml(guide.disclaimers.nonInference)}</div>
  <div class="notice">${escapeHtml(guide.disclaimers.generalIdDistinction)}</div>

  <h2>1. Procedural Assessment (No Inference from Incomplete Data)</h2>
  <p><strong>Status:</strong> ${escapeHtml(guide.actionAssessment.eligibilityStatus)} — ${escapeHtml(guide.actionAssessment.reason)}</p>

  <h2>2. ECI Form 6, Form 7, and Form 8 Purpose Guide</h2>
  <table>
    <thead><tr><th>Form</th><th>Official Title</th><th>Purpose</th><th>Official Portal</th></tr></thead>
    <tbody>${formRows}</tbody>
  </table>

  <h2>3. Distinction from General Identity-Document Correction Services</h2>
  <table>
    <thead><tr><th>Document / Service</th><th>Issuing Authority</th><th>Updates Electoral Roll?</th><th>Official Portal</th></tr></thead>
    <tbody>${idDistinctionRows}</tbody>
  </table>

  <h2>4. State &amp; Constituency Lookup and Application Links</h2>
  ${ctx.displayPath ? `<p><strong>Selected Constituency Context:</strong> ${escapeHtml(ctx.displayPath)}</p>` : ''}
  ${statePortal ? `<p><strong>State/UT CEO Portal (${escapeHtml(statePortal.stateName)}):</strong> ${escapeHtml(statePortal.ceoPortalUrl)}</p>` : '<p><strong>State/UT CEO Portal:</strong> Select your State/UT on https://www.eci.gov.in or https://voters.eci.gov.in</p>'}
  <p><strong>National Roll Lookup:</strong> https://electoralsearch.eci.gov.in | <strong>Online Forms &amp; Tracking:</strong> https://voters.eci.gov.in | <strong>Helpline:</strong> ${escapeHtml(guide.constituencyLookupAndLinks.helplines.nationalVoterHelpline)}</p>

  <h2>5. Claims &amp; Objections Windows and Statutory Appeals</h2>
  <ul>${windowItems}</ul>
  <table>
    <thead><tr><th>Appeal Level</th><th>Appellate Authority</th><th>Statutory Window</th></tr></thead>
    <tbody>${appealRows}</tbody>
  </table>

  <h2>6. Tracking a Reference ID Where Supported</h2>
  <table>
    <thead><tr><th>Official Channel</th><th>Supported Cases</th><th>How to Track</th></tr></thead>
    <tbody>${trackingRows}</tbody>
  </table>
</body>
</html>`;
}
