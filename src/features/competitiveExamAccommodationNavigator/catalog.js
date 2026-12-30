/**
 * @file catalog.js
 * @description Jurisdiction-aware catalog for Issue #6939:
 * Competitive Examination Accommodation and Disability Support Navigator.
 *
 * Includes central, state, district, and local-body sources with explicit
 * authority, allowlisted HTTPS official URL, last-verified date, geography,
 * rule version, offline fallback, and transparent data-quality flags
 * (verified, aging, stale, incomplete, conflicting, unavailable).
 */

import { CATALOG_RULE_VERSION, DEFAULT_REFERENCE_DATE } from './schema.js';

export const CATALOG_METADATA = Object.freeze({
  issueNumber: 6939,
  ruleVersion: CATALOG_RULE_VERSION,
  defaultReferenceDate: DEFAULT_REFERENCE_DATE,
  reviewCadenceDays: 180,
  disclaimerTitle:
    'Information & Navigation Aid Only — Not a Government Service or Approval',
  disclaimerBody:
    'Civic Help Setu does not accept applications, issue disability certificates, assign scribes, approve compensatory time, make legal determinations, or guarantee exam-centre outcomes. Final accommodation decisions rest solely with the notified examining authority under its active circular and the RPwD Act, 2016.',
  safetyNoticeTitle: 'Urgent Exam-Day Access or Safety Barrier',
  safetyNoticeBody:
    'This tool is not an emergency dispatch system. If you face immediate physical risk, harassment, or denial of entry on exam day, contact the Exam Centre Superintendent / Nodal Officer on site, request written acknowledgment where safe, and preserve your admit card copy for formal representation. For emergencies call 112.',
});

