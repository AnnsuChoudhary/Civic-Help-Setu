/**
 * Public Hearing Notice and Citizen Objection Submission Readiness Hub (#3811)
 *
 * Explicit domain models, multilingual content (en/hi/bn/ta), plain-language steps,
 * glossary, role-specific checklists, and realistic/edge-case fixtures.
 *
 * Guardrails:
 * - Official records are strictly separated from community-submitted observations.
 * - Never infer eligibility, deadlines, fees/amounts, or legal outcomes without a
 *   current verified authoritative source.
 * - Unknown, unavailable, stale, and conflicting data are represented explicitly.
 * - No credentials or sensitive personal data (Aadhaar, PAN, phone, email, OTP, bank).
 */

import { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS } from './jurisdictions.js';

export { INDIAN_STATES_AND_UTS, JURISDICTION_LEVEL_LABELS };

export const SCHEMA_VERSION = 1;

export const SOURCE_RECORD_KIND = Object.freeze({
  OFFICIAL_RECORD: 'OFFICIAL_RECORD',
  COMMUNITY_OBSERVATION: 'COMMUNITY_OBSERVATION',
});

export const VERIFICATION_STATUS = Object.freeze({
  VERIFIED: 'VERIFIED',
  STALE: 'STALE',
  UNVERIFIED: 'UNVERIFIED',
  CONFLICTING: 'CONFLICTING',
  INCOMPLETE: 'INCOMPLETE',
});

export const EFFECTIVE_LIFECYCLE_STATUS = Object.freeze({
  CURRENT: 'CURRENT',
  HISTORICAL: 'HISTORICAL',
  FUTURE_EFFECTIVE: 'FUTURE_EFFECTIVE',
  SUPERSEDED: 'SUPERSEDED',
  AMENDED: 'AMENDED',
  UNKNOWN: 'UNKNOWN',
});

export const SERVICE_CATEGORIES = Object.freeze({
  URBAN_PLANNING_ZONING: {
    id: 'URBAN_PLANNING_ZONING',
    label: 'Urban Planning & Master Plan Zoning',
    plainLabel: 'City land-use & zoning changes',
  },
  ENVIRONMENTAL_CLEARANCE: {
    id: 'ENVIRONMENTAL_CLEARANCE',
    label: 'Environmental Impact & Public Hearing',
    plainLabel: 'Environment & pollution public hearings',
  },
  MUNICIPAL_TARIFF_TAX: {
    id: 'MUNICIPAL_TARIFF_TAX',
    label: 'Municipal Tariff, Tax & Fee Revision',
    plainLabel: 'Water, property tax & local fee notices',
  },
  INFRASTRUCTURE_LAND_ACQUISITION: {
    id: 'INFRASTRUCTURE_LAND_ACQUISITION',
    label: 'Public Infrastructure & Land Acquisition',
    plainLabel: 'Road, metro & land-acquisition hearings',
  },
  CIVIC_BYLAW_CONSULTATION: {
    id: 'CIVIC_BYLAW_CONSULTATION',
    label: 'Draft Civic Bylaw & Ward Consultation',
    plainLabel: 'Draft local rules & ward consultations',
  },
});

export const PARTICIPANT_ROLES = Object.freeze({
  RESIDENT_CITIZEN: {
    id: 'RESIDENT_CITIZEN',
    label: 'Affected Resident / Individual Citizen',
  },
  RWA_COMMUNITY_ORG: {
    id: 'RWA_COMMUNITY_ORG',
    label: 'RWA / Community Collective',
  },
  TENANT_LIVELIHOOD_STAKEHOLDER: {
    id: 'TENANT_LIVELIHOOD_STAKEHOLDER',
    label: 'Tenant, Vendor or Livelihood Stakeholder',
  },
  ACCESSIBILITY_PROXY_ADVOCATE: {
    id: 'ACCESSIBILITY_PROXY_ADVOCATE',
    label: 'Accessibility Proxy / Caregiver / Legal Aid',
  },
});

export const OBSERVATION_VISIBILITY = Object.freeze({
  PRIVATE: 'PRIVATE',
  SHARED_PENDING_MODERATION: 'SHARED_PENDING_MODERATION',
  MODERATED_PUBLIC: 'MODERATED_PUBLIC',
  REJECTED: 'REJECTED',
});

export const REVIEW_QUEUE_TYPE = Object.freeze({
  CORRECTION: 'CORRECTION',
  CONFLICT: 'CONFLICT',
  OUTDATED_ENTRY: 'OUTDATED_ENTRY',
  DUPLICATE_REPORT: 'DUPLICATE_REPORT',
});

export const REVIEW_QUEUE_STATUS = Object.freeze({
  PENDING_REVIEW: 'PENDING_REVIEW',
  RESOLVED_APPROVED: 'RESOLVED_APPROVED',
  RESOLVED_CONFLICT: 'RESOLVED_CONFLICT',
  MARKED_OUTDATED: 'MARKED_OUTDATED',
  MARKED_DUPLICATE: 'MARKED_DUPLICATE',
  DISMISSED: 'DISMISSED',
});

export const MILESTONE_TYPES = Object.freeze([
  { id: 'notice_reviewed', label: 'Reviewed official notice & source dates' },
  { id: 'amendments_checked', label: 'Checked corrigendum & amendment history' },
  { id: 'hearing_attended', label: 'Attended public hearing / consultation' },
  { id: 'objection_drafted', label: 'Drafted factual objection points' },
  { id: 'objection_submitted', label: 'Submitted written objection to authority' },
  { id: 'proof_logged', label: 'Logged acknowledgement / diary receipt' },
  { id: 'follow_up_checked', label: 'Checked post-hearing minutes / status' },
]);

export const STALE_VERIFICATION_DAYS = 90;

export const AUTHORITATIVE_GUARDRAIL_NOTICE =
  'Civic Help Setu organizes public hearing notices and citizen objection drafts for readiness. It never infers eligibility, deadlines, fees, or legal outcomes without a current, verified authoritative source.';

