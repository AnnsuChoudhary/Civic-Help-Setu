/**
 * @file communityHallDisputeData.js
 * @description Schema-versioned domain catalog, target audiences, user stories,
 * permissions, journey states, explicit non-goals, 5-tier responsible authorities,
 * primary municipal/government sources, dispute classifications, checklist,
 * glossary, and privacy disclosures for the Public Community Hall Booking, Fee and
 * Cancellation Dispute Assistant (#4347).
 *
 * Non-Inference & Authoritative Wording Rules:
 * - Live hall slot availability is NEVER tracked, predicted, or implied.
 * - Binding statutory/circular requirements are strictly separated from explanatory
 *   notes and unverified user submissions.
 * - Missing rules/slabs, stale checks, source conflicts, and awaiting-verification
 *   states are surfaced explicitly and never fabricated.
 * - Authoritative wording stays verbatim in English; plain-language summaries and
 *   UI translations are clearly marked as unofficial aids.
 */

export const SCHEMA_VERSION = 'community-hall-dispute/v1';
export const SOURCE_SCHEMA_VERSION = 'community-hall-source-registry/v1';
export const DEFAULT_REFERENCE_DATE = '2026-12-23';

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

export const FACILITY_CATEGORIES = Object.freeze([
  {
    id: 'barat_ghar_community_hall',
    label: 'Municipal Community Hall / Barat Ghar / Samudayik Bhavan',
    plainLabel: 'Neighbourhood municipal community hall or Barat Ghar',
  },
  {
    id: 'kalyan_mandapam',
    label: 'Municipal Kalyan Mandapam / Marriage Hall',
    plainLabel: 'Municipal wedding or social function hall',
  },
  {
    id: 'town_hall_auditorium',
    label: 'Municipal Town Hall / Civic Auditorium',
    plainLabel: 'City town hall or cultural auditorium',
  },
  {
    id: 'ward_multipurpose_hall',
    label: 'Ward Multipurpose Hall / Welfare Centre',
    plainLabel: 'Small ward hall or welfare centre room',
  },
  {
    id: 'open_municipal_ground',
    label: 'Municipal Open Ground / Party Plot / Exhibition Lawn',
    plainLabel: 'Municipal open ground or party plot for community events',
  },
]);

export const EVENT_PURPOSES = Object.freeze([
  {
    id: 'social_wedding_family',
    label: 'Residential Social / Marriage / Family Function',
    plainLabel: 'Wedding, reception, or family social event',
  },
  {
    id: 'cultural_educational',
    label: 'Cultural, Educational, or Non-Commercial Civic Program',
    plainLabel: 'School, cultural, or non-commercial community event',
  },
  {
    id: 'bereavement_condolence',
    label: 'Bereavement / Condolence / Emergency Relief Use',
    plainLabel: 'Condolence gathering or emergency shelter use',
  },
  {
    id: 'commercial_exhibition',
    label: 'Commercial / Corporate / Ticketed Event',
    plainLabel: 'Paid entry, corporate, or commercial exhibition',
  },
]);

export const DISPUTE_TYPES = Object.freeze([
  {
    id: 'booking_rules_check',
    label: 'Pre-Booking Rule, Availability Disclosure & Fee Verification',
    plainLabel: 'Check rules, tariffs, deposit, and cancellation terms before booking',
    recommendedAuthorityLevels: ['municipal', 'institutional'],
  },
  {
    id: 'overcharge_or_unreceipted_fee',
    label: 'Tariff Overcharge, Unlisted Add-On Fee, or Cash-Only / Unreceipted Demand',
    plainLabel: 'Charged more than published rate or asked for unreceipted cash',
    recommendedAuthorityLevels: ['municipal', 'district', 'state'],
  },
  {
    id: 'deposit_refund_delay_or_deduction',
    label: 'Security Deposit Refund Delay or Disputed Damage Deduction',
    plainLabel: 'Security deposit delayed past deadline or cut without inspection proof',
    recommendedAuthorityLevels: ['institutional', 'municipal', 'district'],
  },
  {
    id: 'cancellation_refund_dispute',
    label: 'Denied or Short-Paid Cancellation Refund',
    plainLabel: 'Cancelled on time but refund was refused or paid less than circular slab',
    recommendedAuthorityLevels: ['municipal', 'state', 'district'],
  },
  {
    id: 'availability_or_priority_displacement',
    label: 'Opaque Availability Disclosure or Priority / Official Override Displacement',
    plainLabel: 'Slot denied without register check or cancelled for official VIP use',
    recommendedAuthorityLevels: ['municipal', 'state', 'central'],
  },
  {
    id: 'receipt_or_gst_mismatch',
    label: 'Missing Official Challan / Receipt or Unverified GST Charge',
    plainLabel: 'No official receipt number issued or unclear GST added to bill',
    recommendedAuthorityLevels: ['municipal', 'district', 'central'],
  },
]);

