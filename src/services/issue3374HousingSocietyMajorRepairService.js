/**
 * issue3374HousingSocietyMajorRepairService.js
 *
 * Issue #3374: Housing Society Major Repair Fund and Special Levy Disclosure Explainer.
 *
 * Helps housing society members understand how to request records and review
 * the legal, technical, and accounting basis for major repair contributions or
 * special levies raised by a housing society.
 *
 * Key guarantees & scope boundaries:
 * - Explains the four core record categories: meeting resolutions, engineer
 *   estimates/structural audits, tender/contractor selection records, and
 *   member contribution/levy statements.
 * - Grounds the member record-request checklist in applicable state cooperative
 *   society law/model bye-laws while distinguishing Apartment Ownership
 *   Associations (AOAs) / RWAs governed by Apartment Ownership Acts.
 * - Explicitly distinguishes a disputed charge or disclosure gap from proven
 *   financial misconduct (requiring statutory audit or judicial/registrar order).
 * - Does NOT duplicate municipal procurement red-flag analytics (see
 *   openContractingAnalyticsService.js / OCDS public procurement indicators).
 * - Never collects, stores, or exposes sensitive PII (Aadhaar, PAN, bank
 *   account numbers, IFSC, phone numbers, emails, passwords, or OTPs) or other
 *   members' personal ledger details.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3374_METADATA = Object.freeze({
  issueNumber: 3374,
  title: 'Housing Society Major Repair Fund and Special Levy Disclosure Explainer',
  domain: 'housing-society-repair-fund-disclosure',
  regulators:
    'State Registrars of Cooperative Societies (RCS) / Cooperative Courts / Competent Authorities under Apartment Ownership Acts',
  lastVerified: '2026-12-17',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  exposesOtherMemberPii: false,
  duplicatesMunicipalProcurementAnalytics: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_NOTES_LENGTH = 1500;
export const MAX_REVIEW_NOTES = 50;
export const LOCAL_CHECKLIST_STORAGE_KEY = 'civic_housing_society_repair_checklist_v1';

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter Aadhaar, PAN, bank account numbers, IFSC codes, phone numbers, email addresses, passwords, or OTPs, and never request or store other members’ individual personal or financial details. Keep member unit identifiers offline in [FILL OFFLINE] paper fields.';

export const NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL =
  'Evidence guardrail: A calculation dispute, missing record, or procedural lapse is NOT proof of financial misconduct or fraud. Misappropriation or kickbacks are proven only when established by a certified Statutory Auditor’s report, an Inquiry Officer’s reasoned order after hearing, or a competent Cooperative/Civil/Criminal Court judgment. Do not publish unproven accusations of fraud.';

export const SCOPE_BOUNDARY_NOTICE =
  'Scope boundary: This explainer covers member-level inspection of private/cooperative housing society major repair funds and special levies under cooperative laws and society bye-laws. It intentionally avoids duplicating municipal/public procurement red-flag analytics (such as OCDS single-bidder ratios, bid-window cohorts, or vendor win-concentration scoring).';

export const RECORD_CATEGORY_IDS = Object.freeze({
  MEETING_RESOLUTIONS: 'meeting_resolutions',
  ESTIMATES_AND_STRUCTURAL_AUDIT: 'estimates_and_structural_audit',
  TENDER_AND_CONTRACT_RECORDS: 'tender_and_contract_records',
  CONTRIBUTION_AND_LEVY_STATEMENTS: 'contribution_and_levy_statements',
});

export const SOCIETY_GOVERNANCE_TYPES = Object.freeze({
  MAHARASHTRA_CHS: 'maharashtra_chs',
  DELHI_CGHS: 'delhi_cghs',
  KARNATAKA_CHS: 'karnataka_chs',
  OTHER_STATE_CHS: 'other_state_chs',
  APARTMENT_OWNERSHIP_AOA: 'apartment_ownership_aoa',
});

export const CHARGE_CLASSIFICATION_LEVELS = Object.freeze({
  PROCEDURAL_OR_CALCULATION_DISPUTE: 'PROCEDURAL_OR_CALCULATION_DISPUTE',
  UNRESOLVED_DISCLOSURE_GAP: 'UNRESOLVED_DISCLOSURE_GAP',
  ALLEGED_IRREGULARITY_REQUIRING_AUDIT: 'ALLEGED_IRREGULARITY_REQUIRING_AUDIT',
  PROVEN_FINANCIAL_MISCONDUCT: 'PROVEN_FINANCIAL_MISCONDUCT',
  VERIFIED_COMPLIANT_BASIS: 'VERIFIED_COMPLIANT_BASIS',
});

export const CHECKLIST_STAGES = Object.freeze({
  VERIFY_GOVERNANCE: 'verify_governance',
  REQUEST_RECORDS: 'request_records',
  REVIEW_BASIS: 'review_basis',
  DISPUTE_OR_ESCALATE: 'dispute_or_escalate',
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'mh-cooperation-portal',
    name: 'Commissioner for Cooperation & Registrar of Cooperative Societies, Maharashtra',
    authority: 'Government of Maharashtra',
    officialUrl: 'https://sahakarayukta.maharashtra.gov.in',
    purpose:
      'Access Maharashtra Co-operative Societies Act, 1960, Model Bye-Laws for Cooperative Housing Societies, and Registrar grievance channels.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'mh-mahasahakar',
    name: 'MahaSahakar — Maharashtra Housing Society Portal',
    authority: 'Cooperation, Marketing & Textiles Department, Maharashtra',
    officialUrl: 'https://mahasahakar.maharashtra.gov.in',
    purpose:
      'View official model bye-law notifications, housing society circulars, structural audit guidance, and deemed conveyance/society resources.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'delhi-rcs',
    name: 'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi',
    authority: 'Government of NCT of Delhi',
    officialUrl: 'https://rcs.delhi.gov.in',
    purpose:
      'Check Delhi Co-operative Societies Act, 2003 & Rules, 2007 provisions, statutory record inspection rights, and CGHS dispute redressal.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'karnataka-sahakara',
    name: 'Department of Cooperation & Registrar of Cooperative Societies, Karnataka',
    authority: 'Government of Karnataka',
    officialUrl: 'https://sahakara.karnataka.gov.in',
    purpose:
      'Refer to Karnataka Co-operative Societies Act, 1959 & Rules, 1960 on general body powers, member inspection rights, and audit/inquiry remedies.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-acts',
    name: 'India Code — State & Central Cooperative and Apartment Statutes',
    authority: 'Legislative Department, Ministry of Law and Justice',
    officialUrl: 'https://www.indiacode.nic.in',
    purpose:
      'Verify enacted statutory text for state Cooperative Societies Acts and state Apartment Ownership Acts.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-gov-rcs-directory',
    name: 'National Portal of India — State Cooperative & Housing Authorities',
    authority: 'Government of India',
    officialUrl: 'https://services.india.gov.in',
    purpose:
      'Locate competent state Cooperative Departments and Registrar offices for states not listed individually.',
    lastVerified: '2026-12-17',
  }),
]);

export const RECORD_CATEGORY_EXPLAINERS = Object.freeze([
  Object.freeze({
    id: RECORD_CATEGORY_IDS.MEETING_RESOLUTIONS,
    title: 'General Body & Managing Committee Meeting Resolutions',
    whyItMatters:
      'A special levy or drawal from the Major Repair Fund must trace to a valid resolution passed within the financial authority prescribed by the society’s registered bye-laws.',
    whatToRequest: Object.freeze([
      'Notice and circulated agenda of the Annual General Meeting (AGM) or Special General Body Meeting (SGBM) showing prior notice period and explanatory note.',
      'Relevant extract of the signed AGM/SGBM minutes confirming quorum, total sanctioned expenditure ceiling, repair scope, fund source (Major Repair Fund vs. Sinking Fund vs. Special Levy), and instalment schedule.',
      'Managing Committee (MC) resolution only if the work falls within the MC’s delegated spending ceiling under the bye-laws, or the MC resolution calling the SGBM and implementing the GB mandate.',
    ]),
    verificationChecks: Object.freeze([
      'Confirm whether notice period met the bye-law requirement (typically 14 clear days for AGM or 7–14 days for SGBM depending on state rules/bye-laws).',
      'Check that the resolution explicitly authorizes a special levy if existing Major Repair Fund / Sinking Fund balances are insufficient.',
      'Verify that the levy apportionment formula in the demand bill matches the General Body resolution and registered bye-laws.',
    ]),
    commonDisputeTriggers: Object.freeze([
      'Special levy raised solely by Managing Committee circular without required General Body approval above its spending limit.',
      'Agenda notice omitted the levy item or failed to circulate the estimated cost before the vote.',
      'Minutes not confirmed or unsigned, or demand deviates from the sanctioned ceiling.',
    ]),
  }),
  Object.freeze({
    id: RECORD_CATEGORY_IDS.ESTIMATES_AND_STRUCTURAL_AUDIT,
    title: 'Structural Audit Reports & Engineer Cost Estimates (BOQ)',
    whyItMatters:
      'Explains why the work is necessary, whether it is urgent structural restoration versus routine maintenance or optional beautification, and how the budget total was derived.',
    whatToRequest: Object.freeze([
      'Latest Structural Audit Report (by a municipal-empanelled or licensed structural engineer, where required by building age/bye-laws) categorizing critical, major, and routine repairs.',
      'Architect / Project Management Consultant (PMC) or Engineer’s Detailed Estimate and Bill of Quantities (BOQ) listing item-wise quantities, rates, taxes (GST), contingency, and supervision fees.',
      'Scope distinction note separating capital/structural major repairs from routine annual upkeep covered by regular maintenance charges.',
    ]),
    verificationChecks: Object.freeze([
      'Check whether the estimate separates mandatory safety/structural works from discretionary upgrades.',
      'Confirm whether PMC/architect fees and contingency percentages match the General Body approval.',
      'Verify that quantities and unit areas (e.g., terrace waterproofing, external plaster, plumbing risers) align with the approved scope.',
    ]),
    commonDisputeTriggers: Object.freeze([
      'Lump-sum per-flat figure demanded without an itemized BOQ or engineering basis.',
      'Discretionary aesthetic upgrades bundled into a compulsory "urgent structural repair" levy without separate GB consent.',
      'Substantial variation between initial estimate and billed demand without supplemental GB ratification.',
    ]),
  }),
  Object.freeze({
    id: RECORD_CATEGORY_IDS.TENDER_AND_CONTRACT_RECORDS,
    title: 'Society Tender Notices, Comparative Quotes & Work Orders',
    whyItMatters:
      'Shows how the contractor was selected under the society’s bye-laws and whether payment milestones protect society funds.',
    whatToRequest: Object.freeze([
      'Copy of Tender Notice or Invitation for Sealed Quotations (and proof of notice-board / newspaper / portal publication if required above the bye-law threshold).',
      'Comparative Statement of Bids prepared by the PMC/Repair Committee comparing quoted rates, technical eligibility, and reason recorded if L1 was not chosen.',
      'Signed Work Order / Contract Agreement showing total contract value, stage-wise payment milestones, retention money percentage, and Defect Liability Period (DLP).',
      'PMC / Engineer work-measurement certification records corresponding to released contractor bills (aggregate summary, not personal vendor bank details).',
    ]),
    verificationChecks: Object.freeze([
      'Confirm at least the minimum number of competitive sealed quotations required by society bye-laws or the GB resolution were obtained.',
      'Check if any office-bearer conflict-of-interest disclosure was recorded where bye-laws restrict related-party contracts.',
      'Verify retention money and Defect Liability Period clauses are included before final contractor release.',
    ]),
    commonDisputeTriggers: Object.freeze([
      'Single contractor appointed above the bye-law threshold without inviting comparative quotations or recording urgency ratification.',
      'Scope/cost escalation beyond the sanctioned work order without a ratified variation order.',
      'Advance payments released without stage-wise PMC certification.',
    ]),
  }),
  Object.freeze({
    id: RECORD_CATEGORY_IDS.CONTRIBUTION_AND_LEVY_STATEMENTS,
    title: 'Major Repair Fund Balances & Member Contribution Statements',
    whyItMatters:
      'Demonstrates why an extra special levy is needed after accounting for existing reserves, and proves how each member’s individual share was calculated.',
    whatToRequest: Object.freeze([
      'Aggregate Major Repair Fund & Sinking Fund ledger summary (opening balance, recent collections, interest earned, prior withdrawals, and shortfall requiring special levy).',
      'Apportionment schedule showing the approved calculation basis (e.g., equal per-flat vs. carpet-area / built-up area sq.ft. basis) as mandated by the state bye-laws.',
      'Member’s own unit-level Special Levy Demand Statement showing principal share, installment dates, prior credits/adjustments, and applicable delayed-payment interest rule.',
    ]),
    verificationChecks: Object.freeze([
      'Verify whether existing Major Repair Fund reserves were utilized or earmarked before imposing a fresh special levy.',
      'Confirm the apportionment rule matches registered bye-laws (e.g., equal vs. area-weighted charges under state model bye-laws).',
      'Check that interest on overdue amounts does not exceed the statutory/bye-law simple-interest cap.',
    ]),
    commonDisputeTriggers: Object.freeze([
      'Levy calculated on an ad-hoc area basis or equal split contrary to the society’s registered bye-laws.',
      'Prior repair fund collections not reflected in the aggregate shortfall calculation.',
      'Compounding or penalty interest billed above the statutory bye-law limit.',
    ]),
  }),
]);

export const STATE_LAW_PROFILES = Object.freeze([
  Object.freeze({
    id: SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
    label: 'Maharashtra Co-operative Housing Society (MCS Act, 1960)',
    statute: 'Maharashtra Co-operative Societies Act, 1960 & MCS Rules, 1961; Model Bye-Laws (CHS)',
    relevantProvisions: Object.freeze([
      'Section 32 (MCS Act): Member right to inspect books, registers, audited statements, and minutes free of charge during office hours and obtain certified copies on payment of prescribed fees.',
      'Model Bye-Laws 69–71: Distinction between service/maintenance charges, Major Repair Fund, and Sinking Fund; basis of contribution (equal vs. area-linked as specified in bye-laws/GB resolution).',
      'Model Bye-Law 77: Mandatory periodic structural audit of buildings based on age (e.g., 15–30 years and >30 years) and General Body action on remedial works.',
      'Model Bye-Laws 157–160 & 171–174: General Body sanction for major repairs, tender procedure, and member inspection/complaint escalation to Deputy/Assistant Registrar or Cooperative Court (Section 91).',
    ]),
    noticeRuleNote:
      'AGM requires 14 clear days’ notice; SGBM typically requires 7 clear days (or as adopted in registered bye-laws). Managing Committee cannot unilaterally exceed its bye-law repair spending ceiling.',
    escalationAuthority:
      'Deputy / Assistant Registrar of Cooperative Societies (Ward/Taluka) for record inspection/bye-law enforcement; Cooperative Court (Section 91) for levy validity/money disputes; Statutory Auditor / Section 81–83 inquiry for audit/misconduct.',
    officialUrl: 'https://sahakarayukta.maharashtra.gov.in',
    secondaryUrl: 'https://mahasahakar.maharashtra.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: SOCIETY_GOVERNANCE_TYPES.DELHI_CGHS,
    label: 'Delhi Co-operative Group Housing Society (DCS Act, 2003)',
    statute: 'Delhi Co-operative Societies Act, 2003 & DCS Rules, 2007',
    relevantProvisions: Object.freeze([
      'DCS Act & Rules (Inspection of Books & Minutes): Members may inspect society bye-laws, general body/committee minutes, audited balance sheets, and annual returns during office hours and request copies on payment of prescribed charges.',
      'General Body Authority: Capital/major structural repair proposals and special assessments require General Body approval with proper agenda notice and recorded resolution.',
      'Section 70 / Arbitration & Registrar Oversight: Disputes touching the business/constitution/demands of a cooperative society may be referred to the Registrar of Cooperative Societies (RCS) / arbitration.',
    ]),
    noticeRuleNote:
      'Check the society’s registered bye-laws and DCS Rules for AGM/SGBM notice days (commonly 14 days for AGM / 7–15 days as registered) and quorum before challenging a levy.',
    escalationAuthority:
      'Registrar of Cooperative Societies (RCS), Government of NCT of Delhi (for record access and statutory inquiry/arbitration under DCS Act).',
    officialUrl: 'https://rcs.delhi.gov.in',
    secondaryUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: SOCIETY_GOVERNANCE_TYPES.KARNATAKA_CHS,
    label: 'Karnataka Co-operative Housing Society (KCS Act, 1959)',
    statute: 'Karnataka Co-operative Societies Act, 1959 & KCS Rules, 1960',
    relevantProvisions: Object.freeze([
      'Member Inspection Rights (KCS Act/Rules): Members have statutory access to registered bye-laws, general body/board minutes, annual audited accounts, and their own member ledger.',
      'General Body & Reserve Utilization: Major repair special levies and reserve fund draws must follow registered bye-laws and General Body sanction.',
      'Section 64 / 65 / 70: Statutory inquiry/inspection by Registrar and dispute settlement before the Registrar/Arbitrator.',
    ]),
    noticeRuleNote:
      'Verify registered bye-laws for special general meeting notice requirements and Managing Committee financial limits.',
    escalationAuthority:
      'Jurisdictional Assistant / Deputy Registrar of Cooperative Societies (Karnataka Cooperation Department).',
    officialUrl: 'https://sahakara.karnataka.gov.in',
    secondaryUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: SOCIETY_GOVERNANCE_TYPES.OTHER_STATE_CHS,
    label: 'Other State Cooperative Housing Society (State Cooperative Act)',
    statute: 'Applicable State Co-operative Societies Act, Rules & Registered Society Bye-Laws',
    relevantProvisions: Object.freeze([
      'Every state Cooperative Societies Act grants members the right to inspect registered bye-laws, AGM/MC minutes, and audited financial statements and obtain copies on notified fee payment.',
      'Major repair special levies must follow the society’s registered bye-laws on General Body sanction, tender quotes, and unit-wise apportionment.',
      'Audit objections, test audits, and statutory inquiries are conducted only under the applicable State Cooperative Societies Act.',
    ]),
    noticeRuleNote:
      'Always read the society’s own registered bye-laws alongside the state Cooperative Societies Rules for notice days, MC spending caps, and interest limits.',
    escalationAuthority:
      'State Registrar of Cooperative Societies (locate via National Portal of India state cooperative directory).',
    officialUrl: 'https://services.india.gov.in',
    secondaryUrl: 'https://www.indiacode.nic.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: SOCIETY_GOVERNANCE_TYPES.APARTMENT_OWNERSHIP_AOA,
    label: 'Apartment Ownership Association (AOA) / Condominium / RWA',
    statute:
      'State Apartment Ownership Act (e.g., MAOA 1970, Delhi AOA 1986, UP Apartment Act 2010, Karnataka AOA 1972) or Societies Registration Act, 1860',
    relevantProvisions: Object.freeze([
      'Governance Boundary: AOAs/Condominiums are NOT Cooperative Housing Societies; the Registrar of Cooperative Societies (RCS) does NOT have jurisdiction over them.',
      'Deed of Declaration & Registered Bye-Laws: Common expense sharing and major repair/sinking fund levies are typically governed by Undivided Interest (UDS) / built-up area percentage in the Deed of Declaration and Association Bye-Laws.',
      'General Body / Board Approvals: Special assessments require Association General Body resolution under the registered bye-laws and state Apartment Act.',
    ]),
    noticeRuleNote:
      'Check the Deed of Declaration and AOA Bye-Laws for special assessment voting thresholds (often simple or 2/3 majority depending on state Apartment Act) and Competent Authority / Civil / Consumer remedies.',
    escalationAuthority:
      'Competent Authority designated under the State Apartment Ownership Act (e.g., Municipal/Housing Authority/Registrar of Societies under SRA 1860 where applicable) or Civil/Consumer Forum.',
    officialUrl: 'https://www.indiacode.nic.in',
    secondaryUrl: 'https://services.india.gov.in',
    lastVerified: '2026-12-17',
  }),
]);

export const MEMBER_RECORD_REQUEST_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'chk-confirm-legal-form',
    stage: CHECKLIST_STAGES.VERIFY_GOVERNANCE,
    title: 'Confirm legal registration form (Cooperative Housing Society vs. AOA/RWA)',
    detail:
      'Check your share certificate, Deed of Declaration, or registration certificate to confirm whether Cooperative Society law or an Apartment Ownership Act applies.',
    groundedIn: 'State Cooperative Societies Acts vs. State Apartment Ownership Acts',
    required: true,
  }),
  Object.freeze({
    id: 'chk-obtain-bylaws',
    stage: CHECKLIST_STAGES.VERIFY_GOVERNANCE,
    title: 'Check registered bye-laws on repair funds, MC spending caps, and apportionment',
    detail:
      'Locate the exact bye-law clauses specifying Managing Committee monetary limits, General Body sanction rules, structural audit frequency, and whether levies are equal or area-based.',
    groundedIn: 'Registered Society Bye-Laws (e.g., Model Bye-Laws 69–77, 157–160)',
    required: true,
  }),
  Object.freeze({
    id: 'chk-request-resolutions',
    stage: CHECKLIST_STAGES.REQUEST_RECORDS,
    title: 'Request AGM/SGBM notice, agenda, attendance count & signed resolution extract',
    detail:
      'Ask in writing for the meeting notice, circulated explanatory note, quorum/attendance confirmation, and exact signed resolution approving the major repair budget and special levy.',
    groundedIn: 'Statutory member inspection rights (e.g., MCS Act Sec. 32 / DCS Act / KCS Act)',
    required: true,
  }),
  Object.freeze({
    id: 'chk-request-estimates',
    stage: CHECKLIST_STAGES.REQUEST_RECORDS,
    title: 'Request Structural Audit Report and itemized Engineer/PMC BOQ estimate',
    detail:
      'Inspect the licensed structural engineer’s report and itemized Bill of Quantities showing quantities, unit rates, GST, PMC fee, and contingency.',
    groundedIn: 'Model Bye-Law structural audit & General Body financial disclosure norms',
    required: true,
  }),
  Object.freeze({
    id: 'chk-request-tenders',
    stage: CHECKLIST_STAGES.REQUEST_RECORDS,
    title: 'Request tender notice, comparative bid summary & signed work order',
    detail:
      'Request the invitation for quotes/tender, comparative evaluation table (including rationale if L1 was bypassed), work order milestones, retention, and DLP terms.',
    groundedIn: 'Cooperative tender procedure bye-laws & General Body sanction conditions',
    required: true,
  }),
  Object.freeze({
    id: 'chk-request-fund-statement',
    stage: CHECKLIST_STAGES.REQUEST_RECORDS,
    title: 'Request aggregate Major Repair Fund balance & your own unit levy calculation sheet',
    detail:
      'Ask for the society-level Major Repair / Sinking Fund summary showing why a special levy is needed, plus only your own flat’s calculation ledger (do not request other members’ PII).',
    groundedIn: 'Society accounting rules & member privacy boundaries',
    required: true,
  }),
  Object.freeze({
    id: 'chk-retain-acknowledgement',
    stage: CHECKLIST_STAGES.REQUEST_RECORDS,
    title: 'Submit dated written request and preserve stamped receipt or email trail',
    detail:
      'Address the request to the Society Secretary/Committee, offer notified copying charges where required, and keep dated proof of delivery.',
    groundedIn: 'Statutory copy-request procedure & evidentiary trail for Registrar escalation',
    required: true,
  }),
  Object.freeze({
    id: 'chk-audit-basis',
    stage: CHECKLIST_STAGES.REVIEW_BASIS,
    title: 'Cross-check levy bill against resolution ceiling, existing reserves & bye-law formula',
    detail:
      'Verify that (sanctioned cost minus existing Major Repair Fund utilization) divided by the bye-law apportionment rule matches your unit demand.',
    groundedIn: 'Registered Bye-Laws & General Body resolution terms',
    required: true,
  }),
  Object.freeze({
    id: 'chk-separate-dispute-vs-misconduct',
    stage: CHECKLIST_STAGES.DISPUTE_OR_ESCALATE,
    title: 'Classify the issue accurately before escalating (dispute vs. missing records vs. audit)',
    detail:
      'Distinguish a billing/quorum/apportionment dispute or unprovided records from proven financial misconduct; request inspection or statutory audit/dispute adjudication accordingly.',
    groundedIn: 'Cooperative dispute/inspection/inquiry remedies & non-defamation safeguards',
    required: true,
  }),
]);

export const DISPUTE_VS_MISCONDUCT_MATRIX = Object.freeze([
  Object.freeze({
    classification: CHARGE_CLASSIFICATION_LEVELS.PROCEDURAL_OR_CALCULATION_DISPUTE,
    label: 'Disputed Charge / Procedural or Calculation Issue',
    isProvenMisconduct: false,
    examples: Object.freeze([
      'Apportionment charged equally instead of carpet-area basis (or vice versa) contrary to registered bye-laws.',
      'Managing Committee levied charge above its monetary ceiling without General Body ratification.',
      'Short notice (< statutory days) or missing agenda circulation before SGBM vote.',
      'Arithmetic error, unadjusted advance/credit, or interest above bye-law limit.',
    ]),
    burdenOfProofAndStatus:
      'Civil/cooperative billing or governance dispute. Does NOT prove dishonesty or misappropriation.',
    appropriateRemedy:
      'Submit written objection referencing specific bye-law/resolution mismatch, seek SGBM/Committee rectification, or file a cooperative dispute / AOA competent-authority complaint.',
  }),
  Object.freeze({
    classification: CHARGE_CLASSIFICATION_LEVELS.UNRESOLVED_DISCLOSURE_GAP,
    label: 'Disclosure Gap / Delayed or Refused Record Inspection',
    isProvenMisconduct: false,
    examples: Object.freeze([
      'Society ignored or refused written request for minutes, structural audit, BOQ, comparative quotes, or aggregate repair fund ledger.',
      'Demand bill issued without sharing the underlying General Body resolution date or calculation basis.',
    ]),
    burdenOfProofAndStatus:
      'Transparency and statutory inspection non-compliance. Absence of disclosed records alone is NOT proof of embezzlement.',
    appropriateRemedy:
      'Send formal reminder with 7–15 day compliance request and escalate with dated acknowledgement to the Registrar of Cooperative Societies (or AOA Competent Authority) seeking an order to produce records.',
  }),
  Object.freeze({
    classification: CHARGE_CLASSIFICATION_LEVELS.ALLEGED_IRREGULARITY_REQUIRING_AUDIT,
    label: 'Unproven Irregularity Indicators Warranting Audit or Inquiry',
    isProvenMisconduct: false,
    examples: Object.freeze([
      'Material variance between sanctioned contract value and billed amounts without General Body variation approval.',
      'Large cash payments lacking supporting vouchers or work-measurement certificates.',
      'Undisclosed related-party contractor award or payments released without PMC completion sign-off.',
    ]),
    burdenOfProofAndStatus:
      'Prima facie audit concern requiring verification through society books. Remains UNPROVEN until an authorized auditor or statutory inquiry officer examines records and hears both sides.',
    appropriateRemedy:
      'Place written audit points before the General Body/Statutory Auditor, request a Test Audit or Registrar Inquiry under state cooperative law, and preserve documentary records.',
  }),
  Object.freeze({
    classification: CHARGE_CLASSIFICATION_LEVELS.PROVEN_FINANCIAL_MISCONDUCT,
    label: 'Proven Financial Misconduct',
    isProvenMisconduct: true,
    examples: Object.freeze([
      'Certified Statutory Auditor / Special Audit report establishing falsified invoices, phantom work, or diversion of Major Repair Fund.',
      'Reasoned order of Registrar / Inquiry Officer (after statutory hearing) holding office-bearers liable for misappropriation or surcharge.',
      'Final Cooperative Court, Civil Court, or Criminal Court judgment finding financial fraud or breach of trust.',
    ]),
    burdenOfProofAndStatus:
      'Established ONLY by formal statutory audit finding, reasoned quasi-judicial inquiry order, or court judgment—never by member suspicion or social-media/WhatsApp claims.',
    appropriateRemedy:
      'Initiate statutory surcharge/recovery under cooperative law, seek committee disqualification/administrator appointment via Registrar, or pursue criminal/civil proceedings grounded in the certified order.',
  }),
]);

export const SCOPE_BOUNDARY_COMPARISON = Object.freeze({
  housingSocietyRepairDisclosure: Object.freeze({
    issueNumber: 3374,
    subject: 'Private/cooperative housing society repair funds and member special levies',
    legalBasis: 'State Cooperative Societies Acts, Model Bye-Laws, Apartment Ownership Acts, Deeds of Declaration',
    primaryActors: 'Society Members, Managing Committee, General Body, PMC/Structural Engineer, Registrar of Cooperative Societies',
    purpose: 'Help members inspect resolutions, BOQ estimates, society quotes/work orders, and levy calculation sheets, and separate billing disputes from proven misconduct.',
  }),
  municipalProcurementRedFlagAnalytics: Object.freeze({
    existingServiceFile: 'src/services/openContractingAnalyticsService.js',
    subject: 'Government / municipal public contracting notices, awards, and amendments (OCDS)',
    legalBasis: 'Open Contracting Data Standard (OCDS) & public procurement transparency rules',
    indicatorsNotDuplicated: Object.freeze([
      'OCDS-RF-01 Repeated Single-Bid Awards',
      'OCDS-RF-02 Abbreviated Bidding Window',
      'OCDS-RF-03 Unusual Amendment Frequency & Cost Escalation',
      'OCDS-RF-04 Price Outlier vs Estimated Benchmark',
      'OCDS-RF-05 High Vendor Win Concentration',
    ]),
    boundaryRule:
      'Issue #3374 must never reimplement or mirror OCDS municipal red-flag scoring or public vendor concentration analytics.',
  }),
});

const PROHIBITED_PII_WORD_TOKENS = Object.freeze([
  'aadhaar',
  'pan',
  'password',
  'biometric',
  'ifsc',
  'otp',
  'phone',
  'mobile',
  'email',
  'upi',
]);

const PROHIBITED_PII_COMPOUND_TOKENS = Object.freeze([
  'bankaccount',
  'accountnumber',
]);

const SENSITIVE_TEXT_PATTERNS = Object.freeze([
  { label: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'ifsc', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi },
  { label: 'email', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { label: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { label: 'bankAccount', regex: /\b\d{9,18}\b/g },
]);

/**
 * Checks whether free text contains sensitive personal or banking identifiers.
 */