export const PRIVACY_GUARDRAIL_NOTICE =
  'Do not enter passwords, OTPs, Aadhaar, PAN, Voter ID, Passport, phone numbers, email addresses, or bank details. User reports and milestones stay private on this device unless explicitly shared for moderation.';

export const SUPPORTED_HUB_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
]);

export const HUB_TRANSLATIONS = Object.freeze({
  en: {
    eyebrow: 'Jurisdiction-Aware Civic Readiness · NSOC26',
    title: 'Public Hearing Notice & Citizen Objection Readiness Hub',
    subtitle:
      'Verify official notices, inspect hearing schedules and amendment history, draft grounded objections, and maintain private submission proofs and case chronologies.',
    lowBandwidthOn: 'Low-Bandwidth Mode: ON (Text-first, offline cache)',
    lowBandwidthOff: 'Low-Bandwidth Mode: OFF',
    plainLanguageLabel: 'Plain-language mode',
    tabs: {
      catalogue: '1. Notice Catalogue & Hearings',
      guidance: '2. Steps, Glossary & Checklists',
      drafter: '3. Objection Drafter & Proof Log',
      chronology: '4. Private Milestones & Chronology',
      observations: '5. Community Observations',
      review: '6. Human Review Queue & Audit',
    },
    badges: {
      official: 'Official Record',
      community: 'Community Observation (Non-Official)',
      verified: 'Verified Source',
      stale: 'Stale Source — Verification Overdue',
      conflicting: 'Conflicting Information — Review Required',
      incomplete: 'Incomplete / Unknown Fields',
      unverified: 'Unverified — Not Authoritative',
      privateOnly: 'Private (Visible only to you)',
    },
    unknownText: 'Unknown / Unavailable from authoritative source',
    noInferenceNotice:
      'Eligibility, deadlines, fees, or legal outcomes are NOT inferred when the authoritative source is missing, stale, or conflicting.',
  },
  hi: {
    eyebrow: 'क्षेत्राधिकार-जागरूक नागरिक तैयारी · NSOC26',
    title: 'जन सुनवाई सूचना एवं नागरिक आपत्ति तैयारी केंद्र',
    subtitle:
      'आधिकारिक सूचनाओं की जांच करें, सुनवाई विवरण और संशोधन इतिहास देखें, तथ्यात्मक आपत्ति तैयार करें और निजी सबमिशन प्रमाण व केस समयरेखा सहेजें।',
    lowBandwidthOn: 'कम-बैंडविड्थ मोड: चालू (सरल पाठ, ऑफ़लाइन कैश)',
    lowBandwidthOff: 'कम-बैंडविड्थ मोड: बंद',
    plainLanguageLabel: 'सरल भाषा मोड',
    tabs: {
      catalogue: '1. सूचना सूची एवं सुनवाई',
      guidance: '2. चरण, शब्दावली एवं जाँच सूची',
      drafter: '3. आपत्ति प्रारूप एवं प्रमाण लॉग',
      chronology: '4. निजी मील के पत्थर एवं समयरेखा',
      observations: '5. सामुदायिक अवलोकन',
      review: '6. मानव समीक्षा कतार एवं ऑडिट',
    },
    badges: {
      official: 'आधिकारिक अभिलेख',
      community: 'सामुदायिक अवलोकन (गैर-आधिकारिक)',
      verified: 'सत्यापित स्रोत',
      stale: 'पुराना स्रोत — पुनः सत्यापन आवश्यक',
      conflicting: 'परस्पर विरोधी जानकारी — समीक्षा आवश्यक',
      incomplete: 'अपूर्ण / अज्ञात विवरण',
      unverified: 'असत्यापित — आधिकारिक नहीं',
      privateOnly: 'निजी (केवल आपको दिखाई देता है)',
    },
    unknownText: 'अज्ञात / आधिकारिक स्रोत से उपलब्ध नहीं',
    noInferenceNotice:
      'जब आधिकारिक स्रोत अनुपस्थित, पुराना या विरोधाभासी हो, तो पात्रता, समय-सीमा, शुल्क या कानूनी परिणाम का अनुमान नहीं लगाया जाता है।',
  },
  bn: {
    eyebrow: 'অধিক্ষেত্র-সচেতন নাগরিক প্রস্তুতি · NSOC26',
    title: 'গণশুনানি বিজ্ঞপ্তি ও নাগরিক আপত্তি প্রস্তুতি কেন্দ্র',
    subtitle:
      'সরকারি বিজ্ঞপ্তি যাচাই করুন, শুনানির বিবরণ ও সংশোধনের ইতিহাস দেখুন, তথ্যভিত্তিক আপত্তি খসড়া তৈরি করুন এবং ব্যক্তিগত জমার প্রমাণ ও কালানুক্রম সংরক্ষণ করুন।',
    lowBandwidthOn: 'লো-ব্যান্ডউইথ মোড: চালু (সংক্ষিপ্ত পাঠ, অফলাইন ক্যাশ)',
    lowBandwidthOff: 'লো-ব্যান্ডউইথ মোড: বন্ধ',
    plainLanguageLabel: 'সহজ ভাষা মোড',
    tabs: {
      catalogue: '১. বিজ্ঞপ্তি তালিকা ও শুনানি',
      guidance: '২. ধাপ, শব্দকোষ ও চেকলিস্ট',
      drafter: '৩. আপত্তি খসড়া ও প্রমাণ লগ',
      chronology: '৪. ব্যক্তিগত মাইলফলক ও কালানুক্রম',
      observations: '৫. কমিউনিটি পর্যবেক্ষণ',
      review: '৬. মানব পর্যালোচনা সারি ও অডিট',
    },
    badges: {
      official: 'সরকারি নথি',
      community: 'কমিউনিটি পর্যবেক্ষণ (বেসরকারি)',
      verified: 'যাচাইকৃত উৎস',
      stale: 'পুরোনো উৎস — পুনরায় যাচাই প্রয়োজন',
      conflicting: 'পরস্পরবিরোধী তথ্য — পর্যালোচনা প্রয়োজন',
      incomplete: 'অসম্পূর্ণ / অজানা তথ্য',
      unverified: 'অযাচাইকৃত — প্রামাণ্য নয়',
      privateOnly: 'ব্যক্তিগত (শুধুমাত্র আপনার জন্য)',
    },
    unknownText: 'অজানা / প্রামাণ্য উৎস থেকে উপলব্ধ নয়',
    noInferenceNotice:
      'প্রামাণ্য উৎস অনুপস্থিত, পুরোনো বা পরস্পরবিরোধী হলে যোগ্যতা, সময়সীমা, ফি বা আইনি ফলাফল অনুমান করা হয় না।',
  },
  ta: {
    eyebrow: 'அதிகார வரம்பு விழிப்புணர்வு · NSOC26',
    title: 'பொது விசாரணை அறிவிப்பு மற்றும் குடிமக்கள் ஆட்சேபனை மையம்',
    subtitle:
      'அதிகாரப்பூர்வ அறிவிப்புகளை சரிபார்க்கவும், விசாரணை விவரங்கள் மற்றும் திருத்த வரலாற்றை பார்க்கவும், ஆதாரபூர்வமான ஆட்சேபனைகளை உருவாக்கி தனிப்பட்ட காலவரிசையை சேமிக்கவும்.',
    lowBandwidthOn: 'குறைந்த அலைவரிசை பயன்முறை: இயக்கப்பட்டது',
    lowBandwidthOff: 'குறைந்த அலைவரிசை பயன்முறை: நிறுத்தப்பட்டது',
    plainLanguageLabel: 'எளிய மொழி பயன்முறை',
    tabs: {
      catalogue: '1. அறிவிப்பு பட்டியல் & விசாரணைகள்',
      guidance: '2. படிகள், சொற்களஞ்சியம் & சரிபார்ப்பு',
      drafter: '3. ஆட்சேபனை வரைவு & ஆதார பதிவு',
      chronology: '4. தனிப்பட்ட மைல்கற்கள் & காலவரிசை',
      observations: '5. சமூக அவதானிப்புகள்',
      review: '6. மனித மறுஆய்வு வரிசை & தணிக்கை',
    },
    badges: {
      official: 'அதிகாரப்பூர்வ பதிவு',
      community: 'சமூக அவதானிப்பு (அதிகாரப்பூர்வமற்றது)',
      verified: 'சரிபார்க்கப்பட்ட ஆதாரம்',
      stale: 'பழைய ஆதாரம் — மறுசரிபார்ப்பு தேவை',
      conflicting: 'முரண்பட்ட தகவல் — ஆய்வு தேவை',
      incomplete: 'முழுமையற்ற / அறியப்படாத விவரம்',
      unverified: 'சரிபார்க்கப்படாதது',
      privateOnly: 'தனிப்பட்டது (உங்களுக்கு மட்டுமே)',
    },
    unknownText: 'தெரியவில்லை / அதிகாரப்பூர்வ ஆதாரத்தில் இல்லை',
    noInferenceNotice:
      'தற்போதைய அதிகாரப்பூர்வ ஆதாரம் இல்லாதபோது தகுதி, காலக்கெடு, கட்டணம் அல்லது சட்ட முடிவுகள் கணிக்கப்பட மாட்டாது.',
  },
});

