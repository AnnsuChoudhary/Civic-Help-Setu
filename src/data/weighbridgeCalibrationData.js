/**
 * @file weighbridgeCalibrationData.js
 * @description Schema-versioned domain catalog, target audiences, permissions, journey states,
 * 5-tier responsible authorities, primary Legal Metrology & market measurement sources,
 * slip preservation & verification-mark checklists, and plain-language glossary for the
 * Public Weighbridge Calibration and Market Measurement Complaint Guide (#4349).
 *
 * Non-Inference & Authoritative Wording Rule:
 * - Authoritative statutory/regulator text is preserved separately from plain-language summaries.
 * - Binding legal requirements are strictly separated from explanatory notes and unverified user reports.
 * - Stale verification dates, source conflicts, missing fields, and awaiting-verification records
 *   are surfaced explicitly and never hidden or fabricated.
 */

export const SCHEMA_VERSION = 'weighbridge-calibration/v1';
export const SOURCE_SCHEMA_VERSION = 'weighbridge-source-registry/v1';
export const DEFAULT_REFERENCE_DATE = '2026-12-23';

export const SETTING_TYPES = Object.freeze([
  {
    id: 'public_weighbridge',
    label: 'Public Weighbridge (Dharmakanta / Lorry Platform)',
    plainLabel: 'Roadside or truck weighbridge (Dharmakanta)',
  },
  {
    id: 'market_retail_scale',
    label: 'Market Retail Counter Scale (Electronic / Beam / Hanging)',
    plainLabel: 'Shop or market counter weighing scale',
  },
  {
    id: 'market_bulk_platform',
    label: 'Municipal / Wholesale Market Platform Scale',
    plainLabel: 'Wholesale sack/crate floor scale in a market',
  },
  {
    id: 'mandi_apmc_weighbridge',
    label: 'Regulated Market Yard (APMC / Mandi) Weighbridge',
    plainLabel: 'Farm produce market-yard weighbridge',
  },
]);

export const VERIFICATION_MARK_STATUSES = Object.freeze([
  {
    id: 'certificate_and_seal_visible',
    label: 'Verification Certificate & Inspector Seal Visible Within Date',
    plainLabel: 'Certificate and stamp visible and within due date',
  },
  {
    id: 'expired_or_past_due',
    label: 'Displayed Certificate Appears Past Next Verification Date',
    plainLabel: 'Certificate date looks expired or past due',
  },
  {
    id: 'unclear_or_damaged_mark',
    label: 'Stamp, Seal, or Certificate Date Illegible / Obstructed',
    plainLabel: 'Stamp or certificate date cannot be read clearly',
  },
  {
    id: 'not_visible_from_public_area',
    label: 'Not Visible From Customer Viewing Area (Unknown)',
    plainLabel: 'Could not see any certificate or seal from outside',
  },
]);

export const BINDING_NATURE = Object.freeze({
  BINDING_REQUIREMENT: 'binding_requirement',
  EXPLANATORY_NOTE: 'explanatory_note',
  UNVERIFIED_SUBMISSION: 'unverified_submission',
});

export const SOURCE_REVIEW_STATES = Object.freeze({
  AWAITING_VERIFICATION: 'awaiting_verification',
  APPROVED: 'approved',
  NEEDS_CORRECTION: 'needs_correction',
  REJECTED: 'rejected',
  RETIRED: 'retired',
});

export const AUTHORITY_LEVELS = Object.freeze([
  { id: 'central', label: 'Central Authority / National Regulator', order: 1 },
  { id: 'state', label: 'State / UT Legal Metrology Controller', order: 2 },
  { id: 'district', label: 'District Officer / Consumer Commission', order: 3 },
  { id: 'municipal', label: 'Municipal Market / Local Urban Body', order: 4 },
  { id: 'institutional', label: 'Institutional Test Centre / Lab / APMC', order: 5 },
]);

