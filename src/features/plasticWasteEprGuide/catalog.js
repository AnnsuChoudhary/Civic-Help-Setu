/**
 * @file catalog.js
 * @description Official government reference catalog, jurisdiction-tier rules,
 * role-specific verification pathways, document checklists, and clearly labeled
 * privacy-safe sample records for the Plastic Waste Extended Producer
 * Responsibility (EPR) Certificate Verification Guide (#6479).
 *
 * IMPORTANT:
 * - No live government registry or portal integration exists in this guide.
 * - `official_reference` entries link to public government/statutory portals.
 * - `illustrative_demo` entries are fictional sample records with no real
 *   entities, phone numbers, emails, street addresses, fees, or credentials.
 */

export const DEFAULT_AS_OF_DATE = '2026-12-28';
export const STALE_AFTER_DAYS = 180;

export const DATA_KINDS = Object.freeze({
  OFFICIAL_REFERENCE: 'official_reference',
  ILLUSTRATIVE_DEMO: 'illustrative_demo',
});

export const VERIFICATION_STATUSES = Object.freeze({
  verified: {
    id: 'verified',
    label: 'Reviewed reference',
    shortLabel: 'Reviewed',
    symbol: '✓',
    tone: 'verified',
    description:
      'Metadata and official link were reviewed on the displayed date. Re-check the live government portal before relying on it.',
  },
  stale: {
    id: 'stale',
    label: 'Potentially stale',
    shortLabel: 'Stale',
    symbol: '!',
    tone: 'warning',
    description:
      'Last reviewed more than 180 days ago. Rule versions, portal URLs, or certificate statuses may have changed.',
  },
  unavailable: {
    id: 'unavailable',
    label: 'Source unavailable',
    shortLabel: 'Unavailable',
    symbol: '×',
    tone: 'danger',
    description:
      'The referenced portal page or record link could not be loaded or is missing. Unavailable data does NOT prove non-compliance.',
  },
  conflicting: {
    id: 'conflicting',
    label: 'Conflicting records',
    shortLabel: 'Conflict',
    symbol: '≠',
    tone: 'danger',
    description:
      'National and state records show different statuses or effective dates. Confirm directly with CPCB or the SPCB/PCC.',
  },
  incomplete: {
    id: 'incomplete',
    label: 'Incomplete metadata',
    shortLabel: 'Incomplete',
    symbol: '?',
    tone: 'warning',
    description:
      'Missing publication date, reporting period, or version label. Do not draw legal conclusions from incomplete public extracts.',
  },
  superseded: {
    id: 'superseded',
    label: 'Superseded version',
    shortLabel: 'Superseded',
    symbol: '↺',
    tone: 'superseded',
    description:
      'Replaced by a newer portal notice, amendment, or updated record version. Check the referenced successor entry.',
  },
});

export const JURISDICTION_TIERS = Object.freeze([
  {
    id: 'national',
    label: 'National / Central',
    authority: 'MoEFCC & CPCB',
    summary:
      'Statutory Plastic Waste Management (PWM) Rules, Schedule II EPR Guidelines, Common EPR Portal registration for multi-state PIBOs, and centralized certificate ledger.',
  },
  {
    id: 'state',
    label: 'State / UT Board',
    authority: 'SPCB / PCC',
    summary:
      'Registration & review for single-state / two-state PIBOs, Plastic Waste Processors (PWPs), Consent to Establish/Operate (CTE/CTO), and state enforcement notices.',
  },
  {
    id: 'district',
    label: 'District / Local Body',
    authority: 'District Admin / ULB / Gram Panchayat',
    summary:
      'Waste segregation, Material Recovery Facilities (MRFs), single-use plastic (SUP) field checks, local waste-assessment reporting, and regional inspections.',
  },
  {
    id: 'department',
    label: 'Related Department / Grievance',
    authority: 'DARPG (CPGRAMS) / State Environment Dept.',
    summary:
      'Policy notifications, gazette amendments, and formal public grievance or correction escalation when records appear inconsistent or delayed.',
  },
]);

