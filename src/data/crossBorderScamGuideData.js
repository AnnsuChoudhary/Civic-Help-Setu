/**
 * Cross-Border Online Scam and Cybercrime Reporting Guide for Indians (#3960)
 *
 * Typed model definitions, verified primary official sources, 3-layer reporting
 * channels (Indian government, destination-country authorities, private providers),
 * incident classification metadata, evidence preservation checklists, plain-language
 * glossary, and multi-country/edge-case fixtures (including unknown origin,
 * conflicting jurisdiction/sources, stale source, and unsupported country).
 *
 * Guardrails:
 * - Zero fabricated reporting channels, statutory deadlines, or recovery guarantees.
 * - Never collects or requests OTPs, passwords, PINs, CVVs, full card numbers,
 *   Aadhaar/PAN, or remote-access session codes.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-20';
export const DEFAULT_STALE_AFTER_DAYS = 90;
export const URGENT_STALE_AFTER_DAYS = 60;
export const EXPIRING_SOON_WINDOW_DAYS = 14;
export const DEFAULT_RETENTION_DAYS = 30;
export const ALLOWED_RETENTION_DAYS = Object.freeze([7, 30, 90]);
export const MAX_NOTE_LENGTH = 400;
export const MAX_CHRONOLOGY_ITEMS = 40;

export const CHANNEL_LAYERS = Object.freeze({
  INDIAN_GOVERNMENT: 'INDIAN_GOVERNMENT',
  DESTINATION_COUNTRY_AUTHORITY: 'DESTINATION_COUNTRY_AUTHORITY',
  PRIVATE_PROVIDER: 'PRIVATE_PROVIDER',
});

export const INCIDENT_CATEGORIES = Object.freeze({
  FINANCIAL_PAYMENT_FRAUD: 'FINANCIAL_PAYMENT_FRAUD',
  DIGITAL_ARREST_IMPERSONATION: 'DIGITAL_ARREST_IMPERSONATION',
  INVESTMENT_JOB_TRADING_SCAM: 'INVESTMENT_JOB_TRADING_SCAM',
  EXTORTION_BLACKMAIL_COERCION: 'EXTORTION_BLACKMAIL_COERCION',
  ACCOUNT_TAKEOVER_PHISHING: 'ACCOUNT_TAKEOVER_PHISHING',
  CROSS_BORDER_ECOMMERCE_FRAUD: 'CROSS_BORDER_ECOMMERCE_FRAUD',
});

export const URGENCY_LEVELS = Object.freeze({
  PHYSICAL_SAFETY_EMERGENCY: 'PHYSICAL_SAFETY_EMERGENCY',
  FINANCIAL_GOLDEN_HOUR: 'FINANCIAL_GOLDEN_HOUR',
  ROUTINE_REPORTING: 'ROUTINE_REPORTING',
});

export const COUNTRY_SUPPORT_STATUS = Object.freeze({
  SUPPORTED: 'SUPPORTED',
  PARTIAL: 'PARTIAL',
  UNSUPPORTED: 'UNSUPPORTED',
  UNKNOWN: 'UNKNOWN',
});

export const JURISDICTION_CONFLICT_STATUS = Object.freeze({
  CLEAR_INDIA_PRIMARY: 'CLEAR_INDIA_PRIMARY',
  DUAL_NEXUS_ALIGNED: 'DUAL_NEXUS_ALIGNED',
  UNKNOWN_ORIGIN: 'UNKNOWN_ORIGIN',
  CONFLICTING_JURISDICTION: 'CONFLICTING_JURISDICTION',
  UNSUPPORTED_DESTINATION: 'UNSUPPORTED_DESTINATION',
});

export const LINK_HEALTH_STATUS = Object.freeze({
  LIVE: 'LIVE',
  STALE_LINK: 'STALE_LINK',
  UNREACHABLE: 'UNREACHABLE',
  UNKNOWN: 'UNKNOWN',
});

export const FRESHNESS_STATUS = Object.freeze({
  FRESH: 'FRESH',
  EXPIRING_SOON: 'EXPIRING_SOON',
  STALE: 'STALE',
  EXPIRED: 'EXPIRED',
  UNKNOWN: 'UNKNOWN',
});

export const REVIEWER_STATUSES = Object.freeze({
  APPROVED: 'APPROVED',
  PENDING_HUMAN_REVIEW: 'PENDING_HUMAN_REVIEW',
  CONFLICT_FLAGGED: 'CONFLICT_FLAGGED',
  STALE_REVERIFY: 'STALE_REVERIFY',
  SUPERSEDED: 'SUPERSEDED',
});

export const WORKFLOW_STATES = Object.freeze({
  READY: 'READY',
  URGENT_FINANCIAL_OR_SAFETY: 'URGENT_FINANCIAL_OR_SAFETY',
  OFFLINE_CACHED: 'OFFLINE_CACHED',
  UNKNOWN_ORIGIN: 'UNKNOWN_ORIGIN',
  UNSUPPORTED_COUNTRY: 'UNSUPPORTED_COUNTRY',
  CONFLICTING_JURISDICTION: 'CONFLICTING_JURISDICTION',
  CONFLICTING_SOURCES: 'CONFLICTING_SOURCES',
  STALE_CONTENT: 'STALE_CONTENT',
  EMPTY: 'EMPTY',
  ERROR: 'ERROR',
});

export const CONSENT_STATUS = Object.freeze({
  NOT_GRANTED: 'NOT_GRANTED',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const SHARE_SCOPES = Object.freeze({
  CHECKLIST_ONLY: 'CHECKLIST_ONLY',
  CHRONOLOGY_SUMMARY_ONLY: 'CHRONOLOGY_SUMMARY_ONLY',
});

export const SHARE_GRANT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const REVIEW_QUEUE_TYPES = Object.freeze({
  STALE_SOURCE: 'STALE_SOURCE',
  BROKEN_LINK: 'BROKEN_LINK',
  CONFLICTING_SOURCE: 'CONFLICTING_SOURCE',
  JURISDICTION_GAP: 'JURISDICTION_GAP',
  CORRECTION_REPORT: 'CORRECTION_REPORT',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  REJECTED: 'REJECTED',
});

export const AUTHORITATIVE_BOUNDARY_NOTICE =
  'Informational Guidance & Preparation Only: Civic Help Setu is NOT a police agency, bank, payment network, court, or embassy. This tool does NOT file complaints, contact authorities, freeze funds, or guarantee money recovery. You control every action and must submit directly on official destinations.';

export const NO_SECRET_COLLECTION_NOTICE =
  'Zero-Credential Safety Rule: NEVER enter or share OTPs, UPI PINs, banking passwords, CVVs, full 16-digit card numbers, Aadhaar/PAN numbers, or AnyDesk/TeamViewer/RustDesk remote-access codes. Indian police, CBI, ED, RBI, and Customs NEVER conduct "digital arrests" over video calls or ask for verification transfers.';

export const RECOVERY_SCAM_WARNING =
  'Beware of Secondary "Recovery Scammers": Anyone promising guaranteed fund recovery for an upfront fee or asking for your OTP/remote screen access is running a second scam. Only official banks, payment issuers, and law enforcement acting through statutory orders can trace or hold funds.';

export const CROSS_BORDER_JURISDICTION_OVERVIEW = {
  title: 'How Cross-Border Cybercrime Jurisdiction Works for Victims in India',
  plainTitle: 'Why India is your first stop even when scammers are overseas',
  points: [
    'Primary Sovereign Anchor (India): When a victim is in India or an Indian bank/UPI/card account is debited, Indian police and cyber cells have territorial jurisdiction to record your complaint via Helpline 1930 and cybercrime.gov.in regardless of where the scammer claims to sit.',
    'Spoofed Caller IDs & VPNs: International prefixes (+1, +44, +971, +65) or WhatsApp business numbers are frequently spoofed via VoIP or operated through mule SIMs. A displayed country code alone never proves actual perpetrator location.',
    'Destination-Country Portals (Tips vs Local Nexus): Foreign portals such as FBI IC3 (US), Report Fraud (UK), SPF ScamShield (SG), or Dubai Police eCrime (AE) accept cybercrime tips or complaints linked to local platforms, entities, or accounts, but typically do not act as a personal recovery service for overseas victims.',
    'Formal Cross-Border Evidence & Freezing (MLAT / Letters Rogatory): Obtaining subscriber logs or freezing assets held abroad requires formal Law Enforcement cooperation via Mutual Legal Assistance Treaties (MLAT) or Letters Rogatory routed through MHA / CBI (Interpol NCB New Delhi). Individual citizens cannot submit MLAT requests directly.',
  ],
};

/**
 * @typedef {Object} CountryModel
 * @property {string} code
 * @property {string} name
 * @property {string} region
 * @property {'SUPPORTED'|'PARTIAL'|'UNSUPPORTED'|'UNKNOWN'} supportStatus
 * @property {string} phonePrefixNote
 * @property {boolean} primaryPortalAvailable
 * @property {string} portalDisclaimer
 * @property {string[]} supportedCategories
 */
