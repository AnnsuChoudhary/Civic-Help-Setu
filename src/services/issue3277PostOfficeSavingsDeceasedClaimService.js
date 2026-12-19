/**
 * issue3277PostOfficeSavingsDeceasedClaimService.js
 *
 * Issue #3277: Post Office Savings Deceased-Claim and Maturity Payment
 * Preparation Guide.
 *
 * Helps families prepare claims for matured (and pre-mature) India Post
 * National Savings instruments and accounts after the depositor's death.
 *
 * Core Capabilities & Boundaries:
 * 1. Account/instrument-specific nominee and legal-heir pathways under
 *    Government Savings Promotion General Rules (GSPR), 2018 (Rule 15),
 *    including POSA, RD, TD, MIS, SCSS, PPF, NSC, KVP, SSA, and MSSC, plus
 *    joint-account ("Either or Survivor" / Joint B and Joint A) rules.
 * 2. Official forms catalog (Form-11, Form-13, Form-14, Form-15, SB-7A/Form-2,
 *    SB-7B/Form-3, legacy SB-84 / Form G references), verified India Post &
 *    NSI contact discovery, PIN/home-branch guidance, and current document lists.
 * 3. Printable Post Office visit checklist (structured, plain-text, and safe
 *    escaped HTML) paired with strictly local-only browser saved notes
 *    (localStorage with in-memory fallback and automatic PII redaction).
 * 4. Explicit separation between Post Office Savings deceased/maturity claims
 *    and India Post mail/parcel delivery compensation claims.
 * 5. Never collects, stores, or transmits Aadhaar, PAN, full account/CIF/
 *    certificate numbers, phone numbers, emails, OTPs, or passwords.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3277_METADATA = Object.freeze({
  issueNumber: 3277,
  title: 'Post Office Savings Deceased-Claim and Maturity Payment Preparation Guide',
  domain: 'postal-savings-deceased-claim',
  governingFramework: 'Government Savings Promotion General Rules (GSPR), 2018 (Rule 15)',
  lastVerified: '2026-12-16',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  coversDeliveryCompensationClaims: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const NO_NOMINATION_INDEMNITY_THRESHOLD_INR = 500000;
export const NO_LEGAL_EVIDENCE_WAITING_MONTHS = 6;
export const LOCAL_NOTES_STORAGE_KEY = 'civic_post_office_deceased_claim_notes_v1';
export const LOCAL_NOTES_CHANGE_EVENT = 'civicbridge_post_office_claim_notes_change';
export const MAX_VISIT_NOTES_LENGTH = 2000;
export const MAX_CUSTOM_ITEMS = 25;

export const PRIVACY_AND_LOCAL_STORAGE_NOTICE =
  'Local-only preparation guide. Never enter Aadhaar, PAN, full Post Office Savings / CIF / account numbers, NSC/KVP certificate serial numbers, bank account/IFSC details, phone numbers, email addresses, passwords, or OTPs. Keep personal identifiers in [FILL OFFLINE] paper fields only.';

export const DELIVERY_COMPENSATION_BOUNDARY_NOTICE =
  'Scope boundary: This guide covers Post Office Small Savings deceased-claim and maturity settlements under GSPR, 2018. It does NOT handle India Post delivery compensation for lost, delayed, or damaged Speed Post, Registered Post, or Parcel consignments.';

export const HOLDING_MODES = Object.freeze({
  SINGLE: 'single',
  JOINT_A_BOTH: 'joint_a_both',
  JOINT_B_EITHER_OR_SURVIVOR: 'joint_b_either_or_survivor',
});

export const CLAIM_PATHS = Object.freeze({
  NOMINEE: 'nominee',
  NOMINEE_PREDECEASED: 'nominee_predeceased',
  LEGAL_HEIR_INDEMNITY: 'legal_heir_indemnity',
  LEGAL_HEIR_SUCCESSION_REQUIRED: 'legal_heir_succession_required',
  SURVIVING_JOINT_HOLDER: 'surviving_joint_holder',
  SURVIVING_SPOUSE_SCSS_CONTINUATION: 'surviving_spouse_scss_continuation',
  GUARDIAN_SUBSTITUTION_SSA: 'guardian_substitution_ssa',
});

export const POSTAL_TOPIC_CATEGORIES = Object.freeze({
  POSTAL_SAVINGS_DECEASED_CLAIM: 'postal_savings_deceased_claim',
  INDIA_POST_DELIVERY_COMPENSATION: 'india_post_delivery_compensation',
  MIXED_SAVINGS_AND_DELIVERY: 'mixed_savings_and_delivery',
  UNKNOWN: 'unknown',
});

export const INSTRUMENT_CODES = Object.freeze({
  POSA: 'POSA',
  RD: 'RD',
  TD: 'TD',
  MIS: 'MIS',
  SCSS: 'SCSS',
  PPF: 'PPF',
  NSC: 'NSC',
  KVP: 'KVP',
  SSA: 'SSA',
  MSSC: 'MSSC',
});

export const OFFICIAL_POSTAL_SOURCES = Object.freeze([
  {
    id: 'indiapost-portal-locator',
    title: 'India Post Official Portal & Post Office Locator',
    authority: 'Department of Posts, Ministry of Communications',
    url: 'https://www.indiapost.gov.in',
    helpline: '1800 266 6868',
    helplineHours: '08:00 AM - 08:00 PM (except gazetted holidays); 24x7 IVRS',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Locate Home Branch / Head Post Office / Sub-Post Office by PIN code or office name and verify official Post Office Savings Bank notices.',
  },
  {
    id: 'nsi-gspr-2018-forms',
    title: 'National Savings Institute (NSI) – GSPR 2018 Rules & Forms',
    authority: 'National Savings Institute, Ministry of Finance',
    url: 'https://www.nsiindia.gov.in',
    circularRef: 'Government Savings Promotion General Rules (GSPR), 2018 – Rule 15 & Forms 11-15',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Publishes statutory small-savings rules, deceased-claim forms (Form-11, Form-13, Form-14, Form-15), and scheme-specific interest/closure rules.',
  },
  {
    id: 'indiapost-crm-grievance',
    title: 'India Post Customer Grievance / Complaint Portal',
    authority: 'Department of Posts',
    url: 'https://crmportal.indiapost.gov.in',
    helpline: '1800 266 6868',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Official ticket portal for follow-up on delayed Post Office Savings claim processing (separate from mail/parcel delivery claims).',
  },
  {
    id: 'cpgrams-escalation',
    title: 'CPGRAMS – Department of Posts Public Grievance Escalation',
    authority: 'DARPG / Department of Posts',
    url: 'https://pgportal.gov.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Central escalation portal if a Divisional Superintendent / Head Post Office fails to act on a complete deceased-claim submission.',
  },
]);

export const POSTAL_SAVINGS_INSTRUMENTS = Object.freeze({
  [INSTRUMENT_CODES.POSA]: {
    code: INSTRUMENT_CODES.POSA,
    name: 'Post Office Savings Account (SB / POSA)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: false,
    postDeathInterestAndMaturityRule:
      'No fixed maturity date; continues earning standard SB interest until final settlement or closure by nominee/legal heirs or surviving joint holder.',
    nomineePathNotes:
      'Nominee files Form-11 with original passbook, death certificate, and KYC. If Joint B (Either or Survivor) has a living co-holder, the survivor continues or closes directly.',
    legalHeirPathNotes:
      'Without a valid living nominee, total balance up to Rs. 5,00,000 can be settled under Rule 15(6) via Form-11, Form-13, Form-14, and Form-15; above Rs. 5,00,000 requires court Succession Certificate / Probate / Letter of Administration.',
    specificForms: ['Form-11', 'SB-7A'],
  },
  [INSTRUMENT_CODES.RD]: {
    code: INSTRUMENT_CODES.RD,
    name: 'Post Office Recurring Deposit (5-Year RD)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'If already matured before or at death, maturity proceeds are settled with applicable post-maturity SB interest rules. If unmatured at death, nominee/legal heir may close and claim balance with accrued interest or eligible continuation as per GSPR/RD rules.',
    nomineePathNotes:
      'Nominee submits Form-11 along with RD passbook and death certificate; if matured, pair with maturity closure particulars (Form-2 / SB-7A at counter if requested).',
    legalHeirPathNotes:
      'If no nominee is registered, total eligible RD balance across claims determines indemnity route (<= Rs. 5,00,000) vs. Succession Certificate (> Rs. 5,00,000).',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.TD]: {
    code: INSTRUMENT_CODES.TD,
    name: 'Post Office Time Deposit (1 / 2 / 3 / 5-Year TD)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'Matured TD accounts stop earning TD term rate after maturity (unless renewed/extended) and earn Post Office Savings Account interest for the permissible post-maturity period; deceased claim closes the matured TD and releases principal plus eligible interest.',
    nomineePathNotes:
      'Nominee files Form-11 with TD passbook/receipt and death certificate. In Joint B accounts, a surviving joint holder claims maturity payment directly as survivor.',
    legalHeirPathNotes:
      'Legal heirs without nomination follow Rule 15 indemnity (<= Rs. 5,00,000) or court Succession Certificate / Probate (> Rs. 5,00,000).',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.MIS]: {
    code: INSTRUMENT_CODES.MIS,
    name: 'Post Office Monthly Income Scheme (MIS)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'For MIS, account is closed on death and interest is payable up to the month preceding the month of death (or at maturity if already matured before death). Any excess monthly interest auto-credited after death may be adjusted from principal.',
    nomineePathNotes:
      'Nominee submits Form-11, MIS passbook, and death certificate. Linked SB auto-credit mandate is stopped upon settlement.',
    legalHeirPathNotes:
      'No-nomination claims follow Rule 15 indemnity (<= Rs. 5,00,000) or court Succession Certificate (> Rs. 5,00,000).',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.SCSS]: {
    code: INSTRUMENT_CODES.SCSS,
    name: 'Senior Citizens Savings Scheme (SCSS)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'On death, SCSS earns scheme interest up to the date of death and SB interest thereafter until closure—EXCEPT when a surviving spouse (as joint holder or sole nominee) opts to continue the SCSS account till maturity/extension if otherwise eligible.',
    nomineePathNotes:
      'If the sole nominee or joint holder is the surviving spouse, verify whether continuing the account till maturity or closing it is preferred. Otherwise, nominee claims closure via Form-11.',
    legalHeirPathNotes:
      'Without a nominee or surviving joint holder, legal heirs claim principal + accrued interest via Rule 15 indemnity (<= Rs. 5,00,000) or court Succession Certificate (> Rs. 5,00,000).',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.PPF]: {
    code: INSTRUMENT_CODES.PPF,
    name: 'Public Provident Fund (PPF)',
    holdingModesSupported: [HOLDING_MODES.SINGLE],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'PPF can only be held singly. Even if matured or extended, a deceased holder’s PPF account CANNOT be continued or receive fresh deposits by a nominee or legal heir; it must be closed and settled. PPF interest continues to accrue as per PPF rules until the end of the month preceding closure.',
    nomineePathNotes:
      'Nominee submits Form-11 (some counters still reference legacy Form G alongside Form-11), original PPF passbook, death certificate, and KYC.',
    legalHeirPathNotes:
      'If no nomination exists, legal heirs follow Rule 15 (<= Rs. 5,00,000 indemnity packet with Form-13/14/15, or > Rs. 5,00,000 Succession Certificate / Probate / Letter of Administration).',
    specificForms: ['Form-11', 'Form G (legacy PPF ref)'],
  },
  [INSTRUMENT_CODES.NSC]: {
    code: INSTRUMENT_CODES.NSC,
    name: 'National Savings Certificate (NSC VIII Issue)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'Matured NSCs earn post-maturity Savings Account interest only for the permissible window under GSPR rules; physical NSC certificates or passbook receipts must be surrendered at the Accounts Office for maturity payout after the holder’s death.',
    nomineePathNotes:
      'Nominee submits Form-11 and surrenders original NSC certificate(s)/passbook with death certificate at the issuing Post Office.',
    legalHeirPathNotes:
      'Without nomination, legal heirs follow Rule 15 indemnity (<= Rs. 5,00,000) or court Succession Certificate (> Rs. 5,00,000). Check whether certificates are pledged as security before claiming.',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.KVP]: {
    code: INSTRUMENT_CODES.KVP,
    name: 'Kisan Vikas Patra (KVP)',
    holdingModesSupported: [
      HOLDING_MODES.SINGLE,
      HOLDING_MODES.JOINT_A_BOTH,
      HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR,
    ],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'Matured KVP certificates are encashed by the nominee, surviving joint holder, or legal heirs upon surrendering original KVP certificates/passbook and death proof at the issuing Accounts Office.',
    nomineePathNotes:
      'Nominee files Form-11 with original KVP certificate(s)/passbook and death certificate. In Joint B KVP, surviving holder claims directly.',
    legalHeirPathNotes:
      'Without nomination, Rule 15 indemnity applies up to Rs. 5,00,000; claims above Rs. 5,00,000 require a civil court Succession Certificate / Probate / Letter of Administration.',
    specificForms: ['Form-11', 'Form-2 / SB-7A'],
  },
  [INSTRUMENT_CODES.SSA]: {
    code: INSTRUMENT_CODES.SSA,
    name: 'Sukanya Samriddhi Account (SSA)',
    holdingModesSupported: [HOLDING_MODES.SINGLE],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      'CRITICAL DISTINCTION: Death of the account holder (girl child) requires closure and payout to guardian/legal heirs. Death of the depositor/guardian does NOT close the account—the surviving parent or legal guardian is substituted to operate the account till maturity.',
    nomineePathNotes:
      'SSA does not use standard third-party nomination because the girl child is the beneficial owner; upon guardian death, submit guardian substitution proof and death certificate.',
    legalHeirPathNotes:
      'Only if the girl child account holder dies (or after maturity when both guardian and adult holder are deceased) does deceased-claim closure apply under Rule 15.',
    specificForms: ['Form-11', 'Form-3 / SB-7B'],
  },
  [INSTRUMENT_CODES.MSSC]: {
    code: INSTRUMENT_CODES.MSSC,
    name: 'Mahila Samman Savings Certificate (MSSC)',
    holdingModesSupported: [HOLDING_MODES.SINGLE],
    hasFixedMaturity: true,
    postDeathInterestAndMaturityRule:
      '2-year tenure scheme. If matured at or before death, nominee/legal heirs claim full maturity proceeds using Form-11 + closure particulars; if pre-mature at death, premature closure is permitted without penalty.',
    nomineePathNotes:
      'Nominee files Form-11 with original MSSC passbook/certificate, death certificate, and KYC at the home Post Office.',
    legalHeirPathNotes:
      'Without nomination, Rule 15 indemnity (<= Rs. 5,00,000) or court Succession Certificate (> Rs. 5,00,000) applies.',
    specificForms: ['Form-11', 'Form-2 / SB-7A', 'Form-3 / SB-7B'],
  },
});

export const OFFICIAL_POSTAL_SAVINGS_FORMS = Object.freeze([
  {
    formCode: 'Form-11',
    legacyAlias: 'SB-84 (legacy counter reference for no-nomination claims)',
    title: 'Application for Settlement of Deceased Depositor Account / Certificate (GSPR, 2018 Rule 15)',
    authority: 'National Savings Institute / Department of Posts',
    officialUrl: 'https://www.nsiindia.gov.in',
    applicablePaths: [
      CLAIM_PATHS.NOMINEE,
      CLAIM_PATHS.NOMINEE_PREDECEASED,
      CLAIM_PATHS.LEGAL_HEIR_INDEMNITY,
      CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED,
    ],
    stampPaperRequired: false,
    witnessOrSuretyRequired: false,
    purpose:
      'Primary unified claim application under GSPR 2018 filed by a registered nominee or legal heir(s) for deceased account/certificate settlement.',
  },
  {
    formCode: 'Form-13',
    legacyAlias: null,
    title: 'Affidavit by Legal Heir(s) (No Nomination & No Court Legal Evidence)',
    authority: 'National Savings Institute / Department of Posts',
    officialUrl: 'https://www.nsiindia.gov.in',
    applicablePaths: [CLAIM_PATHS.LEGAL_HEIR_INDEMNITY, CLAIM_PATHS.NOMINEE_PREDECEASED],
    stampPaperRequired: true,
    witnessOrSuretyRequired: false,
    purpose:
      'Sworn declaration on non-judicial stamp paper stating the claimants are the rightful legal heirs and no valid Will/court representation exists (claims up to Rs. 5,00,000).',
  },
  {
    formCode: 'Form-14',
    legacyAlias: null,
    title: 'Letter of Disclaimer on Affidavit by Co-Heirs',
    authority: 'National Savings Institute / Department of Posts',
    officialUrl: 'https://www.nsiindia.gov.in',
    applicablePaths: [CLAIM_PATHS.LEGAL_HEIR_INDEMNITY, CLAIM_PATHS.NOMINEE_PREDECEASED],
    stampPaperRequired: true,
    witnessOrSuretyRequired: false,
    purpose:
      'Executed by non-claiming co-heirs relinquishing their share and giving no-objection in favour of the claiming legal heir(s).',
  },
  {
    formCode: 'Form-15',
    legacyAlias: null,
    title: 'Bond / Letter of Indemnity (with Surety)',
    authority: 'National Savings Institute / Department of Posts',
    officialUrl: 'https://www.nsiindia.gov.in',
    applicablePaths: [CLAIM_PATHS.LEGAL_HEIR_INDEMNITY, CLAIM_PATHS.NOMINEE_PREDECEASED],
    stampPaperRequired: true,
    witnessOrSuretyRequired: true,
    purpose:
      'Indemnity bond executed on stamp paper with solvent surety(ies) protecting the Post Office against future rival claims for settlements up to Rs. 5,00,000 without court orders.',
  },
  {
    formCode: 'Form-2 / SB-7A',
    legacyAlias: 'SB-7A (Maturity Account Closure Form)',
    title: 'Application for Closure of Matured Post Office Savings / Deposit Account',
    authority: 'Department of Posts',
    officialUrl: 'https://www.indiapost.gov.in',
    applicablePaths: [
      CLAIM_PATHS.SURVIVING_JOINT_HOLDER,
      CLAIM_PATHS.NOMINEE,
      CLAIM_PATHS.LEGAL_HEIR_INDEMNITY,
      CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED,
    ],
    stampPaperRequired: false,
    witnessOrSuretyRequired: false,
    purpose:
      'Used by surviving Joint B holders on maturity, or requested at some Post Office counters alongside Form-11 when closing a matured deposit.',
  },
  {
    formCode: 'Form-3 / SB-7B',
    legacyAlias: 'SB-7B (Premature Closure Form)',
    title: 'Application for Premature Closure (Death / Permissible Grounds)',
    authority: 'Department of Posts',
    officialUrl: 'https://www.indiapost.gov.in',
    applicablePaths: [CLAIM_PATHS.NOMINEE, CLAIM_PATHS.SURVIVING_JOINT_HOLDER],
    stampPaperRequired: false,
    witnessOrSuretyRequired: false,
    purpose:
      'Used when closing an unmatured account prior to maturity date upon death or by a surviving joint holder where applicable.',
  },
  {
    formCode: 'Form G (legacy PPF ref)',
    legacyAlias: 'PPF Form G',
    title: 'Legacy PPF Deceased-Claim Application (Check Counter Preference vs. GSPR Form-11)',
    authority: 'National Savings Institute / Department of Posts',
    officialUrl: 'https://www.nsiindia.gov.in',
    applicablePaths: [
      CLAIM_PATHS.NOMINEE,
      CLAIM_PATHS.LEGAL_HEIR_INDEMNITY,
      CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED,
    ],
    stampPaperRequired: false,
    witnessOrSuretyRequired: false,
    purpose:
      'Unified GSPR 2018 uses Form-11, though some Post Office counters still cross-reference legacy PPF Form G terminology; verify at the Home Branch.',
  },
]);

export const SAVINGS_VS_DELIVERY_COMPENSATION_MATRIX = Object.freeze({
  postalSavingsDeceasedClaim: {
    category: POSTAL_TOPIC_CATEGORIES.POSTAL_SAVINGS_DECEASED_CLAIM,
    title: 'Post Office Savings Deceased-Claim & Maturity Payment',
    governingLaw: 'Government Savings Promotion Act, 1873 & GSPR, 2018 (Rule 15)',
    schemesCovered: ['POSA', 'RD', 'TD', 'MIS', 'SCSS', 'PPF', 'NSC', 'KVP', 'SSA', 'MSSC'],
    formsUsed: ['Form-11', 'Form-13', 'Form-14', 'Form-15', 'Form-2 / SB-7A', 'Form-3 / SB-7B'],
    handlingOffice: 'Home Post Office (Accounts Office / Head Post Office / Sub-Post Office)',
    officialPortals: ['https://www.nsiindia.gov.in', 'https://www.indiapost.gov.in'],
  },
  indiaPostDeliveryCompensation: {
    category: POSTAL_TOPIC_CATEGORIES.INDIA_POST_DELIVERY_COMPENSATION,
    title: 'India Post Mail / Parcel Delivery Compensation (Out of Scope for Savings Claims)',
    governingLaw: 'Post Office Act & Regulations / India Post Citizen’s Charter',
    servicesCovered: [
      'Speed Post delay, loss, or damage',
      'Registered Post / Registered Parcel loss or rifling',
      'Insured postal article transit loss/damage',
    ],
    artifactsUsed: [
      '13-character Consignment Tracking Number (e.g., EE123456789IN)',
      'Original booking receipt & postage paid proof',
      '2-day visible damage report / 30-day non-delivery tracer complaint',
    ],
    handlingOffice: 'Booking or Delivery Post Office / India Post CRM Portal / 1800 266 6868',
    officialPortals: ['https://crmportal.indiapost.gov.in', 'https://www.indiapost.gov.in'],
  },
});

const PROHIBITED_PII_KEYS = new Set([
  'aadhaar',
  'aadhaarnumber',
  'pan',
  'pannumber',
  'accountnumber',
  'cif',
  'cifnumber',
  'certificatenumber',
  'phone',
  'phonenumber',
  'mobile',
  'mobilenumber',
  'email',
  'emailaddress',
  'otp',
  'password',
  'pin',
  'ifsc',
  'bankaccount',
]);

/**
 * Checks whether free-form text contains likely sensitive PII or postal/bank identifiers.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  const text = input;
  const patterns = [
    /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/, // Aadhaar-like 12-digit number
    /\b[A-Z]{5}\d{4}[A-Z]\b/i, // PAN format
    /\b\d{9,18}\b/, // Bank/Post Office account/CIF/certificate number
    /\b[A-Z]{4}0[A-Z0-9]{6}\b/i, // IFSC code
    /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/, // Indian mobile number
    /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i, // Email address
    /\b(?:otp|pin|password|passcode)\s*[:=]\s*\S+/i,
  ];
  return patterns.some((re) => re.test(text));
}

/**
 * Redacts sensitive identifiers from local scratch text so saved notes remain safe.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') {
    return { redactedText: '', hadSensitiveContent: false };
  }

  let redacted = input;
  const replacements = [
    [/\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g, '[REDACTED-ID]'],
    [/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[REDACTED-PAN]'],
    [/\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, '[REDACTED-IFSC]'],
    [/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, '[REDACTED-PHONE]'],
    [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[REDACTED-EMAIL]'],
    [/\b\d{9,18}\b/g, '[REDACTED-ACCOUNT-NO]'],
    [/\b(otp|pin|password|passcode)\s*[:=]\s*\S+/gi, '$1: [REDACTED]'],
  ];

  let changed = false;
  for (const [pattern, token] of replacements) {
    const next = redacted.replace(pattern, token);
    if (next !== redacted) changed = true;
    redacted = next;
  }

  return {
    redactedText: redacted,
    hadSensitiveContent: changed,
  };
}

/**
 * Rejects payloads containing prohibited PII keys so sensitive data is never stored.
 */