export const ENTITY_ROLES = Object.freeze([
  { id: 'citizen', label: 'Citizen / Public Observer' },
  { id: 'pibo', label: 'Producer / Importer / Brand Owner (PIBO)' },
  { id: 'pwp', label: 'Plastic Waste Processor (PWP)' },
  { id: 'ulb', label: 'Local Body / District Officer' },
]);

export const RECORD_TYPES = Object.freeze([
  { id: 'registration', label: 'Registration record' },
  { id: 'epr_certificate', label: 'EPR credit / certificate disclosure' },
  { id: 'annual_return', label: 'Annual return / target filing' },
  { id: 'compostable_cert', label: 'Compostable / biodegradable certificate' },
  { id: 'enforcement_notice', label: 'Public notice / rule update' },
]);

export const STATE_OPTIONS = Object.freeze([
  { code: 'ALL', name: 'All States / UTs', boardAcronym: 'CPCB / SPCB / PCC' },
  { code: 'MH', name: 'Maharashtra', boardAcronym: 'MPCB' },
  { code: 'TN', name: 'Tamil Nadu', boardAcronym: 'TNPCB' },
  { code: 'KA', name: 'Karnataka', boardAcronym: 'KSPCB (Karnataka)' },
  { code: 'KL', name: 'Kerala', boardAcronym: 'KSPCB (Kerala)' },
  { code: 'GJ', name: 'Gujarat', boardAcronym: 'GPCB' },
  { code: 'DL', name: 'Delhi (NCT)', boardAcronym: 'DPCC' },
  { code: 'UP', name: 'Uttar Pradesh', boardAcronym: 'UPPCB' },
]);