export const COUNTRY_MODELS = Object.freeze({
  US: {
    code: 'US',
    name: 'United States',
    region: 'North America',
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    phonePrefixNote: '+1 numbers can be virtual VoIP or spoofed; verify platform/payment nexus separately.',
    primaryPortalAvailable: true,
    portalDisclaimer:
      'US federal intake portals (FBI IC3 and FTC ReportFraud) collect cross-border intelligence and platform leads; filing there does not replace an Indian 1930 / cybercrime.gov.in report or guarantee recovery.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom',
    region: 'Europe',
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    phonePrefixNote: '+44 numbers are commonly spoofed in overseas impersonation and courier scams.',
    primaryPortalAvailable: true,
    portalDisclaimer:
      'UK Report Fraud accepts cybercrime and fraud intelligence involving UK entities or platforms, subject to UK policing assessment thresholds.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  AE: {
    code: 'AE',
    name: 'United Arab Emirates',
    region: 'Middle East',
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    primaryPortalAvailable: true,
    portalDisclaimer:
      'Dubai Police eCrime handles electronic crime involving Dubai/UAE nexus; overseas victims should also register with Indian police for cross-border coordination.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    region: 'Southeast Asia',
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    primaryPortalAvailable: true,
    portalDisclaimer:
      'Singapore Police Force e-services and ScamShield address Singapore-linked scams; some authenticated police e-services require Singpass, so overseas victims should anchor complaints in India first.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  AU: {
    code: 'AU',
    name: 'Australia',
    region: 'Oceania',
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    phonePrefixNote: '+61 numbers or .com.au impersonation domains.',
    primaryPortalAvailable: true,
    portalDisclaimer:
      'Australian ReportCyber sources currently carry conflicting direct-eligibility notes for non-resident overseas victims; verify eligibility directly on cyber.gov.au/report.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  CA: {
    code: 'CA',
    name: 'Canada',
    region: 'North America',
    supportStatus: COUNTRY_SUPPORT_STATUS.PARTIAL,
    phonePrefixNote: '+1 numbers shared with US numbering plan; verify Canadian entity nexus.',
    primaryPortalAvailable: true,
    portalDisclaimer:
      'Canadian Anti-Fraud Centre verification record in this offline snapshot is overdue for re-verification (stale source fixture). Verify current intake rules directly on the official portal.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  UNKNOWN: {
    code: 'UNKNOWN',
    name: 'Unknown / Spoofed Caller / VPN',
    region: 'Unverified Origin',
    supportStatus: COUNTRY_SUPPORT_STATUS.UNKNOWN,
    phonePrefixNote: 'Caller ID hidden, masked, VoIP, or likely spoofed.',
    primaryPortalAvailable: false,
    portalDisclaimer:
      'Origin country cannot be reliably inferred from a masked or spoofed caller ID. Anchor reporting in India (1930, cybercrime.gov.in, Chakshu) and trace the payment rail with your bank.',
    supportedCategories: Object.values(INCIDENT_CATEGORIES),
  },
  XX: {
    code: 'XX',
    name: 'Unlisted / Unsupported Country',
    region: 'Outside Verified Registry',
    supportStatus: COUNTRY_SUPPORT_STATUS.UNSUPPORTED,
    phonePrefixNote: 'No verified destination portal fixture in registry.',
    primaryPortalAvailable: false,
    portalDisclaimer:
      'No verified destination-country cybercrime portal is configured for this country in our registry. Foreign reporting channels are never fabricated.',
    supportedCategories: [],
  },
});

/**
 * @typedef {Object} JurisdictionModel
 * @property {string} id
 * @property {string} name
 * @property {'INDIAN_GOVERNMENT'|'DESTINATION_COUNTRY_AUTHORITY'|'PRIVATE_PROVIDER'} layer
 * @property {string} countryCode
 * @property {string} legalBasis
 * @property {string} cooperativeMechanism
 * @property {string} filingBoundary
 * @property {boolean} citizenCanFileDirectly
 * @property {boolean} recoveryGuarantee
 */