export const PLAIN_LANGUAGE_STEPS = Object.freeze([
  {
    stepNumber: 1,
    id: 'verify-notice',
    title: 'Verify the official notice and jurisdiction',
    plainSummary:
      'Check which authority issued the notice, which state/district/ward it covers, and when it was published and last verified.',
    actionTip: 'Do not rely on forwarded messages alone. Open the official .gov.in or .nic.in link and verify the reference number.',
  },
  {
    stepNumber: 2,
    id: 'check-amendments',
    title: 'Inspect corrigenda and amendment history',
    plainSummary:
      'Authorities often issue corrigenda that change the hearing venue, date, or objection closing date. Check whether a newer notice supersedes an older one.',
    actionTip: 'If two notices conflict or the source is stale, flag it for human review and avoid assuming a deadline.',
  },
  {
    stepNumber: 3,
    id: 'prepare-role-checklist',
    title: 'Complete your role-specific readiness checklist',
    plainSummary:
      'Gather non-sensitive reference details (such as plot/ward/survey number, clause reference, and supporting civic documents) suited to your participant role.',
    actionTip: 'Keep private drafts free of passwords, OTPs, Aadhaar, or bank numbers.',
  },
  {
    stepNumber: 4,
    id: 'draft-grounded-objection',
    title: 'Draft a structured, factual objection',
    plainSummary:
      'Cite the exact notice reference number, section/clause, factual impact on your locality or service, and the specific modification requested.',
    actionTip: 'Focus on verifiable facts (map sheets, tariff tables, environmental metrics, accessibility barriers).',
  },
  {
    stepNumber: 5,
    id: 'log-submission-proof',
    title: 'Submit via official channel and log proof privately',
    plainSummary:
      'Submit through the channel listed in the official notice (portal, email desk, registered post, or hearing counter) and record your masked diary or receipt reference.',
    actionTip: 'Download your timestamped chronology in JSON or Markdown for personal follow-up.',
  },
]);

