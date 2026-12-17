/**
 * issue3348PoliticalPartyDisclosureService.js
 *
 * Issue #3348: Political Party Registration and Public Financial Disclosure Reference.
 *
 * Helps citizens locate official records about registered political parties and
 * publicly disclosed financial information across the Election Commission of India
 * (ECI) and other competent authorities, with clear explanations of what is and
 * is not publicly disclosed.
 *
 * Mandatory guardrails:
 * 1. Links strictly to official HTTPS `.gov.in` / `.nic.in` authority portals.
 * 2. Clearly distinguishes Registration (Sec. 29A RP Act 1951), Recognition &
 *    Symbol Allotment (Election Symbols Order 1968), Audited Annual Accounts,
 *    Contribution Reports (Sec. 29C / Form 24A), and Election Expenditure Statements.
 * 3. Displays Financial Year and Publication Date for every document record.
 * 4. Strictly neutral: NEVER creates political preference profiles, voter
 *    affinity tags, partisan scores, or party rankings.
 * 5. Privacy-by-default: strips/blocks prohibited PII and profiling fields.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3348_METADATA = Object.freeze({
  issueNumber: 3348,
  title: 'Political Party Registration and Public Financial Disclosure Reference',
  domain: 'elections-public-disclosure-reference',
  statutoryBasis:
    'Representation of the People Act, 1951 (Sections 29A, 29B, 29C); Conduct of Elections Rules, 1961 (Rule 85B / Form 24A); Election Symbols (Reservation and Allotment) Order, 1968; Income-tax Act, 1961 (Section 13A); Companies Act, 2013 (Section 182); Constitution of India Articles 243K, 243ZA & 324; Right to Information Act, 2005',
  lastVerified: '2026-12-17',
  createsPoliticalPreferenceProfiles: false,
  createsPartisanRankings: false,
  collectsSensitivePII: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const NON_PARTISAN_DISCLAIMER =
  'NEUTRAL PUBLIC RECORD REFERENCE ONLY: This tool helps citizens locate official statutory records and understand disclosure rules. It does not endorse, rate, score, or rank any political party, nor does it infer or store political preferences.';

export const PRIVACY_AND_NON_PROFILING_NOTICE =
  'No Profiling & PII Minimization: Do not enter personal voter preferences, political affinity, Aadhaar, PAN, phone numbers, email addresses, bank/IFSC details, passwords, or OTPs. No political preference profile or partisan ranking is generated or retained.';

export const RECORD_TYPES = Object.freeze({
  REGISTRATION: 'registration',
  RECOGNITION: 'recognition',
  AUDITED_ACCOUNTS: 'audited_accounts',
  CONTRIBUTION_REPORT: 'contribution_report',
  ELECTION_EXPENDITURE: 'election_expenditure',
});

export const PARTY_STATUS_CATEGORIES = Object.freeze({
  NATIONAL_RECOGNISED: 'national_recognised',
  STATE_RECOGNISED: 'state_recognised',
  RUPP: 'registered_unrecognised',
});

export const AUTHORITY_IDS = Object.freeze({
  ECI: 'eci',
  ECI_IEMS: 'eci_iems',
  CEO_STATE: 'ceo_state',
  SEC_LOCAL_BODIES: 'sec_local_bodies',
  INCOME_TAX_CBDT: 'income_tax_cbdt',
  MCA: 'mca',
  RTI_PORTAL: 'rti_portal',
});

export const PROHIBITED_PII_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'password',
  'biometric',
  'bankAccount',
  'medicalDiagnosis',
  'otp',
  'ifsc',
  'phone',
  'email',
]);

export const PROHIBITED_PROFILING_FIELDS = Object.freeze([
  'politicalPreference',
  'preferredParty',
  'voterAffinity',
  'partisanScore',
  'partisanRank',
  'transparencyRank',
  'transparencyScore',
  'ideology',
  'votingHistory',
  'endorsement',
]);

/**
 * Competent authorities maintaining political party registration, recognition,
 * financial disclosure, or statutory inspection records in India.
 */