export const JOURNEY_STATES = Object.freeze([
  {
    id: 'pre_booking_verification',
    label: 'Pre-Booking Disclosure & Tariff Verification',
    plainLabel: 'Checking official fees and rules before paying',
  },
  {
    id: 'deposit_awaiting_inspection',
    label: 'Post-Event Joint Inspection & Deposit Refund Window',
    plainLabel: 'Waiting for hall inspection and security deposit return',
  },
  {
    id: 'cancellation_submitted',
    label: 'Cancellation Notice Submitted (Refund Pending)',
    plainLabel: 'Cancelled booking and waiting for refund calculation',
  },
  {
    id: 'dispute_at_municipal_desk',
    label: 'Written Dispute Raised at Municipal / Caretaker Desk',
    plainLabel: 'Raised issue with hall manager or ward office',
  },
  {
    id: 'escalation_or_consumer_commission',
    label: 'Escalated to Municipal Appellate / Ombudsman / e-Daakhil',
    plainLabel: 'Escalated to higher civic officer or consumer commission',
  },
]);

export const AUTHORITY_LEVELS = Object.freeze([
  { id: 'central', label: 'Central' },
  { id: 'state', label: 'State' },
  { id: 'district', label: 'District' },
  { id: 'municipal', label: 'Municipal' },
  { id: 'institutional', label: 'Institutional' },
]);

export const RESPONSIBLE_AUTHORITIES = Object.freeze([
  {
    id: 'auth-central-mohua',
    level: 'central',
    name: 'Ministry of Housing & Urban Affairs (MoHUA) — Urban Governance & Citizen Charters',
    jurisdiction: 'All India',
    role: 'Publishes model municipal service delivery standards, transparency guidelines, and urban local body accountability frameworks.',
    escalationWindow: 'Policy reference only; operational hall grievances route via State Urban Dept or CPGRAMS.',
    officialUrl: 'https://mohua.gov.in',
  },
  {
    id: 'auth-central-cpgrams',
    level: 'central',
    name: 'CPGRAMS (Centralised Public Grievance Redress & Monitoring System)',
    jurisdiction: 'All India (Central & Integrated State/UT ULB Portals)',
    role: 'Official national grievance portal for escalated administrative delays, unacknowledged complaints, and Delhi/UT civic bodies.',
    escalationWindow: 'Standard target acknowledgement/disposal tracking window: 21–30 days on pgportal.gov.in.',
    officialUrl: 'https://pgportal.gov.in',
  },
  {
    id: 'auth-central-nch-edaakhil',
    level: 'central',
    name: 'National Consumer Helpline (1915) & e-Daakhil (NCDRC)',
    jurisdiction: 'All India',
    role: 'Statutory consumer protection mediation (NCH) and online consumer complaint filing (e-Daakhil) for fee-paid deficiency of service or unfair deduction.',
    escalationWindow: 'Pre-litigation advice via NCH 1915; statutory filing in District Commission within 2 years of cause of action.',
    officialUrl: 'https://edaakhil.nic.in',
  },
  {
    id: 'auth-state-udd-dma',
    level: 'state',
    name: 'State Urban Development Department / Directorate of Municipal Administration (DMA)',
    jurisdiction: 'State / UT (e.g., Karnataka DMA, Maharashtra UDD, UP e-NagarSewa, TN MAWS)',
    role: 'Approves model municipal hall tariff schedules, mandates online portal disclosures, and oversees municipal commissioners.',
    escalationWindow: 'First appellate escalation if the Municipal Corporation Estate Officer fails to respond within 15 working days.',
    officialUrl: 'https://www.india.gov.in',
  },
  {
    id: 'auth-state-ombudsman-audit',
    level: 'state',
    name: 'State Municipal Ombudsman / Local Fund Audit Authority',
    jurisdiction: 'State / UT',
    role: 'Reviews systemic unreceipted fee collection, irregular cash forfeitures, and prolonged deposit non-refunds across Urban Local Bodies.',
    escalationWindow: 'Escalate after municipal audit/commissioner representation remains unresolved for 30 days.',
    officialUrl: 'https://consumerhelpline.gov.in',
  },
  {
    id: 'auth-district-collector-commission',
    level: 'district',
    name: 'District Collector / ADM & District Consumer Disputes Redressal Commission',
    jurisdiction: 'District',
    role: 'District supervisory oversight for municipal/panchayat halls and judicial redressal for withheld deposits or cancellation refunds.',
    escalationWindow: 'District Consumer Commission jurisdiction covers service deficiency claims up to ₹50 lakh (Consumer Protection Act 2019).',
    officialUrl: 'https://edaakhil.nic.in',
  },
  {
    id: 'auth-municipal-estate-revenue',
    level: 'municipal',
    name: 'ULB Estate / Revenue / Community Hall Department & Chief Municipal Auditor',
    jurisdiction: 'Municipal Corporation / Nagar Palika / Town Panchayat',
    role: 'Primary issuing authority for hall tariff circulars, official receipts/challans, cancellation refund sanctions, and security deposit release.',
    escalationWindow: 'Deposit refunds are typically tied to post-event joint inspection (15–21 working days in cited municipal circulars).',
    officialUrl: 'https://mcdonline.nic.in/community-hall-booking',
  },
  {
    id: 'auth-institutional-hall-desk',
    level: 'institutional',
    name: 'Facility Caretaker Desk, Joint Inspection Committee & Ward RWA Monitoring Committee',
    jurisdiction: 'Facility / Ward Level',
    role: 'Maintains physical/online booking register, conducts pre/post-event damage inspection, issues gate/meter handover slips, and verifies hall condition.',
    escalationWindow: 'Must record joint inspection status on event exit day to prevent retrospective unverified damage deductions.',
    officialUrl: 'https://bbmp.gov.in/townhall-reservation',
  },
]);