export function containsSensitivePII(input = '') {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_TEXT_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(input);
  });
}

/**
 * Redacts sensitive personal or banking identifiers from free text.
 */
export function redactSensitiveText(input = '') {
  if (typeof input !== 'string') return '';
  let result = input;
  for (const { label, regex } of SENSITIVE_TEXT_PATTERNS) {
    regex.lastIndex = 0;
    result = result.replace(regex, `[REDACTED_${label.toUpperCase()}]`);
  }
  return result.trim();
}

/**
 * Rejects payloads containing prohibited PII keys to enforce privacy-by-default.
 */
export function assertNoProhibitedPiiKeys(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Payload must be a non-null object.');
  }
  const flagged = Object.keys(payload).filter((key) => {
    const tokens = key
      .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(Boolean);
    const compact = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    return (
      tokens.some((token) => PROHIBITED_PII_WORD_TOKENS.includes(token)) ||
      PROHIBITED_PII_COMPOUND_TOKENS.some((compound) => compact.includes(compound))
    );
  });
  if (flagged.length > 0) {
    throw new Error(`Prohibited PII fields are not allowed: ${flagged.join(', ')}`);
  }
}

/**
 * Evaluates whether an official source verification date is fresh or stale.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const parsed = Date.parse(lastVerifiedDate);
  if (Number.isNaN(parsed)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);
  if (Number.isNaN(refMs)) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }
  const ageDays = Math.max(0, Math.floor((refMs - parsed) / (1000 * 60 * 60 * 24)));
  const fresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    fresh,
    ageDays,
    status: fresh ? 'FRESH' : 'STALE',
  };
}

/**
 * Returns structured guidance explaining meeting resolutions, estimates,
 * tender records, and contribution statements.
 */
