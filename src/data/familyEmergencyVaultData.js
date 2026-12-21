/**
 * Indian Family Emergency Contact and Overseas Document Access Vault (#3961)
 *
 * Typed models, verified canonical official primary source registry, immutable version
 * histories, reviewer notes, stale/conflicting/unsupported fixtures, strict 3-layer
 * rule separation (Indian rules, destination-country rules, third-party provider policies),
 * and multilingual plain-language copy + glossary.
 *
 * GUARDRAILS:
 * - Zero fabricated contacts, phone numbers, personal emails, addresses, fees, or status claims.
 * - Informational & local preparedness guidance only: never claims to provide official legal
 *   advice, represent an embassy/government ministry, or complete any authority transaction.
 * - Never requests or stores passwords, OTPs, PINs, Aadhaar, PAN, raw passport numbers,
 *   financial credentials, or identity-document scans by default.
 */

export const SCHEMA_VERSION = '1.0.0';
export const DEFAULT_REFERENCE_DATE = '2026-12-20';
export const DEFAULT_STALE_AFTER_DAYS = 90;
export const HIGH_IMPACT_STALE_AFTER_DAYS = 60;
export const EXPIRING_SOON_WINDOW_DAYS = 14;
export const DEFAULT_RETENTION_DAYS = 30;
export const ALLOWED_RETENTION_DAYS = Object.freeze([7, 30, 90]);
export const MAX_NOTE_LENGTH = 500;
export const MAX_LABEL_LENGTH = 100;
export const MAX_HINT_LENGTH = 180;
export const MAX_ITEMS_PER_LIST = 10;
export const MAX_ACCESS_LOGS = 60;

export const SHARE_EXPIRY_PRESETS = Object.freeze([
  { hours: 24, label: '24 hours' },
  { hours: 72, label: '3 days' },
  { hours: 168, label: '7 days' },
]);

export const RULE_LAYERS = Object.freeze({
  INDIAN_AUTHORITY: 'INDIAN_AUTHORITY',
  DESTINATION_GOVERNMENT: 'DESTINATION_GOVERNMENT',
  THIRD_PARTY_PROVIDER: 'THIRD_PARTY_PROVIDER',
});

export const EMERGENCY_CATEGORIES = Object.freeze({
  CONSULAR_DISTRESS_PASSPORT: 'CONSULAR_DISTRESS_PASSPORT',
  LABOUR_MIGRATION_INSURANCE: 'LABOUR_MIGRATION_INSURANCE',
  TRAVEL_ENTRY_IMMIGRATION: 'TRAVEL_ENTRY_IMMIGRATION',
  STUDY_EXCHANGE_EMERGENCY: 'STUDY_EXCHANGE_EMERGENCY',
  DOCUMENT_LOCATION_ATTESTATION: 'DOCUMENT_LOCATION_ATTESTATION',
});

export const CONTACT_CHANNELS = Object.freeze({
  FAMILY_CALL_HINT: 'FAMILY_CALL_HINT',
  ENCRYPTED_MESSENGER_GROUP: 'ENCRYPTED_MESSENGER_GROUP',
  IN_PERSON_TRUSTEE: 'IN_PERSON_TRUSTEE',
  EMPLOYER_HR_DESK: 'EMPLOYER_HR_DESK',
  UNIVERSITY_INTERNATIONAL_DESK: 'UNIVERSITY_INTERNATIONAL_DESK',
});

export const POLICY_TYPES = Object.freeze({
  PBBY_OVERSEAS_INSURANCE: 'PBBY_OVERSEAS_INSURANCE',
  TRAVEL_MEDICAL_INSURANCE: 'TRAVEL_MEDICAL_INSURANCE',
  STUDENT_HEALTH_COVER: 'STUDENT_HEALTH_COVER',
  EMPLOYER_GROUP_COVER: 'EMPLOYER_GROUP_COVER',
});

export const DOCUMENT_HINT_CATEGORIES = Object.freeze({
  PASSPORT_BOOKLET_HINT: 'PASSPORT_BOOKLET_HINT',
  VISA_OR_RESIDENCE_PERMIT_HINT: 'VISA_OR_RESIDENCE_PERMIT_HINT',
  EMPLOYMENT_CONTRACT_HINT: 'EMPLOYMENT_CONTRACT_HINT',
  INSURANCE_POLICY_COPY_HINT: 'INSURANCE_POLICY_COPY_HINT',
  APOSTILLED_CERTIFICATES_HINT: 'APOSTILLED_CERTIFICATES_HINT',
  DIGILOCKER_OR_SEALED_FOLDER_HINT: 'DIGILOCKER_OR_SEALED_FOLDER_HINT',
});

export const SHARE_SCOPES = Object.freeze({
  MISSIONS_AND_RULES: 'MISSIONS_AND_RULES',
  EMERGENCY_CONTACTS: 'EMERGENCY_CONTACTS',
  POLICY_REFERENCES: 'POLICY_REFERENCES',
  DOCUMENT_HINTS: 'DOCUMENT_HINTS',
  READINESS_CHECKLIST: 'READINESS_CHECKLIST',
});

export const ACCESS_LOG_ACTIONS = Object.freeze({
  CONSENT_GRANTED: 'CONSENT_GRANTED',
  VAULT_ENCRYPTED_SAVE: 'VAULT_ENCRYPTED_SAVE',
  VAULT_UNLOCKED: 'VAULT_UNLOCKED',
  VAULT_LOCKED: 'VAULT_LOCKED',
  SHARE_GRANT_CREATED: 'SHARE_GRANT_CREATED',
  SHARE_GRANT_ACCESSED: 'SHARE_GRANT_ACCESSED',
  SHARE_GRANT_REVOKED: 'SHARE_GRANT_REVOKED',
  VAULT_EXPORTED: 'VAULT_EXPORTED',
  VAULT_DELETED: 'VAULT_DELETED',
  CONSENT_WITHDRAWN: 'CONSENT_WITHDRAWN',
  EXPIRY_AUTO_PURGE: 'EXPIRY_AUTO_PURGE',
});

export const IMPACT_LEVELS = Object.freeze({
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
});

export const REVIEWER_STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  PENDING_HUMAN_REVIEW: 'PENDING_HUMAN_REVIEW',
  REVIEWED_APPROVED: 'REVIEWED_APPROVED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
  REJECTED: 'REJECTED',
  SUPERSEDED: 'SUPERSEDED',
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

export const COUNTRY_SUPPORT_STATUS = Object.freeze({
  SUPPORTED: 'SUPPORTED',
  PARTIAL: 'PARTIAL',
  UNSUPPORTED: 'UNSUPPORTED',
  UNKNOWN: 'UNKNOWN',
});

export const LANGUAGE_SUPPORT_STATUS = Object.freeze({
  SUPPORTED: 'SUPPORTED',
  LIMITED_REVIEW_PENDING: 'LIMITED_REVIEW_PENDING',
  UNSUPPORTED: 'UNSUPPORTED',
});

export const TRANSLATION_PROVENANCE_STATUS = Object.freeze({
  REVIEWED: 'REVIEWED',
  MACHINE_TRANSLATED_NEEDS_REVIEW: 'MACHINE_TRANSLATED_NEEDS_REVIEW',
  SOURCE_FALLBACK: 'SOURCE_FALLBACK',
  MISSING: 'MISSING',
});

export const CONSENT_STATUS = Object.freeze({
  NOT_GRANTED: 'NOT_GRANTED',
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const SHARE_GRANT_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  EXPIRED: 'EXPIRED',
  REVOKED: 'REVOKED',
});

export const WORKFLOW_STATES = Object.freeze({
  READY: 'READY',
  LOCKED: 'LOCKED',
  OFFLINE_CACHED: 'OFFLINE_CACHED',
  UNSUPPORTED_COUNTRY: 'UNSUPPORTED_COUNTRY',
  UNSUPPORTED_LANGUAGE: 'UNSUPPORTED_LANGUAGE',
  CONFLICTING_SOURCES: 'CONFLICTING_SOURCES',
  STALE_CONTENT: 'STALE_CONTENT',
  EMPTY: 'EMPTY',
  ERROR: 'ERROR',
});

export const REVIEW_QUEUE_TYPES = Object.freeze({
  STALE_SOURCE: 'STALE_SOURCE',
  CONFLICTING_SOURCE: 'CONFLICTING_SOURCE',
  BROKEN_LINK: 'BROKEN_LINK',
  CORRECTION_REPORT: 'CORRECTION_REPORT',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  CHANGES_REQUESTED: 'CHANGES_REQUESTED',
});

export const AUTHORITATIVE_BOUNDARY_NOTICE =
  'Informational Preparedness Tool Only: Civic Help Setu is NOT an Indian Embassy, Consulate, Ministry of External Affairs office, or legal representative. It does NOT provide official legal advice and CANNOT file consular cases, issue Emergency Certificates, or complete any authority transaction.';

export const PRIVACY_MINIMISATION_NOTICE =
  'Zero-Credential & No-Scan Vault Defaults: Never enter passwords, OTPs, banking PINs, CVVs, Aadhaar, PAN, raw passport numbers, raw phone numbers, emails, or identity-document scans. Record only minimized contact hints, policy reference labels, and physical/digital document-location hints. Local encryption uses AES-256-GCM (Web Crypto) and passphrases are never persisted.';

/**
 * @typedef {Object} CountryModel
 * @property {string} code
 * @property {string} name
 * @property {Record<string, string>} nativeNames
 * @property {string} regionGroup
 * @property {boolean} ecrRequiredCountry
 * @property {'SUPPORTED'|'PARTIAL'|'UNSUPPORTED'|'UNKNOWN'} supportStatus
 * @property {string[]} supportedCategories
 * @property {string} missionGuidance
 * @property {string} portalDisclaimer
 */

