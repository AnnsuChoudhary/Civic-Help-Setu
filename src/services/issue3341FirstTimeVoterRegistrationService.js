/**
 * issue3341FirstTimeVoterRegistrationService.js
 *
 * Issue #3341: First-Time Voter Registration and Age-Eligibility Preparation Assistant.
 *
 * Practical, non-partisan civic preparation assistant grounded in current Election
 * Commission of India (ECI) rules for first-time voter registration:
 * 1. Explains age eligibility, the four statutory qualifying dates (1 Jan, 1 Apr,
 *    1 Jul, 1 Oct under Sec. 14(b) RP Act, 1950 as amended by the Election Laws
 *    (Amendment) Act, 2021), 17+ advance Form 6 applications, and ordinary-residence
 *    rules (Sec. 20 RP Act, 1950 — students, tenants/migrants, houseless persons,
 *    temporary absence, property-ownership distinction, and single-roll rule).
 * 2. Generates a Form 6 document-readiness checklist (photo, age proof, ordinary
 *    residence proof, voluntary Aadhaar notice), step-by-step official application
 *    guidance, and verified HTTPS `.gov.in` / `.nic.in` portal links.
 * 3. Clearly distinguishes inclusion in the Electoral Roll (legal right to vote,
 *    e-EPIC, and polling-day alternative photo IDs) from obtaining a physical
 *    PVC voter card (EPIC delivery).
 * 4. Supports both plain-language and statutory explanations across multiple
 *    regional Indian languages (`en`, `hi`, `bn`, `ta`, `mr`, `te`) with clean
 *    fallback metadata.
 * 5. Privacy-by-default: never persists or exports raw date of birth, Aadhaar,
 *    PAN, EPIC credentials, phone, email, OTP, or address details, and escapes
 *    all printable HTML output.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3341_METADATA = Object.freeze({
  issueNumber: 3341,
  title: 'First-Time Voter Registration and Age-Eligibility Preparation Assistant',
  domain: 'elections-first-time-voter-registration',
  statutoryBasis:
    'Constitution of India (Article 326); Representation of the People Act, 1950 (Sections 14(b), 16, 17, 18, 19, 20, 20A); Election Laws (Amendment) Act, 2021 (effective 1 August 2022); Registration of Electors Rules, 1960 (Form 6, Form 6A, Form 8); ECI Manual on Electoral Rolls & SVEEP First-Time Voter Guidance',
  lastVerified: '2026-12-17',
  nonPartisan: true,
  collectsSensitivePII: false,
  submitsOfficialForms: false,
  distinguishesRollFromPhysicalCard: true,
  supportsPlainAndRegionalLanguages: true,
});

export const MAX_SOURCE_AGE_DAYS = 90;

export const OFFICIAL_GUIDANCE_DISCLAIMER =
  'Guidance Only: Civic Help Setu helps first-time voters prepare eligibility details and documents locally. Official Form 6 / Form 6A / Form 8 submission, verification, and e-EPIC download must be completed directly on official ECI portals (https://voters.eci.gov.in) or through your Booth Level Officer (BLO) / Electoral Registration Officer (ERO).';

export const PRIVACY_MINIMIZATION_NOTICE =
  'Privacy-by-Default: Do not enter Aadhaar, PAN, EPIC numbers, mobile numbers, email addresses, house addresses, passwords, or OTPs. If you enter a date of birth to check your qualifying date, it is used only for immediate local calculation and is never stored or exported.';

export const AADHAAR_VOLUNTARY_NOTICE =
  'Voluntary Aadhaar Rule: Under Section 23(4) of the Representation of the People Act, 1950 (as amended) and ECI instructions, submitting Aadhaar in Form 6 is strictly voluntary. If you do not furnish Aadhaar, your application cannot be rejected on that ground — any other listed proof of age or residence is valid.';

export const QUALIFYING_DATES_MM_DD = Object.freeze([
  Object.freeze({ id: 'Q1_JAN_01', mmdd: '01-01', month: 1, day: 1, labelEn: '1 January' }),
  Object.freeze({ id: 'Q2_APR_01', mmdd: '04-01', month: 4, day: 1, labelEn: '1 April' }),
  Object.freeze({ id: 'Q3_JUL_01', mmdd: '07-01', month: 7, day: 1, labelEn: '1 July' }),
  Object.freeze({ id: 'Q4_OCT_01', mmdd: '10-01', month: 10, day: 1, labelEn: '1 October' }),
]);

export const AGE_ELIGIBILITY_STATUSES = Object.freeze({
  ELIGIBLE_NOW: 'ELIGIBLE_NOW',
  ELIGIBLE_ADVANCE_17_PLUS: 'ELIGIBLE_ADVANCE_17_PLUS',
  NOT_YET_ELIGIBLE_UNDER_17: 'NOT_YET_ELIGIBLE_UNDER_17',
});

export const READING_LEVELS = Object.freeze({
  PLAIN: 'plain',
  STATUTORY: 'statutory',
});

export const SUPPORTED_EXPLANATION_LANGUAGES = Object.freeze([
  Object.freeze({ code: 'en', label: 'English', nativeName: 'English', script: 'Latin' }),
  Object.freeze({ code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', script: 'Devanagari' }),
  Object.freeze({ code: 'bn', label: 'Bengali', nativeName: 'বাংলা', script: 'Bengali' }),
  Object.freeze({ code: 'ta', label: 'Tamil', nativeName: 'தமிழ்', script: 'Tamil' }),
  Object.freeze({ code: 'mr', label: 'Marathi', nativeName: 'मराठी', script: 'Devanagari' }),
  Object.freeze({ code: 'te', label: 'Telugu', nativeName: 'తెలుగు', script: 'Telugu' }),
]);

export const PROHIBITED_PII_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'epicNumber',
  'voterId',
  'phone',
  'mobile',
  'email',
  'password',
  'otp',
  'biometric',
  'bankAccount',
  'ifsc',
  'fullAddress',
  'houseNumber',
  'dateOfBirth',
  'dob',
]);

const AADHAAR_TEXT_RE = /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/;
const PAN_TEXT_RE = /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i;
const PHONE_TEXT_RE = /(?:\+91[\s-]?)?[6-9]\d{9}\b/;
const EMAIL_TEXT_RE = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;
const SENSITIVE_TEXT_RE = /\b(?:otp|password|biometric|fingerprint|iris)\b/i;

/**
 * Validates that a URL is strictly HTTPS and hosted on an official `.gov.in` or `.nic.in` domain.
 */
export function isValidOfficialGovUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password || !parsed.hostname) return false;
    return /^[a-z0-9.-]+\.(gov|nic)\.in$/i.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Validates a strict YYYY-MM-DD calendar date and rejects impossible dates (e.g., 2026-02-29).
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/**
 * Checks whether an official verification date falls within the 90-day freshness window.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = '2026-12-17') {
  if (!isValidIsoDate(lastVerified) || !isValidIsoDate(referenceDate)) {
    return { status: 'INVALID', isFresh: false, ageDays: null };
  }
  const verifiedMs = Date.parse(`${lastVerified}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDate}T00:00:00Z`);
  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_AGE_DAYS;
  return {
    status: isFresh ? 'FRESH' : 'STALE',
    isFresh,
    ageDays,
  };
}

/**
 * Strips prohibited PII keys and detects sensitive PII patterns inside text inputs.
 */
export function sanitizeVoterPrepInput(input = {}, { allowEphemeralDob = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Voter preparation input must be a non-null object.');
  }

  const sanitized = {};
  const blockedFields = [];
  const piiTextFlags = [];

  for (const [key, value] of Object.entries(input)) {
    const lowerKey = key.toLowerCase();
    const isDobKey = lowerKey === 'dateofbirth' || lowerKey === 'dob';
    const isProhibited = PROHIBITED_PII_FIELDS.some(
      (field) => lowerKey === field.toLowerCase() || lowerKey.includes(field.toLowerCase()),
    );

    if (isProhibited && !(allowEphemeralDob && isDobKey)) {
      blockedFields.push(key);
      continue;
    }

    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (
        AADHAAR_TEXT_RE.test(trimmed) ||
        PAN_TEXT_RE.test(trimmed) ||
        PHONE_TEXT_RE.test(trimmed) ||
        EMAIL_TEXT_RE.test(trimmed) ||
        SENSITIVE_TEXT_RE.test(trimmed)
      ) {
        piiTextFlags.push(key);
      } else {
        sanitized[key] = trimmed;
      }
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    blockedFields,
    piiTextFlags,
    hasPiiViolation: blockedFields.length > 0 || piiTextFlags.length > 0,
    collectsSensitivePII: false,
  };
}

/**
 * Normalizes requested language code (`en`, `hi`, `bn`, `ta`, `mr`, `te`) and reading style.
 */
export function resolveLanguageAndStyle({ language = 'en', plainLanguage = true } = {}) {
  const raw = String(language || 'en').trim().toLowerCase();
  const baseCode = raw.split(/[-_]/)[0];
  const matched = SUPPORTED_EXPLANATION_LANGUAGES.find((item) => item.code === baseCode);
  const resolvedLanguage = matched ? matched.code : 'en';
  const readingLevel = plainLanguage ? READING_LEVELS.PLAIN : READING_LEVELS.STATUTORY;

  return {
    requestedLanguage: raw || 'en',
    resolvedLanguage,
    languageMetadata: matched || SUPPORTED_EXPLANATION_LANGUAGES[0],
    fallbackApplied: resolvedLanguage !== baseCode,
    plainLanguage: Boolean(plainLanguage),
    readingLevel,
  };
}