export function getRepairRecordExplainer(categoryId = null) {
  const categories = categoryId
    ? RECORD_CATEGORY_EXPLAINERS.filter((item) => item.id === categoryId)
    : RECORD_CATEGORY_EXPLAINERS;

  return {
    issueNumber: ISSUE_3374_METADATA.issueNumber,
    categories,
    exposesOtherMemberPii: false,
    duplicatesMunicipalProcurementAnalytics: false,
    scopeBoundaryNotice: SCOPE_BOUNDARY_NOTICE,
    privacyNotice: PRIVACY_NOTICE,
  };
}

/**
 * Returns the state-law / bye-law profile and member record-request checklist.
 */
export function getMemberRecordRequestChecklist({
  governanceType = SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
  stage = null,
  referenceDate = new Date(),
} = {}) {
  const profile =
    STATE_LAW_PROFILES.find((item) => item.id === governanceType) ||
    STATE_LAW_PROFILES.find((item) => item.id === SOCIETY_GOVERNANCE_TYPES.OTHER_STATE_CHS);

  const checklist = stage
    ? MEMBER_RECORD_REQUEST_CHECKLIST.filter((item) => item.stage === stage)
    : MEMBER_RECORD_REQUEST_CHECKLIST;

  const sourcesWithFreshness = OFFICIAL_SOURCES.map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src.lastVerified, referenceDate),
  }));

  return {
    issueNumber: ISSUE_3374_METADATA.issueNumber,
    governanceProfile: profile,
    isCooperativeRegistrarApplicable: profile.id !== SOCIETY_GOVERNANCE_TYPES.APARTMENT_OWNERSHIP_AOA,
    checklist,
    officialSources: sourcesWithFreshness,
    privacyNotice: PRIVACY_NOTICE,
  };
}