export const COMPETENT_AUTHORITIES = Object.freeze([
  Object.freeze({
    id: 'eci-party-registration-portal',
    authorityId: AUTHORITY_IDS.ECI,
    name: 'Election Commission of India (ECI) — Political Parties & Registration',
    jurisdiction: 'National (Parliamentary & State Assembly Elections)',
    url: 'https://www.eci.gov.in',
    recordTypesCovered: [
      RECORD_TYPES.REGISTRATION,
      RECORD_TYPES.RECOGNITION,
      RECORD_TYPES.AUDITED_ACCOUNTS,
      RECORD_TYPES.CONTRIBUTION_REPORT,
      RECORD_TYPES.ELECTION_EXPENDITURE,
    ],
    covers:
      'Official repository for Section 29A party registration lists, National/State recognition & symbol orders (1968 Symbols Order), Annual Audit Reports, Form 24A Contribution Reports, and Election Expenditure Statements.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-iems-portal',
    authorityId: AUTHORITY_IDS.ECI_IEMS,
    name: 'ECI Integrated Election Expenditure Monitoring System (IEMS)',
    jurisdiction: 'National & State/UT',
    url: 'https://iems.eci.gov.in',
    recordTypesCovered: [
      RECORD_TYPES.AUDITED_ACCOUNTS,
      RECORD_TYPES.CONTRIBUTION_REPORT,
      RECORD_TYPES.ELECTION_EXPENDITURE,
    ],
    covers:
      'Official ECI digital filing portal for political parties to submit Contribution Reports (Form 24A), Annual Audited Accounts, and Election Expenditure Statements.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-delhi-portal',
    authorityId: AUTHORITY_IDS.CEO_STATE,
    name: 'Chief Electoral Officer (CEO), NCT of Delhi',
    jurisdiction: 'Delhi (State/UT Level Disclosures)',
    url: 'https://ceodelhi.gov.in',
    recordTypesCovered: [
      RECORD_TYPES.AUDITED_ACCOUNTS,
      RECORD_TYPES.CONTRIBUTION_REPORT,
      RECORD_TYPES.ELECTION_EXPENDITURE,
    ],
    covers:
      'State/UT CEO portal publishing disclosures for Registered Unrecognised Political Parties (RUPPs) headquartered in the jurisdiction and state election expenditure records.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-maharashtra-portal',
    authorityId: AUTHORITY_IDS.CEO_STATE,
    name: 'Chief Electoral Officer (CEO), Maharashtra',
    jurisdiction: 'Maharashtra (State Level Disclosures)',
    url: 'https://ceo.maharashtra.gov.in',
    recordTypesCovered: [
      RECORD_TYPES.AUDITED_ACCOUNTS,
      RECORD_TYPES.CONTRIBUTION_REPORT,
      RECORD_TYPES.ELECTION_EXPENDITURE,
    ],
    covers:
      'State CEO portal publishing RUPP annual audit reports, Form 24A contribution reports, and assembly/parliamentary election disclosures for the state.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'sec-maharashtra-portal',
    authorityId: AUTHORITY_IDS.SEC_LOCAL_BODIES,
    name: 'State Election Commission (SEC), Maharashtra — Local Body Elections',
    jurisdiction: 'Municipal & Panchayat Elections (Articles 243K & 243ZA)',
    url: 'https://mahasec.maharashtra.gov.in',
    recordTypesCovered: [RECORD_TYPES.RECOGNITION],
    covers:
      'Separate constitutional authority for Panchayat and Municipal elections; governs local-body symbol rules independently of ECI Section 29A registration.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'incometax-cbdt-portal',
    authorityId: AUTHORITY_IDS.INCOME_TAX_CBDT,
    name: 'Income Tax Department (CBDT) — Section 13A & Electoral Trusts Rules',
    jurisdiction: 'National Tax Compliance',
    url: 'https://www.incometax.gov.in',
    recordTypesCovered: [RECORD_TYPES.AUDITED_ACCOUNTS, RECORD_TYPES.CONTRIBUTION_REPORT],
    covers:
      'Administers Income-tax Act Section 13A tax exemption conditions (linked to timely Sec. 29C Form 24A filing) and Electoral Trusts Scheme, 2013 statutory rules.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mca-corporate-disclosures',
    authorityId: AUTHORITY_IDS.MCA,
    name: 'Ministry of Corporate Affairs (MCA) — Section 182 Corporate Disclosures',
    jurisdiction: 'National Corporate Filings',
    url: 'https://www.mca.gov.in',
    recordTypesCovered: [RECORD_TYPES.CONTRIBUTION_REPORT],
    covers:
      'Maintains statutory company financial filings where non-government companies disclose political contributions made under Section 182 of the Companies Act, 2013.',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'rti-online-central',
    authorityId: AUTHORITY_IDS.RTI_PORTAL,
    name: 'RTI Online Portal (Central Public Authorities)',
    jurisdiction: 'National Statutory Information Requests',
    url: 'https://rtionline.gov.in',
    recordTypesCovered: [
      RECORD_TYPES.REGISTRATION,
      RECORD_TYPES.RECOGNITION,
      RECORD_TYPES.AUDITED_ACCOUNTS,
      RECORD_TYPES.CONTRIBUTION_REPORT,
    ],
    covers:
      'Channel to request inspection or copies of public records held by ECI or other central public authorities where records are not proactively uploaded (subject to RTI Act Section 8 exemptions).',
    isOfficial: true,
    lastVerified: '2026-12-17',
  }),
]);

/**
 * Detailed distinction between registration, recognition, audited accounts,
 * contribution reports, and election expenditure statements.
 */