export const JOURNEY_STATES = Object.freeze([
  {
    id: 'slip_and_marks',
    label: '1. Preserve Weighment Slip & Verification Marks',
    plainLabel: '1. Save slip details & check verification marks safely',
    description:
      'Record weighment slip numbers, gross/tare/net readings, facility landmarks, and visible Verification Certificate or stamp observations without touching equipment.',
  },
  {
    id: 'safe_evidence_files',
    label: '2. Validate & Strip Metadata From Evidence Files',
    plainLabel: '2. Check slip/certificate photos safely on your device',
    description:
      'Inspect weighment slip or verification notice images/PDFs locally, strip EXIF/GPS/PDF metadata before keeping an evidence index, and review residual pixel risks.',
  },
  {
    id: 'authorities_and_rules',
    label: '3. Search Authorities, Rules & Freshness Alerts',
    plainLabel: '3. Find official rules, offices & freshness warnings',
    description:
      'Search and filter Central, State, District, Municipal, and Institutional sources, inspect binding laws vs. notes, and review stale/conflict warnings.',
  },
  {
    id: 'summary_and_export',
    label: '4. Editable Structured Summary, Review Gate & Export',
    plainLabel: '4. Review summary, print or export without sign-up',
    description:
      'Edit a neutral structured complaint summary, confirm manual review before copying or printing, and export a cited checklist or evidence index without registration.',
  },
  {
    id: 'review_queue_and_appeals',
    label: '5. Source Review Queue, Appeals & Audit Log',
    plainLabel: '5. Flag outdated sources, appeal decisions & view moderation audit',
    description:
      'Submit unverified source flags, appeal rejected/correction items, and (for verified reviewers/admins) moderate records with an append-only audit log.',
  },
]);

export const FEATURE_SPEC = Object.freeze({
  issueNumber: 4349,
  schemaVersion: SCHEMA_VERSION,
  sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
  title: 'Public Weighbridge Calibration and Market Measurement Complaint Guide',
  targetAudiences: Object.freeze([
    'Truck operators, farmers, and traders using public Dharmakanta lorry weighbridges who need to preserve weighment slips and verification certificate details.',
    'Shoppers and wholesale buyers at municipal or regulated markets observing obscured displays, unmarked weights, or missing verification stamps.',
    'Civic volunteers, consumer clinics, and legal-aid coordinators helping residents assemble neutral, privacy-safe evidence packets.',
    'Authorized Legal Metrology content reviewers and administrators auditing source currency, conflicts, corrections, and appeals.',
  ]),
  userStories: Object.freeze([
    'As a resident or hauler, I can preserve weighment slip figures (gross, tare, net) and safe visual observations of verification stamps without registering an account.',
    'As a user attaching photos of a printed slip or notice board, I get clear storage/retention disclosure and local EXIF/GPS/PDF metadata stripping before saving an index.',
    'As a complainant, I can search multi-level authorities and official rules, see stale/conflict warnings, edit a neutral summary, confirm I reviewed it, and export cited packets.',
    'As a community member, I can flag outdated or conflicting local Legal Metrology contacts and appeal moderation rejections without unverified claims appearing as binding law.',
    'As a backend-verified reviewer/admin, I can approve, request correction, reject, or retire records with mandatory reasons logged to an append-only audit trail.',
  ]),
  permissions: Object.freeze({
    guest: ['read_verified_sources', 'search_and_filter', 'preserve_local_slips_with_consent', 'validate_strip_files_locally', 'export_checklist_and_index', 'submit_unverified_source_flag'],
    citizen: ['read_verified_sources', 'preserve_account_isolated_drafts', 'appeal_moderated_submissions', 'submit_unverified_source_flag'],
    reviewer: ['read_verified_sources', 'read_review_queue', 'moderate_sources_and_submissions', 'read_audit_log'],
    admin: ['read_verified_sources', 'read_review_queue', 'moderate_sources_and_submissions', 'retire_sources', 'read_audit_log'],
  }),
  explicitNonGoals: Object.freeze([
    'Does NOT directly file, lodge, or transmit complaints to State Legal Metrology Departments, NCH 1915, CPGRAMS, or Consumer Commissions.',
    'Does NOT adjudicate whether an instrument is defective, tampered, or fraudulent, and never treats a user’s personal estimate as legal proof.',
    'Does NOT provide instructions for opening seals, recalibrating load cells, or physically test-loading public/private weighing equipment.',
    'Does NOT store raw binary photos/PDFs on Civic Help Setu servers or allow unmasked Aadhaar, PAN, full phone numbers, or personal identities in public views.',
  ]),
});