export const OFFICIAL_SOURCE_REFERENCES = Object.freeze([
  {
    id: 'src-cpcb-common-epr',
    title: 'CPCB Common EPR Portal (Unified Plastic EPR Gateway)',
    authority: 'Central Pollution Control Board (CPCB), MoEFCC',
    jurisdictionTier: 'national',
    state: 'National',
    category: 'portal',
    url: 'https://epr.cpcb.gov.in/',
    publishedAt: '2025-07-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Primary unified portal for EPR registration, public disclosures, annual returns, and EPR certificate workflows. Replaces standalone legacy plastic EPR logins.',
  },
  {
    id: 'src-cpcb-pwm-dashboard',
    title: 'CPCB Plastic Waste Management (PWM) Dashboard',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'national',
    state: 'National',
    category: 'dashboard',
    url: 'https://pwm.cpcb.gov.in/',
    publishedAt: '2022-07-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Public dashboard tracking Single-Use Plastic (SUP) elimination and Plastic Waste Management Rules implementation across states and local bodies.',
  },
  {
    id: 'src-cpcb-legacy-plastic',
    title: 'Legacy Plastic EPR Portal URL (Superseded / Redirected)',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'national',
    state: 'National',
    category: 'portal',
    url: 'https://eprplastic.cpcb.gov.in/',
    publishedAt: '2022-04-05',
    lastVerifiedAt: '2025-06-15',
    verificationStatus: 'superseded',
    supersededById: 'src-cpcb-common-epr',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Older standalone plastic packaging EPR URL. Verify current redirects and always prefer the unified Common EPR Portal (epr.cpcb.gov.in).',
  },
  {
    id: 'src-cpcb-main',
    title: 'CPCB Official Website (Rules, Guidelines & Directions)',
    authority: 'Central Pollution Control Board (CPCB)',
    jurisdictionTier: 'national',
    state: 'National',
    category: 'rules',
    url: 'https://cpcb.nic.in/',
    publishedAt: '2024-03-14',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Official repository for CPCB technical guidelines, SOPs, compostable/biodegradable certification notices, and public circulars.',
  },
  {
    id: 'src-moefcc',
    title: 'MoEFCC Official Portal (Plastic Waste Management Amendments)',
    authority: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
    jurisdictionTier: 'department',
    state: 'National',
    category: 'rules',
    url: 'https://moef.gov.in/',
    publishedAt: '2025-01-29',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Publishes gazette notifications amending the Plastic Waste Management Rules, 2016 (including 2022 EPR Guidelines, 2024 compostable amendments, and 2025 Rule 11 QR/barcode provisions).',
  },
  {
    id: 'src-india-code',
    title: 'India Code — Environment (Protection) Act, 1986 & Subordinate Rules',
    authority: 'Legislative Department, Ministry of Law and Justice',
    jurisdictionTier: 'department',
    state: 'National',
    category: 'statute',
    url: 'https://www.indiacode.nic.in/',
    publishedAt: '1986-05-23',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Authoritative digital text of the parent Act and links to notified environmental rules. Confirm the latest amendment notification date before citing.',
  },
  {
    id: 'src-cpgrams',
    title: 'CPGRAMS Public Grievance Redressal Portal',
    authority: 'DARPG, Government of India',
    jurisdictionTier: 'department',
    state: 'National',
    category: 'grievance',
    url: 'https://pgportal.gov.in/',
    publishedAt: '2020-01-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Centralized public grievance channel when official clarification or correction requests go unanswered. Do not include secrets or unredacted personal documents in public notes.',
  },
  {
    id: 'src-mpcb',
    title: 'Maharashtra Pollution Control Board (MPCB)',
    authority: 'MPCB, Government of Maharashtra',
    jurisdictionTier: 'state',
    state: 'Maharashtra',
    category: 'state_board',
    url: 'https://www.mpcb.gov.in/',
    publishedAt: '2024-01-10',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board notices, regional office jurisdictions, CTE/CTO consents, and plastic waste processor disclosures for Maharashtra.',
  },
  {
    id: 'src-tnpcb',
    title: 'Tamil Nadu Pollution Control Board (TNPCB)',
    authority: 'TNPCB, Government of Tamil Nadu',
    jurisdictionTier: 'state',
    state: 'Tamil Nadu',
    category: 'state_board',
    url: 'https://tnpcb.gov.in/',
    publishedAt: '2024-02-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board portal for Tamil Nadu PIBOs, PWPs, single-use plastic restrictions, and regional enforcement contacts.',
  },
  {
    id: 'src-kspcb-ka',
    title: 'Karnataka State Pollution Control Board (KSPCB)',
    authority: 'KSPCB, Government of Karnataka',
    jurisdictionTier: 'state',
    state: 'Karnataka',
    category: 'state_board',
    url: 'https://kspcb.gov.in/',
    publishedAt: '2024-01-15',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board portal for Karnataka plastic waste rules, processor registrations, and regional office directories.',
  },
  {
    id: 'src-kspcb-kl',
    title: 'Kerala State Pollution Control Board (KSPCB)',
    authority: 'KSPCB, Government of Kerala',
    jurisdictionTier: 'state',
    state: 'Kerala',
    category: 'state_board',
    url: 'https://kspcb.kerala.gov.in/',
    publishedAt: '2024-01-20',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board disclosures, local-body coordination guidance, and plastic processor consent information for Kerala.',
  },
  {
    id: 'src-gpcb',
    title: 'Gujarat Pollution Control Board (GPCB)',
    authority: 'GPCB, Government of Gujarat',
    jurisdictionTier: 'state',
    state: 'Gujarat',
    category: 'state_board',
    url: 'https://gpcb.gujarat.gov.in/',
    publishedAt: '2024-02-05',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board notices, regional offices, and industrial/recycler consent tracking for Gujarat.',
  },
  {
    id: 'src-dpcc',
    title: 'Delhi Pollution Control Committee (DPCC)',
    authority: 'DPCC, Government of NCT of Delhi',
    jurisdictionTier: 'state',
    state: 'Delhi (NCT)',
    category: 'state_board',
    url: 'https://dpcc.delhi.gov.in/',
    publishedAt: '2024-03-01',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'Pollution Control Committee notices, single-use plastic enforcement, and registration guidance for NCT of Delhi.',
  },
  {
    id: 'src-uppcb',
    title: 'Uttar Pradesh Pollution Control Board (UPPCB)',
    authority: 'UPPCB, Government of Uttar Pradesh',
    jurisdictionTier: 'state',
    state: 'Uttar Pradesh',
    category: 'state_board',
    url: 'https://www.uppcb.com/',
    publishedAt: '2024-01-12',
    lastVerifiedAt: '2026-12-28',
    verificationStatus: 'verified',
    dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    scopeNote:
      'State board portal for Uttar Pradesh regional offices, PWM compliance notices, and waste processor consents.',
  },
]);