export const LOCALIZED_EXPLANATIONS = Object.freeze({
  en: Object.freeze({
    languageName: 'English',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'Age Eligibility & Four Qualifying Dates',
      ordinaryResidence: 'Meaning of Ordinary Residence',
      documentChecklist: 'Document-Readiness Checklist (Form 6)',
      applicationSteps: 'Official Application Steps',
      rollVsCard: 'Electoral Roll Registration vs. Physical Voter Card',
      officialPortals: 'Official ECI & CEO Portals',
    }),
    agePlain:
      'You must be an Indian citizen and at least 18 years old on one of the four yearly qualifying dates: 1 January, 1 April, 1 July, or 1 October. If you are 17 or older and will turn 18 on an upcoming qualifying date, you can submit Form 6 in advance — your name is added once you turn 18 on that date.',
    ageStatutory:
      'Under Article 326 of the Constitution and Sections 14(b) & 19(a) of the Representation of the People Act, 1950 (as amended by the Election Laws (Amendment) Act, 2021 w.e.f. 1 August 2022), every citizen who is not less than 18 years of age on 1 January, 1 April, 1 July, or 1 October is age-eligible; youth aged 17+ may file Form 6 in advance for upcoming qualifying quarters.',
    residencePlain:
      'Ordinary residence means the place where you actually live and sleep most of the time — not simply a house your family owns or rents out. You can register in only one constituency. Students in hostels may choose either their home address or their hostel address (never both). Tenants, migrants, and houseless residents are also eligible through valid residence proof or Booth Level Officer (BLO) field verification.',
    residenceStatutory:
      'Under Section 20 of the RP Act, 1950, ordinary residence requires factual habitual residence in the constituency; mere ownership or possession of a dwelling house does not confer residence (Sec. 20(1)). Temporary absence does not interrupt residence (Sec. 20(1A)). Sections 17 & 18 strictly prohibit enrollment in more than one constituency or more than once.',
    rollVsCardPlain:
      'Getting registered on the voter list (Electoral Roll) is what gives you the legal right to vote. The plastic voter card (EPIC) is only an ID card printed and posted later. Even if your physical card has not arrived yet, you can still vote if your name is in the Electoral Roll — by downloading a digital e-EPIC from voters.eci.gov.in or carrying one of the ECI-approved alternative photo IDs on polling day.',
    rollVsCardStatutory:
      'Entry of an elector’s name in the Electoral Roll under the Registration of Electors Rules, 1960 establishes statutory eligibility to vote under Section 62 of the RP Act, 1951. Physical PVC EPIC issuance is an administrative identity-card delivery step; electors listed on the roll may vote using e-EPIC or ECI-notified alternative photo identity documents.',
    applicationSteps: Object.freeze([
      'Check on electoralsearch.eci.gov.in that your name is not already registered in another constituency (if already enrolled elsewhere, use Form 8 instead of Form 6).',
      'Keep ready: 1 recent passport-size colour photo, 1 proof of age, and 1 proof of ordinary residence (Aadhaar is strictly voluntary).',
      'Apply online at https://voters.eci.gov.in (or the official Voter Helpline App) by filling Form 6, OR submit paper Form 6 to your Booth Level Officer (BLO) / ERO.',
      'Save your ECI Reference ID / Acknowledgement Slip to track verification status online.',
      'Cooperate with BLO address/document verification (and ERO hearing only if requested).',
      'Once approved, verify your Part No. and Serial No. on electoralsearch.eci.gov.in and download your e-EPIC while awaiting physical card delivery.',
    ]),
  }),
  hi: Object.freeze({
    languageName: 'हिन्दी (Hindi)',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'आयु पात्रता और चार अर्हक तिथियां',
      ordinaryResidence: 'सामान्य निवास (Ordinary Residence) का अर्थ',
      documentChecklist: 'दस्तावेज़ तैयारी जांच सूची (फ़ॉर्म 6)',
      applicationSteps: 'आधिकारिक आवेदन चरण',
      rollVsCard: 'मतदाता सूची में पंजीकरण बनाम भौतिक वोटर कार्ड',
      officialPortals: 'आधिकारिक ECI और CEO पोर्टल',
    }),
    agePlain:
      'मतदाता बनने के लिए आपका भारतीय नागरिक होना और वर्ष की चार अर्हक तिथियों — 1 जनवरी, 1 अप्रैल, 1 जुलाई या 1 अक्टूबर — में से किसी एक पर कम से कम 18 वर्ष का होना ज़रूरी है। यदि आपकी उम्र 17 वर्ष से अधिक है और आप आगामी अर्हक तिथि पर 18 वर्ष के हो जाएंगे, तो आप पहले से फ़ॉर्म 6 जमा कर सकते हैं; 18 वर्ष पूरे होने पर आपका नाम जुड़ जाएगा।',
    ageStatutory:
      'संविधान के अनुच्छेद 326 और लोक प्रतिनिधित्व अधिनियम, 1950 की धारा 14(b) व 19(a) (1 अगस्त 2022 से प्रभावी संशोधन) के अनुसार 1 जनवरी, 1 अप्रैल, 1 जुलाई या 1 अक्टूबर को 18 वर्ष पूर्ण करने वाले नागरिक पंजीकरण के पात्र हैं; 17+ युवा आगामी अर्हक तिथियों के लिए अग्रिम फ़ॉर्म 6 दे सकते हैं।',
    residencePlain:
      'सामान्य निवास वह जगह है जहाँ आप वास्तव में नियमित रूप से रहते और सोते हैं — केवल किसी मकान का मालिक होना पर्याप्त नहीं है। आप एक ही निर्वाचन क्षेत्र में नाम दर्ज करा सकते हैं। छात्रावास में रहने वाले छात्र अपने घर या छात्रावास (दोनों नहीं) में से किसी एक पते पर पंजीकरण करा सकते हैं। किरायेदार, प्रवासी श्रमिक और बेघर नागरिक भी BLO सत्यापन के माध्यम से पात्र हैं।',
    residenceStatutory:
      'लोक प्रतिनिधित्व अधिनियम, 1950 की धारा 20 के अनुसार केवल संपत्ति स्वामित्व से सामान्य निवास सिद्ध नहीं होता; अस्थायी अनुपस्थिति से निवास समाप्त नहीं होता (धारा 20(1A)), और धारा 17 व 18 के अंतर्गत एक से अधिक स्थानों पर पंजीकरण वर्जित है।',
    rollVsCardPlain:
      'मतदाता सूची (Electoral Roll) में नाम जुड़ना ही आपको वोट देने का कानूनी अधिकार देता है। प्लास्टिक वोटर कार्ड (EPIC) केवल एक पहचान पत्र है जो बाद में डाक से आता है। यदि आपका नाम मतदाता सूची में है और भौतिक कार्ड अभी नहीं पहुंचा है, तब भी आप voters.eci.gov.in से डिजिटल e-EPIC डाउनलोड करके या निर्वाचन आयोग द्वारा मान्य वैकल्पिक फोटो पहचान पत्र के साथ मतदान कर सकते हैं।',
    rollVsCardStatutory:
      'मतदाता सूची में नाम शामिल होना लोक प्रतिनिधित्व अधिनियम, 1951 की धारा 62 के अंतर्गत मतदान का अधिकार प्रदान करता है; भौतिक PVC EPIC का वितरण केवल प्रशासनिक पहचान-पत्र प्रक्रिया है।',
    applicationSteps: Object.freeze([
      'पहले electoralsearch.eci.gov.in पर जांचें कि आपका नाम किसी अन्य क्षेत्र में पहले से दर्ज तो नहीं है (यदि दर्ज है तो फ़ॉर्म 6 की जगह फ़ॉर्म 8 भरें)।',
      'तैयार रखें: 1 हालिया पासपोर्ट आकार की रंगीन फोटो, 1 आयु प्रमाण पत्र, और 1 सामान्य निवास प्रमाण पत्र (आधार देना पूरी तरह स्वैच्छिक है)।',
      'https://voters.eci.gov.in या Voter Helpline App पर ऑनलाइन फ़ॉर्म 6 भरें, या अपने BLO / ERO के पास ऑफ़लाइन फ़ॉर्म 6 जमा करें।',
      'आवेदन स्थिति ट्रैक करने के लिए अपनी ECI संदर्भ संख्या (Reference ID) सुरक्षित रखें।',
      'BLO द्वारा पते और दस्तावेज़ों के सत्यापन में सहयोग करें।',
      'स्वीकृति के बाद electoralsearch.eci.gov.in पर अपना भाग संख्या और क्रम संख्या जांचें तथा भौतिक कार्ड आने तक e-EPIC डाउनलोड करें।',
    ]),
  }),
  bn: Object.freeze({
    languageName: 'বাংলা (Bengali)',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'বয়স যোগ্যতা এবং চারটি নির্ধারক তারিখ',
      ordinaryResidence: 'সাধারণ বসবাস (Ordinary Residence)-এর অর্থ',
      documentChecklist: 'নথিপত্র প্রস্তুতির তালিকা (ফর্ম ৬)',
      applicationSteps: 'সরকারি আবেদনের ধাপসমূহ',
      rollVsCard: 'ভোটার তালিকায় নাম নথিভুক্তি বনাম হাতে-পাওয়া ভোটার কার্ড',
      officialPortals: 'সরকারি ECI ও CEO পোর্টাল',
    }),
    agePlain:
      'প্রথমবার ভোটার হতে হলে আপনাকে ভারতীয় নাগরিক হতে হবে এবং বছরের চারটি নির্ধারক তারিখের — ১ জানুয়ারি, ১ এপ্রিল, ১ জুলাই অথবা ১ অক্টোবর — যেকোনো একটিতে অন্তত ১৮ বছর পূর্ণ হতে হবে। আপনার বয়স ১৭+ হলে এবং আসন্ন নির্ধারক তারিখে ১৮ বছর পূর্ণ হলে আপনি আগে থেকেই ফর্ম ৬ জমা দিতে পারবেন; ১৮ বছর হলেই নাম তালিকাভুক্ত হবে।',
    ageStatutory:
      'সংবিধানের ৩২৬ অনুচ্ছেদ এবং জনপ্রতিনিধিত্ব আইন, ১৯৫০-এর ধারা ১৪(b) ও ১৯(a) (১ আগস্ট ২০২২ থেকে কার্যকর সংশোধনী) অনুযায়ী ১ জানুয়ারি, ১ এপ্রিল, ১ জুলাই বা ১ অক্টোবর তারিখে ১৮ বছর পূর্ণ হলে ভোটার তালিকায় নাম তোলার যোগ্যতা অর্জিত হয়।',
    residencePlain:
      'সাধারণ বসবাস বলতে সেই জায়গাকে বোঝায় যেখানে আপনি নিয়মিত থাকেন ও ঘুমান — শুধু কোনো বাড়ির মালিক হলেই তা সাধারণ বসবাস হয় না। আপনি কেবল একটি নির্বাচন কেন্দ্রেই নাম তুলতে পারবেন। হোস্টেলের শিক্ষার্থীরা বাড়ির ঠিকানা অথবা হোস্টেলের ঠিকানা (দুটো নয়) বেছে নিতে পারেন। ভাড়াটিয়া, পরিযায়ী শ্রমিক এবং গৃহহীন নাগরিকরাও BLO যাচাইয়ের মাধ্যমে আবেদন করতে পারেন।',
    residenceStatutory:
      'জনপ্রতিনিধিত্ব আইন, ১৯৫০-এর ধারা ২০ অনুযায়ী কেবল গৃহ-মালিকানা সাধারণ বসবাস প্রমাণ করে না; সাময়িক অনুপস্থিতিতে বসবাস ভঙ্গ হয় না এবং ধারা ১৭ ও ১৮ অনুযায়ী একাধিক স্থানে নাম নথিভুক্ত করা নিষিদ্ধ।',
    rollVsCardPlain:
      'ভোটার তালিকায় (Electoral Roll) নাম ওঠাটাই আপনাকে ভোট দেওয়ার আইনি অধিকার দেয়। প্লাস্টিক ভোটার কার্ড (EPIC) হলো কেবল একটি পরিচয়পত্র, যা পরে ডাকযোগে পাঠানো হয়। আপনার নাম তালিকায় থাকলে এবং আসল কার্ড হাতে না এলেও আপনি voters.eci.gov.in থেকে ডিজিটাল e-EPIC ডাউনলোড করে বা নির্বাচন কমিশনের অনুমোদিত বিকল্প সচিত্র পরিচয়পত্র নিয়ে ভোট দিতে পারবেন।',
    rollVsCardStatutory:
      'জনপ্রতিনিধিত্ব আইন, ১৯৫১-এর ধারা ৬২ অনুযায়ী ভোটার তালিকায় নাম অন্তর্ভুক্তিই ভোটদানের অধিকার নির্ধারণ করে; PVC EPIC কার্ড মুদ্রণ ও ডাক-বিতরণ একটি পৃথক প্রশাসনিক প্রক্রিয়া।',
    applicationSteps: Object.freeze([
      'প্রথমে electoralsearch.eci.gov.in-এ দেখে নিন অন্য কোনো কেন্দ্রে আপনার নাম আগে থেকেই আছে কি না (থাকলে ফর্ম ৬ নয়, ফর্ম ৮ ব্যবহার করুন)।',
      'সঙ্গে রাখুন: ১টি সাম্প্রতিক পাসপোর্ট সাইজ রঙিন ছবি, ১টি বয়সের প্রমাণপত্র এবং ১টি বসবাসের প্রমাণপত্র (আধার দেওয়া সম্পূর্ণ ঐচ্ছিক)।',
      'https://voters.eci.gov.in বা Voter Helpline App-এ অনলাইনে ফর্ম ৬ পূরণ করুন, অথবা আপনার BLO / ERO-র কাছে ফর্ম ৬ জমা দিন।',
      'আবেদনের অবস্থা জানার জন্য প্রাপ্ত Reference ID যত্ন করে সংরক্ষণ করুন।',
      'BLO-র ঠিকানা ও নথি যাচাইয়ে সহযোগিতা করুন।',
      'নাম অনুমোদিত হলে electoralsearch.eci.gov.in-এ আপনার পার্ট নম্বর ও সিরিয়াল নম্বর দেখুন এবং আসল কার্ড আসার আগে e-EPIC ডাউনলোড করুন।',
    ]),
  }),
  ta: Object.freeze({
    languageName: 'தமிழ் (Tamil)',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'வயதுத் தகுதி மற்றும் நான்கு தகுதித் தேதிகள்',
      ordinaryResidence: 'சாதாரண வசிப்பிடம் (Ordinary Residence) விளக்கம்',
      documentChecklist: 'ஆவணத் தயார்நிலைப் பட்டியல் (படிவம் 6)',
      applicationSteps: 'அதிகாரப்பூர்வ விண்ணப்பப் படிகள்',
      rollVsCard: 'வாக்காளர் பட்டியல் பதிவு vs. அச்சிடப்பட்ட வாக்காளர் அட்டை',
      officialPortals: 'அதிகாரப்பூர்வ ECI & CEO இணையதளங்கள்',
    }),
    agePlain:
      'முதல் முறை வாக்காளராகப் பதிவு செய்ய நீங்கள் இந்தியக் குடிமகனாக இருக்க வேண்டும்; மேலும் ஆண்டின் நான்கு தகுதித் தேதிகளான ஜனவரி 1, ஏப்ரல் 1, ஜூலை 1 அல்லது அக்டோபர் 1 ஆகியவற்றில் ஏதேனும் ஒன்றில் குறைந்தபட்சம் 18 வயது நிரம்பியிருக்க வேண்டும். நீங்கள் 17+ வயதினராக இருந்து வரும் தகுதித் தேதியில் 18 வயதை எட்டினால், முன்கூட்டியே படிவம் 6 சமர்ப்பிக்கலாம்.',
    ageStatutory:
      'அரசியலமைப்புப் பிரிவு 326 மற்றும் மக்கள் பிரதிநிதித்துவச் சட்டம், 1950 பிரிவுகள் 14(b), 19(a) (ஆகஸ்ட் 1, 2022 திருத்தம்) ஆகியவற்றின் கீழ் ஜனவரி 1, ஏப்ரல் 1, ஜூலை 1 அல்லது அக்டோபர் 1 அன்று 18 வயது நிறைவடைந்தவர்கள் தகுதியுடையவர்கள்.',
    residencePlain:
      'சாதாரண வசிப்பிடம் என்பது நீங்கள் வழக்கமாக வசிக்கும் மற்றும் தங்கும் இடமாகும் — ஒரு வீட்டின் உரிமையாளராக இருப்பது மட்டுமே போதுமானதல்ல. நீங்கள் ஒரு தொகுதியில் மட்டுமே பதிவு செய்ய முடியும். விடுதியில் தங்கிப் படிக்கும் மாணவர்கள் தங்கள் சொந்த ஊர் முகவரி அல்லது விடுதி முகவரி (இரண்டும் அல்ல) ஆகியவற்றில் ஒன்றைத் தேர்வு செய்யலாம். வாடகைதாரர்கள், புலம்பெயர்ந்தோர் மற்றும் வீடற்றவர்களும் BLO சரிபார்ப்பு மூலம் பதிவு செய்யலாம்.',
    residenceStatutory:
      'மக்கள் பிரதிநிதித்துவச் சட்டம், 1950 பிரிவு 20-ன் கீழ் சொத்து உரிமை மட்டும் சாதாரண வசிப்பிடமாகாது; தற்காலிக வெளியூர் பயணம் வசிப்பிடத்தைத் துண்டிக்காது; பிரிவுகள் 17 & 18 இரட்டைப் பதிவைத் தடை செய்கின்றன.',
    rollVsCardPlain:
      'வாக்காளர் பட்டியலில் (Electoral Roll) உங்கள் பெயர் சேர்க்கப்படுவதே வாக்களிக்கும் சட்டப்பூர்வ உரிமையைத் தருகிறது. பிளாஸ்டிக் வாக்காளர் அட்டை (EPIC) என்பது பின்னர் அஞ்சலில் அனுப்பப்படும் அடையாள அட்டை மட்டுமே. அட்டை இன்னும் வரவில்லை என்றாலும், வாக்காளர் பட்டியலில் பெயர் இருந்தால் voters.eci.gov.in மூலம் e-EPIC பதிவிறக்கம் செய்தோ அல்லது ECI அனுமதித்த மாற்றுப் புகைப்பட அடையாள அட்டையுடனோ வாக்களிக்கலாம்.',
    rollVsCardStatutory:
      'மக்கள் பிரதிநிதித்துவச் சட்டம், 1951 பிரிவு 62-ன் கீழ் வாக்காளர் பட்டியலில் பெயர் இருப்பதே வாக்களிக்கும் உரிமையைத் தருகிறது; PVC EPIC அட்டை வழங்கல் என்பது தனி நிர்வாகச் செயல்முறையாகும்.',
    applicationSteps: Object.freeze([
      'வேறு தொகுதியில் உங்கள் பெயர் ஏற்கனவே உள்ளதா என்பதை electoralsearch.eci.gov.in-ல் சரிபார்க்கவும் (இருந்தால் படிவம் 6 அல்ல, படிவம் 8 பயன்படுத்தவும்).',
      'தயாராக வைக்கவும்: 1 சமீபத்திய பாஸ்போர்ட் அளவு வண்ணப் புகைப்படம், 1 வயதுச் சான்று, 1 வசிப்பிடச் சான்று (ஆதார் கட்டாயமல்ல, விருப்பத் தேர்வே).',
      'https://voters.eci.gov.in அல்லது Voter Helpline App மூலம் படிவம் 6 ஆன்லைனில் சமர்ப்பிக்கவும், அல்லது BLO / ERO-விடம் நேரில் வழங்கவும்.',
      'விண்ணப்ப நிலையைத் தொடர்ந்து அறிய Reference ID எண்ணைப் பாதுகாப்பாக வைத்திருக்கவும்.',
      'BLO முகவரி மற்றும் ஆவணச் சரிபார்ப்புக்கு ஒத்துழைப்பு அளிக்கவும்.',
      'அனுமதி கிடைத்ததும் electoralsearch.eci.gov.in-ல் பாகம் மற்றும் வரிசை எண்ணைச் சரிபார்த்து, அட்டை வருவதற்கு முன் e-EPIC பதிவிறக்கம் செய்யவும்.',
    ]),
  }),
  mr: Object.freeze({
    languageName: 'मराठी (Marathi)',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'वय पात्रता आणि चार अर्हता तारखा',
      ordinaryResidence: 'सामान्य निवास (Ordinary Residence) म्हणजे काय',
      documentChecklist: 'कागदपत्र तयारी यादी (फॉर्म 6)',
      applicationSteps: 'अधिकृत अर्ज करण्याची प्रक्रिया',
      rollVsCard: 'मतदार यादीतील नोंदणी विरुद्ध प्रत्यक्ष मतदार कार्ड',
      officialPortals: 'अधिकृत ECI आणि CEO पोर्टल्स',
    }),
    agePlain:
      'मतदार नोंदणीसाठी तुम्ही भारतीय नागरिक असणे आणि वर्षातील चार अर्हता तारखांपैकी — 1 जानेवारी, 1 एप्रिल, 1 जुलै किंवा 1 ऑक्टोबर — एका तारखेला किमान 18 वर्षे पूर्ण असणे आवश्यक आहे. तुमचे वय 17+ असल्यास आणि आगामी अर्हता तारखेला तुम्ही 18 वर्षांचे होणार असाल, तर तुम्ही आधीच फॉर्म 6 भरू शकता.',
    ageStatutory:
      'संविधानाच्या कलम 326 आणि लोकप्रतिनिधित्व अधिनियम, 1950 च्या कलम 14(b) व 19(a) अंतर्गत 1 जानेवारी, 1 एप्रिल, 1 जुलै किंवा 1 ऑक्टोबर रोजी 18 वर्षे पूर्ण करणारे नागरिक पात्र ठरतात.',
    residencePlain:
      'सामान्य निवास म्हणजे जिथे तुम्ही नियमितपणे राहता आणि झोपता ते ठिकाण — केवळ घर मालकी हक्काचे असणे पुरेसे नाही. तुम्ही एकाच मतदारसंघात नोंदणी करू शकता. वसतिगृहातील विद्यार्थी घरचा पत्ता किंवा वसतिगृहाचा पत्ता (दोन्ही नाही) निवडू शकतात. भाडेकरू, स्थलांतरित आणि बेघर नागरिकही BLO पडताळणीद्वारे पात्र आहेत.',
    residenceStatutory:
      'लोकप्रतिनिधित्व अधिनियम, 1950 कलम 20 नुसार केवळ मालमत्ता मालकीमुळे सामान्य निवास सिद्ध होत नाही आणि कलम 17 व 18 अंतर्गत दुहेरी नोंदणीस मनाई आहे.',
    rollVsCardPlain:
      'मतदार यादीत (Electoral Roll) नाव असणे हाच मतदानाचा कायदेशीर हक्क देतो. प्लॅस्टिक मतदार कार्ड (EPIC) हे नंतर पोस्टाने येणारे ओळखपत्र आहे. प्रत्यक्ष कार्ड आले नसले तरी यादीत नाव असल्यास तुम्ही voters.eci.gov.in वरून e-EPIC डाउनलोड करून किंवा मान्यताप्राप्त पर्यायी फोटो ओळखपत्रासह मतदान करू शकता.',
    rollVsCardStatutory:
      'लोकप्रतिनिधित्व अधिनियम, 1951 कलम 62 अंतर्गत मतदार यादीतील नोंदणीमुळे मतदानाचा हक्क मिळतो; प्रत्यक्ष EPIC वितरण ही स्वतंत्र प्रशासकीय प्रक्रिया आहे.',
    applicationSteps: Object.freeze([
      'प्रथम electoralsearch.eci.gov.in वर तुमचे नाव आधीच इतर मतदारसंघात नाही याची खात्री करा (नाव असल्यास फॉर्म 6 ऐवजी फॉर्म 8 वापरा).',
      'तयार ठेवा: 1 अलीकडील पासपोर्ट आकाराचा रंगीत फोटो, 1 वयाचा पुरावा आणि 1 निवासाचा पुरावा (आधार देणे पूर्णपणे ऐच्छिक आहे).',
      'https://voters.eci.gov.in किंवा Voter Helpline App वर फॉर्म 6 ऑनलाइन भरा, किंवा BLO / ERO कडे जमा करा.',
      'स्थिती तपासण्यासाठी Reference ID जतन करून ठेवा.',
      'BLO च्या पत्ता व कागदपत्र पडताळणीस सहकार्य करा.',
      'मान्यता मिळाल्यानंतर electoralsearch.eci.gov.in वर भाग क्रमांक व अनुक्रमांक तपासा आणि e-EPIC डाउनलोड करा.',
    ]),
  }),
  te: Object.freeze({
    languageName: 'తెలుగు (Telugu)',
    sectionTitles: Object.freeze({
      ageAndQualifyingDates: 'వయస్సు అర్హత మరియు నాలుగు అర్హత తేదీలు',
      ordinaryResidence: 'సాధారణ నివాసం (Ordinary Residence) అర్థం',
      documentChecklist: 'పత్రాల సిద్ధత జాబితా (ఫారమ్ 6)',
      applicationSteps: 'అధికారిక దరఖాస్తు దశలు',
      rollVsCard: 'ఓటర్ల జాబితాలో నమోదు vs. భౌతిక ఓటర్ కార్డు',
      officialPortals: 'అధికారిక ECI & CEO పోర్టల్స్',
    }),
    agePlain:
      'మొదటిసారి ఓటరుగా నమోదు కావడానికి మీరు భారతీయ పౌరుడై ఉండాలి మరియు సంవత్సరంలోని నాలుగు అర్హత తేదీలలో — జనవరి 1, ఏప్రిల్ 1, జూలై 1 లేదా అక్టోబర్ 1 — ఒకదాని నాటికి కనీసం 18 సంవత్సరాలు నిండి ఉండాలి. మీకు 17+ సంవత్సరాలు ఉండి రాబోయే అర్హత తేదీకి 18 ఏళ్లు నిండితే మీరు ముందుగానే ఫారమ్ 6 సమర్పించవచ్చు.',
    ageStatutory:
      'రాజ్యాంగంలోని ఆర్టికల్ 326 మరియు ప్రజా ప్రాతినిధ్య చట్టం, 1950 సెక్షన్లు 14(b), 19(a) ప్రకారం జనవరి 1, ఏప్రిల్ 1, జూలై 1 లేదా అక్టోబర్ 1 నాటికి 18 సంవత్సరాలు పూర్తి చేసుకున్న పౌరులు అర్హులు.',
    residencePlain:
      'సాధారణ నివాసం అంటే మీరు నిత్యం నివసించే మరియు నిద్రించే ప్రదేశం — కేవలం ఇల్లు స్వంతంగా ఉండటం సరిపోదు. మీరు ఒకే నియోజకవర్గంలో మాత్రమే నమోదు చేసుకోవచ్చు. హాస్టల్ విద్యార్థులు స్వగ్రామ చిరునామా లేదా హాస్టల్ చిరునామా (రెండూ కాదు) ఎంచుకోవచ్చు. అద్దెదారులు, వలస కార్మికులు మరియు నిరాశ్రయులు కూడా BLO ధృవీకరణ ద్వారా నమోదు కావచ్చు.',
    residenceStatutory:
      'ప్రజా ప్రాతినిధ్య చట్టం, 1950 సెక్షన్ 20 ప్రకారం ఆస్తి యాజమాన్యం మాత్రమే సాధారణ నివాసం కాదు; సెక్షన్లు 17 & 18 ప్రకారం ఒకటి కంటే ఎక్కువ చోట్ల నమోదు నిషేధించబడింది.',
    rollVsCardPlain:
      'ఓటర్ల జాబితాలో (Electoral Roll) పేరు ఉండటమే మీకు ఓటు వేసే చట్టపరమైన హక్కును ఇస్తుంది. ప్లాస్టిక్ ఓటర్ కార్డు (EPIC) అనేది తర్వాత పోస్ట్ ద్వారా వచ్చే గుర్తింపు కార్డు మాత్రమే. భౌతిక కార్డు రాకపోయినా జాబితాలో పేరు ఉంటే, voters.eci.gov.in నుండి e-EPIC డౌన్‌లోడ్ చేసి లేదా ECI అనుమతించిన ప్రత్యామ్నాయ ఫోటో గుర్తింపు కార్డుతో ఓటు వేయవచ్చు.',
    rollVsCardStatutory:
      'ప్రజా ప్రాతినిధ్య చట్టం, 1951 సెక్షన్ 62 ప్రకారం ఓటర్ల జాబితాలో నమోదు ఓటు హక్కును నిర్ధారిస్తుంది; PVC EPIC జారీ అనేది ప్రత్యేక పరిపాలనా ప్రక్రియ.',
    applicationSteps: Object.freeze([
      'ముందుగా electoralsearch.eci.gov.in లో మీ పేరు ఇప్పటికే మరొక నియోజకవర్గంలో ఉందో లేదో చూడండి (ఉంటే ఫారమ్ 6 బదులు ఫారమ్ 8 వాడండి).',
      'సిద్ధంగా ఉంచండి: 1 ఇటీవలి పాస్‌పోర్ట్ సైజు రంగు ఫోటో, 1 వయస్సు రుజువు, మరియు 1 నివాస రుజువు (ఆధార్ ఇవ్వడం పూర్తిగా స్వచ్ఛందం).',
      'https://voters.eci.gov.in లేదా Voter Helpline App ద్వారా ఆన్‌లైన్‌లో ఫారమ్ 6 నింపండి, లేదా మీ BLO / ERO వద్ద సమర్పించండి.',
      'దరఖాస్తు స్థితిని ట్రాక్ చేయడానికి Reference ID భద్రపరుచుకోండి.',
      'BLO చిరునామా మరియు పత్రాల పరిశీలనకు సహకరించండి.',
      'ఆమోదం తర్వాత electoralsearch.eci.gov.in లో మీ పార్ట్ నంబర్ మరియు సీరియల్ నంబర్ చూసి, కార్డు వచ్చేలోపు e-EPIC డౌన్‌లోడ్ చేసుకోండి.',
    ]),
  }),
});