export const OFFICIAL_SOURCES = Object.freeze([
  // Central / Union baseline & recruitment
  {
    id: 'src-central-indiacode-rpwd',
    tier: 'central',
    geography: 'All India (Central Statute)',
    authority: 'Legislative Department, India Code — RPwD Act, 2016',
    title: 'Rights of Persons with Disabilities (RPwD) Act, 2016',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerifiedDate: '2026-11-22',
    ruleVersion: 'RPwD-2016.v1',
    qualityFlag: null,
    summary:
      'National statutory framework establishing equal opportunity, reasonable accommodation, non-discrimination, and Chief/State Commissioner grievance mechanisms.',
    fallbackChannel:
      'Inspect notified Act copies at District Legal Services Authority (DLSA) or State Commissionerate offices.',
  },
  {
    id: 'src-central-depwd-guidelines',
    tier: 'central',
    geography: 'All India (Central Baseline)',
    authority: 'Department of Empowerment of Persons with Disabilities (DEPwD)',
    title: 'DEPwD Written Examination Guidelines (Scribe & Compensatory Time)',
    sourceUrl: 'https://depwd.gov.in/',
    lastVerifiedDate: '2026-11-20',
    ruleVersion: 'DEPwD-OM-2018-2022.r4',
    qualityFlag: null,
    summary:
      'National baseline guidelines for benchmark disabilities (40%+) and specified disabilities (<40%) with difficulty in writing, including minimum 20 minutes per hour compensatory time.',
    fallbackChannel:
      'Request a printed circular copy from the District Disability Welfare Office or examining authority helpdesk.',
  },
  {
    id: 'src-central-disabilityaffairs',
    tier: 'central',
    geography: 'All India (Central Ministry)',
    authority: 'DEPwD / Ministry of Social Justice & Empowerment',
    title: 'Disability Affairs Accessibility & Policy Portal',
    sourceUrl: 'https://disabilityaffairs.gov.in/',
    lastVerifiedDate: '2026-10-15',
    ruleVersion: 'MoSJE-DEPwD-2026.r2',
    qualityFlag: null,
    summary:
      'Hosts accessibility standards, harmonised building guidelines, and notifications relevant to accessible exam venues.',
    fallbackChannel:
      'Visit District Social Welfare / Disability Empowerment Office for offline policy notifications.',
  },
  {
    id: 'src-central-udid-swavlamban',
    tier: 'central',
    geography: 'All India (Central / State Issued)',
    authority: 'DEPwD — Unique Disability ID (UDID) Project',
    title: 'UDID / Swavlamban Card Portal (Certification Status)',
    sourceUrl: 'https://swavlambancard.gov.in/',
    lastVerifiedDate: '2026-08-20',
    ruleVersion: 'UDID-2026.r1',
    qualityFlag: null,
    summary:
      'Tracks government disability certificate and UDID card issuance through notified District Medical Boards. Do not enter your UDID number into this navigator.',
    fallbackChannel:
      'Apply or follow up in person at the District Hospital / Chief Medical Officer (CMO) assessment counter.',
  },
  {
    id: 'src-central-upsc',
    tier: 'central',
    geography: 'All India (Central Recruitment)',
    authority: 'Union Public Service Commission (UPSC)',
    title: 'UPSC Examination Notices & PwBD Accommodation Instructions',
    sourceUrl: 'https://upsc.gov.in/',
    lastVerifiedDate: '2026-11-18',
    ruleVersion: 'UPSC-2026-CYCLE.r2',
    qualityFlag: null,
    summary:
      'Annual examination notifications specifying scribe selection deadlines, own-scribe declarations, compensatory time, and assistive-aid rules per exam cycle.',
    fallbackChannel:
      'UPSC Facilitation Counter at Dholpur House, New Delhi, or notified written representation channels in the exam notice.',
  },
  {
    id: 'src-central-ssc',
    tier: 'central',
    geography: 'All India (Central Recruitment)',
    authority: 'Staff Selection Commission (SSC)',
    title: 'SSC Examination Notices, Annexures & Regional Helpdesks',
    sourceUrl: 'https://ssc.gov.in/',
    lastVerifiedDate: '2026-10-28',
    ruleVersion: 'SSC-2026.r3',
    qualityFlag: null,
    summary:
      'Covers computer-based test (CBT) scribe/compensatory-time requests, own-scribe annexure formats, and regional office verification windows.',
    fallbackChannel:
      'Contact the assigned SSC Regional Office facilitation desk listed on your exam notification.',
  },
  {
    id: 'src-central-nta',
    tier: 'central',
    geography: 'All India (Central Entrance)',
    authority: 'National Testing Agency (NTA)',
    title: 'NTA Information Bulletins & PwD/PwBD Provisions',
    sourceUrl: 'https://www.nta.ac.in/',
    lastVerifiedDate: '2026-11-10',
    ruleVersion: 'NTA-2026-BULLETIN.r2',
    qualityFlag: 'conflicting',
    qualityNote:
      'Recent NTA bulletins and older baseline circulars diverge on advance-notice windows and scribe-qualification verification for some entrance exams. Always verify against the active bulletin for your exact exam cycle.',
    summary:
      'Publishes exam-specific PwD/PwBD annexures, CBT seating, compensatory time, and scribe instructions.',
    fallbackChannel:
      'Contact the exam-specific NTA helpline or city coordinator helpdesk listed in the official information bulletin.',
  },
  {
    id: 'src-central-dopt',
    tier: 'central',
    geography: 'All India (Central Service Rules)',
    authority: 'Department of Personnel and Training (DoPT)',
    title: 'DoPT Personnel Policy & Reservation Office Memoranda',
    sourceUrl: 'https://dopt.gov.in/',
    lastVerifiedDate: '2026-04-12',
    ruleVersion: 'DoPT-OM-2025.r1',
    qualityFlag: 'stale',
    qualityNote:
      'Last verified more than 180 days ago. Check DoPT for subsequent office memoranda before relying on older summaries.',
    summary:
      'Reference repository for central government recruitment policy circulars, reservation rosters, and age/attempt concession frameworks.',
    fallbackChannel:
      'Request the latest OM reference from the recruiting ministry establishment section or via RTI.',
  },
  {
    id: 'src-central-ccpd',
    tier: 'central',
    geography: 'All India (Central Oversight)',
    authority: 'Office of the Chief Commissioner for Persons with Disabilities (CCPD)',
    title: 'CCPD Grievance Redressal for Central Authorities',
    sourceUrl: 'https://ccdisabilities.nic.in/',
    lastVerifiedDate: '2026-11-05',
    ruleVersion: 'CCPD-2026.r2',
    qualityFlag: null,
    summary:
      'Statutory oversight body for RPwD Act compliance complaints involving central examining authorities, ministries, and establishments.',
    fallbackChannel:
      'Send a written grievance with circular reference and masked evidence copies by speed post or visit the CCPD office.',
  },
  {
    id: 'src-central-pgportal',
    tier: 'central',
    geography: 'All India (Escalation Portal)',
    authority: 'DARPG — CPGRAMS (Public Grievance Portal)',
    title: 'Centralized Public Grievance Redress & Monitoring System',
    sourceUrl: 'https://pgportal.gov.in/',
    lastVerifiedDate: '2026-11-25',
    ruleVersion: 'CPGRAMS-2026.r1',
    qualityFlag: null,
    summary:
      'General public grievance escalation channel for central examining authorities and ministries when direct helpdesks do not respond.',
    fallbackChannel:
      'Submit written grievance at the nearest Common Service Centre or Post Office facilitation desk.',
  },
  {
    id: 'src-central-rti',
    tier: 'central',
    geography: 'All India (Transparency)',
    authority: 'Department of Personnel & Training — RTI Online',
    title: 'RTI Online (Request Rules, Orders & Written Reasons)',
    sourceUrl: 'https://rtionline.gov.in/',
    lastVerifiedDate: '2026-11-01',
    ruleVersion: 'RTI-2005-2026.r1',
    qualityFlag: null,
    summary:
      'Seek official accommodation circulars, venue audit records, or reasons for refusal from central public authorities.',
    fallbackChannel:
      'File a paper RTI application with the authority’s Public Information Officer (PIO) via postal order/DD (exemptions apply where eligible).',
  },
  {
    id: 'src-central-nalsa',
    tier: 'central',
    geography: 'All India (Free Legal Aid)',
    authority: 'National Legal Services Authority (NALSA)',
    title: 'NALSA Free Legal Aid & DLSA Directory',
    sourceUrl: 'https://nalsa.gov.in/',
    lastVerifiedDate: '2026-11-12',
    ruleVersion: 'NALSA-2026.r1',
    qualityFlag: null,
    summary:
      'Persons with disabilities are entitled to free legal services under Section 12 of the Legal Services Authorities Act, 1987.',
    fallbackChannel:
      'Visit your District Legal Services Authority (DLSA) front office located at the district court complex.',
  },

  // State / UT authorities (with deliberate real-world quality variations)
  {
    id: 'src-mh-mpsc',
    tier: 'state',
    geography: 'Maharashtra (State PSC)',
    authority: 'Maharashtra Public Service Commission (MPSC)',
    title: 'MPSC Examination Rules & Candidate Accessibility Notices',
    sourceUrl: 'https://mpsc.gov.in/',
    lastVerifiedDate: '2026-11-08',
    ruleVersion: 'MPSC-2026.r2',
    qualityFlag: null,
    summary:
      'Publishes Maharashtra state recruitment notifications, scribe declaration templates, and district centre instructions.',
    fallbackChannel:
      'Contact the MPSC Mumbai office or assigned District Collectorate examination branch.',
  },
  {
    id: 'src-mh-commissionerate',
    tier: 'state',
    geography: 'Maharashtra (State Disability Oversight)',
    authority: 'Commissionerate for Persons with Disabilities, Maharashtra',
    title: 'Maharashtra State Commissionerate for PwD Grievance Office',
    sourceUrl: 'https://depwd.maharashtra.gov.in/en/organization/commissionerate-for-persons-with-disabilities-maharashtra-state-pune/',
    lastVerifiedDate: '2026-09-02',
    ruleVersion: 'MH-SCPD-2026.r1',
    qualityFlag: null,
    summary:
      'State statutory grievance authority for RPwD Act compliance disputes across Maharashtra state recruitment bodies and exam venues.',
    fallbackChannel:
      'Submit written representation to the Pune Commissionerate office or District Social Welfare Officer.',
  },
  {
    id: 'src-tn-tnpsc',
    tier: 'state',
    geography: 'Tamil Nadu (State PSC)',
    authority: 'Tamil Nadu Public Service Commission (TNPSC)',
    title: 'TNPSC Instructions to Applicants & PwD Accommodation Rules',
    sourceUrl: 'https://tnpsc.gov.in/',
    lastVerifiedDate: '2026-11-14',
    ruleVersion: 'TNPSC-2026.r3',
    qualityFlag: null,
    summary:
      'Covers scribe norms, compensatory time, ground-floor seating, and document verification stages for TNPSC competitive exams.',
    fallbackChannel:
      'TNPSC Facilitation Counter, Chennai, or the District Collectorate recruitment cell.',
  },
  {
    id: 'src-tn-cmcell',
    tier: 'state',
    geography: 'Tamil Nadu (State Grievance)',
    authority: 'Tamil Nadu CM Special Cell / Grievance Portal',
    title: 'Tamil Nadu State Public Grievance Escalation Portal',
    sourceUrl: 'https://cmcell.tn.gov.in/',
    lastVerifiedDate: '2026-10-18',
    ruleVersion: 'TN-GRIEV-2026.r1',
    qualityFlag: null,
    summary:
      'Escalation channel for state-level administrative delays in accommodation approvals or venue accessibility.',
    fallbackChannel:
      'Present a written petition on District Collectorate Grievance Day (Monday).',
  },
  {
    id: 'src-ka-kpsc',
    tier: 'state',
    geography: 'Karnataka (State PSC)',
    authority: 'Karnataka Public Service Commission (KPSC)',
    title: 'KPSC Recruitment Notifications & Scribe Instructions',
    sourceUrl: 'https://kpsc.kar.nic.in/',
    lastVerifiedDate: null,
    ruleVersion: 'KPSC-REVIEW-PENDING',
    qualityFlag: 'incomplete',
    qualityNote:
      'Last-verified date is missing pending review of the latest exam-cycle scribe annexure. Confirm advance-notice timelines directly on KPSC before relying on them.',
    summary:
      'Official Karnataka state recruitment portal publishing exam notifications and accessibility annexures.',
    fallbackChannel:
      'Visit KPSC Bengaluru head office or regional offices (Mysuru, Belagavi, Kalaburagi, Shivamogga).',
  },
  {
    id: 'src-ka-dlsa',
    tier: 'district',
    geography: 'Karnataka (District Legal Aid)',
    authority: 'Karnataka State Legal Services Authority — DLSA Directory',
    title: 'District Legal Services Authority (DLSA) Contact Directory',
    sourceUrl: 'https://karnataka.nalsa.gov.in/district-legal-services-authority/',
    lastVerifiedDate: '2026-10-20',
    ruleVersion: 'KSLSA-2026.r1',
    qualityFlag: null,
    summary:
      'Helps candidates locate free district-level legal assistance when exam accommodation rights are disputed.',
    fallbackChannel:
      'Visit the DLSA office in the district court complex during working hours.',
  },
  {
    id: 'src-up-jansunwai',
    tier: 'state',
    geography: 'Uttar Pradesh (State Grievance)',
    authority: 'Government of Uttar Pradesh — Jansunwai / IGRS',
    title: 'UP Jansunwai (IGRS) Grievance Portal',
    sourceUrl: 'https://jansunwai.up.nic.in/',
    lastVerifiedDate: '2026-03-10',
    ruleVersion: 'UP-IGRS-2025.r2',
    qualityFlag: 'stale',
    qualityNote:
      'Source verification is older than 180 days. Confirm current state recruitment board helpdesk and scribe notice directly from the active exam advertisement.',
    summary:
      'State integrated grievance system for complaints involving state departments and district examination officers.',
    fallbackChannel:
      'Submit written petition at Tehsil Diwas / Sampurna Samadhan Diwas or District Collectorate Jansunwai counter.',
  },
  {
    id: 'src-br-bpsc',
    tier: 'state',
    geography: 'Bihar (State PSC)',
    authority: 'Bihar Public Service Commission (BPSC)',
    title: 'BPSC Competitive Exam Notices & Accessibility Rules',
    sourceUrl: 'https://bpsc.bihar.gov.in/',
    lastVerifiedDate: '2026-09-25',
    ruleVersion: 'BPSC-2026.r1',
    qualityFlag: 'conflicting',
    qualityNote:
      'Circular language on scribe eligibility qualification sometimes changes between combined competitive exams and teacher recruitment drives. Match your exact advertisement number.',
    summary:
      'Official Bihar state recruitment commission portal for examination notifications and PwD/scribe procedures.',
    fallbackChannel:
      'BPSC enquiry counter in Patna or the District Education/Collectorate exam cell.',
  },
  {
    id: 'src-br-lokshikayat',
    tier: 'district',
    geography: 'Bihar (District Grievance)',
    authority: 'Bihar Public Grievance Redressal Authority (Lok Shikayat)',
    title: 'Bihar Right to Public Grievance Redressal Portal',
    sourceUrl: 'https://lokshikayat.bihar.gov.in/',
    lastVerifiedDate: '2026-10-12',
    ruleVersion: 'BR-PGRA-2026.r1',
    qualityFlag: null,
    summary:
      'Sub-divisional and district grievance officers handling state/district administrative lapses including accessible venue arrangements.',
    fallbackChannel:
      'File at the Sub-Divisional or District Public Grievance Redressal Counter (Lokanivaran Kendra).',
  },
  {
    id: 'src-rj-rpsc',
    tier: 'state',
    geography: 'Rajasthan (State PSC)',
    authority: 'Rajasthan Public Service Commission (RPSC)',
    title: 'RPSC Examination Instructions (Feed Unavailable)',
    sourceUrl: 'https://rpsc.rajasthan.gov.in/',
    lastVerifiedDate: '2026-06-01',
    ruleVersion: 'RPSC-COVERAGE-GAP',
    qualityFlag: 'unavailable',
    qualityNote:
      'Verified structured extract for this state commission’s latest scribe annexure is currently unavailable. Do not assume timelines — verify directly on RPSC or with the District Exam Coordinator.',
    summary:
      'State commission portal covering Rajasthan competitive exams. Structured accommodation details awaiting manual verification.',
    fallbackChannel:
      'Call or visit the RPSC Ajmer enquiry counter or District Collectorate exam branch.',
  },
]);