/**
 * Builds a privacy-safe written record-request letter draft with [FILL OFFLINE]
 * placeholders so members never store personal details in the app.
 */
export function buildRecordRequestDraft({
  governanceType = SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
  levySubject = 'Major Repair Fund / Special Levy Demand',
  requestedCategories = Object.values(RECORD_CATEGORY_IDS),
} = {}) {
  const safeSubject = redactSensitiveText(String(levySubject || 'Major Repair Fund / Special Levy Demand')).slice(
    0,
    200
  );
  const { governanceProfile } = getMemberRecordRequestChecklist({ governanceType });

  const requestedItems = RECORD_CATEGORY_EXPLAINERS.filter((cat) => requestedCategories.includes(cat.id));
  const selectedCategories = requestedItems.length > 0 ? requestedItems : RECORD_CATEGORY_EXPLAINERS;

  const bulletLines = selectedCategories.flatMap((cat) => [
    `${cat.title}:`,
    ...cat.whatToRequest.map((line) => `  - ${line}`),
  ]);

  const authorityHeader =
    governanceProfile.id === SOCIETY_GOVERNANCE_TYPES.APARTMENT_OWNERSHIP_AOA
      ? 'To: The President / Secretary, Managing Board, [FILL OFFLINE: Association Name]'
      : 'To: The Hon. Secretary / Managing Committee, [FILL OFFLINE: Co-operative Housing Society Name]';

  const draftText = [
    'Date: [FILL OFFLINE: DD/MM/YYYY]',
    authorityHeader,
    `Subject: Request for Inspection / Certified Copies of Records — ${safeSubject}`,
    '',
    'Dear Sir / Madam,',
    '',
    'I am a bonafide member / flat owner ([FILL OFFLINE: Wing & Flat/Unit No.], [FILL OFFLINE: Share Certificate / Membership No.]).',
    `Pursuant to ${governanceProfile.statute} and our registered bye-laws, I request inspection and/or certified copies (against applicable copying charges, if any) of the following records limited to the major repair / special levy demand (excluding any other member’s personal contact or financial details):`,
    '',
    ...bulletLines,
    '',
    'Kindly inform me in writing of the date, time, and copying fee within 7 days so I may complete inspection / collect copies against acknowledgement.',
    '',
    'Yours faithfully,',
    '[FILL OFFLINE: Member Name & Signature]',
    '[FILL OFFLINE: Contact Details]',
  ].join('\n');

  return {
    governanceType: governanceProfile.id,
    statute: governanceProfile.statute,
    escalationAuthority: governanceProfile.escalationAuthority,
    usesOfflinePlaceholders: true,
    privacyNotice: PRIVACY_NOTICE,
    draftText,
  };
}