export const ORDINARY_RESIDENCE_SCENARIOS = Object.freeze({
  regular_home: Object.freeze({
    id: 'regular_home',
    title: 'Living at Family / Own Home',
    recommendedForm: 'Form 6',
    eligibleToRegisterHere: true,
    plainSummary:
      'If you regularly live and sleep at your family or personal home in India and are not registered anywhere else, apply for first-time inclusion using Form 6 at that address.',
    statutoryNote: 'Section 19(b) & Section 20, RP Act, 1950.',
    residenceProofOptions: [
      'Water / Electricity / Gas bill for at least 1 year (self or parents)',
      'Bank / Post Office passbook with current address',
      'Indian Passport',
      'Registered Sale Deed or Land Revenue Record (Kisan Bahi)',
      'Aadhaar Card (strictly voluntary)',
    ],
    warnings: [],
  }),
  student_hostel: Object.freeze({
    id: 'student_hostel',
    title: 'Student Living in Hostel / PG / College City',
    recommendedForm: 'Form 6',
    eligibleToRegisterHere: true,
    plainSummary:
      'Students living away from home for study can register EITHER at their parental home OR at their hostel / college-city address — whichever is more convenient — but NEVER at both places.',
    statutoryNote:
      'ECI Instructions on Student Enrollment under Section 20 read with Sections 17 & 18, RP Act, 1950.',
    residenceProofOptions: [
      'Bonafide student certificate / hostel allotment letter signed by Head of Institution / Warden (when applying at hostel address)',
      'Registered rent/PG agreement (if living off-campus)',
      'Parental home residence proof (if applying at native home address)',
    ],
    warnings: [
      'Never submit Form 6 at both your hostel and hometown — dual enrollment violates Sections 17 & 18 of the RP Act, 1950.',
    ],
  }),
  migrant_or_tenant: Object.freeze({
    id: 'migrant_or_tenant',
    title: 'Tenant / Migrant Worker in Rented Accommodation',
    recommendedForm: 'Form 6',
    eligibleToRegisterHere: true,
    plainSummary:
      'You do not need to own a house to register as a voter. If you live regularly in rented accommodation, you can register at that address using a rent agreement, bank passbook, utility bill, or BLO verification.',
    statutoryNote: 'Section 20(1) RP Act, 1950 (ownership is neither necessary nor sufficient).',
    residenceProofOptions: [
      'Registered Rent / Lease Deed',
      'Bank / Post Office passbook showing current rented address',
      'Water / Electricity / Gas bill (where applicable)',
      'BLO field verification & prescribed declaration when standard utility bills are in landlord’s name',
    ],
    warnings: [
      'If you were already registered in your home state/village, do NOT file Form 6 again — file Form 8 for Shifting of Residence so your old entry is cleanly transferred.',
    ],
  }),
  houseless_or_shelter: Object.freeze({
    id: 'houseless_or_shelter',
    title: 'Houseless Person / Shelter Resident',
    recommendedForm: 'Form 6',
    eligibleToRegisterHere: true,
    plainSummary:
      'Persons without a permanent house (living in shelters, pavements, or temporary settlements) have an equal right to register. Documentary address proof is not strictly required; the BLO verifies where you ordinarily sleep during field visits.',
    statutoryNote:
      'ECI Instructions on Enrolment of Homeless / Houseless Persons under Section 20 RP Act, 1950.',
    residenceProofOptions: [
      'No documentary house-ownership proof required; BLO conducts field verification (typically multiple evening/night checks) at the shelter/landmark where you ordinarily sleep.',
    ],
    warnings: [
      'Do not pay any fee or middleman; contact your local BLO or Helpline 1950 for assistance.',
    ],
  }),
  temporary_absence: Object.freeze({
    id: 'temporary_absence',
    title: 'Temporarily Away (Short Travel, Training, or Medical Stay)',
    recommendedForm: 'Form 6',
    eligibleToRegisterHere: true,
    plainSummary:
      'A short stay away from your normal home for travel, internship, training, or medical care does not break your ordinary residence. Register at your usual home where you intend to return.',
    statutoryNote: 'Section 20(1A) RP Act, 1950 (temporary absence does not interrupt ordinary residence).',
    residenceProofOptions: [
      'Standard ordinary residence proof of your regular home address',
    ],
    warnings: [],
  }),
  already_enrolled_elsewhere: Object.freeze({
    id: 'already_enrolled_elsewhere',
    title: 'Already Registered in Another Constituency (Moving Residence)',
    recommendedForm: 'Form 8',
    eligibleToRegisterHere: false,
    plainSummary:
      'If your name is already on the voter list anywhere in India, do NOT submit Form 6 as a first-time voter. Submit Form 8 ("Shifting of Residence") to move your registration to your new address.',
    statutoryNote: 'Sections 17 & 18 RP Act, 1950; Form 8 under Registration of Electors Rules, 1960.',
    residenceProofOptions: [
      'Proof of new ordinary residence + existing EPIC details (entered directly on voters.eci.gov.in)',
    ],
    warnings: [
      'Applying with Form 6 when already registered elsewhere can create duplicate roll entries, which is prohibited under Sections 17 & 18 RP Act, 1950.',
    ],
  }),
  overseas_nri_citizen: Object.freeze({
    id: 'overseas_nri_citizen',
    title: 'Overseas Indian Citizen (NRI Living Abroad)',
    recommendedForm: 'Form 6A',
    eligibleToRegisterHere: false,
    plainSummary:
      'Indian citizens who have not taken citizenship of another country and are living abroad for work or study should apply using Form 6A (Overseas Elector), not Form 6, at their Indian passport address.',
    statutoryNote: 'Section 20A RP Act, 1950; Form 6A under Registration of Electors Rules, 1960.',
    residenceProofOptions: [
      'Self-attested copy of Indian Passport pages showing photograph, Indian address, and valid foreign visa',
    ],
    warnings: [
      'Form 6 is for resident citizens in India; overseas electors must use Form 6A on voters.eci.gov.in.',
    ],
  }),
});