export const UPLOAD_PRIVACY_DISCLOSURE = Object.freeze({
  title: 'Pre-Upload Storage, Metadata Stripping & Retention Notice',
  storageScope:
    'Selected weighment slip photos or PDFs are validated and stripped of hidden metadata locally inside your browser. Raw image/PDF file bytes are NEVER uploaded to or stored on Civic Help Setu servers.',
  retentionPolicy:
    'Only the sanitized file summary (sanitized file name, verified file type, byte size, SHA-256 hash, and list of stripped metadata tags) is stored locally with your explicit consent and scoped to your active account until deleted or consent is withdrawn.',
  sharingPolicy:
    'Private drafts and file summaries are never shared publicly or across accounts. When you submit externally to a Legal Metrology office or NCH 1915, you attach your own file directly outside this platform.',
  residualRisk:
    'Residual Privacy Risk: Automatic EXIF/XMP/IPTC and PDF /Info stripping removes hidden camera, GPS, and author metadata, but CANNOT detect or blur personal phone numbers, names, or full vehicle registration/owner details printed visibly inside photograph pixels or unparsed PDF XMP streams. Mask sensitive details before selecting a file.',
});

export const OFFICIAL_HANDOFF_NOTICE =
  'No Official Filing Occurred Here: Civic Help Setu prepares your private evidence index and neutral summary only. It does NOT submit complaints to Legal Metrology offices, NCH 1915, CPGRAMS, or municipal bodies. Use the official external links below to lodge your complaint directly and verify their current portal requirements.';

export const NO_GUARANTEE_DISCLAIMER =
  'Informational Guidance Only: Weighment slip math checks and verification-mark checklists are advisory observations. They do not establish instrument defect, tampering, or fraud, and do not guarantee inspection outcomes, penalty orders, or compensation.';