/**
 * Computes a transparent member-level sanity check for a special levy demand
 * without collecting personal identifiers or duplicating municipal procurement analytics.
 */
export function reviewSpecialLevyBasis(input = {}) {
  assertNoProhibitedPiiKeys(input);

  const sanctionedCost = Number(input.sanctionedCost ?? 0);
  const existingRepairFundApplied = Number(input.existingRepairFundApplied ?? 0);
  const totalUnitsOrArea = Number(input.totalUnitsOrArea ?? 0);
  const memberUnitsOrArea = Number(input.memberUnitsOrArea ?? 0);
  const billedSpecialLevy = Number(input.billedSpecialLevy ?? 0);

  if (
    !Number.isFinite(sanctionedCost) ||
    !Number.isFinite(existingRepairFundApplied) ||
    !Number.isFinite(totalUnitsOrArea) ||
    !Number.isFinite(memberUnitsOrArea) ||
    !Number.isFinite(billedSpecialLevy) ||
    sanctionedCost < 0 ||
    existingRepairFundApplied < 0 ||
    totalUnitsOrArea <= 0 ||
    memberUnitsOrArea <= 0 ||
    billedSpecialLevy < 0
  ) {
    throw new Error('All repair levy calculation inputs must be valid non-negative numbers with positive share denominators.');
  }

  const netLevyRequired = Math.max(0, sanctionedCost - existingRepairFundApplied);
  const expectedMemberShare = Math.round((netLevyRequired * (memberUnitsOrArea / totalUnitsOrArea)) * 100) / 100;
  const varianceAmount = Math.round((billedSpecialLevy - expectedMemberShare) * 100) / 100;
  const hasCalculationDiscrepancy = Math.abs(varianceAmount) > 1;

  return {
    sanctionedCost,
    existingRepairFundApplied,
    netLevyRequired,
    expectedMemberShare,
    billedSpecialLevy,
    varianceAmount,
    hasCalculationDiscrepancy,
    note: hasCalculationDiscrepancy
      ? 'Billed demand differs from the expected proportional share based on sanctioned cost minus repair fund applied. This indicates a calculation or apportionment discrepancy to verify against the resolution and bye-laws (not proof of misconduct).'
      : 'Billed demand aligns with the proportional calculation from the supplied figures; still verify the underlying signed resolution, BOQ, and apportionment bye-law.',
  };
}