export const JURISDICTION_RULES = Object.freeze([
  {
    id: 'rule-nat-pwm-2022',
    jurisdictionTier: 'national',
    state: 'National',
    title: 'PWM Amendment Rules, 2022 — Schedule II EPR Framework',
    effectiveDate: '2022-02-16',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-cpcb-common-epr',
    summary:
      'Establishes legally binding EPR obligations for plastic packaging across rigid, flexible, multilayered, and compostable categories, plus annual return and recycling target rules.',
  },
  {
    id: 'rule-nat-sup-ban',
    jurisdictionTier: 'national',
    state: 'National',
    title: 'Identified Single-Use Plastic (SUP) Prohibition',
    effectiveDate: '2022-07-01',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-cpcb-pwm-dashboard',
    summary:
      'Prohibits specified low-utility, high-litter single-use plastic items nationwide. Separate from packaging EPR registration and tracked on the CPCB PWM Dashboard.',
  },
  {
    id: 'rule-nat-2024-compostable',
    jurisdictionTier: 'national',
    state: 'National',
    title: 'PWM Amendment Rules, 2024 — Biodegradable & Compostable Certification',
    effectiveDate: '2024-03-14',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-cpcb-main',
    summary:
      'Requires manufacturers of compostable or biodegradable plastic items to hold CPCB certification and report market quantities; strengthens local-body waste assessment reporting.',
  },
  {
    id: 'rule-nat-2025-rule11',
    jurisdictionTier: 'national',
    state: 'National',
    title: 'PWM Amendment Rules, 2025 — Rule 11 QR / Barcode Traceability',
    effectiveDate: '2025-07-01',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-moefcc',
    summary:
      'Allows PIBOs to furnish mandatory packaging details via barcodes, QR codes, product information brochures, or equivalent unique numbers reported to CPCB.',
  },
  {
    id: 'rule-state-spcb-scope',
    jurisdictionTier: 'state',
    state: 'All States / UTs',
    title: 'Single-State / Two-State PIBOs & All PWPs — SPCB/PCC Authority',
    effectiveDate: '2022-02-16',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-cpcb-common-epr',
    summary:
      'PIBOs operating in one or two States/UTs apply through the respective SPCB/PCC. Multi-state PIBOs (more than two States/UTs) register with CPCB. All PWPs register with the host SPCB/PCC.',
  },
  {
    id: 'rule-district-ulb',
    jurisdictionTier: 'district',
    state: 'All States / UTs',
    title: 'District & ULB Operational Role',
    effectiveDate: '2022-07-01',
    lastVerifiedAt: '2026-12-28',
    sourceId: 'src-cpcb-pwm-dashboard',
    summary:
      'Urban Local Bodies (ULBs), Gram Panchayats, and district enforcement teams manage segregated collection, MRFs, SUP market checks, and local waste-management reporting. They do not issue central EPR certificates.',
  },
]);