export function assertNoProhibitedPiiKeys(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { safe: true, violations: [] };
  }

  const violations = [];
  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = String(key).toLowerCase().replace(/[^a-z0-9]/g, '');
    if (PROHIBITED_PII_KEYS.has(normalizedKey) && value !== undefined && value !== null && value !== '') {
      violations.push(key);
    }
  }

  if (violations.length > 0) {
    throw new Error(
      `Prohibited sensitive PII fields rejected (${violations.join(', ')}). Keep personal identifiers offline.`,
    );
  }

  return { safe: true, violations: [] };
}

/**
 * Evaluates whether a source verification date is within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = ISSUE_3277_METADATA.lastVerified) {
  const verified = new Date(lastVerifiedDate);
  const reference = new Date(referenceDate);

  if (Number.isNaN(verified.getTime()) || Number.isNaN(reference.getTime())) {
    return {
      isFresh: false,
      ageDays: null,
      status: 'unverified',
    };
  }

  const ageDays = Math.max(0, Math.floor((reference.getTime() - verified.getTime()) / 86400000));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    isFresh,
    ageDays,
    status: isFresh ? 'fresh' : 'stale',
  };
}

/**
 * Separates Post Office Savings deceased/maturity claims from India Post
 * mail/parcel delivery compensation queries so the two workflows are never conflated.
 */