export const HALL_AUTHORITY_PROFILES = Object.freeze([
  {
    id: 'delhi_mcd_barat_ghar',
    authorityName: 'Municipal Corporation of Delhi (MCD) — Community Hall / Barat Ghar Wing',
    jurisdiction: 'Delhi',
    localBody: 'Municipal Corporation of Delhi (MCD)',
    portalUrl: 'https://mcdonline.nic.in/community-hall-booking',
    officialContactHint: 'MCD Zonal Citizen Service Centre / Community Services Department (https://mcdonline.nic.in)',
    advanceWindowSummary: '15 to 90 days prior booking window; online portal or CSC desk application.',
    gstAppliesNote: 'Commercial/corporate bookings attract statutory 18% GST; check circular exemptions for specified non-commercial categories.',
    depositRefundTimelineDays: 15,
    depositRefundBasis: '15 working days post joint premise inspection',
    cancellationSlabs: [
      { minDaysBefore: 31, maxDaysBefore: null, refundPercent: 80, label: 'More than 30 days before event: 80% tariff refund (20% admin charge retained)' },
      { minDaysBefore: 15, maxDaysBefore: 30, refundPercent: 50, label: '15 to 30 days before event: 50% tariff refund' },
      { minDaysBefore: 0, maxDaysBefore: 14, refundPercent: 0, label: 'Less than 15 days before event: 0% tariff refund (security deposit refunded in full)' },
    ],
    priorityCancellationRule: 'If cancelled due to statutory/official MCD emergency requirement, full tariff and deposit refund/alternate hall rules apply per circular.',
    availabilityDisclosureRule: 'Live slot vacancy is NOT tracked by Civic Help Setu; check MCD portal or zonal ledger for official booking status.',
    receiptRules: 'All tariffs and caution deposits must be backed by an official MCD computerised receipt / online challan showing booking ID, tariff split, and security deposit separately.',
    primarySourceId: 'src-delhi-mcd-hall-circular',
  },
  {
    id: 'karnataka_bbmp_samudaya',
    authorityName: 'Bruhat Bengaluru Mahanagara Palike (BBMP) — Town Hall & Samudaya Bhavan',
    jurisdiction: 'Karnataka',
    localBody: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    portalUrl: 'https://bbmp.gov.in/townhall-reservation',
    officialContactHint: 'BBMP Revenue Wing / Hudson Circle & Zonal Joint Commissioner Office',
    advanceWindowSummary: '20 to 120 days advance window; government functions retain priority clause under Standing Committee bylaws.',
    gstAppliesNote: 'Statutory GST applies per notified category; cultural concessions require prescribed eligibility proof.',
    depositRefundTimelineDays: 21,
    depositRefundBasis: '21 working days via RTGS/NEFT after inspection clearance',
    cancellationSlabs: [
      { minDaysBefore: 31, maxDaysBefore: null, refundPercent: 75, label: 'More than 30 days before event: 75% tariff refund (25% admin levy retained)' },
      { minDaysBefore: 15, maxDaysBefore: 30, refundPercent: 50, label: '15 to 30 days before event: 50% tariff refund' },
      { minDaysBefore: 0, maxDaysBefore: 14, refundPercent: 0, label: 'Less than 15 days before event: 0% tariff refund (security deposit refunded in full)' },
    ],
    priorityCancellationRule: 'Government priority pre-emption requires written cancellation notice and full refund of collected rental and deposit.',
    availabilityDisclosureRule: 'Live vacancy is NOT tracked by Civic Help Setu; applicants must confirm open dates at the BBMP portal or Town Hall Revenue Wing.',
    receiptRules: 'Deposit refund mandates official RTGS/NEFT payment voucher and post-event heritage/premise inspection sign-off.',
    primarySourceId: 'src-karnataka-bbmp-circular',
  },
  {
    id: 'maharashtra_bmc_welfare',
    authorityName: 'Brihanmumbai Municipal Corporation (BMC) — Welfare Centres & Community Halls',
    jurisdiction: 'Maharashtra',
    localBody: 'Brihanmumbai Municipal Corporation (BMC)',
    portalUrl: 'https://portal.mcgm.gov.in',
    officialContactHint: 'BMC Ward Citizen Facilitation Centre (CFC) / Estate & Markets Dept',
    advanceWindowSummary: 'Ward-level advance window published per CFC circular (typically 15–90 days).',
    gstAppliesNote: 'Published municipal fee schedule + applicable statutory taxes.',
    depositRefundTimelineDays: 21,
    depositRefundBasis: '21 days after Ward Officer / Caretaker no-damage certificate',
    cancellationSlabs: [
      { minDaysBefore: 30, maxDaysBefore: null, refundPercent: 75, label: '30 days or more prior: 75% tariff refund' },
      { minDaysBefore: 15, maxDaysBefore: 29, refundPercent: 50, label: '15 to 29 days prior: 50% tariff refund' },
      { minDaysBefore: 0, maxDaysBefore: 14, refundPercent: 0, label: 'Less than 15 days prior: 0% tariff refund (security deposit refundable)' },
    ],
    priorityCancellationRule: 'Election / disaster / official civic requisition overrides require documented order and full fee refund.',
    availabilityDisclosureRule: 'Live ward calendar not tracked here; verify availability on BMC portal or Ward CFC register.',
    receiptRules: 'Ward CFC receipt must itemize rent, cleaning/utility charges, and refundable security deposit separately; cash collection without receipt is irregular.',
    primarySourceId: 'src-maharashtra-bmc-circular',
  },
  {
    id: 'maharashtra_pmc_mangal',
    authorityName: 'Pune Municipal Corporation (PMC) — Cultural Halls & Mangal Karyalayas',
    jurisdiction: 'Maharashtra',
    localBody: 'Pune Municipal Corporation (PMC)',
    portalUrl: 'https://www.pmc.gov.in',
    officialContactHint: 'PMC Estate & Management Department / Zonal Ward Office',
    advanceWindowSummary: 'Advance booking subject to PMC Estate circular (stale verification — verify latest notice).',
    gstAppliesNote: 'Verify current municipal GST & electricity/generator surcharge schedule at PMC ward desk.',
    depositRefundTimelineDays: null,
    depositRefundBasis: 'Exact statutory refund day-count not published in cited stale excerpt (verify at PMC Estate Dept)',
    cancellationSlabs: [],
    priorityCancellationRule: 'Official civic priority cancellation provisions must be verified against current PMC Standing Committee resolution.',
    availabilityDisclosureRule: 'Live booking availability is NOT tracked; PMC circular verification is overdue (>90 days).',
    receiptRules: 'Insist on PMC official challan/receipt showing itemized hall rent vs refundable deposit.',
    primarySourceId: 'src-maharashtra-pmc-stale',
  },
  {
    id: 'tamilnadu_gcc_arangam',
    authorityName: 'Greater Chennai Corporation (GCC) — Community Halls / Amma Arangams',
    jurisdiction: 'Tamil Nadu',
    localBody: 'Greater Chennai Corporation (GCC)',
    portalUrl: 'https://chennaicorporation.gov.in/gcc/online-services/community-hall-booking/',
    officialContactHint: 'GCC Zonal Office / Ripon Building Revenue Wing',
    advanceWindowSummary: 'Online portal booking window up to 90 days prior (conflict noted on local cancellation cutoff).',
    gstAppliesNote: 'Non-AC and AC halls carry distinct notified tariff bands; confirm GST Applicability on portal receipt.',
    depositRefundTimelineDays: 15,
    depositRefundBasis: '15 working days post Assistant Engineer / Caretaker joint inspection',
    cancellationSlabs: [
      { minDaysBefore: 31, maxDaysBefore: null, refundPercent: 80, label: 'More than 30 days prior (HQ circular): 80% tariff refund' },
      { minDaysBefore: 15, maxDaysBefore: 30, refundPercent: 50, label: '15 to 30 days prior (HQ circular — disputed with 10-day zonal flyer): 50% refund' },
      { minDaysBefore: 0, maxDaysBefore: 14, refundPercent: 0, label: 'Less than 15 days prior: 0% tariff refund (deposit refunded)' },
    ],
    priorityCancellationRule: 'Conflict exists between HQ circular (15-day slab) and local counter notice (10-day cutoff); request written endorsement.',
    availabilityDisclosureRule: 'Live hall calendar is NOT tracked here; verify directly on chennaicorporation.gov.in.',
    receiptRules: 'Online portal e-receipt with transaction reference and itemized caution deposit required.',
    primarySourceId: 'src-tamilnadu-gcc-conflict',
  },
  {
    id: 'up_enagarsewa_baratghar',
    authorityName: 'Uttar Pradesh Urban Local Bodies (e-NagarSewa) — Barat Ghar & Community Halls',
    jurisdiction: 'Uttar Pradesh',
    localBody: 'UP Nagar Nigam / Nagar Palika (e-NagarSewa)',
    portalUrl: 'https://e-nagarsewaup.gov.in',
    officialContactHint: 'Respective Nagar Nigam Property / Asset Section & e-NagarSewa Citizen Desk',
    advanceWindowSummary: 'Online slot request via e-NagarSewa; local Nagar Nigam bylaws govern exact slab dates (awaiting verification).',
    gstAppliesNote: 'Applicable statutory GST printed on e-NagarSewa generated demand note.',
    depositRefundTimelineDays: null,
    depositRefundBasis: 'Awaiting official verification of uniform state-wide refund day count',
    cancellationSlabs: [],
    priorityCancellationRule: 'Check local Nagar Nigam bye-law on official requisition / natural calamity cancellation refund.',
    availabilityDisclosureRule: 'Live slot vacancy is NOT tracked here; verify via e-nagarsewaup.gov.in.',
    receiptRules: 'Only e-NagarSewa portal challan / official Nagar Nigam receipt counts as valid payment proof.',
    primarySourceId: 'src-up-enagarsewa-unverified',
  },
  {
    id: 'all_india_ulb_general',
    authorityName: 'General Urban Local Body / Municipality / Gram Panchayat Community Hall',
    jurisdiction: 'All India',
    localBody: 'Local Municipal Corporation / Council / Panchayat',
    portalUrl: 'https://pgportal.gov.in',
    officialContactHint: 'Local Municipal Estate Officer / Panchayat Secretary & District Grievance Cell',
    advanceWindowSummary: 'Governed by local municipal council / panchayat resolution displayed at the facility notice board.',
    gstAppliesNote: 'Statutory GST applies only where notified and backed by GSTIN invoice; unreceipted charges are irregular.',
    depositRefundTimelineDays: null,
    depositRefundBasis: 'Refund timeline depends on local council bylaw (missing exact figure — do not assume)',
    cancellationSlabs: [],
    priorityCancellationRule: 'When an authority cancels a confirmed booking for public/official reasons, demand written cancellation memo and full refund.',
    availabilityDisclosureRule: 'Live availability is NOT tracked by Civic Help Setu. Request inspection of the official register or municipal portal.',
    receiptRules: 'Always obtain a numbered official receipt / treasury challan listing rent, taxes, and refundable caution deposit separately.',
    primarySourceId: 'src-central-mohua-disclosure',
  },
]);

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src-delhi-mcd-hall-circular',
    sourceName: 'MCD Community Hall & Barat Ghar Booking Terms, Fee & Cancellation Schedule',
    authority: 'Municipal Corporation of Delhi (MCD)',
    authorityLevel: 'municipal',
    jurisdiction: 'Delhi',
    localBody: 'Municipal Corporation of Delhi (MCD)',
    url: 'https://mcdonline.nic.in/community-hall-booking',
    issueDate: '2026-01-15',
    lastCheckedAt: '2026-12-10',
    reviewIntervalDays: 90,
    volatilityTier: 'medium',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: '',
    conflictNote: '',
    conflictsWith: '',
    missingFields: [],
    authoritativeExcerpt:
      'Applications require 15 to 90 days advance submission. Cancellation >30 days prior refunds 80% of tariff (20% administrative fee); 15–30 days prior refunds 50%; <15 days forfeits rental tariff while refundable security deposit returns in full within 15 working days post joint inspection.',
    plainExplanation:
      'Cancel more than 30 days ahead to get 80% of rent back, 15–30 days ahead for 50%, and under 15 days for 0% rent refund. Your security deposit still comes back in full within 15 working days after hall inspection unless damage is recorded.',
    authorityMappings: ['auth-municipal-estate-revenue', 'auth-institutional-hall-desk', 'auth-central-cpgrams'],
  },
  {
    id: 'src-karnataka-bbmp-circular',
    sourceName: 'BBMP Town Hall & Samudaya Bhavan Tariff, Security Deposit & RTGS Refund Circular',
    authority: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    authorityLevel: 'municipal',
    jurisdiction: 'Karnataka',
    localBody: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    url: 'https://bbmp.gov.in/townhall-reservation',
    issueDate: '2026-02-05',
    lastCheckedAt: '2026-12-08',
    reviewIntervalDays: 90,
    volatilityTier: 'medium',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: '',
    conflictNote: '',
    conflictsWith: '',
    missingFields: [],
    authoritativeExcerpt:
      'Refundable security deposit is returned within 21 working days via RTGS/NEFT subject to joint surface/property inspection. Cancellation >30 days prior refunds 75%; 15–30 days refunds 50%; <15 days forfeits tariff while security deposit remains refundable.',
    plainExplanation:
      'BBMP returns security deposits by bank transfer (RTGS/NEFT) within 21 working days after inspection. Cancelling >30 days early gives 75% rent back; 15–30 days gives 50%; under 15 days forfeits rent but not your deposit.',
    authorityMappings: ['auth-municipal-estate-revenue', 'auth-state-udd-dma', 'auth-district-collector-commission'],
  },
  {
    id: 'src-maharashtra-bmc-circular',
    sourceName: 'BMC Municipal Welfare Centres & Community Halls Booking & Seasonal Tariff Order',
    authority: 'Brihanmumbai Municipal Corporation (BMC)',
    authorityLevel: 'municipal',
    jurisdiction: 'Maharashtra',
    localBody: 'Brihanmumbai Municipal Corporation (BMC)',
    url: 'https://portal.mcgm.gov.in',
    issueDate: '2026-08-20',
    lastCheckedAt: '2026-12-12',
    reviewIntervalDays: 30,
    volatilityTier: 'high',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: 'Seasonal ward surcharge circulars update frequently; verify ward-specific utility/cleaning add-ons on the CFC counter notice.',
    conflictNote: '',
    conflictsWith: '',
    missingFields: [],
    authoritativeExcerpt:
      'Ward CFC must issue an itemized municipal receipt separating base hall tariff, utility/sanitation charges, and refundable security deposit. Cancellation >=30 days prior returns 75% tariff; 15–29 days returns 50%; <15 days forfeits tariff; deposit returns within 21 days of caretaker no-damage sign-off.',
    plainExplanation:
      'Your BMC receipt must list hall rent, cleaning/utility charges, and refundable deposit separately. Security deposit returns within 21 days of caretaker sign-off.',
    authorityMappings: ['auth-municipal-estate-revenue', 'auth-institutional-hall-desk', 'auth-state-udd-dma'],
  },
  {
    id: 'src-maharashtra-pmc-stale',
    sourceName: 'PMC Mangal Karyalaya & Cultural Hall Booking Fee Schedule (Legacy Circular)',
    authority: 'Pune Municipal Corporation (PMC)',
    authorityLevel: 'municipal',
    jurisdiction: 'Maharashtra',
    localBody: 'Pune Municipal Corporation (PMC)',
    url: 'https://www.pmc.gov.in',
    issueDate: '2025-09-10',
    lastCheckedAt: '2026-06-10',
    reviewIntervalDays: 90,
    volatilityTier: 'medium',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: 'Last verified more than 90 days ago; revised ward-wise tariff or deposit refund days may apply.',
    conflictNote: '',
    conflictsWith: '',
    missingFields: ['exact_bereavement_concession_slab', 'online_slot_cutoff_hour'],
    authoritativeExcerpt:
      'PMC Estate Department manages booking applications for municipal Mangal Karyalayas through zonal ward desks; revised seasonal fee tables require confirmation from current fiscal-year Standing Committee resolution.',
    plainExplanation:
      'This PMC record is stale (>90 days since last check) and missing exact bereavement/cutoff details. Confirm current rates directly at the PMC Estate or Zonal Ward office before paying.',
    authorityMappings: ['auth-municipal-estate-revenue', 'auth-state-udd-dma'],
  },
  {
    id: 'src-tamilnadu-gcc-conflict',
    sourceName: 'Greater Chennai Corporation Community Hall / Amma Arangam Booking & Cancellation Guidelines',
    authority: 'Greater Chennai Corporation (GCC)',
    authorityLevel: 'municipal',
    jurisdiction: 'Tamil Nadu',
    localBody: 'Greater Chennai Corporation (GCC)',
    url: 'https://chennaicorporation.gov.in/gcc/online-services/community-hall-booking/',
    issueDate: '2026-04-12',
    lastCheckedAt: '2026-11-28',
    reviewIntervalDays: 60,
    volatilityTier: 'medium',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: 'Two different cancellation cutoff windows were reported between HQ portal terms and a local zonal notice board.',
    conflictNote: 'HQ portal specifies 15-day forfeiture cutoff (50% refund for 15–30 days), while a Zonal Office counter notice displayed a 10-day cutoff. Obtain written zonal endorsement on receipt.',
    conflictsWith: 'src-tn-zonal-counter-note',
    missingFields: [],
    authoritativeExcerpt:
      'Bookings are confirmed against online portal payment receipt. HQ guidelines specify >30 days (80% refund), 15–30 days (50% refund), <15 days (no rent refund), and caution deposit refund within 15 working days post Assistant Engineer inspection.',
    plainExplanation:
      'GCC HQ rules give 80% back (>30 days) or 50% back (15–30 days), and return deposits in 15 working days. Because one local notice showed a different cutoff, get the exact rule written on your booking slip.',
    authorityMappings: ['auth-municipal-estate-revenue', 'auth-institutional-hall-desk', 'auth-state-udd-dma'],
  },
  {
    id: 'src-up-enagarsewa-unverified',
    sourceName: 'UP e-NagarSewa Municipal Barat Ghar Online Booking & Demand Challan Flow',
    authority: 'Directorate of Local Bodies / UP e-NagarSewa',
    authorityLevel: 'state',
    jurisdiction: 'Uttar Pradesh',
    localBody: 'UP Nagar Nigam / Nagar Palika',
    url: 'https://e-nagarsewaup.gov.in',
    issueDate: '2026-10-01',
    lastCheckedAt: '2026-12-01',
    reviewIntervalDays: 30,
    volatilityTier: 'high',
    bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
    reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    uncertaintyNote: 'Pending reviewer confirmation across individual Nagar Nigams (Lucknow, Kanpur, Prayagraj, Varanasi) for uniform deposit refund timelines.',
    conflictNote: '',
    conflictsWith: '',
    missingFields: ['unverified_deposit_refund_window_days', 'local_caretaker_cleaning_fee_cap'],
    authoritativeExcerpt:
      'Online booking requests on e-NagarSewa generate a digital demand note; local Nagar Nigam Asset Sections govern deposit release timelines and cleaning/power surcharge rules.',
    plainExplanation:
      'This summary is awaiting reviewer verification. Use only official e-NagarSewa challans and verify your city Nagar Nigam refund timeline in writing.',
    authorityMappings: ['auth-state-udd-dma', 'auth-municipal-estate-revenue'],
  },
  {
    id: 'src-central-mohua-disclosure',
    sourceName: 'MoHUA Citizen Charter & Public Facility Tariff Display / Receipt Transparency Guidance',
    authority: 'Ministry of Housing & Urban Affairs (MoHUA)',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    localBody: 'All Urban Local Bodies (ULBs)',
    url: 'https://mohua.gov.in',
    issueDate: '2025-11-18',
    lastCheckedAt: '2026-11-30',
    reviewIntervalDays: 180,
    volatilityTier: 'low',
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: 'Advisory framework; binding municipal tariff amounts depend on each state/ULB council notification.',
    conflictNote: '',
    conflictsWith: '',
    missingFields: [],
    authoritativeExcerpt:
      'Municipalities should prominently display sanctioned tariff schedules, caution deposit norms, and grievance officer contacts at every public facility, issue numbered receipts for all sums collected, and avoid arbitrary offline rejections.',
    plainExplanation:
      'Municipal halls should publicly display approved fee boards and issue numbered receipts. Never pay unreceipted cash fees to caretakers or third-party agents.',
    authorityMappings: ['auth-central-mohua', 'auth-municipal-estate-revenue', 'auth-institutional-hall-desk'],
  },
  {
    id: 'src-central-consumer-cpgrams',
    sourceName: 'CPGRAMS & Consumer Protection Act 2019 (e-Daakhil) Municipal Fee & Deposit Redressal Pathway',
    authority: 'DARPG (CPGRAMS) & Department of Consumer Affairs (e-Daakhil)',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    localBody: 'National / District Statutory Redressal Channels',
    url: 'https://edaakhil.nic.in',
    issueDate: '2025-07-01',
    lastCheckedAt: '2026-12-05',
    reviewIntervalDays: 180,
    volatilityTier: 'low',
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    uncertaintyNote: '',
    conflictNote: '',
    conflictsWith: '',
    missingFields: [],
    authoritativeExcerpt:
      'For fee-paid hall bookings, arbitrary retention of refundable deposits, excess unnotified charges, or uncompensated unilateral cancellations may be escalated via municipal appellate channels, CPGRAMS (pgportal.gov.in), NCH 1915, or the District Consumer Disputes Redressal Commission on e-Daakhil.',
    plainExplanation:
      'If the municipality fails to return a valid deposit or cancellation refund after written notice, you can escalate to the Municipal Commissioner, CPGRAMS, National Consumer Helpline (1915), or District Consumer Commission (e-Daakhil).',
    authorityMappings: ['auth-central-cpgrams', 'auth-central-nch-edaakhil', 'auth-district-collector-commission', 'auth-state-ombudsman-audit'],
  },
]);