export const PUBLIC_HEARING_GLOSSARY = Object.freeze([
  {
    id: 'public-hearing',
    term: 'Public Hearing (Jan Sunwai / Statutory Hearing)',
    category: 'process',
    plainDefinition:
      'A scheduled official meeting where residents and stakeholders can present spoken or written feedback before a final civic decision is notified.',
    translations: {
      hi: 'जन सुनवाई: एक निर्धारित आधिकारिक बैठक जहाँ नागरिक अंतिम निर्णय से पहले मौखिक या लिखित सुझाव/आपत्ति रख सकते हैं।',
      bn: 'গণশুনানি: নির্ধারিত সরকারি সভা যেখানে চূড়ান্ত সিদ্ধান্তের আগে নাগরিকরা মতামত বা আপত্তি জানাতে পারেন।',
      ta: 'பொது விசாரணை: இறுதி முடிவுக்கு முன் குடிமக்கள் கருத்து அல்லது ஆட்சேபனையைத் தெரிவிக்க அமைக்கப்படும் அதிகாரப்பூர்வ கூட்டம்.',
    },
  },
  {
    id: 'corrigendum',
    term: 'Corrigendum / Addendum',
    category: 'amendment',
    plainDefinition:
      'An official correction (corrigendum) or addition (addendum) issued after a notice is published—for example, extending the objection deadline or changing the hearing venue.',
    translations: {
      hi: 'शुद्धिपत्र / परिशिष्ट: मूल सूचना में आधिकारिक सुधार या अतिरिक्त जानकारी (जैसे समय-सीमा बढ़ाना या स्थान बदलना)।',
      bn: 'শুদ্ধিপত্র / সংযোজন: মূল বিজ্ঞপ্তিতে সরকারি সংশোধন বা সংযোজন (যেমন সময়সীমা বৃদ্ধি বা স্থান পরিবর্তন)।',
      ta: 'திருத்த அறிவிப்பு / இணைப்பு: முதன்மை அறிவிப்பில் காலக்கெடு நீட்டிப்பு அல்லது இட மாற்றம் போன்ற அதிகாரப்பூர்வ திருத்தம்.',
    },
  },
  {
    id: 'supersession',
    term: 'Supersession (Superseded Notice)',
    category: 'amendment',
    plainDefinition:
      'When a newer official notice replaces an earlier one. Superseded notices stay in history for auditability but are no longer current rules.',
    translations: {
      hi: 'अधिक्रमण: जब कोई नई आधिकारिक सूचना पुरानी सूचना का स्थान लेती है। पुरानी सूचना इतिहास में रहती है पर वर्तमान नियम नहीं होती।',
      bn: 'প্রতিস্থাপন: নতুন সরকারি বিজ্ঞপ্তি পুরোনো বিজ্ঞপ্তিকে প্রতিস্থাপন করলে পুরোনোটি কেবল ইতিহাসে থাকে।',
      ta: 'மாற்றீடு: புதிய அதிகாரப்பூர்வ அறிவிப்பு பழைய அறிவிப்பை மாற்றியமைப்பது.',
    },
  },
  {
    id: 'locus-standi',
    term: 'Affected Person / Stakeholder',
    category: 'eligibility',
    plainDefinition:
      'Who the official notice allows to file objections (e.g., residents of a ward, utility consumers, or any member of the public). Always verify directly from the notice text.',
    translations: {
      hi: 'प्रभावित व्यक्ति / हितधारक: आधिकारिक सूचना के अनुसार कौन आपत्ति दर्ज कर सकता है। इसे हमेशा मूल सूचना से जांचें।',
      bn: 'প্রভাবিত ব্যক্তি / অংশীজন: সরকারি বিজ্ঞপ্তি অনুযায়ী কারা আপত্তি জানাতে পারবেন তা মূল বিজ্ঞপ্তি থেকে যাচাই করুন।',
      ta: 'பாதிக்கப்பட்ட நபர் / பங்குதாரர்: அறிவிப்பின்படி யார் ஆட்சேபனை தெரிவிக்கலாம் என்பதை அசல் அறிவிப்பிலிருந்து சரிபார்க்கவும்.',
    },
  },
  {
    id: 'acknowledgement-receipt',
    term: 'Acknowledgement / Diary Reference',
    category: 'proof',
    plainDefinition:
      'A stamped diary number, portal token, or postal tracking reference proving you delivered your objection. Keep only masked references without sensitive IDs.',
    translations: {
      hi: 'पावती / डायरी संदर्भ संख्या: आपत्ति जमा करने का प्रमाण (जैसे डायरी नंबर या डाक रसीद)। संवेदनशील आईडी के बिना केवल संदर्भ सहेजें।',
      bn: 'প্রাপ্তিস্বীকার / ডায়েরি নম্বর: আপত্তি জমা দেওয়ার প্রমাণ। সংবেদনশীল তথ্য ছাড়া কেবল রেফারেন্স সংরক্ষণ করুন।',
      ta: 'ஒப்புதல் / டைரி எண்: ஆட்சேபனை சமர்ப்பித்ததற்கான சான்று. தனிப்பட்ட அடையாள எண்கள் இன்றி குறிப்பை மட்டும் சேமிக்கவும்.',
    },
  },
  {
    id: 'community-vs-official',
    term: 'Official Record vs. Community Observation',
    category: 'verification',
    plainDefinition:
      'Official records come from authoritative government notices with source URLs and verification dates. Community observations are citizen notes (like ramp accessibility or link errors) and are never treated as official deadlines.',
    translations: {
      hi: 'आधिकारिक अभिलेख बनाम सामुदायिक अवलोकन: आधिकारिक अभिलेख सरकारी स्रोतों से आते हैं; सामुदायिक अवलोकन नागरिकों के नोट्स हैं और आधिकारिक नियम नहीं हैं।',
      bn: 'সরকারি নথি বনাম কমিউনিটি পর্যবেক্ষণ: সরকারি নথি প্রামাণ্য উৎস থেকে আসে; কমিউনিটি পর্যবেক্ষণ কখনোই সরকারি সময়সীমা নয়।',
      ta: 'அதிகாரப்பூர்வ பதிவு எதிர் சமூக அவதானிப்பு: சமூக அவதானிப்புகள் குடிமக்கள் குறிப்புகள் மட்டுமே; அவை அதிகாரப்பூர்வ காலக்கெடு அல்ல.',
    },
  },
]);