export const STATE_PROFILES = Object.freeze([
  {
    code: 'MH',
    name: 'Maharashtra',
    statePscName: 'Maharashtra Public Service Commission (MPSC)',
    stateSourceIds: ['src-mh-mpsc', 'src-mh-commissionerate'],
    districtAuthority:
      'District Medical Board (Civil Hospital / UDID counter) & District Collectorate Examination Branch',
    localBodyNote:
      'Municipal Corporations (e.g., BMC, PMC, NMC) and Zilla Parishads maintain many allotted exam schools; venue ramp/washroom access requests go via the Exam Centre Superintendent and District Nodal Officer.',
    stateSpecificVariation:
      'MPSC uses its own exam-cycle scribe annexures alongside Maharashtra Commissionerate oversight; confirm whether the board supplies the scribe or allows a candidate-arranged scribe before the deadline.',
    offlineOffice: 'District Collectorate Exam Branch & District Social Welfare Officer',
  },
  {
    code: 'TN',
    name: 'Tamil Nadu',
    statePscName: 'Tamil Nadu Public Service Commission (TNPSC)',
    stateSourceIds: ['src-tn-tnpsc', 'src-tn-cmcell'],
    districtAuthority:
      'District Differently Abled Welfare Officer (DDAWO), District Medical Board & Collectorate Exam Cell',
    localBodyNote:
      'Greater Chennai Corporation / Municipal bodies and Panchayats support school venue infrastructure; request ground-floor seating well ahead of admit-card release.',
    stateSpecificVariation:
      'TNPSC publishes detailed applicant instructions for scribe arrangements and compensatory time; verify the latest addendum for each group exam separately.',
    offlineOffice: 'District Differently Abled Welfare Office & Collectorate Grievance Cell',
  },
  {
    code: 'KA',
    name: 'Karnataka',
    statePscName: 'Karnataka Public Service Commission (KPSC)',
    stateSourceIds: ['src-ka-kpsc', 'src-ka-dlsa'],
    districtAuthority:
      'District Hospital Medical Board, Deputy Commissioner Exam Nodal Officer & DLSA',
    localBodyNote:
      'City Corporations / Town Municipalities oversee local government school/college exam buildings; temporary ramps or ground-floor shifts should be confirmed in writing with the Centre Superintendent.',
    stateSpecificVariation:
      'KPSC source metadata is flagged incomplete in this catalog pending verification of the active scribe annexure. Always check the official advertisement PDF directly.',
    offlineOffice: 'Deputy Commissioner Office Exam Cell & KPSC Regional Office',
  },
  {
    code: 'UP',
    name: 'Uttar Pradesh',
    statePscName: 'UP State Recruitment Boards (varies by exam notice)',
    stateSourceIds: ['src-up-jansunwai'],
    districtAuthority:
      'Chief Medical Officer (CMO) Medical Board & District Magistrate / District Inspector of Schools (DIOS)',
    localBodyNote:
      'Nagar Nigams, Nagar Palikas, and Block Offices coordinate school/college venue readiness; local bodies do NOT approve scribes or extra time.',
    stateSpecificVariation:
      'UP grievance portal reference is flagged stale (>180 days). UP has multiple recruiting commissions — confirm exact notice rules for the specific exam conducting body.',
    offlineOffice: 'District Magistrate Jansunwai Counter & CMO Disability Board',
  },
  {
    code: 'BR',
    name: 'Bihar',
    statePscName: 'Bihar Public Service Commission (BPSC)',
    stateSourceIds: ['src-br-bpsc', 'src-br-lokshikayat'],
    districtAuthority:
      'District Medical Board (Sadar Hospital) & District Education Officer / Collectorate Exam Cell',
    localBodyNote:
      'Municipal bodies and Panchayat-level schools host centres; physical access barriers should be flagged to both the Centre Superintendent and District Exam Coordinator.',
    stateSpecificVariation:
      'BPSC scribe qualification clauses can differ between exam categories (flagged conflicting). Check the exact advertisement number before arranging a scribe.',
    offlineOffice: 'District Collectorate Exam Cell & Lok Shikayat Counter',
  },
  {
    code: 'RJ',
    name: 'Rajasthan',
    statePscName: 'Rajasthan Public Service Commission (RPSC)',
    stateSourceIds: ['src-rj-rpsc'],
    districtAuthority:
      'District Medical Board & District Collectorate / Exam Coordinator',
    localBodyNote:
      'Urban Local Bodies and Panchayati Raj institutions only facilitate venue access/infrastructure; accommodation approval rests strictly with RPSC or the notified board.',
    stateSpecificVariation:
      'Structured RPSC annexure data is flagged unavailable in this catalog. Confirm scribe, compensatory time, and centre-change deadlines directly from RPSC.',
    offlineOffice: 'RPSC Ajmer Enquiry Counter & District Collectorate Exam Branch',
  },
]);