/** @type {Record<string, CountryModel>} */
export const COUNTRY_MODELS = Object.freeze({
  AE: {
    code: 'AE',
    name: 'United Arab Emirates (UAE)',
    nativeNames: {
      en: 'United Arab Emirates (UAE)',
      hi: 'संयुक्त अरब अमीरात (UAE)',
      bn: 'সংযুক্ত আরব আমিরাত (UAE)',
      ta: 'ஐக்கிய அரபு அமீரகம் (UAE)',
      te: 'యునైటెడ్ అరబ్ ఎమిరేట్స్ (UAE)',
    },
    regionGroup: 'Gulf / ECR Corridor',
    ecrRequiredCountry: true,
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    supportedCategories: [
      EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
      EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
      EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
      EMERGENCY_CATEGORIES.DOCUMENT_LOCATION_ATTESTATION,
    ],
    missionGuidance:
      'Indian Embassy (Abu Dhabi) & Consulate General (Dubai) are listed via official MEA / MADAD directories; verify mission links directly before travel.',
    portalDisclaimer:
      'UAE residency, entry permits, and mainland labour contracts are governed solely by UAE federal authorities (ICP & MOHRE); Indian exit clearance & PBBY apply via MEA eMigrate.',
  },
  GB: {
    code: 'GB',
    name: 'United Kingdom (UK)',
    nativeNames: {
      en: 'United Kingdom (UK)',
      hi: 'यूनाइटेड किंगडम (UK)',
      bn: 'যুক্তরাজ্য (UK)',
      ta: 'ஐக்கிய இராச்சியம் (UK)',
      te: 'యునైటెడ్ కింగ్‌డమ్ (UK)',
    },
    regionGroup: 'Europe / Non-ECR',
    ecrRequiredCountry: false,
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    supportedCategories: [
      EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
      EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
      EMERGENCY_CATEGORIES.STUDY_EXCHANGE_EMERGENCY,
      EMERGENCY_CATEGORIES.DOCUMENT_LOCATION_ATTESTATION,
    ],
    missionGuidance:
      'High Commission of India (London) & Consulates (Birmingham, Edinburgh) are linked through official MEA & MADAD channels.',
    portalDisclaimer:
      'UK eVisa digital status, BRP transition rules, and immigration compliance are governed solely by UKVI (Home Office).',
  },
  DE: {
    code: 'DE',
    name: 'Germany',
    nativeNames: {
      en: 'Germany',
      hi: 'जर्मनी',
      bn: 'জার্মানি',
      ta: 'ஜெர்மனி',
      te: 'జర్మనీ',
    },
    regionGroup: 'EU / Schengen',
    ecrRequiredCountry: false,
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    supportedCategories: [
      EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
      EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
      EMERGENCY_CATEGORIES.STUDY_EXCHANGE_EMERGENCY,
      EMERGENCY_CATEGORIES.DOCUMENT_LOCATION_ATTESTATION,
    ],
    missionGuidance:
      'Embassy of India (Berlin) and Consulates (Frankfurt, Munich, Hamburg) are referenced via official MEA / MADAD directories.',
    portalDisclaimer:
      'German residence permits, blocked accounts, and visa matters are governed solely by Auswärtiges Amt and local Ausländerbehörde offices.',
  },
  SG: {
    code: 'SG',
    name: 'Singapore',
    nativeNames: {
      en: 'Singapore',
      hi: 'सिंगापुर',
      bn: 'সিঙ্গাপুর',
      ta: 'சிங்கப்பூர்',
      te: 'సింగపూర్',
    },
    regionGroup: 'Southeast Asia',
    ecrRequiredCountry: false,
    supportStatus: COUNTRY_SUPPORT_STATUS.SUPPORTED,
    supportedCategories: [
      EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
      EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
      EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
    ],
    missionGuidance:
      'High Commission of India (Singapore) emergency consular assistance is indexed on MEA MADAD.',
    portalDisclaimer:
      'Singapore Work Passes (MOM) and entry clearances (ICA) are sovereign Singapore government decisions.',
  },
  SA: {
    code: 'SA',
    name: 'Saudi Arabia (Verification Alert Corridor)',
    nativeNames: {
      en: 'Saudi Arabia (Verification Alert Corridor)',
      hi: 'सऊदी अरब (सत्यापन चेतावनी गलियारा)',
      bn: 'সৌদি আরব (যাচাইকরণ সতর্কতা করিডোর)',
      ta: 'சவுதி அரேபியா (சரிபார்ப்பு எச்சரிக்கை)',
      te: 'సౌదీ అరేబియా (ధృవీకరణ హెచ్చరిక)',
    },
    regionGroup: 'Gulf / ECR Corridor',
    ecrRequiredCountry: true,
    supportStatus: COUNTRY_SUPPORT_STATUS.PARTIAL,
    supportedCategories: [
      EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
      EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
    ],
    missionGuidance:
      'Indian Mission links via MEA / MADAD remain active; destination Saudi labour/attestation fixtures contain stale or conflicting citations under review.',
    portalDisclaimer:
      'Verification alert corridor: destination citations with stale dates or conflicting rules are automatically withheld until human review completes.',
  },
  XX: {
    code: 'XX',
    name: 'Unsupported / Unmapped Destination',
    nativeNames: {
      en: 'Unsupported / Unmapped Destination',
      hi: 'असमर्थित / असूचीबद्ध गंतव्य देश',
      bn: 'অসমর্থিত / অনির্ধারিত গন্তব্য দেশ',
      ta: 'ஆதரிக்கப்படாத / பட்டியலிடப்படாத நாடு',
      te: 'మద్దతు లేని గమ్యస్థాన దేశం',
    },
    regionGroup: 'Unmapped',
    ecrRequiredCountry: false,
    supportStatus: COUNTRY_SUPPORT_STATUS.UNSUPPORTED,
    supportedCategories: [],
    missionGuidance:
      'No mapped destination rules for this selection; consult official MEA Indian Missions directory and MADAD directly.',
    portalDisclaimer:
      'Destination-country source records are unavailable for this selection. Only Indian MEA baseline guidance is displayed.',
  },
});

/**
 * @typedef {Object} LanguageModel
 * @property {string} code
 * @property {string} name
 * @property {string} nativeName
 * @property {string} script
 * @property {'ltr'|'rtl'} direction
 * @property {'SUPPORTED'|'LIMITED_REVIEW_PENDING'|'UNSUPPORTED'} supportStatus
 * @property {'REVIEWED'|'MACHINE_TRANSLATED_NEEDS_REVIEW'|'SOURCE_FALLBACK'|'MISSING'} defaultTranslationStatus
 * @property {string[]} fallbackChain
 * @property {string} reviewNote
 */

/** @type {Record<string, LanguageModel>} */
export const LANGUAGE_MODELS = Object.freeze({
  en: {
    code: 'en',
    name: 'English',
    nativeName: 'English',
    script: 'Latin',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.SUPPORTED,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.REVIEWED,
    fallbackChain: [],
    reviewNote: 'Primary reviewed baseline language matching official MEA English portals.',
  },
  hi: {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.SUPPORTED,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.REVIEWED,
    fallbackChain: ['en'],
    reviewNote: 'Human-reviewed translation preserving statutory terms (MADAD, PBBY, Emergency Certificate, Apostille).',
  },
  bn: {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.SUPPORTED,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.REVIEWED,
    fallbackChain: ['en'],
    reviewNote: 'Human-reviewed Bengali translation keeping official legal terms clear.',
  },
  ta: {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.SUPPORTED,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.REVIEWED,
    fallbackChain: ['en'],
    reviewNote: 'Human-reviewed Tamil translation keeping statutory terms intact.',
  },
  te: {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.LIMITED_REVIEW_PENDING,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
    fallbackChain: ['en'],
    reviewNote: 'Machine-assisted draft pending human legal-terminology review; verify emergency obligations against English primary sources.',
  },
  fr: {
    code: 'fr',
    name: 'French',
    nativeName: 'Français',
    script: 'Latin',
    direction: 'ltr',
    supportStatus: LANGUAGE_SUPPORT_STATUS.UNSUPPORTED,
    defaultTranslationStatus: TRANSLATION_PROVENANCE_STATUS.SOURCE_FALLBACK,
    fallbackChain: ['en'],
    reviewNote: 'Unsupported interface language; deterministically falls back to reviewed English with explicit disclosure.',
  },
});

/**
 * @typedef {Object} AuthorityModel
 * @property {string} id
 * @property {string} name
 * @property {'INDIAN_AUTHORITY'|'DESTINATION_GOVERNMENT'|'THIRD_PARTY_PROVIDER'} layer
 * @property {string} jurisdictionCode
 * @property {string} officialRole
 * @property {string} canonicalUrl
 * @property {string} scopeDescription
 * @property {string} boundaryNotice
 */

/** @type {Record<string, AuthorityModel>} */
export const AUTHORITY_MODELS = Object.freeze({
  'auth-in-mea-madad': {
    id: 'auth-in-mea-madad',
    name: 'MEA — MADAD Consular Grievance & Assistance Portal',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    jurisdictionCode: 'IN',
    officialRole: 'Indian Embassy / Consulate distress tracking, family grievance escalation, and mission referral',
    canonicalUrl: 'https://madad.gov.in/',
    scopeDescription: 'Official Ministry of External Affairs (India) portal for consular assistance and family support abroad.',
    boundaryNotice: 'Official Government of India portal; file consular assistance requests directly on madad.gov.in.',
  },
  'auth-in-mea-missions': {
    id: 'auth-in-mea-missions',
    name: 'Ministry of External Affairs (India) — Official Missions & CPV Directory',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    jurisdictionCode: 'IN',
    officialRole: 'Official index of Indian Embassies, High Commissions, and Consulates General abroad',
    canonicalUrl: 'https://www.mea.gov.in',
    scopeDescription: 'Canonical Indian government entry point for verified mission directories and consular advisories.',
    boundaryNotice: 'Never trust unverified social-media helpline numbers; verify mission URLs via mea.gov.in.',
  },
  'auth-in-mea-passport': {
    id: 'auth-in-mea-passport',
    name: 'MEA — Passport Seva (Lost Passport & Emergency Certificate)',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    jurisdictionCode: 'IN',
    officialRole: 'Passport re-issue, police-report guidance for lost passports, and Emergency Certificate (EC) rules',
    canonicalUrl: 'https://www.passportindia.gov.in/',
    scopeDescription: 'Official Indian passport authority rules under Passports Act, 1967.',
    boundaryNotice: 'Civic Help Setu never collects passport scans or processes passport applications.',
  },
  'auth-in-mea-emigrate': {
    id: 'auth-in-mea-emigrate',
    name: 'MEA — eMigrate & Pravasi Bharatiya Bima Yojana (PBBY)',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    jurisdictionCode: 'IN',
    officialRole: 'ECR clearance, registered recruitment agent verification, and mandatory PBBY insurance framework',
    canonicalUrl: 'https://emigrate.gov.in/',
    scopeDescription: 'Official Protector of Emigrants portal covering worker protection and mandatory PBBY cover.',
    boundaryNotice: 'Official Government of India emigration clearance authority.',
  },
  'auth-in-mea-apostille': {
    id: 'auth-in-mea-apostille',
    name: 'MEA — CPV Division (Apostille & Attestation)',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    jurisdictionCode: 'IN',
    officialRole: 'Apostille (Hague Convention 1961) and MEA attestation for emergency/civil records abroad',
    canonicalUrl: 'https://www.mea.gov.in/apostille.htm',
    scopeDescription: 'Official Indian document legalisation guidance prior to foreign mission presentation.',
    boundaryNotice: 'Official Government of India document attestation guidance.',
  },
  'auth-ae-icp': {
    id: 'auth-ae-icp',
    name: 'UAE Federal Authority for Identity, Citizenship, Customs & Port Security (ICP)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'AE',
    officialRole: 'UAE entry permit, residency status, and lost-document border reporting rules',
    canonicalUrl: 'https://icp.gov.ae/en/',
    scopeDescription: 'Sovereign UAE immigration authority.',
    boundaryNotice: 'Foreign government authority; verify status directly via icp.gov.ae.',
  },
  'auth-ae-mohre': {
    id: 'auth-ae-mohre',
    name: 'UAE Ministry of Human Resources and Emiratisation (MOHRE)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'AE',
    officialRole: 'UAE labour contract disputes, unpaid wages, and passport-retention prohibition',
    canonicalUrl: 'https://www.mohre.gov.ae/en/home.aspx',
    scopeDescription: 'Sovereign UAE employment authority.',
    boundaryNotice: 'Foreign labour ministry; employer passport retention is governed by local UAE law.',
  },
  'auth-gb-ukvi': {
    id: 'auth-gb-ukvi',
    name: 'UK Home Office — UK Visas and Immigration (UKVI)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'GB',
    officialRole: 'UK digital eVisa share-code access, replacement BRP/eVisa recovery, and visa condition rules',
    canonicalUrl: 'https://www.gov.uk/browse/visas-immigration',
    scopeDescription: 'Sovereign UK immigration authority.',
    boundaryNotice: 'Foreign government authority; never share UKVI account passwords—use official view-and-prove channels.',
  },
  'auth-de-aa': {
    id: 'auth-de-aa',
    name: 'German Federal Foreign Office (Auswärtiges Amt) & Make it in Germany',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'DE',
    officialRole: 'German national visa, lost passport/residence-permit re-entry, and statutory registration rules',
    canonicalUrl: 'https://www.auswaertiges-amt.de/en',
    scopeDescription: 'Sovereign German federal guidance portal.',
    boundaryNotice: 'Foreign government authority; emergency replacement visas require local German authority confirmation.',
  },
  'auth-sg-mom': {
    id: 'auth-sg-mom',
    name: 'Singapore Ministry of Manpower (MOM)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'SG',
    officialRole: 'Singapore Work Pass validity, medical insurance mandate, and pass replacement rules',
    canonicalUrl: 'https://www.mom.gov.sg/',
    scopeDescription: 'Sovereign Singapore manpower authority.',
    boundaryNotice: 'Foreign government authority; check pass status directly on mom.gov.sg.',
  },
  'auth-sg-ica': {
    id: 'auth-sg-ica',
    name: 'Singapore Immigration & Checkpoints Authority (ICA)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'SG',
    officialRole: 'Singapore border clearance, lost passport exit endorsement, and visit pass extension rules',
    canonicalUrl: 'https://www.ica.gov.sg/',
    scopeDescription: 'Sovereign Singapore immigration authority.',
    boundaryNotice: 'Foreign immigration authority.',
  },
  'auth-sa-mofa': {
    id: 'auth-sa-mofa',
    name: 'Saudi Ministry of Foreign Affairs (MOFA)',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'SA',
    officialRole: 'Saudi visa and consular document rules (flagged for freshness review)',
    canonicalUrl: 'https://www.mofa.gov.sa/en/Pages/default.aspx',
    scopeDescription: 'Sovereign Saudi government portal.',
    boundaryNotice: 'Foreign government authority; verify latest notices directly on mofa.gov.sa.',
  },
  'auth-sa-qiwa': {
    id: 'auth-sa-qiwa',
    name: 'Saudi Qiwa Digital Labour Platform',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    jurisdictionCode: 'SA',
    officialRole: 'Saudi digital employment contract and exit/re-entry rule verification',
    canonicalUrl: 'https://www.qiwa.sa/en',
    scopeDescription: 'Sovereign Saudi labour portal.',
    boundaryNotice: 'Foreign labour platform; conflicting local rules are withheld pending human review.',
  },
  'auth-tp-vfs': {
    id: 'auth-tp-vfs',
    name: 'Outsourced Consular / Visa Logistics Centre (VFS Global)',
    layer: RULE_LAYERS.THIRD_PARTY_PROVIDER,
    jurisdictionCode: 'ALL',
    officialRole: 'Commercial appointment booking, biometric intake, and courier handling where contracted',
    canonicalUrl: 'https://www.vfsglobal.com/',
    scopeDescription: 'Third-party commercial processor ONLY; never exercises consular or emergency sovereign power.',
    boundaryNotice: 'Third-party service provider policy: courier/SMS/lounge charges are commercial add-ons and do NOT expedite sovereign emergency decisions.',
  },
  'auth-tp-bls': {
    id: 'auth-tp-bls',
    name: 'Outsourced Passport / Attestation Intake Operator (BLS International)',
    layer: RULE_LAYERS.THIRD_PARTY_PROVIDER,
    jurisdictionCode: 'ALL',
    officialRole: 'Commercial passport/attestation intake logistics where contracted by missions',
    canonicalUrl: 'https://www.blsindia-international.com/',
    scopeDescription: 'Third-party commercial intake provider ONLY.',
    boundaryNotice: 'Third-party provider policies govern logistics fees only; emergency certificates and distressed citizen rescue are handled solely by Indian Missions/MEA.',
  },
});