export const RECORD_TYPE_DISTINCTIONS = Object.freeze({
  [RECORD_TYPES.REGISTRATION]: Object.freeze({
    id: RECORD_TYPES.REGISTRATION,
    title: 'Political Party Registration',
    legalBasis: 'Section 29A, Representation of the People Act, 1951',
    competentAuthority: 'Election Commission of India (ECI)',
    purpose:
      'Registers an association of Indian citizens as a political party, placing it on the official ECI register (initially as a Registered Unrecognised Political Party — RUPP).',
    whatItEstablishes: [
      'Official registered party name, headquarters address, office-bearers, and date of registration.',
      'Eligibility to contest Parliamentary/Assembly elections as a registered party and to receive voluntary contributions under Section 29B.',
    ],
    whatItDoesNotMean: [
      'Registration alone does NOT grant National or State party recognition or a permanent reserved election symbol.',
      'Registration with ECI does NOT mean automatic symbol reservation in local Panchayat or Municipal elections (governed by State Election Commissions).',
    ],
    requiresFinancialYear: false,
    expectedFrequency: 'One-time registration with periodic office-bearer / address updates',
  }),
  [RECORD_TYPES.RECOGNITION]: Object.freeze({
    id: RECORD_TYPES.RECOGNITION,
    title: 'Party Recognition & Symbol Allotment',
    legalBasis: 'Election Symbols (Reservation and Allotment) Order, 1968',
    competentAuthority: 'Election Commission of India (ECI) for Parliament/Assemblies; State Election Commissions (SECs) for local bodies',
    purpose:
      'Classifies a registered party as a Recognised National Party or Recognised State Party when it meets objective seat-share and vote-share thresholds.',
    whatItEstablishes: [
      'Whether a party is National, State-recognised (with listed states), or an RUPP.',
      'Exclusive allotment of a reserved symbol (or temporary common-symbol concession for eligible RUPPs under Paragraph 10/10B).',
    ],
    whatItDoesNotMean: [
      'Lack of recognition (RUPP status) does not mean the party is unregistered or illegal.',
      'Recognition is an electoral-performance threshold status, not an endorsement or quality ranking.',
    ],
    requiresFinancialYear: false,
    expectedFrequency: 'Reviewed after Lok Sabha and State Legislative Assembly elections',
  }),
  [RECORD_TYPES.AUDITED_ACCOUNTS]: Object.freeze({
    id: RECORD_TYPES.AUDITED_ACCOUNTS,
    title: 'Annual Audited Accounts (Audit Report)',
    legalBasis: 'ECI Transparency Guidelines & Income-tax Act, 1961 (Section 13A)',
    competentAuthority: 'ECI (National/State parties) & State CEOs (RUPPs); Income Tax Dept. for tax compliance',
    purpose:
      'Provides Chartered Accountant-certified annual financial statements covering a party’s total receipts, payments, income, expenditure, assets, and liabilities for a financial year.',
    whatItEstablishes: [
      'Balance Sheet, Income & Expenditure Account, Receipts & Payments Account, and Independent Auditor’s Report for a stated Financial Year.',
      'Aggregate categories of income (voluntary contributions, grants, membership fees, bank interest) and overall expenditure.',
    ],
    whatItDoesNotMean: [
      'Does NOT itemize every individual donor or list contributions of ₹20,000 or less by donor name.',
      'Does NOT replace Form 24A contribution reports or election-specific expenditure statements.',
    ],
    requiresFinancialYear: true,
    expectedFrequency: 'Annual (one report per Financial Year, April–March)',
  }),
  [RECORD_TYPES.CONTRIBUTION_REPORT]: Object.freeze({
    id: RECORD_TYPES.CONTRIBUTION_REPORT,
    title: 'Annual Contribution Report (Form 24A)',
    legalBasis: 'Section 29C, RP Act 1951 & Rule 85B, Conduct of Elections Rules 1961',
    competentAuthority: 'ECI (via IEMS / ECI Portal) & State CEOs for RUPPs; linked to CBDT Section 13A tax exemption',
    purpose:
      'Discloses voluntary contributions received by a registered party in excess of ₹20,000 from any person or company (other than a government company) during a financial year.',
    whatItEstablishes: [
      'Donor name, address, payment mode, amount, and date for each reportable contribution above ₹20,000 (including donations routed via Electoral Trusts).',
      'Statutory prerequisite to retain income tax exemption under Section 13A of the Income-tax Act, 1961.',
    ],
    whatItDoesNotMean: [
      'Does NOT list individual donations of ₹20,000 or below (only donations above ₹20,000 are itemized under Section 29C).',
      'A missing upload on a public portal is not conclusive proof of zero donations; check filing status or State CEO archives.',
    ],
    requiresFinancialYear: true,
    expectedFrequency: 'Annual (submitted before Income-tax return due date for the Financial Year)',
  }),
  [RECORD_TYPES.ELECTION_EXPENDITURE]: Object.freeze({
    id: RECORD_TYPES.ELECTION_EXPENDITURE,
    title: 'Party Election Expenditure Statement',
    legalBasis: 'ECI Transparency Instructions & Supreme Court Directives (Common Cause)',
    competentAuthority: 'ECI & State CEOs',
    purpose:
      'Reports money spent by the political party itself (star campaigners, media, rallies, party publicity) for a specific General or State Assembly election.',
    whatItEstablishes: [
      'Election-specific spending by the party organization (filed within 75 days after Assembly elections or 90 days after Lok Sabha elections).',
    ],
    whatItDoesNotMean: [
      'Distinct from Annual Audited Accounts (which cover the full April–March financial year) and distinct from individual candidate election expenditure / Form 26 affidavits.',
    ],
    requiresFinancialYear: true,
    expectedFrequency: 'Per General / State Assembly Election cycle',
  }),
});

/**
 * Clear, structured summary of what IS and IS NOT publicly disclosed.
 */