export const DOCUMENT_CHECKLIST = Object.freeze([
  {
    id: 'doc-cert-udid',
    title: 'Disability Certificate / UDID Card (or renewal proof)',
    requiredFor: ['benchmark_rpwd_40plus', 'pending_or_renewal_udid'],
    categories: [
      'scribe_or_reader',
      'compensatory_time',
      'accessible_format_assistive',
      'accessible_centre_seating',
    ],
    tier: 'district',
    note: 'Issued by a notified District Medical Board / competent authority. Do NOT upload or type the ID number into this navigator.',
    sourceId: 'src-central-udid-swavlamban',
  },
  {
    id: 'doc-appendix-difficulty',
    title: 'Certificate of Physical Limitation to Write (Prescribed Appendix)',
    requiredFor: ['specified_difficulty_writing_below40', 'benchmark_rpwd_40plus'],
    categories: ['scribe_or_reader', 'compensatory_time'],
    tier: 'district',
    note: 'Many exams require the exact format appended to that exam’s notice, signed by a Chief Medical Officer / Civil Surgeon / Medical Superintendent.',
    sourceId: 'src-central-depwd-guidelines',
  },
  {
    id: 'doc-scribe-declaration',
    title: 'Letter of Undertaking / Own-Scribe Qualification Declaration',
    requiredFor: [
      'benchmark_rpwd_40plus',
      'specified_difficulty_writing_below40',
      'temporary_or_unsure',
    ],
    categories: ['scribe_or_reader'],
    tier: 'central',
    note: 'Verify the maximum educational qualification allowed for your own scribe — norms differ across UPSC, SSC, NTA, and State PSCs.',
    sourceId: 'src-central-depwd-guidelines',
  },
  {
    id: 'doc-exam-notice-copy',
    title: 'Active Exam Notification & Accommodation Annexure Printout',
    requiredFor: [
      'benchmark_rpwd_40plus',
      'specified_difficulty_writing_below40',
      'pending_or_renewal_udid',
      'temporary_or_unsure',
    ],
    categories: [
      'scribe_or_reader',
      'compensatory_time',
      'accessible_format_assistive',
      'accessible_centre_seating',
    ],
    tier: 'state',
    note: 'Carry the exact rule paragraph from your exam year’s advertisement in case centre staff rely on an older circular.',
    sourceId: 'src-central-indiacode-rpwd',
  },
  {
    id: 'doc-assistive-spec',
    title: 'Prior Request & Specification Note for Assistive Aid / Format',
    requiredFor: [
      'benchmark_rpwd_40plus',
      'specified_difficulty_writing_below40',
      'temporary_or_unsure',
    ],
    categories: ['accessible_format_assistive'],
    tier: 'central',
    note: 'Specify non-electronic/electronic aid needs (large print, Braille, magnifier, screen-reader CBT) before the notice deadline; prohibited devices may be barred without prior approval.',
    sourceId: 'src-central-nta',
  },
  {
    id: 'doc-centre-seating-req',
    title: 'Ground-Floor / Accessible Venue & Washroom Request Copy',
    requiredFor: [
      'benchmark_rpwd_40plus',
      'specified_difficulty_writing_below40',
      'pending_or_renewal_udid',
      'temporary_or_unsure',
    ],
    categories: ['accessible_centre_seating'],
    tier: 'local_body',
    note: 'Bring proof of your seating/access request and keep a copy when contacting the Centre Superintendent or District Nodal Officer.',
    sourceId: 'src-central-disabilityaffairs',
  },
  {
    id: 'doc-renewal-interim',
    title: 'Interim Renewal Receipt / Appointment Slip (if UDID pending)',
    requiredFor: ['pending_or_renewal_udid', 'temporary_or_unsure'],
    categories: [
      'scribe_or_reader',
      'compensatory_time',
      'accessible_format_assistive',
      'accessible_centre_seating',
    ],
    tier: 'district',
    note: 'Check the active exam notice — some boards accept a valid renewal receipt temporarily while others require a valid certificate at application closing date.',
    sourceId: 'src-central-udid-swavlamban',
  },
]);

