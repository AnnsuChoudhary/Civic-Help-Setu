/**
 * issue3328TelecomPreferenceUccGuideService.js
 *
 * Issue #3328: Unsolicited Commercial Communication and Telecom Preference
 * Complaint Guide.
 *
 * Helps telecom subscribers in India understand TRAI preference registration
 * (TCCCPR, 2018), unwanted commercial communication (UCC) reporting via 1909,
 * TRAI DND App, TSP portals, and DoT Sanchar Saathi (Chakshu), prepare a safe
 * message/call evidence checklist with phone-number masking by default, and
 * track complaint references across the official escalation sequence.
 *
 * Acceptance Criteria Covered:
 * 1. Explain current TRAI preference categories and reporting channels.
 * 2. Provide a safe message/call evidence checklist with number masking by default.
 * 3. Show complaint reference tracking and escalation stages.
 * 4. Do not publish phone numbers or encourage retaliation against callers.
 *
 * Privacy & Safety Boundaries:
 * - Local-only complaint preparation and tracking; never uploads records remotely.
 * - Masks all subscriber and caller phone numbers by default; never publishes raw numbers.
 * - Strictly prohibits and blocks retaliation, call/SMS bombing, harassment, or doxxing.
 * - Distinguishes UCC spam (1909 / TSP) from suspected fraud (Chakshu) and financial
 *   loss cybercrime (1930 / cybercrime.gov.in).
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3328_METADATA = Object.freeze({
  issueNumber: 3328,
  title: 'Unsolicited Commercial Communication and Telecom Preference Complaint Guide',
  domain: 'telecom-consumer-protection-ucc-dnd',
  sourceVersion: '2026.12.19-trai-tcccpr-2018',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  masksPhoneNumbersByDefault: true,
  publishesPhoneNumbers: false,
  encouragesRetaliation: false,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 600;
export const MAX_REFERENCE_LENGTH = 48;
export const UCC_COMPLAINT_WINDOW_DAYS = 7;
export const LEGACY_UCC_WINDOW_DAYS = 3;
export const CHAKSHU_REPORT_WINDOW_DAYS = 30;
export const COMPLAINT_CENTRE_STANDARD_RESOLUTION_DAYS = 3;
export const APPELLATE_APPEAL_WINDOW_DAYS = 15;

export const SOURCE_VERSION_INFO = Object.freeze({
  versionId: '2026.12.19-trai-tcccpr-2018',
  primaryRegulation:
    'Telecom Commercial Communications Customer Preference Regulations, 2018 (TCCCPR, 2018, as amended through 2025)',
  supportingRegulation:
    'Telecom Consumers Complaint Redressal Regulations, 2012 (Complaint Centre & Appellate Authority two-tier grievance framework)',
  issuingAuthority:
    'Telecom Regulatory Authority of India (TRAI) & Department of Telecommunications (DoT), Ministry of Communications, Govt. of India',
  officialReferenceUrl: 'https://trai.gov.in',
  lastVerified: '2026-12-19',
});

export const PHONE_MASKING_AND_NO_PUBLICATION_NOTICE =
  'PRIVACY & NO-PUBLICATION RULE: Caller and subscriber phone numbers are masked by default (for example, ******3210). Never publish, post, or share unmasked phone numbers, call screenshots containing personal numbers, OTPs, or bank/UPI identifiers in public forums or exported summaries. Use unmasked details strictly inside official 1909, TSP, or Sanchar Saathi submission forms.';

export const ANTI_RETALIATION_NOTICE =
  'NO-RETALIATION SAFETY RULE: Never call back to threaten or harass callers, never trigger automated call/SMS/OTP floods, and never dox or publicly shame callers. Always route complaints exclusively through official TRAI (1909 / DND App), TSP Complaint Centres, Appellate Authority, or DoT Sanchar Saathi channels.';

export const FRAUD_VS_UCC_BOUNDARY_NOTICE =
  'SPAM vs. FRAUD BOUNDARY: Report commercial spam/telemarketing via 1909, the TRAI DND App, or your TSP UCC portal within 7 days. If a call or message impersonates TRAI, police, customs, bank KYC, or threatens disconnection to defraud you, report it on DoT Sanchar Saathi (Chakshu). If financial loss has already occurred, call 1930 or report immediately at https://cybercrime.gov.in.';

export const PREFERENCE_MODES = Object.freeze({
  FULLY_BLOCKED: 'fully_blocked',
  PARTIALLY_BLOCKED: 'partially_blocked',
  CONSENT_REVOCATION_STOP: 'consent_revocation_stop',
});

export const COMMUNICATION_MODES = Object.freeze({
  SMS: 'sms',
  VOICE_CALL: 'voice_call',
  ROBOCALL_OR_IVR: 'robocall_or_ivr',
  OTT_OR_WHATSAPP: 'ott_or_whatsapp',
});

export const INCIDENT_TYPES = Object.freeze({
  DND_PROMOTIONAL_VIOLATION: 'dnd_promotional_violation',
  UNREGISTERED_TELEMARKETER: 'unregistered_telemarketer',
  HEADER_OR_CONSENT_MISUSE: 'header_or_consent_misuse',
  PREFERENCE_NOT_HONORED: 'preference_not_honored',
  SUSPECTED_FRAUD_IMPERSONATION: 'suspected_fraud_impersonation',
});

export const TRAI_PREFERENCE_CATEGORIES = Object.freeze([
  Object.freeze({
    code: '0',
    id: 'fully_blocked',
    name: 'Fully Blocked (All Commercial / Promotional Categories)',
    smsCommandTo1909: 'START 0',
    unblockCommandTo1909: 'STOP 0',
    mode: PREFERENCE_MODES.FULLY_BLOCKED,
    description:
      'Blocks all promotional commercial communications across Categories 1 to 8. Essential Transactional (-T), Government (-G), and explicitly consented Service (-S) alerts remain permitted.',
    examples: 'All marketing calls and promotional SMS across banking, real estate, education, health, retail, IT, travel, and food.',
  }),
  Object.freeze({
    code: '1',
    id: 'banking_insurance_finance',
    name: 'Banking / Insurance / Financial Products / Credit Cards',
    smsCommandTo1909: 'START 1',
    unblockCommandTo1909: 'STOP 1',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description:
      'Blocks promotional offers for loans, credit cards, insurance policies, mutual funds, and financial products while keeping account-specific OTPs and transaction alerts (-T) active.',
    examples: 'Personal loan offers, credit card upgrades, insurance sales pitches.',
  }),
  Object.freeze({
    code: '2',
    id: 'real_estate',
    name: 'Real Estate',
    smsCommandTo1909: 'START 2',
    unblockCommandTo1909: 'STOP 2',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional calls and SMS for residential plots, flats, commercial property, and broker campaigns.',
    examples: 'Property launch alerts, housing project callbacks, land sale promotions.',
  }),
  Object.freeze({
    code: '3',
    id: 'education',
    name: 'Education',
    smsCommandTo1909: 'START 3',
    unblockCommandTo1909: 'STOP 3',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional outreach from coaching institutes, universities, ed-tech platforms, and admission agencies.',
    examples: 'Test-prep discounts, degree admission campaigns, webinar promos.',
  }),
  Object.freeze({
    code: '4',
    id: 'health',
    name: 'Health',
    smsCommandTo1909: 'START 4',
    unblockCommandTo1909: 'STOP 4',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional messages and calls for clinics, diagnostics packages, wellness spas, and health check-up offers.',
    examples: 'Preventive check-up package offers, dental/cosmetic clinic promos.',
  }),
  Object.freeze({
    code: '5',
    id: 'consumer_goods_automobiles',
    name: 'Consumer Goods and Automobiles',
    smsCommandTo1909: 'START 5',
    unblockCommandTo1909: 'STOP 5',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional campaigns for retail products, electronics, appliances, dealerships, and vehicles.',
    examples: 'Festive retail sales, car dealership offers, apparel discounts.',
  }),
  Object.freeze({
    code: '6',
    id: 'communication_broadcasting_it',
    name: 'Communication / Broadcasting / Entertainment / IT',
    smsCommandTo1909: 'START 6',
    unblockCommandTo1909: 'STOP 6',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional messages/calls for DTH packs, broadband/OTT upgrades, media subscriptions, and IT services.',
    examples: 'Streaming bundle promos, DTH channel pack upgrades, software offers.',
  }),
  Object.freeze({
    code: '7',
    id: 'tourism_leisure',
    name: 'Tourism and Leisure',
    smsCommandTo1909: 'START 7',
    unblockCommandTo1909: 'STOP 7',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional travel packages, hotel deals, holiday memberships, and airline/resort marketing.',
    examples: 'Holiday resort memberships, tour operator packages, flight discount blasts.',
  }),
  Object.freeze({
    code: '8',
    id: 'food_beverages',
    name: 'Food and Beverages',
    smsCommandTo1909: 'START 8',
    unblockCommandTo1909: 'STOP 8',
    mode: PREFERENCE_MODES.PARTIALLY_BLOCKED,
    description: 'Blocks promotional restaurant offers, food-delivery coupons, cloud-kitchen promos, and beverage campaigns.',
    examples: 'Dining discount blasts, food-app promo coupons, cafe loyalty campaigns.',
  }),
]);

export const SMS_HEADER_SUFFIXES = Object.freeze([
  Object.freeze({
    suffix: '-P',
    category: 'Promotional',
    subjectToDndBlock: true,
    description:
      'Commercial promotional SMS (marketing, offers, discounts). Must respect subscriber DND preference settings and permitted delivery hours.',
  }),
  Object.freeze({
    suffix: '-S',
    category: 'Service',
    subjectToDndBlock: false,
    description:
      'Service-related SMS sent with explicit or inferred customer consent (order/delivery updates, service reminders). Subscribers may revoke consent via STOP/opt-out.',
  }),
  Object.freeze({
    suffix: '-T',
    category: 'Transactional',
    subjectToDndBlock: false,
    description:
      'Time-critical transactional messages such as OTPs, banking debit/credit alerts, and security notifications. Delivered even under Fully Blocked (START 0).',
  }),
  Object.freeze({
    suffix: '-G',
    category: 'Government',
    subjectToDndBlock: false,
    description:
      'Official statutory, public-welfare, or disaster alerts issued by authorized government agencies.',
  }),
]);

export const CALLER_NUMBER_SERIES_TYPES = Object.freeze([
  Object.freeze({
    id: '140_telemarketing_series',
    prefixRule: '140xxxxxxx (10-digit telemarketing series)',
    legitimatePurpose: 'Registered telemarketers making promotional voice calls to subscribers who have not blocked that category.',
    violationSignal:
      'Receiving a 140-series promotional call while Fully Blocked (START 0) or blocked for that sector is reportable as a DND preference violation via 1909.',
  }),
  Object.freeze({
    id: '160_service_transactional_series',
    prefixRule: '160xxxxxxx (10-digit service & transactional series)',
    legitimatePurpose: 'Regulated entities (RBI, SEBI, IRDAI, PFRDA, banks, government/telecom service calls) making transactional or service calls.',
    violationSignal:
      'If a 160-series call pushes unsolicited third-party marketing without consent, report as header/consent misuse via 1909 / TSP.',
  }),
  Object.freeze({
    id: '10_digit_unregistered_telemarketer',
    prefixRule: 'Standard 10-digit mobile/landline number used for commercial pitching',
    legitimatePurpose: 'Personal or direct non-bulk communication only — NOT authorized for unsolicited commercial telemarketing.',
    violationSignal:
      'Commercial sales calls or bulk promotional SMS from standard 10-digit numbers indicate an Unregistered Telemarketer (UTM) and can be reported to 1909 within 7 days.',
  }),
  Object.freeze({
    id: 'alpha_sms_header',
    prefixRule: 'XX-ENTITY-P / -S / -T / -G (DLT alpha-numeric header)',
    legitimatePurpose: 'Registered Principal Entity commercial or government SMS.',
    violationSignal:
      'Promotional content disguised under -S or -T headers or sent after consent revocation is reportable as header/template misuse.',
  }),
  Object.freeze({
    id: 'ott_or_spoofed_caller',
    prefixRule: 'OTT / WhatsApp / international VoIP / suspected spoofed caller',
    legitimatePurpose: 'Internet messaging or legitimate international calling.',
    violationSignal:
      'Impersonation of TRAI, DoT, police, customs, or bank KYC threats should be reported on DoT Sanchar Saathi (Chakshu) — never retaliate.',
  }),
]);

export const OFFICIAL_REPORTING_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'trai-1909-ccgrs',
    name: 'TRAI 1909 Short Code (SMS & Voice IVRS)',
    authority: 'Telecom Regulatory Authority of India (TRAI) / All Indian TSPs',
    shortCode: '1909',
    officialUrl: 'https://trai.gov.in',
    channelType: 'preference_and_ucc_reporting',
    cost: 'Toll-free',
    filingWindowText: 'Within 7 days of receiving unsolicited commercial communication (UCC)',
    howToUse:
      'Send START 0 (Full Block) or START <1-8> via SMS to 1909, or call 1909 IVRS. To report UCC via SMS to 1909, send details offline using the format prescribed by your TSP (keeping public copies masked).',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'trai-dnd-app',
    name: 'TRAI DND (Do Not Disturb) Mobile App',
    authority: 'Telecom Regulatory Authority of India (TRAI)',
    shortCode: '1909',
    officialUrl: 'https://trai.gov.in',
    channelType: 'preference_and_ucc_reporting',
    cost: 'Free',
    filingWindowText: 'Within 7 days for actionable UCC complaint (older reports logged for intelligence)',
    howToUse:
      'Install only via links verified on trai.gov.in. Register/update DND categories and submit UCC call/SMS reports directly from call or SMS logs without publishing numbers publicly.',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'dot-sanchar-saathi-chakshu',
    name: 'DoT Sanchar Saathi — Chakshu & Spam Reporting',
    authority: 'Department of Telecommunications (DoT), Govt. of India',
    shortCode: null,
    officialUrl: 'https://sancharsaathi.gov.in',
    channelType: 'suspected_fraud_and_ucc',
    cost: 'Free',
    filingWindowText: 'Recommended within 30 days of suspected fraud/spam communication',
    howToUse:
      'Report suspected fraud calls, SMS, or WhatsApp messages (fake KYC, TRAI/police/customs impersonation, loan/job scams) on sancharsaathi.gov.in -> Chakshu.',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'cybercrime-1930',
    name: 'National Cyber Crime Reporting Portal & Helpline 1930',
    authority: 'Ministry of Home Affairs (I4C), Govt. of India',
    shortCode: '1930',
    officialUrl: 'https://cybercrime.gov.in',
    channelType: 'financial_fraud_emergency',
    cost: 'Free / 24x7',
    filingWindowText: 'Immediately upon any financial loss, unauthorized debit, or extortion',
    howToUse:
      'If a spam/scam caller caused money loss or credential compromise, call 1930 and file on cybercrime.gov.in immediately — do not treat financial theft as routine UCC spam.',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'dot-cpgrams',
    name: 'CPGRAMS (Department of Telecommunications Grievance Portal)',
    authority: 'DARPG / Department of Telecommunications, Govt. of India',
    shortCode: null,
    officialUrl: 'https://pgportal.gov.in',
    channelType: 'regulatory_escalation',
    cost: 'Free',
    filingWindowText: 'After exhausting TSP Complaint Centre and Appellate Authority stages',
    howToUse:
      'Lodge unresolved telecom operator non-compliance grievances citing your Stage 1 UCC Reference, Stage 2 Docket Number, and Stage 3 Appellate Authority decision.',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'nch-and-ejagriti',
    name: 'National Consumer Helpline (1915) & e-Jagriti Consumer Commission',
    authority: 'Department of Consumer Affairs, Govt. of India',
    shortCode: '1915',
    officialUrl: 'https://consumerhelpline.gov.in',
    alternateOfficialUrl: 'https://e-jagriti.gov.in',
    channelType: 'consumer_deficiency_remedy',
    cost: 'Free helpline / Statutory Commission fee tiers',
    filingWindowText: 'Pre-litigation NCH anytime after TSP dispute; Consumer Commission within 2 years (CPA 2019)',
    howToUse:
      'Escalate persistent telecom deficiency in service or ignored DND/billing harassment after internal TSP grievance remedies.',
    isOfficial: true,
    lastVerified: '2026-12-19',
  }),
]);

export const TELECOM_SERVICE_PROVIDERS = Object.freeze([
  Object.freeze({
    id: 'airtel',
    name: 'Bharti Airtel',
    aliases: Object.freeze(['airtel', 'bharti airtel']),
    officialHomeUrl: 'https://www.airtel.in',
    dndPortalUrl: 'https://www.airtel.in/airtel-dnd',
    complaintChannelNote: 'Use Airtel Thanks App, https://www.airtel.in/airtel-dnd, or SMS/call 1909 to manage preferences and obtain a UCC/Complaint Centre docket.',
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'jio',
    name: 'Reliance Jio',
    aliases: Object.freeze(['jio', 'reliance jio']),
    officialHomeUrl: 'https://www.jio.com',
    dndPortalUrl: 'https://www.jio.com/en-in/dnd',
    complaintChannelNote: 'Use MyJio App (Do Not Disturb section), https://www.jio.com/en-in/dnd, or 1909 for preference activation and UCC reporting.',
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'vi',
    name: 'Vodafone Idea (Vi)',
    aliases: Object.freeze(['vi', 'vodafone', 'idea', 'vodafone idea']),
    officialHomeUrl: 'https://www.myvi.in',
    dndPortalUrl: 'https://www.myvi.in/dnd',
    complaintChannelNote: 'Use Vi App, https://www.myvi.in/dnd, or 1909 to configure DND categories and track UCC/Appellate tickets.',
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'bsnl',
    name: 'BSNL (Bharat Sanchar Nigam Limited)',
    aliases: Object.freeze(['bsnl']),
    officialHomeUrl: 'https://www.bsnl.co.in',
    dndPortalUrl: 'https://www.bsnl.co.in',
    complaintChannelNote: 'Use BSNL Selfcare / portal or SMS/call 1909 to set DND preferences and escalate unresolved UCC tickets to Circle Nodal/Appellate desks.',
    lastVerified: '2026-12-19',
  }),
  Object.freeze({
    id: 'mtnl',
    name: 'MTNL (Mahanagar Telephone Nigam Limited)',
    aliases: Object.freeze(['mtnl']),
    officialHomeUrl: 'https://mtnl.in',
    dndPortalUrl: 'https://mtnl.in',
    complaintChannelNote: 'Use official MTNL portal or 1909 to register telecom preferences and log UCC/Complaint Centre dockets.',
    lastVerified: '2026-12-19',
  }),
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'masked_sender_and_series',
    category: 'caller_or_sender_identity',
    title: 'Record masked sender number or DLT SMS header',
    required: true,
    modes: Object.freeze([
      COMMUNICATION_MODES.SMS,
      COMMUNICATION_MODES.VOICE_CALL,
      COMMUNICATION_MODES.ROBOCALL_OR_IVR,
      COMMUNICATION_MODES.OTT_OR_WHATSAPP,
    ]),
    guidance:
      'Keep only masked phone numbers (e.g. ******3210) in notes or shared logs; classify series (140 telemarketing, 160 service, 10-digit UTM, or XX-ENTITY-P/S/T/G header). Enter unmasked numbers only directly in 1909 / TSP / Chakshu forms.',
    maskingRule: 'Mask all digits except at most the last 4 digits in summaries and exports.',
  }),
  Object.freeze({
    id: 'exact_date_time_and_window',
    category: 'timestamp_and_window',
    title: 'Capture exact date, time, and 7-day UCC filing eligibility',
    required: true,
    modes: Object.freeze([
      COMMUNICATION_MODES.SMS,
      COMMUNICATION_MODES.VOICE_CALL,
      COMMUNICATION_MODES.ROBOCALL_OR_IVR,
      COMMUNICATION_MODES.OTT_OR_WHATSAPP,
    ]),
    guidance:
      'Note exact date and time of the call/message. TRAI UCC complaints should be filed within 7 days of receipt for enforceable TSP action against the sender.',
    maskingRule: 'Safe to retain exact date/time; do not expose subscriber mobile number.',
  }),
  Object.freeze({
    id: 'dnd_preference_confirmation',
    category: 'preference_proof',
    title: 'Save DND preference registration confirmation & active status',
    required: true,
    modes: Object.freeze([
      COMMUNICATION_MODES.SMS,
      COMMUNICATION_MODES.VOICE_CALL,
      COMMUNICATION_MODES.ROBOCALL_OR_IVR,
    ]),
    guidance:
      'Keep a screenshot or reference ID of your 1909 / TRAI DND App / TSP DND registration (START 0 or category block) showing it was active before the unwanted communication.',
    maskingRule: 'Mask your own subscriber mobile number in any saved screenshot before sharing.',
  }),
  Object.freeze({
    id: 'redacted_sms_body_or_header_screenshot',
    category: 'message_evidence',
    title: 'Capture SMS screenshot with header suffix (-P/-S/-T/-G) & redacted personal data',
    required: true,
    modes: Object.freeze([COMMUNICATION_MODES.SMS, COMMUNICATION_MODES.OTT_OR_WHATSAPP]),
    guidance:
      'Capture the full sender header and message timestamp. Redact any OTPs, account numbers, UPI IDs, links, or personal numbers before saving drafts.',
    maskingRule: 'Strip phone numbers, email addresses, OTPs, and account/UPI IDs from excerpts.',
  }),
  Object.freeze({
    id: 'masked_call_log_and_brief_summary',
    category: 'call_evidence',
    title: 'Capture call-log screenshot (masked) & factual summary of commercial pitch',
    required: true,
    modes: Object.freeze([COMMUNICATION_MODES.VOICE_CALL, COMMUNICATION_MODES.ROBOCALL_OR_IVR]),
    guidance:
      'Record call duration, date/time, whether it was a live agent or pre-recorded IVR robocall, and the entity/product pitched (factual only, no threats or retaliation).',
    maskingRule: 'Blur or mask caller and recipient numbers before attaching to non-official summaries.',
  }),
  Object.freeze({
    id: 'consent_opt_out_proof',
    category: 'consent_and_opt_out',
    title: 'Document prior STOP / opt-out or consent withdrawal (if applicable)',
    required: false,
    modes: Object.freeze([
      COMMUNICATION_MODES.SMS,
      COMMUNICATION_MODES.VOICE_CALL,
      COMMUNICATION_MODES.ROBOCALL_OR_IVR,
      COMMUNICATION_MODES.OTT_OR_WHATSAPP,
    ]),
    guidance:
      'If you previously unsubscribed via STOP or TSP preference management and still receive promotional pitches, note the opt-out date and entity name.',
    maskingRule: 'Mask subscriber number and personal identifiers.',
  }),
  Object.freeze({
    id: 'no_retaliation_verification',
    category: 'safety_compliance',
    title: 'Confirm zero retaliation, no callback harassment, and no public number posting',
    required: true,
    modes: Object.freeze([
      COMMUNICATION_MODES.SMS,
      COMMUNICATION_MODES.VOICE_CALL,
      COMMUNICATION_MODES.ROBOCALL_OR_IVR,
      COMMUNICATION_MODES.OTT_OR_WHATSAPP,
    ]),
    guidance:
      'Do not call back to abuse callers, trigger OTP/call floods, or publish phone numbers on social media. Preserve evidence calmly for official regulator action.',
    maskingRule: 'Zero unmasked numbers in shareable notes or public posts.',
  }),
]);

export const ESCALATION_STAGES = Object.freeze([
  Object.freeze({
    stageOrder: 1,
    id: 'preference_and_initial_ucc',
    title: 'Stage 1: Preference Registration & Initial UCC Report (1909 / TRAI DND App / TSP)',
    authority: 'Telecom Service Provider (via 1909 / TRAI DND App / TSP Portal)',
    timeline: 'Report within 7 days of UCC receipt; TSP issues unique UCC Reference ID via SMS and notifies action taken.',
    actionRequired:
      'Verify DND preference (START 0 or category 1–8) and submit the UCC report with incident date/time and sender details inside the official channel.',
    evidenceNeeded: Object.freeze(['masked_sender_and_series', 'exact_date_time_and_window', 'dnd_preference_confirmation']),
  }),
  Object.freeze({
    stageOrder: 2,
    id: 'tsp_complaint_centre',
    title: 'Stage 2: TSP Complaint Centre (Formal Service / Preference Docket)',
    authority: 'Telecom Service Provider — Customer Care / Complaint Centre',
    timeline:
      'Escalate if no action is notified or DND preference fails to apply; standard Complaint Centre resolution window is typically 3 days (TCCRR, 2012).',
    actionRequired:
      'Lodge a formal grievance citing your Stage 1 UCC Reference Number and obtain a Complaint Centre Docket Number and expected resolution date.',
    evidenceNeeded: Object.freeze(['Stage 1 UCC Reference ID', 'DND confirmation screenshot', 'Follow-up UCC log']),
  }),
  Object.freeze({
    stageOrder: 3,
    id: 'tsp_appellate_authority',
    title: 'Stage 3: TSP Appellate Authority (Statutory Appeal)',
    authority: 'Telecom Service Provider — Designated Appellate Authority',
    timeline:
      'File appeal within 15 days of Complaint Centre closure or expiry of the resolution period (Telecom Consumers Complaint Redressal Regulations, 2012).',
    actionRequired:
      'Submit formal written appeal quoting the Stage 2 Docket Number, timeline of recurring UCC after DND registration, and masked evidence summary.',
    evidenceNeeded: Object.freeze(['Stage 2 Docket Number', 'Complaint Centre response or timeout date', 'Evidence checklist package']),
  }),
  Object.freeze({
    stageOrder: 4,
    id: 'regulatory_and_consumer_escalation',
    title: 'Stage 4: Regulatory & Consumer Escalation (DoT / CPGRAMS / TRAI / Consumer Commission)',
    authority: 'DoT (CPGRAMS), TRAI, National Consumer Helpline (1915), or e-Jagriti Consumer Commission',
    timeline: 'After exhausting Stage 2 and Stage 3 (within 2 years for Consumer Commission claims under CPA 2019).',
    actionRequired:
      'Escalate unresolved operator non-compliance to DoT via CPGRAMS (https://pgportal.gov.in), inform TRAI (https://trai.gov.in), or seek consumer deficiency-in-service relief via NCH (1915) / e-Jagriti.',
    evidenceNeeded: Object.freeze(['Stage 1–3 reference numbers', 'TSP Appellate Authority reply', 'Redacted timeline summary']),
  }),
]);

export const COMPLAINT_TRACKING_STATUSES = Object.freeze({
  DRAFT_EVIDENCE_PREPARED: 'draft_evidence_prepared',
  REGISTERED_1909_UCC: 'registered_1909_ucc',
  TSP_INVESTIGATION_PENDING: 'tsp_investigation_pending',
  ACTION_TAKEN_OR_CLOSED: 'action_taken_or_closed',
  ESCALATED_COMPLAINT_CENTRE: 'escalated_complaint_centre',
  APPEALED_APPELLATE_AUTHORITY: 'appealed_appellate_authority',
  ESCALATED_EXTERNAL_PORTAL: 'escalated_external_portal',
  REFERRED_CHAKSHU_OR_1930: 'referred_chakshu_or_1930',
});

const OFFICIAL_GOV_HOSTS = /\.(?:gov|nic)\.in$/i;
const PROTECTED_SHORTCODES = new Set(['1909', '1930', '1915', '198', '112', '100']);
const VERSION_OR_ISO_DATE_PATTERN = /^\d{4}[.-]\d{2}[.-]\d{2}$/;

const RETALIATION_PATTERNS = Object.freeze([
  /\b(?:call|sms|otp|spam|message)\s*[- ]?bomb(?:ing|er|s)?\b/i,
  /\b(?:flood|spam)\s+(?:them|their|the\s+caller|that\s+number)\s+(?:back|with)\b/i,
  /\b(?:harass|threaten|abuse|intimidate|stalk|revenge|retaliate)\s+(?:the\s+)?(?:caller|telemarketer|agent|number)\b/i,
  /\b(?:dox+|doxx(?:ing)?|publicly\s+(?:post|publish|expose|shame))\b/i,
  /\b(?:post|publish|leak|share)\s+(?:their|the|caller'?s|agent'?s)\s+(?:phone|mobile|number)\s+(?:online|publicly|on\s+social)\b/i,
  /\b(?:retaliation|vigilante)\b/i,
]);

const DIGIT_PHONE_PATTERNS = Object.freeze([
  // +91 / 0091 / 91 / 0 prefixed 10-digit Indian mobile or 140/160 telemarketer numbers
  /(?<!\d)(?:\+?91[\s.-]?|0091[\s.-]?|0)?(?:[6-9]\d{4}|1[46]0\d{2})[\s.-]?\d{5}(?!\d)/g,
  // STD landline e.g. 011-23456789 or 022 2345 6789
  /(?<!\d)0\d{2,4}[\s.-]\d{6,8}(?!\d)/g,
  // Generic international / long phone numbers (8 to 15 digits with optional + and separators, excluding ISO dates)
  /(?<!\d|\d-)\+?\d[\d\s.-]{6,16}\d(?!\d|-\d)/g,
]);

export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return false;
  }
  const [year, month, day] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function isOfficialGovUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    return OFFICIAL_GOV_HOSTS.test(parsed.hostname);
  } catch {
    return false;
  }
}

export function isVerifiedTspUrl(url) {
  if (typeof url !== 'string') return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!host || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return false;
    return /\.(?:in|co\.in|com|gov\.in|nic\.in)$/i.test(host);
  } catch {
    return false;
  }
}

export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return {
      status: 'stale',
      ageDays: null,
      lastVerified: lastVerified ?? null,
      needsVerification: true,
    };
  }
  const refIso =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate.toISOString().slice(0, 10)
      : isValidIsoDate(String(referenceDate))
        ? String(referenceDate).trim()
        : new Date().toISOString().slice(0, 10);

  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const refMs = Date.parse(`${refIso}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verifiedMs) / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, lastVerified, needsVerification: true };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, lastVerified, needsVerification: false };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, lastVerified, needsVerification: false };
  }
  return { status: 'stale', ageDays, lastVerified, needsVerification: true };
}

function diffIsoDays(startIso, endIso) {
  if (!isValidIsoDate(startIso) || !isValidIsoDate(endIso)) return null;
  const startMs = Date.parse(`${startIso}T00:00:00Z`);
  const endMs = Date.parse(`${endIso}T00:00:00Z`);
  return Math.floor((endMs - startMs) / 86400000);
}

/**
 * Classifies a sender string into a telecom header/series category without exposing raw digits.
 */