export const ROLE_CHECKLISTS = Object.freeze({
  RESIDENT_CITIZEN: [
    { id: 'rc-1', required: true, label: 'Confirm notice applies to your exact state, district, and ward/zone' },
    { id: 'rc-2', required: true, label: 'Verify publication, effective, and last-verified dates on official portal' },
    { id: 'rc-3', required: true, label: 'Note the exact clause/schedule/proposal number you are objecting to' },
    { id: 'rc-4', required: false, label: 'Check whether a corrigendum changed the hearing venue or closing date' },
    { id: 'rc-5', required: true, label: 'Record masked submission receipt/diary number after filing' },
  ],
  RWA_COMMUNITY_ORG: [
    { id: 'rwa-1', required: true, label: 'Verify collective/association authorization minutes (no sensitive member IDs)' },
    { id: 'rwa-2', required: true, label: 'Cross-check ward/sector boundaries against official gazette schedule' },
    { id: 'rwa-3', required: true, label: 'Consolidate factual neighbourhood impacts with clause citations' },
    { id: 'rwa-4', required: false, label: 'Request spoken-slot registration in advance if notice specifies speaker limits' },
    { id: 'rwa-5', required: true, label: 'Archive stamped collective submission proof and hearing attendance log' },
  ],
  TENANT_LIVELIHOOD_STAKEHOLDER: [
    { id: 'tls-1', required: true, label: 'Check if notice allows non-owner occupants, tenants, or street vendors to object' },
    { id: 'tls-2', required: true, label: 'Document non-sensitive locality/market/ward impact without sharing personal IDs' },
    { id: 'tls-3', required: false, label: 'Verify whether fee exemptions or hearing language translation are stated in notice' },
    { id: 'tls-4', required: true, label: 'Log written acknowledgement receipt or postal dispatch tracking reference' },
  ],
  ACCESSIBILITY_PROXY_ADVOCATE: [
    { id: 'apa-1', required: true, label: 'Confirm whether written proxy/representative submission is permitted by the notice' },
    { id: 'apa-2', required: true, label: 'Check hearing venue accessibility (ramps, ground-floor access, sign/caption support)' },
    { id: 'apa-3', required: true, label: 'Prepare plain-language or large-print copy of objection draft for hearing day' },
    { id: 'apa-4', required: false, label: 'Flag any missing venue accessibility details as a community observation' },
  ],
});

/**
 * Fixtures covering:
 * 1. Verified current notices across State/District/Local/National levels
 * 2. Amended notice with multi-step corrigendum history
 * 3. Stale source notice (>90 days since verification)
 * 4. Conflicting notices (same authority/subject/geography with conflicting dates/unlinked overlap)
 * 5. Incomplete notice (missing official URL, unknown deadline, unknown fee)
 * 6. Future-effective & Historical/Expired notices
 */