export const ROLE_PATHWAYS = Object.freeze([
  {
    id: 'citizen',
    roleLabel: 'Citizen / Public Observer',
    whoFor:
      'Residents, researchers, journalists, and community groups checking whether published plastic EPR information matches official disclosures.',
    primaryAuthority: 'CPCB Common EPR Portal + Host SPCB/PCC',
    steps: [
      'Confirm whether the item or entity involves packaging EPR registration, a processor consent, compostable certification, or an SUP ban—each is a separate record.',
      'Identify the correct jurisdiction: multi-state PIBOs appear under CPCB; 1–2 state PIBOs and local PWPs fall under the respective SPCB/PCC.',
      'Open the official portal link (epr.cpcb.gov.in or the state board site) and check the rule version, reporting period, and publication date.',
      'Verify any QR code or barcode label mentioned under Rule 11 (2025 amendment) against official packaging disclosure instructions.',
      'Do not treat a missing or delayed public row as automatic proof of illegality; document the gap neutrally with the date checked.',
    ],
    documentsToCheck: [
      'Entity public name and category (Producer / Importer / Brand Owner / Processor)',
      'Applicable financial year / reporting period stated on the disclosure',
      'Official portal URL and screenshot timestamp of what was viewed',
      'Rule version or gazette notification effective date cited',
      'Label markings (polymer type, thickness claim, compostable certificate claim, or QR/barcode)',
    ],
    escalationNote:
      'For clarification or suspected errors in public listings, write to the relevant SPCB/PCC regional office or submit a factual enquiry via CPGRAMS—never post personal data in public notes.',
  },
  {
    id: 'pibo',
    roleLabel: 'Producer / Importer / Brand Owner (PIBO)',
    whoFor:
      'Entities manufacturing, importing, or selling packaged goods who want to double-check official registration categories, certificate disclosures, and return timelines.',
    primaryAuthority: 'CPCB (3+ States/UTs) or SPCB/PCC (1–2 States/UTs)',
    steps: [
      'Confirm your operational footprint: 1–2 States/UTs route to the SPCB/PCC; more than 2 States/UTs route to CPCB.',
      'Verify active login and category classification (Producer, Importer, Brand Owner) exclusively on the unified Common EPR Portal (epr.cpcb.gov.in).',
      'Separately confirm registration validity, annual category-wise targets (Cat I–IV), EPR certificates procured/transferred, and filed annual returns.',
      'Check Rule 11 (2025 amendment) packaging disclosure options (QR/barcode, brochures, or unique IDs) and reporting requirements.',
      'Retain official portal acknowledgements and invoice/transfer logs; use official portal grievance channels for mismatches.',
    ],
    documentsToCheck: [
      'Official EPR registration record (do NOT store live registration IDs in public tools)',
      'State-wise operational footprint summary for CPCB vs SPCB/PCC routing',
      'Category-wise plastic packaging volume records and recycled content disclosures',
      'EPR certificate transfer acknowledgements issued through the official portal',
      'Annual return acknowledgement and Rule 11 labeling compliance record',
    ],
    escalationNote:
      'This guide does NOT submit applications, verify legal eligibility, or calculate statutory Environmental Compensation (EC). Confirm requirements with the official portal and qualified advisors.',
  },
  {
    id: 'pwp',
    roleLabel: 'Plastic Waste Processor (PWP)',
    whoFor:
      'Recyclers, waste-to-energy units, co-processors, and compostable/biodegradable manufacturers verifying consent and registration records.',
    primaryAuthority: 'Host SPCB / PCC (+ CPCB for compostable certification)',
    steps: [
      'Check the processor’s Consent to Establish / Operate (CTE/CTO) status with the host State Pollution Control Board or PCC regional office.',
      'Confirm registration on the unified Common EPR Portal under the matching processing category (recycling, co-processing, waste-to-energy, etc.).',
      'If producing compostable or biodegradable items, separately check CPCB certification status under the 2024 Amendment Rules.',
      'Reconcile published processing capacity, validity period, and annual returns against official portal acknowledgements.',
      'Document any discrepancy between state consent records and central portal snapshots before raising a correction enquiry.',
    ],
    documentsToCheck: [
      'State Board CTE/CTO validity period and regional office jurisdiction',
      'Processing category and authorized annual capacity',
      'CPCB certificate reference (if claiming compostable or biodegradable status)',
      'Official portal EPR certificate generation and transfer summary',
      'Periodic inspection or compliance submission acknowledgements',
    ],
    escalationNote:
      'An active CTE/CTO alone does not automatically mean an EPR certificate credit is valid, and vice versa. Check both state consent and central portal disclosures.',
  },
  {
    id: 'ulb',
    roleLabel: 'Local Body / District Officer',
    whoFor:
      'Municipal staff, district coordinators, and field inspectors distinguishing local enforcement duties from central EPR registration records.',
    primaryAuthority: 'District Admin / ULB + Host SPCB/PCC',
    steps: [
      'Separate local enforcement tasks (SUP item bans, waste segregation, MRFs, carry-bag thickness checks) from central EPR registration records.',
      'When inspecting a unit or supplier claiming EPR registration or compostable status, cross-check against official CPCB or SPCB/PCC portals rather than unverified PDFs.',
      'Record observation dates, reporting periods, and source URLs cleanly—without capturing bystanders’ personal data or unredacted IDs.',
      'Coordinate regional enforcement referrals or consent queries through the designated SPCB/PCC district/regional office.',
      'Use official PWM Dashboard reporting formats for periodic local-body waste assessment submissions.',
    ],
    documentsToCheck: [
      'Official CPCB / SPCB portal verification timestamp',
      'SUP banned-item checklist vs packaging EPR applicability',
      'Host ULB / Gram Panchayat waste-collection and MRF summary',
      'Processor consent/registration status from host SPCB/PCC',
      'Factual inspection note without unsupported legal accusations',
    ],
    escalationNote:
      'This civic explainer does not replace official departmental SOPs, sampling protocols, or legal show-cause procedures.',
  },
]);