export const FORM_6_DOCUMENT_CATEGORIES = Object.freeze({
  photograph: Object.freeze({
    id: 'photograph',
    categoryName: 'Recent Passport-Size Colour Photograph',
    required: true,
    spec: 'Unsigned colour photograph (4.5 cm × 3.5 cm) against a light/white background.',
    acceptedDocuments: Object.freeze([
      Object.freeze({ id: 'passport_photo', label: 'Recent passport-size colour photograph' }),
    ]),
  }),
  age_proof: Object.freeze({
    id: 'age_proof',
    categoryName: 'Proof of Date of Birth / Age (Any One Self-Attested Document)',
    required: true,
    spec: 'Any one official document showing Date of Birth (if none is available for age 18–21, ECI allows parent/guru declaration or ERO verification as prescribed).',
    acceptedDocuments: Object.freeze([
      Object.freeze({ id: 'birth_certificate', label: 'Birth Certificate (Municipal / Registrar of Births & Deaths)' }),
      Object.freeze({ id: 'class_10_12_certificate', label: 'Class 10 or Class 12 Board Certificate / Marksheet with DOB' }),
      Object.freeze({ id: 'indian_passport_age', label: 'Indian Passport' }),
      Object.freeze({ id: 'pan_card', label: 'PAN Card' }),
      Object.freeze({ id: 'driving_licence', label: 'Driving Licence' }),
      Object.freeze({ id: 'aadhaar_age_voluntary', label: 'Aadhaar Card (Strictly Voluntary — optional under ECI rules)', voluntary: true }),
    ]),
  }),
  residence_proof: Object.freeze({
    id: 'residence_proof',
    categoryName: 'Proof of Ordinary Residence (Any One Self-Attested Document)',
    required: true,
    spec: 'Any one official proof for the constituency address (can be in parent’s/spouse’s name if living with them; students/houseless applicants have special ECI alternatives).',
    acceptedDocuments: Object.freeze([
      Object.freeze({ id: 'utility_bill_1yr', label: 'Water / Electricity / Gas Connection Bill (at least 1 year)' }),
      Object.freeze({ id: 'bank_post_passbook', label: 'Current Passbook of Nationalized / Scheduled Bank or Post Office' }),
      Object.freeze({ id: 'indian_passport_address', label: 'Indian Passport' }),
      Object.freeze({ id: 'registered_rent_lease', label: 'Registered Rent / Lease Deed (for tenants)' }),
      Object.freeze({ id: 'registered_sale_deed', label: 'Registered Sale Deed / Land Revenue Record (Kisan Bahi)' }),
      Object.freeze({ id: 'aadhaar_address_voluntary', label: 'Aadhaar Card (Strictly Voluntary — optional under ECI rules)', voluntary: true }),
      Object.freeze({ id: 'student_hostel_bonafide', label: 'Student Bonafide / Hostel Allotment Letter (for hostel students)' }),
      Object.freeze({ id: 'blo_field_verification', label: 'BLO Field Verification / Prescribed Declaration (for houseless or tenants without bills)' }),
    ]),
  }),
});