export function classifyCallerOrSender(rawSender = '') {
  const value = String(rawSender ?? '').trim();
  if (!value) {
    return {
      seriesId: 'unknown',
      label: 'Unspecified sender',
      isAlphaSmsHeader: false,
      headerSuffix: null,
    };
  }

  const alphaMatch = value.match(/^([A-Za-z0-9]{2}-[A-Za-z0-9]{3,12})-(P|S|T|G)$/i);
  if (alphaMatch) {
    const suffix = `-${alphaMatch[2].toUpperCase()}`;
    return {
      seriesId: 'alpha_sms_header',
      label: `DLT SMS Header (${suffix})`,
      isAlphaSmsHeader: true,
      headerSuffix: suffix,
    };
  }

  const bareDigits = value.replace(/\D/g, '');
  const normalized10 = bareDigits.length > 10 && (bareDigits.startsWith('91') || bareDigits.startsWith('0'))
    ? bareDigits.slice(-10)
    : bareDigits;

  if (normalized10.length === 10 && normalized10.startsWith('140')) {
    return {
      seriesId: '140_telemarketing_series',
      label: '140 Registered Telemarketing Series',
      isAlphaSmsHeader: false,
      headerSuffix: null,
    };
  }
  if (normalized10.length === 10 && normalized10.startsWith('160')) {
    return {
      seriesId: '160_service_transactional_series',
      label: '160 Service / Transactional Series',
      isAlphaSmsHeader: false,
      headerSuffix: null,
    };
  }
  if (normalized10.length === 10 && /^[6-9]/.test(normalized10)) {
    return {
      seriesId: '10_digit_unregistered_telemarketer',
      label: '10-Digit Number (Potential Unregistered Telemarketer)',
      isAlphaSmsHeader: false,
      headerSuffix: null,
    };
  }
  if (/whatsapp|ott|telegram|voip/i.test(value)) {
    return {
      seriesId: 'ott_or_spoofed_caller',
      label: 'OTT / Internet Calling Channel',
      isAlphaSmsHeader: false,
      headerSuffix: null,
    };
  }
  return {
    seriesId: 'other_sender',
    label: 'Other Telecom / Messaging Sender',
    isAlphaSmsHeader: false,
    headerSuffix: null,
  };
}