/**
 * Fictional sample records demonstrating how official disclosures can appear in
 * different verification states (verified, stale, unavailable, conflicting,
 * incomplete, superseded). None of these represent real companies or permits.
 */
export const DEMO_EPR_RECORDS = Object.freeze([
  {
    id: 'demo-mh-pibo-01',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Deccan PackCo (Fictional)',
    entityRole: 'pibo',
    recordType: 'registration',
    state: 'Maharashtra',
    district: 'Pune (Sample)',
    authority: 'CPCB (multi-state demo)',
    ruleVersion: 'PWM Rules 2016 (2022 EPR & 2025 Rule 11 amendments)',
    reportingPeriod: 'FY 2025–26',
    verificationStatus: 'verified',
    sourceUrl: 'https://epr.cpcb.gov.in/',
    publishedAt: '2026-04-10',
    lastVerifiedAt: '2026-12-10',
    summary:
      'Illustrates a recently reviewed multi-state Brand Owner disclosure routed through the unified Common EPR Portal. Real registrations must be checked directly on epr.cpcb.gov.in.',
    uncertaintyNote: 'Sample record only — no real registration exists.',
  },
  {
    id: 'demo-tn-pwp-02',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Coromandel Plastics Recycling Unit (Fictional)',
    entityRole: 'pwp',
    recordType: 'epr_certificate',
    state: 'Tamil Nadu',
    district: 'Coimbatore (Sample)',
    authority: 'TNPCB (host state board)',
    ruleVersion: 'PWM Rules 2016 (Schedule II EPR)',
    reportingPeriod: 'FY 2024–25',
    verificationStatus: 'stale',
    sourceUrl: 'https://tnpcb.gov.in/',
    publishedAt: '2025-05-02',
    lastVerifiedAt: '2026-03-15',
    summary:
      'Demonstrates a stale snapshot (>180 days old). Capacity, CTO renewal, or EPR certificate balance may have changed since the recorded check date.',
    uncertaintyNote: 'Stale (>180 days) — re-verify live on TNPCB and CPCB portals.',
  },
  {
    id: 'demo-ka-pwp-03',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Sahyadri Bio-Packaging (Fictional)',
    entityRole: 'pwp',
    recordType: 'compostable_cert',
    state: 'Karnataka',
    district: 'Dakshina Kannada (Sample)',
    authority: 'CPCB & KSPCB (Karnataka)',
    ruleVersion: 'PWM Amendment Rules, 2024',
    reportingPeriod: 'FY 2025–26',
    verificationStatus: 'conflicting',
    sourceUrl: 'https://kspcb.gov.in/',
    publishedAt: '2026-08-20',
    lastVerifiedAt: '2026-12-05',
    summary:
      'Demonstrates a conflict where a local flyer cites compostable certification while the state consent extract lists a different product line or effective date.',
    uncertaintyNote: 'Conflicting records — confirm directly with CPCB and KSPCB before relying on claims.',
  },
  {
    id: 'demo-kl-ulb-04',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Malabar Harbour ULB Notice (Fictional)',
    entityRole: 'ulb',
    recordType: 'enforcement_notice',
    state: 'Kerala',
    district: 'Kozhikode (Sample)',
    authority: 'Local Body & KSPCB (Kerala)',
    ruleVersion: 'SUP Prohibition / PWM 2022',
    reportingPeriod: 'Q3 2026',
    verificationStatus: 'unavailable',
    sourceUrl: '',
    publishedAt: '2026-09-01',
    lastVerifiedAt: '2026-11-20',
    summary:
      'Demonstrates an unavailable source link (missing or unreachable circular URL). Absence of a downloadable link is NOT evidence of non-compliance.',
    uncertaintyNote: 'Official circular link unavailable — contact the host ULB or KSPCB regional office.',
  },
  {
    id: 'demo-gj-pibo-05',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Sabarmati Polymer Works (Fictional)',
    entityRole: 'pibo',
    recordType: 'annual_return',
    state: 'Gujarat',
    district: 'Ahmedabad (Sample)',
    authority: 'GPCB (1–2 state demo)',
    ruleVersion: '',
    reportingPeriod: '',
    verificationStatus: 'incomplete',
    sourceUrl: 'https://gpcb.gujarat.gov.in/',
    publishedAt: '',
    lastVerifiedAt: '2026-11-28',
    summary:
      'Demonstrates an incomplete public extract lacking publication date, rule version, and reporting period. Never infer a violation from partial metadata.',
    uncertaintyNote: 'Incomplete metadata — check the exact financial year on the official portal.',
  },
  {
    id: 'demo-dl-cit-06',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Yamuna Packaging Legacy Entry (Fictional)',
    entityRole: 'citizen',
    recordType: 'registration',
    state: 'Delhi (NCT)',
    district: 'Central Delhi (Sample)',
    authority: 'DPCC / Legacy CPCB Portal',
    ruleVersion: 'PWM Rules 2022 (Pre-consolidation)',
    reportingPeriod: 'FY 2023–24',
    verificationStatus: 'superseded',
    sourceUrl: 'https://eprplastic.cpcb.gov.in/',
    publishedAt: '2023-06-01',
    lastVerifiedAt: '2025-05-10',
    summary:
      'Demonstrates a superseded entry pointing to the older standalone plastic EPR portal URL. Always cross-check current records on epr.cpcb.gov.in.',
    uncertaintyNote: 'Superseded by unified Common EPR Portal workflow.',
  },
  {
    id: 'demo-up-pwp-07',
    dataKind: DATA_KINDS.ILLUSTRATIVE_DEMO,
    entityName: 'Sample Awadh Co-Processing Facility (Fictional)',
    entityRole: 'pwp',
    recordType: 'registration',
    state: 'Uttar Pradesh',
    district: 'Lucknow (Sample)',
    authority: 'UPPCB (host state board)',
    ruleVersion: 'PWM Rules 2016 (Schedule II EPR)',
    reportingPeriod: 'FY 2025–26',
    verificationStatus: 'verified',
    sourceUrl: 'https://www.uppcb.com/',
    publishedAt: '2026-07-18',
    lastVerifiedAt: '2026-12-18',
    summary:
      'Illustrates a single-state waste processor listing with both state consent and reporting period visibly dated. Confirm live on UPPCB and CPCB portals.',
    uncertaintyNote: 'Sample record only — not a live government record.',
  },
]);