export const PROCESS_STAGES = Object.freeze([
  {
    step: 1,
    title: 'Check the active exam notice & rule version',
    owner: 'Examining Authority (Central / State PSC / Board)',
    detail:
      'Match your exact exam year and advertisement number. National DEPwD guidelines set a baseline, but application deadlines and scribe qualification rules are enforced through the active exam circular.',
  },
  {
    step: 2,
    title: 'Confirm certificate / medical-limitation format',
    owner: 'District Medical Board / CMO / Civil Surgeon',
    detail:
      'Ensure your disability certificate or prescribed Appendix (for difficulty in writing) is valid and matches the exam’s format before the closing date.',
  },
  {
    step: 3,
    title: 'Opt in during application & request specific aids',
    owner: 'Examining Authority Online / Offline Portal',
    detail:
      'Select scribe/reader, compensatory time, accessible format, or ground-floor seating in the official application. Save the acknowledgment without pasting sensitive IDs into third-party tools.',
  },
  {
    step: 4,
    title: 'Submit scribe undertaking (if using own scribe)',
    owner: 'Examining Authority Regional Office / Helpdesk',
    detail:
      'Where own-scribe is permitted, submit the undertaking and qualification proof within the notified window — some boards close this weeks before the exam.',
  },
  {
    step: 5,
    title: 'Verify admit card & venue accessibility early',
    owner: 'Centre Superintendent & District Exam Nodal Officer',
    detail:
      'As soon as admit cards release, confirm PwD/scribe/extra-time endorsements are printed correctly and ask the centre about ramp, lift, ground-floor room, and accessible washroom.',
  },
  {
    step: 6,
    title: 'Raise written correction or escalation before exam day',
    owner: 'Controller of Examinations / State Commissioner / CCPD',
    detail:
      'If an approved accommodation is missing or wrongly refused, escalate in writing citing the circular clause and keep copies of all replies.',
  },
]);