/**
 * Deterministically distinguishes a disputed charge or missing disclosure from
 * proven financial misconduct based on documented evidence inputs.
 */
export function classifyRepairLevyConcern(evidence = {}) {
  assertNoProhibitedPiiKeys(evidence);

  const {
    hasCertifiedAuditMisconductFinding = false,
    hasRegistrarInquiryOrderOfMisconduct = false,
    hasCourtJudgmentOfMisconduct = false,
    hasRefusedOrMissingRecords = false,
    hasResolutionOrQuorumDefect = false,
    hasApportionmentOrBillingDiscrepancy = false,
    hasUnexplainedCostVarianceOrUnvouchedSpend = false,
  } = evidence;

  const isProvenMisconduct = Boolean(
    hasCertifiedAuditMisconductFinding || hasRegistrarInquiryOrderOfMisconduct || hasCourtJudgmentOfMisconduct
  );

  if (isProvenMisconduct) {
    return {
      classification: CHARGE_CLASSIFICATION_LEVELS.PROVEN_FINANCIAL_MISCONDUCT,
      isProvenFinancialMisconduct: true,
      isDisputedChargeOnly: false,
      summary:
        'Proven financial misconduct: backed by an explicit statutory audit finding, reasoned Registrar inquiry order, or final court judgment.',
      recommendedNextSteps: [
        'Obtain certified copy of the audit/inquiry/court order.',
        'Proceed under statutory surcharge, recovery, or committee-disqualification remedies provided in the applicable Act.',
      ],
      guardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
    };
  }

  if (hasUnexplainedCostVarianceOrUnvouchedSpend) {
    return {
      classification: CHARGE_CLASSIFICATION_LEVELS.ALLEGED_IRREGULARITY_REQUIRING_AUDIT,
      isProvenFinancialMisconduct: false,
      isDisputedChargeOnly: true,
      summary:
        'Unproven irregularity indicator: requires Statutory Audit / Test Audit or Registrar Inquiry verification before any misconduct conclusion can be drawn.',
      recommendedNextSteps: [
        'Submit written record inspection request for BOQ, comparative quotes, work order, and PMC payment certificates.',
        'Place specific accounting discrepancies in writing before the Statutory Auditor / General Body or seek a Registrar inspection/inquiry.',
      ],
      guardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
    };
  }

  if (hasRefusedOrMissingRecords) {
    return {
      classification: CHARGE_CLASSIFICATION_LEVELS.UNRESOLVED_DISCLOSURE_GAP,
      isProvenFinancialMisconduct: false,
      isDisputedChargeOnly: true,
      summary:
        'Disclosure gap (not proven misconduct): required resolutions, estimates, quotes, or fund statements have not been furnished for inspection.',
      recommendedNextSteps: [
        'Send a dated written record request with acknowledgement and allow the statutory/reasonable inspection window.',
        'If still withheld, escalate to the competent Registrar of Cooperative Societies (or AOA Competent Authority) for record production.',
      ],
      guardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
    };
  }

  if (hasResolutionOrQuorumDefect || hasApportionmentOrBillingDiscrepancy) {
    return {
      classification: CHARGE_CLASSIFICATION_LEVELS.PROCEDURAL_OR_CALCULATION_DISPUTE,
      isProvenFinancialMisconduct: false,
      isDisputedChargeOnly: true,
      summary:
        'Disputed charge / procedural issue (not proven misconduct): relates to bye-law apportionment formula, meeting authority/notice, or calculation variance.',
      recommendedNextSteps: [
        'File a written billing/procedural objection citing the exact bye-law clause and General Body resolution.',
        'Request review at the next General Body or file a cooperative/AOA billing dispute before the competent forum.',
      ],
      guardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
    };
  }

  return {
    classification: CHARGE_CLASSIFICATION_LEVELS.VERIFIED_COMPLIANT_BASIS,
    isProvenFinancialMisconduct: false,
    isDisputedChargeOnly: false,
    summary:
      'No dispute or misconduct indicator flagged from the supplied inputs; preserve copies of the resolution, BOQ, work order, and payment receipts for your records.',
    recommendedNextSteps: [
      'Retain stamped demand notices, receipts, and relevant General Body minutes extract.',
    ],
    guardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
  };
}