export const OFFICIAL_NOTICE_FIXTURES = Object.freeze([
  {
    id: 'phn-mh-mumbai-dp-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'BMC/TP/2026/PH-114',
    title: 'Draft Ward-Level Coastal Open Space Zoning Modification & Public Hearing Notice',
    authority: {
      name: 'Brihanmumbai Municipal Corporation (Town Planning Department)',
      level: 'local',
      department: 'Development Plan & Town Planning Cell',
      statutoryMandate: 'Maharashtra Regional and Town Planning Act, 1966 (Section 37)',
      submissionChannel: 'Written objections to Chief Engineer (DP), BMC Head Office & official portal',
    },
    geography: {
      jurisdictionLevel: 'local',
      jurisdictionCode: 'IN-MH-MUM',
      state: 'Maharashtra',
      district: 'Mumbai',
      localBody: 'Brihanmumbai Municipal Corporation (Ward H-West)',
    },
    serviceCategory: 'URBAN_PLANNING_ZONING',
    effectivePeriod: {
      publicationDate: '2026-11-10',
      effectiveFrom: '2026-11-10T00:00:00+05:30',
      effectiveTo: '2027-01-15T23:59:59+05:30',
      objectionDeadline: '2027-01-10',
      lastVerifiedAt: '2026-12-12',
    },
    hearingDetails: {
      scheduledDate: '2027-01-05',
      timeWindow: '11:00 AM - 02:30 PM IST',
      venue: 'Municipal Ward Office Auditorium, Bandra West, Mumbai',
      mode: 'HYBRID',
      accessibilityNotes: 'Ground-floor hall; wheelchair ramp listed in official annexure.',
    },
    officialSourceUrl: 'https://portal.mcgm.gov.in/irj/portal/anonymous/qlpublicnotice-dp-2026-114',
    sourceTitle: 'BMC Official Gazette & Town Planning Public Notices',
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    eligibilityRule: 'Any affected resident, landowner, tenant, or civic association in Ward H-West per Section 37 notice.',
    statutoryFee: 'No statutory fee stated in official notice for filing written objections.',
    legalOutcomeNote: 'Objections are considered by the Planning Committee before State Government sanction; filing does not stay existing approved rules.',
    languagesAvailable: ['en', 'hi'],
    plainSummary:
      'Proposes converting Plot CTS-412 buffer strip from open green reservation to civic utility use. Residents can submit written objections by 10 Jan 2027.',
    amendmentHistory: [
      {
        amendmentId: 'amd-mh-01',
        type: 'ORIGINAL_NOTICE',
        referenceNo: 'BMC/TP/2026/PH-114',
        date: '2026-11-10',
        summary: 'Initial public notice published with 30-day objection window ending 2026-12-15.',
        officialSourceUrl: 'https://portal.mcgm.gov.in/irj/portal/anonymous/qlpublicnotice-dp-2026-114',
      },
      {
        amendmentId: 'amd-mh-02',
        type: 'CORRIGENDUM',
        referenceNo: 'BMC/TP/2026/PH-114/CORR-1',
        date: '2026-12-02',
        summary: 'Corrigendum-1 extended objection deadline from 2026-12-15 to 2027-01-10 and shifted hearing to ground-floor Ward Auditorium.',
        officialSourceUrl: 'https://portal.mcgm.gov.in/irj/portal/anonymous/qlpublicnotice-dp-2026-114-corr1',
      },
    ],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-ka-bwssb-tariff-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'BWSSB/TARIFF/2026/089',
    title: 'Draft Domestic & Bulk Water Tariff Revision Consultation Notice',
    authority: {
      name: 'Bangalore Water Supply and Sewerage Board (BWSSB)',
      level: 'state',
      department: 'Tariff & Consumer Affairs Division',
      statutoryMandate: 'BWSSB Act, 1964',
      submissionChannel: 'Written representation at BWSSB Cauvery Bhavan Counter or official feedback email listed in PDF',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-KA-BLR',
      state: 'Karnataka',
      district: 'Bengaluru Urban',
      localBody: 'BBMP / BWSSB Service Area',
    },
    serviceCategory: 'MUNICIPAL_TARIFF_TAX',
    effectivePeriod: {
      publicationDate: '2026-11-25',
      effectiveFrom: '2026-11-25T00:00:00+05:30',
      effectiveTo: '2027-01-20T23:59:59+05:30',
      objectionDeadline: '2027-01-08',
      lastVerifiedAt: '2026-12-15',
    },
    hearingDetails: {
      scheduledDate: '2027-01-04',
      timeWindow: '10:30 AM - 01:30 PM IST',
      venue: 'Cauvery Bhavan Conference Hall, Kempegowda Road, Bengaluru',
      mode: 'IN_PERSON',
      accessibilityNotes: 'Elevator access available; pre-registration for oral slots not mandatory.',
    },
    officialSourceUrl: 'https://bwssb.karnataka.gov.in/notices/tariff-consultation-2026-089.pdf',
    sourceTitle: 'BWSSB Official Notifications Portal',
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    eligibilityRule: 'Registered domestic, commercial, and RWA consumers within BWSSB limits.',
    statutoryFee: 'Rs. 0 (Free public consultation; no filing fee).',
    legalOutcomeNote: 'Tariff revision takes effect only after Karnataka Urban Development Department notification.',
    languagesAvailable: ['en'],
    plainSummary:
      'Invites consumer comments on proposed slab revision for domestic connections above 25,000 litres/month.',
    amendmentHistory: [
      {
        amendmentId: 'amd-ka-01',
        type: 'ORIGINAL_NOTICE',
        referenceNo: 'BWSSB/TARIFF/2026/089',
        date: '2026-11-25',
        summary: 'Draft tariff consultation notice issued.',
        officialSourceUrl: 'https://bwssb.karnataka.gov.in/notices/tariff-consultation-2026-089.pdf',
      },
    ],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-up-lucknow-eia-stale',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'UPPCB/RO-LKO/EIA/2026/019',
    title: 'Environmental Public Hearing — Solid Waste Processing Facility Expansion (Lucknow)',
    authority: {
      name: 'Uttar Pradesh Pollution Control Board (Regional Office, Lucknow)',
      level: 'state',
      department: 'Environmental Clearance & Public Hearing Cell',
      statutoryMandate: 'EIA Notification, 2006',
      submissionChannel: 'Regional Officer UPPCB Lucknow & District Magistrate Office',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-UP-LKO',
      state: 'Uttar Pradesh',
      district: 'Lucknow',
      localBody: 'Lucknow Municipal Corporation',
    },
    serviceCategory: 'ENVIRONMENTAL_CLEARANCE',
    effectivePeriod: {
      publicationDate: '2026-06-15',
      effectiveFrom: '2026-06-15T00:00:00+05:30',
      effectiveTo: '2026-12-30T23:59:59+05:30',
      objectionDeadline: '2026-12-28',
      lastVerifiedAt: '2026-07-01', // Intentionally stale (> 90 days before 2026-12-19)
    },
    hearingDetails: {
      scheduledDate: '2026-12-28',
      timeWindow: '11:00 AM IST',
      venue: 'Tehsil Campus Hall, Mohanlalganj, Lucknow',
      mode: 'IN_PERSON',
      accessibilityNotes: 'Not specified in verified snapshot.',
    },
    officialSourceUrl: 'https://uppcb.up.gov.in/notices/eia-lko-2026-019.pdf',
    sourceTitle: 'UPPCB Public Hearing Notices',
    verificationStatus: VERIFICATION_STATUS.STALE,
    eligibilityRule: 'Any person likely to be affected or interested in environmental impact.',
    statutoryFee: 'Rs. 0 (Statutory EIA hearing).',
    legalOutcomeNote: 'Proceedings are recorded and forwarded to SEIAA/MoEFCC.',
    languagesAvailable: ['en', 'hi'],
    plainSummary:
      'Stale verification fixture: source has not been re-verified within 90 days. Confirm current hearing status on UPPCB portal before acting.',
    amendmentHistory: [
      {
        amendmentId: 'amd-up-01',
        type: 'ORIGINAL_NOTICE',
        referenceNo: 'UPPCB/RO-LKO/EIA/2026/019',
        date: '2026-06-15',
        summary: 'Published by UPPCB; awaiting fresh verification check.',
        officialSourceUrl: 'https://uppcb.up.gov.in/notices/eia-lko-2026-019.pdf',
      },
    ],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-dl-mcd-bylaw-conflict-a',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'MCD/BYLAW/2026/402',
    title: 'Draft Street Vending & Ward Zone Bylaw Consultation (Notice A)',
    authority: {
      name: 'Municipal Corporation of Delhi (MCD)',
      level: 'local',
      department: 'Town Vending & General Branch',
      statutoryMandate: 'Street Vendors Act, 2014 / DMC Act',
      submissionChannel: 'Civic Centre Counter No. 4, Minto Road, New Delhi',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      district: 'Central Delhi',
      localBody: 'MCD Central Zone',
    },
    serviceCategory: 'CIVIC_BYLAW_CONSULTATION',
    effectivePeriod: {
      publicationDate: '2026-11-20',
      effectiveFrom: '2026-11-20T00:00:00+05:30',
      effectiveTo: '2027-01-05T23:59:59+05:30',
      objectionDeadline: '2026-12-30',
      lastVerifiedAt: '2026-12-10',
    },
    hearingDetails: {
      scheduledDate: '2026-12-29',
      timeWindow: '03:00 PM IST',
      venue: 'Kedarnath Sahni Auditorium, Civic Centre, Delhi',
      mode: 'IN_PERSON',
      accessibilityNotes: 'Wheelchair accessible entry.',
    },
    officialSourceUrl: 'https://mcdonline.nic.in/notices/bylaw-vending-2026-402',
    sourceTitle: 'MCD Official Notices',
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    eligibilityRule: 'Registered vendors, RWAs, and Delhi residents.',
    statutoryFee: 'Unknown / Not stated',
    legalOutcomeNote: 'Pending resolution of conflicting circular MCD/BYLAW/2026/402-B.',
    languagesAvailable: ['en', 'hi'],
    plainSummary:
      'Conflicting fixture A: lists deadline 2026-12-30 while another MCD circular without supersession link lists 2027-01-12.',
    amendmentHistory: [],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-dl-mcd-bylaw-conflict-b',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'MCD/BYLAW/2026/402-B',
    title: 'Draft Street Vending & Ward Zone Bylaw Consultation (Overlapping Circular B)',
    authority: {
      name: 'Municipal Corporation of Delhi (MCD)',
      level: 'local',
      department: 'Town Vending & General Branch',
      statutoryMandate: 'Street Vendors Act, 2014 / DMC Act',
      submissionChannel: 'MCD Zonal Office Dak Counter',
    },
    geography: {
      jurisdictionLevel: 'state',
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      district: 'Central Delhi',
      localBody: 'MCD Central Zone',
    },
    serviceCategory: 'CIVIC_BYLAW_CONSULTATION',
    effectivePeriod: {
      publicationDate: '2026-12-01',
      effectiveFrom: '2026-12-01T00:00:00+05:30',
      effectiveTo: '2027-01-20T23:59:59+05:30',
      objectionDeadline: '2027-01-12',
      lastVerifiedAt: '2026-12-10',
    },
    hearingDetails: {
      scheduledDate: '2027-01-09',
      timeWindow: '11:00 AM IST',
      venue: 'Zonal Conference Hall, Daryaganj, Delhi',
      mode: 'IN_PERSON',
      accessibilityNotes: 'Not specified.',
    },
    officialSourceUrl: 'https://mcdonline.nic.in/notices/bylaw-vending-2026-402b',
    sourceTitle: 'MCD Official Notices',
    verificationStatus: VERIFICATION_STATUS.CONFLICTING,
    eligibilityRule: 'Registered vendors, RWAs, and Delhi residents.',
    statutoryFee: 'Unknown / Not stated',
    legalOutcomeNote: 'Overlapping circular without explicit supersession reference.',
    languagesAvailable: ['en'],
    plainSummary:
      'Conflicting fixture B: overlaps with MCD/BYLAW/2026/402 without a supersession link and names a different hearing venue and date.',
    amendmentHistory: [],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-tn-chennai-metro-incomplete',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'CMRL/LA/2026/DRAFT-07',
    title: 'Station Access Land Alignment Public Consultation (Incomplete Source Fixture)',
    authority: {
      name: 'District Revenue & Land Acquisition Office, Chennai',
      level: 'district',
      department: 'Special Tahsildar (Land Acquisition)',
      statutoryMandate: '',
      submissionChannel: '',
    },
    geography: {
      jurisdictionLevel: 'district',
      jurisdictionCode: 'IN-TN-CHE',
      state: 'Tamil Nadu',
      district: 'Chennai',
      localBody: 'Greater Chennai Corporation',
    },
    serviceCategory: 'INFRASTRUCTURE_LAND_ACQUISITION',
    effectivePeriod: {
      publicationDate: '2026-12-05',
      effectiveFrom: '2026-12-05T00:00:00+05:30',
      effectiveTo: null,
      objectionDeadline: null,
      lastVerifiedAt: null,
    },
    hearingDetails: {
      scheduledDate: null,
      timeWindow: null,
      venue: '',
      mode: 'UNKNOWN',
      accessibilityNotes: '',
    },
    officialSourceUrl: '', // Intentionally missing authoritative URL
    sourceTitle: 'Incomplete draft reference (awaiting gazette URL)',
    verificationStatus: VERIFICATION_STATUS.INCOMPLETE,
    eligibilityRule: '',
    statutoryFee: '',
    legalOutcomeNote: '',
    languagesAvailable: ['en', 'ta'],
    plainSummary:
      'Incomplete record fixture: official source URL, objection deadline, hearing schedule, and eligibility are missing and must display as Unknown / Unavailable.',
    amendmentHistory: [],
    supersedes: null,
    supersededBy: null,
  },
  {
    id: 'phn-in-moefcc-historical-2025',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'MOEFCC/2025/CIR-18',
    title: 'National Coastal Zone Public Hearing Procedure Circular (Superseded 2025)',
    authority: {
      name: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
      level: 'national',
      department: 'IA Division',
      statutoryMandate: 'Environment (Protection) Act, 1986',
      submissionChannel: 'MoEFCC Parivesh Portal',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'All India',
      district: '',
      localBody: '',
    },
    serviceCategory: 'ENVIRONMENTAL_CLEARANCE',
    effectivePeriod: {
      publicationDate: '2025-02-01',
      effectiveFrom: '2025-02-01T00:00:00+05:30',
      effectiveTo: '2026-03-31T23:59:59+05:30',
      objectionDeadline: '2025-03-15',
      lastVerifiedAt: '2026-10-01',
    },
    hearingDetails: {
      scheduledDate: '2025-03-20',
      timeWindow: '11:00 AM IST',
      venue: 'National Consultation Portal',
      mode: 'VIRTUAL',
      accessibilityNotes: 'Closed archive record.',
    },
    officialSourceUrl: 'https://moef.gov.in/notices/coastal-public-hearing-2025-18',
    sourceTitle: 'MoEFCC Gazette Archive',
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    eligibilityRule: 'Public consultation closed.',
    statutoryFee: 'Rs. 0',
    legalOutcomeNote: 'Superseded; preserved for amendment audit history only.',
    languagesAvailable: ['en', 'hi'],
    plainSummary: 'Historical 2025 national circular superseded in 2026.',
    amendmentHistory: [],
    supersedes: null,
    supersededBy: 'phn-in-moefcc-current-2026',
  },
  {
    id: 'phn-in-moefcc-current-2026',
    recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
    noticeNumber: 'MOEFCC/2026/CIR-44',
    title: 'National Coastal Zone Public Hearing & Multilingual Summary Guidelines (2026)',
    authority: {
      name: 'Ministry of Environment, Forest and Climate Change (MoEFCC)',
      level: 'national',
      department: 'IA Division',
      statutoryMandate: 'Environment (Protection) Act, 1986',
      submissionChannel: 'MoEFCC Parivesh Portal & State PCB Desks',
    },
    geography: {
      jurisdictionLevel: 'national',
      jurisdictionCode: 'IN',
      state: 'All India',
      district: '',
      localBody: '',
    },
    serviceCategory: 'ENVIRONMENTAL_CLEARANCE',
    effectivePeriod: {
      publicationDate: '2026-04-01',
      effectiveFrom: '2026-04-01T00:00:00+05:30',
      effectiveTo: null,
      objectionDeadline: '2027-03-31',
      lastVerifiedAt: '2026-12-14',
    },
    hearingDetails: {
      scheduledDate: '2027-02-15',
      timeWindow: '11:00 AM - 04:00 PM IST',
      venue: 'Indira Paryavaran Bhawan & Parivesh Hybrid Portal',
      mode: 'HYBRID',
      accessibilityNotes: 'Live captioning and regional summary PDFs required.',
    },
    officialSourceUrl: 'https://moef.gov.in/notices/coastal-public-hearing-2026-44',
    sourceTitle: 'MoEFCC Official Notifications',
    verificationStatus: VERIFICATION_STATUS.VERIFIED,
    eligibilityRule: 'Any coastal resident, fisherfolk union, or citizen nationwide.',
    statutoryFee: 'Rs. 0 (No filing fee).',
    legalOutcomeNote: 'Advisory guidelines governing state public hearings; individual project hearings have separate schedules.',
    languagesAvailable: ['en', 'hi', 'bn', 'ta'],
    plainSummary:
      'Active national framework requiring local-language executive summaries 30 days prior to coastal public hearings.',
    amendmentHistory: [
      {
        amendmentId: 'amd-in-01',
        type: 'SUPERSESSION',
        referenceNo: 'MOEFCC/2026/CIR-44',
        date: '2026-04-01',
        summary: 'Supersedes MOEFCC/2025/CIR-18 and mandates multilingual summaries.',
        officialSourceUrl: 'https://moef.gov.in/notices/coastal-public-hearing-2026-44',
      },
    ],
    supersedes: 'phn-in-moefcc-historical-2025',
    supersededBy: null,
  },
]);