export const REGISTRATION_VS_PHYSICAL_CARD_COMPARISON = Object.freeze([
  Object.freeze({
    aspect: 'What it legally is',
    electoralRollRegistration: 'Official inclusion of your name in the constituency Electoral Roll (Voter List) by the ERO.',
    physicalVoterCard: 'Physical PVC Electors Photo Identity Card (EPIC) printed and dispatched as an identity document.',
  }),
  Object.freeze({
    aspect: 'Does it give the right to vote?',
    electoralRollRegistration: 'YES — your name on the current Electoral Roll is what legally entitles you to cast a vote (Sec. 62, RP Act, 1951).',
    physicalVoterCard: 'NO by itself — carrying an old physical card without your name on the current roll does NOT permit voting.',
  }),
  Object.freeze({
    aspect: 'Can you vote if the physical card has not arrived?',
    electoralRollRegistration: 'YES — once your name is on the roll and you have an EPIC number/Part & Serial No., you can vote on polling day.',
    physicalVoterCard: 'Use your downloaded digital e-EPIC (PDF with QR) or any of the ECI-notified alternative photo IDs at the polling booth.',
  }),
  Object.freeze({
    aspect: 'How to verify / obtain',
    electoralRollRegistration: 'Verify on https://electoralsearch.eci.gov.in or track your Form 6 Reference ID on https://voters.eci.gov.in.',
    physicalVoterCard: 'Dispatched via India Post after Form 6 approval & EPIC generation; digital e-EPIC is downloadable at https://voters.eci.gov.in.',
  }),
  Object.freeze({
    aspect: 'What to do if delayed or lost',
    electoralRollRegistration: 'If Form 6 is pending beyond normal revision timelines, contact your BLO / ERO or call Helpline 1950.',
    physicalVoterCard: 'Track EPIC delivery on voters.eci.gov.in, download e-EPIC, or apply for replacement EPIC via Form 8 — NEVER file a second Form 6.',
  }),
]);