export const PREP_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk_tariff_circular',
    label: 'Verify approved municipal tariff schedule, shift timing, and GST applicability from official portal or notice board',
    plainLabel: 'Check the official hall fee chart and GST rule before paying',
    mandatory: true,
  },
  {
    id: 'chk_itemized_receipt',
    label: 'Retain numbered official receipt / treasury challan showing hall rent, utilities, taxes, and refundable deposit separately',
    plainLabel: 'Keep official numbered receipt listing rent and deposit separately',
    mandatory: true,
  },
  {
    id: 'chk_pre_post_inspection',
    label: 'Complete joint pre-event and post-event premise inspection memo signed by caretaker/engineer on exit day',
    plainLabel: 'Get a signed hall condition slip before and after your event',
    mandatory: true,
  },
  {
    id: 'chk_cancellation_acknowledgement',
    label: 'Obtain dated written/portal cancellation acknowledgement with reference ID before slab cutoff deadline',
    plainLabel: 'Get a dated cancellation slip or portal reference ID',
    mandatory: false,
  },
  {
    id: 'chk_written_deduction_memo',
    label: 'Request itemized repair estimate / damage order if any amount is withheld from security deposit',
    plainLabel: 'Ask for written repair proof if money is cut from your deposit',
    mandatory: false,
  },
  {
    id: 'chk_privacy_redaction',
    label: 'Confirm no Aadhaar, PAN, phone number, email, bank account/IFSC, or UPI ID remains inside exported packet or photos',
    plainLabel: 'Remove personal ID numbers, phone, email, and bank details before sharing',
    mandatory: true,
  },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Security Deposit / Caution Money',
    plainTerm: 'Refundable Damage Deposit',
    meaning: 'A separate refundable sum collected to cover verified property damage or unpaid electricity/overtime; it is NOT rental revenue and remains refundable even when rental tariff is forfeited on late cancellation under standard bylaws.',
    bindingNote: 'Governed by municipal circular refund timeline post joint inspection.',
  },
  {
    term: 'Joint Inspection Memo / No-Dues Certificate',
    plainTerm: 'Before-and-After Hall Condition Slip',
    meaning: 'A dated exit-day checklist signed by both the applicant/representative and the facility caretaker or municipal engineer confirming furniture, electricals, and cleanliness.',
    bindingNote: 'Primary proof against arbitrary post-event deposit deductions.',
  },
  {
    term: 'Official Challan / Computerised Receipt',
    plainTerm: 'Official Payment Proof',
    meaning: 'A numbered municipal receipt or e-portal challan issued in the name of the Urban Local Body (not a personal UPI/cash slip to an individual).',
    bindingNote: 'Required for deposit refund claims, audit verification, and e-Daakhil/CPGRAMS escalation.',
  },
  {
    term: 'Priority / Statutory Requisition Cancellation',
    plainTerm: 'Emergency Government Cancellation of Your Hall Date',
    meaning: 'A clause allowing municipal/election/disaster authorities to reclaim a hall in emergencies. Standard governance norms entitle displaced bookings to full tariff and deposit refund or alternate facility allotment.',
    bindingNote: 'Always insist on a written cancellation order referencing the requisition.',
  },
  {
    term: 'Tariff Slab / Cancellation Window',
    plainTerm: 'Refund Percentage Based on Days Left Before Event',
    meaning: 'Tiered refund rule (e.g. >30 days = 75–80% refund, 15–30 days = 50% refund, <15 days = 0% rent refund) counted from the cancellation acknowledgement date to the booked event date.',
    bindingNote: 'Deadlines run from official acknowledgement date, not verbal phone calls.',
  },
  {
    term: 'e-Daakhil / District Consumer Commission',
    plainTerm: 'Online Consumer Court Portal for Unfair Deductions',
    meaning: 'Official Government of India portal (edaakhil.nic.in) enabling citizens to file fee-paid deficiency-of-service complaints against withheld deposits or unlawful charges.',
    bindingNote: 'External statutory portal; Civic Help Setu does not file on your behalf.',
  },
]);