export const DISCLOSURE_SCOPE_EXPLAINER = Object.freeze({
  publiclyDisclosed: Object.freeze([
    Object.freeze({
      item: 'Section 29A Registration List & Status',
      where: 'ECI Political Parties Portal (eci.gov.in)',
      details:
        'Party name, registration status (National, State, or RUPP), registered address, and official symbol allotment or recognition orders.',
    }),
    Object.freeze({
      item: 'Contributions Above ₹20,000 (Form 24A)',
      where: 'ECI Portal / IEMS / State CEO Portals',
      details:
        'Donor name, address, payment mode, and amount for voluntary contributions exceeding ₹20,000 in a financial year, including Electoral Trust contributions.',
    }),
    Object.freeze({
      item: 'Annual Audited Accounts',
      where: 'ECI Portal / IEMS / State CEO Portals',
      details:
        'Chartered Accountant-audited Balance Sheet, Income & Expenditure Account, and Receipts & Payments Account showing aggregate totals by Financial Year.',
    }),
    Object.freeze({
      item: 'Party Election Expenditure Statements',
      where: 'ECI Portal / IEMS',
      details:
        'Aggregate and category-wise election expenditure incurred by political parties for specific Lok Sabha or State Assembly elections.',
    }),
    Object.freeze({
      item: 'Corporate Political Contributions (Company Side)',
      where: 'Ministry of Corporate Affairs (mca.gov.in)',
      details:
        'Disclosures in corporate Profit & Loss / financial statements under Section 182 of the Companies Act, 2013.',
    }),
    Object.freeze({
      item: 'Historical Electoral Bond Disclosures',
      where: 'ECI Portal (eci.gov.in)',
      details:
        'Historical purchase and encashment records published by ECI pursuant to the Supreme Court of India judgment (2024).',
    }),
  ]),
  notPubliclyDisclosed: Object.freeze([
    Object.freeze({
      item: 'Itemized Donors Contributing ₹20,000 or Less',
      reason: 'Section 29C(1) RP Act 1951 reporting threshold',
      details:
        'Form 24A requires itemization only for contributions exceeding ₹20,000. Smaller donations appear only within aggregate totals in audited accounts.',
    }),
    Object.freeze({
      item: 'Complete Income Tax Returns (ITRs) of Political Parties',
      reason: 'Confidential tax assessment records',
      details:
        'While parties file ITRs with the Income Tax Department to claim Section 13A exemption, full tax returns are not published on ECI portals.',
    }),
    Object.freeze({
      item: 'Real-Time Donor Ledgers & Internal Bank Statements',
      reason: 'Periodic statutory reporting model',
      details:
        'Public disclosures are periodic (annual or post-election) after statutory deadlines and portal publication, not live transaction feeds.',
    }),
    Object.freeze({
      item: 'Personal PAN / Sensitive Identity Fields (Where Redacted)',
      reason: 'Personal data minimization on public PDFs',
      details:
        'Official portals may redact sensitive personal tax identifiers from public scans while retaining donor names and amounts.',
    }),
    Object.freeze({
      item: 'Internal Party Membership Registers & Local-Body Symbol Parity',
      reason: 'Internal organizational records / SEC jurisdiction',
      details:
        'ECI does not publish internal membership rosters, and ECI symbol recognition does not automatically govern municipal/panchayat polls run by SECs.',
    }),
  ]),
});

/**
 * Neutral illustrative reference catalog showing how official records map to
 * record types, authorities, financial years, and publication dates.
 * Entries are neutral reference slots only (never partisan rankings or profiles).
 */
