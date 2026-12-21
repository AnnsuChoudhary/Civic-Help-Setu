/**
 * Overseas Indian Tax Residency and Double Taxation (DTAA) Resource Navigator (#3948)
 *
 * Typed schemas, official primary source registry, country-pair and state-procedure
 * fixtures, four-layer rule separation (Indian central rules, Indian state procedures,
 * destination-country law, and private-provider policies), residency-day prompts,
 * income-category & FTC documentation checklists, professional-advice escalation rules,
 * glossary, and timeline templates.
 *
 * BOUNDARIES & GUARDRAILS:
 * - Informational resource navigation only: NEVER calculates tax liability, effective tax
 *   rates, or refunds, and NEVER renders a definitive residency or DTAA eligibility verdict.
 * - Does NOT authenticate with tax portals, collect passwords/OTPs/ID scans, or file
 *   tax returns, Form 10F, Form 67, or TRC applications on the user's behalf.
 * - Uncertain, stale, or conflicting rules are flagged explicitly and actionable reliance
 *   is suppressed rather than inferred or generalised.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-21';
export const DEFAULT_STALE_AFTER_DAYS = 90;
export const HIGH_IMPACT_STALE_AFTER_DAYS = 60;
export const EXPIRING_SOON_WINDOW_DAYS = 14;
export const DEFAULT_RETENTION_DAYS = 30;
export const ALLOWED_RETENTION_DAYS = Object.freeze([7, 30, 90]);
export const MAX_NOTE_LENGTH = 500;
export const MAX_TIMELINE_NOTE_LENGTH = 240;

export const NON_DETERMINATION_NOTICE =
  'Informational Resource Navigator Only: Civic Help Setu does NOT determine your legal tax residency status, calculate tax liability, promise DTAA relief or Foreign Tax Credit acceptance, or file forms/returns on your behalf.';

export const NON_FILING_BOUNDARY_NOTICE =
  'External Actions Stay User-Controlled: Verify statutory rules directly on the linked official portals and complete any filings yourself or with a licensed Chartered Accountant / CPA.';

export const PRIVACY_MINIMISATION_NOTICE =
  'Zero-Credential & Minimised Local Workspace: Never enter PAN, Aadhaar, passport numbers, SSN/ITIN/NI numbers, OTPs, portal passwords, bank account/IFSC details, or identity-document scans. Saved progress is opt-in only.';

export const RULE_LAYERS = Object.freeze({
  INDIAN_CENTRAL_RULES: 'INDIAN_CENTRAL_RULES',
  INDIAN_STATE_PROCEDURES: 'INDIAN_STATE_PROCEDURES',
  DESTINATION_COUNTRY_LAW: 'DESTINATION_COUNTRY_LAW',
  PRIVATE_PROVIDER_POLICIES: 'PRIVATE_PROVIDER_POLICIES',
});

export const RULE_LAYER_LABELS = Object.freeze({
  [RULE_LAYERS.INDIAN_CENTRAL_RULES]: {
    title: 'Indian Central Rules (Union Statutory Law & CBDT)',
    shortTitle: 'Indian Central',
    description:
      'Income-tax Act residency rules, Section 90/90A DTAA relief, Section 91 unilateral relief, Rule 128 FTC (Form 67), and Form 10F/TRC procedures.',
  },
  [RULE_LAYERS.INDIAN_STATE_PROCEDURES]: {
    title: 'Indian State & Municipal Procedures (Ancillary Documentation)',
    shortTitle: 'State Procedures',
    description:
      'State sub-registrar property records, stamp duty/mutation receipts, and state-level attestation or professional tax procedures. Income tax itself is strictly a Central subject.',
  },
  [RULE_LAYERS.DESTINATION_COUNTRY_LAW]: {
    title: 'Destination-Country Tax Law & Treaty Administration',
    shortTitle: 'Destination Law',
    description:
      'Foreign statutory residency tests, destination Tax Residency Certificate (TRC/COR) requests, withholding forms, and domestic return schedules.',
  },
  [RULE_LAYERS.PRIVATE_PROVIDER_POLICIES]: {
    title: 'Private-Provider & Intermediary Policies (Non-Statutory)',
    shortTitle: 'Private Policies',
    description:
      'Employer global-mobility policies, AD-I bank Form 15CA/15CB operational intake, and commercial filing platform terms. These are contractual/operational policies, NOT law.',
  },
});

export const PATHWAY_TYPES = Object.freeze({
  AUTHENTICATION_PATHWAY: 'AUTHENTICATION_PATHWAY',
  FILING_REQUIREMENT: 'FILING_REQUIREMENT',
  PROFESSIONAL_ADVICE: 'PROFESSIONAL_ADVICE',
});

export const PATHWAY_TYPE_LABELS = Object.freeze({
  [PATHWAY_TYPES.AUTHENTICATION_PATHWAY]: {
    label: 'Authentication Pathway',
    boundary:
      'Describes how official government portals authenticate users directly. Never enter portal credentials, OTPs, or e-verify codes inside Civic Help Setu.',
  },
  [PATHWAY_TYPES.FILING_REQUIREMENT]: {
    label: 'Filing / Documentation Requirement',
    boundary:
      'Preparation checklist for official forms and supporting evidence. Civic Help Setu does not submit or validate returns.',
  },
  [PATHWAY_TYPES.PROFESSIONAL_ADVICE]: {
    label: 'Professional Advice Escalation',
    boundary:
      'Situations requiring licensed Chartered Accountant (ICAI), CPA, Enrolled Agent, or cross-border tax counsel review.',
  },
});

export const TAX_CATEGORIES = Object.freeze({
  ALL_CATEGORIES: 'ALL_CATEGORIES',
  RESIDENCY_STATUS_DETERMINATION: 'RESIDENCY_STATUS_DETERMINATION',
  SALARY_EMPLOYMENT_INCOME: 'SALARY_EMPLOYMENT_INCOME',
  BANK_INTEREST_NRO_NRE: 'BANK_INTEREST_NRO_NRE',
  CAPITAL_GAINS_PROPERTY: 'CAPITAL_GAINS_PROPERTY',
  PENSION_SOCIAL_SECURITY: 'PENSION_SOCIAL_SECURITY',
  FOREIGN_TAX_CREDIT_TRC: 'FOREIGN_TAX_CREDIT_TRC',
});

export const FINANCIAL_YEAR_OPTIONS = Object.freeze([
  {
    id: 'FY_2025_26',
    label: 'FY 2025-26 (AY 2026-27 · Income-tax Act, 1961 framework)',
    transitionalFlag: false,
    note: 'Standard Indian financial year running 1 April 2025 to 31 March 2026.',
  },
  {
    id: 'FY_2026_27',
    label: 'FY 2026-27 (Tax Year 2026-27 · Transitional Verification)',
    transitionalFlag: true,
    note: 'Check official CBDT notifications for any updated form numbers or transitional rules applicable to Tax Year 2026-27 before relying on prior-year templates.',
  },
]);

export const INDIA_PRESENCE_BANDS = Object.freeze([
  {
    id: 'UNDER_60',
    label: 'Under 60 days in India during the financial year',
    promptSummary:
      'Lower physical presence band; still review prior-year presence, Indian-source income thresholds, and Section 6(1A) deemed residency conditions where applicable.',
    isUncertain: false,
  },
  {
    id: '60_TO_119',
    label: '60 to 119 days in India during the financial year',
    promptSummary:
      'Check whether leaving India for employment abroad or the 182-day Indian citizen/PIO visit concession applies, and review the 4-year lookback test.',
    isUncertain: true,
  },
  {
    id: '120_TO_181',
    label: '120 to 181 days in India during the financial year',
    promptSummary:
      'Verify Section 6(1) Explanation 1(b) 120-day condition for Indian-source income above statutory thresholds and RNOR classification questions with official CBDT text.',
    isUncertain: true,
  },
  {
    id: '182_OR_MORE',
    label: '182 days or more in India during the financial year',
    promptSummary:
      'Review basic physical presence rules, ROR vs RNOR lookback rules (2-of-10 years resident and 730-day 7-year test), and DTAA Article 4 tie-breaker if also resident abroad.',
    isUncertain: true,
  },
  {
    id: 'UNSURE',
    label: 'Unsure / Travel dates not yet compiled',
    promptSummary:
      'Compile entry/exit dates from travel records first without assuming residency status.',
    isUncertain: true,
  },
]);

export const DESTINATION_PRESENCE_BANDS = Object.freeze([
  {
    id: 'UNDER_90',
    label: 'Under 90 days in destination country',
    promptSummary:
      'Check short-stay / treaty dependent-personal-services (Article 15) conditions and employer payroll withholding rules.',
    isUncertain: true,
  },
  {
    id: '90_TO_182',
    label: '90 to 182 days in destination country',
    promptSummary:
      'Review multi-year substantial presence, centre-of-vital-interests, or split-year rules in destination law rather than relying on a single 183-day rule of thumb.',
    isUncertain: true,
  },
  {
    id: '183_OR_MORE',
    label: '183 days or more in destination country',
    promptSummary:
      'Check destination resident filing obligations, TRC/COR eligibility, and whether dual-residency tie-breaker documentation is needed.',
    isUncertain: false,
  },
  {
    id: 'UNSURE',
    label: 'Unsure / Split-year move in progress',
    promptSummary:
      'Split-year and arrival/departure residency transitions often trigger dual-residency questions; escalate to cross-border professionals.',
    isUncertain: true,
  },
]);

export const SUPPORT_STATUS = Object.freeze({
  SUPPORTED: 'SUPPORTED',
  STALE_CORRIDOR: 'STALE_CORRIDOR',
  CONFLICTING_CORRIDOR: 'CONFLICTING_CORRIDOR',
  UNSUPPORTED: 'UNSUPPORTED',
});

export const FRESHNESS_STATUS = Object.freeze({
  FRESH: 'FRESH',
  EXPIRING_SOON: 'EXPIRING_SOON',
  STALE: 'STALE',
  EXPIRED: 'EXPIRED',
  CONFLICTING: 'CONFLICTING',
  UNREACHABLE: 'UNREACHABLE',
  PENDING_REVIEW: 'PENDING_REVIEW',
  UNKNOWN: 'UNKNOWN',
});

export const LINK_HEALTH_STATUS = Object.freeze({
  LIVE: 'LIVE',
  STALE_LINK: 'STALE_LINK',
  UNREACHABLE: 'UNREACHABLE',
  UNKNOWN: 'UNKNOWN',
});

export const IMPACT_LEVELS = Object.freeze({
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
});

export const REVIEWER_STATUSES = Object.freeze({
  REVIEWED_APPROVED: 'REVIEWED_APPROVED',
  PENDING_HUMAN_REVIEW: 'PENDING_HUMAN_REVIEW',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  SUPERSEDED: 'SUPERSEDED',
});

export const WORKFLOW_STATES = Object.freeze({
  READY: 'READY',
  OFFLINE_CACHED: 'OFFLINE_CACHED',
  UNSUPPORTED_COUNTRY: 'UNSUPPORTED_COUNTRY',
  CONFLICTING_SOURCES: 'CONFLICTING_SOURCES',
  STALE_CONTENT: 'STALE_CONTENT',
  PENDING_HUMAN_REVIEW: 'PENDING_HUMAN_REVIEW',
  EMPTY: 'EMPTY',
  ERROR: 'ERROR',
});

export const EVIDENCE_STATUS = Object.freeze({
  NOT_STARTED: 'NOT_STARTED',
  IN_PROGRESS: 'IN_PROGRESS',
  PREPARED_LOCALLY: 'PREPARED_LOCALLY',
  NEEDS_AUTHORITY_CHECK: 'NEEDS_AUTHORITY_CHECK',
});

export const CONSENT_STATUS = Object.freeze({
  NOT_GRANTED: 'NOT_GRANTED',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const SHARE_SCOPES = Object.freeze({
  CHECKLIST_ONLY: 'CHECKLIST_ONLY',
  TIMELINE_AND_SOURCES: 'TIMELINE_AND_SOURCES',
});

export const SHARE_GRANT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const COUNTRY_PAIR_MODELS = Object.freeze({
  'IN-US': {
    id: 'IN-US',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'US',
    destinationName: 'United States',
    label: 'India ↔ United States (IN-US)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'Convention between the Government of the Republic of India and the Government of the United States of America for the Avoidance of Double Taxation',
    treatyEffectiveDate: '1990-12-18',
    supportStatus: SUPPORT_STATUS.SUPPORTED,
    destinationTaxYearNote: 'US tax year follows the calendar year (1 Jan – 31 Dec), whereas India uses 1 Apr – 31 Mar. Non-aligned tax years require careful Foreign Tax Credit matching.',
    knownUncertainties: [
      'US citizen / Green Card holders remain subject to worldwide US taxation regardless of physical presence; saving clause (Article 1(3)) affects treaty positions.',
      'Misaligned tax years (US calendar year vs Indian Apr–Mar financial year) often require professional reconciliation for Form 67 / FTC timing.',
    ],
  },
  'IN-GB': {
    id: 'IN-GB',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'GB',
    destinationName: 'United Kingdom',
    label: 'India ↔ United Kingdom (IN-GB)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'UK–India Double Taxation Convention (1993, as amended by 2012 Protocol)',
    treatyEffectiveDate: '1993-10-26',
    supportStatus: SUPPORT_STATUS.SUPPORTED,
    destinationTaxYearNote: 'UK tax year runs 6 April to 5 April, nearly aligned with India (1 April to 31 March), though 5-day overlap differences can still affect cutoff dates.',
    knownUncertainties: [
      'UK Statutory Residence Test (SRT) combines automatic tests and sufficient-ties tests; split-year treatment only applies if specific statutory cases are met.',
      'Check HMRC guidance on recent UK non-domicile / foreign income and gains reforms effective from April 2025 onward.',
    ],
  },
  'IN-AE': {
    id: 'IN-AE',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'AE',
    destinationName: 'United Arab Emirates',
    label: 'India ↔ United Arab Emirates (IN-AE)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'India–UAE Double Taxation Avoidance Agreement (1992, as amended by Protocol & MLI)',
    treatyEffectiveDate: '1993-09-22',
    supportStatus: SUPPORT_STATUS.SUPPORTED,
    destinationTaxYearNote: 'UAE has no federal personal wage income tax, while Cabinet Decision No. 85 of 2022 defines UAE domestic tax residency for TRC purposes.',
    knownUncertainties: [
      'India Section 6(1A) deemed residency may apply to Indian citizens with Indian-source income exceeding INR 15 lakh who are not liable to tax in any other jurisdiction.',
      'Whether a UAE resident satisfies "liable to tax" for specific India–UAE DTAA articles and UAE FTA TRC issuance conditions requires official verification and CA review.',
    ],
  },
  'IN-SG': {
    id: 'IN-SG',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'SG',
    destinationName: 'Singapore',
    label: 'India ↔ Singapore (IN-SG)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'India–Singapore Agreement for Avoidance of Double Taxation (1994 & Protocols)',
    treatyEffectiveDate: '1994-05-27',
    supportStatus: SUPPORT_STATUS.SUPPORTED,
    destinationTaxYearNote: 'Singapore Year of Assessment follows income earned in the preceding calendar year (1 Jan – 31 Dec).',
    knownUncertainties: [
      'IRAS 2-year / 3-year administrative concessions and nor-ordinarily-resident / employment-period boundaries differ from Indian Section 6 day counting.',
      'Capital gains treaty relief and Limitation of Benefits clauses require verification against current IRAS / CBDT circulars.',
    ],
  },
  'IN-DE': {
    id: 'IN-DE',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'DE',
    destinationName: 'Germany',
    label: 'India ↔ Germany (IN-DE · Stale Source Fixture)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'Agreement between India and the Federal Republic of Germany for Avoidance of Double Taxation (1995)',
    treatyEffectiveDate: '1996-10-26',
    supportStatus: SUPPORT_STATUS.STALE_CORRIDOR,
    destinationTaxYearNote: 'German tax year follows the calendar year; municipal registration (Anmeldung) and habitual abode (gewöhnlicher Aufenthalt) rules apply alongside treaty tie-breakers.',
    knownUncertainties: [
      'Destination source verification record in this fixture exceeds the staleness window and is flagged for human re-verification before operational reliance.',
    ],
  },
  'IN-CA': {
    id: 'IN-CA',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'CA',
    destinationName: 'Canada',
    label: 'India ↔ Canada (IN-CA · Conflicting Source Fixture)',
    treatyStatus: 'ACTIVE_COMPREHENSIVE_DTAA',
    treatyTitle: 'Agreement between the Government of India and the Government of Canada for the Avoidance of Double Taxation (1996)',
    treatyEffectiveDate: '1997-05-06',
    supportStatus: SUPPORT_STATUS.CONFLICTING_CORRIDOR,
    destinationTaxYearNote: 'Canadian tax residency relies heavily on factual residential ties (primary and secondary ties) in addition to 183-day sojourner rules.',
    knownUncertainties: [
      'Conflicting source fixture active: procedural steps between paper/digital TRC handling and tie-breaker evidence conflict across indexed notes and are suppressed pending review.',
    ],
  },
  'IN-XX': {
    id: 'IN-XX',
    originCountry: 'IN',
    originName: 'India',
    destinationCountry: 'XX',
    destinationName: 'Other / Unmapped Jurisdiction',
    label: 'India ↔ Unlisted / Unsupported Jurisdiction (IN-XX)',
    treatyStatus: 'UNKNOWN_OR_CHECK_CBDT',
    treatyTitle: 'Check CBDT official treaty database to confirm whether a DTAA or TIEA exists',
    treatyEffectiveDate: null,
    supportStatus: SUPPORT_STATUS.UNSUPPORTED,
    destinationTaxYearNote: 'Destination jurisdiction is not covered in the local curated rule pack. Do not assume treaty protection or relief percentages.',
    knownUncertainties: [
      'Unsupported destination corridor: check whether a DTAA exists under Section 90 or whether unilateral relief under Section 91 applies, and consult a cross-border tax professional.',
    ],
  },
});

export const INDIAN_STATE_MODELS = Object.freeze({
  NONE: {
    code: 'NONE',
    name: 'Pan-India (No specific state procedure selected)',
    supported: true,
    scopeNote: 'Income tax and DTAAs are Union subjects governed centrally by CBDT.',
  },
  MH: {
    code: 'MH',
    name: 'Maharashtra',
    supported: true,
    scopeNote: 'State procedures only govern property registration (IGR Maharashtra), land records (Mahabhulekh), municipal property tax receipts, and state-level apostille pre-authentication.',
  },
  KA: {
    code: 'KA',
    name: 'Karnataka',
    supported: true,
    scopeNote: 'State procedures cover Kaveri Online property encumbrance/sale deeds and Karnataka municipal/professional tax records—separate from Central Income Tax.',
  },
  DL: {
    code: 'DL',
    name: 'Delhi (NCT)',
    supported: true,
    scopeNote: 'State/NCT procedures cover DORIS property registration records and Delhi Revenue Department attestation steps prior to MEA apostille.',
  },
  TN: {
    code: 'TN',
    name: 'Tamil Nadu',
    supported: true,
    scopeNote: 'State procedures cover TNREGINET encumbrance/sale-deed extracts and municipal property tax records supporting Indian capital-gains cost basis documentation.',
  },
  XX_STATE: {
    code: 'XX_STATE',
    name: 'Other / Unlisted Indian State or UT',
    supported: false,
    scopeNote: 'State-specific property or attestation portal is not pre-indexed here. Verify your state Revenue/IGR portal directly.',
  },
});

export const TAX_CATEGORY_MODELS = Object.freeze({
  [TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION]: {
    id: TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
    label: 'Residency Status & Day-Count Rules (ROR / RNOR / NR)',
    plainLanguage:
      'Organises the physical-presence questions and official sections you need to check in India and your destination country without declaring a final residency status.',
    incomeTypes: ['Global income scope', 'Tie-breaker Article 4 questions', 'Split-year arrival/departure'],
    keyForms: ['Travel entry/exit log', 'CBDT Section 6 rules', 'Destination statutory residency test'],
    requiresFtcDocumentation: false,
    authenticationPathwayNote:
      'India e-Filing portal uses PAN login + Aadhaar OTP / NetBanking / DSC; destination portals use their own government identity systems (e.g., ID.me, GOV.UK One Login, UAE Pass, Singpass).',
    filingRequirementNote:
      'Selecting the correct ITR form (such as ITR-2 or ITR-3 depending on income sources) and reporting residential status accurately on the official return.',
    professionalAdviceTrigger:
      'Escalate if India days fall in 60–181 range, if you hold dual residency in the same year, or if Section 6(1A) deemed residency may apply.',
  },
  [TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME]: {
    id: TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
    label: 'Overseas Salary, Deputation & Remote Work',
    plainLanguage:
      'Helps identify source-country vs residence-country questions for foreign payroll, ESOP/RSU vesting, and cross-border remote assignments.',
    incomeTypes: ['Foreign payroll salary', 'Short-term business travel', 'Cross-border RSU/ESOP grants'],
    keyForms: ['Form 16 / Foreign Wage Statement (W-2 / P60 / IR8A)', 'Form 67 (if FTC claimed)', 'Assignment letter'],
    requiresFtcDocumentation: true,
    authenticationPathwayNote:
      'Employer payroll portals and government e-filing portals maintain separate credentials; never share payroll or e-filing passwords with third-party sites.',
    filingRequirementNote:
      'Verify where services were physically rendered, whether treaty Dependent Personal Services (Article 15) conditions are met, and whether TDS/withholding credits match.',
    professionalAdviceTrigger:
      'Escalate whenever equity compensation (RSU/ESOP) vests across India and foreign residency years or shadow payroll applies.',
  },
  [TAX_CATEGORIES.BANK_INTEREST_NRO_NRE]: {
    id: TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
    label: 'NRO / NRE Bank Interest & Resident Account Conversion',
    plainLanguage:
      'Clarifies statutory interest rules vs AD-I bank KYC/Form 15CA-15CB policies when holding Indian bank accounts from abroad.',
    incomeTypes: ['NRO savings/FD interest', 'NRE interest exemption conditions', 'Dividend & mutual fund payouts'],
    keyForms: ['Bank interest & TDS certificates (Form 16A)', 'AIS / Form 26AS check', 'Form 10F + TRC (if lower treaty TDS sought)'],
    requiresFtcDocumentation: true,
    authenticationPathwayNote:
      'Bank net-banking KYC updates and Income Tax e-Filing AIS verification are separate authentication pathways.',
    filingRequirementNote:
      'Confirm FEMA resident-to-NRO/NRE redesignation status separately from Income-tax residential status (FEMA and Income-tax Act define residency differently!).',
    professionalAdviceTrigger:
      'Escalate if NRE accounts remained active after returning to India or if claiming lower DTAA withholding on NRO interest.',
  },
  [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY]: {
    id: TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    label: 'Indian Immovable Property, Rent & Capital Gains',
    plainLanguage:
      'Separates Indian central capital-gains rules, state property-registration records, and bank repatriation procedures.',
    incomeTypes: ['Rental income in India', 'Sale of Indian house/land', 'Mutual fund / equity capital gains'],
    keyForms: ['Registered Sale Deed (State IGR)', 'Form 26QB / Form 27Q TDS check', 'Form 15CA / Form 15CB (repatriation)'],
    requiresFtcDocumentation: true,
    authenticationPathwayNote:
      'Buyer/seller TAN or PAN e-Filing authentication (TRACES for Form 16A/26AS) is separate from State sub-registrar portal accounts.',
    filingRequirementNote:
      'Check statutory buyer TDS rules for non-resident sellers (Section 195) and obtain state-registered deeds & municipal tax receipts for indexed/actual cost proof.',
    professionalAdviceTrigger:
      'Always consult a CA before property sale closing if seeking a Lower/Nil TDS Certificate (Form 13) or repatriating proceeds above USD 1 million.',
  },
  [TAX_CATEGORIES.PENSION_SOCIAL_SECURITY]: {
    id: TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
    label: 'Foreign Pension, EPF & Retirement Distributions',
    plainLanguage:
      'Points to treaty pension articles (private vs government pensions) and official social security coordination portals.',
    incomeTypes: ['Private occupational pensions', '401(k)/IRA/ISA/CPF questions', 'EPF / NPS withdrawals'],
    keyForms: ['Treaty Pension & Government Service Articles', 'Section 89A relief rules (specified countries)', 'Foreign distribution statement'],
    requiresFtcDocumentation: true,
    authenticationPathwayNote:
      'EPFO UAN/e-Sewa and foreign pension portals each require direct user authentication.',
    filingRequirementNote:
      'Check whether the treaty assigns taxing rights to the residence state or source state, and whether Section 89A deferral rules apply to specified foreign retirement accounts.',
    professionalAdviceTrigger:
      'Always escalate foreign retirement account withdrawals (401k/IRA/Roth/SIPP/Super) before taking distributions or switching residency.',
  },
  [TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC]: {
    id: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    label: 'Foreign Tax Credit (Form 67), TRC & Form 10F',
    plainLanguage:
      'Organises the exact evidence sequence for obtaining a Tax Residency Certificate (TRC), filing Form 10F, and documenting Foreign Tax Credit.',
    incomeTypes: ['Double-taxed foreign salary/interest', 'Withholding tax credit claims', 'DTAA withholding rate relief'],
    keyForms: ['Tax Residency Certificate (TRC)', 'Electronic Form 10F', 'Form 67 (Rule 128 FTC statement)'],
    requiresFtcDocumentation: true,
    authenticationPathwayNote:
      'Electronic Form 10F and Form 67 require direct login on the official Income Tax e-Filing portal (including non-resident registration options where PAN is unavailable).',
    filingRequirementNote:
      'Rule 128 sets documentation and filing sequence expectations for Form 67 and proof of foreign tax payment/deduction.',
    professionalAdviceTrigger:
      'Escalate if foreign tax authority has not issued a final assessment/receipt by the Indian ITR filing window or if tax years do not match.',
  },
});

export const JURISDICTION_MODELS = Object.freeze({
  'IN-CENTRAL': {
    id: 'IN-CENTRAL',
    level: 'CENTRAL',
    countryCode: 'IN',
    stateCode: null,
    label: 'Government of India (Central Direct Tax & MEA)',
    authorityScopeNote:
      'Income tax, residential status (Section 6), DTAAs (Section 90/90A), and FTC (Rule 128) are exclusively Union subjects.',
  },
  'IN-MH': {
    id: 'IN-MH',
    level: 'STATE',
    countryCode: 'IN',
    stateCode: 'MH',
    label: 'Maharashtra State Registration & Revenue Procedures',
    authorityScopeNote:
      'Ancillary state procedures for registered deeds, property tax receipts, and state pre-authentication only.',
  },
  'IN-KA': {
    id: 'IN-KA',
    level: 'STATE',
    countryCode: 'IN',
    stateCode: 'KA',
    label: 'Karnataka State Registration & Revenue Procedures',
    authorityScopeNote:
      'Ancillary state procedures for Kaveri property records and state registration receipts only.',
  },
  'IN-DL': {
    id: 'IN-DL',
    level: 'STATE',
    countryCode: 'IN',
    stateCode: 'DL',
    label: 'Delhi NCT Revenue & Sub-Registrar Procedures',
    authorityScopeNote:
      'Ancillary state/UT procedures for DORIS deed copies and local attestation steps.',
  },
  'IN-TN': {
    id: 'IN-TN',
    level: 'STATE',
    countryCode: 'IN',
    stateCode: 'TN',
    label: 'Tamil Nadu Registration & Revenue Procedures',
    authorityScopeNote:
      'Ancillary state procedures for TNREGINET encumbrance/deed records and municipal receipts.',
  },
  'DEST-US': {
    id: 'DEST-US',
    level: 'DESTINATION',
    countryCode: 'US',
    stateCode: null,
    label: 'United States Federal Tax Jurisdiction (IRS)',
    authorityScopeNote: 'US federal residency & treaty rules (state-level US income tax rules vary by US state and must be checked separately).',
  },
  'DEST-GB': {
    id: 'DEST-GB',
    level: 'DESTINATION',
    countryCode: 'GB',
    stateCode: null,
    label: 'United Kingdom Tax Jurisdiction (HMRC)',
    authorityScopeNote: 'UK Statutory Residence Test and UK–India Convention administration.',
  },
  'DEST-AE': {
    id: 'DEST-AE',
    level: 'DESTINATION',
    countryCode: 'AE',
    stateCode: null,
    label: 'United Arab Emirates Federal Tax Jurisdiction (MoF / FTA)',
    authorityScopeNote: 'UAE Tax Residency Certificate issuance and domestic residency rules.',
  },
  'DEST-SG': {
    id: 'DEST-SG',
    level: 'DESTINATION',
    countryCode: 'SG',
    stateCode: null,
    label: 'Singapore Tax Jurisdiction (IRAS)',
    authorityScopeNote: 'Singapore individual tax residency and Certificate of Residence administration.',
  },
  'DEST-DE': {
    id: 'DEST-DE',
    level: 'DESTINATION',
    countryCode: 'DE',
    stateCode: null,
    label: 'Germany Tax Jurisdiction (BMF / BZSt)',
    authorityScopeNote: 'German domestic residence/habitual abode and BZSt treaty administration.',
  },
  'DEST-CA': {
    id: 'DEST-CA',
    level: 'DESTINATION',
    countryCode: 'CA',
    stateCode: null,
    label: 'Canada Federal Tax Jurisdiction (CRA)',
    authorityScopeNote: 'CRA factual residency ties and Canada–India Tax Agreement administration.',
  },
  'PRIVATE-INTERMEDIARY': {
    id: 'PRIVATE-INTERMEDIARY',
    level: 'PRIVATE_POLICY',
    countryCode: 'GLOBAL',
    stateCode: null,
    label: 'Private Banks, Employers & Tax Software Policies',
    authorityScopeNote: 'Contractual or operational intake policies; never statutory tax law.',
  },
});

export const AUTHORITY_MODELS = Object.freeze({
  'cbdt-in': {
    id: 'cbdt-in',
    name: 'Income Tax Department / CBDT (India)',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    jurisdictionCode: 'IN',
    portalUrl: 'https://www.incometax.gov.in/iec/foportal/',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct e-Filing login via PAN/Aadhaar/NetBanking/DSC on official incometax.gov.in only.',
    notAProviderWarning: 'Official statutory tax authority of the Government of India.',
  },
  'mea-apostille-in': {
    id: 'mea-apostille-in',
    name: 'Ministry of External Affairs — CPV Division (Apostille & Attestation)',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    jurisdictionCode: 'IN',
    portalUrl: 'https://www.mea.gov.in/apostille.htm',
    isStatutoryAuthority: true,
    authenticationNote: 'Outsourced intake centres collect physical documents, while statutory attestation authority remains MEA/State GAD.',
    notAProviderWarning: 'Official Government of India attestation authority.',
  },
  'state-mh-igr': {
    id: 'state-mh-igr',
    name: 'Inspector General of Registration & Stamps, Maharashtra',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    jurisdictionCode: 'IN-MH',
    portalUrl: 'https://igrmaharashtra.gov.in/',
    isStatutoryAuthority: true,
    authenticationNote: 'State portal for property deed copies and stamp records (not an income-tax authority).',
    notAProviderWarning: 'State registration authority; does not administer Income-tax Act or DTAAs.',
  },
  'state-ka-kaveri': {
    id: 'state-ka-kaveri',
    name: 'Department of Stamps & Registration, Karnataka (Kaveri)',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    jurisdictionCode: 'IN-KA',
    portalUrl: 'https://kaveri.karnataka.gov.in/',
    isStatutoryAuthority: true,
    authenticationNote: 'State portal for EC and certified sale deeds used as supporting cost-basis proof.',
    notAProviderWarning: 'State registration authority; does not administer Income-tax Act or DTAAs.',
  },
  'state-dl-revenue': {
    id: 'state-dl-revenue',
    name: 'Revenue Department, Government of NCT of Delhi',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    jurisdictionCode: 'IN-DL',
    portalUrl: 'https://revenue.delhi.gov.in/',
    isStatutoryAuthority: true,
    authenticationNote: 'State/UT revenue portal for local property & document attestation procedures.',
    notAProviderWarning: 'NCT revenue department; does not administer Income-tax Act or DTAAs.',
  },
  'state-tn-reginet': {
    id: 'state-tn-reginet',
    name: 'Registration Department, Government of Tamil Nadu (TNREGINET)',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    jurisdictionCode: 'IN-TN',
    portalUrl: 'https://tnreginet.gov.in/',
    isStatutoryAuthority: true,
    authenticationNote: 'State portal for encumbrance certificates and registered instrument records.',
    notAProviderWarning: 'State registration authority; does not administer Income-tax Act or DTAAs.',
  },
  'irs-us': {
    id: 'irs-us',
    name: 'Internal Revenue Service (IRS, United States)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'US',
    portalUrl: 'https://www.irs.gov/',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct user sign-in via IRS Online Account / ID.me or paper/e-file Form 8802.',
    notAProviderWarning: 'Official US federal tax authority. US state tax boards are separate.',
  },
  'hmrc-gb': {
    id: 'hmrc-gb',
    name: 'HM Revenue & Customs (HMRC, United Kingdom)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'GB',
    portalUrl: 'https://www.gov.uk/government/organisations/hm-revenue-customs',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct user sign-in via Government Gateway / GOV.UK One Login.',
    notAProviderWarning: 'Official UK tax authority.',
  },
  'fta-ae': {
    id: 'fta-ae',
    name: 'Federal Tax Authority & Ministry of Finance (UAE)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'AE',
    portalUrl: 'https://tax.gov.ae/en/services/issuance.of.tax.certificates.aspx',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct EmaraTax / UAE Pass portal login for Tax Residency Certificate requests.',
    notAProviderWarning: 'Official UAE federal tax authority.',
  },
  'iras-sg': {
    id: 'iras-sg',
    name: 'Inland Revenue Authority of Singapore (IRAS)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'SG',
    portalUrl: 'https://www.iras.gov.sg/',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct myTax Portal login via Singpass.',
    notAProviderWarning: 'Official Singapore tax authority.',
  },
  'bzst-de': {
    id: 'bzst-de',
    name: 'Bundeszentralamt für Steuern (BZSt, Germany)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'DE',
    portalUrl: 'https://www.bzst.de/EN/Home/home_node.html',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct ELSTER / BZSt portal or local Finanzamt authentication.',
    notAProviderWarning: 'Official German Federal Central Tax Office.',
  },
  'cra-ca': {
    id: 'cra-ca',
    name: 'Canada Revenue Agency (CRA)',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    jurisdictionCode: 'CA',
    portalUrl: 'https://www.canada.ca/en/revenue-agency.html',
    isStatutoryAuthority: true,
    authenticationNote: 'Direct CRA My Account / Sign-In Partner authentication.',
    notAProviderWarning: 'Official Canadian federal tax authority.',
  },
  'ad-bank-private': {
    id: 'ad-bank-private',
    name: 'Authorised Dealer (AD-I) Commercial Banks (Operational Intake)',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    jurisdictionCode: 'IN',
    portalUrl: 'https://www.rbi.org.in/',
    isStatutoryAuthority: false,
    authenticationNote: 'Private bank internet banking portals enforce their own KYC & Form 15CA/15CB upload checklists.',
    notAProviderWarning: 'NON-STATUTORY POLICY BOUNDARY: Commercial banks set internal documentation workflows under RBI FEMA Master Directions, not tax law.',
  },
  'employer-mobility-private': {
    id: 'employer-mobility-private',
    name: 'Employer Global Mobility & Payroll Policies',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    jurisdictionCode: 'GLOBAL',
    portalUrl: 'https://www.incometax.gov.in/iec/foportal/',
    isStatutoryAuthority: false,
    authenticationNote: 'Private employer HR/tax-vendor portals are contractual tools, separate from government filings.',
    notAProviderWarning: 'NON-STATUTORY POLICY BOUNDARY: Tax equalisation or shadow payroll policies do NOT determine statutory residency or relieve personal filing duties.',
  },
  'commercial-tax-software': {
    id: 'commercial-tax-software',
    name: 'Private E-Filing Intermediaries & Advisory Portals',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    jurisdictionCode: 'GLOBAL',
    portalUrl: 'https://www.incometax.gov.in/iec/foportal/',
    isStatutoryAuthority: false,
    authenticationNote: 'Never grant permanent portal passwords to unverified intermediaries; check official ERI registration if using an E-Return Intermediary.',
    notAProviderWarning: 'NON-STATUTORY POLICY BOUNDARY: Commercial software terms, pricing, and disclaimers are private provider policies, not government guarantees.',
  },
});

export const EVIDENCE_MODELS = Object.freeze({
  'ev-travel-day-log': {
    id: 'ev-travel-day-log',
    category: TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
    title: 'Physical Presence Day-Count Log (Entry & Exit Dates)',
    purpose: 'Track exact arrival and departure dates across the Indian financial year (1 Apr – 31 Mar) and the destination tax year.',
    issuedBy: 'Self-compiled from passport entry/exit stamps, boarding records, or immigration travel history',
    requiredFor: ['Section 6 day-count check', 'Destination statutory residency check', 'Tie-breaker documentation'],
    sensitiveWarning: 'Keep passport numbers and boarding barcode images out of this app; record non-identifying day totals or year-level dates only.',
  },
  'ev-foreign-trc': {
    id: 'ev-foreign-trc',
    category: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    title: 'Tax Residency Certificate (TRC) Issued by Foreign Tax Authority',
    purpose: 'Statutory document evidencing tax residency in the treaty partner country (e.g., IRS Form 6166, HMRC Certificate of Residence, FTA TRC, IRAS COR).',
    issuedBy: 'Destination Country Tax Authority',
    requiredFor: ['Section 90(4) DTAA relief claim in India', 'Supporting lower TDS withholding requests'],
    sensitiveWarning: 'Do not upload TRC PDFs or taxpayer ID numbers into browser storage.',
  },
  'ev-form-10f': {
    id: 'ev-form-10f',
    category: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    title: 'Electronic Form 10F Acknowledgement',
    purpose: 'Statutory self-declaration supplementing TRC details on the Indian Income Tax e-Filing portal (Section 90(5) / Rule 21AB).',
    issuedBy: 'Income Tax e-Filing Portal (User-submitted)',
    requiredFor: ['DTAA relief when TRC lacks all prescribed particulars under Rule 21AB'],
    sensitiveWarning: 'File directly on incometax.gov.in; never enter e-Filing passwords or OTPs here.',
  },
  'ev-form-67-ftc': {
    id: 'ev-form-67-ftc',
    category: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    title: 'Form 67 & Proof of Foreign Tax Paid / Deducted',
    purpose: 'Required statement under Rule 128 for claiming Foreign Tax Credit in India against doubly taxed income.',
    issuedBy: 'User-submitted on Income Tax e-Filing Portal + Foreign withholding/assessment certificate',
    requiredFor: ['Foreign Tax Credit claim under Section 90 / 90A / 91'],
    sensitiveWarning: 'Keep TIN/SSN and wage-slip PDFs offline or in official portals only.',
  },
  'ev-bank-interest-tds': {
    id: 'ev-bank-interest-tds',
    category: TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
    title: 'NRO / NRE Interest Certificate & Form 16A / AIS Summary',
    purpose: 'Verify interest credited, TDS deducted, and FEMA account classification (Resident vs NRO vs NRE).',
    issuedBy: 'Indian AD-I Bank & TRACES / Income Tax AIS',
    requiredFor: ['Reconciling NRO TDS vs DTAA interest article rate', 'Checking exempt vs taxable NRE interest'],
    sensitiveWarning: 'Never enter bank account numbers, IFSC codes, or customer IDs here.',
  },
  'ev-property-deed-receipts': {
    id: 'ev-property-deed-receipts',
    category: TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    title: 'State-Registered Sale/Purchase Deeds & Form 15CA/15CB Checklist',
    purpose: 'Establishes acquisition cost/date via State IGR records and prepares documentation for Section 195 TDS and repatriation.',
    issuedBy: 'State Sub-Registrar (IGR) + CA certification (Form 15CB where applicable)',
    requiredFor: ['Indian capital gains computation by CA', 'AD-I bank outward remittance review'],
    sensitiveWarning: 'Do not upload property deeds or bank remittance codes here.',
  },
  'ev-pension-treaty-proof': {
    id: 'ev-pension-treaty-proof',
    category: TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
    title: 'Foreign Pension Statement & Form 10-EE Check (Section 89A)',
    purpose: 'Organises foreign retirement account statements and verifies eligibility for Indian deferral/treaty treatment.',
    issuedBy: 'Foreign Pension Custodian / Plan Administrator',
    requiredFor: ['Treaty pension article classification', 'Section 89A deferral documentation'],
    sensitiveWarning: 'Do not record account numbers or SSN/NI identifiers.',
  },
});

export const SOURCE_REGISTRY = Object.freeze({
  'src-in-it-portal-nri': {
    id: 'src-in-it-portal-nri',
    title: 'Income Tax Department — Residential Status & Non-Resident / NRI Guidance',
    issuingAuthority: 'Central Board of Direct Taxes (CBDT), Government of India',
    authorityId: 'cbdt-in',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2025-04-01',
    lastVerifiedAt: '2026-12-10',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.incometax.gov.in/iec/foportal/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'Verified canonical Income Tax e-Filing portal link and non-resident guidance hub.',
      'Does not substitute for reading Section 6 statutory amendments or Finance Act updates.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-06-15',
        effectiveDate: '2025-04-01',
        summary: 'Initial baseline indexing official Income Tax e-Filing portal.',
      },
      {
        version: '1.1.0',
        verifiedAt: '2026-12-10',
        effectiveDate: '2025-04-01',
        summary: 'Confirmed portal URL accessibility and Tax Year 2026-27 transitional advisory notice.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Official portal for Indian statutory tax guidance and user-controlled e-Filing.',
  },
  'src-in-dtaa-portal': {
    id: 'src-in-dtaa-portal',
    title: 'Income Tax India — Double Taxation Avoidance Agreements (DTAA) Official Repository',
    issuingAuthority: 'Central Board of Direct Taxes (CBDT), Ministry of Finance',
    authorityId: 'cbdt-in',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2024-04-01',
    lastVerifiedAt: '2026-12-12',
    staleAfterDays: 60,
    canonicalUrl: 'https://incometaxindia.gov.in/Pages/international-taxation/dtaa.aspx',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'Primary official repository of bilateral treaties, protocols, and MLI synthesised texts.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-12',
        effectiveDate: '2024-04-01',
        summary: 'Verified CBDT DTAA treaty lookup URL for all supported and fallback corridors.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Always check MLI synthesised text and latest CBDT notifications on this official page.',
  },
  'src-in-act-1961-sec6': {
    id: 'src-in-act-1961-sec6',
    title: 'Income-tax Act — Residential Status (Section 6), Double Taxation Relief (Sections 90/91) & Rule 128',
    issuingAuthority: 'Central Board of Direct Taxes (CBDT)',
    authorityId: 'cbdt-in',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2025-04-01',
    lastVerifiedAt: '2026-12-14',
    staleAfterDays: 60,
    canonicalUrl: 'https://incometaxindia.gov.in/Pages/acts/income-tax-act.aspx',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'References official Income-tax Act and Rules repository; highlights transition check for Tax Year 2026-27.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-14',
        effectiveDate: '2025-04-01',
        summary: 'Verified statutory repository link and Section 6 / Rule 128 scope notes.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Statutory text only; navigator does not compute individual eligibility.',
  },
  'src-in-mea-apostille': {
    id: 'src-in-mea-apostille',
    title: 'MEA CPV Division — Apostille & Document Attestation Pathway',
    issuingAuthority: 'Ministry of External Affairs, Government of India',
    authorityId: 'mea-apostille-in',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2024-01-01',
    lastVerifiedAt: '2026-12-01',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.mea.gov.in/apostille.htm',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'Relevant when Indian state-issued documents or powers of attorney for property/tax matters require Hague Apostille or embassy attestation.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-01',
        effectiveDate: '2024-01-01',
        summary: 'Verified MEA Apostille instruction link.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'UAE is not a Hague Apostille Convention party in the same way as US/UK; verify embassy attestation rules.',
  },
  'src-state-mh-igr': {
    id: 'src-state-mh-igr',
    title: 'Maharashtra IGR — Property Registration & Certified Deed Records',
    issuingAuthority: 'Department of Registration & Stamps, Government of Maharashtra',
    authorityId: 'state-mh-igr',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'MH',
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-05',
    staleAfterDays: 90,
    canonicalUrl: 'https://igrmaharashtra.gov.in/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.LOW,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Used only for property cost-basis deeds and stamp-duty records in Maharashtra.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-05',
        effectiveDate: '2025-01-01',
        summary: 'Verified Maharashtra IGR portal URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'State registration records support capital gains basis only; income tax rules remain Central.',
  },
  'src-state-ka-kaveri': {
    id: 'src-state-ka-kaveri',
    title: 'Karnataka Kaveri Online — Encumbrance & Registered Property Documents',
    issuingAuthority: 'Department of Stamps & Registration, Government of Karnataka',
    authorityId: 'state-ka-kaveri',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'KA',
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-05',
    staleAfterDays: 90,
    canonicalUrl: 'https://kaveri.karnataka.gov.in/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.LOW,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Ancillary state property record portal for Karnataka.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-05',
        effectiveDate: '2025-01-01',
        summary: 'Verified Karnataka Kaveri portal URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'State property records only.',
  },
  'src-state-dl-revenue': {
    id: 'src-state-dl-revenue',
    title: 'Delhi Revenue Department — Registration & State Pre-Authentication',
    issuingAuthority: 'Revenue Department, Government of NCT of Delhi',
    authorityId: 'state-dl-revenue',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'DL',
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-05',
    staleAfterDays: 90,
    canonicalUrl: 'https://revenue.delhi.gov.in/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.LOW,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Ancillary NCT Delhi revenue & SDM attestation reference.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-05',
        effectiveDate: '2025-01-01',
        summary: 'Verified Delhi Revenue portal URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'State/UT property and attestation step only.',
  },
  'src-state-tn-reginet': {
    id: 'src-state-tn-reginet',
    title: 'Tamil Nadu TNREGINET — Encumbrance & Property Registration Records',
    issuingAuthority: 'Registration Department, Government of Tamil Nadu',
    authorityId: 'state-tn-reginet',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'TN',
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-05',
    staleAfterDays: 90,
    canonicalUrl: 'https://tnreginet.gov.in/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.LOW,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Ancillary Tamil Nadu property document portal.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-05',
        effectiveDate: '2025-01-01',
        summary: 'Verified TNREGINET URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'State property records only.',
  },
  'src-us-irs-spt': {
    id: 'src-us-irs-spt',
    title: 'IRS — Substantial Presence Test & Residency Starting/Ending Dates',
    issuingAuthority: 'Internal Revenue Service (IRS, US)',
    authorityId: 'irs-us',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-US'],
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-12',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.irs.gov/individuals/international-taxpayers/substantial-presence-test',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Covers 31-day & weighted 183-day formula plus closer-connection / exempt-individual rules (e.g. F/J visa exemptions).'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-12',
        effectiveDate: '2025-01-01',
        summary: 'Verified IRS Substantial Presence Test page.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Federal IRS test only; US state residency rules differ by state.',
  },
  'src-us-irs-treaty': {
    id: 'src-us-irs-treaty',
    title: 'IRS — India Income Tax Treaty Documents & Form 8802 / Form 6166 (US Residency Cert)',
    issuingAuthority: 'Internal Revenue Service (IRS, US)',
    authorityId: 'irs-us',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-US'],
    effectiveDate: '1990-12-18',
    lastVerifiedAt: '2026-12-12',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.irs.gov/businesses/international-businesses/india-income-tax-treaty',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Official IRS publication page for the US–India Convention and Technical Explanation.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-12',
        effectiveDate: '1990-12-18',
        summary: 'Verified IRS India treaty resource URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Check Form 8802 instructions separately for Form 6166 US Residency Certification.',
  },
  'src-gb-hmrc-residence': {
    id: 'src-gb-hmrc-residence',
    title: 'GOV.UK / HMRC — Tax on Foreign Income & UK Statutory Residence Test',
    issuingAuthority: 'HM Revenue & Customs (UK)',
    authorityId: 'hmrc-gb',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-GB'],
    effectiveDate: '2025-04-06',
    lastVerifiedAt: '2026-12-11',
    staleAfterDays: 60,
    canonicalUrl: 'https://www.gov.uk/tax-foreign-income/residence',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Verify 2025/2026 UK foreign income & gains regime updates directly on GOV.UK.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-11',
        effectiveDate: '2025-04-06',
        summary: 'Verified HMRC residence & foreign income guidance URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Does not determine UK split-year or SRT tie counts.',
  },
  'src-gb-hmrc-treaty': {
    id: 'src-gb-hmrc-treaty',
    title: 'GOV.UK — India Tax Treaties & HMRC Certificate of Residence Guidance',
    issuingAuthority: 'HM Revenue & Customs (UK)',
    authorityId: 'hmrc-gb',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-GB'],
    effectiveDate: '1993-10-26',
    lastVerifiedAt: '2026-12-11',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.gov.uk/government/publications/india-tax-treaties',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Official UK–India DTAA text and MLI updates.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-11',
        effectiveDate: '1993-10-26',
        summary: 'Verified UK–India tax treaty collection URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Check HMRC Certificate of Residence eligibility before requesting for Form 10F.',
  },
  'src-ae-fta-trc': {
    id: 'src-ae-fta-trc',
    title: 'UAE Federal Tax Authority — Issuance of Tax Residency Certificates (TRC)',
    issuingAuthority: 'Federal Tax Authority (FTA, UAE)',
    authorityId: 'fta-ae',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-AE'],
    effectiveDate: '2023-03-01',
    lastVerifiedAt: '2026-12-14',
    staleAfterDays: 60,
    canonicalUrl: 'https://tax.gov.ae/en/services/issuance.of.tax.certificates.aspx',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'UAE TRC eligibility (Domestic vs Treaty purpose) depends on UAE Cabinet Decision No. 85 of 2022 criteria and EmaraTax evidence.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-14',
        effectiveDate: '2023-03-01',
        summary: 'Verified UAE FTA Tax Certificates service portal.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Issuance of a UAE TRC does not override Indian Section 6(1A) review.',
  },
  'src-sg-iras-residency': {
    id: 'src-sg-iras-residency',
    title: 'IRAS — Tax Residency of Individuals & Certificate of Residence (COR)',
    issuingAuthority: 'Inland Revenue Authority of Singapore (IRAS)',
    authorityId: 'iras-sg',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-SG'],
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-10',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-of-individuals',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Covers qualitative/quantitative residency tests and IRAS administrative concessions.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-10',
        effectiveDate: '2025-01-01',
        summary: 'Verified IRAS individual tax residency guidance URL.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Check COR conditions on myTax Portal when claiming India–Singapore DTA relief.',
  },
  'src-de-bzst-stale': {
    id: 'src-de-bzst-stale',
    title: 'BZSt Germany — Cross-Border Treaty & Tax Residency Procedures (Stale Verification Fixture)',
    issuingAuthority: 'Bundeszentralamt für Steuern (BZSt, Germany)',
    authorityId: 'bzst-de',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-DE'],
    effectiveDate: '2024-01-01',
    lastVerifiedAt: '2026-06-01',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.bzst.de/EN/Home/home_node.html',
    linkHealth: LINK_HEALTH_STATUS.STALE_LINK,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
    reviewerNotes: [
      'Verification date (2026-06-01) is older than the 60-day high-impact window; detailed German guidance suppressed pending human re-review.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-06-01',
        effectiveDate: '2024-01-01',
        summary: 'Baseline BZSt record; awaiting annual human re-verification.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Stale fixture: verify current BZSt / Finanzamt procedures directly at bzst.de.',
  },
  'src-ca-cra-tiebreaker-a': {
    id: 'src-ca-cra-tiebreaker-a',
    title: 'CRA — Determining Your Residency Status (Primary & Secondary Ties)',
    issuingAuthority: 'Canada Revenue Agency (CRA)',
    authorityId: 'cra-ca',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-CA'],
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-01',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/individuals-leaving-entering-canada-non-residents/factual-residents-temporarily-outside-canada.html',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Source A notes factual residential ties override simple day counts under Canadian domestic law.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-01',
        effectiveDate: '2025-01-01',
        summary: 'CRA residency ties guidance.',
      },
    ],
    conflictsWith: ['src-ca-cra-tiebreaker-b'],
    scopeDisclaimer: 'Flagged in conflict pair with src-ca-cra-tiebreaker-b until reviewer reconciles procedure note.',
  },
  'src-ca-cra-tiebreaker-b': {
    id: 'src-ca-cra-tiebreaker-b',
    title: 'CRA — NR73 / Deemed Non-Resident & Certificate of Residency Process Note',
    issuingAuthority: 'Canada Revenue Agency (CRA)',
    authorityId: 'cra-ca',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-CA'],
    effectiveDate: '2025-06-01',
    lastVerifiedAt: '2026-11-20',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.canada.ca/en/revenue-agency/services/tax/international-non-residents/information-been-moved/determining-your-residency-status.html',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.HIGH,
    reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
    reviewerNotes: [
      'Conflict fixture: secondary procedural summary disagrees on whether NR73 opinion is optional vs pre-condition before CRA Certificate of Residency issuance.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-11-20',
        effectiveDate: '2025-06-01',
        summary: 'NR73 / residency certificate procedural note flagged for reconciliation.',
      },
    ],
    conflictsWith: ['src-ca-cra-tiebreaker-a'],
    scopeDisclaimer: 'Conflicting guidance suppressed; consult CRA directly or a Canadian CPA.',
  },
  'src-private-ad-bank-policy': {
    id: 'src-private-ad-bank-policy',
    title: 'Commercial AD-I Bank Remittance & KYC Operational Policies (Non-Statutory)',
    issuingAuthority: 'Private AD-I Commercial Banks (Operational Intake)',
    authorityId: 'ad-bank-private',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2025-04-01',
    lastVerifiedAt: '2026-12-08',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.rbi.org.in/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: [
      'Explicitly separates bank internal Form 15CA/15CB, NRO-to-NRE transfer, and KYC verification rules from statutory Income-tax Act provisions.',
    ],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-08',
        effectiveDate: '2025-04-01',
        summary: 'Verified private bank vs RBI/CBDT boundary.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Private bank documentary checklists vary by bank and do not alter statutory tax law.',
  },
  'src-private-mobility-policy': {
    id: 'src-private-mobility-policy',
    title: 'Employer Global Mobility & Commercial Tax-Filing Platform Policies',
    issuingAuthority: 'Private Employers & Commercial Filing Platforms',
    authorityId: 'employer-mobility-private',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    effectiveDate: '2025-01-01',
    lastVerifiedAt: '2026-12-08',
    staleAfterDays: 90,
    canonicalUrl: 'https://www.incometax.gov.in/iec/foportal/',
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    impactLevel: IMPACT_LEVELS.LOW,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    reviewerNotes: ['Contractual payroll equalisation terms never substitute for statutory compliance.'],
    versionHistory: [
      {
        version: '1.0.0',
        verifiedAt: '2026-12-08',
        effectiveDate: '2025-01-01',
        summary: 'Added private employer/platform policy distinction.',
      },
    ],
    conflictsWith: [],
    scopeDisclaimer: 'Private contractual policy only.',
  },
});

export const TAX_RULE_ITEMS = Object.freeze([
  {
    id: 'rule-in-central-sec6-residency',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-in-act-1961-sec6',
    authorityId: 'cbdt-in',
    title: 'Indian Tax Residency Framework (Section 6: NR, RNOR, ROR)',
    plainLanguage:
      'Indian tax residency depends on physical days spent in India during the financial year (1 April – 31 March), prior-year lookback rules, and specific Indian-citizen/PIO exceptions—not on passport colour or FEMA banking status.',
    statutoryDetail:
      'Review Section 6(1) 182-day and 60-day+365-day rules, Explanation 1 concessions for leaving India for employment or Indian-source income thresholds (120-day rule), Section 6(1A) deemed residency, and Section 6(6) RNOR status directly on the CBDT statute portal.',
    actionableGuidance:
      'Compile exact arrival/departure day counts from travel records before choosing a residency status on your ITR. Never assume status without checking lookback years.',
    uncertainties: [
      'Days of arrival and departure in India generally both count toward physical presence under Indian judicial precedent; edge days should be reviewed by a CA.',
    ],
  },
  {
    id: 'rule-in-central-form10f-trc',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA'],
    taxCategoryIds: [
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
    ],
    pathwayType: PATHWAY_TYPES.AUTHENTICATION_PATHWAY,
    sourceId: 'src-in-it-portal-nri',
    authorityId: 'cbdt-in',
    title: 'Electronic Form 10F & Foreign Tax Residency Certificate (TRC) Pathway',
    plainLanguage:
      'To request DTAA treaty benefits in India (such as lower TDS on Indian income), Section 90(4)/(5) requires a valid TRC from your destination country plus electronic Form 10F filed directly on incometax.gov.in.',
    statutoryDetail:
      'Authenticate directly on the official Income Tax e-Filing portal (including the non-resident registration pathway if without PAN, where permitted by CBDT notifications) to generate electronic Form 10F.',
    actionableGuidance:
      'Prepare TRC particulars before logging into the official e-Filing portal. Civic Help Setu never collects your e-Filing password, DSC, or EVC OTP.',
    uncertainties: [
      'Portal authentication options for foreign nationals / non-residents without PAN evolve via CBDT notifications; verify current login options on incometax.gov.in.',
    ],
  },
  {
    id: 'rule-in-central-form67-ftc',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
      TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-in-act-1961-sec6',
    authorityId: 'cbdt-in',
    title: 'Foreign Tax Credit Documentation (Rule 128 & Form 67)',
    plainLanguage:
      'If you are an Indian resident (ROR) taxed in both India and abroad on the same income, claiming Foreign Tax Credit in India requires filing Form 67 with proof of foreign tax paid/deducted.',
    statutoryDetail:
      'Check Income-tax Rule 128(9) filing-timeline updates (including amended CBDT notification timelines relative to Section 139(1)/139(4) return dates) and gather signed/verified foreign tax withholding statements.',
    actionableGuidance:
      'Prepare foreign tax payment receipts, employer withholding summaries, and currency-conversion reference checks prior to filing Form 67 on the e-Filing portal.',
    uncertainties: [
      'Mismatched foreign vs Indian tax years and delayed foreign tax assessments can complicate FTC claims; confirm timing with a qualified CA.',
    ],
  },
  {
    id: 'rule-in-central-dtaa-sec90-91',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    ],
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
    sourceId: 'src-in-dtaa-portal',
    authorityId: 'cbdt-in',
    title: 'DTAA Relief (Section 90/90A) vs Unilateral Relief (Section 91) & Article 4 Tie-Breaker',
    plainLanguage:
      'Where a country has a DTAA with India, treaty articles govern dual-residency tie-breakers and credit/exemption methods. Where no DTAA exists, Section 91 unilateral relief rules may be checked.',
    statutoryDetail:
      'If both India and a treaty partner classify you as a domestic resident in overlapping periods, Article 4 tie-breaker factors (permanent home, centre of vital interests, habitual abode, nationality) require fact-specific legal analysis.',
    actionableGuidance:
      'Treat tie-breaker claims as a professional escalation trigger—do not self-declare treaty non-residency without retaining supporting evidence and CA/CPA sign-off.',
    uncertainties: [
      'Multilateral Instrument (MLI) Principal Purpose Test and bilateral protocol updates can modify treaty text; inspect the official CBDT synthesised text.',
    ],
  },
  {
    id: 'rule-in-central-apostille',
    layer: RULE_LAYERS.INDIAN_CENTRAL_RULES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-in-mea-apostille',
    authorityId: 'mea-apostille-in',
    title: 'Central MEA Apostille / Attestation for Cross-Border Property Powers of Attorney',
    plainLanguage:
      'Executing an Indian property Power of Attorney from abroad or authenticating Indian state documents overseas often involves MEA apostille (for Hague countries) or embassy attestation.',
    statutoryDetail:
      'Verify whether your destination country is a Hague Apostille Convention member (US, UK, Germany) or requires Indian Embassy + destination Ministry of Foreign Affairs attestation (e.g., UAE).',
    actionableGuidance:
      'Check MEA CPV instructions and your destination Indian Mission portal before paying any third-party courier or attestation facilitator.',
    uncertainties: [],
  },
  // State-level procedures (explicitly separated!)
  {
    id: 'rule-state-mh-property',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'MH',
    taxCategoryIds: [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-state-mh-igr',
    authorityId: 'state-mh-igr',
    title: 'Maharashtra Property Deed & Stamp Records (Ancillary to Central Capital Gains)',
    plainLanguage:
      'For property located in Maharashtra, obtain registered Index-II / sale deed extracts and stamp duty receipts from Maharashtra IGR to document acquisition cost—these support Central ITR capital gains calculations.',
    statutoryDetail:
      'State registration offices verify property title and stamp duty; they do NOT adjudicate Section 195 TDS, Section 54 exemptions, or DTAA relief.',
    actionableGuidance:
      'Request certified deed copies and municipal tax receipts locally before engaging a CA for Form 13 lower-TDS or Form 15CB certification.',
    uncertainties: [],
  },
  {
    id: 'rule-state-ka-property',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'KA',
    taxCategoryIds: [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-state-ka-kaveri',
    authorityId: 'state-ka-kaveri',
    title: 'Karnataka Kaveri Online Deed & Encumbrance Documentation',
    plainLanguage:
      'Use Karnataka Kaveri Online to verify encumbrance certificates and certified deeds when preparing cost-of-acquisition evidence for property sales in Karnataka.',
    statutoryDetail:
      'State stamp/registration portals are strictly ancillary documentation sources and do not alter Central Income-tax Act deadlines.',
    actionableGuidance: 'Keep digital reference IDs without storing personal Aadhaar/PAN copies in this app.',
    uncertainties: [],
  },
  {
    id: 'rule-state-dl-property',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'DL',
    taxCategoryIds: [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-state-dl-revenue',
    authorityId: 'state-dl-revenue',
    title: 'Delhi NCT Revenue & Sub-Registrar Pre-Authentication Steps',
    plainLanguage:
      'Delhi property records and SDM state pre-authentication steps support property cost basis and cross-border PoA workflows prior to Central MEA apostille.',
    statutoryDetail: 'Ancillary NCT state procedure only; central income tax remains governed by CBDT.',
    actionableGuidance: 'Confirm local SDM / Sub-Registrar slot rules directly on revenue.delhi.gov.in.',
    uncertainties: [],
  },
  {
    id: 'rule-state-tn-property',
    layer: RULE_LAYERS.INDIAN_STATE_PROCEDURES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    stateCode: 'TN',
    taxCategoryIds: [TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-state-tn-reginet',
    authorityId: 'state-tn-reginet',
    title: 'Tamil Nadu TNREGINET Encumbrance & Registered Deed Extracts',
    plainLanguage:
      'Obtain Tamil Nadu registered instrument extracts and municipal tax receipts via TNREGINET when documenting historical property acquisition costs.',
    statutoryDetail: 'State registration record only; does not determine capital gains taxability.',
    actionableGuidance: 'Verify registration record details on tnreginet.gov.in and provide non-PII summaries to your CA.',
    uncertainties: [],
  },
  // Destination Country Law
  {
    id: 'rule-dest-us-spt-6166',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-US'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-us-irs-spt',
    authorityId: 'irs-us',
    title: 'US Substantial Presence Test, Exempt-Individual Visa Years & Form 6166 TRC',
    plainLanguage:
      'US federal tax residency uses the Substantial Presence Test (31-day + weighted 3-year 183-day formula) and Green Card test—not the Indian 182-day rule. Certain F/J/M/Q visa years may exclude days via Form 8843.',
    statutoryDetail:
      'To obtain a US Tax Residency Certificate (Form 6166) for Indian DTAA / Form 10F use, eligible US residents submit Form 8802 to the IRS. Check US–India treaty Article 1(3) saving clause before claiming treaty exclusions.',
    actionableGuidance:
      'Check IRS Substantial Presence Test & Form 8802 instructions directly on irs.gov, and consult a US CPA/EA if you hold both Indian and US filing obligations (including FBAR/FATCA review).',
    uncertainties: [
      'US state tax residency (e.g., California, New York, Texas) follows separate state statutes and many US states do NOT conform to federal tax treaties.',
    ],
  },
  {
    id: 'rule-dest-us-treaty-pensions',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-US'],
    taxCategoryIds: [
      TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
      TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    ],
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
    sourceId: 'src-us-irs-treaty',
    authorityId: 'irs-us',
    title: 'US–India Treaty Context for Pensions, Bank Interest & PFIC / Retirement Accounts',
    plainLanguage:
      'If you are a US tax resident holding Indian mutual funds, NRE/NRO accounts, or US 401(k)/IRA accounts while returning to India, domestic rules in both countries interact sharply.',
    statutoryDetail:
      'Review IRS US–India treaty text (including Article 19/20 pension provisions and Article 11 interest limits) alongside Indian Section 89A retirement deferral rules.',
    actionableGuidance:
      'Escalate Indian mutual fund / PFIC classification and Section 89A Form 10-EE elections to dual-qualified India–US tax counsel.',
    uncertainties: [
      'US PFIC and FBAR/Form 8938 information reporting carry severe statutory penalties and require licensed US CPA review.',
    ],
  },
  {
    id: 'rule-dest-gb-srt-cor',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-GB'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-gb-hmrc-residence',
    authorityId: 'hmrc-gb',
    title: 'UK Statutory Residence Test (SRT), Split-Year Cases & HMRC Certificate of Residence',
    plainLanguage:
      'UK residency is assessed for 6 April – 5 April under HMRC’s Statutory Residence Test (automatic overseas, automatic UK, and sufficient-ties tests). Split-year treatment applies only in specific statutory situations.',
    statutoryDetail:
      'Consult HMRC guidance on UK Self Assessment foreign income reporting (SA106) and request a UK Certificate of Residence via GOV.UK when supporting Indian Form 10F / DTAA withholding requests.',
    actionableGuidance:
      'Track UK workdays and accommodation ties separately from Indian financial-year days and verify recent UK 2025/2026 foreign income & gains reforms on GOV.UK.',
    uncertainties: [
      'Recent abolition/replacement of the UK remittance basis alters foreign income treatment for long-term UK residents; check current HMRC guidance.',
    ],
  },
  {
    id: 'rule-dest-gb-treaty',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-GB'],
    taxCategoryIds: [TAX_CATEGORIES.PENSION_SOCIAL_SECURITY, TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC],
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
    sourceId: 'src-gb-hmrc-treaty',
    authorityId: 'hmrc-gb',
    title: 'UK–India Double Taxation Convention & Pension / Capital Gains Coordination',
    plainLanguage:
      'Verify official UK–India Convention text on GOV.UK for pension, dividend, interest, and capital gains allocation rules before filing.',
    statutoryDetail:
      'Review Article 4 tie-breaker and UK–India protocol terms alongside HMRC residency certification guidance.',
    actionableGuidance: 'Seek UK Chartered Tax Adviser + Indian CA review if holding UK SIPP/ISA and returning to India.',
    uncertainties: [],
  },
  {
    id: 'rule-dest-ae-trc',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-AE'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    ],
    pathwayType: PATHWAY_TYPES.AUTHENTICATION_PATHWAY,
    sourceId: 'src-ae-fta-trc',
    authorityId: 'fta-ae',
    title: 'UAE Federal Tax Authority Tax Residency Certificate (TRC) & Section 6(1A) Caution',
    plainLanguage:
      'Although the UAE has no personal wage income tax, UAE residents often apply via EmaraTax / UAE Pass for a UAE TRC to support DTAA documentation—while checking Indian Section 6(1A) deemed residency rules.',
    statutoryDetail:
      'Verify UAE Cabinet Decision No. 85 of 2022 residency thresholds (183-day or 90-day with UAE employment/residence ties) on FTA’s portal, and verify Indian CBDT circulars on treaty "liable to tax" interpretation.',
    actionableGuidance:
      'Authenticate directly on tax.gov.ae via UAE Pass if requesting a TRC, and obtain professional CA sign-off if Indian-source income exceeds INR 15 lakh.',
    uncertainties: [
      'Interaction between UAE zero personal wage tax, Section 6(1A) deemed residency, and "liable to tax" under India–UAE DTAA is nuanced and requires professional advice.',
    ],
  },
  {
    id: 'rule-dest-sg-iras',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-SG'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-sg-iras-residency',
    authorityId: 'iras-sg',
    title: 'Singapore IRAS Individual Tax Residency & Certificate of Residence (COR)',
    plainLanguage:
      'IRAS assesses tax residency on a calendar-year basis (183 days or qualitative ties / 2- or 3-year administrative concessions). Singapore COR is requested via myTax Portal using Singpass.',
    statutoryDetail:
      'Verify whether IRAS treats an assignment straddling two calendar years as resident under the 2-year administrative concession and confirm Limitation of Benefits conditions for India–Singapore DTA.',
    actionableGuidance:
      'Log into IRAS myTax Portal directly with Singpass to verify residency notices and COR applications.',
    uncertainties: [
      'Short employment exercises under 60 days vs 61–182 days carry distinct IRAS exemption vs non-resident flat-rate considerations.',
    ],
  },
  {
    id: 'rule-dest-de-stale-fixture',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-DE'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-de-bzst-stale',
    authorityId: 'bzst-de',
    title: 'Germany Residency & BZSt Treaty Documentation (Stale Record — Check Directly)',
    plainLanguage:
      'German tax residency turns on having a domicile (Wohnsitz) or habitual abode (gewöhnlicher Aufenthalt). Because this local verification fixture is stale, specific operational steps are withheld.',
    statutoryDetail:
      'Refer directly to Bundeszentralamt für Steuern (bzst.de) and your local Finanzamt for current Ansässigkeitsbescheinigung (TRC) workflows.',
    actionableGuidance:
      'Do not rely on cached operational steps here—open the canonical BZSt source link to confirm current rules.',
    uncertainties: [
      'Stale verification date (>60 days for high-impact rule); awaiting human maintainer re-verification.',
    ],
  },
  {
    id: 'rule-dest-ca-conflict-fixture',
    layer: RULE_LAYERS.DESTINATION_COUNTRY_LAW,
    countryPairIds: ['IN-CA'],
    taxCategoryIds: [
      TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    ],
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
    sourceId: 'src-ca-cra-tiebreaker-b',
    authorityId: 'cra-ca',
    title: 'Canada Residency Ties & CRA Certificate of Residency (Conflicting Source Fixture)',
    plainLanguage:
      'Indexed procedural notes on whether NR73 residency determination requests are required before requesting a CRA Certificate of Residency are currently in conflict and suppressed.',
    statutoryDetail:
      'Primary CRA guidance focuses on factual residential ties, while a conflicting secondary note requires reconciliation against current CRA procedures.',
    actionableGuidance:
      'Confirm directly on canada.ca/en/revenue-agency or consult a Canadian CPA rather than relying on conflicting summary notes.',
    uncertainties: [
      'Active conflict detected between src-ca-cra-tiebreaker-a and src-ca-cra-tiebreaker-b.',
    ],
  },
  // Private-provider policies (explicitly separated!)
  {
    id: 'rule-private-ad-bank-remittance',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [
      TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
      TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    ],
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
    sourceId: 'src-private-ad-bank-policy',
    authorityId: 'ad-bank-private',
    title: 'AD-I Bank Operational Checklists (Form 15CA / 15CB & NRO/NRE Reclassification)',
    plainLanguage:
      'Indian banks enforce their own documentation checklists for converting accounts to NRO/NRE or repatriating funds (often requesting Form 15CA, CA-certified Form 15CB, and TRC copies).',
    statutoryDetail:
      'Bank intake checklists are commercial/operational risk controls implementing RBI FEMA rules—they do NOT constitute binding Income-tax Act assessments or guarantee DTAA relief.',
    actionableGuidance:
      'Confirm bank-specific documentation checklists with your branch while keeping statutory tax filings verified separately with CBDT/CA.',
    uncertainties: [],
  },
  {
    id: 'rule-private-mobility-tax-prep',
    layer: RULE_LAYERS.PRIVATE_PROVIDER_POLICIES,
    countryPairIds: ['IN-US', 'IN-GB', 'IN-AE', 'IN-SG', 'IN-DE', 'IN-CA', 'IN-XX'],
    taxCategoryIds: [
      TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
      TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    ],
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
    sourceId: 'src-private-mobility-policy',
    authorityId: 'employer-mobility-private',
    title: 'Employer Tax Equalisation Policies & Commercial E-Filing Platform Terms',
    plainLanguage:
      'Corporate tax-equalisation or relocation agreements determine how an employer reimburses or adjusts net pay—not what statutory taxes governments assess.',
    statutoryDetail:
      'Review commercial software engagement terms and employer mobility handbooks separately from statutory CBDT/IRS/HMRC/FTA/IRAS requirements.',
    actionableGuidance:
      'Check personally that statutory returns and Form 67/Form 10F deadlines are met even when an employer engages a vendor.',
    uncertainties: [],
  },
]);

export const INCOME_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-day-count-log',
    category: TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
    title: 'Compile physical entry and exit dates for India (1 Apr–31 Mar) and destination tax year',
    detail: 'Keep exact arrival/departure day totals locally without entering passport numbers.',
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
  },
  {
    id: 'chk-bank-nro-nre-status',
    category: TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
    title: 'Check whether Indian bank accounts are redesignated (NRO / NRE) under FEMA',
    detail: 'Distinguish FEMA residency conversion duties from Income-tax Act residential status.',
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
  },
  {
    id: 'chk-ais-26as-reconcile',
    category: TAX_CATEGORIES.BANK_INTEREST_NRO_NRE,
    title: 'Review AIS and Form 26AS directly on the official Income Tax e-Filing portal',
    detail: 'Verify TDS reported by banks, tenants, or property buyers directly after logging in on incometax.gov.in.',
    pathwayType: PATHWAY_TYPES.AUTHENTICATION_PATHWAY,
  },
  {
    id: 'chk-salary-split-evidence',
    category: TAX_CATEGORIES.SALARY_EMPLOYMENT_INCOME,
    title: 'Collect foreign wage statements (W-2 / P60 / IR8A / salary certificates) & assignment letters',
    detail: 'Note where workdays were physically performed and check whether ESOP/RSU grants vested across borders.',
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
  },
  {
    id: 'chk-property-state-deed',
    category: TAX_CATEGORIES.CAPITAL_GAINS_PROPERTY,
    title: 'Gather State IGR registered deed extracts and municipal receipts for Indian property',
    detail: 'Separate state title/stamp documentation from Central Section 195 TDS and capital gains rules.',
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
  },
  {
    id: 'chk-pension-articles',
    category: TAX_CATEGORIES.PENSION_SOCIAL_SECURITY,
    title: 'Check treaty Pension & Government Service articles and Section 89A deferral rules',
    detail: 'Flag foreign retirement accounts (401k, IRA, SIPP, CPF, Super) for specialist cross-border advice.',
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
  },
  {
    id: 'chk-ftc-trc-10f-67',
    category: TAX_CATEGORIES.FOREIGN_TAX_CREDIT_TRC,
    title: 'Sequence TRC request -> electronic Form 10F -> Form 67 & foreign tax payment proof',
    detail: 'Ensure official portal filings are prepared without missing required foreign tax payment certificates.',
    pathwayType: PATHWAY_TYPES.FILING_REQUIREMENT,
  },
  {
    id: 'chk-ca-cpa-escalation',
    category: TAX_CATEGORIES.RESIDENCY_STATUS_DETERMINATION,
    title: 'Book qualified CA (ICAI) and/or destination CPA review for dual residency or tie-breakers',
    detail: 'Mandatory safeguard whenever day counts are close to thresholds, rules conflict, or foreign assets exist.',
    pathwayType: PATHWAY_TYPES.PROFESSIONAL_ADVICE,
  },
]);

export const FTC_DOCUMENTATION_ITEMS = Object.freeze([
  {
    id: 'ftc-doc-trc',
    stepOrder: 1,
    documentName: 'Foreign Tax Residency Certificate (TRC)',
    authoritySource: 'Destination tax authority (IRS Form 6166 / HMRC COR / UAE FTA TRC / IRAS COR)',
    purpose: 'Prerequisite evidence under Section 90(4) of the Indian Income-tax Act to claim treaty benefits.',
    note: 'Processing times vary by destination authority; request early in the filing cycle.',
  },
  {
    id: 'ftc-doc-10f',
    stepOrder: 2,
    documentName: 'Electronic Form 10F',
    authoritySource: 'CBDT Income Tax e-Filing Portal (incometax.gov.in)',
    purpose: 'Supplies statutory particulars under Section 90(5) / Rule 21AB where TRC omits prescribed details.',
    note: 'Generated directly on the official portal; never share portal OTPs or passwords with third parties.',
  },
  {
    id: 'ftc-doc-tax-paid-proof',
    stepOrder: 3,
    documentName: 'Proof of Foreign Tax Paid / Withheld',
    authoritySource: 'Foreign tax authority assessment/transcript or signed employer/withholding certificate',
    purpose: 'Supports Rule 128(8) verification of tax actually paid/deducted abroad.',
    note: 'Match income nature, foreign tax component, and currency conversion date rules carefully.',
  },
  {
    id: 'ftc-doc-form67',
    stepOrder: 4,
    documentName: 'Form 67 (Statement of Foreign Income & Tax Credit)',
    authoritySource: 'CBDT Income Tax e-Filing Portal (Rule 128)',
    purpose: 'Required Indian filing statement before claiming Foreign Tax Credit in your ITR.',
    note: 'Verify current Rule 128(9) filing-window rules on incometax.gov.in before return submission.',
  },
]);

export const ESCALATION_TRIGGERS = Object.freeze([
  {
    id: 'esc-dual-residency',
    trigger: 'Dual residency in India and destination country in the same or overlapping tax year',
    recommendedSpecialist: 'Dual-qualified Indian Chartered Accountant (ICAI) + Destination CPA / Tax Attorney',
    questionsToPrepare: [
      'Which Article 4 tie-breaker factors (permanent home, family/economic centre, habitual abode) apply?',
      'Which country has primary vs secondary taxing rights for each income category?',
    ],
  },
  {
    id: 'esc-tax-year-mismatch',
    trigger: 'Non-aligned tax years (e.g., India Apr–Mar vs US/SG/CA/DE Jan–Dec calendar year)',
    recommendedSpecialist: 'Cross-border CA / CPA familiar with Rule 128 FTC matching',
    questionsToPrepare: [
      'How should foreign taxes withheld across two calendar years be apportioned to Indian FY Form 67 claims?',
      'Is an amended return or timing adjustment needed if foreign final assessment arrives later?',
    ],
  },
  {
    id: 'esc-120-day-6-1a',
    trigger: 'India stay between 60–181 days, Indian-source income concerns, or UAE/low-tax Section 6(1A) review',
    recommendedSpecialist: 'Indian Chartered Accountant specialising in NRI taxation',
    questionsToPrepare: [
      'Does Explanation 1(b) 120-day threshold or Section 6(1A) deemed residency apply, and would status be RNOR rather than ROR?',
      'What supporting travel and Indian-source income records should be retained?',
    ],
  },
  {
    id: 'esc-property-esop-pension',
    trigger: 'Indian property sale (Section 195 / Form 13), cross-border RSUs/ESOPs, or foreign retirement distributions',
    recommendedSpecialist: 'Indian CA + Destination Tax Specialist',
    questionsToPrepare: [
      'Should a Form 13 Lower/Nil TDS application be filed before property sale completion?',
      'How do Section 89A / PFIC / foreign pension treaty rules treat retirement funds?',
    ],
  },
]);

export const GLOSSARY_ITEMS = Object.freeze([
  {
    term: 'Resident and Ordinarily Resident (ROR)',
    plainLanguage:
      'An Indian tax residency category under Section 6 where global income is generally taxable in India, subject to DTAA relief or Foreign Tax Credit.',
  },
  {
    term: 'Resident but Not Ordinarily Resident (RNOR)',
    plainLanguage:
      'A transitional Indian tax residency status where generally Indian-sourced income and foreign business income controlled from India are taxable, while passive foreign income outside India is normally outside Indian scope.',
  },
  {
    term: 'Non-Resident (NR)',
    plainLanguage:
      'An Indian income-tax status (distinct from FEMA NRI status) where generally only income earned, received, or deemed to accrue in India is taxable in India.',
  },
  {
    term: 'Double Taxation Avoidance Agreement (DTAA)',
    plainLanguage:
      'A bilateral treaty between India and another country that allocates taxing rights, caps withholding tax rates on certain income, and provides tie-breaker and relief mechanisms.',
  },
  {
    term: 'Tax Residency Certificate (TRC)',
    plainLanguage:
      'An official certificate issued by a country’s tax authority confirming that you are a tax resident there for treaty purposes (required under Section 90(4)).',
  },
  {
    term: 'Form 10F',
    plainLanguage:
      'An electronic statutory form filed on India’s Income Tax portal providing details (such as TIN and nationality/status) alongside a foreign TRC.',
  },
  {
    term: 'Form 67 (Rule 128)',
    plainLanguage:
      'The Indian e-Filing statement required to document foreign income and foreign taxes paid when claiming Foreign Tax Credit in an Indian tax return.',
  },
  {
    term: 'Article 4 Tie-Breaker Rule',
    plainLanguage:
      'A sequence of treaty tests (permanent home, centre of vital interests, habitual abode, nationality) used by tax authorities/advisors when domestic laws of both countries classify you as resident simultaneously.',
  },
  {
    term: 'Section 91 Unilateral Relief',
    plainLanguage:
      'Indian statutory relief that may be examined by a CA when double taxation arises with a country that does NOT have a DTAA with India.',
  },
  {
    term: 'Form 15CA / Form 15CB',
    plainLanguage:
      'Income-tax remittance declaration (15CA) and CA certificate (15CB) frequently required by Indian AD-I commercial banks before remitting taxable funds abroad.',
  },
]);

export const TIMELINE_MILESTONE_TEMPLATES = Object.freeze([
  {
    id: 'tl-travel-log',
    phase: '1 · Presence & Document Preparation',
    title: 'Compile India & destination arrival/departure day log',
    timingGuidance: 'Ongoing across Indian FY (1 Apr – 31 Mar) and destination tax year',
    authorityRef: 'Self-tracked travel log (no passport scans stored here)',
  },
  {
    id: 'tl-trc-request',
    phase: '2 · Treaty Residency Evidence',
    title: 'Check eligibility & request destination Tax Residency Certificate (TRC)',
    timingGuidance: 'Before claiming treaty withholding relief or submitting Form 10F',
    authorityRef: 'Destination Tax Authority (IRS / HMRC / FTA / IRAS / etc.)',
  },
  {
    id: 'tl-form-10f',
    phase: '3 · Indian Treaty Declaration',
    title: 'Prepare details for electronic Form 10F on official e-Filing portal',
    timingGuidance: 'Before invoking DTAA rates on Indian payers/banks or ITR filing',
    authorityRef: 'CBDT Income Tax e-Filing Portal',
  },
  {
    id: 'tl-foreign-proof',
    phase: '4 · Foreign Tax Credit Evidence',
    title: 'Gather foreign withholding / tax-paid proof and verify Form 67 schedule',
    timingGuidance: 'Prior to Indian ITR filing window (verify current Rule 128 dates on incometax.gov.in)',
    authorityRef: 'Destination Tax Authority + CBDT Rule 128',
  },
  {
    id: 'tl-professional-review',
    phase: '5 · Specialist Sign-Off & Official Filing',
    title: 'Review dual-residency, state property deeds, and Form 67/ITR with licensed CA/CPA',
    timingGuidance: 'Before submitting any official return on government portals',
    authorityRef: 'User-controlled official portal submission',
  },
]);

export const UI_COPY = Object.freeze({
  pageEyebrow: 'CIVIC HELP SETU · CROSS-BORDER TAX RESOURCE NAVIGATOR',
  pageTitle: 'Overseas Indian Tax Residency & DTAA Resource Navigator',
  pageSubtitle:
    'Explore official Indian central, state, destination-country, and private-policy boundaries by country pair. Prepare residency-day logs, Foreign Tax Credit evidence checklists, and exportable timelines without calculating tax or predicting outcomes.',
});
