/**
 * Civic Complaint Evidence Vault — Jurisdiction-aware official source catalog (#7340)
 *
 * Every rule, fee, deadline, and authority detail is linked to an official source URL
 * with explicit jurisdiction, tier, data-freshness/conflict status, and last-verified date.
 * Missing, conflicting, expired, or unavailable details are represented explicitly —
 * never invented and never implied to reflect live portal status.
 */

export const LAST_CATALOG_REVIEW = '2026-12-28';

export const INDEPENDENCE_DISCLAIMER =
  'Civic Help Setu is an independent informational platform. It is not affiliated with any government agency, does not file complaints on your behalf, cannot guarantee outcomes, and does not show live government portal status. Saved entries stay on this device only after you opt in.';

export const SOURCE_STATUS = Object.freeze({
  VERIFIED: 'verified',
  CONFLICTING: 'conflicting',
  EXPIRED: 'expired',
  MISSING: 'missing',
  UNAVAILABLE: 'unavailable',
});

export const SOURCE_STATUS_META = Object.freeze({
  verified: {
    label: 'Verified source',
    description: 'Reference checked against the linked official source on the date shown.',
    tone: 'ok',
  },
  conflicting: {
    label: 'Conflicting guidance',
    description: 'Multiple official circulars or portal pages show different values. Verify on the live official portal before acting.',
    tone: 'warn',
  },
  expired: {
    label: 'Expired / needs re-verification',
    description: 'This record is past its verification review window. Treat it as historical context until re-verified.',
    tone: 'warn',
  },
  missing: {
    label: 'Missing information',
    description: 'No verified state-specific portal or rule has been mapped in this catalog yet.',
    tone: 'neutral',
  },
  unavailable: {
    label: 'Unavailable / unverified',
    description: 'Exact fee, deadline, or operational date is not published uniformly or cannot be confirmed without live portal lookup.',
    tone: 'neutral',
  },
});

export const JURISDICTIONS = Object.freeze([
  { id: 'central', label: 'Central / National (All India)', tier: 'Central' },
  { id: 'maharashtra', label: 'Maharashtra', tier: 'State' },
  { id: 'karnataka', label: 'Karnataka', tier: 'State' },
  { id: 'delhi', label: 'Delhi (NCT)', tier: 'UT / NCT' },
  { id: 'tamil_nadu', label: 'Tamil Nadu', tier: 'State' },
  { id: 'other', label: 'Other / Unlisted State or UT', tier: 'Unmapped' },
]);

export const COMPLAINT_CATEGORIES = Object.freeze([
  {
    id: 'municipal_service',
    label: 'Municipal service delay or civic defect',
    plainSummary: 'Potholes, streetlighting, water supply, sanitation, waste pickup, or delayed municipal certificates.',
    minimizeTip: 'Record the ward/zone, date observed, and masked complaint ticket reference. Do not save household ID numbers or neighbours’ personal details.',
  },
  {
    id: 'utility_billing',
    label: 'Public utility or billing dispute',
    plainSummary: 'Electricity, piped water, gas subsidy, or wrong meter/bill amount grievances.',
    minimizeTip: 'Keep only the last 4 digits of your consumer reference and billing period. Do not store full bank numbers, UPI PINs, or payment screenshots showing full card numbers.',
  },
  {
    id: 'consumer_dispute',
    label: 'Consumer goods or service grievance',
    plainSummary: 'Defective products, overcharging, service deficiency, refund denial, or unfair trade practices.',
    minimizeTip: 'Save invoice date, merchant category, and masked order suffix. Redact phone numbers, email addresses, and home addresses before exporting.',
  },
  {
    id: 'benefit_delay',
    label: 'Public scheme, pension, or benefit delay',
    plainSummary: 'Delayed scholarship, pension, welfare credit, or ration/entitlement issue.',
    minimizeTip: 'Store masked acknowledgement ID and submission date only. Never store Aadhaar, PAN, ration card numbers, or full bank account/IFSC details.',
  },
  {
    id: 'rti_access',
    label: 'RTI / public information access',
    plainSummary: 'Preparing an information request, tracking response dates, or organising first/second appeal references.',
    minimizeTip: 'Note the PIO office name, application date, and masked registration number. Avoid pasting sensitive personal documents into notes.',
  },
  {
    id: 'institutional_grievance',
    label: 'Institutional / workplace grievance',
    plainSummary: 'Public office, university, hospital, or department grievance where internal escalation failed.',
    minimizeTip: 'Record neutral dated facts and policy references only. Avoid storing medical diagnoses, roll numbers, or third-party contact details.',
  },
]);