export const STATUS_EXPLANATIONS = Object.freeze([
  {
    status: 'Approved / Endorsed on Admit Card',
    meaning:
      'Official confirmation that the requested accommodation appears on the authority’s records for your sitting.',
    nextAction:
      'Carry the printed admit card, certificate copy, and prescribed undertakings on exam day; re-confirm reporting time with the centre.',
  },
  {
    status: 'Pending Verification (Application / Regional Office)',
    meaning:
      'Request has been received but the exam authority has not yet finalized verification of the appendix or scribe details.',
    nextAction:
      'Check the official portal regularly before the cut-off date; contact the regional helpdesk in writing if no update arrives within 5–7 working days.',
  },
  {
    status: 'Deficiency / Format Mismatch',
    meaning:
      'The board flagged a missing signature, outdated appendix template, or unclear scribe qualification proof.',
    nextAction:
      'Download the exact annexure from the active exam notification and re-verify before the correction window closes.',
  },
  {
    status: 'Centre Accessibility Unconfirmed',
    meaning:
      'Accommodation is noted on paper, but ground-floor seating, ramp, or assistive setup has not been confirmed at the physical venue.',
    nextAction:
      'Write to the District Exam Nodal Officer and Centre Superintendent ahead of exam day; escalate if unreachable.',
  },
  {
    status: 'Conflicting Rule / Circular Notice',
    meaning:
      'Two official documents (e.g. national baseline OM vs. exam-cycle bulletin) specify different notice windows or scribe norms.',
    nextAction:
      'Do not guess — ask the Controller of Examinations for written clarification citing both circulars.',
  },
  {
    status: 'Refused Without Written Reason',
    meaning:
      'An accommodation request was declined verbally or through a generic message without referencing a circular clause.',
    nextAction:
      'Request a written reasoned order citing the rule applied; consider CCPD (central) or State Commissioner for PwD (state) escalation.',
  },
]);