export const ALTERNATIVE_POLLING_DAY_PHOTO_IDS = Object.freeze([
  'Aadhaar Card',
  'MGNREGA Job Card',
  'Passbooks with photograph issued by Bank / Post Office',
  'Health Insurance Smart Card issued under the scheme of Ministry of Labour',
  'Driving Licence',
  'PAN Card',
  'Smart Card issued by RGI under NPR',
  'Indian Passport',
  'Pension document with photograph',
  'Service Identity Cards with photograph issued to employees by Central / State Govt / PSUs / Public Limited Companies',
  'Official identity cards issued to MPs / MLAs / MLCs',
  'Unique Disability ID (UDID) Card issued by Ministry of Social Justice & Empowerment',
]);

export const OFFICIAL_VOTER_PORTALS = Object.freeze([
  Object.freeze({
    id: 'eci-voters-service-portal',
    name: "ECI Voters' Service Portal (Online Form 6, Track Status, e-EPIC)",
    authority: 'Election Commission of India (ECI)',
    category: 'application_and_tracking',
    url: 'https://voters.eci.gov.in',
    purpose: 'Submit Form 6 / 6A / 8 online, track Form 6 Reference ID, know your BLO/ERO, and download digital e-EPIC.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-electoral-search',
    name: 'ECI National Electoral Roll Search',
    authority: 'Election Commission of India (ECI)',
    category: 'roll_verification',
    url: 'https://electoralsearch.eci.gov.in',
    purpose: 'Check whether your name is included in the Electoral Roll and view your Part Number, Serial Number, and Polling Station.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-main-portal',
    name: 'Election Commission of India — Official Voter Guidance',
    authority: 'Election Commission of India (ECI)',
    category: 'official_rules',
    url: 'https://www.eci.gov.in',
    purpose: 'Official ECI manuals, revision schedules, qualifying-date notifications, and downloadable Form 6 PDFs.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'eci-sveep',
    name: 'ECI SVEEP — First-Time & Youth Voter Awareness Portal',
    authority: 'Election Commission of India (ECI)',
    category: 'youth_education',
    url: 'https://ecisveep.nic.in',
    purpose: 'Plain-language educational material, FAQs, and campus ambassador guidance for young and first-time voters.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-rp-act',
    name: 'India Code — Representation of the People Act, 1950',
    authority: 'Legislative Department, Ministry of Law & Justice',
    category: 'statutory_reference',
    url: 'https://www.indiacode.nic.in',
    purpose: 'Authoritative statutory text for Sections 14(b), 16–20 (qualifying dates, disqualifications, and ordinary residence).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-delhi',
    name: 'Chief Electoral Officer (CEO) Delhi',
    authority: 'CEO Delhi',
    category: 'state_ceo',
    url: 'https://ceodelhi.gov.in',
    purpose: 'State-level roll summary revision schedule and district ERO/BLO contacts for Delhi.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-karnataka',
    name: 'Chief Electoral Officer (CEO) Karnataka',
    authority: 'CEO Karnataka',
    category: 'state_ceo',
    url: 'https://ceo.karnataka.gov.in',
    purpose: 'State-level roll summary revision schedule and ERO/BLO contacts for Karnataka.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-maharashtra',
    name: 'Chief Electoral Officer (CEO) Maharashtra',
    authority: 'CEO Maharashtra',
    category: 'state_ceo',
    url: 'https://ceomaharashtra.gov.in',
    purpose: 'State-level electoral roll services and ERO/BLO contacts for Maharashtra.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-west-bengal',
    name: 'Chief Electoral Officer (CEO) West Bengal',
    authority: 'CEO West Bengal',
    category: 'state_ceo',
    url: 'https://ceowestbengal.nic.in',
    purpose: 'State-level electoral roll services and ERO/BLO contacts for West Bengal.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ceo-tamil-nadu',
    name: 'Chief Electoral Officer (CEO) Tamil Nadu',
    authority: 'CEO Tamil Nadu',
    category: 'state_ceo',
    url: 'https://www.elections.tn.gov.in',
    purpose: 'State-level electoral roll services and ERO/BLO contacts for Tamil Nadu.',
    lastVerified: '2026-12-17',
  }),
]);

export const OFFICIAL_HELPLINE_CHANNELS = Object.freeze({
  nationalVoterHelpline: '1950 (Toll-Free)',
  mobileApps: Object.freeze([
    'Voter Helpline App (official ECI mobile app referenced on https://voters.eci.gov.in)',
    'Saksham-ECI App (accessibility support for Persons with Disabilities)',
  ]),
});

function parseIsoParts(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return { year: y, month: m, day: d };
}