export function classifyPostalQuery(queryText = '') {
  const text = String(queryText || '').toLowerCase();

  const savingsSignals = [
    'deceased',
    'death claim',
    'nominee',
    'legal heir',
    'succession certificate',
    'indemnity',
    'form-11',
    'form 11',
    'sb-84',
    'sb84',
    'sb-7a',
    'posa',
    'ppf',
    'nsc',
    'kvp',
    'scss',
    'mis',
    'sukanya',
    'ssa',
    'mssc',
    'recurring deposit',
    'time deposit',
    'matured',
    'maturity',
    'passbook',
    'gspr',
  ];

  const deliveryCompensationSignals = [
    'speed post',
    'registered post',
    'parcel',
    'consignment',
    'tracking number',
    'lost article',
    'damaged package',
    'damaged parcel',
    'delivery delay',
    'delivery compensation',
    'postage refund',
    'insured article',
    'postman',
    'undelivered',
  ];

  const matchedSavingsSignals = savingsSignals.filter((k) => text.includes(k));
  const matchedDeliverySignals = deliveryCompensationSignals.filter((k) => text.includes(k));

  const hasSavings = matchedSavingsSignals.length > 0;
  const hasDelivery = matchedDeliverySignals.length > 0;

  let category = POSTAL_TOPIC_CATEGORIES.UNKNOWN;
  if (hasSavings && hasDelivery) {
    category = POSTAL_TOPIC_CATEGORIES.MIXED_SAVINGS_AND_DELIVERY;
  } else if (hasDelivery) {
    category = POSTAL_TOPIC_CATEGORIES.INDIA_POST_DELIVERY_COMPENSATION;
  } else if (hasSavings) {
    category = POSTAL_TOPIC_CATEGORIES.POSTAL_SAVINGS_DECEASED_CLAIM;
  }

  return {
    category,
    isPostalSavingsClaim: hasSavings,
    isDeliveryCompensationTopic: hasDelivery,
    matchedSavingsSignals,
    matchedDeliverySignals,
    boundaryNotice: DELIVERY_COMPENSATION_BOUNDARY_NOTICE,
    recommendedAction:
      category === POSTAL_TOPIC_CATEGORIES.INDIA_POST_DELIVERY_COMPENSATION
        ? 'Do NOT use GSPR Form-11 or savings deceased-claim forms. Use India Post CRM (https://crmportal.indiapost.gov.in) or Helpline 1800 266 6868 with your 13-character consignment tracking number and booking receipt.'
        : category === POSTAL_TOPIC_CATEGORIES.MIXED_SAVINGS_AND_DELIVERY
          ? 'Separate the two requests: handle savings deceased/maturity claims at the Home Post Office under GSPR 2018 (Form-11), and file mail/parcel delivery compensation separately via India Post CRM with the tracking receipt.'
          : category === POSTAL_TOPIC_CATEGORIES.POSTAL_SAVINGS_DECEASED_CLAIM
            ? 'Proceed with the Post Office Savings Deceased-Claim and Maturity Payment Preparation Guide under GSPR 2018 Rule 15.'
            : 'Specify the savings instrument (POSA, RD, TD, MIS, SCSS, PPF, NSC, KVP, SSA, MSSC) to prepare a deceased/maturity savings claim.',
  };
}