export const COMMUNITY_OBSERVATION_FIXTURES = Object.freeze([
  {
    id: 'obs-mh-ramp-01',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    noticeId: 'phn-mh-mumbai-dp-2026',
    title: 'Ramp entrance on east gate temporarily blocked by construction barricade',
    observationType: 'VENUE_ACCESSIBILITY',
    description:
      'Observed on 2026-12-14 that the east gate wheelchair ramp at Bandra West Ward Office had temporary barriers; west side security gate remained clear.',
    geography: { state: 'Maharashtra', district: 'Mumbai' },
    observedDate: '2026-12-14',
    submittedByActorId: 'citizen_demo_1',
    visibility: OBSERVATION_VISIBILITY.MODERATED_PUBLIC,
    moderationNote: 'Approved as non-official accessibility observation; does not alter official hearing date or venue.',
    createdAt: '2026-12-14T11:30:00Z',
  },
  {
    id: 'obs-ka-private-02',
    recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
    noticeId: 'phn-ka-bwssb-tariff-2026',
    title: 'Draft private note: request Kannada summary sheet at Cauvery Bhavan desk',
    observationType: 'LANGUAGE_ACCESS',
    description: 'Need to ask counter clerk if Kannada version of Annexure-B is printed at the help desk.',
    geography: { state: 'Karnataka', district: 'Bengaluru Urban' },
    observedDate: '2026-12-16',
    submittedByActorId: 'citizen_anon',
    visibility: OBSERVATION_VISIBILITY.PRIVATE,
    moderationNote: '',
    createdAt: '2026-12-16T09:15:00Z',
  },
]);