export const SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS = Object.freeze([
  Object.freeze({
    id: 'ref-eci-reg-order-2024',
    partyLabel: 'Illustrative National Party (Reference Template)',
    partyCategory: PARTY_STATUS_CATEGORIES.NATIONAL_RECOGNISED,
    recordType: RECORD_TYPES.REGISTRATION,
    title: 'Section 29A Registration List & Updated Office-Bearer Record',
    authorityId: AUTHORITY_IDS.ECI,
    authorityName: 'Election Commission of India (ECI)',
    officialSourceUrl: 'https://www.eci.gov.in',
    financialYear: 'N/A',
    applicablePeriod: 'Standing Registration Record (Section 29A)',
    publicationDate: '2026-03-15',
    filingDate: '2026-02-20',
    disclosureStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-12-17',
    notes: 'Confirms legal registration under Section 29A; separate from recognition or financial filings.',
  }),
  Object.freeze({
    id: 'ref-eci-recog-order-2024',
    partyLabel: 'Illustrative State Party (Reference Template)',
    partyCategory: PARTY_STATUS_CATEGORIES.STATE_RECOGNISED,
    recordType: RECORD_TYPES.RECOGNITION,
    title: 'Election Symbols Order 1968 — Recognition & Reserved Symbol Notification',
    authorityId: AUTHORITY_IDS.ECI,
    authorityName: 'Election Commission of India (ECI)',
    officialSourceUrl: 'https://www.eci.gov.in',
    financialYear: 'N/A',
    applicablePeriod: 'Post-Election Recognition Review',
    publicationDate: '2026-06-28',
    filingDate: null,
    disclosureStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-12-17',
    notes: 'Determines National/State recognition and reserved symbol for Parliamentary/Assembly polls.',
  }),
  Object.freeze({
    id: 'ref-eci-audit-fy2425',
    partyLabel: 'Illustrative National Party (Reference Template)',
    partyCategory: PARTY_STATUS_CATEGORIES.NATIONAL_RECOGNISED,
    recordType: RECORD_TYPES.AUDITED_ACCOUNTS,
    title: 'Annual Audited Accounts (Balance Sheet & Income-Expenditure)',
    authorityId: AUTHORITY_IDS.ECI_IEMS,
    authorityName: 'ECI Integrated Election Expenditure Monitoring System (IEMS)',
    officialSourceUrl: 'https://iems.eci.gov.in',
    financialYear: '2024-25',
    applicablePeriod: 'FY 2024-25 (01 Apr 2024 – 31 Mar 2025)',
    publicationDate: '2025-11-18',
    filingDate: '2025-10-30',
    disclosureStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-12-17',
    notes: 'Shows aggregate receipts, payments, assets, and liabilities; does not itemize donors <= ₹20,000.',
  }),
  Object.freeze({
    id: 'ref-eci-form24a-fy2425',
    partyLabel: 'Illustrative National Party (Reference Template)',
    partyCategory: PARTY_STATUS_CATEGORIES.NATIONAL_RECOGNISED,
    recordType: RECORD_TYPES.CONTRIBUTION_REPORT,
    title: 'Form 24A Annual Contribution Report (Section 29C, Above ₹20,000)',
    authorityId: AUTHORITY_IDS.ECI_IEMS,
    authorityName: 'ECI Integrated Election Expenditure Monitoring System (IEMS)',
    officialSourceUrl: 'https://iems.eci.gov.in',
    financialYear: '2024-25',
    applicablePeriod: 'FY 2024-25 (01 Apr 2024 – 31 Mar 2025)',
    publicationDate: '2025-11-24',
    filingDate: '2025-10-29',
    disclosureStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-12-17',
    notes: 'Itemizes voluntary contributions exceeding ₹20,000; required for Section 13A tax exemption.',
  }),
  Object.freeze({
    id: 'ref-ceo-rupp-audit-fy2425',
    partyLabel: 'Illustrative RUPP (Reference Template)',
    partyCategory: PARTY_STATUS_CATEGORIES.RUPP,
    recordType: RECORD_TYPES.AUDITED_ACCOUNTS,
    title: 'RUPP Annual Audit Report (State CEO Archive)',
    authorityId: AUTHORITY_IDS.CEO_STATE,
    authorityName: 'Chief Electoral Officer (CEO), NCT of Delhi',
    officialSourceUrl: 'https://ceodelhi.gov.in',
    financialYear: '2024-25',
    applicablePeriod: 'FY 2024-25 (01 Apr 2024 – 31 Mar 2025)',
    publicationDate: '2025-12-10',
    filingDate: '2025-11-12',
    disclosureStatus: 'PUBLISHED',
    lastVerifiedAt: '2026-12-17',
    notes: 'RUPP financial disclosures are frequently archived on the respective State/UT CEO portal.',
  }),
]);

/**
 * Validates that a URL is a strict HTTPS official `.gov.in` or `.nic.in` portal.
 */
export function validateOfficialSourceUrl(url) {
  if (typeof url !== 'string' || !url.trim()) {
    return { valid: false, reason: 'Official source URL is required.' };
  }
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Official source URL must use https://.' };
    }
    if (!/^[a-z0-9.-]+\.(gov|nic)\.in$/i.test(parsed.hostname)) {
      return { valid: false, reason: 'Official source URL must belong to a .gov.in or .nic.in domain.' };
    }
    return { valid: true, url: parsed.toString() };
  } catch {
    return { valid: false, reason: 'Official source URL is malformed.' };
  }
}

/**
 * Checks strict calendar validity for YYYY-MM-DD dates (rejects e.g. 2026-02-30).
 */
export function isValidCalendarDate(isoDate) {
  if (typeof isoDate !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() + 1 === month &&
    dt.getUTCDate() === day
  );
}

/**
 * Validates Indian Financial Year strings in `YYYY-YY` format (e.g. `2024-25`),
 * or `'N/A'` when permitted for non-annual standing registration/recognition orders.
 */
export function validateFinancialYear(financialYear, { allowStandingNA = false } = {}) {
  if (typeof financialYear !== 'string' || !financialYear.trim()) {
    return { valid: false, reason: 'financialYear is required (e.g. 2024-25).' };
  }
  const trimmed = financialYear.trim();
  if (allowStandingNA && trimmed.toUpperCase() === 'N/A') {
    return { valid: true, normalized: 'N/A', isStanding: true };
  }
  const match = /^(\d{4})-(\d{2})$/.exec(trimmed);
  if (!match) {
    return { valid: false, reason: 'financialYear must follow YYYY-YY format (e.g. 2024-25).' };
  }
  const startYear = Number(match[1]);
  const endSuffix = Number(match[2]);
  const expectedSuffix = (startYear + 1) % 100;
  if (endSuffix !== expectedSuffix) {
    return {
      valid: false,
      reason: `financialYear end suffix must be ${String(expectedSuffix).padStart(2, '0')} for start year ${startYear}.`,
    };
  }
  return { valid: true, normalized: trimmed, isStanding: false };
}