export const RESPONSIBLE_AUTHORITIES = Object.freeze([
  Object.freeze({
    id: 'auth-central-doca-lm',
    level: 'central',
    name: 'Department of Consumer Affairs — Legal Metrology Division (Government of India)',
    jurisdiction: 'All India',
    role: 'Administers the Legal Metrology Act, 2009 and Legal Metrology (General) Rules, 2011; oversees model approval, national standards, and GATC notifications.',
    handoffUrl: 'https://consumeraffairs.gov.in',
    handoffLabel: 'Department of Consumer Affairs Portal',
    lastCheckedAt: '2026-12-20T09:00:00Z',
  }),
  Object.freeze({
    id: 'auth-central-nch',
    level: 'central',
    name: 'National Consumer Helpline (NCH — Toll-Free 1915) & INGRAM',
    jurisdiction: 'All India',
    role: 'Centralized consumer complaint intake and referral channel (helpline 1915 / portal) forwarding measurement and short-weight complaints to state/company nodal desks.',
    handoffUrl: 'https://consumerhelpline.gov.in',
    handoffLabel: 'National Consumer Helpline Portal',
    lastCheckedAt: '2026-12-20T09:00:00Z',
  }),
  Object.freeze({
    id: 'auth-central-cpgrams',
    level: 'central',
    name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    jurisdiction: 'All India',
    role: 'Administrative grievance escalation channel when a central or state public authority fails to act on a reported verification lapse.',
    handoffUrl: 'https://pgportal.gov.in',
    handoffLabel: 'CPGRAMS Portal',
    lastCheckedAt: '2026-12-19T09:00:00Z',
  }),
  Object.freeze({
    id: 'auth-state-mh-lm',
    level: 'state',
    name: 'Controller of Legal Metrology (Vajan Map), Government of Maharashtra',
    jurisdiction: 'Maharashtra',
    role: 'Enforces periodic verification and stamping of public weighbridges and market scales across Maharashtra; hears statutory appeals under Section 50.',
    handoffUrl: 'https://grievances.maharashtra.gov.in',
    handoffLabel: 'Aaple Sarkar Grievance Portal (Maharashtra)',
    lastCheckedAt: '2026-12-18T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-state-dl-wm',
    level: 'state',
    name: 'Controller of Legal Metrology / Weights & Measures Department, Govt. of NCT of Delhi',
    jurisdiction: 'Delhi',
    role: 'Issues verification certificates, conducts surprise inspections of public weighbridges and markets, and enforces stamping rules in NCT of Delhi.',
    handoffUrl: 'https://weights.delhi.gov.in',
    handoffLabel: 'Delhi Weights & Measures Department',
    lastCheckedAt: '2026-12-15T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-state-ka-lm',
    level: 'state',
    name: 'Department of Legal Metrology, Government of Karnataka',
    jurisdiction: 'Karnataka',
    role: 'Supervises district-level Legal Metrology Inspectors, weighbridge verification stamps, and market scale enforcement across Karnataka.',
    handoffUrl: 'https://legalmetrology.karnataka.gov.in',
    handoffLabel: 'Karnataka Legal Metrology Portal',
    lastCheckedAt: '2026-12-15T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-state-up-lm',
    level: 'state',
    name: 'Office of the Controller of Legal Metrology (Weights & Measures), Uttar Pradesh',
    jurisdiction: 'Uttar Pradesh',
    role: 'Oversees divisional/district Legal Metrology Inspectors verifying public dharmakantas and retail/wholesale market weighing instruments in UP.',
    handoffUrl: 'https://up.gov.in',
    handoffLabel: 'UP State Government Directory',
    lastCheckedAt: '2026-12-10T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-district-lmo-dcdrc',
    level: 'district',
    name: 'District Legal Metrology Officer (LMO) & District Consumer Disputes Redressal Commission',
    jurisdiction: 'All India',
    role: 'LMO conducts physical verification, seal inspection, and seizure/compounding on-site; DCDRC (via e-Jagriti / e-Daakhil) adjudicates consumer compensation claims.',
    handoffUrl: 'https://edaakhil.nic.in',
    handoffLabel: 'e-Daakhil / Consumer Commission Portal',
    lastCheckedAt: '2026-12-18T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-municipal-market',
    level: 'municipal',
    name: 'Municipal Corporation / Nagar Palika Market Superintendent & Trade Licensing Wing',
    jurisdiction: 'All India',
    role: 'Manages municipal market stall leases, public weighbridge/market licensing conditions, and coordinates with State Legal Metrology Inspectors inside civic markets.',
    handoffUrl: 'https://mohua.gov.in',
    handoffLabel: 'Ministry of Housing & Urban Affairs Reference',
    lastCheckedAt: '2026-12-12T10:00:00Z',
  }),
  Object.freeze({
    id: 'auth-institutional-gatc-nabl',
    level: 'institutional',
    name: 'Government Approved Test Centres (GATC), RRSLs & NABL-Accredited Calibration Labs',
    jurisdiction: 'All India',
    role: 'GATC entities and Regional Reference Standards Laboratories verify/re-verify specified weights & measures; NABL labs provide traceable calibration certificates.',
    handoffUrl: 'https://nabl-india.org',
    handoffLabel: 'NABL Accredited Labs Directory',
    lastCheckedAt: '2026-12-16T10:00:00Z',
  }),
]);

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'src-lm-act-2009-sec24',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Legal Metrology Act, 2009 — Sections 15, 24 & 25 (Verification, Stamping & Unverified Weights)',
    authority: 'Department of Consumer Affairs — Legal Metrology Division',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform', 'mandi_apmc_weighbridge'],
    url: 'https://consumeraffairs.gov.in',
    issueDate: '2010-01-13',
    lastCheckedAt: '2026-12-20T09:00:00Z',
    reviewIntervalDays: 180,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Section 24 requires every person having any weight or measure in their possession, custody, or control in circumstances indicating it is used in any transaction or for protection to get it verified before putting it into use and re-verified periodically as prescribed.',
    plainLanguageSummary:
      'Every weighing scale or lorry weighbridge used for trade must carry a valid, current Legal Metrology stamp/seal and Verification Certificate.',
    uncertainty: null,
    conflicts: [],
    missingFields: [],
  }),
  Object.freeze({
    id: 'src-lm-general-rules-2011-reverification',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Legal Metrology (General) Rules, 2011 — Rule 27 & Eighth Schedule (Re-verification Period & Weighbridge Certificate Display)',
    authority: 'Department of Consumer Affairs — Legal Metrology Division',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform'],
    url: 'https://consumeraffairs.gov.in',
    issueDate: '2011-02-07',
    lastCheckedAt: '2026-12-20T09:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Weighbridges and non-automatic weighing instruments used in trade require periodic re-verification (typically every 12 months for weighbridges/electronic scales; 24 months for specified standard weights/beam balances under Rule 27) and conspicuous display of the Verification Certificate at the premises.',
    plainLanguageSummary:
      'Public weighbridges and shop scales normally need re-verification every 12 months, and the certificate must be posted where customers can see it.',
    uncertainty: 'Specific fee schedules and digital QR certificate formats differ across State Legal Metrology (Enforcement) Rules.',
    conflicts: [],
    missingFields: [],
  }),
  Object.freeze({
    id: 'src-doca-gatc-amendment-watch',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Legal Metrology (Government Approved Test Centre) Rules — GATC Weighbridge Verification Scope',
    authority: 'Department of Consumer Affairs / RRSL & GATC Framework',
    authorityLevel: 'institutional',
    jurisdiction: 'All India',
    settingScope: ['public_weighbridge', 'market_bulk_platform'],
    url: 'https://consumeraffairs.gov.in',
    issueDate: '2024-06-14',
    lastCheckedAt: '2026-08-01T10:00:00Z',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Notified Government Approved Test Centres (GATCs) are authorized to verify specified categories of weights and measuring instruments alongside State Legal Metrology Officers, subject to active DoCA/State notifications.',
    plainLanguageSummary:
      'Besides State Legal Metrology Officers, approved test centres (GATCs) may verify certain instruments—check whether the posted certificate names an LMO or notified GATC.',
    uncertainty: 'Active list of GATC-authorized instrument classes and fee slabs has undergone periodic updates; confirm current notification status.',
    conflicts: [
      'Central GATC expansion drafts and State Enforcement Rule fee notifications differ on whether high-capacity weighbridges above 50t fall under state inspector-only or GATC verification in specific states.',
    ],
    missingFields: ['State-wise GATC active weighbridge centre directory link'],
  }),
  Object.freeze({
    id: 'src-nch-1915-shortweight-referral',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'National Consumer Helpline (NCH 1915) — Trade Measurement & Short-Weight Referral Guidance',
    authority: 'National Consumer Helpline (NCH — DoCA)',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform'],
    url: 'https://consumerhelpline.gov.in',
    issueDate: '2025-04-01',
    lastCheckedAt: '2026-12-20T09:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Consumers may register measurement, short-weight, or unverified-scale grievances via toll-free 1915 or consumerhelpline.gov.in with date, location, and weighment slip reference for forwarding to State Legal Metrology nodal desks.',
    plainLanguageSummary:
      'Calling 1915 or logging on consumerhelpline.gov.in creates an official docket even if you do not know your district inspector contact.',
    uncertainty: null,
    conflicts: [],
    missingFields: [],
  }),
  Object.freeze({
    id: 'src-mh-aaple-sarkar-metrology',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Maharashtra Controller of Legal Metrology — Verification Display & Aaple Sarkar Grievance Filing',
    authority: 'Controller of Legal Metrology, Government of Maharashtra',
    authorityLevel: 'state',
    jurisdiction: 'Maharashtra',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform'],
    url: 'https://grievances.maharashtra.gov.in',
    issueDate: '2024-09-10',
    lastCheckedAt: '2026-12-18T10:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Residents in Maharashtra may report missing Verification Certificates, unsealed scales, or weighbridge slip discrepancies to the Legal Metrology Organisation via Aaple Sarkar or the District Assistant Controller.',
    plainLanguageSummary:
      'In Maharashtra, you can file a neutral inspection request on Aaple Sarkar directed to the Legal Metrology department.',
    uncertainty: 'District-level Assistant Controller phone/email rosters change periodically and are not hardcoded here.',
    conflicts: [],
    missingFields: ['District inspector direct helpline number', 'State re-test complaint fee if any'],
  }),
  Object.freeze({
    id: 'src-dl-weights-measures-portal',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Delhi Weights & Measures Department — Public Weighbridge & Market Scale Inspection Guidance',
    authority: 'Department of Weights & Measures, Govt. of NCT of Delhi',
    authorityLevel: 'state',
    jurisdiction: 'Delhi',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform'],
    url: 'https://weights.delhi.gov.in',
    issueDate: '2024-03-15',
    lastCheckedAt: '2026-12-15T10:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Public weighbridges operating in NCT of Delhi must display valid verification certificates and print gross, tare, and net weights alongside date/time on weighment slips.',
    plainLanguageSummary:
      'Delhi weighbridges must display a current certificate and issue slips showing date, time, gross, tare, and net weight.',
    uncertainty: null,
    conflicts: [],
    missingFields: ['Zonal inspector contact directory'],
  }),
  Object.freeze({
    id: 'src-ka-legal-metrology-portal',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Karnataka Department of Legal Metrology — Weighbridge & Market Inspection Reference',
    authority: 'Department of Legal Metrology, Government of Karnataka',
    authorityLevel: 'state',
    jurisdiction: 'Karnataka',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform'],
    url: 'https://legalmetrology.karnataka.gov.in',
    issueDate: '2024-05-20',
    lastCheckedAt: '2026-07-10T10:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Karnataka Legal Metrology inspectors verify retail market balances and highway/APMC weighbridges annually and handle consumer inspection requests at district offices.',
    plainLanguageSummary:
      'Karnataka Legal Metrology handles annual scale stamping and district inspection complaints.',
    uncertainty: 'Verification check date is over 90 days old; confirm current district grievance desk URL before submission.',
    conflicts: [],
    missingFields: ['Updated 2026 district email list'],
  }),
  Object.freeze({
    id: 'src-district-consumer-commission-edaakhil',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Consumer Protection Act, 2019 — Unfair Trade Practice (Short-Weight) & District Commission Filing via e-Daakhil',
    authority: 'District Consumer Disputes Redressal Commission (DCDRC) / NCDRC',
    authorityLevel: 'district',
    jurisdiction: 'All India',
    settingScope: ['public_weighbridge', 'market_retail_scale', 'market_bulk_platform', 'mandi_apmc_weighbridge'],
    url: 'https://edaakhil.nic.in',
    issueDate: '2020-07-20',
    lastCheckedAt: '2026-12-18T10:00:00Z',
    reviewIntervalDays: 120,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Selling goods short in weight or charging based on an inaccurate weighment slip can be pursued as a consumer complaint for deficiency/unfair trade practice before the District Consumer Commission alongside Legal Metrology action.',
    plainLanguageSummary:
      'If you suffered financial loss due to short-weight, you can keep your slip and ask the District Consumer Commission for relief via e-Daakhil.',
    uncertainty: null,
    conflicts: [],
    missingFields: [],
  }),
  Object.freeze({
    id: 'src-municipal-market-superintendent',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Municipal Market Regulation — Customer Display Visibility & Market Superintendent Complaint Desk',
    authority: 'Municipal Corporation / Nagar Palika Market Department',
    authorityLevel: 'municipal',
    jurisdiction: 'All India',
    settingScope: ['market_retail_scale', 'market_bulk_platform'],
    url: 'https://mohua.gov.in',
    issueDate: '2023-11-01',
    lastCheckedAt: '2026-12-12T10:00:00Z',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt:
      'Municipal Market bye-laws commonly require licensed stallholders to keep weighing displays unobstructed and cooperate with Legal Metrology inspections.',
    plainLanguageSummary:
      'Inside a municipal market, report obstructed displays or missing stamps to both the Market Superintendent and the Legal Metrology Inspector.',
    uncertainty: 'Exact stall-level bye-laws vary across ULBs; verify local municipal market rules.',
    conflicts: [],
    missingFields: ['City-specific municipal market helpline'],
  }),
  Object.freeze({
    id: 'src-up-mandi-electronic-weighment-pending',
    schemaVersion: SOURCE_SCHEMA_VERSION,
    sourceName: 'Uttar Pradesh / State APMC Electronic Weighbridge Slip Standardisation Circular (Pending Check)',
    authority: 'UP Controller of Legal Metrology & Mandi Parishad',
    authorityLevel: 'institutional',
    jurisdiction: 'Uttar Pradesh',
    settingScope: ['mandi_apmc_weighbridge', 'public_weighbridge'],
    url: 'https://up.gov.in',
    issueDate: '2026-11-28',
    lastCheckedAt: '2026-12-01T10:00:00Z',
    reviewIntervalDays: 30,
    bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
    reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    authoritativeExcerpt:
      'Draft report awaiting reviewer confirmation: mandates machine-printed QR/timestamped slips on regulated mandi gate weighbridges before auction settlement.',
    plainLanguageSummary:
      'Awaiting reviewer verification: reported rule requiring machine-printed slips on UP mandi gate weighbridges.',
    uncertainty: 'Awaiting reviewer verification against gazetted UP Legal Metrology / Mandi Parishad circular.',
    conflicts: [],
    missingFields: ['Gazette notification number', 'Effective rollout districts'],
  }),
]);