export const ESCALATION_LADDER = Object.freeze([
  {
    level: 'Step 1 — Immediate',
    authority: 'Exam Centre Superintendent / Regional Helpdesk',
    when: 'Missing admit-card endorsement, wrong floor seating, or scribe desk not arranged.',
    channel: 'On-site written representation + exam-specific helpline listed on your admit card.',
    sourceId: 'src-central-ssc',
  },
  {
    level: 'Step 2 — Authority Appeal',
    authority: 'Controller of Examinations / Nodal Accessibility Officer',
    when: 'Unresolved defect, format mismatch dispute, or refusal of an assistive aid.',
    channel: 'Written appeal citing your exact advertisement number and DEPwD/RPwD rule paragraph.',
    sourceId: 'src-central-upsc',
  },
  {
    level: 'Step 3 — Statutory Disability Oversight',
    authority: 'CCPD (Central Exams) or State Commissioner for Persons with Disabilities (State Exams)',
    when: 'Systemic denial of reasonable accommodation or refusal without valid basis.',
    channel: 'Formal RPwD Act complaint with masked copies of correspondence and circular references.',
    sourceId: 'src-central-ccpd',
  },
  {
    level: 'Step 4 — Public Grievance & Transparency',
    authority: 'CPGRAMS (Central) / State Grievance Portal / RTI Online',
    when: 'No response from the authority or you need written reasons / circular copies.',
    channel: 'File via official grievance portal or RTI PIO; request copies of the decision record.',
    sourceId: 'src-central-pgportal',
  },
  {
    level: 'Step 5 — Free Legal Aid',
    authority: 'NALSA / State & District Legal Services Authority (DLSA)',
    when: 'Time-sensitive or complex denial requiring legal representation (free for eligible PwD under Sec. 12).',
    channel: 'Visit DLSA front office at the district court complex or review NALSA directory.',
    sourceId: 'src-central-nalsa',
  },
]);