/**
 * Checks whether an official authority link verification date is within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerifiedAt, referenceDate = new Date()) {
  if (!isValidCalendarDate(lastVerifiedAt)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }
  const verifiedMs = Date.parse(`${lastVerifiedAt.trim()}T00:00:00Z`);
  const ageDays = Math.max(
    0,
    Math.floor((referenceDate.getTime() - verifiedMs) / (1000 * 60 * 60 * 24))
  );
  return {
    fresh: ageDays <= MAX_SOURCE_AGE_DAYS,
    ageDays,
    status: ageDays <= MAX_SOURCE_AGE_DAYS ? 'FRESH' : 'STALE',
  };
}

/**
 * Guardrail enforcing Issue #3348 non-profiling & non-ranking rules plus PII minimization.
 * Rejects/strips political preference profiles, partisan rankings, and sensitive PII.
 */
export function enforceNeutralityAndPrivacy(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Payload must be a non-null object.');
  }

  const sanitized = {};
  const blockedProfilingFields = [];
  const redactedPiiFields = [];

  for (const [key, value] of Object.entries(payload)) {
    const normalized = key.toLowerCase();
    if (PROHIBITED_PROFILING_FIELDS.some((f) => normalized.includes(f.toLowerCase()))) {
      blockedProfilingFields.push(key);
    } else if (PROHIBITED_PII_FIELDS.some((f) => normalized.includes(f.toLowerCase()))) {
      redactedPiiFields.push(key);
    } else if (typeof value === 'string') {
      sanitized[key] = value.trim();
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    blockedProfilingFields,
    redactedPiiFields,
    neutralityViolationAttempted: blockedProfilingFields.length > 0,
    createsPoliticalPreferenceProfiles: false,
    createsPartisanRankings: false,
  };
}

/**
 * Returns competent authority portals filtered optionally by recordType or authorityId.
 */
export function getCompetentAuthorityRecords({
  recordType = null,
  authorityId = null,
  referenceDate = new Date(),
} = {}) {
  return COMPETENT_AUTHORITIES.filter((auth) => {
    if (authorityId && auth.authorityId !== authorityId) return false;
    if (recordType && !auth.recordTypesCovered.includes(recordType)) return false;
    return true;
  }).map((auth) => ({
    ...auth,
    freshness: evaluateSourceFreshness(auth.lastVerified, referenceDate),
  }));
}

/**
 * Explains and distinguishes registration, recognition, audited accounts,
 * contribution reports, and election expenditure statements.
 */
export function distinguishDisclosureRecordTypes(recordType = null) {
  if (recordType) {
    const detail = RECORD_TYPE_DISTINCTIONS[recordType];
    if (!detail) {
      throw new Error(`Unsupported recordType: ${recordType}`);
    }
    return detail;
  }

  return {
    recordTypes: Object.values(RECORD_TYPE_DISTINCTIONS),
    keyDistinctions: [
      'Registration (Sec. 29A) gives legal existence as a political party, whereas Recognition (1968 Symbols Order) grants National/State status and a reserved symbol.',
      'Annual Audited Accounts report aggregate yearly finances (Apr–Mar), whereas Contribution Reports (Form 24A / Sec. 29C) itemize individual donations above ₹20,000.',
      'Party Election Expenditure Statements cover campaign spending for a specific election, distinct from both annual accounts and candidate-level Form 26 affidavits.',
    ],
  };
}

/**
 * Returns clear explanation of what IS and IS NOT publicly disclosed.
 */
export function getDisclosureScopeExplanation() {
  return {
    issueNumber: ISSUE_3348_METADATA.issueNumber,
    nonPartisanDisclaimer: NON_PARTISAN_DISCLAIMER,
    publiclyDisclosed: DISCLOSURE_SCOPE_EXPLAINER.publiclyDisclosed,
    notPubliclyDisclosed: DISCLOSURE_SCOPE_EXPLAINER.notPubliclyDisclosed,
  };
}

/**
 * Validates and normalizes an official document reference entry, ensuring
 * recordType distinction, verified `.gov.in`/`.nic.in` source URL, financialYear,
 * and publicationDate are explicitly captured and displayed.
 */