/**
 * @typedef {Object} SourceModel
 */

/** @type {Record<string, SourceModel>} */
export const SOURCE_MODELS = Object.freeze({
  'src-in-mea-madad': {
    id: 'src-in-mea-madad',
    title: 'MEA MADAD — Consular Distress, Family Escalation & Mission Reference Guide',
    issuingAuthorityId: 'auth-in-mea-madad',
    jurisdictionCode: 'IN',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    category: EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://madad.gov.in/',
    effectiveDate: '2026-06-01',
    lastCheckedAt: '2026-12-12',
    lastVerifiedAt: '2026-12-12',
    expiresAt: '2027-06-01',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-01-15',
        lastCheckedAt: '2026-06-15',
        lastVerifiedAt: '2026-06-15',
        reviewerStatus: REVIEWER_STATUSES.SUPERSEDED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'MEA-CPV-MADAD-2026-01',
        changeSummary: 'Initial verified MADAD consular registration and family-tracking guidance.',
        supersededBy: '1.1.0',
        supersedes: null,
      },
      {
        version: '1.1.0',
        effectiveDate: '2026-06-01',
        lastCheckedAt: '2026-12-12',
        lastVerifiedAt: '2026-12-12',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'MEA-CPV-MADAD-2026-06',
        changeSummary: 'Confirmed family grievance logging flow and mission-direct escalation guidance.',
        supersededBy: null,
        supersedes: '1.0.0',
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-12',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified madad.gov.in portal flow; no phone numbers hardcoded outside official portal.',
      },
    ],
    conflictsWith: [],
  },

  'src-in-passport-emergency': {
    id: 'src-in-passport-emergency',
    title: 'MEA Passport Seva — Lost Passport Police Report & Emergency Certificate Rules',
    issuingAuthorityId: 'auth-in-mea-passport',
    jurisdictionCode: 'IN',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    category: EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.passportindia.gov.in/',
    effectiveDate: '2026-05-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-05-01',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-05-01',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'MEA-PSP-EC-2026',
        changeSummary: 'Verified lost-passport police report prerequisite and Emergency Certificate (EC) one-way return scope.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-10',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Confirmed users should keep location hints of notarised copies rather than storing raw passport scans in browser storage.',
      },
    ],
    conflictsWith: [],
  },

  'src-in-emigrate-pbby': {
    id: 'src-in-emigrate-pbby',
    title: 'MEA eMigrate — Pravasi Bharatiya Bima Yojana (PBBY) & PoE Worker Protection',
    issuingAuthorityId: 'auth-in-mea-emigrate',
    jurisdictionCode: 'IN',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    category: EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://emigrate.gov.in/',
    effectiveDate: '2026-08-15',
    lastCheckedAt: '2026-12-08',
    lastVerifiedAt: '2026-12-08',
    expiresAt: '2027-08-15',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.2.0',
    versionHistory: [
      {
        version: '1.1.0',
        effectiveDate: '2026-02-01',
        lastCheckedAt: '2026-06-01',
        lastVerifiedAt: '2026-06-01',
        reviewerStatus: REVIEWER_STATUSES.SUPERSEDED,
        reviewerRole: 'policy_moderator',
        circularRef: 'POE-PBBY-2026-02',
        changeSummary: 'Verified mandatory PBBY insurance before eMigrate ECR clearance.',
        supersededBy: '1.2.0',
        supersedes: null,
      },
      {
        version: '1.2.0',
        effectiveDate: '2026-08-15',
        lastCheckedAt: '2026-12-08',
        lastVerifiedAt: '2026-12-08',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'POE-PBBY-2026-08',
        changeSummary: 'Added family beneficiary awareness note for PBBY policy reference handoff.',
        supersededBy: null,
        supersedes: '1.1.0',
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-08',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified PBBY reference guidance; policy numbers should be stored only as masked hints.',
      },
    ],
    conflictsWith: [],
  },

  'src-in-mea-apostille': {
    id: 'src-in-mea-apostille',
    title: 'MEA CPV Division — Apostille & Attestation Verification for Family Records',
    issuingAuthorityId: 'auth-in-mea-apostille',
    jurisdictionCode: 'IN',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    category: EMERGENCY_CATEGORIES.DOCUMENT_LOCATION_ATTESTATION,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    canonicalUrl: 'https://www.mea.gov.in/apostille.htm',
    effectiveDate: '2026-04-01',
    lastCheckedAt: '2026-12-05',
    lastVerifiedAt: '2026-12-05',
    expiresAt: '2027-04-01',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-04-01',
        lastCheckedAt: '2026-12-05',
        lastVerifiedAt: '2026-12-05',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'MEA-APOST-2026',
        changeSummary: 'Verified Hague Apostille vs Non-Hague Embassy attestation guidance for family-held certificates.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-05',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Confirmed State pre-authentication requirement.',
      },
    ],
    conflictsWith: [],
  },

  'src-ae-icp-mohre': {
    id: 'src-ae-icp-mohre',
    title: 'UAE ICP & MOHRE — Residency Status, Lost Passport Exit & Custody Rules',
    issuingAuthorityId: 'auth-ae-mohre',
    jurisdictionCode: 'AE',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.mohre.gov.ae/en/home.aspx',
    effectiveDate: '2026-09-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-09-01',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-09-01',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'UAE-MOHRE-ICP-2026',
        changeSummary: 'Verified UAE MOHRE labour complaint channel and ICP digital residency status checks.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-10',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified official MOHRE & ICP portals.',
      },
    ],
    conflictsWith: [],
  },

  'src-gb-ukvi-evisa': {
    id: 'src-gb-ukvi-evisa',
    title: 'UKVI Digital eVisa Recovery & Share-Code Access Rules',
    issuingAuthorityId: 'auth-gb-ukvi',
    jurisdictionCode: 'GB',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.gov.uk/browse/visas-immigration',
    effectiveDate: '2026-07-15',
    lastCheckedAt: '2026-12-11',
    lastVerifiedAt: '2026-12-11',
    expiresAt: '2027-07-15',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-07-15',
        lastCheckedAt: '2026-12-11',
        lastVerifiedAt: '2026-12-11',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'UKVI-EVISA-2026',
        changeSummary: 'Verified UKVI digital account update guidance when passport is lost or replaced.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-11',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified UKVI eVisa portal notice; never store UKVI login passwords in vault.',
      },
    ],
    conflictsWith: [],
  },

  'src-de-aa-residence': {
    id: 'src-de-aa-residence',
    title: 'German Federal Foreign Office — Lost Residence Title & Re-entry Guidance',
    issuingAuthorityId: 'auth-de-aa',
    jurisdictionCode: 'DE',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    canonicalUrl: 'https://www.auswaertiges-amt.de/en',
    effectiveDate: '2026-05-15',
    lastCheckedAt: '2026-12-09',
    lastVerifiedAt: '2026-12-09',
    expiresAt: '2027-05-15',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-05-15',
        lastCheckedAt: '2026-12-09',
        lastVerifiedAt: '2026-12-09',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'DE-AA-REENTRY-2026',
        changeSummary: 'Verified police report + German mission re-entry notice when residence card is lost abroad.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-09',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified Auswärtiges Amt official link.',
      },
    ],
    conflictsWith: [],
  },

  'src-sg-mom-ica': {
    id: 'src-sg-mom-ica',
    title: 'Singapore MOM & ICA — Work Pass Replacement & Lost Passport Exit Clearance',
    issuingAuthorityId: 'auth-sg-mom',
    jurisdictionCode: 'SG',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.TRAVEL_ENTRY_IMMIGRATION,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    canonicalUrl: 'https://www.mom.gov.sg/',
    effectiveDate: '2026-06-20',
    lastCheckedAt: '2026-12-07',
    lastVerifiedAt: '2026-12-07',
    expiresAt: '2027-06-20',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-06-20',
        lastCheckedAt: '2026-12-07',
        lastVerifiedAt: '2026-12-07',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'SG-MOM-ICA-2026',
        changeSummary: 'Verified Singapore MOM pass replacement & ICA endorsement sequence.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-07',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified MOM and ICA official portals.',
      },
    ],
    conflictsWith: [],
  },

  // Intentional STALE + STALE_LINK fixture for SA corridor verification testing
  'src-sa-stale-mofa': {
    id: 'src-sa-stale-mofa',
    title: 'Saudi MOFA — Consular Attestation & Exit/Re-entry Verification (Stale Fixture)',
    issuingAuthorityId: 'auth-sa-mofa',
    jurisdictionCode: 'SA',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.mofa.gov.sa/en/Pages/default.aspx',
    effectiveDate: '2025-11-01',
    lastCheckedAt: '2026-05-01',
    lastVerifiedAt: '2026-05-01',
    expiresAt: '2026-09-30',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.STALE_LINK,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2025-11-01',
        lastCheckedAt: '2026-05-01',
        lastVerifiedAt: '2026-05-01',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'SA-MOFA-LEGACY-2025',
        changeSummary: 'Legacy attestation & visa verification baseline (now past expiry and stale threshold).',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-05-01',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Fixture intentionally aged beyond expiry/stale window to enforce automatic suppression.',
      },
    ],
    conflictsWith: [],
  },

  // Intentional CONFLICTING_SOURCES fixtures for SA corridor verification testing
  'src-sa-conflict-qiwa-a': {
    id: 'src-sa-conflict-qiwa-a',
    title: 'Saudi Qiwa — Digital Contract Exit Consent Window (Notice A)',
    issuingAuthorityId: 'auth-sa-qiwa',
    jurisdictionCode: 'SA',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.qiwa.sa/en',
    effectiveDate: '2026-10-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-01',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
    version: '1.1.0',
    versionHistory: [
      {
        version: '1.1.0',
        effectiveDate: '2026-10-01',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
        reviewerRole: 'policy_moderator',
        circularRef: 'SA-QIWA-NOTICE-A',
        changeSummary: 'Notice A cites 60-day notice period for contract transfer.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'policy_moderator',
        reviewedAt: '2026-12-10',
        decision: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
        note: 'Conflicts with Notice B regarding exit/re-entry notification window; suppressed until resolved.',
      },
    ],
    conflictsWith: ['src-sa-conflict-qiwa-b'],
  },

  'src-sa-conflict-qiwa-b': {
    id: 'src-sa-conflict-qiwa-b',
    title: 'Saudi Qiwa — Emergency Final Exit Procedure (Notice B)',
    issuingAuthorityId: 'auth-sa-qiwa',
    jurisdictionCode: 'SA',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    category: EMERGENCY_CATEGORIES.LABOUR_MIGRATION_INSURANCE,
    impactLevel: IMPACT_LEVELS.HIGH,
    canonicalUrl: 'https://www.qiwa.sa/en',
    effectiveDate: '2026-11-15',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-06-01',
    staleAfterDays: HIGH_IMPACT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
    version: '1.2.0',
    versionHistory: [
      {
        version: '1.2.0',
        effectiveDate: '2026-11-15',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
        reviewerRole: 'policy_moderator',
        circularRef: 'SA-QIWA-NOTICE-B',
        changeSummary: 'Notice B cites updated digital exemption route during unresolved wage disputes.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'policy_moderator',
        reviewedAt: '2026-12-10',
        decision: REVIEWER_STATUSES.PENDING_HUMAN_REVIEW,
        note: 'Pending consular legal review against Notice A.',
      },
    ],
    conflictsWith: ['src-sa-conflict-qiwa-a'],
  },

  // Third-Party Provider Policies (strictly separated)
  'src-tp-vfs-commercial': {
    id: 'src-tp-vfs-commercial',
    title: 'VFS Global — Outsourced Consular/Passport Intake Logistics vs Sovereign Help',
    issuingAuthorityId: 'auth-tp-vfs',
    jurisdictionCode: 'ALL',
    layer: RULE_LAYERS.THIRD_PARTY_PROVIDER,
    category: EMERGENCY_CATEGORIES.CONSULAR_DISTRESS_PASSPORT,
    impactLevel: IMPACT_LEVELS.MEDIUM,
    canonicalUrl: 'https://www.vfsglobal.com/',
    effectiveDate: '2026-07-01',
    lastCheckedAt: '2026-12-10',
    lastVerifiedAt: '2026-12-10',
    expiresAt: '2027-07-01',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-07-01',
        lastCheckedAt: '2026-12-10',
        lastVerifiedAt: '2026-12-10',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'TP-VFS-BOUNDARY-2026',
        changeSummary: 'Confirmed commercial intake centres do not issue emergency travel documents or replace Indian Missions.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-10',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified third-party commercial boundary disclaimer.',
      },
    ],
    conflictsWith: [],
  },

  'src-tp-bls-intake': {
    id: 'src-tp-bls-intake',
    title: 'BLS International — Optional Logistics & Courier Intake Policy',
    issuingAuthorityId: 'auth-tp-bls',
    jurisdictionCode: 'ALL',
    layer: RULE_LAYERS.THIRD_PARTY_PROVIDER,
    category: EMERGENCY_CATEGORIES.DOCUMENT_LOCATION_ATTESTATION,
    impactLevel: IMPACT_LEVELS.LOW,
    canonicalUrl: 'https://www.blsindia-international.com/',
    effectiveDate: '2026-07-01',
    lastCheckedAt: '2026-12-06',
    lastVerifiedAt: '2026-12-06',
    expiresAt: '2027-07-01',
    staleAfterDays: DEFAULT_STALE_AFTER_DAYS,
    linkHealth: LINK_HEALTH_STATUS.LIVE,
    reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
    version: '1.0.0',
    versionHistory: [
      {
        version: '1.0.0',
        effectiveDate: '2026-07-01',
        lastCheckedAt: '2026-12-06',
        lastVerifiedAt: '2026-12-06',
        reviewerStatus: REVIEWER_STATUSES.REVIEWED_APPROVED,
        reviewerRole: 'consular_reviewer',
        circularRef: 'TP-BLS-BOUNDARY-2026',
        changeSummary: 'Separated commercial courier/SMS intake policies from MEA statutory fees and consular emergency relief.',
        supersededBy: null,
        supersedes: null,
      },
    ],
    reviewerNotes: [
      {
        authorRole: 'consular_reviewer',
        reviewedAt: '2026-12-06',
        decision: REVIEWER_STATUSES.REVIEWED_APPROVED,
        note: 'Verified third-party commercial intake separation.',
      },
    ],
    conflictsWith: [],
  },
});