function formatIsoDate(year, month, day) {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function computeTurns18Date(dobIso) {
  const { year, month, day } = parseIsoParts(dobIso);
  const targetYear = year + 18;
  // Handle Feb 29 leap-day births cleanly when targetYear is not a leap year
  if (month === 2 && day === 29 && !isLeapYear(targetYear)) {
    return formatIsoDate(targetYear, 3, 1);
  }
  return formatIsoDate(targetYear, month, day);
}

function computeAgeYears(dobIso, refIso) {
  const dob = parseIsoParts(dobIso);
  const ref = parseIsoParts(refIso);
  let years = ref.year - dob.year;
  if (ref.month < dob.month || (ref.month === dob.month && ref.day < dob.day)) {
    years -= 1;
  }
  return years;
}

function findFirstQualifyingDateOnOrAfter(isoDate) {
  const { year } = parseIsoParts(isoDate);
  for (const y of [year, year + 1]) {
    for (const q of QUALIFYING_DATES_MM_DD) {
      const candidate = `${y}-${q.mmdd}`;
      if (isoDate <= candidate) {
        return {
          qualifyingDate: candidate,
          quarterId: q.id,
          quarterLabel: `${q.labelEn} ${y}`,
        };
      }
    }
  }
  return null;
}

function findMostRecentPassedQualifyingDate(refIso) {
  const { year } = parseIsoParts(refIso);
  const candidates = [];
  for (const y of [year - 1, year]) {
    for (const q of QUALIFYING_DATES_MM_DD) {
      const date = `${y}-${q.mmdd}`;
      if (date <= refIso) {
        candidates.push({ qualifyingDate: date, quarterId: q.id, quarterLabel: `${q.labelEn} ${y}` });
      }
    }
  }
  return candidates[candidates.length - 1] || null;
}

/**
 * Returns the four statutory qualifying dates for a given calendar year along with
 * plain-language or statutory explanations in the requested language.
 */
export function getQualifyingDatesCatalog({
  year = 2026,
  language = 'en',
  plainLanguage = true,
} = {}) {
  const safeYear = Number.isInteger(Number(year)) && Number(year) >= 1950 ? Number(year) : 2026;
  const langStyle = resolveLanguageAndStyle({ language, plainLanguage });
  const bundle = LOCALIZED_EXPLANATIONS[langStyle.resolvedLanguage];

  return {
    year: safeYear,
    statutoryRule: 'Section 14(b), Representation of the People Act, 1950 (4 qualifying dates per year)',
    qualifyingDates: QUALIFYING_DATES_MM_DD.map((q) => ({
      id: q.id,
      date: `${safeYear}-${q.mmdd}`,
      label: `${q.labelEn} ${safeYear}`,
    })),
    advance17PlusRule:
      'Citizens aged 17+ who will attain 18 years on or before an upcoming qualifying date in the cycle can submit Form 6 in advance; enrollment takes effect on that qualifying date.',
    explanation: plainLanguage ? bundle.agePlain : bundle.ageStatutory,
    languageInfo: langStyle,
  };
}

/**
 * Evaluates age eligibility and identifies the exact ECI qualifying date (1 Jan / 1 Apr / 1 Jul / 1 Oct)
 * and whether a 17+ applicant can submit an advance Form 6 application.
 *
 * Note: Raw dateOfBirth is validated and used purely for ephemeral calculation; it is NOT returned
 * in the output so exported plans never leak PII.
 */
export function evaluateAgeEligibility({
  dateOfBirth,
  referenceDate = '2026-12-17',
  language = 'en',
  plainLanguage = true,
} = {}) {
  const langStyle = resolveLanguageAndStyle({ language, plainLanguage });

  if (!isValidIsoDate(referenceDate)) {
    throw new Error('referenceDate must be a valid YYYY-MM-DD calendar date.');
  }

  const catalog = getQualifyingDatesCatalog({
    year: parseIsoParts(referenceDate).year,
    language: langStyle.resolvedLanguage,
    plainLanguage,
  });

  if (!dateOfBirth) {
    return {
      status: 'GUIDANCE_ONLY_NO_DOB',
      canApplyNow: null,
      isAdvance17PlusApplication: null,
      recommendedForm: 'Form 6',
      qualifyingDates: catalog.qualifyingDates,
      explanation: catalog.explanation,
      languageInfo: langStyle,
      dobRetained: false,
    };
  }

  if (!isValidIsoDate(dateOfBirth)) {
    throw new Error('dateOfBirth must be a valid YYYY-MM-DD calendar date.');
  }
  if (dateOfBirth > referenceDate) {
    throw new Error('dateOfBirth cannot be in the future relative to referenceDate.');
  }

  const ageYears = computeAgeYears(dateOfBirth, referenceDate);
  const turns18On = computeTurns18Date(dateOfBirth);
  const qualifyingMatch = findFirstQualifyingDateOnOrAfter(turns18On);
  const latestPassedQ = findMostRecentPassedQualifyingDate(referenceDate);

  // Advance Form 6 window covers the upcoming 4 qualifying quarters (~12 months from referenceDate).
  const refParts = parseIsoParts(referenceDate);
  const advanceHorizonDate = formatIsoDate(refParts.year + 1, refParts.month, refParts.day);

  let status;
  let canApplyNow;
  let isAdvance17PlusApplication;
  let statusSummary;

  if (turns18On <= latestPassedQ.qualifyingDate) {
    status = AGE_ELIGIBILITY_STATUSES.ELIGIBLE_NOW;
    canApplyNow = true;
    isAdvance17PlusApplication = false;
    statusSummary =
      `Age-eligible now: You are at least 18 years old and met the ${latestPassedQ.quarterLabel} (${latestPassedQ.qualifyingDate}) qualifying date. You can apply immediately with Form 6 (subject to Indian citizenship, ordinary residence, and no disqualifications).`;
  } else if (ageYears >= 18) {
    status = AGE_ELIGIBILITY_STATUSES.ELIGIBLE_NOW;
    canApplyNow = true;
    isAdvance17PlusApplication = false;
    statusSummary =
      `Age-eligible now (upcoming qualifying date ${qualifyingMatch.quarterLabel}): You are already 18 years old (${turns18On}) and can submit Form 6 immediately; your formal qualifying date for roll inclusion is ${qualifyingMatch.quarterLabel} (${qualifyingMatch.qualifyingDate}).`;
  } else if (ageYears === 17 || qualifyingMatch.qualifyingDate <= advanceHorizonDate) {
    status = AGE_ELIGIBILITY_STATUSES.ELIGIBLE_ADVANCE_17_PLUS;
    canApplyNow = true;
    isAdvance17PlusApplication = true;
    statusSummary = `Eligible for 17+ Advance Application: You turn 18 on ${turns18On}, which qualifies for the ${qualifyingMatch.quarterLabel} (${qualifyingMatch.qualifyingDate}) qualifying date. Under ECI rules, you can file Form 6 in advance now; your name will be entered into the roll once you reach 18 on that qualifying date.`;
  } else {
    status = AGE_ELIGIBILITY_STATUSES.NOT_YET_ELIGIBLE_UNDER_17;
    canApplyNow = false;
    isAdvance17PlusApplication = false;
    statusSummary = `Not yet eligible (under 17): You will turn 18 on ${turns18On} (qualifying date: ${qualifyingMatch.quarterLabel}). You can prepare documents now and submit an advance Form 6 once you turn 17 / within the upcoming 4-quarter revision cycle.`;
  }

  return {
    status,
    ageYearsOnReferenceDate: ageYears,
    turns18On,
    qualifyingDateFor18: qualifyingMatch,
    latestPassedQualifyingDate: latestPassedQ,
    canApplyNow,
    isAdvance17PlusApplication,
    recommendedForm: 'Form 6',
    statusSummary,
    explanation: catalog.explanation,
    qualifyingDates: catalog.qualifyingDates,
    languageInfo: langStyle,
    dobRetained: false,
  };
}

/**
 * Explains ECI ordinary-residence rules and evaluates a citizen's specific living scenario
 * (student hostel, migrant/tenant, houseless, temporary absence, already registered elsewhere, or NRI).
 */
export function evaluateOrdinaryResidence({
  scenarioId = 'regular_home',
  ownsPropertyOnly = false,
  alreadyEnrolledElsewhere = false,
  language = 'en',
  plainLanguage = true,
} = {}) {
  const langStyle = resolveLanguageAndStyle({ language, plainLanguage });
  const bundle = LOCALIZED_EXPLANATIONS[langStyle.resolvedLanguage];
  const resolvedScenarioId = alreadyEnrolledElsewhere
    ? 'already_enrolled_elsewhere'
    : ORDINARY_RESIDENCE_SCENARIOS[scenarioId]
      ? scenarioId
      : 'regular_home';

  const scenario = ORDINARY_RESIDENCE_SCENARIOS[resolvedScenarioId];
  const warnings = [...scenario.warnings];

  if (ownsPropertyOnly) {
    warnings.unshift(
      'Property Ownership Clarification (Sec. 20(1) RP Act, 1950): Merely owning or renting out a house in a constituency does NOT make you ordinarily resident there. Register only where you actually live and sleep regularly.',
    );
  }

  return {
    scenarioId: scenario.id,
    scenarioTitle: scenario.title,
    recommendedForm: scenario.recommendedForm,
    eligibleForFirstTimeForm6Here: scenario.recommendedForm === 'Form 6' && !ownsPropertyOnly,
    plainSummary: scenario.plainSummary,
    statutoryNote: scenario.statutoryNote,
    residenceProofOptions: [...scenario.residenceProofOptions],
    warnings,
    coreRules: Object.freeze({
      ownershipDoesNotEqualResidence: true,
      singleConstituencyOnly: true,
      temporaryAbsenceDoesNotBreakResidence: true,
    }),
    explanation: plainLanguage ? bundle.residencePlain : bundle.residenceStatutory,
    languageInfo: langStyle,
  };
}

/**
 * Builds a Form 6 document-readiness checklist, evaluating which mandatory categories
 * (photograph, age proof, residence proof) are ready and surfacing voluntary-Aadhaar
 * and alternative verification notes.
 */
export function generateDocumentReadinessChecklist({
  availableDocuments = [],
  scenarioId = 'regular_home',
  language = 'en',
  plainLanguage = true,
} = {}) {
  const langStyle = resolveLanguageAndStyle({ language, plainLanguage });
  const bundle = LOCALIZED_EXPLANATIONS[langStyle.resolvedLanguage];
  const selectedIds = new Set(
    Array.isArray(availableDocuments) ? availableDocuments.map((id) => String(id).trim()) : [],
  );

  const categories = Object.values(FORM_6_DOCUMENT_CATEGORIES).map((cat) => {
    const matchedDocs = cat.acceptedDocuments
      .filter((doc) => selectedIds.has(doc.id))
      .map((doc) => doc.label);
    return {
      id: cat.id,
      categoryName: cat.categoryName,
      required: cat.required,
      spec: cat.spec,
      isSatisfied: matchedDocs.length > 0,
      matchedDocuments: matchedDocs,
      acceptedDocuments: cat.acceptedDocuments.map((d) => ({ ...d })),
    };
  });

  const missingCategories = categories.filter((c) => !c.isSatisfied).map((c) => c.id);
  const onlyVoluntaryAadhaarSelected =
    (selectedIds.has('aadhaar_age_voluntary') || selectedIds.has('aadhaar_address_voluntary')) &&
    selectedIds.size <= 2 &&
    !selectedIds.has('birth_certificate') &&
    !selectedIds.has('class_10_12_certificate') &&
    !selectedIds.has('indian_passport_age');

  const isSpecialVerificationScenario =
    scenarioId === 'houseless_or_shelter' || scenarioId === 'student_hostel';

  let readinessStatus;
  if (missingCategories.length === 0) {
    readinessStatus = 'READY_TO_APPLY';
  } else if (
    isSpecialVerificationScenario &&
    missingCategories.length === 1 &&
    missingCategories[0] === 'residence_proof'
  ) {
    readinessStatus = 'READY_WITH_ALTERNATIVE_VERIFICATION';
  } else {
    readinessStatus = 'INCOMPLETE_CHECKLIST';
  }

  const notes = [AADHAAR_VOLUNTARY_NOTICE];
  if (onlyVoluntaryAadhaarSelected) {
    notes.push(
      'You selected Aadhaar as a document: remember Aadhaar is optional — you can always substitute a Birth Certificate, Class 10/12 Certificate, Passport, PAN, Driving Licence, or Utility/Bank document.',
    );
  }
  if (scenarioId === 'houseless_or_shelter') {
    notes.push(
      'Houseless applicants do not need documentary house proof; request BLO field verification at your regular shelter/sleeping landmark.',
    );
  }
  if (scenarioId === 'student_hostel') {
    notes.push(
      'For hostel registration, attach a bonafide certificate / hostel letter from your Principal or Warden; if applying at your hometown, use your family home proof instead.',
    );
  }

  return {
    readinessStatus,
    missingCategories,
    categories,
    applicationSteps: [...bundle.applicationSteps],
    aadhaarVoluntaryNotice: AADHAAR_VOLUNTARY_NOTICE,
    notes,
    languageInfo: langStyle,
  };
}

/**
 * Clearly explains the legal and practical difference between Electoral Roll registration
 * and receiving a physical PVC voter card (EPIC), including e-EPIC and alternative IDs.
 */
export function getRegistrationVsPhysicalCardGuide({
  language = 'en',
  plainLanguage = true,
} = {}) {
  const langStyle = resolveLanguageAndStyle({ language, plainLanguage });
  const bundle = LOCALIZED_EXPLANATIONS[langStyle.resolvedLanguage];

  return {
    corePrinciple:
      'Electoral Roll registration grants the legal right to vote; the physical PVC voter card (EPIC) is only an identity document delivered separately.',
    canVoteWithoutPhysicalCardIfOnRoll: true,
    physicalCardAloneGrantsVote: false,
    explanation: plainLanguage ? bundle.rollVsCardPlain : bundle.rollVsCardStatutory,
    comparisonTable: REGISTRATION_VS_PHYSICAL_CARD_COMPARISON.map((row) => ({ ...row })),
    eEpicGuidance: {
      portalUrl: 'https://voters.eci.gov.in',
      note: 'After your Form 6 is approved and an EPIC number is generated, you can download a digitally signed e-EPIC PDF (valid at polling stations) from https://voters.eci.gov.in using your linked mobile number.',
    },
    alternativePollingDayPhotoIds: [...ALTERNATIVE_POLLING_DAY_PHOTO_IDS],
    alternativeIdNotice:
      'If your name is on the Electoral Roll and your physical EPIC has not arrived yet, ECI notifies alternative photo identity documents (listed above) for polling-day verification. Always check the current election-specific ECI order.',
    languageInfo: langStyle,
  };
}

/**
 * Returns verified HTTPS `.gov.in` / `.nic.in` official portal links with freshness metadata.
 */
export function getOfficialPortalLinks({
  category = null,
  referenceDate = '2026-12-17',
} = {}) {
  const validLinks = [];
  let excludedInvalidCount = 0;

  for (const portal of OFFICIAL_VOTER_PORTALS) {
    if (!isValidOfficialGovUrl(portal.url)) {
      excludedInvalidCount += 1;
      continue;
    }
    if (category && portal.category !== category) {
      continue;
    }
    const freshness = evaluateSourceFreshness(portal.lastVerified, referenceDate);
    validLinks.push({
      ...portal,
      freshness,
    });
  }

  return {
    links: validLinks,
    excludedInvalidCount,
    helplines: OFFICIAL_HELPLINE_CHANNELS,
  };
}

/**
 * Builds the complete privacy-preserving First-Time Voter Registration and
 * Age-Eligibility Preparation Assistant bundle.
 */
export function buildFirstTimeVoterPrepAssistant(input = {}) {
  const guard = sanitizeVoterPrepInput(input, { allowEphemeralDob: true });
  const clean = guard.sanitized;

  const langStyle = resolveLanguageAndStyle({
    language: clean.language || 'en',
    plainLanguage: clean.plainLanguage !== undefined ? Boolean(clean.plainLanguage) : true,
  });

  const referenceDate = clean.referenceDate || '2026-12-17';
  const ageEligibility = evaluateAgeEligibility({
    dateOfBirth: clean.dateOfBirth,
    referenceDate,
    language: langStyle.resolvedLanguage,
    plainLanguage: langStyle.plainLanguage,
  });

  const ordinaryResidence = evaluateOrdinaryResidence({
    scenarioId: clean.scenarioId || 'regular_home',
    ownsPropertyOnly: Boolean(clean.ownsPropertyOnly),
    alreadyEnrolledElsewhere: Boolean(clean.alreadyEnrolledElsewhere),
    language: langStyle.resolvedLanguage,
    plainLanguage: langStyle.plainLanguage,
  });

  const documentChecklist = generateDocumentReadinessChecklist({
    availableDocuments: clean.availableDocuments || [],
    scenarioId: ordinaryResidence.scenarioId,
    language: langStyle.resolvedLanguage,
    plainLanguage: langStyle.plainLanguage,
  });

  const registrationVsPhysicalCard = getRegistrationVsPhysicalCardGuide({
    language: langStyle.resolvedLanguage,
    plainLanguage: langStyle.plainLanguage,
  });

  const officialPortals = getOfficialPortalLinks({
    category: clean.portalCategory || null,
    referenceDate,
  });

  const bundle = LOCALIZED_EXPLANATIONS[langStyle.resolvedLanguage];

  return {
    metadata: ISSUE_3341_METADATA,
    officialGuidanceDisclaimer: OFFICIAL_GUIDANCE_DISCLAIMER,
    privacyNotice: PRIVACY_MINIMIZATION_NOTICE,
    languageInfo: langStyle,
    sectionTitles: bundle.sectionTitles,
    supportedLanguages: SUPPORTED_EXPLANATION_LANGUAGES,
    ageEligibility,
    ordinaryResidence,
    documentChecklist,
    registrationVsPhysicalCard,
    officialPortals: officialPortals.links,
    excludedInvalidPortalCount: officialPortals.excludedInvalidCount,
    helplines: officialPortals.helplines,
    blockedPiiFields: guard.blockedFields,
    piiTextFlags: guard.piiTextFlags,
  };
}

/**
 * Exports a privacy-safe JSON preparation summary with zero raw DOB or prohibited PII.
 */
export function exportFirstTimeVoterGuideJson(inputOrPlan = {}) {
  const plan =
    inputOrPlan &&
    inputOrPlan.metadata &&
    inputOrPlan.metadata.issueNumber === 3341
      ? inputOrPlan
      : buildFirstTimeVoterPrepAssistant(inputOrPlan);

  return JSON.stringify(plan, null, 2);
}

/**
 * Generates an XSS-safe printable HTML reference guide in the selected language.
 */
export function buildPrintableFirstTimeVoterGuideHtml(inputOrPlan = {}) {
  const plan =
    inputOrPlan &&
    inputOrPlan.metadata &&
    inputOrPlan.metadata.issueNumber === 3341
      ? inputOrPlan
      : buildFirstTimeVoterPrepAssistant(inputOrPlan);

  const langCode = plan.languageInfo?.resolvedLanguage || 'en';
  const titles = plan.sectionTitles;

  const qualifyingRows = plan.ageEligibility.qualifyingDates
    .map((q) => `<tr><td>${escapeHtml(q.label)}</td><td>${escapeHtml(q.date)}</td></tr>`)
    .join('');

  const checklistRows = plan.documentChecklist.categories
    .map(
      (c) =>
        `<tr><td>${escapeHtml(c.categoryName)}</td><td>${escapeHtml(c.isSatisfied ? 'Ready' : 'Pending')}</td><td>${escapeHtml(c.acceptedDocuments.map((d) => d.label).join('; '))}</td></tr>`,
    )
    .join('');

  const stepItems = plan.documentChecklist.applicationSteps
    .map((step) => `<li>${escapeHtml(step)}</li>`)
    .join('');

  const comparisonRows = plan.registrationVsPhysicalCard.comparisonTable
    .map(
      (r) =>
        `<tr><td>${escapeHtml(r.aspect)}</td><td>${escapeHtml(r.electoralRollRegistration)}</td><td>${escapeHtml(r.physicalVoterCard)}</td></tr>`,
    )
    .join('');

  const portalItems = plan.officialPortals
    .map(
      (p) =>
        `<li><strong>${escapeHtml(p.name)}</strong> (${escapeHtml(p.authority)}): ${escapeHtml(p.url)} — ${escapeHtml(p.purpose)}</li>`,
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="${escapeHtml(langCode)}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(ISSUE_3341_METADATA.title)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; line-height: 1.5; margin: 24px; color: #111827; }
  h1, h2 { color: #0f172a; }
  .notice { border: 1px solid #cbd5e1; background: #f8fafc; padding: 12px; margin-bottom: 14px; border-radius: 6px; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; vertical-align: top; }
  th { background: #f1f5f9; }
</style>
</head>
<body>
  <h1>${escapeHtml(ISSUE_3341_METADATA.title)}</h1>
  <div class="notice">${escapeHtml(plan.officialGuidanceDisclaimer)}</div>
  <div class="notice">${escapeHtml(plan.privacyNotice)}</div>

  <h2>1. ${escapeHtml(titles.ageAndQualifyingDates)}</h2>
  <p>${escapeHtml(plan.ageEligibility.explanation)}</p>
  ${plan.ageEligibility.statusSummary ? `<p><strong>Status:</strong> ${escapeHtml(plan.ageEligibility.statusSummary)}</p>` : ''}
  <table>
    <thead><tr><th>Qualifying Date</th><th>Calendar Date</th></tr></thead>
    <tbody>${qualifyingRows}</tbody>
  </table>

  <h2>2. ${escapeHtml(titles.ordinaryResidence)}</h2>
  <p>${escapeHtml(plan.ordinaryResidence.explanation)}</p>
  <p><strong>Scenario (${escapeHtml(plan.ordinaryResidence.scenarioTitle)} — ${escapeHtml(plan.ordinaryResidence.recommendedForm)}):</strong> ${escapeHtml(plan.ordinaryResidence.plainSummary)}</p>

  <h2>3. ${escapeHtml(titles.documentChecklist)}</h2>
  <table>
    <thead><tr><th>Category</th><th>Status</th><th>Accepted Documents</th></tr></thead>
    <tbody>${checklistRows}</tbody>
  </table>
  <p>${escapeHtml(plan.documentChecklist.aadhaarVoluntaryNotice)}</p>

  <h2>4. ${escapeHtml(titles.applicationSteps)}</h2>
  <ol>${stepItems}</ol>

  <h2>5. ${escapeHtml(titles.rollVsCard)}</h2>
  <p>${escapeHtml(plan.registrationVsPhysicalCard.explanation)}</p>
  <table>
    <thead><tr><th>Dimension</th><th>Electoral Roll Registration</th><th>Physical Voter Card (EPIC)</th></tr></thead>
    <tbody>${comparisonRows}</tbody>
  </table>

  <h2>6. ${escapeHtml(titles.officialPortals)} (Helpline: ${escapeHtml(plan.helplines.nationalVoterHelpline)})</h2>
  <ul>${portalItems}</ul>
</body>
</html>`;
}