export function createDocumentReferenceRecord(input = {}) {
  const guardrail = enforceNeutralityAndPrivacy(input);
  if (guardrail.neutralityViolationAttempted) {
    throw new Error(
      `Prohibited political profiling or partisan ranking fields are not allowed: ${guardrail.blockedProfilingFields.join(', ')}`
    );
  }

  const data = guardrail.sanitized;
  const errors = [];

  if (!data.title || typeof data.title !== 'string') {
    errors.push('title is required.');
  }
  const typeMeta = RECORD_TYPE_DISTINCTIONS[data.recordType];
  if (!typeMeta) {
    errors.push(`recordType must be one of: ${Object.values(RECORD_TYPES).join(', ')}.`);
  }

  const urlCheck = validateOfficialSourceUrl(data.officialSourceUrl);
  if (!urlCheck.valid) {
    errors.push(urlCheck.reason);
  }

  const fyCheck = validateFinancialYear(data.financialYear, {
    allowStandingNA: Boolean(typeMeta && !typeMeta.requiresFinancialYear),
  });
  if (!fyCheck.valid) {
    errors.push(fyCheck.reason);
  }

  const isPublished = data.disclosureStatus !== 'AWAITING_PUBLICATION';
  if (isPublished) {
    if (!isValidCalendarDate(data.publicationDate)) {
      errors.push('publicationDate must be a valid YYYY-MM-DD calendar date for published documents.');
    }
  } else if (data.publicationDate && !isValidCalendarDate(data.publicationDate)) {
    errors.push('publicationDate, when provided, must be a valid YYYY-MM-DD calendar date.');
  }

  if (data.filingDate && !isValidCalendarDate(data.filingDate)) {
    errors.push('filingDate, when provided, must be a valid YYYY-MM-DD calendar date.');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      redactedPiiFields: guardrail.redactedPiiFields,
      record: null,
    };
  }

  const record = Object.freeze({
    id: data.id || `doc-${data.recordType}-${fyCheck.normalized}`,
    partyLabel: data.partyLabel || 'Registered Political Party Record',
    partyCategory: data.partyCategory || PARTY_STATUS_CATEGORIES.RUPP,
    recordType: data.recordType,
    recordTypeLabel: typeMeta.title,
    title: data.title,
    authorityId: data.authorityId || AUTHORITY_IDS.ECI,
    authorityName: data.authorityName || 'Election Commission of India (ECI)',
    officialSourceUrl: urlCheck.url,
    financialYear: fyCheck.normalized,
    applicablePeriod:
      data.applicablePeriod ||
      (fyCheck.isStanding ? 'Standing Statutory Record' : `FY ${fyCheck.normalized}`),
    publicationDate: data.publicationDate || null,
    publicationDateDisplay: data.publicationDate || 'Not published yet',
    filingDate: data.filingDate || null,
    disclosureStatus: isPublished ? 'PUBLISHED' : 'AWAITING_PUBLICATION',
    lastVerifiedAt: isValidCalendarDate(data.lastVerifiedAt)
      ? data.lastVerifiedAt
      : ISSUE_3348_METADATA.lastVerified,
    notes: data.notes || '',
  });

  return {
    valid: true,
    errors: [],
    redactedPiiFields: guardrail.redactedPiiFields,
    record,
  };
}

/**
 * Formats a single document record for display with explicit Financial Year
 * and Publication Date fields and non-partisan metadata.
 */
export function formatDocumentReferenceDisplay(doc) {
  if (!doc || typeof doc !== 'object') {
    throw new Error('Document record must be an object.');
  }
  const typeMeta = RECORD_TYPE_DISTINCTIONS[doc.recordType];
  return {
    id: doc.id,
    title: doc.title,
    partyLabel: doc.partyLabel,
    recordType: doc.recordType,
    recordTypeLabel: typeMeta ? typeMeta.title : doc.recordTypeLabel || doc.recordType,
    authorityName: doc.authorityName,
    officialSourceUrl: doc.officialSourceUrl,
    financialYear: doc.financialYear || 'N/A',
    publicationDate: doc.publicationDate || 'Not published yet',
    filingDate: doc.filingDate || 'Not specified',
    disclosureStatus: doc.disclosureStatus || 'PUBLISHED',
    notes: doc.notes || '',
  };
}

/**
 * Filters and neutrally orders document reference records (chronologically by
 * publicationDate / financialYear, never by partisan rank or donation volume).
 */
export function listDocumentReferences(
  records = SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS,
  { recordType = null, financialYear = null, authorityId = null } = {}
) {
  const filtered = (Array.isArray(records) ? records : []).filter((doc) => {
    if (recordType && doc.recordType !== recordType) return false;
    if (financialYear && doc.financialYear !== financialYear) return false;
    if (authorityId && doc.authorityId !== authorityId) return false;
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    const pubA = a.publicationDate || '';
    const pubB = b.publicationDate || '';
    if (pubA !== pubB) return pubB.localeCompare(pubA);
    return String(a.id || '').localeCompare(String(b.id || ''));
  });

  return {
    nonPartisanDisclaimer: NON_PARTISAN_DISCLAIMER,
    totalCount: sorted.length,
    documents: sorted.map(formatDocumentReferenceDisplay),
  };
}