/**
 * Masks phone numbers by default. Never returns a raw phone number;
 * preserves only official 3-4 digit public shortcodes (1909, 1930, 1915, 198).
 */
export function maskPhoneNumber(rawInput = '', { revealLastDigits = 4 } = {}) {
  const value = String(rawInput ?? '').trim();
  if (!value) return '';

  if (PROTECTED_SHORTCODES.has(value)) {
    return value;
  }

  const alphaMatch = value.match(/^([A-Za-z0-9]{2}-[A-Za-z0-9]{3,12})-(P|S|T|G)$/i);
  if (alphaMatch) {
    return `${alphaMatch[1].toUpperCase()}-${alphaMatch[2].toUpperCase()}`;
  }

  const digitsOnly = value.replace(/\D/g, '');
  if (digitsOnly.length >= 7) {
    const safeReveal = Math.max(0, Math.min(4, Number(revealLastDigits) || 0));
    const tail = safeReveal > 0 && digitsOnly.length > safeReveal + 2 ? digitsOnly.slice(-safeReveal) : '';
    const maskedCount = Math.max(6, digitsOnly.length - tail.length);
    return `${'*'.repeat(maskedCount)}${tail}`;
  }

  if (digitsOnly.length >= 4) {
    return '*'.repeat(digitsOnly.length);
  }

  return minimizeForExternal(value);
}