/**
 * Resolves the exact nominee or legal-heir pathway for a given Post Office
 * savings instrument, holding mode, nomination state, and claim amount.
 */
export function resolveClaimPath({
  instrumentCode = INSTRUMENT_CODES.NSC,
  holdingMode = HOLDING_MODES.SINGLE,
  hasLivingJointHolder = false,
  hasRegisteredNominee = true,
  nomineeAlive = true,
  isMatured = true,
  estimatedTotalClaimInr = 250000,
  hasCourtSuccessionDoc = false,
  survivingSpouseEligibleForScss = false,
  guardianDeceasedOnlyForSsa = false,
} = {}) {
  const normalizedCode = String(instrumentCode || INSTRUMENT_CODES.NSC).toUpperCase();
  const instrument = POSTAL_SAVINGS_INSTRUMENTS[normalizedCode] || POSTAL_SAVINGS_INSTRUMENTS[INSTRUMENT_CODES.NSC];

  const normalizedHolding = instrument.holdingModesSupported.includes(holdingMode)
    ? holdingMode
    : HOLDING_MODES.SINGLE;

  const amountInr =
    typeof estimatedTotalClaimInr === 'number' && Number.isFinite(estimatedTotalClaimInr) && estimatedTotalClaimInr >= 0
      ? estimatedTotalClaimInr
      : 0;

  let claimPath;
  let pathTitle;
  let legalEvidenceRequired = false;
  let sixMonthWaitingRuleApplies = false;
  let summary;
  let nextSteps;

  if (instrument.code === INSTRUMENT_CODES.SSA && guardianDeceasedOnlyForSsa) {
    claimPath = CLAIM_PATHS.GUARDIAN_SUBSTITUTION_SSA;
    pathTitle = 'SSA Guardian Substitution (Account Continues Till Maturity)';
    summary =
      'Because only the guardian/depositor passed away and the girl-child account holder is alive, the Sukanya Samriddhi Account is NOT closed; substitute the surviving parent or legal guardian.';
    nextSteps = [
      'Carry the guardian’s death certificate and SSA passbook to the Home Post Office.',
      'Submit guardian-substitution application with the surviving parent/legal guardian’s KYC.',
      'Continue regular operation until the account matures (21 years from opening or marriage after age 18).',
    ];
  } else if (
    normalizedHolding !== HOLDING_MODES.SINGLE &&
    hasLivingJointHolder
  ) {
    if (instrument.code === INSTRUMENT_CODES.SCSS && survivingSpouseEligibleForScss) {
      claimPath = CLAIM_PATHS.SURVIVING_SPOUSE_SCSS_CONTINUATION;
      pathTitle = 'SCSS Surviving Spouse Continuation or Maturity Settlement';
      summary =
        'For SCSS held jointly with a spouse (or where spouse is sole nominee), an eligible surviving spouse may choose to continue the SCSS account till maturity or close it.';
      nextSteps = [
        'Produce the deceased holder’s death certificate and original SCSS passbook.',
        'Declare election at the Home Post Office either to continue SCSS in spouse’s name (if eligible) or close via Form-2 / SB-7A.',
      ];
    } else {
      claimPath = CLAIM_PATHS.SURVIVING_JOINT_HOLDER;
      pathTitle = 'Surviving Joint Holder Route (Rule 15 Closure Not Triggered)';
      summary =
        normalizedHolding === HOLDING_MODES.JOINT_B_EITHER_OR_SURVIVOR
          ? 'In a Joint B (Either or Survivor) account, Rule 15 deceased-claim closure does NOT trigger while one joint holder is alive; the surviving holder claims maturity payment or continues directly.'
          : 'In a Joint A account with a surviving co-holder, verify survivorship endorsement and maturity closure with the Home Post Office before invoking third-party deceased claims.';
      nextSteps = [
        'Submit copy of deceased co-holder’s death certificate to update/delete deceased holder name from the account.',
        isMatured
          ? 'Submit maturity closure form (Form-2 / SB-7A) and original passbook/certificate as surviving holder.'
          : 'Continue account till maturity or submit premature closure if permitted under scheme rules.',
      ];
    }
  } else if (hasRegisteredNominee && nomineeAlive) {
    if (instrument.code === INSTRUMENT_CODES.SCSS && survivingSpouseEligibleForScss) {
      claimPath = CLAIM_PATHS.SURVIVING_SPOUSE_SCSS_CONTINUATION;
      pathTitle = 'SCSS Surviving Spouse (Sole Nominee) Continuation or Settlement';
      summary =
        'An eligible surviving spouse who is the sole SCSS nominee may elect to continue the account till maturity or settle and close it via Form-11.';
      nextSteps = [
        'Carry death certificate, SCSS passbook, and spouse’s KYC + age/eligibility proof.',
        'Submit Form-11 (if closing) or written continuation election at the Home Post Office.',
      ];
    } else {
      claimPath = CLAIM_PATHS.NOMINEE;
      pathTitle = 'Registered Living Nominee Claim (No Succession Certificate Needed)';
      summary =
        'Streamlined Rule 15 pathway. The registered nominee receives maturity/claim proceeds on behalf of the estate/legal heirs without a court Succession Certificate.';
      nextSteps = [
        'Complete Form-11 (and Form-2 / SB-7A if requested at counter for matured deposit closure).',
        'Attach original passbook/certificates, municipal death certificate, and nominee KYC.',
        'Obtain dated acknowledgement receipt with claim reference from the Home Post Office.',
      ];
    }
  } else {
    const isPredeceasedNominee = hasRegisteredNominee && !nomineeAlive;
    const exceedsThreshold = amountInr > NO_NOMINATION_INDEMNITY_THRESHOLD_INR;

    if (exceedsThreshold || hasCourtSuccessionDoc) {
      claimPath = CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED;
      pathTitle = hasCourtSuccessionDoc
        ? 'Legal-Heir Claim with Court Legal Evidence'
        : 'Legal-Heir Claim Above Rs. 5,00,000 (Court Succession Evidence Required)';
      legalEvidenceRequired = true;
      summary = hasCourtSuccessionDoc
        ? 'Claim proceeds via Form-11 supported by the court-issued Succession Certificate, Probate of Will, or Letter of Administration.'
        : 'Because no living nominee exists and the eligible claim exceeds Rs. 5,00,000, the Post Office cannot settle via indemnity bond alone under GSPR 2018 Rule 15; a competent civil court Succession Certificate, Probate of Will, or Letter of Administration is mandatory.';
      nextSteps = [
        'Obtain Succession Certificate / Probate of Will / Letter of Administration from the competent civil court.',
        'Submit Form-11 along with certified court order, death certificate(s), original passbooks/certificates, and claimant KYC.',
        ...(isPredeceasedNominee
          ? ['Attach the predeceased nominee’s death certificate as well.']
          : []),
      ];
    } else {
      claimPath = isPredeceasedNominee
        ? CLAIM_PATHS.NOMINEE_PREDECEASED
        : CLAIM_PATHS.LEGAL_HEIR_INDEMNITY;
      pathTitle = isPredeceasedNominee
        ? 'Predeceased Nominee -> Legal-Heir Indemnity Claim (Up to Rs. 5,00,000)'
        : 'Legal-Heir Claim Without Nomination via Indemnity (Up to Rs. 5,00,000)';
      sixMonthWaitingRuleApplies = true;
      summary =
        'Under GSPR 2018 Rule 15(6), where no living nominee exists and total eligible balance does not exceed Rs. 5,00,000, legal heirs may settle without a court Succession Certificate using Form-11, Form-13 (Affidavit), Form-14 (Letter of Disclaimer by co-heirs), and Form-15 (Indemnity Bond) if no court evidence is produced within 6 months of death.';
      nextSteps = [
        'Confirm whether 6 months have elapsed from date of death (or check divisional administrative checklist if no court representation is being filed).',
        'Prepare Form-11 plus stamp-paper Form-13 (Affidavit), Form-14 (Letter of Disclaimer from non-claiming heirs), and Form-15 (Bond of Indemnity with surety).',
        ...(isPredeceasedNominee
          ? ['Attach death certificates of BOTH the depositor and the predeceased nominee.']
          : []),
        'Submit original passbooks/certificates and KYC of claimant(s) and surety at the Home Post Office.',
      ];
    }
  }

  return {
    instrument,
    holdingMode: normalizedHolding,
    isMatured: Boolean(isMatured),
    estimatedTotalClaimInr: amountInr,
    indemnityThresholdInr: NO_NOMINATION_INDEMNITY_THRESHOLD_INR,
    claimPath,
    pathTitle,
    legalEvidenceRequired,
    sixMonthWaitingRuleApplies,
    waitingMonthsIfNoLegalEvidence: sixMonthWaitingRuleApplies ? NO_LEGAL_EVIDENCE_WAITING_MONTHS : 0,
    noOfficialProcessingFee: true,
    summary,
    nextSteps,
  };
}