export const CROSS_LINKS = Object.freeze([
  {
    to: '/learn/government-recruitment-exam-accessibility-accommodation-workflow',
    label: 'Government Recruitment Exam Accessibility Workflow',
    note: 'Governance review workflow and versioned policy checklist.',
  },
  {
    to: '/learn/state-exam-centre-accessibility-travel-guide',
    label: 'State Exam Centre Accessibility & Travel Guide',
    note: 'Centre change, admit-card correction, and travel checks.',
  },
  {
    to: '/learn/exam-accommodation-appeal-navigator',
    label: 'Higher Education Exam Accommodation & Appeal Navigator',
    note: 'University/college exam accommodations and confidential reviews.',
  },
  {
    to: '/learn/disability-certification-camp-directory',
    label: 'Disability Certification Camp Directory',
    note: 'Guidance for finding official assessment camps and UDID prep.',
  },
  {
    to: '/learn/rti-application-transfer-first-appeal-checklist',
    label: 'RTI Application & First Appeal Checklist',
    note: 'Draft transparent requests for official rules and reasons.',
  },
]);

export const GLOSSARY = Object.freeze([
  {
    term: 'Benchmark Disability',
    definition:
      'Under the RPwD Act, 2016, a person with not less than 40% of a specified disability where measurable, certified by a notified authority.',
  },
  {
    term: 'Scribe / Reader / Lab Assistant',
    definition:
      'A person permitted by the examining authority to write answers, read questions, or assist in practical tasks per the active circular.',
  },
  {
    term: 'Compensatory Time',
    definition:
      'Additional exam duration granted to eligible candidates (national DEPwD baseline specifies a minimum of 20 minutes per hour of examination).',
  },
  {
    term: 'Reasonable Accommodation',
    definition:
      'Necessary and appropriate adjustments (format, seating, assistive tools, extra time) that do not impose a disproportionate burden, recognized under the RPwD Act, 2016.',
  },
  {
    term: 'UDID (Unique Disability ID)',
    definition:
      'Government-issued single card/number verifying disability certification across India through notified District Medical Boards.',
  },
  {
    term: 'CCPD / SCPD',
    definition:
      'Chief Commissioner (central) and State Commissioner (state/UT) for Persons with Disabilities — statutory oversight offices for RPwD Act complaints.',
  },
]);

export const ILLUSTRATIVE_SAMPLE_ENTRIES = Object.freeze([
  {
    id: 'sample-1',
    maskedRef: 'UPSC-SAMPLE-26',
    examFamily: 'central_recruitment',
    stateCode: 'MH',
    categoryId: 'scribe_or_reader',
    stage: 'preparing_documents',
    targetDate: '2027-01-15',
    notes: 'Illustrative only: verify own-scribe undertaking format in active UPSC notice.',
    provenance: 'illustrative_sample',
    officiallyConfirmed: false,
    updatedAt: '2026-12-20',
  },
  {
    id: 'sample-2',
    maskedRef: 'NTA-SAMPLE-26',
    examFamily: 'central_entrance',
    stateCode: 'TN',
    categoryId: 'compensatory_time',
    stage: 'admit_card_check',
    targetDate: '2027-02-02',
    notes: 'Illustrative only: confirm 20 min/hr endorsement after admit card release.',
    provenance: 'illustrative_sample',
    officiallyConfirmed: false,
    updatedAt: '2026-12-22',
  },
  {
    id: 'sample-3',
    maskedRef: 'BPSC-SAMPLE-26',
    examFamily: 'state_psc_recruitment',
    stateCode: 'BR',
    categoryId: 'accessible_centre_seating',
    stage: 'escalation_review',
    targetDate: '2027-01-28',
    notes: 'Illustrative only: check conflicting scribe annexure note with exam cell.',
    provenance: 'illustrative_sample',
    officiallyConfirmed: false,
    updatedAt: '2026-12-24',
  },
]);