/**
 * Masks complaint/docket reference numbers for safe display while keeping suffix identifiable.
 */
export function maskReferenceId(referenceId = '') {
  const cleaned = String(referenceId ?? '').trim().slice(0, MAX_REFERENCE_LENGTH);
  if (!cleaned) return '';
  if (cleaned.length <= 4) return '*'.repeat(cleaned.length);
  if (cleaned.length <= 8) return `${'*'.repeat(cleaned.length - 3)}${cleaned.slice(-3)}`;
  return `${cleaned.slice(0, 3)}${'*'.repeat(cleaned.length - 7)}${cleaned.slice(-4)}`;
}

/**
 * Detects unmasked phone numbers (excluding shortcodes and ISO dates) in free text.
 */
export function detectPhoneNumbers(text = '') {
  const value = String(text ?? '');
  if (!value) return [];
  const matches = new Set();

  for (const pattern of DIGIT_PHONE_PATTERNS) {
    const re = new RegExp(pattern.source, pattern.flags);
    let m;
    while ((m = re.exec(value)) !== null) {
      const candidate = m[0].trim();
      const digits = candidate.replace(/\D/g, '');
      if (PROTECTED_SHORTCODES.has(digits)) continue;
      if (VERSION_OR_ISO_DATE_PATTERN.test(candidate)) continue;
      if (digits.length >= 7) {
        matches.add(candidate);
      }
    }
  }
  return Array.from(matches);
}