export const UPLOAD_PRIVACY_DISCLOSURE = Object.freeze({
  title: 'Before You Select Any Receipt, Photo, or Circular File',
  storageExplanation:
    'Files are inspected and stripped locally inside your browser only. Raw file bytes are NEVER uploaded to Civic Help Setu servers or shared with third parties.',
  retentionExplanation:
    'Only safe attachment metadata (sanitized filename, MIME type, byte size, SHA-256 hash, and removed metadata tags) can be saved locally if you explicitly opt in to private draft storage. You can purge local drafts anytime.',
  sharingExplanation:
    'Nothing you add here is visible in public views or sent to any municipal portal. You stay in complete control of what you export or share externally.',
});

export const RESIDUAL_UPLOAD_RISKS = Object.freeze([
  'Visible text inside receipt photos or PDF pages (such as your full name, phone number, Aadhaar/PAN printed on an application copy, QR codes, or bank account digits) is NOT blurred automatically — crop or mask sensitive pixels before attaching.',
  'Embedded XML/XMP metadata packets inside complex PDF files cannot be fully stripped without rasterizing the PDF; PDF /Info dictionary fields are cleared locally, and raw PDFs stay on your device.',
  'Because raw binaries are never sent to our servers, server-side antivirus scanning does not run on attachments; attach only trusted documents from your own device.',
]);