/**
 * Returns official GSPR 2018 / India Post forms required for the resolved claim path.
 */
export function getOfficialFormsForPath(claimPath = CLAIM_PATHS.NOMINEE, instrumentCode = null) {
  const matchingForms = OFFICIAL_POSTAL_SAVINGS_FORMS.filter((form) => {
    if (!form.applicablePaths.includes(claimPath)) return false;
    if (form.formCode.startsWith('Form G') && instrumentCode && String(instrumentCode).toUpperCase() !== INSTRUMENT_CODES.PPF) {
      return false;
    }
    return true;
  });

  return {
    claimPath,
    forms: matchingForms,
    downloadPortal: 'https://www.nsiindia.gov.in',
    counterAvailabilityNote:
      'All statutory GSPR 2018 forms (Form-11, Form-13, Form-14, Form-15) are available free of cost on the National Savings Institute (nsiindia.gov.in) portal or at Post Office counters; non-judicial stamp paper value for Form-13/14/15 depends on State Stamp Act rules.',
  };
}

/**
 * Returns current document requirements tailored to the claim path and maturity status.
 */
export function getDocumentRequirements({
  claimPath = CLAIM_PATHS.NOMINEE,
  instrumentCode = INSTRUMENT_CODES.NSC,
  isMatured = true,
} = {}) {
  const normalizedCode = String(instrumentCode || INSTRUMENT_CODES.NSC).toUpperCase();
  const instrument = POSTAL_SAVINGS_INSTRUMENTS[normalizedCode] || POSTAL_SAVINGS_INSTRUMENTS[INSTRUMENT_CODES.NSC];

  const commonCore = [
    'Original or digitally verified Death Certificate of the deceased depositor (issued by Registrar of Births & Deaths / Municipal body).',
    `Original ${instrument.code} Passbook / Deposit Receipt / Physical Certificate(s) (NSC/KVP).`,
    'Claimant(s) self-attested KYC copies (PAN, Aadhaar / officially valid address proof) + originals for counter verification and recent passport-size photographs.',
    'Claimant payout destination details (Post Office Savings Account passbook or cancelled cheque / bank passbook copy for NEFT credit; keep account numbers offline until submission).',
  ];

  const pathSpecific = [];
  if (claimPath === CLAIM_PATHS.NOMINEE) {
    pathSpecific.push('Completed Form-11 signed by the registered nominee with witness signature if required by counter.');
  } else if (claimPath === CLAIM_PATHS.NOMINEE_PREDECEASED) {
    pathSpecific.push(
      'Death Certificate of the predeceased nominee (in addition to the depositor’s death certificate).',
      'Completed Form-11, Form-13 (Affidavit), Form-14 (Letter of Disclaimer from other legal heirs), and Form-15 (Bond of Indemnity with solvent surety) on non-judicial stamp paper.',
      'Legal heir relationship proof (e.g., Family Register / Legal Heir Certificate issued by Tehsildar/Revenue authority as asked by sanctioning authority).',
    );
  } else if (claimPath === CLAIM_PATHS.LEGAL_HEIR_INDEMNITY) {
    pathSpecific.push(
      'Completed Form-11 signed by claimant legal heir(s).',
      'Form-13 (Affidavit on stamp paper) confirming legal heirs and intestate status.',
      'Form-14 (Letter of Disclaimer on stamp paper) signed by all non-claiming legal heirs giving no-objection.',
      'Form-15 (Bond of Indemnity on stamp paper) plus KYC/solvency proof of surety(ies) as required by the sanctioning authority.',
    );
  } else if (claimPath === CLAIM_PATHS.LEGAL_HEIR_SUCCESSION_REQUIRED) {
    pathSpecific.push(
      'Completed Form-11 signed by claimant legal heir(s).',
      'Certified copy of Succession Certificate, Probate of Will, or Letter of Administration from a competent civil court (mandatory above Rs. 5,00,000 without nomination).',
    );
  } else if (claimPath === CLAIM_PATHS.SURVIVING_JOINT_HOLDER) {
    pathSpecific.push(
      'Written intimation of co-holder demise + death certificate to delete deceased holder’s name.',
      isMatured
        ? 'Form-2 / SB-7A Maturity Closure Form signed by the surviving joint holder.'
        : 'Form-3 / SB-7B Premature Closure Form (only if closing before maturity; otherwise continue account).',
    );
  } else if (claimPath === CLAIM_PATHS.SURVIVING_SPOUSE_SCSS_CONTINUATION) {
    pathSpecific.push(
      'Written election by surviving spouse to continue SCSS till maturity (or Form-11 + Form-2 / SB-7A if opting to close).',
      'Marriage/relationship proof if not already clearly recorded, plus spouse KYC.',
    );
  } else if (claimPath === CLAIM_PATHS.GUARDIAN_SUBSTITUTION_SSA) {
    pathSpecific.push(
      'Guardian substitution application with death certificate of deceased guardian.',
      'KYC of surviving parent or court-appointed legal guardian + birth proof of the girl child if requested.',
    );
  }

  const maturitySpecific = isMatured
    ? [
        'Verify maturity date on passbook/certificate and ask Accounts Office to compute eligible post-maturity SB interest up to settlement.',
        'If closing a matured deposit at the same visit, keep Form-2 / SB-7A ready alongside Form-11 in case the counter requires a paired closure voucher.',
      ]
    : [
        'For unmatured accounts closed due to death, verify scheme-specific premature interest adjustment rules (e.g., MIS/TD/SCSS post-death interest cutoff).',
      ];

  return {
    instrumentCode: instrument.code,
    claimPath,
    isMatured: Boolean(isMatured),
    commonCore,
    pathSpecific,
    maturitySpecific,
    lostPassbookNote:
      'If the original passbook or NSC/KVP certificate is lost, apply for duplicate passbook/certificate issuance or lost-instrument indemnity at the Home Branch before final payout.',
  };
}