export const JURISDICTION_MODELS = Object.freeze({
  'jur-in-national-cyber': {
    id: 'jur-in-national-cyber',
    name: 'India National Cybercrime & Financial Freeze Jurisdiction',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    legalBasis: 'Bharatiya Nagarik Suraksha Sanhita (BNSS) & Information Technology Act, 2000; I4C CFCFRMS',
    cooperativeMechanism: 'Pan-India police & bank lien coordination across states/UTs',
    filingBoundary: 'Primary mandatory anchor for victims located in India or Indian accounts debited.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-in-telecom-rbi-consular': {
    id: 'jur-in-telecom-rbi-consular',
    name: 'India Sectoral Regulators & Consular Protection (DoT / RBI / MEA / CERT-In)',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    legalBasis: 'RBI Ombudsman Scheme / Customer Liability Circular, DoT Telecom Rules, MEA Consular Mandate',
    cooperativeMechanism: 'Telecom spoof blocking, banking ombudsman adjudication, overseas Indian consular aid',
    filingBoundary: 'Sectoral and consular support; does not replace criminal FIR/cybercrime complaint.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-in-mlat-interpol': {
    id: 'jur-in-mlat-interpol',
    name: 'India Cross-Border Law Enforcement Cooperation (MHA / CBI Interpol NCB)',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    legalBasis: 'Mutual Legal Assistance Treaties (MLAT) & Letters Rogatory under BNSS',
    cooperativeMechanism: 'Formal government-to-government evidence & asset restraint requests initiated by investigating police',
    filingBoundary: 'Law enforcement only. Citizens file at local cyber police / cybercrime.gov.in; cannot file MLAT directly.',
    citizenCanFileDirectly: false,
    recoveryGuarantee: false,
  },
  'jur-us-federal': {
    id: 'jur-us-federal',
    name: 'United States Federal Cyber & Consumer Fraud Intake',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'US',
    legalBasis: 'US Federal Wire/Computer Fraud & FTC Consumer Sentinel intake',
    cooperativeMechanism: 'Aggregates cross-border complaints linked to US platforms/processors; shares with investigators',
    filingBoundary: 'Intelligence & law-enforcement intake; no individual recovery guarantee or bank reversal power.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-gb-national': {
    id: 'jur-gb-national',
    name: 'United Kingdom National Fraud & Cyber Reporting',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'GB',
    legalBasis: 'UK National Fraud Intelligence Bureau / City of London Police intake',
    cooperativeMechanism: 'Cross-references UK company, bank, or telecom fraud reports',
    filingBoundary: 'Subject to UK jurisdictional nexus and policing prioritization.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-ae-dubai': {
    id: 'jur-ae-dubai',
    name: 'United Arab Emirates / Dubai Electronic Crime Intake',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'AE',
    legalBasis: 'UAE Federal Decree-Law on Combatting Rumors and Cybercrimes',
    cooperativeMechanism: 'Local police cyber unit review when perpetrator, mule account, or complainant has UAE nexus',
    filingBoundary: 'Local authority discretion; overseas victims require Indian FIR + MLAT for cross-border seizure.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-sg-spf': {
    id: 'jur-sg-spf',
    name: 'Singapore Police Force & ScamShield Anti-Scam Ecosystem',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'SG',
    legalBasis: 'Singapore Penal Code & Anti-Scam Centre coordination',
    cooperativeMechanism: 'ScamShield tip ingestion and Singapore Police e-services',
    filingBoundary: 'Formal SPF e-service submissions may require Singpass; overseas victims rely on India-side police coordination.',
    citizenCanFileDirectly: false,
    recoveryGuarantee: false,
  },
  'jur-au-acsc': {
    id: 'jur-au-acsc',
    name: 'Australia Cybercrime Reporting (ReportCyber)',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'AU',
    legalBasis: 'Australian Signals Directorate / Policing Cybercrime Referral',
    cooperativeMechanism: 'Routes reports to Australian federal/state police where Australian nexus exists',
    filingBoundary: 'Direct overseas complainant eligibility exhibits conflicting source notes; verify on cyber.gov.au/report.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-ca-cafc': {
    id: 'jur-ca-cafc',
    name: 'Canada National Anti-Fraud Intake (Stale Verification Fixture)',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'CA',
    legalBasis: 'RCMP / Competition Bureau / OPP joint Canadian Anti-Fraud Centre',
    cooperativeMechanism: 'Fraud intelligence collection for Canadian nexus cases',
    filingBoundary: 'Cached metadata is stale (>90 days); verify current reporting rules directly on official portal.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
  'jur-private-commercial': {
    id: 'jur-private-commercial',
    name: 'Private Bank, Payment Network & Digital Platform Processes',
    layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'IN',
    legalBasis: 'Bank card/UPI terms, NPCI dispute rules, and platform Terms of Service',
    cooperativeMechanism: 'Card blocking, chargeback requests, account takedown, and phishing URL delisting',
    filingBoundary: 'Commercial remedies only. Private providers cannot issue criminal subpoenas or override sovereign law.',
    citizenCanFileDirectly: true,
    recoveryGuarantee: false,
  },
});

/**
 * @typedef {Object} IncidentCategoryModel
 * @property {string} id
 * @property {string} title
 * @property {string} plainLanguageTitle
 * @property {'PHYSICAL_SAFETY_EMERGENCY'|'FINANCIAL_GOLDEN_HOUR'|'ROUTINE_REPORTING'} defaultUrgency
 * @property {string} summary
 * @property {string} plainLanguageSummary
 * @property {string} urgentActionRule
 * @property {string[]} keyEvidenceIds
 * @property {string[]} primaryIndianChannels
 * @property {string} typicalDestinationRelevance
 * @property {string[]} commonRedFlags
 * @property {string} noCredentialReminder
 */
export const INCIDENT_CATEGORY_MODELS = Object.freeze({
  [INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD]: {
    id: INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
    title: 'Cross-Border UPI, Wire, Card, Forex or Crypto Payment Fraud',
    plainLanguageTitle: 'Money taken or sent via UPI, bank transfer, card, or crypto',
    defaultUrgency: URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR,
    summary:
      'Unauthorized debits, deceptive international wire transfers, card skimming/CNP abuse, or fraudulent payment links routed to overseas entities or domestic mule accounts.',
    plainLanguageSummary:
      'Someone tricked you into sending money or used your bank account/card without permission. Speed matters most right now to freeze funds before they leave Indian accounts.',
    urgentActionRule:
      'Call 1930 AND your bank fraud desk immediately. Ask for a debit freeze / lien on the recipient account and card block. Do NOT wait to gather long narrative text first.',
    keyEvidenceIds: ['ev-utr-masked', 'ev-bank-ticket', 'ev-foreign-entity-clue', 'ev-chat-platform-url'],
    primaryIndianChannels: ['auth-in-1930-i4c', 'auth-in-rbi-cms', 'auth-in-cbi-mlat'],
    typicalDestinationRelevance:
      'Relevant when beneficiary bank, wallet, remittance company, or scam merchant operates in a known foreign country.',
    commonRedFlags: [
      'Urgent payment link, QR code for "receiving" money, or fake forex/remittance rate.',
      'Request to share OTP, CVV, UPI PIN, or install screen-sharing software.',
    ],
    noCredentialReminder: 'Never enter your card number, CVV, UPI PIN, or OTP while documenting this incident.',
  },
  [INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION]: {
    id: INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
    title: 'Overseas "Digital Arrest", Fake Courier, Police, CBI or Customs Impersonation',
    plainLanguageTitle: 'Caller pretending to be Police, Customs, FedEx, or CBI threatening arrest',
    defaultUrgency: URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR,
    summary:
      'Calls from international or spoofed prefixes (+1, +44, +971, etc.) claiming a parcel with illegal items or money-laundering warrant, keeping victims on video call under fake "digital arrest".',
    plainLanguageSummary:
      'Indian Police, CBI, Customs, and Courts NEVER arrest people on Skype/WhatsApp video calls and NEVER ask you to transfer money to "verify" your innocence. Hang up immediately.',
    urgentActionRule:
      'Disconnect the call at once. If money was transferred, call 1930 and your bank immediately. If you face active physical coercion or threats to stay on video, call 112.',
    keyEvidenceIds: ['ev-caller-metadata', 'ev-chat-platform-url', 'ev-utr-masked', 'ev-safety-threat-log'],
    primaryIndianChannels: ['auth-in-1930-i4c', 'auth-in-dot-chakshu', 'auth-in-112'],
    typicalDestinationRelevance:
      'Caller prefix is usually spoofed VoIP; report spoofed caller to Chakshu and file foreign tip only if a genuine foreign platform or receiving account is identified.',
    commonRedFlags: [
      'Threatening video call showing fake police uniforms or forged court warrants.',
      'Demanding secrecy ("do not tell family") and "escrow verification transfer".',
    ],
    noCredentialReminder: 'Do not send Aadhaar/passport scans to callers or paste personal ID numbers into local notes.',
  },
  [INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM]: {
    id: INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
    title: 'Overseas Job Offer, Task-Based Scam, or Fake Trading / Pig-Butchering App',
    plainLanguageTitle: 'Fake overseas job, Telegram task scam, or bogus trading/crypto profit app',
    defaultUrgency: URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR,
    summary:
      'Fraudsters operating via Telegram/WhatsApp or foreign-registered domains lure victims with remote task wages, overseas visa jobs, or manipulated trading dashboards requiring "tax/withdrawal fees".',
    plainLanguageSummary:
      'Any platform asking you to pay money first to "unlock" job salaries or withdraw investment profits is a scam. Stop paying immediately—never pay extra "tax" to get funds back.',
    urgentActionRule:
      'Stop all further transfers immediately. Call 1930 with your payment references to try freezing domestic mule hops, and capture app URLs/wallet handles before channels delete chats.',
    keyEvidenceIds: ['ev-utr-masked', 'ev-chat-platform-url', 'ev-foreign-entity-clue', 'ev-email-headers'],
    primaryIndianChannels: ['auth-in-1930-i4c', 'auth-in-rbi-cms', 'auth-in-cbi-mlat'],
    typicalDestinationRelevance:
      'Useful for reporting foreign-registered trading websites, fake recruitment firms, or overseas wallet hosts.',
    commonRedFlags: [
      'Small initial payout to build trust followed by escalating deposits ("VIP tasks" or "withdrawal tax").',
      'Fake foreign regulator certificates or WhatsApp/Telegram-only customer support.',
    ],
    noCredentialReminder: 'Never upload passport/ID scans to unverified job/trading apps or store login passwords here.',
  },
  [INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION]: {
    id: INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
    title: 'Cross-Border Blackmail, Sextortion, Doxxing, or Physical Safety Threats',
    plainLanguageTitle: 'Online blackmail, morphed image threats, or safety intimidation from abroad',
    defaultUrgency: URGENCY_LEVELS.PHYSICAL_SAFETY_EMERGENCY,
    summary:
      'Coercion using private photos/videos, deepfakes, loan-app contact harvesting, or threats of violence from overseas numbers or platforms.',
    plainLanguageSummary:
      'Your physical and emotional safety comes first. Do NOT pay blackmailers (paying leads to more demands). Call 112 if anyone is threatened in person, and report anonymously/confidentially via cybercrime.gov.in.',
    urgentActionRule:
      'Call 112 immediately if there is any risk of physical harm or suicide/self-harm distress. If overseas yourself, contact the nearest Indian Mission / MEA MADAD (madad.gov.in). Never pay blackmail demands.',
    keyEvidenceIds: ['ev-safety-threat-log', 'ev-chat-platform-url', 'ev-caller-metadata'],
    primaryIndianChannels: ['auth-in-112', 'auth-in-1930-i4c', 'auth-in-mea-madad'],
    typicalDestinationRelevance:
      'Platform abuse takedown (WhatsApp/Meta/Google) is urgent for content removal alongside Indian criminal reporting.',
    commonRedFlags: [
      'Video call baiting, morphed media threats, or countdown timers demanding money.',
      'Threats to message phone contacts unless an instant payment is made.',
    ],
    noCredentialReminder: 'Never upload intimate images, blackmail media, or personal phone numbers into this workspace.',
  },
  [INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING]: {
    id: INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
    title: 'Overseas Phishing Link, Malware, Remote-Access Hijack or Account Takeover',
    plainLanguageTitle: 'Someone hacked your account or tricked you with a fake link/remote app',
    defaultUrgency: URGENCY_LEVELS.FINANCIAL_GOLDEN_HOUR,
    summary:
      'Credential harvesting via lookalike foreign domains, malicious APK/browser extensions, SIM swap, or tricked installation of AnyDesk/TeamViewer/RustDesk.',
    plainLanguageSummary:
      'Disconnect the affected phone/laptop from Wi-Fi/mobile data, uninstall any remote-access app, and change banking/email passwords from a DIFFERENT safe device.',
    urgentActionRule:
      'Turn off internet on the compromised device, uninstall remote-control apps, call 1930 + bank to freeze accounts if banking was open, and reset email/banking passwords from a clean device.',
    keyEvidenceIds: ['ev-email-headers', 'ev-bank-ticket', 'ev-utr-masked', 'ev-caller-metadata'],
    primaryIndianChannels: ['auth-in-1930-i4c', 'auth-in-cert-in', 'auth-in-dot-chakshu'],
    typicalDestinationRelevance:
      'Report phishing domains to Google Safe Browsing and host/registrar country cyber teams (IC3/ReportFraud/ReportCyber) when foreign infrastructure is involved.',
    commonRedFlags: [
      'Lookalike URL domains asking to "re-verify KYC", "claim customs package", or "update SIM".',
      'Prompt to install `.apk` files outside official app stores or share 9-digit screen-share IDs.',
    ],
    noCredentialReminder: 'NEVER write your old or new passwords, recovery codes, or remote-access IDs in this form.',
  },
  [INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD]: {
    id: INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    title: 'Fake Foreign Online Store, Escrow Scam, or Non-Delivery Dispute',
    plainLanguageTitle: 'Paid an overseas website or seller who disappeared or sent fakes',
    defaultUrgency: URGENCY_LEVELS.ROUTINE_REPORTING,
    summary:
      'Payment made to a bogus overseas storefront, counterfeit ticket/booking site, or off-platform escrow link that vanished after payment.',
    plainLanguageSummary:
      'Start a card chargeback or payment-platform dispute immediately while keeping order screenshots, and report the website to cybercrime.gov.in and the seller country fraud portal.',
    urgentActionRule:
      'If unauthorized card charges continue or money moved within hours, call your card issuer fraud desk + 1930 first; otherwise gather order invoices and file a formal dispute within card/platform timelines.',
    keyEvidenceIds: ['ev-utr-masked', 'ev-foreign-entity-clue', 'ev-email-headers', 'ev-bank-ticket'],
    primaryIndianChannels: ['auth-in-1930-i4c', 'auth-in-rbi-cms'],
    typicalDestinationRelevance:
      'Directly relevant to destination consumer fraud portals (e.g., FTC ReportFraud US, UK Report Fraud) when merchant registration is in that country.',
    commonRedFlags: [
      'Deeply discounted electronics/tickets requiring wire/crypto/Zelle/gift-card payment instead of protected checkout.',
      'Recently created domain with copied legal address and non-working support email.',
    ],
    noCredentialReminder: 'Do not paste full card numbers, CVVs, or invoice PDFs containing sensitive identity data.',
  },
});

/**
 * @typedef {Object} SourceVersionSnapshot
 * @property {string} version
 * @property {string} updatedAt
 * @property {string} effectiveDate
 * @property {string} summary
 * @property {string} changedByRole
 */

/**
 * @typedef {Object} SourceModel
 * @property {string} id
 * @property {string} title
 * @property {string} issuingAuthorityId
 * @property {string} issuingAuthorityName
 * @property {string} canonicalUrl
 * @property {string} effectiveDate
 * @property {string} lastCheckedAt
 * @property {string} lastVerifiedAt
 * @property {string|null} expiresAt
 * @property {number} staleAfterDays
 * @property {'LIVE'|'STALE_LINK'|'UNREACHABLE'|'UNKNOWN'} linkHealth
 * @property {'APPROVED'|'PENDING_HUMAN_REVIEW'|'CONFLICT_FLAGGED'|'STALE_REVERIFY'|'SUPERSEDED'} reviewerStatus
 * @property {'HIGH'|'MEDIUM'|'LOW'} impactLevel
 * @property {string} version
 * @property {SourceVersionSnapshot[]} versionHistory
 * @property {Array<{reviewedAt: string, authorRole: string, decision: string, note: string}>} reviewerNotes
 * @property {string[]} conflictsWith
 * @property {string} scopeAndLimitations
 */
export const SOURCE_REGISTRY = Object.freeze({
  'src-in-i4c-portal': {
    id: 'src-in-i4c-portal',
    title: 'National Cyber Crime Reporting Portal & Helpline 1930 (I4C, MHA)',
    issuingAuthorityId: 'auth-in-1930-i4c',
    issuingAuthorityName: 'Indian Cyber Crime Coordination Centre (I4C), Ministry of Home Affairs, Govt. of India',
    canonicalUrl: 'https://cybercrime.gov.in/',
    effectiveDate: '2024-07-01',
    lastCheckedAt: '2026-12-15',
    lastVerifiedAt: '2026-12-15',
    expiresAt: '2027-06-30',
    staleAfterDays: URGENT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'HIGH',
    version: '1.2.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-06-15',
        effectiveDate: '2024-07-01',
        summary: 'Baseline verification of I4C cybercrime.gov.in and 1930 CFCFRMS intake.',
        changedByRole: 'cyber_reviewer',
      },
      {
        version: '1.2.0',
        updatedAt: '2026-12-15',
        effectiveDate: '2024-07-01',
        summary: 'Confirmed live portal and 24x7 1930 financial fraud helpline integration.',
        changedByRole: 'moderator',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-15',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Verified canonical cybercrime.gov.in URL and 1930 helpline separation from physical emergency 112.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Official Indian national intake & CFCFRMS lien mechanism. Cannot guarantee reversal once funds exit domestic banking rails into cash/overseas crypto.',
  },
  'src-in-erss-112': {
    id: 'src-in-erss-112',
    title: 'Emergency Response Support System (112 India, MHA)',
    issuingAuthorityId: 'auth-in-112',
    issuingAuthorityName: 'Ministry of Home Affairs, Government of India',
    canonicalUrl: 'https://112.gov.in/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-12',
    lastVerifiedAt: '2026-12-12',
    expiresAt: '2027-06-30',
    staleAfterDays: URGENT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'HIGH',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-12',
        effectiveDate: '2024-01-01',
        summary: 'Verified 112 pan-India emergency dispatch for physical threats and extortion coercion.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-12',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Reserved strictly for physical safety threats, immediate coercion, or in-person danger.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations: 'Emergency police/safety dispatch across India; not intended for routine post-hoc financial chargebacks.',
  },
  'src-in-dot-sanchar': {
    id: 'src-in-dot-sanchar',
    title: 'Sanchar Saathi — Chakshu Suspected Fraud Communications (DoT)',
    issuingAuthorityId: 'auth-in-dot-chakshu',
    issuingAuthorityName: 'Department of Telecommunications (DoT), Ministry of Communications, Govt. of India',
    canonicalUrl: 'https://sancharsaathi.gov.in/',
    effectiveDate: '2024-03-04',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.1.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-03-04',
        summary: 'Verified Chakshu reporting scope for suspected scam calls/SMS/WhatsApp before or alongside 1930.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Explicitly clarifies Chakshu is for telecom fraud indicators; monetary loss requires 1930 / cybercrime.gov.in.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Blocks/investigates telecom numbers & spoofed headers. Does not freeze bank accounts or refund lost money.',
  },
  'src-in-rbi-cms': {
    id: 'src-in-rbi-cms',
    title: 'RBI Complaint Management System (Integrated Ombudsman) & Customer Liability Circular',
    issuingAuthorityId: 'auth-in-rbi-cms',
    issuingAuthorityName: 'Reserve Bank of India (RBI)',
    canonicalUrl: 'https://cms.rbi.org.in/',
    effectiveDate: '2021-11-12',
    lastCheckedAt: '2026-12-14',
    lastVerifiedAt: '2026-12-14',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'HIGH',
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.1.0',
        updatedAt: '2026-12-14',
        effectiveDate: '2021-11-12',
        summary: 'Verified RBI CMS escalation portal and zero/limited-liability distinction (credential-sharing caveat).',
        changedByRole: 'moderator',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-14',
        authorRole: 'moderator',
        decision: 'APPROVED',
        note: 'Includes explicit caveat that customer-authorized/OTP-shared transfers do not receive automatic zero-liability refunds.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Escalation forum after approaching your bank/regulated entity first. Does not override criminal investigation or guarantee recovery if victim authorized transfer.',
  },
  'src-in-mea-madad': {
    id: 'src-in-mea-madad',
    title: 'MEA MADAD Consular Grievances Management System',
    issuingAuthorityId: 'auth-in-mea-madad',
    issuingAuthorityName: 'Ministry of External Affairs (MEA), Government of India',
    canonicalUrl: 'https://www.madad.gov.in/',
    effectiveDate: '2015-02-21',
    lastCheckedAt: '2026-12-11',
    lastVerifiedAt: '2026-12-11',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-11',
        effectiveDate: '2015-02-21',
        summary: 'Verified MADAD consular protection portal for Indians abroad facing cyber extortion or distress.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-11',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'For Indian nationals abroad needing consular support; Indian Missions do not act as foreign bank dispute arbitrators.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Consular welfare assistance for Indians abroad; cannot investigate crimes inside sovereign foreign jurisdictions or compel foreign banks.',
  },
  'src-in-cert-in': {
    id: 'src-in-cert-in',
    title: 'CERT-In Cyber Security Incident Reporting',
    issuingAuthorityId: 'auth-in-cert-in',
    issuingAuthorityName: 'Indian Computer Emergency Response Team (CERT-In), MeitY',
    canonicalUrl: 'https://www.cert-in.org.in/',
    effectiveDate: '2022-04-28',
    lastCheckedAt: '2026-12-08',
    lastVerifiedAt: '2026-12-08',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-08',
        effectiveDate: '2022-04-28',
        summary: 'Verified CERT-In technical malware/phishing reporting portal.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-08',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Technical incident coordination; individual fraud loss must still go to 1930 and cybercrime.gov.in.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations: 'Technical vulnerability & incident tracking; not a police FIR portal or financial dispute mechanism.',
  },
  'src-in-cbi-mlat': {
    id: 'src-in-cbi-mlat',
    title: 'CBI Interpol NCB New Delhi & MHA MLAT Cooperation Reference',
    issuingAuthorityId: 'auth-in-cbi-mlat',
    issuingAuthorityName: 'Central Bureau of Investigation (CBI) / Ministry of Home Affairs, Govt. of India',
    canonicalUrl: 'https://cbi.gov.in/MLATs-list',
    effectiveDate: '2020-01-01',
    lastCheckedAt: '2026-12-09',
    lastVerifiedAt: '2026-12-09',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-09',
        effectiveDate: '2020-01-01',
        summary: 'Verified CBI MLAT reference explaining law-enforcement-only cross-border cooperation.',
        changedByRole: 'moderator',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-09',
        authorRole: 'moderator',
        decision: 'APPROVED',
        note: 'Informational reference only; citizens cannot file MLATs directly.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Law-enforcement-to-law-enforcement treaty process initiated only by investigating police/courts via MHA/CBI.',
  },
  'src-us-ic3': {
    id: 'src-us-ic3',
    title: 'FBI Internet Crime Complaint Center (IC3)',
    issuingAuthorityId: 'auth-us-ic3',
    issuingAuthorityName: 'Federal Bureau of Investigation (FBI), United States',
    canonicalUrl: 'https://www.ic3.gov/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-01-01',
        summary: 'Verified canonical ic3.gov portal accepting international cybercrime victim reports.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Accepts reports from victims outside the US when US-linked scams/platforms/wires are involved.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Central US cybercrime intelligence & referral intake; filing does not guarantee individual investigation or asset recovery.',
  },
  'src-us-ftc': {
    id: 'src-us-ftc',
    title: 'FTC ReportFraud (US Federal Trade Commission)',
    issuingAuthorityId: 'auth-us-ftc',
    issuingAuthorityName: 'Federal Trade Commission (FTC), United States',
    canonicalUrl: 'https://reportfraud.ftc.gov/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'LOW',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-01-01',
        summary: 'Verified FTC ReportFraud portal for US-linked consumer/ecommerce scams.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Feeds FTC Consumer Sentinel; does not resolve individual consumer disputes.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations: 'Intelligence database for law enforcement enforcement actions; does not adjudicate individual refunds.',
  },
  'src-gb-reportfraud': {
    id: 'src-gb-reportfraud',
    title: 'Report Fraud (UK National Fraud & Cyber Crime Reporting)',
    issuingAuthorityId: 'auth-gb-reportfraud',
    issuingAuthorityName: 'City of London Police / National Fraud Intelligence Bureau (UK)',
    canonicalUrl: 'https://www.reportfraud.police.uk/',
    effectiveDate: '2025-11-01',
    lastCheckedAt: '2026-12-12',
    lastVerifiedAt: '2026-12-12',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.1.0',
        updatedAt: '2026-12-12',
        effectiveDate: '2025-11-01',
        summary: 'Verified transition to reportfraud.police.uk canonical reporting portal.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-12',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Replaced legacy Action Fraud domain with canonical reportfraud.police.uk.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Collects fraud/cybercrime reports with UK nexus; not every international submission triggers active UK criminal prosecution.',
  },
  'src-sg-scamshield': {
    id: 'src-sg-scamshield',
    title: 'ScamShield & Singapore Police Force e-Services',
    issuingAuthorityId: 'auth-sg-scamshield',
    issuingAuthorityName: 'Singapore Police Force (SPF) / GovTech Singapore',
    canonicalUrl: 'https://www.scamshield.gov.sg/',
    effectiveDate: '2024-09-01',
    lastCheckedAt: '2026-12-11',
    lastVerifiedAt: '2026-12-11',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-11',
        effectiveDate: '2024-09-01',
        summary: 'Verified ScamShield and SPF official portal guidance.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-11',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Note Singpass limitation for non-residents on formal SPF e-services.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Non-residents without Singpass may be limited to scam-indicator tips and must rely on Indian police/MLAT for formal foreign asset freezing.',
  },
  'src-ae-ecrime': {
    id: 'src-ae-ecrime',
    title: 'Dubai Police eCrime Electronic Crime Reporting',
    issuingAuthorityId: 'auth-ae-ecrime',
    issuingAuthorityName: 'Dubai Police General HQ (UAE)',
    canonicalUrl: 'https://www.ecrime.ae/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-01-01',
        summary: 'Verified canonical ecrime.ae intake for Dubai/UAE-nexus cyber incidents.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Requires clear UAE/Dubai nexus; India-side filing remains mandatory for victims in India.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Focused on offences within Dubai/UAE jurisdiction; overseas victims outside UAE may require local representation or police-to-police coordination.',
  },
  'src-au-reportcyber': {
    id: 'src-au-reportcyber',
    title: 'Australian Cyber Security Centre — ReportCyber (Primary Intake)',
    issuingAuthorityId: 'auth-au-reportcyber',
    issuingAuthorityName: 'Australian Signals Directorate (ASD) / Australian Police',
    canonicalUrl: 'https://www.cyber.gov.au/report',
    effectiveDate: '2025-06-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.CONFLICT_FLAGGED,
    impactLevel: 'HIGH',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2025-06-01',
        summary: 'Recorded conflicting source guidance on whether non-resident victims outside Australia can submit directly vs via home police.',
        changedByRole: 'moderator',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'moderator',
        decision: 'CONFLICT_FLAGGED',
        note: 'Conflicts with src-au-residency-conflict regarding non-resident overseas direct submission eligibility.',
      },
    ],
    conflictsWith: ['src-au-residency-conflict'],
    scopeAndLimitations:
      'Primary Australian cybercrime portal, currently flagged for conflicting overseas-victim eligibility guidance. Verify directly on cyber.gov.au/report.',
  },
  'src-au-residency-conflict': {
    id: 'src-au-residency-conflict',
    title: 'Australian Cybercrime Guidance — Australian Nexus / Residency Criterion',
    issuingAuthorityId: 'auth-au-reportcyber',
    issuingAuthorityName: 'Australian Signals Directorate (ASD) Guidance Mirror',
    canonicalUrl: 'https://www.cyber.gov.au/',
    effectiveDate: '2026-09-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.CONFLICT_FLAGGED,
    impactLevel: 'HIGH',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2026-09-01',
        summary: 'Secondary federal note indicating complainants located outside Australia may be redirected to domestic law enforcement.',
        changedByRole: 'moderator',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'moderator',
        decision: 'CONFLICT_FLAGGED',
        note: 'Conflicting guidance against src-au-reportcyber; disputed procedural claim suppressed pending human review.',
      },
    ],
    conflictsWith: ['src-au-reportcyber'],
    scopeAndLimitations:
      'Conflicting guidance record: indicates non-residents outside Australia may need domestic police referral.',
  },
  'src-ca-cafc-stale': {
    id: 'src-ca-cafc-stale',
    title: 'Canadian Anti-Fraud Centre (Stale Verification Fixture)',
    issuingAuthorityId: 'auth-ca-cafc',
    issuingAuthorityName: 'Canadian Anti-Fraud Centre (CAFC)',
    canonicalUrl: 'https://antifraudcentre-centreantifraude.ca/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-07-10',
    lastVerifiedAt: '2026-07-10',
    expiresAt: '2026-10-15',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.STALE_LINK,
    reviewerStatus: REVIEWER_STATUSES.STALE_REVERIFY,
    impactLevel: 'MEDIUM',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-07-10',
        effectiveDate: '2024-01-01',
        summary: 'Initial verification snapshot; now overdue for scheduled 90-day re-check.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-07-10',
        authorRole: 'reviewer',
        decision: 'STALE_REVERIFY',
        note: 'Requires re-verification of international reporting form availability before displaying procedural details.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Verification record is stale/expired as of 2026-12-20; procedural rules are withheld until re-verified on official portal.',
  },
  'src-priv-npci-upi': {
    id: 'src-priv-npci-upi',
    title: 'NPCI UPI Dispute Resolution & DigiSaathi Payment Guidance',
    issuingAuthorityId: 'auth-priv-bank-npci',
    issuingAuthorityName: 'National Payments Corporation of India (NPCI) / Issuing Member Banks',
    canonicalUrl: 'https://www.npci.org.in/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-14',
    lastVerifiedAt: '2026-12-14',
    expiresAt: '2027-06-30',
    staleAfterDays: URGENT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'HIGH',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-14',
        effectiveDate: '2024-01-01',
        summary: 'Verified NPCI UPI dispute channel separation from sovereign police reporting.',
        changedByRole: 'cyber_reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-14',
        authorRole: 'cyber_reviewer',
        decision: 'APPROVED',
        note: 'Emphasizes calling official bank number printed on physical card/official app, never SMS links.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Commercial payment-rail dispute and card-blocking process; cannot seize overseas assets or replace police FIR / 1930.',
  },
  'src-priv-paypal': {
    id: 'src-priv-paypal',
    title: 'PayPal Resolution Center (Unauthorized Activity & Buyer Disputes)',
    issuingAuthorityId: 'auth-priv-paypal',
    issuingAuthorityName: 'PayPal (Private Payment Platform)',
    canonicalUrl: 'https://www.paypal.com/disputes/',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-09',
    lastVerifiedAt: '2026-12-09',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'LOW',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-09',
        effectiveDate: '2024-01-01',
        summary: 'Verified official PayPal Resolution Center URL and contract scope limit.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-09',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Commercial contract dispute process only; personal/friends-and-family transfers may fall outside buyer protection.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Private commercial dispute forum governed by PayPal User Agreement; no criminal enforcement power.',
  },
  'src-priv-whatsapp': {
    id: 'src-priv-whatsapp',
    title: 'WhatsApp Official Scam & Suspicious Message Reporting Guide',
    issuingAuthorityId: 'auth-priv-whatsapp',
    issuingAuthorityName: 'WhatsApp / Meta Platforms (Private Messaging Provider)',
    canonicalUrl: 'https://faq.whatsapp.com/1142502316896996',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'LOW',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-01-01',
        summary: 'Verified official WhatsApp FAQ on in-app reporting & preserving evidence before deleting chat.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Reminds users to capture screenshots/chat handles BEFORE hitting block-and-delete.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Platform moderation only (can ban accounts, cannot trace bank transfers or refund victims).',
  },
  'src-priv-google-phish': {
    id: 'src-priv-google-phish',
    title: 'Google Safe Browsing Phishing & Malware URL Report',
    issuingAuthorityId: 'auth-priv-google',
    issuingAuthorityName: 'Google Safe Browsing (Private Platform Security Intake)',
    canonicalUrl: 'https://safebrowsing.google.com/safebrowsing/report_badware/?hl=en',
    effectiveDate: '2024-01-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-30',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.APPROVED,
    impactLevel: 'LOW',
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        updatedAt: '2026-12-10',
        effectiveDate: '2024-01-01',
        summary: 'Verified Google Safe Browsing phishing URL submission page.',
        changedByRole: 'reviewer',
      },
    ],
    reviewerNotes: [
      {
        reviewedAt: '2026-12-10',
        authorRole: 'reviewer',
        decision: 'APPROVED',
        note: 'Technical browser warning intake only; does not investigate criminals.',
      },
    ],
    conflictsWith: [],
    scopeAndLimitations:
      'Browser warning & domain protection intake only; does not take down foreign registrars directly or investigate crimes.',
  },
});

/**
 * @typedef {Object} AuthorityModel
 * @property {string} id
 * @property {string} name
 * @property {string} shortName
 * @property {'INDIAN_GOVERNMENT'|'DESTINATION_COUNTRY_AUTHORITY'|'PRIVATE_PROVIDER'} layer
 * @property {string} countryCode
 * @property {string} jurisdictionId
 * @property {string|null} helplineNumber
 * @property {string} onlinePortalUrl
 * @property {string} scopeSummary
 * @property {string} plainLanguageSummary
 * @property {string} limitations
 * @property {string} recoveryDisclaimer
 * @property {boolean} acceptsDirectOverseasVictimReports
 * @property {string[]} relevantCategories
 * @property {string} sourceId
 */
export const AUTHORITY_MODELS = Object.freeze({
  'auth-in-1930-i4c': {
    id: 'auth-in-1930-i4c',
    name: 'I4C National Cyber Crime Reporting Portal & Helpline 1930',
    shortName: 'Cybercrime.gov.in / 1930',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-national-cyber',
    helplineNumber: '1930',
    onlinePortalUrl: 'https://cybercrime.gov.in/',
    scopeSummary:
      'Primary Indian government platform for reporting online financial cyber fraud (1930 golden-hour lien) and all cybercrime complaints including overseas impersonation, blackmail, and job scams.',
    plainLanguageSummary:
      'First and most important official India reporting step. Call 1930 if money was moved; file full evidence on cybercrime.gov.in.',
    limitations:
      'Freezing via 1930 can only hold money still sitting inside participating Indian bank/payment accounts; once withdrawn or moved overseas, legal recovery is not guaranteed.',
    recoveryDisclaimer: 'No recovery guarantee; immediate reporting only improves bank-lien freezing chances.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-in-i4c-portal',
  },
  'auth-in-112': {
    id: 'auth-in-112',
    name: 'India Emergency Response Support System (112)',
    shortName: 'Emergency 112',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-national-cyber',
    helplineNumber: '112',
    onlinePortalUrl: 'https://112.gov.in/',
    scopeSummary:
      'Immediate physical safety, coercion, hostage/kidnap hoax, in-person intimidation, or acute self-harm distress response anywhere in India.',
    plainLanguageSummary:
      'Call 112 right away if someone is in physical danger, being threatened in person, or pressured during a live "digital arrest" call.',
    limitations: 'Physical emergency police/safety dispatch; not for routine bank chargebacks.',
    recoveryDisclaimer: 'Safety dispatch only; does not reverse financial transactions.',
    acceptsDirectOverseasVictimReports: false,
    relevantCategories: [
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
    ],
    sourceId: 'src-in-erss-112',
  },
  'auth-in-dot-chakshu': {
    id: 'auth-in-dot-chakshu',
    name: 'DoT Sanchar Saathi — Chakshu Fraud Communication Portal',
    shortName: 'Sanchar Saathi Chakshu',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-telecom-rbi-consular',
    helplineNumber: null,
    onlinePortalUrl: 'https://sancharsaathi.gov.in/',
    scopeSummary:
      'Department of Telecommunications intake for suspected fraud calls, SMS, or WhatsApp messages involving KYC/bank/official impersonation or spoofed international numbers.',
    plainLanguageSummary:
      'Use Chakshu to report scam phone numbers, spoofed international callers, or fake SMS/WhatsApp impersonators so telecom networks can block them.',
    limitations:
      'Telecom blocking & misuse prevention only; if money was already lost, you MUST still call 1930 and file at cybercrime.gov.in.',
    recoveryDisclaimer: 'Does not investigate financial losses or refund money.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
    ],
    sourceId: 'src-in-dot-sanchar',
  },
  'auth-in-rbi-cms': {
    id: 'auth-in-rbi-cms',
    name: 'RBI Integrated Ombudsman / Complaint Management System (CMS)',
    shortName: 'RBI CMS Ombudsman',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-telecom-rbi-consular',
    helplineNumber: '14448',
    onlinePortalUrl: 'https://cms.rbi.org.in/',
    scopeSummary:
      'Regulatory escalation if your Indian bank or regulated payment entity fails to resolve an unauthorized electronic banking dispute after you filed a formal bank ticket.',
    plainLanguageSummary:
      'Escalate here if your Indian bank does not respond properly after you report an unauthorized transfer.',
    limitations:
      'Does not replace police/1930 reporting. Under RBI customer liability guidelines, transfers authorized by sharing your own OTP/PIN or via social-engineering persuasion may not qualify for automatic bank reimbursement.',
    recoveryDisclaimer: 'Ombudsman review is subject to RBI rules and evidence; zero guarantee of refund.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sourceId: 'src-in-rbi-cms',
  },
  'auth-in-mea-madad': {
    id: 'auth-in-mea-madad',
    name: 'MEA MADAD Consular Grievances Portal',
    shortName: 'MEA MADAD',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-telecom-rbi-consular',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.madad.gov.in/',
    scopeSummary:
      'Official Ministry of External Affairs consular portal for Indian nationals currently overseas facing cyber extortion, passport/document coercion, or safety threats.',
    plainLanguageSummary:
      'Use MADAD if you or a family member are physically abroad and need Indian Embassy/Consulate help.',
    limitations:
      'Provides consular support to Indian nationals abroad; Indian Embassies cannot act as foreign police or reverse overseas bank wires.',
    recoveryDisclaimer: 'Consular welfare aid only; no financial recovery authority.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
    ],
    sourceId: 'src-in-mea-madad',
  },
  'auth-in-cert-in': {
    id: 'auth-in-cert-in',
    name: 'CERT-In (Indian Computer Emergency Response Team)',
    shortName: 'CERT-In',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-telecom-rbi-consular',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.cert-in.org.in/',
    scopeSummary:
      'National technical incident response agency for phishing infrastructure, malware, ransomware, and technical compromise affecting Indian systems.',
    plainLanguageSummary:
      'For reporting dangerous malware, fake banking websites, or technical hacking incidents.',
    limitations: 'Technical incident coordination only; does not handle personal bank refunds or criminal FIRs.',
    recoveryDisclaimer: 'Technical mitigation only; no monetary recovery.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING],
    sourceId: 'src-in-cert-in',
  },
  'auth-in-cbi-mlat': {
    id: 'auth-in-cbi-mlat',
    name: 'MHA / CBI (Interpol NCB New Delhi) — MLAT Cooperation Reference',
    shortName: 'MHA / CBI MLAT (LE Only)',
    layer: CHANNEL_LAYERS.INDIAN_GOVERNMENT,
    countryCode: 'IN',
    jurisdictionId: 'jur-in-mlat-interpol',
    helplineNumber: null,
    onlinePortalUrl: 'https://cbi.gov.in/MLATs-list',
    scopeSummary:
      'Reference on how Indian investigating police request foreign platform logs or overseas asset freezes through Mutual Legal Assistance Treaties (MLAT) or Letters Rogatory.',
    plainLanguageSummary:
      'Important limit: Citizens CANNOT contact Interpol or send MLAT requests directly. File at cybercrime.gov.in / local police so investigators can use treaty channels when warranted.',
    limitations:
      'Strictly law-enforcement-to-law-enforcement. Formal MLAT processing depends on treaty coverage, threshold gravity, and foreign court approval.',
    recoveryDisclaimer: 'Informational reference only; no direct citizen filing and no recovery guarantee.',
    acceptsDirectOverseasVictimReports: false,
    relevantCategories: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
    ],
    sourceId: 'src-in-cbi-mlat',
  },
  'auth-us-ic3': {
    id: 'auth-us-ic3',
    name: 'FBI Internet Crime Complaint Center (IC3)',
    shortName: 'US FBI IC3',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'US',
    jurisdictionId: 'jur-us-federal',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.ic3.gov/',
    scopeSummary:
      'Accepts complaints from victims worldwide (including Indians) when perpetrators, servers, cryptocurrency wallets, or wire accounts have a United States nexus.',
    plainLanguageSummary:
      'Report here alongside Indian 1930/cybercrime.gov.in if the scam involves a US-based company, wire transfer, or platform.',
    limitations:
      'Intelligence & law-enforcement referral database; filing an IC3 complaint does not guarantee individual investigation, victim callback, or wire recall.',
    recoveryDisclaimer: 'No guaranteed recovery or individual investigation.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-us-ic3',
  },
  'auth-us-ftc': {
    id: 'auth-us-ftc',
    name: 'US Federal Trade Commission — ReportFraud',
    shortName: 'US FTC ReportFraud',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'US',
    jurisdictionId: 'jur-us-federal',
    helplineNumber: null,
    onlinePortalUrl: 'https://reportfraud.ftc.gov/',
    scopeSummary:
      'Consumer fraud, fake US storefronts, tech-support scams, and US-linked job or impersonation schemes.',
    plainLanguageSummary:
      'Use for fake US online stores, tech-support scams, or US-linked consumer fraud tips.',
    limitations:
      'Shares patterns with US enforcers but cannot act as your lawyer or resolve individual refund disputes.',
    recoveryDisclaimer: 'Does not arbitrate or refund individual losses.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
    ],
    sourceId: 'src-us-ftc',
  },
  'auth-gb-reportfraud': {
    id: 'auth-gb-reportfraud',
    name: 'UK Report Fraud (National Fraud & Cyber Crime Reporting)',
    shortName: 'UK Report Fraud',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'GB',
    jurisdictionId: 'jur-gb-national',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.reportfraud.police.uk/',
    scopeSummary:
      'Official UK fraud and cybercrime intake when UK-registered firms, UK bank transfers, or UK-hosted fraud campaigns are involved.',
    plainLanguageSummary:
      'Official UK fraud reporting portal when a UK bank, UK company, or UK website is part of the scam.',
    limitations:
      'Assessed by the UK National Fraud Intelligence Bureau; international reports do not guarantee UK police investigation or money return.',
    recoveryDisclaimer: 'No guaranteed UK investigation or asset recovery.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-gb-reportfraud',
  },
  'auth-sg-scamshield': {
    id: 'auth-sg-scamshield',
    name: 'Singapore Police Force / ScamShield',
    shortName: 'SG ScamShield / SPF',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'SG',
    jurisdictionId: 'jur-sg-spf',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.scamshield.gov.sg/',
    scopeSummary:
      'ScamShield scam-indicator submissions and Singapore Police Force anti-scam guidance when Singapore accounts/numbers/entities appear involved.',
    plainLanguageSummary:
      'Check and report Singapore scam indicators; formal Singapore police e-reports often require Singpass, so keep your Indian cybercrime complaint as primary.',
    limitations:
      'Formal SPF e-Services generally require Singpass authentication; overseas victims without Singpass must pursue cross-border coordination through Indian police.',
    recoveryDisclaimer: 'Cannot guarantee overseas recovery; Singpass limits may apply to online filing.',
    acceptsDirectOverseasVictimReports: false,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-sg-scamshield',
  },
  'auth-ae-ecrime': {
    id: 'auth-ae-ecrime',
    name: 'Dubai Police eCrime (UAE)',
    shortName: 'Dubai Police eCrime',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'AE',
    jurisdictionId: 'jur-ae-dubai',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.ecrime.ae/',
    scopeSummary:
      'Dubai Police electronic crime reporting channel for cyber fraud, extortion, or fake entity claims tied to Dubai/UAE.',
    plainLanguageSummary:
      'Official Dubai cybercrime portal when the scammer, job recruiter, or account has a Dubai/UAE link.',
    limitations:
      'Applies where Dubai/UAE territorial jurisdiction is established; victims sitting in India must file with Indian police first.',
    recoveryDisclaimer: 'Subject to UAE jurisdiction; no recovery guarantee.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-ae-ecrime',
  },
  'auth-au-reportcyber': {
    id: 'auth-au-reportcyber',
    name: 'Australian Cyber Security Centre — ReportCyber',
    shortName: 'AU ReportCyber',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'AU',
    jurisdictionId: 'jur-au-acsc',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.cyber.gov.au/report',
    scopeSummary:
      'Australian cybercrime referral portal; carries a source-conflict flag on whether overseas non-residents should submit directly or via domestic police.',
    plainLanguageSummary:
      'Australian reporting portal — currently flagged for conflicting overseas-victim instructions. Check directly on cyber.gov.au/report.',
    limitations:
      'Conflicting source guidance on overseas direct submission; disputed procedural steps are withheld pending human verification.',
    recoveryDisclaimer: 'Conflicting source state — verify directly on cyber.gov.au/report.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-au-reportcyber',
  },
  'auth-ca-cafc': {
    id: 'auth-ca-cafc',
    name: 'Canadian Anti-Fraud Centre (CAFC)',
    shortName: 'Canada CAFC (Stale)',
    layer: CHANNEL_LAYERS.DESTINATION_COUNTRY_AUTHORITY,
    countryCode: 'CA',
    jurisdictionId: 'jur-ca-cafc',
    helplineNumber: null,
    onlinePortalUrl: 'https://antifraudcentre-centreantifraude.ca/',
    scopeSummary:
      'Canadian national fraud intake; cached procedural verification in this registry is stale and withheld.',
    plainLanguageSummary:
      'Canadian fraud portal — our stored verification is outdated. Open the official link directly to check current rules.',
    limitations: 'Verification record is stale (>90 days old); procedural details withheld until re-verified.',
    recoveryDisclaimer: 'Stale source state — confirm rules directly on official Canadian portal.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-ca-cafc-stale',
  },
  'auth-priv-bank-npci': {
    id: 'auth-priv-bank-npci',
    name: 'Your Issuing Bank Fraud Desk & NPCI UPI Dispute Mechanism',
    shortName: 'Bank Fraud Desk / NPCI UPI',
    layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'IN',
    jurisdictionId: 'jur-private-commercial',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.npci.org.in/',
    scopeSummary:
      'Use ONLY the official toll-free number printed on your physical debit/credit card or inside your official bank app to freeze cards/UPI, request chargeback, and record a Bank SRN.',
    plainLanguageSummary:
      'Call your own bank immediately using the number on the back of your card or official app. Never call phone numbers sent in suspicious SMS/WhatsApp messages.',
    limitations:
      'Private issuer process. Banks cannot subpoena foreign scammers or reverse authenticated crypto/wire transfers on demand; always pair with 1930.',
    recoveryDisclaimer: 'Chargebacks and liens depend on payment rail rules and funds remaining; never guaranteed.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
    ],
    sourceId: 'src-priv-npci-upi',
  },
  'auth-priv-paypal': {
    id: 'auth-priv-paypal',
    name: 'PayPal Resolution Center',
    shortName: 'PayPal Disputes',
    layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'US',
    jurisdictionId: 'jur-private-commercial',
    helplineNumber: null,
    onlinePortalUrl: 'https://www.paypal.com/disputes/',
    scopeSummary:
      'Report unauthorized PayPal activity or cross-border merchant non-delivery directly inside your logged-in PayPal Resolution Center.',
    plainLanguageSummary:
      'If paid through PayPal, open a dispute inside PayPal Resolution Center immediately (log in manually by typing paypal.com, never via email links).',
    limitations:
      'Private commercial Terms of Service dispute; personal/gift transfers are generally excluded from buyer protection.',
    recoveryDisclaimer: 'Subject to PayPal buyer/unauthorized policy eligibility; no guarantee.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
    ],
    sourceId: 'src-priv-paypal',
  },
  'auth-priv-whatsapp': {
    id: 'auth-priv-whatsapp',
    name: 'WhatsApp / Meta In-App Scam & Abuse Reporting',
    shortName: 'WhatsApp Report',
    layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'US',
    jurisdictionId: 'jur-private-commercial',
    helplineNumber: null,
    onlinePortalUrl: 'https://faq.whatsapp.com/1142502316896996',
    scopeSummary:
      'Report scam accounts, impersonation profiles, and blackmail threads in-app AFTER saving unedited screenshots/chat handles as evidence.',
    plainLanguageSummary:
      'Take screenshots of the profile, number, and chat BEFORE using "Report and Block" so you do not lose evidence for police.',
    limitations:
      'Platform moderation only (can suspend accounts; cannot recover money or disclose subscriber identities directly to citizens).',
    recoveryDisclaimer: 'Account moderation only; zero financial recovery authority.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: Object.values(INCIDENT_CATEGORIES),
    sourceId: 'src-priv-whatsapp',
  },
  'auth-priv-google': {
    id: 'auth-priv-google',
    name: 'Google Safe Browsing Phishing URL Report',
    shortName: 'Google Safe Browsing',
    layer: CHANNEL_LAYERS.PRIVATE_PROVIDER,
    countryCode: 'US',
    jurisdictionId: 'jur-private-commercial',
    helplineNumber: null,
    onlinePortalUrl: 'https://safebrowsing.google.com/safebrowsing/report_badware/?hl=en',
    scopeSummary:
      'Submit confirmed phishing/fake banking/fake government impersonation URLs to trigger browser safety warnings for other users.',
    plainLanguageSummary:
      'Report fake lookalike websites here so browsers warn others not to open them.',
    limitations:
      'Browser warning mechanism only; does not arrest scammers, refund transfers, or replace cybercrime.gov.in.',
    recoveryDisclaimer: 'Safety warning intake only; no investigative or recovery authority.',
    acceptsDirectOverseasVictimReports: true,
    relevantCategories: [
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sourceId: 'src-priv-google-phish',
  },
});