function resolveStorage(customStorage = null) {
  if (customStorage) return customStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Creates and persists a local-only member checklist state in browser storage.
 */
export function createLocalRepairReviewTracker(
  { governanceType = SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS, note = '' } = {},
  customStorage = null
) {
  if (containsSensitivePII(note)) {
    throw new Error('Sensitive personal or banking identifiers cannot be saved in local tracker notes.');
  }

  const sanitizedNote = redactSensitiveText(String(note || '')).slice(0, MAX_NOTES_LENGTH);
  const tracker = {
    issueNumber: ISSUE_3374_METADATA.issueNumber,
    governanceType,
    createdAt: new Date().toISOString(),
    completedChecklistIds: [],
    notes: sanitizedNote ? [{ id: 'note-1', text: sanitizedNote, createdAt: new Date().toISOString() }] : [],
  };

  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_CHECKLIST_STORAGE_KEY, JSON.stringify(tracker));
  }
  return tracker;
}

/**
 * Reads the saved local-only repair review tracker.
 */
export function readLocalRepairReviewTracker(customStorage = null) {
  const storage = resolveStorage(customStorage);
  if (!storage) return null;
  const raw = storage.getItem(LOCAL_CHECKLIST_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Toggles completion of a member checklist item in local-only storage.
 */
export function toggleChecklistItem(itemId, completed = true, customStorage = null) {
  const validItem = MEMBER_RECORD_REQUEST_CHECKLIST.find((item) => item.id === itemId);
  if (!validItem) {
    throw new Error(`Unknown checklist item id: ${itemId}`);
  }

  const current = readLocalRepairReviewTracker(customStorage) || createLocalRepairReviewTracker({}, customStorage);
  const nextSet = new Set(current.completedChecklistIds || []);
  if (completed) {
    nextSet.add(itemId);
  } else {
    nextSet.delete(itemId);
  }

  const updated = {
    ...current,
    completedChecklistIds: Array.from(nextSet),
    updatedAt: new Date().toISOString(),
  };

  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Appends a privacy-checked review note to the local tracker.
 */
export function addRepairReviewNote(noteText = '', customStorage = null) {
  const trimmed = String(noteText || '').trim();
  if (!trimmed) {
    throw new Error('Review note text cannot be empty.');
  }
  if (containsSensitivePII(trimmed)) {
    throw new Error('Sensitive personal or banking identifiers cannot be saved in review notes.');
  }

  const current = readLocalRepairReviewTracker(customStorage) || createLocalRepairReviewTracker({}, customStorage);
  const existingNotes = Array.isArray(current.notes) ? current.notes : [];
  const nextNotes = [
    ...existingNotes,
    {
      id: `note-${existingNotes.length + 1}`,
      text: redactSensitiveText(trimmed).slice(0, MAX_NOTES_LENGTH),
      createdAt: new Date().toISOString(),
    },
  ].slice(-MAX_REVIEW_NOTES);

  const updated = {
    ...current,
    notes: nextNotes,
    updatedAt: new Date().toISOString(),
  };

  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_CHECKLIST_STORAGE_KEY, JSON.stringify(updated));
  }
  return updated;
}

/**
 * Clears the local-only repair review tracker.
 */
export function clearLocalRepairReviewTracker(customStorage = null) {
  const storage = resolveStorage(customStorage);
  if (storage) {
    storage.removeItem(LOCAL_CHECKLIST_STORAGE_KEY);
  }
}

/**
 * Builds an XSS-safe printable HTML summary of the member's checklist & notes.
 */
export function buildPrintableRepairReviewHtml(tracker = {}, { governanceType = null } = {}) {
  const selectedType =
    governanceType || tracker?.governanceType || SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS;
  const { governanceProfile, checklist } = getMemberRecordRequestChecklist({ governanceType: selectedType });
  const completedSet = new Set(Array.isArray(tracker?.completedChecklistIds) ? tracker.completedChecklistIds : []);
  const notes = Array.isArray(tracker?.notes) ? tracker.notes : [];

  const checklistRows = checklist
    .map((item) => {
      const status = completedSet.has(item.id) ? '[DONE]' : '[ ]';
      return `<li><strong>${escapeHtml(status)} ${escapeHtml(item.title)}</strong><br/><span>${escapeHtml(
        item.detail
      )}</span></li>`;
    })
    .join('');

  const noteRows =
    notes.length > 0
      ? notes.map((n) => `<li>${escapeHtml(redactSensitiveText(n.text || ''))}</li>`).join('')
      : '<li>No review notes recorded.</li>';

  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8" />',
    `<title>${escapeHtml(ISSUE_3374_METADATA.title)}</title>`,
    '<style>body{font-family:system-ui,sans-serif;line-height:1.5;padding:24px;max-width:860px;margin:0 auto;}h1,h2{color:#111827;}ul{padding-left:20px;}li{margin-bottom:8px;}.notice{background:#f3f4f6;padding:12px;border-left:4px solid #1d4ed8;margin:12px 0;}</style>',
    '</head>',
    '<body>',
    `<h1>${escapeHtml(ISSUE_3374_METADATA.title)}</h1>`,
    `<p><strong>Governance Framework:</strong> ${escapeHtml(governanceProfile.label)}</p>`,
    `<p><strong>Applicable Statute:</strong> ${escapeHtml(governanceProfile.statute)}</p>`,
    `<p><strong>Member / Flat Reference:</strong> [FILL OFFLINE]</p>`,
    `<div class="notice">${escapeHtml(NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL)}</div>`,
    '<h2>Record-Request & Review Checklist</h2>',
    `<ul>${checklistRows}</ul>`,
    '<h2>Member Review Notes</h2>',
    `<ul>${noteRows}</ul>`,
    `<p><small>${escapeHtml(PRIVACY_NOTICE)}</small></p>`,
    '</body>',
    '</html>',
  ].join('');
}

/**
 * Returns a complete, privacy-safe overview payload for Issue #3374.
 */
export function getHousingSocietyMajorRepairOverview({
  governanceType = SOCIETY_GOVERNANCE_TYPES.MAHARASHTRA_CHS,
  referenceDate = new Date(),
} = {}) {
  return {
    metadata: ISSUE_3374_METADATA,
    privacyNotice: PRIVACY_NOTICE,
    nonDefamationGuardrail: NON_DEFAMATION_AND_EVIDENCE_GUARDRAIL,
    scopeBoundaryNotice: SCOPE_BOUNDARY_NOTICE,
    scopeBoundaryComparison: SCOPE_BOUNDARY_COMPARISON,
    recordExplainer: getRepairRecordExplainer(),
    checklistBundle: getMemberRecordRequestChecklist({ governanceType, referenceDate }),
    disputeVsMisconductMatrix: DISPUTE_VS_MISCONDUCT_MATRIX,
  };
}