export const SLIP_PRESERVATION_CHECKLIST = Object.freeze([
  {
    id: 'chk-slip-fields',
    label: 'Confirm weighment slip shows date, time, facility location/ID, gross, tare, and net weight in standard units (kg / MT).',
    plainLabel: 'Check that the printed slip shows date, time, place, gross weight, tare weight, and net weight.',
    category: 'slip',
  },
  {
    id: 'chk-zero-before-load',
    label: 'Observe from the public viewing area that the digital/beam indicator reads zero (0 / 0.00) before loading.',
    plainLabel: 'Look from outside to see if the screen showed zero before goods or truck went onto the scale.',
    category: 'observation',
  },
  {
    id: 'chk-certificate-dates',
    label: 'Note the posted Verification Certificate number, issue date, and next verification due date (or record "Not Visible / Expired").',
    plainLabel: 'Note the certificate number and expiry/next-check date, or note if no certificate was visible.',
    category: 'verification_mark',
  },
  {
    id: 'chk-stamp-seal',
    label: 'Visually confirm whether the Legal Metrology quarter-year stamp/lead seal on the indicator/beam is visible without touching it.',
    plainLabel: 'Check from a safe distance whether the government metal/hologram seal is visible—never touch it.',
    category: 'verification_mark',
  },
  {
    id: 'chk-no-confrontation-tamper',
    label: 'Maintain non-confrontational safety: never step onto active weighbridge decks, test-load instruments, or disturb seals/wiring.',
    plainLabel: 'Stay safe: do not argue on-site, step into operator zones, or touch any scale or seal.',
    category: 'safety',
  },
  {
    id: 'chk-mask-pii-before-save',
    label: 'Keep only masked facility/slip references; exclude Aadhaar, PAN, personal phone numbers, bank details, and full RC/owner PII.',
    plainLabel: 'Keep personal details out: hide phone numbers, Aadhaar, PAN, and personal names before saving or uploading.',
    category: 'privacy',
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    id: 'term-calibration-vs-verification',
    term: 'Calibration vs. Legal Metrology Verification',
    plainDefinition:
      'Calibration compares a scale against a known standard (often done by an accredited lab). Legal Metrology Verification is the mandatory government check by a Legal Metrology Officer or notified GATC that stamps the scale as legal for trade.',
    officialTerm: 'Legal Metrology Act, 2009 — Sections 2(v) & 24',
  },
  {
    id: 'term-gross-tare-net',
    term: 'Gross Weight, Tare Weight & Net Weight',
    plainDefinition:
      'Gross weight is the total loaded weight (truck + goods or bag + produce). Tare weight is the empty vehicle or container weight. Net weight = Gross − Tare (the actual weight of the goods).',
    officialTerm: 'Standard Weighment Slip Parameters',
  },
  {
    id: 'term-verification-stamp-seal',
    term: 'Verification Stamp, Quarter Seal & Certificate',
    plainDefinition:
      'After testing a scale, the inspector attaches a tamper-evident lead/wire seal or sticker showing the year and quarter (Q1–Q4) and issues a Verification Certificate that must be displayed for customers.',
    officialTerm: 'Legal Metrology (General) Rules, 2011 — Rule 27 & Rule 28',
  },
  {
    id: 'term-mpe',
    term: 'Maximum Permissible Error (MPE)',
    plainDefinition:
      'Every weighing scale has a tiny legal tolerance range (for example, one or two scale divisions) allowed by law. A small difference inside MPE is legal; only an inspector using certified test weights can confirm whether a scale exceeds MPE.',
    officialTerm: 'Legal Metrology (General) Rules, 2011 — Seventh Schedule',
  },
  {
    id: 'term-gatc',
    term: 'Government Approved Test Centre (GATC)',
    plainDefinition:
      'An organization officially authorized by the Central Government to test and verify specified weights and measuring instruments in addition to State Legal Metrology Officers.',
    officialTerm: 'Legal Metrology (GATC) Rules, 2013',
  },
  {
    id: 'term-non-inference',
    term: 'Neutral Observation vs. Proof of Fraud',
    plainDefinition:
      'A personal kitchen-scale check or secondary weighment slip is an unverified reference only. Recording neutral facts ("certificate not visible" or "secondary slip differed by X kg") lets inspectors test the scale without making unsupported legal allegations.',
    officialTerm: 'Civic Help Setu Non-Inference Standard',
  },
]);