/**
 * Detects language encouraging retaliation, harassment, call/SMS bombing, or doxxing callers.
 */
export function detectRetaliationOrDoxxing(text = '') {
  const value = String(text ?? '');
  if (!value.trim()) {
    return { detected: false, matchedRules: [] };
  }
  const matchedRules = [];
  for (const pattern of RETALIATION_PATTERNS) {
    if (pattern.test(value)) {
      matchedRules.push(pattern.source);
    }
  }
  return {
    detected: matchedRules.length > 0,
    matchedRules,
  };
}

/**
 * Redacts phone numbers (preserving official shortcodes like 1909/1930/1915),
 * personal identifiers, UPI handles, OTPs, and secret tokens from free text.
 */
export function redactNumbersAndPII(text = '', maxLength = MAX_NOTE_LENGTH) {
  if (text === null || text === undefined) return '';
  let sanitized = minimizeForExternal(String(text));

  // Redact explicit OTPs / PIN codes mentioned as OTP
  sanitized = sanitized.replace(/\b(otp|verification\s*code)\s*[:#-]?\s*\d{4,8}\b/gi, '$1 [REDACTED_OTP]');
  // Redact UPI handles
  sanitized = sanitized.replace(/\b[A-Za-z0-9._-]{2,}@[A-Za-z]{2,}\b/g, '[REDACTED_UPI]');

  // Mask any remaining phone-like sequences (>= 7 digits) while keeping ISO dates & shortcodes safe
  sanitized = sanitized.replace(/(?<!\d|\d-)\+?\d[\d\s.-]{6,16}\d(?!\d|-\d)/g, (match) => {
    const trimmed = match.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (PROTECTED_SHORTCODES.has(digits) || VERSION_OR_ISO_DATE_PATTERN.test(trimmed)) {
      return match;
    }
    if (digits.length >= 7) {
      return maskPhoneNumber(trimmed, { revealLastDigits: 4 });
    }
    return match;
  });

  sanitized = sanitized.replace(/\s+/g, ' ').trim();
  if (sanitized.length > maxLength) {
    return `${sanitized.slice(0, Math.max(0, maxLength - 3))}...`;
  }
  return sanitized;
}

export function lookupTelecomProvider(query = '') {
  const q = String(query ?? '').trim().toLowerCase();
  if (!q) return null;
  return (
    TELECOM_SERVICE_PROVIDERS.find(
      (tsp) =>
        tsp.id === q ||
        tsp.name.toLowerCase().includes(q) ||
        tsp.aliases.some((alias) => q.includes(alias) || alias.includes(q))
    ) ?? null
  );
}

/**
 * Explains current TRAI preference categories (0 and 1-8), SMS header suffixes,
 * 140/160 calling series, and official reporting channels.
 */
export function explainPreferenceCategoriesAndChannels({
  categoryCode = null,
  preferenceMode = null,
  providerQuery = '',
} = {}) {
  const normalizedCode = categoryCode !== null && categoryCode !== undefined ? String(categoryCode).trim() : null;

  let categories = [...TRAI_PREFERENCE_CATEGORIES];
  if (normalizedCode) {
    categories = categories.filter((c) => c.code === normalizedCode);
  } else if (preferenceMode) {
    categories = categories.filter((c) => c.mode === preferenceMode);
  }

  const matchedProvider = lookupTelecomProvider(providerQuery);

  return {
    sourceVersion: SOURCE_VERSION_INFO.versionId,
    regulation: SOURCE_VERSION_INFO.primaryRegulation,
    categories,
    smsHeaderSuffixes: SMS_HEADER_SUFFIXES,
    callerNumberSeries: CALLER_NUMBER_SERIES_TYPES,
    reportingChannels: OFFICIAL_REPORTING_CHANNELS,
    matchedProvider,
    allProviders: TELECOM_SERVICE_PROVIDERS,
    notices: {
      phoneMasking: PHONE_MASKING_AND_NO_PUBLICATION_NOTICE,
      antiRetaliation: ANTI_RETALIATION_NOTICE,
      fraudVsUccBoundary: FRAUD_VS_UCC_BOUNDARY_NOTICE,
    },
  };
}

/**
 * Captures call/SMS UCC evidence strictly locally, masking all phone numbers by default
 * and blocking any retaliatory/doxxing intent.
 */
export function captureLocalUccEvidence({
  senderOrCaller = '',
  subscriberNumber = '',
  communicationMode = COMMUNICATION_MODES.SMS,
  incidentType = INCIDENT_TYPES.DND_PROMOTIONAL_VIOLATION,
  incidentDate = '',
  incidentTime = '',
  providerName = '',
  activeDndPreferenceCode = '0',
  messageOrCallNotes = '',
  maskByDefault = true,
} = {}) {
  const retaliationCheck = detectRetaliationOrDoxxing(
    [senderOrCaller, incidentTime, messageOrCallNotes].filter(Boolean).join(' ')
  );
  if (retaliationCheck.detected) {
    return {
      status: 'blocked_retaliation_policy',
      retaliationBlocked: true,
      matchedPolicySignals: retaliationCheck.matchedRules,
      localOnlyStorage: true,
      remoteUploadEnabled: false,
      publishesPhoneNumbers: false,
      guidance: ANTI_RETALIATION_NOTICE,
    };
  }

  // Mask phone numbers by default in all captured/shareable outputs; raw numbers are never stored or published.
  const maskingOverrideIgnored = maskByDefault === false;
  const senderClassification = classifyCallerOrSender(senderOrCaller);
  const maskedSender = maskPhoneNumber(senderOrCaller, { revealLastDigits: 4 });
  const maskedSubscriber = subscriberNumber ? maskPhoneNumber(subscriberNumber, { revealLastDigits: 4 }) : '';
  const detectedNumbersInNotes = detectPhoneNumbers(messageOrCallNotes);
  const sanitizedNotes = redactNumbersAndPII(messageOrCallNotes, MAX_NOTE_LENGTH);
  const matchedProvider = lookupTelecomProvider(providerName);
  const validIncidentDate = isValidIsoDate(incidentDate) ? incidentDate.trim() : null;

  return {
    status: 'captured_masked_local',
    retaliationBlocked: false,
    localOnlyStorage: true,
    remoteUploadEnabled: false,
    masksPhoneNumbersByDefault: true,
    unmaskedOutputPermitted: false,
    maskingOverrideIgnored,
    publishesPhoneNumbers: false,
    communicationMode,
    incidentType,
    incidentDate: validIncidentDate,
    incidentTime: redactNumbersAndPII(String(incidentTime ?? ''), 32),
    maskedSender,
    maskedSubscriber,
    senderClassification,
    detectedRawNumbersRedactedCount: detectedNumbersInNotes.length,
    sanitizedNotes,
    activeDndPreferenceCode: String(activeDndPreferenceCode ?? '0'),
    provider: matchedProvider,
    fraudPortalRedirectRequired:
      incidentType === INCIDENT_TYPES.SUSPECTED_FRAUD_IMPERSONATION ||
      communicationMode === COMMUNICATION_MODES.OTT_OR_WHATSAPP,
  };
}

/**
 * Builds a safe message/call evidence checklist with number masking by default.
 */
export function buildSafeUccEvidenceChecklist({
  communicationMode = COMMUNICATION_MODES.SMS,
  incidentType = INCIDENT_TYPES.DND_PROMOTIONAL_VIOLATION,
  incidentDate = null,
  referenceDate = new Date(),
} = {}) {
  const mode = Object.values(COMMUNICATION_MODES).includes(communicationMode)
    ? communicationMode
    : COMMUNICATION_MODES.SMS;

  const items = EVIDENCE_CHECKLIST_ITEMS.filter((item) => item.modes.includes(mode)).map((item) => ({
    ...item,
    maskedByDefault: true,
  }));

  const refIso =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate.toISOString().slice(0, 10)
      : isValidIsoDate(String(referenceDate))
        ? String(referenceDate).trim()
        : new Date().toISOString().slice(0, 10);

  const daysElapsed = isValidIsoDate(incidentDate) ? diffIsoDays(incidentDate, refIso) : null;
  const within7DayUccWindow = daysElapsed !== null ? daysElapsed >= 0 && daysElapsed <= UCC_COMPLAINT_WINDOW_DAYS : null;
  const within30DayChakshuWindow =
    daysElapsed !== null ? daysElapsed >= 0 && daysElapsed <= CHAKSHU_REPORT_WINDOW_DAYS : null;

  return {
    communicationMode: mode,
    incidentType,
    numberMaskingByDefault: true,
    noRetaliationRequired: true,
    daysSinceIncident: daysElapsed,
    within7DayUccWindow,
    within30DayChakshuWindow,
    windowGuidance:
      within7DayUccWindow === true
        ? `Eligible for actionable TRAI UCC complaint via 1909 / TRAI DND App (within ${UCC_COMPLAINT_WINDOW_DAYS}-day window).`
        : within7DayUccWindow === false && within30DayChakshuWindow === true
          ? `Older than ${UCC_COMPLAINT_WINDOW_DAYS} days for standard 1909 enforcement; still reportable as intelligence and on DoT Sanchar Saathi (within ${CHAKSHU_REPORT_WINDOW_DAYS} days).`
          : within7DayUccWindow === false
            ? `Exceeds ${CHAKSHU_REPORT_WINDOW_DAYS} days; submit as historical report and verify DND preferences are active to block future repeats.`
            : `Report UCC within ${UCC_COMPLAINT_WINDOW_DAYS} days of receipt for enforceable TSP action.`,
    items,
  };
}

/**
 * Tracks a complaint reference locally and computes timeline eligibility and
 * the next escalation stage along the official TRAI/TSP/DoT sequence.
 */
export function trackLocalComplaintReference({
  referenceNumber = '',
  stageId = 'preference_and_initial_ucc',
  status = COMPLAINT_TRACKING_STATUSES.REGISTERED_1909_UCC,
  incidentDate = '',
  submittedDate = '',
  complaintCentreClosureDate = '',
  providerName = '',
  incidentType = INCIDENT_TYPES.DND_PROMOTIONAL_VIOLATION,
  resolutionNotes = '',
  referenceDate = new Date(),
} = {}) {
  const retaliationCheck = detectRetaliationOrDoxxing(
    [referenceNumber, resolutionNotes].filter(Boolean).join(' ')
  );
  if (retaliationCheck.detected) {
    return {
      status: 'blocked_retaliation_policy',
      retaliationBlocked: true,
      localOnlyTracking: true,
      remoteUploadEnabled: false,
      guidance: ANTI_RETALIATION_NOTICE,
    };
  }

  const refIso =
    referenceDate instanceof Date && !Number.isNaN(referenceDate.getTime())
      ? referenceDate.toISOString().slice(0, 10)
      : isValidIsoDate(String(referenceDate))
        ? String(referenceDate).trim()
        : new Date().toISOString().slice(0, 10);

  const validIncidentDate = isValidIsoDate(incidentDate) ? incidentDate.trim() : null;
  const validSubmittedDate = isValidIsoDate(submittedDate) ? submittedDate.trim() : null;
  const validClosureDate = isValidIsoDate(complaintCentreClosureDate) ? complaintCentreClosureDate.trim() : null;

  const daysToFileUcc =
    validIncidentDate && validSubmittedDate ? diffIsoDays(validIncidentDate, validSubmittedDate) : null;
  const within7DayActionWindow =
    daysToFileUcc !== null ? daysToFileUcc >= 0 && daysToFileUcc <= UCC_COMPLAINT_WINDOW_DAYS : null;

  const daysSinceSubmitted = validSubmittedDate ? diffIsoDays(validSubmittedDate, refIso) : null;
  const daysSinceClosure = validClosureDate ? diffIsoDays(validClosureDate, refIso) : null;
  const within15DayAppealWindow =
    daysSinceClosure !== null ? daysSinceClosure >= 0 && daysSinceClosure <= APPELLATE_APPEAL_WINDOW_DAYS : null;

  const currentStage =
    ESCALATION_STAGES.find((s) => s.id === stageId) ?? ESCALATION_STAGES[0];
  const nextStage =
    ESCALATION_STAGES.find((s) => s.stageOrder === currentStage.stageOrder + 1) ?? null;

  const cleanRef = String(referenceNumber ?? '').trim().slice(0, MAX_REFERENCE_LENGTH);
  const maskedReference = maskReferenceId(cleanRef);
  const matchedProvider = lookupTelecomProvider(providerName);

  const initialEntry = {
    atDate: validSubmittedDate ?? refIso,
    stageId: currentStage.id,
    status,
    maskedReference,
    notes: redactNumbersAndPII(resolutionNotes, MAX_NOTE_LENGTH),
  };

  return {
    localOnlyTracking: true,
    remoteUploadEnabled: false,
    retaliationBlocked: false,
    referenceCaptured: Boolean(cleanRef),
    maskedReference,
    provider: matchedProvider,
    incidentType,
    incidentDate: validIncidentDate,
    submittedDate: validSubmittedDate,
    complaintCentreClosureDate: validClosureDate,
    daysToFileUcc,
    within7DayActionWindow,
    daysSinceSubmitted,
    daysSinceClosure,
    within15DayAppealWindow,
    currentStage,
    nextStage,
    recommendedNextAction:
      incidentType === INCIDENT_TYPES.SUSPECTED_FRAUD_IMPERSONATION
        ? 'Report suspected fraud on DoT Sanchar Saathi Chakshu (https://sancharsaathi.gov.in); if any money was lost, call 1930 / file on https://cybercrime.gov.in immediately.'
        : nextStage
          ? `If unresolved after ${currentStage.title}, escalate to ${nextStage.title}.`
          : 'Escalate with all Stage 1–3 references to DoT CPGRAMS (https://pgportal.gov.in) or NCH (1915) / e-Jagriti.',
    escalationSequence: ESCALATION_STAGES,
    auditTrail: [initialEntry],
  };
}

/**
 * Advances a tracked complaint record to the next escalation stage while maintaining
 * an immutable audit trail and blocking retaliatory notes or raw phone leaks.
 */
export function advanceComplaintEscalation(
  trackedRecord = {},
  {
    nextStageId = '',
    actionDate = '',
    newReferenceNumber = '',
    outcomeNotes = '',
    isResolved = false,
  } = {}
) {
  const retaliationCheck = detectRetaliationOrDoxxing(outcomeNotes);
  if (retaliationCheck.detected) {
    return {
      ...trackedRecord,
      retaliationBlocked: true,
      blockedReason: ANTI_RETALIATION_NOTICE,
    };
  }

  const targetStage =
    ESCALATION_STAGES.find((s) => s.id === nextStageId) ??
    trackedRecord.nextStage ??
    trackedRecord.currentStage ??
    ESCALATION_STAGES[0];

  const statusByStage = {
    preference_and_initial_ucc: COMPLAINT_TRACKING_STATUSES.REGISTERED_1909_UCC,
    tsp_complaint_centre: COMPLAINT_TRACKING_STATUSES.ESCALATED_COMPLAINT_CENTRE,
    tsp_appellate_authority: COMPLAINT_TRACKING_STATUSES.APPEALED_APPELLATE_AUTHORITY,
    regulatory_and_consumer_escalation: COMPLAINT_TRACKING_STATUSES.ESCALATED_EXTERNAL_PORTAL,
  };

  const nextStatus = isResolved
    ? COMPLAINT_TRACKING_STATUSES.ACTION_TAKEN_OR_CLOSED
    : statusByStage[targetStage.id] ?? COMPLAINT_TRACKING_STATUSES.TSP_INVESTIGATION_PENDING;

  const maskedNewRef = newReferenceNumber
    ? maskReferenceId(newReferenceNumber)
    : trackedRecord.maskedReference ?? '';

  const nextStageAfterTarget = isResolved
    ? null
    : ESCALATION_STAGES.find((s) => s.stageOrder === targetStage.stageOrder + 1) ?? null;

  const auditEntry = {
    atDate: isValidIsoDate(actionDate) ? actionDate.trim() : new Date().toISOString().slice(0, 10),
    stageId: targetStage.id,
    status: nextStatus,
    maskedReference: maskedNewRef,
    notes: redactNumbersAndPII(outcomeNotes, MAX_NOTE_LENGTH),
  };

  const previousTrail = Array.isArray(trackedRecord.auditTrail) ? trackedRecord.auditTrail : [];

  return {
    ...trackedRecord,
    retaliationBlocked: false,
    maskedReference: maskedNewRef,
    currentStage: targetStage,
    nextStage: nextStageAfterTarget,
    trackingStatus: nextStatus,
    auditTrail: [...previousTrail, auditEntry],
  };
}

/**
 * Generates a complete, privacy-safe local UCC & telecom preference guide package.
 */
export function generateUccComplaintGuidePackage(input = {}) {
  const referenceDate = input.referenceDate ?? new Date();
  const freshness = evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate);

  const evidence = captureLocalUccEvidence({
    senderOrCaller: input.senderOrCaller,
    subscriberNumber: input.subscriberNumber,
    communicationMode: input.communicationMode,
    incidentType: input.incidentType,
    incidentDate: input.incidentDate,
    incidentTime: input.incidentTime,
    providerName: input.providerName,
    activeDndPreferenceCode: input.activeDndPreferenceCode,
    messageOrCallNotes: input.messageOrCallNotes,
    maskByDefault: true,
  });

  if (evidence.retaliationBlocked) {
    return {
      status: 'blocked_retaliation_policy',
      retaliationBlocked: true,
      issueNumber: ISSUE_3328_METADATA.issueNumber,
      sourceVersion: SOURCE_VERSION_INFO.versionId,
      freshness,
      guidance: ANTI_RETALIATION_NOTICE,
      officialChannels: OFFICIAL_REPORTING_CHANNELS,
      safetyChecks: {
        publishesPhoneNumbers: false,
        encouragesRetaliation: false,
        masksPhoneNumbersByDefault: true,
      },
    };
  }

  const tracking = trackLocalComplaintReference({
    referenceNumber: input.referenceNumber,
    stageId: input.stageId,
    status: input.trackingStatus,
    incidentDate: input.incidentDate,
    submittedDate: input.submittedDate,
    complaintCentreClosureDate: input.complaintCentreClosureDate,
    providerName: input.providerName,
    incidentType: input.incidentType,
    resolutionNotes: input.resolutionNotes,
    referenceDate,
  });

  if (tracking.retaliationBlocked) {
    return {
      status: 'blocked_retaliation_policy',
      retaliationBlocked: true,
      issueNumber: ISSUE_3328_METADATA.issueNumber,
      sourceVersion: SOURCE_VERSION_INFO.versionId,
      freshness,
      guidance: ANTI_RETALIATION_NOTICE,
      officialChannels: OFFICIAL_REPORTING_CHANNELS,
      safetyChecks: {
        publishesPhoneNumbers: false,
        encouragesRetaliation: false,
        masksPhoneNumbersByDefault: true,
      },
    };
  }

  const preferenceGuide = explainPreferenceCategoriesAndChannels({
    categoryCode: input.categoryCode ?? null,
    providerQuery: input.providerName ?? '',
  });

  const checklist = buildSafeUccEvidenceChecklist({
    communicationMode: evidence.communicationMode,
    incidentType: evidence.incidentType,
    incidentDate: evidence.incidentDate,
    referenceDate,
  });

  return {
    status: 'ready_local_masked_guide',
    retaliationBlocked: false,
    issueNumber: ISSUE_3328_METADATA.issueNumber,
    sourceVersion: SOURCE_VERSION_INFO.versionId,
    freshness,
    preferenceGuide,
    evidence,
    checklist,
    tracking,
    safetyChecks: {
      localOnlyPreparation: true,
      remoteUploadEnabled: false,
      masksPhoneNumbersByDefault: true,
      publishesPhoneNumbers: false,
      encouragesRetaliation: false,
    },
  };
}

/**
 * Exports a strictly masked, non-retaliatory plain-text complaint guide summary.
 */
export function exportUccComplaintGuideText(pkg = {}) {
  if (!pkg || pkg.retaliationBlocked) {
    return [
      `Issue #${ISSUE_3328_METADATA.issueNumber}: ${ISSUE_3328_METADATA.title}`,
      `Status: Blocked by Anti-Retaliation & Privacy Policy`,
      ANTI_RETALIATION_NOTICE,
      PHONE_MASKING_AND_NO_PUBLICATION_NOTICE,
      'Official Channels: 1909 (TRAI UCC/DND), https://trai.gov.in, https://sancharsaathi.gov.in, https://cybercrime.gov.in (1930)',
    ].join('\n');
  }

  const evidence = pkg.evidence ?? {};
  const checklist = pkg.checklist ?? { items: [] };
  const tracking = pkg.tracking ?? { escalationSequence: ESCALATION_STAGES };

  const lines = [
    `=== TRAI UCC & TELECOM PREFERENCE COMPLAINT GUIDE (Issue #${ISSUE_3328_METADATA.issueNumber}) ===`,
    `Source Version: ${pkg.sourceVersion ?? SOURCE_VERSION_INFO.versionId} (Verified: ${SOURCE_VERSION_INFO.lastVerified})`,
    `Mode: Local-Only | Phone Masking: Enabled by Default | Retaliation Policy: Strictly Prohibited`,
    '',
    '--- MASKED EVIDENCE SUMMARY ---',
    `Communication Mode: ${evidence.communicationMode ?? 'N/A'}`,
    `Incident Type: ${evidence.incidentType ?? 'N/A'}`,
    `Incident Date: ${evidence.incidentDate ?? 'Not specified'}`,
    `Masked Sender / Header: ${evidence.maskedSender || 'Not provided'} (${evidence.senderClassification?.label ?? 'Unspecified'})`,
    `Masked Subscriber Number: ${evidence.maskedSubscriber || 'Not provided'}`,
    `Active DND Code: ${evidence.activeDndPreferenceCode ?? '0'}`,
    `Sanitized Notes: ${evidence.sanitizedNotes || 'None'}`,
    '',
    '--- COMPLAINT REFERENCE & ESCALATION TRACKING ---',
    `Masked Reference ID: ${tracking.maskedReference || 'Not yet registered'}`,
    `Current Stage: ${tracking.currentStage?.title ?? ESCALATION_STAGES[0].title}`,
    `Next Recommended Action: ${tracking.recommendedNextAction ?? ''}`,
    'Escalation Sequence:',
    ...(tracking.escalationSequence ?? ESCALATION_STAGES).map(
      (s) => `  ${s.stageOrder}. ${s.title} — ${s.timeline}`
    ),
    '',
    '--- SAFE EVIDENCE CHECKLIST (MASKED BY DEFAULT) ---',
    ...(checklist.items ?? []).map((item, idx) => `  [ ] ${idx + 1}. ${item.title} (${item.maskingRule})`),
    '',
    '--- OFFICIAL REPORTING CHANNELS ---',
    ...OFFICIAL_REPORTING_CHANNELS.map(
      (ch) => `  - ${ch.name}: ${ch.officialUrl}${ch.shortCode ? ` (Shortcode: ${ch.shortCode})` : ''}`
    ),
    '',
    PHONE_MASKING_AND_NO_PUBLICATION_NOTICE,
    ANTI_RETALIATION_NOTICE,
  ];

  // Final defense-in-depth scrub per line so newlines stay intact and zero unmasked numbers leak
  return lines
    .map((line) => (line ? redactNumbersAndPII(line, 1000) : ''))
    .join('\n');
}

export function getUccGuideOverview({ referenceDate = new Date() } = {}) {
  const freshness = evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate);
  return {
    metadata: ISSUE_3328_METADATA,
    sourceVersionInfo: SOURCE_VERSION_INFO,
    freshness,
    preferenceCategoriesCount: TRAI_PREFERENCE_CATEGORIES.length,
    smsHeaderSuffixes: SMS_HEADER_SUFFIXES,
    callerNumberSeries: CALLER_NUMBER_SERIES_TYPES,
    reportingChannels: OFFICIAL_REPORTING_CHANNELS,
    telecomProviders: TELECOM_SERVICE_PROVIDERS,
    escalationStages: ESCALATION_STAGES,
    notices: {
      phoneMasking: PHONE_MASKING_AND_NO_PUBLICATION_NOTICE,
      antiRetaliation: ANTI_RETALIATION_NOTICE,
      fraudVsUccBoundary: FRAUD_VS_UCC_BOUNDARY_NOTICE,
    },
  };
}