/**
 * @typedef {Object} EvidenceModel
 * @property {string} id
 * @property {string} label
 * @property {string} plainLanguageLabel
 * @property {string[]} categoryIds
 * @property {'MINIMISED_REFERENCE'|'METADATA_ONLY'|'UNREDACTED_LOCAL_OFFLINE'} sensitivityClass
 * @property {string} howToCaptureSafely
 * @property {string} neverIncludeWarning
 * @property {boolean} requiredForUrgentFreeze
 */
export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'ev-utr-masked',
    label: 'Transaction date/time, payment rail (UPI/SWIFT/Card), INR/foreign amount, and masked reference hint (last 4 digits of UTR/RRN)',
    plainLanguageLabel: 'When money moved, how much, and only the last 4 digits of the UTR/reference for your notes',
    categoryIds: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sensitivityClass: 'MINIMISED_REFERENCE',
    howToCaptureSafely:
      'Keep full bank statements safely offline for cybercrime.gov.in/your bank; record only masked last-4 hints and timestamps in browser notes.',
    neverIncludeWarning: 'NEVER type full 16-digit card numbers, CVVs, PINs, OTPs, or full bank account/IFSC strings here.',
    requiredForUrgentFreeze: true,
  },
  {
    id: 'ev-bank-ticket',
    label: 'Bank / Payment Issuer fraud ticket SRN and card/UPI block confirmation timestamp',
    plainLanguageLabel: 'Complaint number (SRN) and time you blocked your card or UPI with your bank',
    categoryIds: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sensitivityClass: 'MINIMISED_REFERENCE',
    howToCaptureSafely:
      'Note the date/time and masked ticket reference from your official bank SMS/email so you can prove timely reporting.',
    neverIncludeWarning: 'Do not enter netbanking passwords, mPINs, or verification OTPs.',
    requiredForUrgentFreeze: true,
  },
  {
    id: 'ev-caller-metadata',
    label: 'Caller ID / international prefix displayed, call date/time, duration, and telecom operator',
    plainLanguageLabel: 'Phone number prefix, date, and time of the scam call (even if it looked foreign)',
    categoryIds: [
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
    ],
    sensitivityClass: 'METADATA_ONLY',
    howToCaptureSafely:
      'Screenshot call logs directly on your device for Chakshu/cybercrime.gov.in; in this guide, note only date/time and prefix.',
    neverIncludeWarning: 'Do not paste personal phone numbers or family contact details into browser notes.',
    requiredForUrgentFreeze: false,
  },
  {
    id: 'ev-chat-platform-url',
    label: 'Unedited platform profile URL, handle/username, group link, and message timestamps saved BEFORE blocking',
    plainLanguageLabel: 'Screenshots and profile link/username of the scammer BEFORE blocking or deleting the chat',
    categoryIds: Object.values(INCIDENT_CATEGORIES),
    sensitivityClass: 'METADATA_ONLY',
    howToCaptureSafely:
      'Capture uncropped screenshots showing the profile handle/URL and timestamps locally before hitting Report & Block.',
    neverIncludeWarning: 'Do not upload screenshots or base64 image files into this browser workspace.',
    requiredForUrgentFreeze: false,
  },
  {
    id: 'ev-email-headers',
    label: 'Suspicious domain URL (defanged, e.g., hxxps://...) and raw email header timestamps',
    plainLanguageLabel: 'Fake website link (do not click again) or sender domain from scam emails',
    categoryIds: [
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.ACCOUNT_TAKEOVER_PHISHING,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sensitivityClass: 'METADATA_ONLY',
    howToCaptureSafely:
      'Copy domain names without clicking active phishing links; keep full `.eml` headers offline for cybercrime.gov.in or CERT-In.',
    neverIncludeWarning: 'Never paste session tokens, password-reset URLs with tokens, or login passwords.',
    requiredForUrgentFreeze: false,
  },
  {
    id: 'ev-foreign-entity-clue',
    label: 'Claimed overseas company name, country, remittance corridor, or wallet network (e.g., SWIFT/BTC/USDT-TRC20)',
    plainLanguageLabel: 'Which foreign country, company name, or crypto network they asked you to pay',
    categoryIds: [
      INCIDENT_CATEGORIES.FINANCIAL_PAYMENT_FRAUD,
      INCIDENT_CATEGORIES.INVESTMENT_JOB_TRADING_SCAM,
      INCIDENT_CATEGORIES.CROSS_BORDER_ECOMMERCE_FRAUD,
    ],
    sensitivityClass: 'METADATA_ONLY',
    howToCaptureSafely:
      'Record only the claimed entity name, country, and payment network to route destination reporting correctly.',
    neverIncludeWarning: 'Never store wallet seed phrases, private keys, or passport/Aadhaar numbers.',
    requiredForUrgentFreeze: false,
  },
  {
    id: 'ev-safety-threat-log',
    label: 'Coercion / blackmail demand log, threatening message timestamps, and safety check status',
    plainLanguageLabel: 'Date/time of threats or blackmail messages (for 112 / cybercrime.gov.in)',
    categoryIds: [
      INCIDENT_CATEGORIES.DIGITAL_ARREST_IMPERSONATION,
      INCIDENT_CATEGORIES.EXTORTION_BLACKMAIL_COERCION,
    ],
    sensitivityClass: 'UNREDACTED_LOCAL_OFFLINE',
    howToCaptureSafely:
      'Store sensitive screenshots offline in device-encrypted storage for police; keep only neutral timestamp entries in your chronology.',
    neverIncludeWarning: 'NEVER enter intimate details, personal phone numbers, or Aadhaar/PAN numbers.',
    requiredForUrgentFreeze: true,
  },
]);