export const NON_LIVE_AVAILABILITY_NOTICE =
  'Live hall slot availability is NOT tracked or guaranteed here. Always verify open dates and official receipts directly on the municipal portal or facility counter.';

export const OFFICIAL_HANDOFF_NOTICE =
  'No official complaint, cancellation, or refund claim has been submitted by Civic Help Setu. Use the verified external authority links below to file directly on the official portal and review all text before sharing.';

export const NO_GUARANTEE_DISCLAIMER =
  'Informational civic guidance only — not legal advice and not a binding municipal refund adjudication. Verify final tariffs, GST, and inspection deductions with the managing Urban Local Body.';

export const FEATURE_SPEC = Object.freeze({
  issueNumber: 4347,
  title: 'Public Community Hall Booking, Fee and Cancellation Dispute Assistant',
  schemaVersion: SCHEMA_VERSION,
  sourceSchemaVersion: SOURCE_SCHEMA_VERSION,
  maintenanceOwner: 'Civic Help Setu Municipal Services & Citizen Redressal Maintainers',
  targetAudiences: [
    'Residents & families booking municipal Barat Ghars, Samudayik Bhavans, and Kalyan Mandapams',
    'RWAs, cultural groups, and non-profit organizers verifying concessional tariffs and deposits',
    'Citizens facing overcharges, unreceipted cash demands, delayed security deposits, or cancellation refund disputes',
    'Civic legal-aid volunteers and ward helpdesk workers assisting citizens without login',
    'Verified municipal data moderators & administrators maintaining official circulars and audit logs',
  ],
  userStories: [
    'As a resident booking a Barat Ghar, I want to verify official tariff slabs, GST rules, security deposit refund timelines, and non-live availability disclosures before paying.',
    'As an applicant whose booking was cancelled or whose deposit was withheld, I want a deterministic refund & discrepancy check based on my booking, event, cancellation, and inspection dates.',
    'As a privacy-conscious citizen, I want my receipt photos stripped of EXIF/GPS metadata locally after reading clear storage/retention terms, without raw files leaving my device.',
    'As an unregistered citizen, I want to export a cited checklist and evidence index packet with official hand-off links, and review any generated summary before copying.',
    'As a verified moderator, I want to approve, request correction, reject, or retire source records with an immutable hash-chained audit trail and appeal pathway.',
  ],
  permissions: {
    guest: ['search_sources', 'analyze_dispute', 'sanitize_local_files', 'export_without_login', 'flag_source_issue'],
    citizen: ['all_guest_actions', 'save_private_account_drafts', 'submit_moderation_appeal'],
    reviewer_or_admin: ['view_review_queue', 'ingest_sources', 'moderate_sources_and_submissions', 'read_audit_log'],
  },
  journeyStates: JOURNEY_STATES.map((s) => s.id),
  explicitNonGoals: [
    'No live hall slot calendar tracking or instant booking execution',
    'No direct automated submission to MCD, BBMP, BMC, PMC, GCC, e-NagarSewa, CPGRAMS, or e-Daakhil',
    'No legally binding refund awards or adjudication of disputed structural repair estimates',
    'No server storage of raw binary uploads or sensitive citizen identity/bank/UPI credentials',
  ],
  acceptanceMetrics: {
    accuracy: '100% deterministic date-window & refund-slab calculations with explicit Unavailable markers when circular fields are missing.',
    security: 'Zero PII accepted in drafts/submissions/summaries; backend RBAC via Clerk publicMetadata; strict cross-account isolation.',
    accessibility: 'Keyboard-navigable tabs (Arrow/Home/End), visible focus rings, screen-reader live regions, semantic landmarks.',
    performance: 'Code-split workspace route, low-bandwidth compact mode, offline-ready bundled official circular set.',
  },
});