/**
 * Discovers official Post Office contact channels, validates an optional
 * 6-digit Indian PIN code (offline format validation only), and surfaces
 * sanctioning-authority levels and source freshness.
 */
export function discoverPostOfficeContacts({
  pinCode = '',
  claimAmountInr = 250000,
  hasNominee = true,
  referenceDate = ISSUE_3277_METADATA.lastVerified,
} = {}) {
  const trimmedPin = String(pinCode || '').trim();
  const pinProvided = trimmedPin.length > 0;
  const pinValid = /^[1-9]\d{5}$/.test(trimmedPin);

  let sanctioningAuthorityHint =
    'Home Sub-Post Office (SO) / Head Post Office (HO) Accounts Counter (verify local financial sanction limit at counter).';
  if (!hasNominee && claimAmountInr > NO_NOMINATION_INDEMNITY_THRESHOLD_INR) {
    sanctioningAuthorityHint =
      'Head Postmaster / Divisional Superintendent of Post Offices (with court Succession Certificate / Probate / Letter of Administration).';
  } else if (!hasNominee) {
    sanctioningAuthorityHint =
      'Sanctioning power depends on total claim slab: Sub-Postmaster (for lower limits), Head Postmaster, or Divisional Superintendent of Post Offices up to Rs. 5,00,000 under GSPR Rule 15.';
  }

  const verifiedSources = OFFICIAL_POSTAL_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    pinCode: pinProvided ? trimmedPin : null,
    pinCodeFormatValid: pinProvided ? pinValid : null,
    homeBranchDiscoverySteps: [
      'Check the Home Branch name and office stamp printed on the front page of the Post Office passbook or NSC/KVP certificate.',
      'If the account was opened at a rural Branch Post Office (BO), claims are processed through its parent Sub-Post Office (SO) / Head Post Office (HO) Accounts Office.',
      pinValid
        ? `Look up the Sub-Post Office / Head Post Office and Divisional Office for PIN ${trimmedPin} on https://www.indiapost.gov.in -> Locate Post Office.`
        : 'Enter a valid 6-digit PIN code (starting with 1-9) on https://www.indiapost.gov.in -> Locate Post Office to find branch address and working hours.',
      'Call India Post Toll-Free Helpline 1800 266 6868 (08:00 AM - 08:00 PM) to confirm the linked Head Post Office / Divisional Office contact.',
    ],
    sanctioningAuthorityHint,
    verifiedSources,
    deliveryCompensationExclusionNote: DELIVERY_COMPENSATION_BOUNDARY_NOTICE,
  };
}

/**
 * Builds a printable Post Office visit checklist (structured items, plain text,
 * and XSS-safe escaped HTML) without exposing sensitive PII.
 */