export const SCAM_GLOSSARY = Object.freeze([
  {
    term: 'Digital Arrest Scam',
    plainMeaning:
      'A 100% fake scam where callers on WhatsApp/Skype pretend to be Police, CBI, ED, or Customs and order you not to leave camera view. Real Indian law enforcement NEVER arrests anyone over video call or demands verification transfers.',
  },
  {
    term: '1930 / CFCFRMS Lien',
    plainMeaning:
      'When you call 1930 quickly after fraud, banks along the domestic transfer chain can place a temporary hold ("lien") on remaining funds before criminals withdraw them. It is NOT a guaranteed refund.',
  },
  {
    term: 'Spoofed Caller ID (VoIP)',
    plainMeaning:
      'Scammers use internet calling software to make +1 (US), +44 (UK), +971 (UAE), or even Indian police numbers appear on your screen. The displayed prefix does NOT prove the caller is actually in that country.',
  },
  {
    term: 'MLAT & Letters Rogatory',
    plainMeaning:
      'Formal government-to-government legal requests sent by Indian investigating police through MHA / CBI (Interpol NCB New Delhi) to obtain evidence or freeze assets abroad. Citizens cannot file MLATs directly.',
  },
  {
    term: 'Mule Account',
    plainMeaning:
      'A domestic or foreign bank/UPI account used by scammers (often rented or stolen) as a stepping stone to move stolen money into cash or cryptocurrency.',
  },
  {
    term: 'Recovery Scammer',
    plainMeaning:
      'A fraudster posing as a "cyber hacker", "interpol agent", or "refund lawyer" who promises guaranteed fund recovery for a fee or asks for remote screen access. Never pay them.',
  },
]);