export const VAULT_RULE_ITEMS = Object.freeze([
  {
    id: 'rule-in-madad-family-access',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    countryCodes: ['ALL'],
    sourceId: 'src-in-mea-madad',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'MADAD Consular Assistance Portal',
    translations: {
      en: {
        title: 'Register or escalate Indian family consular distress on MADAD',
        explanation:
          'If an Indian national abroad faces detention, medical emergency, or lost contact, trusted family members can reference the official MEA MADAD portal and mission directory rather than unverified agents.',
        actionableText:
          'Keep your trusted family briefed on the official MADAD portal (madad.gov.in) and Indian Mission links via mea.gov.in — never share your passport scan or banking password openly.',
        transliteration: 'MADAD Consular Assistance Portal — official Indian Mission escalation.',
      },
      hi: {
        title: 'MADAD पोर्टल पर भारतीय परिवार की कांसुलर सहायता दर्ज करें',
        explanation:
          'विदेश में किसी भारतीय नागरिक के लिए आपात स्थिति (चिकित्सा, हिरासत या संपर्क टूटने) में परिवार के सदस्य अपुष्ट एजेंटों के बजाय आधिकारिक MEA MADAD पोर्टल और भारतीय दूतावास निर्देशिका का उपयोग करें।',
        actionableText:
          'परिवार के साथ आधिकारिक MADAD पोर्टल (madad.gov.in) और mea.gov.in की जानकारी साझा रखें — पासपोर्ट स्कैन या बैंकिंग पासवर्ड कभी खुले में न रखें।',
        transliteration: 'MADAD portal par Bhartiya parivar ki consular sahayata darj karein.',
      },
      bn: {
        title: 'MADAD পোর্টালে ভারতীয় পরিবারের কনস্যুলার সহায়তা নথিভুক্ত করুন',
        explanation:
          'বিদেশে কোনো ভারতীয় নাগরিক জরুরি সংকটে পড়লে যাচাইবিহীন এজেন্টের পরিবর্তে সরকারি MEA MADAD পোর্টাল ও ভারতীয় দূতাবাস ডিরেক্টরি ব্যবহার করুন।',
        actionableText:
          'বিশ্বস্ত পরিবারের কাছে সরকারি MADAD পোর্টাল (madad.gov.in) এবং mea.gov.in-এর লিঙ্ক রাখুন — পাসপোর্ট স্ক্যান বা ব্যাংক পাসওয়ার্ড সংরক্ষণ করবেন না।',
        transliteration: 'MADAD portale Bharatiya paribarer consular sahayata nothibhukta korun.',
      },
      ta: {
        title: 'MADAD தளத்தில் இந்திய குடும்ப தூதரக உதவி கோரிக்கையைப் பதிவு செய்யவும்',
        explanation:
          'வெளிநாட்டில் உள்ள இந்திய குடிமகனுக்கு அவசர நிலை ஏற்பட்டால் நம்பத்தகுந்த குடும்பத்தினர் அதிகாரப்பூர்வ MEA MADAD தளம் மற்றும் இந்திய தூதரக பட்டியலைப் பயன்படுத்த வேண்டும்.',
        actionableText:
          'அதிகாரப்பூர்வ MADAD தளம் (madad.gov.in) மற்றும் mea.gov.in இணைப்பைக் குடும்பத்திடம் பகிரவும் — கடவுச்சீட்டு நகல் அல்லது வங்கி கடவுச்சொல்லை சேமிக்காதீர்கள்.',
        transliteration: 'MADAD thalathil Indian kudumba thoodharaga udhavi pathivu seiyavum.',
      },
      te: {
        title: 'MADAD పోర్టల్‌లో భారతీయ కుటుంబ కాన్సులర్ సహాయాన్ని నమోదు చేయండి',
        explanation:
          'విదేశాల్లో అత్యవసర పరిస్థితి ఏర్పడితే కుటుంబ సభ్యులు అనధికార ఏజెంట్లకు బదులుగా అధికారిక MEA MADAD పోర్టల్ మరియు భారతీయ రాయబార కార్యాలయ లింక్‌లను ఉపయోగించాలి.',
        actionableText:
          'కుటుంబ సభ్యులతో అధికారిక MADAD పోర్టల్ (madad.gov.in) వివరాలను పంచుకోండి — పాస్‌పోర్ట్ స్కాన్ లేదా బ్యాంక్ పాస్‌వర్డ్ నిల్వ చేయకండి.',
        transliteration: 'MADAD portallo Bharatiya kutumba consular sahayam.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-in-lost-passport-ec',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    countryCodes: ['ALL'],
    sourceId: 'src-in-passport-emergency',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'Emergency Certificate (EC) & Police Report',
    translations: {
      en: {
        title: 'Lost passport abroad: document-location hints & Emergency Certificate (EC)',
        explanation:
          'If a passport is lost abroad, local police reporting and Indian Mission verification are required for passport re-issue or a one-way Emergency Certificate (EC). Store only where copies are kept (e.g. DigiLocker or sealed family folder) rather than raw passport scans in browser storage.',
        actionableText:
          'Record a physical or DigiLocker document-location hint for your family so they can guide verification quickly without exposing raw passport numbers or image scans.',
        transliteration: 'Emergency Certificate (EC) aur Police Report — bina raw scan ke location hint rakhein.',
      },
      hi: {
        title: 'विदेश में पासपोर्ट गुम होने पर दस्तावेज़-स्थान संकेत और Emergency Certificate (EC)',
        explanation:
          'पासपोर्ट गुम होने पर स्थानीय पुलिस रिपोर्ट और भारतीय मिशन सत्यापन के बाद पासपोर्ट री-इश्यू या एक-तरफा Emergency Certificate (EC) जारी होता है। ब्राउज़र में स्कैन के बजाय केवल कॉपी कहाँ रखी है इसका संकेत सहेजें।',
        actionableText:
          'परिवार के लिए केवल भौतिक फोल्डर या DigiLocker में कॉपी की स्थिति का संकेत सहेजें, मूल पासपोर्ट नंबर या स्कैन नहीं।',
        transliteration: 'Videsh mein passport gum hone par document-location hint aur Emergency Certificate (EC).',
      },
      bn: {
        title: 'বিদেশে পাসপোর্ট হারালে নথির অবস্থান-ইঙ্গিত ও Emergency Certificate (EC)',
        explanation:
          'পাসপোর্ট হারালে স্থানীয় পুলিশ রিপোর্ট ও ভারতীয় মিশনের যাচাইয়ের মাধ্যমে পাসপোর্ট পুনঃপ্রদান বা Emergency Certificate (EC) দেওয়া হয়। ব্রাউজারে স্ক্যান না রেখে কেবল কপি কোথায় আছে তার ইঙ্গিত রাখুন।',
        actionableText:
          'পরিবারের জন্য নথির অবস্থান-ইঙ্গিত সংরক্ষণ করুন; কাঁচা পাসপোর্ট নম্বর বা স্ক্যান নয়।',
        transliteration: 'Bideshe passport harale nothir abasthan-ingit o Emergency Certificate (EC).',
      },
      ta: {
        title: 'வெளிநாட்டில் கடவுச்சீட்டு தொலைந்தால் ஆவண இருப்பிடக் குறிப்பு மற்றும் Emergency Certificate (EC)',
        explanation:
          'கடவுச்சீட்டு தொலைந்தால் உள்ளூர் காவல் அறிக்கை மற்றும் இந்திய தூதரக சரிபார்ப்பு மூலம் Emergency Certificate (EC) வழங்கப்படும். நகல்களின் இருப்பிடக் குறிப்பை மட்டும் சேமிக்கவும்.',
        actionableText:
          'குடும்பத்திற்கு ஆவண இருப்பிடக் குறிப்பை மட்டும் பகிரவும்; நேரடி கடவுச்சீட்டு எண் அல்லது ஸ்கேன் படங்களைச் சேமிக்காதீர்கள்.',
        transliteration: 'Emergency Certificate (EC) matrum Police Report — aavana iruppidak kurippu.',
      },
      te: {
        title: 'విదేశాల్లో పాస్‌పోర్ట్ పోయినప్పుడు డాక్యుమెంట్ స్థాన సూచన మరియు Emergency Certificate (EC)',
        explanation:
          'పాస్‌పోర్ట్ పోయినట్లయితే స్థానిక పోలీసు నివేదిక మరియు భారతీయ మిషన్ ధృవీకరణ ద్వారా Emergency Certificate (EC) జారీ అవుతుంది.',
        actionableText:
          'కుటుంబం కోసం కాపీ ఎక్కడ ఉందో సూచన మాత్రమే నమోదు చేయండి; పాస్‌పోర్ట్ స్కాన్ వద్దు.',
        transliteration: 'Emergency Certificate (EC) mariyu document location hint.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-in-pbby-insurance-hint',
    layer: RULE_LAYERS.INDIAN_AUTHORITY,
    countryCodes: ['AE', 'SA', 'ALL'],
    sourceId: 'src-in-emigrate-pbby',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'Pravasi Bharatiya Bima Yojana (PBBY)',
    translations: {
      en: {
        title: 'Share Pravasi Bharatiya Bima Yojana (PBBY) & insurance policy references safely',
        explanation:
          'ECR workers travelling for overseas employment require mandatory PBBY insurance before eMigrate clearance. Keeping the insurer name, masked policy reference hint, and claims link helps family initiate emergency medical or repatriation claims.',
        actionableText:
          'Save insurer name + masked policy reference hint (e.g., ending digits) and where the certificate PDF is stored — never store bank account numbers, IFSC codes, or login passwords.',
        transliteration: 'Pravasi Bharatiya Bima Yojana (PBBY) policy reference hint surakshit rakhein.',
      },
      hi: {
        title: 'Pravasi Bharatiya Bima Yojana (PBBY) और बीमा पॉलिसी संदर्भ सुरक्षित रूप से साझा करें',
        explanation:
          'विदेश में काम करने वाले ECR श्रमिकों के लिए eMigrate से पहले PBBY बीमा अनिवार्य है। बीमा कंपनी का नाम और मास्क्ड पॉलिसी संदर्भ परिवार को आपात चिकित्सा या क्लेम में मदद करता है।',
        actionableText:
          'केवल बीमा प्रदाता, मास्क्ड पॉलिसी संकेत और कॉपी का स्थान दर्ज करें — बैंक खाता, IFSC या लॉगिन पासवर्ड कभी न सहेजें।',
        transliteration: 'PBBY aur bima policy sandarbh surakshit roop se sajha karein.',
      },
      bn: {
        title: 'Pravasi Bharatiya Bima Yojana (PBBY) ও বীমা পলিসির রেফারেন্স নিরাপদে সংরক্ষণ করুন',
        explanation:
          'বিদেশে কর্মসংস্থানের জন্য ECR কর্মীদের eMigrate-এর আগে PBBY বীমা বাধ্যতামূলক। বীমাকারীর নাম ও মাস্কড পলিসি ইঙ্গিত পরিবারকে জরুরি দাবিতে সহায়তা করে।',
        actionableText:
          'শুধুমাত্র বীমা সংস্থা ও মাস্কড পলিসি ইঙ্গিত রাখুন — ব্যাংক অ্যাকাউন্ট বা পাসওয়ার্ড নয়।',
        transliteration: 'PBBY o bima policy reference nirapode sangrokkhon korun.',
      },
      ta: {
        title: 'Pravasi Bharatiya Bima Yojana (PBBY) மற்றும் காப்பீட்டுக் குறிப்பைப் பாதுகாப்பாகப் பகிரவும்',
        explanation:
          'ECR தொழிலாளர்களுக்கு eMigrate அனுமதிக்கு முன் PBBY காப்பீடு கட்டாயமாகும். காப்பீட்டு நிறுவனம் மற்றும் மறைக்கப்பட்ட பாலிசி குறிப்பு குடும்பத்திற்கு அவசர உதவிக்கு பயன்படும்.',
        actionableText:
          'காப்பீட்டு நிறுவனப் பெயர் மற்றும் பாலிசி இருப்பிடக் குறிப்பை மட்டும் சேமிக்கவும்; வங்கி விவரங்கள் அல்லது கடவுச்சொல் வேண்டாம்.',
        transliteration: 'PBBY matrum kaappeettu kurippu paadhugaappaaga pagiravum.',
      },
      te: {
        title: 'Pravasi Bharatiya Bima Yojana (PBBY) బీమా పాలసీ సూచనలను సురక్షితంగా భద్రపరచండి',
        explanation:
          'ECR కార్మికులకు eMigrate క్లియరెన్స్‌కు ముందు PBBY బీమా తప్పనిసరి. పాలసీ సంస్థ పేరు మరియు సూచన కుటుంబ సభ్యులకు సహాయపడుతుంది.',
        actionableText:
          'బీమా సంస్థ పేరు మరియు మాస్క్ చేసిన సూచన మాత్రమే నమోదు చేయండి; బ్యాంక్ వివరాలు వద్దు.',
        transliteration: 'PBBY policy reference hint.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-ae-mohre-icp-custody',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['AE'],
    sourceId: 'src-ae-icp-mohre',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'UAE MOHRE & ICP Residency Verification',
    translations: {
      en: {
        title: 'UAE Destination Rule: Employer passport retention & MOHRE/ICP verification',
        explanation:
          'In the UAE, official employment records live with MOHRE and entry/residency permits with ICP. Trusted family should know where your attested contract copy hint is stored and check official UAE portals directly.',
        actionableText:
          'Keep your UAE employment contract location hint separated from Indian MEA MADAD contacts so family knows which authority handles labour vs consular help.',
        transliteration: 'UAE MOHRE aur ICP residency status — Indian MADAD se alag rakhein.',
      },
      hi: {
        title: 'UAE गंतव्य नियम: नियोक्ता पासपोर्ट नियम एवं MOHRE/ICP सत्यापन',
        explanation:
          'UAE में रोजगार अनुबंध MOHRE और वीज़ा/रेजिडेंसी स्थिति ICP के पास होती है। परिवार को यह स्पष्ट जानकारी होनी चाहिए कि श्रम शिकायत MOHRE में और कांसुलर मदद MEA MADAD में होती है।',
        actionableText:
          'UAE अनुबंध प्रति का स्थान संकेत भारतीय MADAD विवरण से अलग रखें ताकि आपात स्थिति में सही पोर्टल चुना जा सके।',
        transliteration: 'UAE MOHRE evam ICP satyapan niyam.',
      },
      bn: {
        title: 'UAE গন্তব্য নিয়ম: MOHRE শ্রম চুক্তি ও ICP রেসিডেন্সি যাচাই',
        explanation:
          'UAE-তে শ্রম চুক্তি MOHRE এবং ভিসা/রেসিডেন্সি তথ্য ICP দ্বারা পরিচালিত হয়। জরুরি প্রয়োজনে ভারতীয় MADAD ও UAE পোর্টাল আলাদা রাখুন।',
        actionableText:
          'UAE চুক্তির নথির অবস্থান-ইঙ্গিত আলাদাভাবে সংরক্ষণ করুন।',
        transliteration: 'UAE MOHRE o ICP niyam.',
      },
      ta: {
        title: 'UAE நாட்டு விதி: MOHRE ஒப்பந்தம் மற்றும் ICP வதிவிட சரிபார்ப்பு',
        explanation:
          'UAE-இல் வேலை ஒப்பந்தங்கள் MOHRE கீழும் நுழைவு/வதிவிட அனுமதிகள் ICP கீழும் வருகின்றன. இந்திய MADAD உதவியிலிருந்து இதைத் தனித்து அறியவும்.',
        actionableText:
          'UAE ஒப்பந்த நகலின் இருப்பிடக் குறிப்பைத் தனித்த அடையாளத்துடன் சேமிக்கவும்.',
        transliteration: 'UAE MOHRE matrum ICP vidhi.',
      },
      te: {
        title: 'UAE నియమం: MOHRE ఒప్పందం మరియు ICP నివాస స్థితి ధృవీకరణ',
        explanation:
          'UAE లో ఉపాధి ఒప్పందాలు MOHRE మరియు వీసా స్థితి ICP పరిధిలోకి వస్తాయి.',
        actionableText:
          'UAE కాంట్రాక్ట్ స్థాన సూచనను భారతీయ MADAD వివరాల నుండి వేరుగా ఉంచండి.',
        transliteration: 'UAE MOHRE mariyu ICP.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-gb-ukvi-evisa-recovery',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['GB'],
    sourceId: 'src-gb-ukvi-evisa',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'UKVI Digital eVisa',
    translations: {
      en: {
        title: 'UK Destination Rule: Digital eVisa recovery without storing account passwords',
        explanation:
          'UK immigration status is tied to your UKVI digital eVisa account. If a passport is lost in the UK, you must update your identity document in your UKVI account after obtaining a replacement Indian passport/EC.',
        actionableText:
          'Record only a hint for where your UKVI recovery contact or BRP reference archive is kept — NEVER store UKVI passwords or OTP codes in this vault.',
        transliteration: 'UKVI digital eVisa — password bina recovery hint rakhein.',
      },
      hi: {
        title: 'UK गंतव्य नियम: बिना पासवर्ड सहेजे डिजिटल eVisa रिकवरी संकेत',
        explanation:
          'UK में आव्रजन स्थिति आपके UKVI डिजिटल eVisa खाते से जुड़ी है। पासपोर्ट गुम होने पर नया पासपोर्ट मिलने के बाद UKVI खाते में विवरण अपडेट करना होता है।',
        actionableText:
          'केवल सहायक दस्तावेज़-स्थान का संकेत सहेजें — इस वॉल्ट में कभी UKVI पासवर्ड या OTP न लिखें।',
        transliteration: 'UKVI digital eVisa recovery sanket.',
      },
      bn: {
        title: 'UK গন্তব্য নিয়ম: পাসওয়ার্ড ছাড়াই ডিজিটাল eVisa পুনরুদ্ধার',
        explanation:
          'UK ইমিগ্রেশন স্ট্যাটাস UKVI ডিজিটাল eVisa অ্যাকাউন্টের সাথে যুক্ত। পাসপোর্ট হারালে প্রতিস্থাপনের পর UKVI-তে আপডেট করতে হয়।',
        actionableText:
          'কেবল নথির অবস্থান-ইঙ্গিত রাখুন — কখনো UKVI পাসওয়ার্ড বা OTP সংরক্ষণ করবেন না।',
        transliteration: 'UKVI digital eVisa punoruddhar.',
      },
      ta: {
        title: 'UK நாட்டு விதி: கடவுச்சொல் சேமிக்காமல் டிஜிட்டல் eVisa மீட்பு',
        explanation:
          'UK குடியேற்ற நிலை UKVI டிஜிட்டல் eVisa கணக்குடன் இணைக்கப்பட்டுள்ளது. கடவுச்சீட்டு தொலைந்தால் புதிய ஆவணத்தை UKVI கணக்கில் புதுப்பிக்க வேண்டும்.',
        actionableText:
          'ஆவண இருப்பிடக் குறிப்பை மட்டும் சேமிக்கவும் — UKVI கடவுச்சொல் அல்லது OTP-ஐ சேமிக்காதீர்கள்.',
        transliteration: 'UKVI digital eVisa meetpu.',
      },
      te: {
        title: 'UK నియమం: పాస్‌వర్డ్ లేకుండా డిజిటల్ eVisa రికవరీ సూచన',
        explanation:
          'UK వలస స్థితి UKVI డిజిటల్ eVisa ఖాతాతో అనుసంధానించబడి ఉంటుంది.',
        actionableText:
          'డాక్యుమెంట్ స్థాన సూచన మాత్రమే సేవ్ చేయండి; UKVI పాస్‌వర్డ్ వద్దు.',
        transliteration: 'UKVI eVisa recovery hint.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-de-aa-residence-loss',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['DE'],
    sourceId: 'src-de-aa-residence',
    impactLevel: IMPACT_LEVELS.MEDIUM,
    legalTermPreserved: 'Aufenthaltstitel / Auswärtiges Amt',
    translations: {
      en: {
        title: 'Germany Destination Rule: Lost Aufenthaltstitel & police report trail',
        explanation:
          'If a passport or German residence card (Aufenthaltstitel) is lost during travel, both a local police report and Ausländerbehörde / German Mission confirmation are required before re-entry.',
        actionableText:
          'Document where scanned-safe physical copies (not stored here) and university/employer international desk details are kept.',
        transliteration: 'Germany Aufenthaltstitel aur police report trail.',
      },
      hi: {
        title: 'जर्मनी गंतव्य नियम: Aufenthaltstitel गुम होने पर पुलिस रिपोर्ट और मिशन सहायता',
        explanation:
          'यात्रा के दौरान पासपोर्ट या जर्मन निवास कार्ड (Aufenthaltstitel) खो जाने पर पुनः प्रवेश हेतु स्थानीय पुलिस रिपोर्ट और संबंधित जर्मन प्राधिकरण की पुष्टि आवश्यक होती है।',
        actionableText:
          'परिवार के लिए सुरक्षित कॉपी के स्थान और नियोक्ता/विश्वविद्यालय अंतरराष्ट्रीय डेस्क का संकेत रखें।',
        transliteration: 'Germany Aufenthaltstitel aur police report.',
      },
      bn: {
        title: 'জার্মানি গন্তব্য নিয়ম: Aufenthaltstitel হারালে পুলিশ রিপোর্ট প্রক্রিয়া',
        explanation:
          'পাসপোর্ট বা জার্মান রেসিডেন্স কার্ড (Aufenthaltstitel) হারালে স্থানীয় পুলিশ রিপোর্ট ও সংশ্লিষ্ট জার্মান কর্তৃপক্ষের যাচাই প্রয়োজন হয়।',
        actionableText:
          'নিরাপদ কপির অবস্থান-ইঙ্গিত ও বিশ্ববিদ্যালয়/নিয়োগকর্তার ডেস্ক তথ্য লিখে রাখুন।',
        transliteration: 'Germany Aufenthaltstitel police report.',
      },
      ta: {
        title: 'ஜெர்மனி நாட்டு விதி: Aufenthaltstitel தொலைந்தால் காவல் அறிக்கை',
        explanation:
          'கடவுச்சீட்டு அல்லது ஜெர்மன் வதிவிட அட்டை (Aufenthaltstitel) தொலைந்தால் உள்ளூர் காவல் அறிக்கை மற்றும் ஜெர்மன் அதிகார உறுதிப்படுத்தல் தேவை.',
        actionableText:
          'பாதுகாப்பான நகலின் இருப்பிடக் குறிப்பைக் குடும்பத்திற்காகப் பதிவு செய்யவும்.',
        transliteration: 'Germany Aufenthaltstitel police report.',
      },
      te: {
        title: 'జర్మనీ నియమం: Aufenthaltstitel పోయినప్పుడు పోలీసు నివేదిక',
        explanation:
          'పాస్‌పోర్ట్ లేదా జర్మన్ నివాస కార్డు పోయినప్పుడు స్థానిక పోలీసు నివేదిక అవసరం.',
        actionableText:
          'భద్రమైన కాపీ స్థాన సూచనను నమోదు చేయండి.',
        transliteration: 'Germany Aufenthaltstitel.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-sg-mom-ica-exit',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['SG'],
    sourceId: 'src-sg-mom-ica',
    impactLevel: IMPACT_LEVELS.MEDIUM,
    legalTermPreserved: 'MOM Work Pass & ICA Endorsement',
    translations: {
      en: {
        title: 'Singapore Destination Rule: MOM Work Pass & ICA lost-passport endorsement',
        explanation:
          'After replacing a lost passport via the Indian High Commission in Singapore, MOM work pass records and ICA entry/exit endorsements must be updated on official Singapore portals.',
        actionableText:
          'Keep your employer HR emergency desk hint and MOM pass copy location hint accessible to your family.',
        transliteration: 'Singapore MOM Work Pass aur ICA endorsement.',
      },
      hi: {
        title: 'सिंगापुर गंतव्य नियम: MOM वर्क पास और ICA एंडोर्समेंट अपडेट',
        explanation:
          'सिंगापुर में नया पासपोर्ट या EC जारी होने के बाद MOM वर्क पास रिकॉर्ड और ICA प्रविष्टि/निकास अनुमोदन को आधिकारिक सिंगापुर पोर्टल पर अपडेट कराना होता है।',
        actionableText:
          'परिवार के लिए नियोक्ता HR डेस्क और वर्क पास कॉपी के स्थान का संकेत दर्ज रखें।',
        transliteration: 'Singapore MOM Work Pass aur ICA endorsement.',
      },
      bn: {
        title: 'সিঙ্গাপুর গন্তব্য নিয়ম: MOM ওয়ার্ক পাস ও ICA এন্ডোর্সমেন্ট',
        explanation:
          'নতুন পাসপোর্ট পাওয়ার পর সিঙ্গাপুরের MOM ওয়ার্ক পাস এবং ICA নথি সরকারি পোর্টালে হালনাগাদ করতে হয়।',
        actionableText:
          'নিয়োগকর্তার HR ডেস্ক ও পাস কপির অবস্থান-ইঙ্গিত সংরক্ষণ করুন।',
        transliteration: 'Singapore MOM Work Pass o ICA.',
      },
      ta: {
        title: 'சிங்கப்பூர் நாட்டு விதி: MOM பணி அனுமதி மற்றும் ICA ஒப்புதல்',
        explanation:
          'புதிய கடவுச்சீட்டு பெற்ற பிறகு சிங்கப்பூர் MOM பணி அனுமதி மற்றும் ICA பதிவுகளை அதிகாரப்பூர்வ தளத்தில் புதுப்பிக்க வேண்டும்.',
        actionableText:
          'நிறுவன HR பிரிவு மற்றும் நகல் இருப்பிடக் குறிப்பைப் பதிவு செய்யவும்.',
        transliteration: 'Singapore MOM Work Pass matrum ICA.',
      },
      te: {
        title: 'సింగపూర్ నియమం: MOM వర్క్ పాస్ మరియు ICA అప్‌డేట్',
        explanation:
          'కొత్త పాస్‌పోర్ట్ తర్వాత MOM మరియు ICA రికార్డులను అప్‌డేట్ చేయాలి.',
        actionableText:
          'HR డెస్క్ మరియు డాక్యుమెంట్ స్థాన సూచనను సేవ్ చేయండి.',
        transliteration: 'Singapore MOM mariyu ICA.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-sa-stale-mofa',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['SA'],
    sourceId: 'src-sa-stale-mofa',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'Saudi MOFA Consular Attestation',
    translations: {
      en: {
        title: 'Saudi Destination Rule (Stale Citation Fixture): MOFA exit/attestation steps',
        explanation:
          'This Saudi destination citation has exceeded its freshness window and link health check. Actionable instructions are suppressed until re-verified.',
        actionableText: 'Verify directly on mofa.gov.sa before relying on legacy timelines.',
        transliteration: 'Saudi MOFA stale citation — verify directly on mofa.gov.sa.',
      },
      hi: {
        title: 'सऊदी गंतव्य नियम (पुरानी प्रविष्टि): MOFA निकास एवं सत्यापन',
        explanation:
          'इस सऊदी स्रोत की सत्यापन तिथि समाप्त हो चुकी है। मानव समीक्षा पूरी होने तक कार्रवाई योग्य मार्गदर्शन रोका गया है।',
        actionableText: 'कृपया सीधे mofa.gov.sa पर नवीनतम नियम जांचें।',
        transliteration: 'Saudi MOFA purani pravashti — mofa.gov.sa dekhein.',
      },
      bn: {
        title: 'সৌদি গন্তব্য নিয়ম (মেয়াদোত্তীর্ণ নমুনা): MOFA প্রত্যয়ন',
        explanation:
          'এই সৌদি উৎসের যাচাইয়ের সময়সীমা শেষ হয়েছে। মানব পর্যালোচনা না হওয়া পর্যন্ত নির্দেশনা স্থগিত রাখা হয়েছে।',
        actionableText: 'সরাসরি mofa.gov.sa-তে যাচাই করুন।',
        transliteration: 'Saudi MOFA meyaduttirno.',
      },
      ta: {
        title: 'சவுதி நாட்டு விதி (காலாவதியான சான்று): MOFA சான்றொப்பம்',
        explanation:
          'இந்த சவுதி ஆதாரத்தின் சரிபார்ப்பு காலம் முடிந்துவிட்டது. மனித மறுஆய்வு வரை செயல் வழிகாட்டுதல் நிறுத்தப்பட்டுள்ளது.',
        actionableText: 'mofa.gov.sa தளத்தில் நேரடியாகச் சரிபார்க்கவும்.',
        transliteration: 'Saudi MOFA kaalaavadhi.',
      },
      te: {
        title: 'సౌదీ నియమం (కాలం చెల్లిన సమాచారం): MOFA ధృవీకరణ',
        explanation:
          'ఈ సౌదీ ఆధారం గడువు ముగిసింది. తదుపరి సమీక్ష వరకు చర్య సూచనలు నిలిపివేయబడ్డాయి.',
        actionableText: 'mofa.gov.sa లో నేరుగా సరిచూడండి.',
        transliteration: 'Saudi MOFA stale.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-sa-conflict-qiwa',
    layer: RULE_LAYERS.DESTINATION_GOVERNMENT,
    countryCodes: ['SA'],
    sourceId: 'src-sa-conflict-qiwa-a',
    impactLevel: IMPACT_LEVELS.HIGH,
    legalTermPreserved: 'Saudi Qiwa Digital Contract',
    translations: {
      en: {
        title: 'Saudi Destination Rule (Conflicting Sources): Qiwa exit consent notice',
        explanation:
          'Two Saudi Qiwa guidance notices report conflicting exit-notification periods. Conflicting rules are explicitly flagged and withheld until reconciled.',
        actionableText: 'Consult qiwa.sa and MEA MADAD directly; do not rely on unverified intermediaries.',
        transliteration: 'Saudi Qiwa conflicting notices — verify directly.',
      },
      hi: {
        title: 'सऊदी गंतव्य नियम (परस्पर विरोधी स्रोत): Qiwa निकास सहमति सूचना',
        explanation:
          'Qiwa के दो संदर्भों में निकास सूचना अवधि पर परस्पर विरोधाभास है। समाधान होने तक कार्रवाई योग्य सलाह रोकी गई है।',
        actionableText: 'सीधे qiwa.sa और MEA MADAD पर पुष्टि करें।',
        transliteration: 'Saudi Qiwa virodhi srot.',
      },
      bn: {
        title: 'সৌদি গন্তব্য নিয়ম (পরস্পরবিরোধী উৎস): Qiwa প্রস্থান বিজ্ঞপ্তি',
        explanation:
          'Qiwa-এর দুটি বিজ্ঞপ্তিতে প্রস্থান সময়সীমা নিয়ে অসঙ্গতি রয়েছে। পর্যালোচনা শেষ না হওয়া পর্যন্ত নির্দেশনা স্থগিত।',
        actionableText: 'সরাসরি qiwa.sa এবং MEA MADAD যাচাই করুন।',
        transliteration: 'Saudi Qiwa conflict.',
      },
      ta: {
        title: 'சவுதி நாட்டு விதி (முரண்படும் ஆதாரங்கள்): Qiwa வெளியேற்ற அறிவிப்பு',
        explanation:
          'இரண்டு Qiwa அறிவிப்புகளில் முரண்பாடு உள்ளது. மனித சரிபார்ப்பு முடியும் வரை செயல் வழிகாட்டுதல் நிறுத்தப்பட்டுள்ளது.',
        actionableText: 'qiwa.sa மற்றும் MEA MADAD-இல் நேரடியாகச் சரிபார்க்கவும்.',
        transliteration: 'Saudi Qiwa muranpaadu.',
      },
      te: {
        title: 'సౌదీ నియమం (విరుద్ధ ఆధారాలు): Qiwa నోటీసు',
        explanation:
          'రెండు Qiwa నోటీసుల మధ్య విభేదాలు ఉన్నాయి. సమీక్ష పూర్తయ్యే వరకు సూచనలు నిలిపివేయబడ్డాయి.',
        actionableText: 'qiwa.sa మరియు MADAD లో చూడండి.',
        transliteration: 'Saudi Qiwa conflict.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
  {
    id: 'rule-tp-commercial-boundary',
    layer: RULE_LAYERS.THIRD_PARTY_PROVIDER,
    countryCodes: ['ALL'],
    sourceId: 'src-tp-vfs-commercial',
    impactLevel: IMPACT_LEVELS.MEDIUM,
    legalTermPreserved: 'Outsourced Consular Intake Centre (VFS / BLS)',
    translations: {
      en: {
        title: 'Third-Party Policy: Outsourced intake centres & commercial insurance boundaries',
        explanation:
          'Commercial processors (VFS Global, BLS International) handle routine appointment/courier intake only, and private insurers handle policy claims under their terms. Neither can issue sovereign Emergency Certificates or intervene in foreign detention.',
        actionableText:
          'Separate commercial policy/intake links from Indian Embassy/MADAD emergency channels in your family emergency brief.',
        transliteration: 'Third-Party Policy — VFS / BLS / commercial insurers Indian Mission nahi hain.',
      },
      hi: {
        title: 'तृतीय-पक्ष नीति: आउटसोर्स केंद्र (VFS/BLS) और निजी बीमा की सीमाएं',
        explanation:
          'VFS Global या BLS International केवल अपॉइंटमेंट व कूरियर सेवाएं संभालते हैं, और निजी बीमा कंपनियां पॉलिसी शर्तों के अनुसार क्लेम देखती हैं। वे संप्रभु आपातकालीन प्रमाणपत्र जारी नहीं कर सकते।',
        actionableText:
          'परिवार के ब्रीफ में वाणिज्यिक बीमा संदर्भ को भारतीय दूतावास / MADAD चैनल से स्पष्ट रूप से अलग रखें।',
        transliteration: 'Tritiya-paksh niti — VFS/BLS aur bima ki seemayein.',
      },
      bn: {
        title: 'তৃতীয় পক্ষের নীতি: আউটসোর্সড কেন্দ্র (VFS/BLS) ও বাণিজ্যিক বীমার সীমা',
        explanation:
          'VFS Global বা BLS International কেবল অ্যাপয়েন্টমেন্ট ও কুরিয়ার পরিচালনা করে। তারা দূতাবাসের জরুরি সনদ দিতে পারে না।',
        actionableText:
          'বাণিজ্যিক বীমা ও কুরিয়ার নীতি সরকারি মিশন নিয়ম থেকে আলাদা রাখুন।',
        transliteration: 'Tritiyo pokkher niti — VFS o BLS sima.',
      },
      ta: {
        title: 'மூன்றாம் தரப்பு கொள்கை: VFS/BLS மற்றும் தனியார் காப்பீட்டு எல்லைகள்',
        explanation:
          'VFS Global அல்லது BLS International நேர்முகப் பதிவு மற்றும் கூரியர் சேவைகளை மட்டுமே கையாள்கின்றன; அவை தூதரக அவசரச் சான்றிதழ்களை வழங்க முடியாது.',
        actionableText:
          'வணிக சேவைக் குறிப்புகளை இந்திய தூதரக / MADAD விதிகளிலிருந்து தனித்து வைக்கவும்.',
        transliteration: 'Moondram tharappu kolgai — VFS/BLS.',
      },
      te: {
        title: 'మూడవ పక్ష విధానం: VFS/BLS మరియు వాణిజ్య బీమా పరిమితులు',
        explanation:
          'VFS/BLS కేంద్రాలు అపాయింట్‌మెంట్ మరియు కొరియర్ లాజిస్టిక్స్ మాత్రమే చూస్తాయి; అవి దౌత్యపరమైన అత్యవసర పత్రాలు జారీ చేయలేవు.',
        actionableText:
          'వాణిజ్య బీమా సూచనలను భారత రాయబార ఛానెల్‌ల నుండి వేరుగా ఉంచండి.',
        transliteration: 'Third-party policy boundaries.',
        translationStatus: TRANSLATION_PROVENANCE_STATUS.MACHINE_TRANSLATED_NEEDS_REVIEW,
      },
    },
  },
]);

export const PREPARATION_CHECKLIST_ITEMS = Object.freeze([
  {
    id: 'chk-family-contact-hint',
    sourceId: 'src-in-mea-madad',
    translations: {
      en: 'Designate 1–2 trusted family contacts with reachability hints (without exposing raw credentials).',
      hi: 'बिना गुप्त पासवर्ड डाले 1–2 विश्वस्त पारिवारिक संपर्क और संपर्क संकेत जोड़ें।',
      bn: 'গোপন তথ্য ছাড়াই ১–২ জন বিশ্বস্ত পারিবারিক যোগাযোগের ইঙ্গিত যোগ করুন।',
      ta: 'ரகசியக் கடவுச்சொல் இன்றி 1–2 நம்பகமான குடும்பத் தொடர்பு குறிப்புகளைச் சேர்க்கவும்.',
      te: 'రహస్య వివరాలు లేకుండా 1–2 నమ్మకమైన కుటుంబ సంప్రదింపు సూచనలను జోడించండి.',
    },
  },
  {
    id: 'chk-doc-location-hint',
    sourceId: 'src-in-passport-emergency',
    translations: {
      en: 'Record physical folder & DigiLocker location hints for passport/visa copies (no raw scans stored).',
      hi: 'पासपोर्ट/वीज़ा प्रतियों के भौतिक फोल्डर या DigiLocker स्थान का संकेत लिखें (कोई स्कैन नहीं)।',
      bn: 'পাসপোর্ট/ভিসা কপির ফোল্ডার বা DigiLocker অবস্থানের ইঙ্গিত লিখুন (স্ক্যান নয়)।',
      ta: 'கடவுச்சீட்டு/விசா நகல்கள் உள்ள இடம் அல்லது DigiLocker குறிப்பைப் பதிவு செய்யவும்.',
      te: 'పాస్‌పోర్ట్/వీసా కాపీలు ఉన్న స్థానం లేదా DigiLocker సూచనను నమోదు చేయండి.',
    },
  },
  {
    id: 'chk-policy-reference',
    sourceId: 'src-in-emigrate-pbby',
    translations: {
      en: 'Add travel health or PBBY insurance provider & masked policy reference hint.',
      hi: 'यात्रा स्वास्थ्य या PBBY बीमा प्रदाता और मास्क्ड पॉलिसी संदर्भ जोड़ें।',
      bn: 'ভ্রমণ স্বাস্থ্য বা PBBY বীমা সংস্থা ও মাস্কড পলিসি ইঙ্গিত যোগ করুন।',
      ta: 'பயண மருத்துவ அல்லது PBBY காப்பீட்டு நிறுவனம் மற்றும் பாலிசி குறிப்பைச் சேர்க்கவும்.',
      te: 'ప్రయాణ ఆరోగ్య లేదా PBBY బీమా పాలసీ సూచనను జోడించండి.',
    },
  },
  {
    id: 'chk-mission-bookmark',
    sourceId: 'src-in-mea-madad',
    translations: {
      en: 'Verify official MEA MADAD & destination Indian Mission portal links before departure.',
      hi: 'प्रस्थान से पहले आधिकारिक MEA MADAD और गंतव्य भारतीय मिशन पोर्टल लिंक सत्यापित करें।',
      bn: 'যাত্রার আগে সরকারি MEA MADAD ও ভারতীয় মিশন পোর্টাল লিঙ্ক যাচাই করুন।',
      ta: 'புறப்படும் முன் அதிகாரப்பூர்வ MEA MADAD மற்றும் இந்திய தூதரக இணைப்புகளைச் சரிபார்க்கவும்.',
      te: 'ప్రయాణానికి ముందు అధికారిక MEA MADAD మరియు భారతీయ మిషన్ లింక్‌లను సరిచూడండి.',
    },
  },
  {
    id: 'chk-expiry-revocation-test',
    sourceId: 'src-in-mea-apostille',
    translations: {
      en: 'Set a bounded retention window (7/30/90 days) and test revoking a family share grant.',
      hi: 'सीमित अवधारण अवधि (7/30/90 दिन) सेट करें और फैमिली शेयर रद्द करने का परीक्षण करें।',
      bn: 'সীমিত সংরক্ষণ সময়সীমা (৭/৩০/৯০ দিন) নির্ধারণ করুন এবং শেয়ার বাতিল পরীক্ষা করুন।',
      ta: 'வரையறுக்கப்பட்ட சேமிப்பு காலத்தை (7/30/90 நாட்கள்) அமைத்து பகிர்வு நீக்கத்தைச் சோதிக்கவும்.',
      te: 'పరిమిత నిల్వ వ్యవధిని (7/30/90 రోజులు) సెట్ చేసి షేర్ రద్దును పరీక్షించండి.',
    },
  },
]);

export const EMERGENCY_GLOSSARY = Object.freeze([
  {
    term: 'Emergency Certificate (EC)',
    sourceId: 'src-in-passport-emergency',
    translations: {
      en: 'A one-way travel document issued by an Indian Mission abroad after verification when an Indian passport is lost, stolen, or damaged and immediate return to India is required.',
      hi: 'विदेश में पासपोर्ट खोने/क्षतिग्रस्त होने पर सत्यापन के बाद भारतीय मिशन द्वारा भारत लौटने के लिए जारी एक-तरफा यात्रा दस्तावेज़।',
      bn: 'বিদেশে পাসপোর্ট হারালে বা নষ্ট হলে যাচাইয়ের পর ভারতে ফেরার জন্য ভারতীয় মিশন প্রদত্ত একমুখী ভ্রমণ নথি।',
      ta: 'வெளிநாட்டில் கடவுச்சீட்டு தொலைந்தால் சரிபார்ப்புக்குப் பின் இந்தியா திரும்ப இந்திய தூதரகம் வழங்கும் ஒருவழி பயண ஆவணம்.',
      te: 'విదేశాల్లో పాస్‌పోర్ట్ పోయినప్పుడు భారతదేశానికి తిరిగి రావడానికి భారతీయ మిషన్ జారీ చేసే వన్-వే ప్రయాణ పత్రం.',
    },
  },
  {
    term: 'MADAD Portal',
    sourceId: 'src-in-mea-madad',
    translations: {
      en: 'Official Ministry of External Affairs (India) portal (madad.gov.in) for tracking consular grievances and distress assistance for Indians abroad.',
      hi: 'विदेश में भारतीय नागरिकों की कांसुलर शिकायतों व संकट सहायता को ट्रैक करने हेतु विदेश मंत्रालय का आधिकारिक पोर्टल।',
      bn: 'বিদেশে ভারতীয়দের কনস্যুলার অভিযোগ ও জরুরি সহায়তা ট্র্যাক করার জন্য বিদেশ মন্ত্রকের সরকারি পোর্টাল।',
      ta: 'வெளிநாட்டில் உள்ள இந்தியர்களின் தூதரக குறைகள் மற்றும் அவசர உதவியைக் கண்காணிக்கும் வெளியுறவுத் துறை அதிகாரப்பூர்வ தளம்.',
      te: 'విదేశాల్లో ఉన్న భారతీయుల కాన్సులర్ ఫిర్యాదులను ట్రాక్ చేసే అధికారిక MEA పోర్టల్.',
    },
  },
  {
    term: 'Pravasi Bharatiya Bima Yojana (PBBY)',
    sourceId: 'src-in-emigrate-pbby',
    translations: {
      en: 'Mandatory overseas worker insurance scheme linked with eMigrate for Emigration Check Required (ECR) workers covering accidental death, medical emergencies, and repatriation.',
      hi: 'eMigrate से जुड़ी ECR श्रमिकों की अनिवार्य विदेशी बीमा योजना जिसमें आकस्मिक मृत्यु, आपात चिकित्सा और स्वदेश वापसी कवर शामिल है।',
      bn: 'eMigrate-এর সাথে যুক্ত ECR কর্মীদের বাধ্যতামূলক বিদেশ বীমা প্রকল্প।',
      ta: 'eMigrate உடன் இணைக்கப்பட்ட ECR தொழிலாளர்களுக்கான கட்டாய வெளிநாட்டு காப்பீட்டுத் திட்டம்.',
      te: 'eMigrate తో అనుసంధానించబడిన ECR కార్మికుల తప్పనిసరి విదేశీ బీమా పథకం.',
    },
  },
  {
    term: 'Document-Location Hint',
    sourceId: 'src-in-passport-emergency',
    translations: {
      en: 'A non-sensitive pointer telling trusted family where verified physical or DigiLocker copies live (e.g., shelf name or custodian) without storing raw passport scans.',
      hi: 'परिवार को यह बताने वाला सुरक्षित संकेत कि सत्यापित कॉपी या DigiLocker कहाँ है, बिना मूल स्कैन सहेजे।',
      bn: 'কোনো কাঁচা স্ক্যান সংরক্ষণ না করেই নথির কপি কোথায় আছে তা পরিবারকে জানানোর নিরাপদ ইঙ্গিত।',
      ta: 'கடவுச்சீட்டு ஸ்கேன் சேமிக்காமல் நகல்கள் எங்கு உள்ளன என்பதை குடும்பத்திற்குத் தெரிவிக்கும் பாதுகாப்பான குறிப்பு.',
      te: 'పాస్‌పోర్ట్ స్కాన్ సేవ్ చేయకుండా కాపీలు ఎక్కడ ఉన్నాయో కుటుంబానికి తెలిపే సురక్షిత సూచన.',
    },
  },
]);

export const UI_COPY = Object.freeze({
  en: {
    eyebrow: 'Overseas Family Preparedness • Local Encrypted Vault',
    pageTitle: 'Indian Family Emergency Contact & Overseas Document Access Vault',
    pageSubtitle:
      'Prepare an opt-in, locally encrypted, time-bounded emergency brief for trusted family — with selected contact hints, policy references, official Indian Mission portals, and document-location hints, without storing passport scans or financial credentials.',
    countryLabel: 'Destination country',
    languageLabel: 'Language',
    lowBandwidthLabel: 'Low-bandwidth mode',
    plainLanguageLabel: 'Plain-language summary',
    offlineSimLabel: 'Simulate offline mode',
    printButton: 'Print checklist & brief',
    exportJsonButton: 'Export sanitized JSON',
    exportMdButton: 'Export Markdown brief',
    tabVault: 'Emergency Vault Profile',
    tabRules: '3-Layer Rules & Missions',
    tabSharing: 'Family Access & Logs',
    tabSources: 'Source Governance & Review',
    translationReviewed: 'Human-reviewed translation',
    translationMachine: 'Machine-assisted translation — human legal review pending',
    translationFallback: 'Fallback to reviewed English (selected language unsupported)',
    offlineBanner: 'Offline Mode Active: Encrypted local vault & verified official links remain accessible without network.',
    unsupportedCountryBanner: 'Unsupported Destination: Only verified Indian MEA baseline guidance is available. Verify foreign rules on official portals.',
    staleBanner: 'Stale Content Warning: One or more destination citations are past freshness review and have been suppressed.',
    conflictBanner: 'Conflicting Sources Detected: Conflicting destination rules are withheld until human verification resolves them.',
  },
  hi: {
    eyebrow: 'विदेशी पारिवारिक तैयारी • स्थानीय एन्क्रिप्टेड वॉल्ट',
    pageTitle: 'भारतीय परिवार आपातकालीन संपर्क एवं विदेशी दस्तावेज़ एक्सेस वॉल्ट',
    pageSubtitle:
      'विश्वस्त परिवार के लिए वैकल्पिक, स्थानीय रूप से एन्क्रिप्टेड और समय-सीमित आपातकालीन प्रोफ़ाइल तैयार करें — बिना पासपोर्ट स्कैन या वित्तीय पासवर्ड सहेजे।',
    countryLabel: 'गंतव्य देश',
    languageLabel: 'भाषा',
    lowBandwidthLabel: 'लो-बैंडविड्थ मोड',
    plainLanguageLabel: 'सरल भाषा सारांश',
    offlineSimLabel: 'ऑफ़लाइन मोड परीक्षण',
    printButton: 'चेकलिस्ट व ब्रीफ प्रिंट करें',
    exportJsonButton: 'सैनिटाइज़्ड JSON निर्यात करें',
    exportMdButton: 'Markdown ब्रीफ निर्यात करें',
    tabVault: 'आपातकालीन वॉल्ट प्रोफ़ाइल',
    tabRules: '3-स्तरीय नियम व मिशन',
    tabSharing: 'पारिवारिक एक्सेस व लॉग',
    tabSources: 'स्रोत शासन एवं समीक्षा',
    translationReviewed: 'मानव-समीक्षित अनुवाद',
    translationMachine: 'मशीन-सहायता प्राप्त अनुवाद — मानव समीक्षा लंबित',
    translationFallback: 'समीक्षित अंग्रेज़ी फ़ॉलबैक (चयनित भाषा असमर्थित)',
    offlineBanner: 'ऑफ़लाइन मोड सक्रिय: स्थानीय एन्क्रिप्टेड वॉल्ट और सहेजे गए मार्गदर्शन बिना इंटरनेट के उपलब्ध हैं।',
    unsupportedCountryBanner: 'असमर्थित गंतव्य देश: केवल सत्यापित भारतीय MEA आधारभूत मार्गदर्शन दिखाया गया है।',
    staleBanner: 'पुरानी सामग्री चेतावनी: कुछ गंतव्य स्रोतों की समीक्षा अवधि समाप्त है, अतः वे रोके गए हैं।',
    conflictBanner: 'परस्पर विरोधी स्रोत: गंतव्य नियमों में विरोधाभास होने के कारण कार्रवाई योग्य सुझाव रोके गए हैं।',
  },
  bn: {
    eyebrow: 'বিদেশ পারিবারিক প্রস্তুতি • স্থানীয় এনক্রিপ্টেড ভল্ট',
    pageTitle: 'ভারতীয় পরিবার জরুরি যোগাযোগ ও বিদেশী নথি অ্যাক্সেস ভল্ট',
    pageSubtitle:
      'পাসপোর্ট স্ক্যান বা আর্থিক পাসওয়ার্ড সংরক্ষণ না করেই পরিবারের জন্য ঐচ্ছিক, এনক্রিপ্টেড ও সময়সীমাবদ্ধ জরুরি প্রোফাইল তৈরি করুন।',
    countryLabel: 'গন্তব্য দেশ',
    languageLabel: 'ভাষা',
    lowBandwidthLabel: 'লো-ব্যান্ডউইথ মোড',
    plainLanguageLabel: 'সহজ ভাষার সারসংক্ষেপ',
    offlineSimLabel: 'অফলাইন মোড পরীক্ষা',
    printButton: 'চেকলিস্ট ও ব্রিফ প্রিন্ট করুন',
    exportJsonButton: 'স্যানিটাইজড JSON এক্সপোর্ট',
    exportMdButton: 'Markdown ব্রিফ এক্সপোর্ট',
    tabVault: 'জরুরি ভল্ট প্রোফাইল',
    tabRules: '৩-স্তরের নিয়ম ও মিশন',
    tabSharing: 'পারিবারিক অ্যাক্সেস ও লগ',
    tabSources: 'উৎস পরিচালনা ও পর্যালোচনা',
    translationReviewed: 'মানব-পর্যালোচিত অনুবাদ',
    translationMachine: 'মেশিন অনুবাদ — মানব পর্যালোচনা বাকি',
    translationFallback: 'ইংরেজি ফলব্যাক (নির্বাচিত ভাষা অসমর্থিত)',
    offlineBanner: 'অফলাইন মোড সক্রিয়: ইন্টারনেট ছাড়াই স্থানীয় এনক্রিপ্টেড ভল্ট ব্যবহারযোগ্য।',
    unsupportedCountryBanner: 'অসমর্থিত গন্তব্য দেশ: শুধুমাত্র যাচাইকৃত ভারতীয় MEA নির্দেশিকা প্রদর্শিত হচ্ছে।',
    staleBanner: 'পুরনো তথ্যের সতর্কতা: কিছু গন্তব্য উৎস মেয়াদোত্তীর্ণ হওয়ায় স্থগিত করা হয়েছে।',
    conflictBanner: 'উৎস বিরোধ: গন্তব্য নিয়মে অসঙ্গতি থাকায় নির্দেশনা স্থগিত রাখা হয়েছে।',
  },
  ta: {
    eyebrow: 'வெளிநாட்டு குடும்பத் தயார்நிலை • உள்ளூர் மறையாக்கப் பெட்டகம்',
    pageTitle: 'இந்திய குடும்ப அவசரத் தொடர்பு & வெளிநாட்டு ஆவண அணுகல் பெட்டகம்',
    pageSubtitle:
      'கடவுச்சீட்டு ஸ்கேன் அல்லது வங்கி கடவுச்சொல் சேமிக்காமல் குடும்பத்திற்கான விருப்ப, மறையாக்கப்பட்ட, காலவரம்புள்ள அவசரத் தகவலைத் தயார் செய்யுங்கள்.',
    countryLabel: 'செல்லும் நாடு',
    languageLabel: 'மொழி',
    lowBandwidthLabel: 'குறைந்த அலைவரிசை முறை',
    plainLanguageLabel: 'எளிய மொழி சுருக்கம்',
    offlineSimLabel: 'ஆஃப்லைன் சோதனை',
    printButton: 'பட்டியல் & சுருக்கத்தை அச்சிடுக',
    exportJsonButton: 'சுத்தமான JSON ஏற்றுமதி',
    exportMdButton: 'Markdown ஏற்றுமதி',
    tabVault: 'அவசர பெட்டக சுயவிவரம்',
    tabRules: '3-அடுக்கு விதிகள் & தூதரகங்கள்',
    tabSharing: 'குடும்ப அணுகல் & பதிவுகள்',
    tabSources: 'ஆதார ஆளுகை & மதிப்பாய்வு',
    translationReviewed: 'மனிதரால் மதிப்பாய்வு செய்யப்பட்ட மொழிபெயர்ப்பு',
    translationMachine: 'இயந்திர மொழிபெயர்ப்பு — மனித மதிப்பாய்வு நிலுவையில்',
    translationFallback: 'ஆங்கில அடிப்படைக்கு மாற்றப்பட்டது (மொழி ஆதரிக்கப்படவில்லை)',
    offlineBanner: 'ஆஃப்லைன் முறை இயக்கத்தில் உள்ளது: இணையம் இன்றி உள்ளூர் பெட்டகம் கிடைக்கிறது.',
    unsupportedCountryBanner: 'ஆதரிக்கப்படாத நாடு: சரிபார்க்கப்பட்ட இந்திய MEA வழிகாட்டுதல் மட்டுமே காட்டப்படுகிறது.',
    staleBanner: 'பழைய தகவல் எச்சரிக்கை: காலாவதியான சில வெளிநாட்டு ஆதாரங்கள் நிறுத்தப்பட்டுள்ளன.',
    conflictBanner: 'முரண்படும் ஆதாரங்கள்: உறுதிப்படுத்தும் வரை செயல் வழிகாட்டுதல் நிறுத்தப்பட்டுள்ளது.',
  },
  te: {
    eyebrow: 'విదేశీ కుటుంబ సన్నద్ధత • లోకల్ ఎన్‌క్రిప్టెడ్ వాల్ట్',
    pageTitle: 'భారతీయ కుటుంబ అత్యవసర సంప్రదింపు & విదేశీ పత్రాల యాక్సెస్ వాల్ట్',
    pageSubtitle:
      'పాస్‌పోర్ట్ స్కాన్‌లు లేదా ఆర్థిక పాస్‌వర్డ్‌లను నిల్వ చేయకుండా నమ్మకమైన కుటుంబం కోసం ఐచ్ఛిక ఎన్‌క్రిప్టెడ్ అత్యవసర ప్రొఫైల్‌ను సిద్ధం చేయండి (మెషిన్ అనువాదం — మానవ సమీక్ష అవసరం).',
    countryLabel: 'గమ్యస్థాన దేశం',
    languageLabel: 'భాష',
    lowBandwidthLabel: 'లో-బ్యాండ్‌విడ్త్ మోడ్',
    plainLanguageLabel: 'సరళ భాషా సారాంశం',
    offlineSimLabel: 'ఆఫ్‌లైన్ మోడ్ పరీక్ష',
    printButton: 'చెక్‌లిస్ట్ & బ్రీఫ్ ప్రింట్ చేయండి',
    exportJsonButton: 'శానిటైజ్డ్ JSON ఎగుమతి',
    exportMdButton: 'Markdown బ్రీఫ్ ఎగుమతి',
    tabVault: 'అత్యవసర వాల్ట్ ప్రొఫైల్',
    tabRules: '3-దశల నియమాలు & మిషన్లు',
    tabSharing: 'కుటుంబ యాక్సెస్ & లాగ్‌లు',
    tabSources: 'ఆధారాల పాలన & సమీక్ష',
    translationReviewed: 'సమీక్షించబడిన అనువాదం',
    translationMachine: 'మెషిన్ అనువాదం — మానవ సమీక్ష పెండింగ్‌లో ఉంది',
    translationFallback: 'ఆంగ్ల ఫాల్‌బ్యాక్ (భాషకు మద్దతు లేదు)',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ సక్రియంగా ఉంది: లోకల్ ఎన్‌క్రిప్టెడ్ వాల్ట్ అందుబాటులో ఉంది.',
    unsupportedCountryBanner: 'మద్దతు లేని గమ్యస్థానం: ధృవీకరించబడిన భారతీయ MEA మార్గదర్శకత్వం మాత్రమే చూపబడింది.',
    staleBanner: 'పాత సమాచారం హెచ్చరిక: గడువు ముగిసిన కొన్ని ఆధారాలు నిలిపివేయబడ్డాయి.',
    conflictBanner: 'విరుద్ధ ఆధారాలు: ధృవీకరణ పూర్తయ్యే వరకు సూచనలు నిలిపివేయబడ్డాయి.',
  },
});

export const INITIAL_REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rev-sa-stale-mofa',
    sourceId: 'src-sa-stale-mofa',
    type: REVIEW_QUEUE_TYPES.STALE_SOURCE,
    status: REVIEW_QUEUE_STATUS.PENDING,
    submittedByRole: 'consular_reviewer',
    submittedAt: '2026-12-10',
    summary: 'Saudi MOFA citation is older than 60 days and link health is STALE_LINK.',
    auditHistory: [
      {
        action: 'FLAGGED',
        actorRole: 'consular_reviewer',
        timestamp: '2026-12-10T00:00:00.000Z',
        rationale: 'Detected expired verification window and stale link marker.',
      },
    ],
  },
  {
    id: 'rev-sa-conflict-qiwa',
    sourceId: 'src-sa-conflict-qiwa-a',
    type: REVIEW_QUEUE_TYPES.CONFLICTING_SOURCE,
    status: REVIEW_QUEUE_STATUS.PENDING,
    submittedByRole: 'policy_moderator',
    submittedAt: '2026-12-10',
    summary: 'Saudi Qiwa Notice A and Notice B conflict on exit notification rules.',
    auditHistory: [
      {
        action: 'FLAGGED',
        actorRole: 'policy_moderator',
        timestamp: '2026-12-10T00:00:00.000Z',
        rationale: 'Conflicting circulars detected; requires human legal reconciliation.',
      },
    ],
  },
]);