export function buildPrintableVisitChecklist({
  instrumentCode = INSTRUMENT_CODES.NSC,
  holdingMode = HOLDING_MODES.SINGLE,
  hasLivingJointHolder = false,
  hasRegisteredNominee = true,
  nomineeAlive = true,
  isMatured = true,
  estimatedTotalClaimInr = 250000,
  hasCourtSuccessionDoc = false,
  survivingSpouseEligibleForScss = false,
  guardianDeceasedOnlyForSsa = false,
  checkedItemIds = [],
  customItems = [],
  visitNotes = '',
  homeBranchLabel = '',
} = {}) {
  const pathResolution = resolveClaimPath({
    instrumentCode,
    holdingMode,
    hasLivingJointHolder,
    hasRegisteredNominee,
    nomineeAlive,
    isMatured,
    estimatedTotalClaimInr,
    hasCourtSuccessionDoc,
    survivingSpouseEligibleForScss,
    guardianDeceasedOnlyForSsa,
  });

  const formsResult = getOfficialFormsForPath(pathResolution.claimPath, pathResolution.instrument.code);
  const docsResult = getDocumentRequirements({
    claimPath: pathResolution.claimPath,
    instrumentCode: pathResolution.instrument.code,
    isMatured,
  });

  const checkedSet = new Set(Array.isArray(checkedItemIds) ? checkedItemIds.filter((v) => typeof v === 'string') : []);

  const rawItems = [
    {
      id: 'verify-home-branch',
      stage: '1. Before Visiting',
      label: 'Confirm Home Post Office (SO/HO) name from passbook/certificate stamp and check counter timings.',
      required: true,
    },
    {
      id: 'verify-maturity-and-nomination',
      stage: '1. Before Visiting',
      label: `Confirm ${pathResolution.instrument.code} maturity status, holding mode (${pathResolution.holdingMode}), and nomination entry.`,
      required: true,
    },
    {
      id: 'prepare-official-forms',
      stage: '2. Official Forms',
      label: `Print/collect required forms: ${formsResult.forms.map((f) => f.formCode).join(', ')}.`,
      required: true,
    },
    ...(pathResolution.claimPath === CLAIM_PATHS.LEGAL_HEIR_INDEMNITY ||
    pathResolution.claimPath === CLAIM_PATHS.NOMINEE_PREDECEASED
      ? [
          {
            id: 'prepare-stamp-paper-indemnity',
            stage: '2. Official Forms',
            label: 'Execute Form-13 Affidavit, Form-14 Disclaimer (by co-heirs), and Form-15 Indemnity Bond on non-judicial stamp paper with surety.',
            required: true,
          },
        ]
      : []),
    ...(pathResolution.legalEvidenceRequired
      ? [
          {
            id: 'attach-court-succession-order',
            stage: '2. Official Forms',
            label: 'Attach certified court Succession Certificate, Probate of Will, or Letter of Administration.',
            required: true,
          },
        ]
      : []),
    {
      id: 'pack-death-certificate',
      stage: '3. Documents & Originals',
      label: 'Carry original Death Certificate (+ 2 self-attested copies) and predeceased nominee death certificate if applicable.',
      required: true,
    },
    {
      id: 'pack-passbook-certificates',
      stage: '3. Documents & Originals',
      label: `Carry original ${pathResolution.instrument.code} Passbook / Deposit Receipt / Certificate(s) for surrender.`,
      required: true,
    },
    {
      id: 'pack-kyc-and-payout-details',
      stage: '3. Documents & Originals',
      label: 'Carry claimant(s) PAN, Aadhaar/address proof (originals + self-attested copies), photos, and payout POSB/bank proof.',
      required: true,
    },
    {
      id: 'collect-counter-acknowledgement',
      stage: '4. At the Post Office Counter',
      label: 'Request a dated inward acknowledgement / claim receipt with sanctioning office reference before leaving.',
      required: true,
    },
  ];

  const sanitizedBranch = redactSensitiveText(String(homeBranchLabel || '')).redactedText.trim() ||
    '[FILL OFFLINE: HOME POST OFFICE NAME & PIN]';
  const sanitizedNotes = redactSensitiveText(String(visitNotes || '')).redactedText.slice(0, MAX_VISIT_NOTES_LENGTH);
  const sanitizedCustomItems = (Array.isArray(customItems) ? customItems : [])
    .filter((item) => typeof item === 'string' && item.trim())
    .slice(0, MAX_CUSTOM_ITEMS)
    .map((item, idx) => ({
      id: `custom-${idx + 1}`,
      stage: '5. Family Custom Notes',
      label: redactSensitiveText(item.trim()).redactedText,
      required: false,
    }));

  const items = [...rawItems, ...sanitizedCustomItems].map((item) => ({
    ...item,
    completed: checkedSet.has(item.id),
  }));

  const completedCount = items.filter((i) => i.completed).length;

  const printableText = [
    'INDIA POST SAVINGS DECEASED-CLAIM & MATURITY VISIT CHECKLIST',
    `Issue #${ISSUE_3277_METADATA.issueNumber} | Framework: ${ISSUE_3277_METADATA.governingFramework}`,
    `Instrument: ${pathResolution.instrument.name} | Matured: ${pathResolution.isMatured ? 'Yes' : 'No'}`,
    `Resolved Pathway: ${pathResolution.pathTitle}`,
    `Home Post Office: ${sanitizedBranch}`,
    'Account / Certificate Reference: [FILL OFFLINE ON PAPER - DO NOT ENTER ONLINE]',
    `Checklist Progress: ${completedCount}/${items.length} items ready`,
    '',
    '--- Visit Checklist ---',
    ...items.map((item, idx) => `${idx + 1}. [${item.completed ? 'x' : ' '}] (${item.stage}) ${item.label}`),
    '',
    '--- Document Requirements Summary ---',
    ...docsResult.commonCore.map((doc) => `- ${doc}`),
    ...docsResult.pathSpecific.map((doc) => `- ${doc}`),
    ...docsResult.maturitySpecific.map((doc) => `- ${doc}`),
    ...(sanitizedNotes ? ['', '--- Locally Saved Family Notes ---', sanitizedNotes] : []),
    '',
    'Reminder: Postal savings claims are handled under GSPR 2018 (not India Post parcel/Speed Post delivery compensation).',
  ].join('\n');

  const printableHtml = [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>${escapeHtml(`Post Office Claim Visit Checklist - ${pathResolution.instrument.code}`)}</title>`,
    '<style>',
    'body{font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;color:#111827;line-height:1.5;}',
    'h1{font-size:1.25rem;margin-bottom:4px;}',
    '.meta{font-size:0.9rem;color:#374151;margin-bottom:16px;border-bottom:1px solid #d1d5db;padding-bottom:8px;}',
    '.item{margin:6px 0;}',
    '.notes{background:#f9fafb;border:1px solid #d1d5db;padding:10px;border-radius:6px;white-space:pre-wrap;}',
    '@media print{body{margin:0;max-width:none;}}',
    '</style>',
    '</head>',
    '<body>',
    '<h1>Post Office Savings Deceased-Claim &amp; Maturity Visit Checklist</h1>',
    '<div class="meta">',
    `<div><strong>Instrument:</strong> ${escapeHtml(pathResolution.instrument.name)} (${pathResolution.isMatured ? 'Matured' : 'Unmatured'})</div>`,
    `<div><strong>Pathway:</strong> ${escapeHtml(pathResolution.pathTitle)}</div>`,
    `<div><strong>Home Post Office:</strong> ${escapeHtml(sanitizedBranch)}</div>`,
    '<div><strong>Account / Certificate Ref:</strong> [FILL OFFLINE ON PAPER]</div>',
    '</div>',
    '<h2>Checklist Items</h2>',
    '<ul>',
    ...items.map(
      (item) =>
        `<li class="item">[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.stage)}:</strong> ${escapeHtml(item.label)}</li>`,
    ),
    '</ul>',
    ...(sanitizedNotes
      ? ['<h2>Locally Saved Notes</h2>', `<div class="notes">${escapeHtml(sanitizedNotes)}</div>`]
      : []),
    `<p><small>${escapeHtml(DELIVERY_COMPENSATION_BOUNDARY_NOTICE)}</small></p>`,
    '</body>',
    '</html>',
  ].join('\n');

  return {
    localOnly: true,
    remoteUploadEnabled: false,
    pathResolution,
    items,
    totalCount: items.length,
    completedCount,
    sanitizedHomeBranchLabel: sanitizedBranch,
    sanitizedVisitNotes: sanitizedNotes,
    printableText,
    printableHtml,
    privacyNotice: PRIVACY_AND_LOCAL_STORAGE_NOTICE,
  };
}

const getDefaultStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const notifyLocalNoteSubscribers = () => {
  if (typeof globalThis.window !== 'undefined' && typeof globalThis.window.dispatchEvent === 'function') {
    try {
      globalThis.window.dispatchEvent(new Event(LOCAL_NOTES_CHANGE_EVENT));
    } catch {
      // safe no-op in non-browser runtimes
    }
  }
};

const buildDefaultSavedState = (caseKey = 'default') => ({
  caseKey: String(caseKey || 'default'),
  instrumentCode: INSTRUMENT_CODES.NSC,
  holdingMode: HOLDING_MODES.SINGLE,
  hasRegisteredNominee: true,
  isMatured: true,
  homeBranchLabel: '',
  checkedItemIds: [],
  customItems: [],
  visitNotes: '',
  rev: 0,
  updatedAt: null,
  localOnly: true,
  remoteUploadEnabled: false,
});

const readSavedStoreMap = (storage) => {
  if (!storage || typeof storage.getItem !== 'function') return {};
  try {
    const raw = storage.getItem(LOCAL_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};

/**
 * Reads locally saved visit checklist progress and notes from browser localStorage
 * (or an injected storage implementation). Never performs network requests.
 */
export function readSavedClaimNotes(caseKey = 'default', storage = getDefaultStorage()) {
  const normalizedCaseKey = String(caseKey || 'default').trim() || 'default';
  if (!storage) {
    return buildDefaultSavedState(normalizedCaseKey);
  }

  const map = readSavedStoreMap(storage);
  const entry = map[normalizedCaseKey];
  if (!entry || typeof entry !== 'object') {
    return buildDefaultSavedState(normalizedCaseKey);
  }

  const instrumentCode = POSTAL_SAVINGS_INSTRUMENTS[entry.instrumentCode]
    ? entry.instrumentCode
    : INSTRUMENT_CODES.NSC;
  const holdingMode = Object.values(HOLDING_MODES).includes(entry.holdingMode)
    ? entry.holdingMode
    : HOLDING_MODES.SINGLE;

  return {
    caseKey: normalizedCaseKey,
    instrumentCode,
    holdingMode,
    hasRegisteredNominee: typeof entry.hasRegisteredNominee === 'boolean' ? entry.hasRegisteredNominee : true,
    isMatured: typeof entry.isMatured === 'boolean' ? entry.isMatured : true,
    homeBranchLabel: typeof entry.homeBranchLabel === 'string'
      ? redactSensitiveText(entry.homeBranchLabel).redactedText.slice(0, 160)
      : '',
    checkedItemIds: Array.isArray(entry.checkedItemIds)
      ? [...new Set(entry.checkedItemIds.filter((v) => typeof v === 'string'))]
      : [],
    customItems: Array.isArray(entry.customItems)
      ? entry.customItems
          .filter((v) => typeof v === 'string' && v.trim())
          .slice(0, MAX_CUSTOM_ITEMS)
          .map((v) => redactSensitiveText(v.trim()).redactedText)
      : [],
    visitNotes: typeof entry.visitNotes === 'string'
      ? redactSensitiveText(entry.visitNotes).redactedText.slice(0, MAX_VISIT_NOTES_LENGTH)
      : '',
    rev: Number.isInteger(entry.rev) && entry.rev >= 0 ? entry.rev : 0,
    updatedAt: entry.updatedAt || null,
    localOnly: true,
    remoteUploadEnabled: false,
  };
}

/**
 * Saves visit checklist progress and family notes locally in browser localStorage.
 * Rejects prohibited PII keys and redacts accidental sensitive text before saving.
 */
export function saveClaimNotes(caseKey = 'default', payload = {}, expectedRev, storage = getDefaultStorage()) {
  assertNoProhibitedPiiKeys(payload);
  const normalizedCaseKey = String(caseKey || 'default').trim() || 'default';

  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, reason: 'storage_unavailable', localOnly: true };
  }

  const current = readSavedClaimNotes(normalizedCaseKey, storage);
  if (expectedRev !== undefined && current.rev !== expectedRev) {
    return { ok: false, reason: 'conflict', state: current };
  }

  const branchRedaction = redactSensitiveText(
    typeof payload.homeBranchLabel === 'string' ? payload.homeBranchLabel : current.homeBranchLabel,
  );
  const notesRedaction = redactSensitiveText(
    typeof payload.visitNotes === 'string' ? payload.visitNotes : current.visitNotes,
  );

  const rawCustom = Array.isArray(payload.customItems) ? payload.customItems : current.customItems;
  let customHadSensitive = false;
  const sanitizedCustom = rawCustom
    .filter((v) => typeof v === 'string' && v.trim())
    .slice(0, MAX_CUSTOM_ITEMS)
    .map((v) => {
      const r = redactSensitiveText(v.trim());
      if (r.hadSensitiveContent) customHadSensitive = true;
      return r.redactedText;
    });

  const nextState = {
    caseKey: normalizedCaseKey,
    instrumentCode: POSTAL_SAVINGS_INSTRUMENTS[payload.instrumentCode]
      ? payload.instrumentCode
      : current.instrumentCode,
    holdingMode: Object.values(HOLDING_MODES).includes(payload.holdingMode)
      ? payload.holdingMode
      : current.holdingMode,
    hasRegisteredNominee:
      typeof payload.hasRegisteredNominee === 'boolean'
        ? payload.hasRegisteredNominee
        : current.hasRegisteredNominee,
    isMatured: typeof payload.isMatured === 'boolean' ? payload.isMatured : current.isMatured,
    homeBranchLabel: branchRedaction.redactedText.slice(0, 160),
    checkedItemIds: Array.isArray(payload.checkedItemIds)
      ? [...new Set(payload.checkedItemIds.filter((v) => typeof v === 'string'))]
      : current.checkedItemIds,
    customItems: sanitizedCustom,
    visitNotes: notesRedaction.redactedText.slice(0, MAX_VISIT_NOTES_LENGTH),
    rev: current.rev + 1,
    updatedAt: new Date().toISOString(),
    localOnly: true,
    remoteUploadEnabled: false,
  };

  try {
    const map = readSavedStoreMap(storage);
    map[normalizedCaseKey] = nextState;
    storage.setItem(LOCAL_NOTES_STORAGE_KEY, JSON.stringify(map));
    notifyLocalNoteSubscribers();
    return {
      ok: true,
      state: nextState,
      redactedAnySensitiveInput:
        branchRedaction.hadSensitiveContent || notesRedaction.hadSensitiveContent || customHadSensitive,
    };
  } catch {
    return { ok: false, reason: 'write_error', localOnly: true };
  }
}

/**
 * Clears locally saved claim notes for a specific case key.
 */
export function clearSavedClaimNotes(caseKey = 'default', storage = getDefaultStorage()) {
  const normalizedCaseKey = String(caseKey || 'default').trim() || 'default';
  if (!storage || typeof storage.setItem !== 'function') {
    return { ok: false, reason: 'storage_unavailable' };
  }

  try {
    const map = readSavedStoreMap(storage);
    delete map[normalizedCaseKey];
    storage.setItem(LOCAL_NOTES_STORAGE_KEY, JSON.stringify(map));
    notifyLocalNoteSubscribers();
    return { ok: true, caseKey: normalizedCaseKey };
  } catch {
    return { ok: false, reason: 'write_error' };
  }
}

/**
 * End-to-end orchestrator building a complete local preparation packet for a
 * family preparing a Post Office savings deceased/maturity claim.
 */
export function prepareDeceasedSavingsClaimPacket(options = {}) {
  const pathResolution = resolveClaimPath(options);
  const officialForms = getOfficialFormsForPath(pathResolution.claimPath, pathResolution.instrument.code);
  const documentRequirements = getDocumentRequirements({
    claimPath: pathResolution.claimPath,
    instrumentCode: pathResolution.instrument.code,
    isMatured: pathResolution.isMatured,
  });
  const contacts = discoverPostOfficeContacts({
    pinCode: options.pinCode,
    claimAmountInr: pathResolution.estimatedTotalClaimInr,
    hasNominee: Boolean(options.hasRegisteredNominee ?? true),
    referenceDate: options.referenceDate || ISSUE_3277_METADATA.lastVerified,
  });
  const visitChecklist = buildPrintableVisitChecklist({
    ...options,
    instrumentCode: pathResolution.instrument.code,
    holdingMode: pathResolution.holdingMode,
    isMatured: pathResolution.isMatured,
  });

  return {
    metadata: ISSUE_3277_METADATA,
    privacyNotice: PRIVACY_AND_LOCAL_STORAGE_NOTICE,
    boundaryComparison: SAVINGS_VS_DELIVERY_COMPENSATION_MATRIX,
    pathResolution,
    officialForms,
    documentRequirements,
    contacts,
    visitChecklist,
  };
}