export const REVIEW_QUEUE_FIXTURES = Object.freeze([
  {
    id: 'rev-conflict-dl-402',
    queueType: REVIEW_QUEUE_TYPE.CONFLICT,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    noticeId: 'phn-dl-mcd-bylaw-conflict-a',
    relatedNoticeId: 'phn-dl-mcd-bylaw-conflict-b',
    summary: 'MCD/BYLAW/2026/402 and MCD/BYLAW/2026/402-B specify conflicting deadlines (2026-12-30 vs 2027-01-12) and venues without a supersession link.',
    evidence: 'Notice A cites Civic Centre (2026-12-29); Notice B cites Daryaganj (2027-01-09) for the same Central Zone vending bylaw.',
    submittedBy: 'system_conflict_detector',
    createdAt: '2026-12-11T08:00:00Z',
    resolution: null,
  },
  {
    id: 'rev-outdated-up-019',
    queueType: REVIEW_QUEUE_TYPE.OUTDATED_ENTRY,
    status: REVIEW_QUEUE_STATUS.PENDING_REVIEW,
    noticeId: 'phn-up-lucknow-eia-stale',
    relatedNoticeId: null,
    summary: 'UPPCB/RO-LKO/EIA/2026/019 last verified on 2026-07-01 (> 90 days ago). Re-verification required.',
    evidence: 'Verification age exceeds 90-day freshness threshold.',
    submittedBy: 'system_staleness_checker',
    createdAt: '2026-12-15T10:00:00Z',
    resolution: null,
  },
]);