function csvSafeCell(value) {
  const str = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${neutralized.replace(/"/g, '""')}"`;
}

/**
 * Exports neutral document references as privacy-safe JSON.
 */
export function exportDocumentReferencesJson(records = SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS) {
  const listing = listDocumentReferences(records);
  return JSON.stringify(
    {
      issueNumber: ISSUE_3348_METADATA.issueNumber,
      exportedAt: ISSUE_3348_METADATA.lastVerified,
      nonPartisanDisclaimer: NON_PARTISAN_DISCLAIMER,
      createsPoliticalPreferenceProfiles: false,
      createsPartisanRankings: false,
      totalCount: listing.totalCount,
      documents: listing.documents,
    },
    null,
    2
  );
}

/**
 * Exports neutral document references as formula-injection-safe CSV with
 * explicit Financial Year and Publication Date columns.
 */
export function exportDocumentReferencesCsv(records = SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS) {
  const listing = listDocumentReferences(records);
  const headers = [
    'Document ID',
    'Record Type',
    'Title',
    'Party Category / Label',
    'Competent Authority',
    'Financial Year',
    'Publication Date',
    'Filing Date',
    'Official Source URL',
  ];

  const rows = listing.documents.map((doc) =>
    [
      doc.id,
      doc.recordTypeLabel,
      doc.title,
      doc.partyLabel,
      doc.authorityName,
      doc.financialYear,
      doc.publicationDate,
      doc.filingDate,
      doc.officialSourceUrl,
    ]
      .map(csvSafeCell)
      .join(',')
  );

  return [headers.map(csvSafeCell).join(','), ...rows].join('\n');
}

/**
 * Generates an XSS-safe printable HTML reference packet showing authority links,
 * record-type distinctions, what is/is not disclosed, and Financial Year +
 * Publication Date for each document.
 */
export function buildPrintablePartyDisclosureReferenceHtml(
  records = SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS
) {
  const listing = listDocumentReferences(records);
  const scope = getDisclosureScopeExplanation();
  const distinctions = distinguishDisclosureRecordTypes();

  const docRowsHtml = listing.documents.length
    ? listing.documents
        .map(
          (doc) => `<tr>
  <td>${escapeHtml(doc.recordTypeLabel)}</td>
  <td>${escapeHtml(doc.title)}</td>
  <td>${escapeHtml(doc.financialYear)}</td>
  <td>${escapeHtml(doc.publicationDate)}</td>
  <td>${escapeHtml(doc.authorityName)}</td>
  <td>${escapeHtml(doc.officialSourceUrl)}</td>
</tr>`
        )
        .join('')
    : '<tr><td colspan="6">No document references selected.</td></tr>';

  const authorityListHtml = COMPETENT_AUTHORITIES.map(
    (auth) =>
      `<li><strong>${escapeHtml(auth.name)}</strong> — ${escapeHtml(auth.url)} (${escapeHtml(
        auth.jurisdiction
      )})</li>`
  ).join('');

  const distinctionListHtml = distinctions.recordTypes
    .map(
      (rt) =>
        `<li><strong>${escapeHtml(rt.title)}</strong> (${escapeHtml(
          rt.legalBasis
        )}): ${escapeHtml(rt.purpose)}</li>`
    )
    .join('');

  const disclosedHtml = scope.publiclyDisclosed
    .map((item) => `<li><strong>${escapeHtml(item.item)}:</strong> ${escapeHtml(item.details)}</li>`)
    .join('');

  const notDisclosedHtml = scope.notPubliclyDisclosed
    .map(
      (item) => `<li><strong>${escapeHtml(item.item)}:</strong> ${escapeHtml(item.details)}</li>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(ISSUE_3348_METADATA.title)}</title>
  <style>
    body { font-family: system-ui, sans-serif; line-height: 1.5; max-width: 960px; margin: 24px auto; padding: 0 16px; color: #0f172a; }
    .notice { border: 1px solid #0284c7; background: #f0f9ff; padding: 12px; margin: 12px 0; border-radius: 6px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; font-size: 14px; }
    th { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3348_METADATA.title)}</h1>
  <div class="notice">
    <strong>Neutrality &amp; Non-Profiling Notice:</strong> ${escapeHtml(NON_PARTISAN_DISCLAIMER)}
  </div>
  <div class="notice">
    <strong>Privacy Notice:</strong> ${escapeHtml(PRIVACY_AND_NON_PROFILING_NOTICE)}
  </div>

  <h2>Official Record Types Distinguished</h2>
  <ul>${distinctionListHtml}</ul>

  <h2>What Is vs. Is Not Publicly Disclosed</h2>
  <h3>Publicly Disclosed</h3>
  <ul>${disclosedHtml}</ul>
  <h3>Not Publicly Disclosed</h3>
  <ul>${notDisclosedHtml}</ul>

  <h2>Document Reference Index (Financial Year &amp; Publication Date)</h2>
  <table>
    <thead>
      <tr>
        <th>Record Type</th>
        <th>Document Title</th>
        <th>Financial Year</th>
        <th>Publication Date</th>
        <th>Authority</th>
        <th>Official Source</th>
      </tr>
    </thead>
    <tbody>
      ${docRowsHtml}
    </tbody>
  </table>

  <h2>Official Competent Authority Portals</h2>
  <ul>${authorityListHtml}</ul>
</body>
</html>`;
}

/**
 * Returns the complete neutral overview payload for Issue #3348.
 */
export function getPoliticalPartyDisclosureOverview({
  recordType = null,
  financialYear = null,
} = {}) {
  return {
    metadata: ISSUE_3348_METADATA,
    nonPartisanDisclaimer: NON_PARTISAN_DISCLAIMER,
    privacyAndNonProfilingNotice: PRIVACY_AND_NON_PROFILING_NOTICE,
    authorities: getCompetentAuthorityRecords({ recordType }),
    recordTypeDistinctions: distinguishDisclosureRecordTypes(recordType),
    disclosureScope: getDisclosureScopeExplanation(),
    documents: listDocumentReferences(SAMPLE_OFFICIAL_REFERENCE_DOCUMENTS, {
      recordType,
      financialYear,
    }),
  };
}