export const INITIAL_REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rev-ca-stale-2026',
    sourceId: 'src-ca-cafc-stale',
    type: REVIEW_QUEUE_TYPES.STALE_SOURCE,
    status: REVIEW_QUEUE_STATUS.PENDING,
    submittedByRole: 'system_freshness_monitor',
    submittedAt: '2026-12-01',
    summary:
      'Canadian Anti-Fraud Centre source verification is past 90-day freshness threshold and linkHealth is STALE_LINK.',
    canonicalRef: 'https://antifraudcentre-centreantifraude.ca/',
    rationale: '',
    auditHistory: [
      {
        at: '2026-12-01',
        actorRole: 'system_freshness_monitor',
        action: 'OPENED',
        note: 'Flagged stale source >90 days old during routine verification audit.',
      },
    ],
  },
  {
    id: 'rev-au-conflict-2026',
    sourceId: 'src-au-reportcyber',
    type: REVIEW_QUEUE_TYPES.CONFLICTING_SOURCE,
    status: REVIEW_QUEUE_STATUS.PENDING,
    submittedByRole: 'moderator',
    submittedAt: '2026-12-10',
    summary:
      'Conflicting guidance between src-au-reportcyber and src-au-residency-conflict on direct non-resident intake eligibility.',
    canonicalRef: 'https://www.cyber.gov.au/report',
    rationale: '',
    auditHistory: [
      {
        at: '2026-12-10',
        actorRole: 'moderator',
        action: 'OPENED',
        note: 'Detected mutual conflictsWith linkage; disputed eligibility note suppressed.',
      },
    ],
  },
]);