export const RETENTION_PRESETS = Object.freeze([
  { days: 7, label: '7 days (Short follow-up)' },
  { days: 30, label: '30 days (Monthly cycle)' },
  { days: 90, label: '90 days (Standard complaint window)' },
  { days: 180, label: '180 days (Extended appeal tracking)' },
  { days: 365, label: '365 days (Annual archive)' },
]);

export const DEFAULT_RETENTION_DAYS = 90;
export const DELETION_GRACE_DAYS = 7;
export const MAX_GRANT_TTL_HOURS = 72;
export const MAX_GRANT_READS = 10;
export const GRANT_PURPOSES = Object.freeze([
  { id: 'case_review', label: 'Case review (read-only)' },
  { id: 'appeal', label: 'Appeal preparation' },
  { id: 'legal_request', label: 'Legal aid consultation' },
]);

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'cpgrams',
    jurisdiction: 'central',
    categories: ['municipal_service', 'utility_billing', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Department of Administrative Reforms & Public Grievances (DARPG)',
    authorityTier: 'Central',
    sourceTitle: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    officialUrl: 'https://pgportal.gov.in/',
    supportingUrl: 'https://darpg.gov.in/',
    ruleSummary: 'Primary official portal for lodging grievances against Central Government ministries, departments, and participating state bodies.',
    feeDisplay: 'No fee (free official portal)',
    deadlineDisplay: 'Conflicting guidance: 21-day target in revised DARPG guidance (2024) vs 30 days on older ministry pages/handbooks.',
    deadlineConflictNote: 'Verify the active redressal timeline displayed on pgportal.gov.in for your specific ministry or department before escalating.',
    status: SOURCE_STATUS.CONFLICTING,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'dpdp_act_2023',
    jurisdiction: 'central',
    categories: ['municipal_service', 'utility_billing', 'consumer_dispute', 'benefit_delay', 'rti_access', 'institutional_grievance'],
    authorityName: 'Ministry of Electronics and Information Technology (MeitY)',
    authorityTier: 'Central',
    sourceTitle: 'Digital Personal Data Protection Act, 2023 (MeitY Act & Policies)',
    officialUrl: 'https://www.meity.gov.in/documents/act-and-policies',
    supportingUrl: null,
    ruleSummary: 'Statutory framework for consent, purpose limitation, data minimisation, and erasure of digital personal data in India. Operational rules and commencement dates depend on official Gazette notifications.',
    feeDisplay: 'No fee for reading official Act text',
    deadlineDisplay: 'Unavailable here: rule-specific enforcement/commencement timelines depend on active Gazette notifications.',
    deadlineConflictNote: 'Check MeitY Gazette notifications for currently enforced provisions. This vault’s consent and retention controls are voluntary privacy safeguards, not legal advice.',
    status: SOURCE_STATUS.UNAVAILABLE,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'rti_online',
    jurisdiction: 'central',
    categories: ['rti_access', 'municipal_service', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Department of Personnel & Training (DoPT) / Central Information Commission',
    authorityTier: 'Central',
    sourceTitle: 'RTI Online Portal (Right to Information Act, 2005)',
    officialUrl: 'https://rtionline.gov.in/',
    supportingUrl: 'https://cic.gov.in/',
    ruleSummary: 'Official portal for filing Right to Information requests and First Appeals with Central Public Authorities. State public authorities use separate state portals or offline post.',
    feeDisplay: 'Rs. 10 for Central public authorities (BPL exempted; State fees vary — verify locally)',
    deadlineDisplay: '30 days from receipt of request (48 hours if life or liberty; additional days apply for transfers/third-party notices under the Act).',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 120,
  },
  {
    id: 'nch',
    jurisdiction: 'central',
    categories: ['consumer_dispute', 'utility_billing'],
    authorityName: 'Department of Consumer Affairs',
    authorityTier: 'Central',
    sourceTitle: 'National Consumer Helpline (NCH)',
    officialUrl: 'https://consumerhelpline.gov.in/',
    supportingUrl: null,
    ruleSummary: 'Pre-litigation facilitation helpline for consumer grievances under the Consumer Protection Act, 2019 ecosystem. Does not issue binding court orders.',
    feeDisplay: 'No fee for grievance registration',
    deadlineDisplay: 'No fixed binding statutory disposal deadline on NCH; partner response windows vary.',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'e_jagriti',
    jurisdiction: 'central',
    categories: ['consumer_dispute'],
    authorityName: 'National / State / District Consumer Disputes Redressal Commissions',
    authorityTier: 'Regulatory',
    sourceTitle: 'e-Jagriti Consumer Commission Filing Portal',
    officialUrl: 'https://e-jagriti.gov.in/',
    supportingUrl: null,
    ruleSummary: 'Official e-filing portal for formal consumer complaints before District, State, and National Consumer Commissions.',
    feeDisplay: 'Unavailable here: statutory filing fees vary by claim value band; verify the current fee table on e-jagriti.gov.in.',
    deadlineDisplay: 'Limitation period generally 2 years from cause of action (verify exceptions on portal / with legal aid).',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.UNAVAILABLE,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'digilocker',
    jurisdiction: 'central',
    categories: ['municipal_service', 'benefit_delay', 'rti_access', 'institutional_grievance'],
    authorityName: 'Ministry of Electronics and Information Technology (MeitY)',
    authorityTier: 'Central',
    sourceTitle: 'DigiLocker (Official Issued-Document Reference)',
    officialUrl: 'https://www.digilocker.gov.in/',
    supportingUrl: null,
    ruleSummary: 'Optional official digital wallet for accessing government-issued documents directly from issuers instead of keeping extra copies in local browsers.',
    feeDisplay: 'No fee for standard citizen account',
    deadlineDisplay: 'Not applicable (document wallet reference)',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 180,
  },
  {
    id: 'mh_aaple_sarkar',
    jurisdiction: 'maharashtra',
    categories: ['municipal_service', 'utility_billing', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Government of Maharashtra — Grievance Redressal Portal',
    authorityTier: 'State',
    sourceTitle: 'Aaple Sarkar Grievance Portal (Maharashtra)',
    officialUrl: 'https://grievances.maharashtra.gov.in/',
    supportingUrl: 'https://aaplesarkar.mahaonline.gov.in/',
    ruleSummary: 'Official Maharashtra portal for submitting and tracking citizen grievances and Right to Public Services requests with state departments and urban/rural local bodies.',
    feeDisplay: 'No fee for grievance submission; notified fees apply to specific RTS services (verify on portal)',
    deadlineDisplay: 'Service-specific timelines notified under Maharashtra Right to Public Services Act, 2015 — verify exact service on portal.',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'ka_ipgrs',
    jurisdiction: 'karnataka',
    categories: ['municipal_service', 'utility_billing', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Government of Karnataka — Integrated Public Grievance Redressal System',
    authorityTier: 'State',
    sourceTitle: 'Janaspandana (iPGRS) & Sakala (Karnataka)',
    officialUrl: 'https://ipgrs.karnataka.gov.in/',
    supportingUrl: 'https://sakala.kar.nic.in/',
    ruleSummary: 'Official Karnataka grievance portal for state and district departments; Sakala publishes notified service-delivery timeframes for eligible citizen services.',
    feeDisplay: 'No fee for grievance submission; service fees vary by department',
    deadlineDisplay: 'Notified SLA varies per Sakala service — verify your specific service code on sakala.kar.nic.in.',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'dl_pgms',
    jurisdiction: 'delhi',
    categories: ['municipal_service', 'utility_billing', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Government of NCT of Delhi — Public Grievance Monitoring System',
    authorityTier: 'State',
    sourceTitle: 'PGMS Delhi Grievance Portal',
    officialUrl: 'https://pgms.delhi.gov.in/',
    supportingUrl: 'https://edistrict.delhigovt.nic.in/',
    ruleSummary: 'Official portal for grievances concerning Government of NCT of Delhi departments and linked agencies.',
    feeDisplay: 'No fee for grievance registration',
    deadlineDisplay: 'Unavailable here: no single blanket SLA is published for all departments; verify on PGMS.',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'dl_historical_circular',
    jurisdiction: 'delhi',
    categories: ['municipal_service', 'benefit_delay'],
    authorityName: 'Government of NCT of Delhi — e-District Reference',
    authorityTier: 'State',
    sourceTitle: 'e-District Delhi Citizen Service SLA Reference (Needs Re-verification)',
    officialUrl: 'https://edistrict.delhigovt.nic.in/',
    supportingUrl: null,
    ruleSummary: 'Historical e-District service-delivery timeline reference flagged for periodic re-verification because department circulars can change without notice.',
    feeDisplay: 'Verify current notified fee on edistrict.delhigovt.nic.in',
    deadlineDisplay: 'Expired reference — confirm latest notified SLA directly on the portal.',
    deadlineConflictNote: 'Last verified more than 12 months ago. Do not rely on old fee or timeline figures without checking the live portal.',
    status: SOURCE_STATUS.EXPIRED,
    lastVerifiedDate: '2025-03-15',
    reviewDueDays: 90,
  },
  {
    id: 'tn_cmhelpline',
    jurisdiction: 'tamil_nadu',
    categories: ['municipal_service', 'utility_billing', 'benefit_delay', 'institutional_grievance'],
    authorityName: 'Government of Tamil Nadu — Mudhalvarin Mugavari',
    authorityTier: 'State',
    sourceTitle: 'CM Helpline / Mudhalvarin Mugavari (Tamil Nadu)',
    officialUrl: 'https://cmhelpline.tnega.org/',
    supportingUrl: null,
    ruleSummary: 'Official Tamil Nadu grievance redressal portal coordinating citizen petitions across state departments and district offices.',
    feeDisplay: 'No fee for grievance submission',
    deadlineDisplay: 'Verify current department-specific resolution window on the portal.',
    deadlineConflictNote: null,
    status: SOURCE_STATUS.VERIFIED,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 90,
  },
  {
    id: 'other_state_missing',
    jurisdiction: 'other',
    categories: ['municipal_service', 'utility_billing', 'consumer_dispute', 'benefit_delay', 'rti_access', 'institutional_grievance'],
    authorityName: 'Your State / UT Grievance Portal (Not yet mapped)',
    authorityTier: 'State',
    sourceTitle: 'State/UT-specific portal verification required',
    officialUrl: 'https://pgportal.gov.in/',
    supportingUrl: null,
    ruleSummary: 'State-specific rules, fees, and timelines for this unlisted State/UT are not mapped in this catalog yet. Use CPGRAMS only for Central ministries/participating departments, or locate your official .gov.in / .nic.in state portal.',
    feeDisplay: 'Missing — verify on your official State/UT portal',
    deadlineDisplay: 'Missing — no State/UT deadline is assumed or invented',
    deadlineConflictNote: 'Never rely on another state’s timeline or fee schedule.',
    status: SOURCE_STATUS.MISSING,
    lastVerifiedDate: '2026-12-28',
    reviewDueDays: 60,
  },
]);

export const DOCUMENT_CHECKLISTS = Object.freeze({
  municipal_service: [
    { id: 'mun_ticket', label: 'Masked municipal complaint / ticket reference', required: true, hint: 'Keep only the reference suffix or masked ID; omit full phone/name.' },
    { id: 'mun_date', label: 'Date and ward/zone of observation', required: true, hint: 'Use approximate landmark/ward rather than home street address.' },
    { id: 'mun_photo_meta', label: 'Optional file fingerprint (SHA-256) of photo stored safely offline', required: false, hint: 'Store original images on your device or DigiLocker — never upload sensitive faces or plates here.' },
    { id: 'mun_ack', label: 'Official acknowledgement date from portal', required: false, hint: 'Manual note only; this tool does not check live status.' },
  ],
  utility_billing: [
    { id: 'util_masked_ref', label: 'Masked consumer/account suffix (last 4 characters)', required: true, hint: 'Do not store full account numbers or payment card details.' },
    { id: 'util_cycle', label: 'Billing cycle and disputed vs expected amount', required: true, hint: 'Plain numbers only, linked to the official bill date.' },
    { id: 'util_meter_date', label: 'Date of meter reading or outage notice', required: true, hint: 'Helps verify billing period mismatch.' },
    { id: 'util_prev_ticket', label: 'Prior utility helpline / grievance reference', required: false, hint: 'Useful before escalating to ombudsman or consumer forum.' },
  ],
  consumer_dispute: [
    { id: 'con_invoice_meta', label: 'Invoice date, merchant category, and masked order suffix', required: true, hint: 'Avoid storing full card/UPI IDs or home delivery address.' },
    { id: 'con_terms', label: 'Copy/fingerprint of warranty, refund policy, or advertisement note', required: false, hint: 'Check official terms before filing on NCH or e-Jagriti.' },
    { id: 'con_corresp', label: 'Dated summary of merchant reply or refusal', required: true, hint: 'Redact phone numbers and personal email addresses.' },
    { id: 'con_nch_ref', label: 'NCH docket reference (if submitted on consumerhelpline.gov.in)', required: false, hint: 'Keep only the docket suffix if sensitive.' },
  ],
  benefit_delay: [
    { id: 'ben_masked_ack', label: 'Masked application / scheme acknowledgement ID', required: true, hint: 'Do NOT enter Aadhaar, PAN, ration card, or bank account/IFSC numbers.' },
    { id: 'ben_submit_date', label: 'Application submission date and office/portal name', required: true, hint: 'Record the exact official portal domain used.' },
    { id: 'ben_deficiency', label: 'Summary of any deficiency notice received', required: false, hint: 'Use plain neutral language without personal identifiers.' },
    { id: 'ben_followup', label: 'Date of last enquiry / grievance reminder', required: false, hint: 'Track manual follow-up spacing.' },
  ],
  rti_access: [
    { id: 'rti_office', label: 'Public authority & Public Information Officer (PIO) desk', required: true, hint: 'Check rtionline.gov.in for Central authorities or state portal for State offices.' },
    { id: 'rti_date', label: 'Filing date and masked registration suffix', required: true, hint: 'Used to track your personal 30-day statutory reminder.' },
    { id: 'rti_fee_receipt', label: 'Fee payment note (amount & date — no card/UPI details)', required: false, hint: 'Verify BPL exemption rules on the official portal.' },
    { id: 'rti_appeal', label: 'First Appeal deadline / reference (if response missing)', required: false, hint: 'Verify exact statutory days under the RTI Act, 2005.' },
  ],
  institutional_grievance: [
    { id: 'inst_office', label: 'Department / institution name and grievance channel', required: true, hint: 'Note the official portal or published grievance officer title.' },
    { id: 'inst_chronology', label: 'Neutral dated sequence of events', required: true, hint: 'Factual dates and reference numbers only; no unverified accusations.' },
    { id: 'inst_policy', label: 'Rule, charter, or circular reference linked to source', required: false, hint: 'Mark as unverified if the circular date is old.' },
    { id: 'inst_escalation', label: 'Previous internal response date and masked ticket', required: false, hint: 'Required by many portals before appellate escalation.' },
  ],
});

export const FOLLOW_UP_STEPS = Object.freeze({
  municipal_service: [
    'Confirm the responsible tier (Municipal ward/zone vs State department) using the official portal link above.',
    'Submit the grievance only on the official .gov.in / .nic.in portal and record the masked ticket suffix here.',
    'Check the official portal directly for live status — Civic Help Setu does not sync status automatically.',
    'If unresolved past the verified service window, check appellate/escalation rules or submit a targeted RTI request.',
  ],
  utility_billing: [
    'Compare meter/bill dates against the utility’s published tariff and billing cycle notice.',
    'Raise the initial dispute through the utility’s official portal before escalating.',
    'If unresolved, verify whether your state electricity/water ombudsman or NCH (consumerhelpline.gov.in) applies.',
    'Review retention settings once resolved and purge unnecessary local records.',
  ],
  consumer_dispute: [
    'Collect dated invoice summary and neutral correspondence record (redact payment/contact numbers).',
    'Register a pre-litigation complaint on National Consumer Helpline (consumerhelpline.gov.in) if eligible.',
    'If unresolved, review formal filing fees and jurisdiction rules on e-Jagriti (e-jagriti.gov.in).',
    'Set a retention reminder so local drafts expire automatically after your dispute concludes.',
  ],
  benefit_delay: [
    'Confirm your application status directly on the official scheme portal (never share OTPs or PINs).',
    'Record deficiency dates and submit corrected documents only on the verified official portal or office.',
    'If delayed past the notified service-delivery window, check CPGRAMS / State RTS / grievance portal routing.',
    'Keep Aadhaar, PAN, and bank details completely out of this evidence vault.',
  ],
  rti_access: [
    'Verify whether the public authority is Central (rtionline.gov.in) or State-level before filing.',
    'Record the filing date and check the statutory 30-day response window (48 hours for life or liberty).',
    'If no response or unsatisfactory reply arrives, prepare a First Appeal referencing your masked registration suffix.',
    'Track Second Appeal options via CIC / respective State Information Commission.',
  ],
  institutional_grievance: [
    'Use the institution’s published internal grievance channel first and note the acknowledgement date.',
    'Link every rule/charter claim to a current official circular; flag older circulars for re-verification.',
    'If unresolved, escalate to the relevant Central/State grievance portal or ombudsperson.',
    'Use expiring read-only review grants if sharing redacted summaries with a legal aid volunteer.',
  ],
});

export const PROHIBITED_DATA_GUIDANCE = Object.freeze([
  'Aadhaar or other 12-digit national identity numbers',
  'PAN numbers or tax identification numbers',
  'Bank account numbers, IFSC codes, card numbers, CVVs, or UPI PINs',
  'Passwords, OTPs, bearer tokens, or private keys',
  'Unredacted phone numbers, email addresses, or exact home addresses',
  'Raw PDF/image bytes (only optional SHA-256 checksums and safe metadata are kept)',
]);

export const FOLLOW_UP_EVENT_TYPES = Object.freeze([
  { id: 'submitted', label: 'Submitted on official portal (manual note)' },
  { id: 'acknowledged', label: 'Acknowledgement reference noted' },
  { id: 'reminder_sent', label: 'Reminder / follow-up sent' },
  { id: 'escalation_drafted', label: 'Escalation or appeal drafted' },
  { id: 'response_received', label: 'Response received' },
  { id: 'closed', label: 'Closed / resolved' },
]);

/**
 * Evaluates whether a source entry is past its reviewDueDays relative to `today`.
 * Returns the effective status without mutating the catalog record.
 */
export function evaluateSourceFreshness(source, today = LAST_CATALOG_REVIEW) {
  if (!source) return SOURCE_STATUS.MISSING;
  if (
    source.status === SOURCE_STATUS.CONFLICTING ||
    source.status === SOURCE_STATUS.MISSING ||
    source.status === SOURCE_STATUS.UNAVAILABLE ||
    source.status === SOURCE_STATUS.EXPIRED
  ) {
    return source.status;
  }
  const verifiedMs = Date.parse(source.lastVerifiedDate);
  const todayMs = Date.parse(today);
  if (Number.isNaN(verifiedMs) || Number.isNaN(todayMs)) return SOURCE_STATUS.UNAVAILABLE;
  const ageDays = Math.floor((todayMs - verifiedMs) / 86400000);
  if (ageDays > (source.reviewDueDays || 90)) return SOURCE_STATUS.EXPIRED;
  return SOURCE_STATUS.VERIFIED;
}

/**
 * Resolves jurisdiction-aware official sources, warnings, checklist, and follow-up steps.
 */
export function resolveRouting({ jurisdiction = 'central', category = 'municipal_service', today = LAST_CATALOG_REVIEW } = {}) {
  const validJurisdiction = JURISDICTIONS.find((j) => j.id === jurisdiction) || JURISDICTIONS[0];
  const validCategory = COMPLAINT_CATEGORIES.find((c) => c.id === category) || COMPLAINT_CATEGORIES[0];

  const stateSources =
    validJurisdiction.id === 'central'
      ? []
      : OFFICIAL_SOURCES.filter(
          (s) => s.jurisdiction === validJurisdiction.id && s.categories.includes(validCategory.id)
        );

  const centralSources = OFFICIAL_SOURCES.filter(
    (s) => s.jurisdiction === 'central' && s.categories.includes(validCategory.id)
  );

  // Deduplicate keeping state-specific sources first so jurisdiction routing leads.
  const combined = [...stateSources, ...centralSources].map((source) => ({
    ...source,
    effectiveStatus: evaluateSourceFreshness(source, today),
  }));

  const warnings = [];
  if (validJurisdiction.id === 'other') {
    warnings.push({
      code: 'JURISDICTION_UNMAPPED',
      status: SOURCE_STATUS.MISSING,
      message: 'State/UT-specific rules, fees, and timelines are not mapped for this jurisdiction. Verify directly on your official State/UT (.gov.in / .nic.in) portal; CPGRAMS applies only to Central ministries and participating departments.',
    });
  }
  if (combined.some((s) => s.effectiveStatus === SOURCE_STATUS.CONFLICTING)) {
    warnings.push({
      code: 'CONFLICTING_GUIDANCE',
      status: SOURCE_STATUS.CONFLICTING,
      message: 'At least one linked source has conflicting timeline or rule guidance across official circulars. Confirm the active rule on the live portal.',
    });
  }
  if (combined.some((s) => s.effectiveStatus === SOURCE_STATUS.EXPIRED)) {
    warnings.push({
      code: 'EXPIRED_SOURCE',
      status: SOURCE_STATUS.EXPIRED,
      message: 'One or more references are past their verification review window. Treat them as historical context and re-verify before submitting.',
    });
  }
  if (combined.some((s) => s.effectiveStatus === SOURCE_STATUS.UNAVAILABLE)) {
    warnings.push({
      code: 'UNAVAILABLE_DETAILS',
      status: SOURCE_STATUS.UNAVAILABLE,
      message: 'Exact fees, deadlines, or operational dates are unavailable in this catalog for one or more sources. Do not assume zero fees or fixed deadlines without checking the official portal.',
    });
  }

  return {
    jurisdiction: validJurisdiction,
    category: validCategory,
    sources: combined,
    stateSourceCount: stateSources.length,
    centralSourceCount: centralSources.length,
    checklist: DOCUMENT_CHECKLISTS[validCategory.id] || [],
    followUpSteps: FOLLOW_UP_STEPS[validCategory.id] || [],
    warnings,
    lastCatalogReview: LAST_CATALOG_REVIEW,
    liveStatusAvailable: false,
  };
}
