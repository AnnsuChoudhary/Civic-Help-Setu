/**
 * Multilingual UI dictionary for the Municipal Trade Licence Renewal and
 * Multi-Department NOC Dependency Planner (#3829).
 *
 * Aligns with LanguageContext (`en`, `hi`, `bn`, `ta`).
 * Missing translations fall back cleanly to English with an explicit notice,
 * while official circular texts remain in their source language unless verified.
 */

export const PLANNER_MESSAGES_EN = Object.freeze({
  'header.eyebrow': 'Municipal Trade & Multi-Department NOC Planner',
  'header.title': 'Municipal Trade Licence Renewal & NOC Dependency Planner',
  'header.subtitle':
    'Plan city-specific trade licence renewals, amendments, conditional Fire/SPCB/FSSAI/Police NOC dependencies, dated fee schedules, and document checklists with verified official provenance.',
  'badge.verifiedOfficial': 'Verified Official Rule',
  'badge.unverifiedReport': 'Unverified Citizen Report',
  'badge.lowBandwidth': 'Low-Bandwidth Mode',
  'disclaimer.nonGuarantee':
    'Planning guidance only. This tool does NOT guarantee licence approval, NOC issuance, fee calculation finality, or legal compliance.',
  'privacy.banner':
    'Privacy by default: Never enter OTPs, portal passwords, Aadhaar, PAN, GSTIN, phone numbers, or upload personal documents.',
  'controls.jurisdiction': 'Municipal Authority / City',
  'controls.financialYear': 'Financial / Scheme Year',
  'controls.asOfDate': 'Planning As-Of Date',
  'controls.serviceType': 'Workflow / Service Type',
  'controls.tradeCategory': 'Trade Licence Category',
  'controls.areaSqFt': 'Covered Floor Area (sq. ft.)',
  'controls.motorHp': 'Installed Motor Power (HP)',
  'controls.plainLanguage': 'Plain Language Mode',
  'controls.lowBandwidth': 'Low-Bandwidth View',
  'controls.language': 'Language',
  'tabs.journey': '1. Journey & NOC Plan',
  'tabs.fees': '2. Dated Fees & Notices',
  'tabs.checklist': '3. Document Checklist',
  'tabs.terminology': '4. Plain Terminology',
  'tabs.summary': '5. Progress & Print Summary',
  'tabs.verification': '6. Reports & Verification Queue',
  'status.active': 'Verified Active',
  'status.expiring_soon': 'Expiring Soon — Re-Verify',
  'status.expired': 'Expired / Stale (>180 days)',
  'status.stale_link': 'Stale Official Link',
  'status.unavailable': 'Service / Rule Unavailable',
  'status.not_specified': 'Not specified by the linked official source.',
  'offline.banner':
    'Offline / Low-Bandwidth mode active. Using bundled verified municipal rules and device-only checklist progress.',
  'fallback.notice':
    'Some labels or official statutory notices appear in English because a reviewed translation in your selected language is not yet available.',
  'progress.heading': 'Private Device-Only Progress Tracker',
  'progress.consentRequired':
    'Enable device-local storage consent to save your checklist ticks and non-PII shop label on this browser only.',
  'progress.save': 'Save Progress Locally',
  'progress.export': 'Export Progress (JSON)',
  'progress.clear': 'Clear Saved Progress',
  'summary.print': 'Print Evidence / Request Summary',
  'summary.copy': 'Copy Plain-Text Summary',
  'report.heading': 'Report Incorrect Entry or Changed Notice',
  'report.submit': 'Submit Report to Verification Queue',
  'queue.heading': 'Human Verification Queue & Auditable Correction History',
  'queue.officialSeparation':
    'Official rules remain unchanged until a human reviewer verifies the official circular and updates the verified catalog.',
});

export const PLANNER_MESSAGES_HI = Object.freeze({
  'header.eyebrow': 'नगरपालिका व्यापार लाइसेंस एवं एनओसी योजनाकार',
  'header.title': 'नगरपालिका व्यापार लाइसेंस नवीनीकरण और बहु-विभागीय एनओसी निर्भरता योजनाकार',
  'header.subtitle':
    'शहर-विशिष्ट व्यापार लाइसेंस नवीनीकरण, संशोधन, अग्निशमन/प्रदूषण/एफएसएसएआई/पुलिस एनओसी निर्भरता, दिनांकित शुल्क और दस्तावेज़ सूची की योजना बनाएं।',
  'badge.verifiedOfficial': 'सत्यापित आधिकारिक नियम',
  'badge.unverifiedReport': 'असत्यापित नागरिक रिपोर्ट',
  'badge.lowBandwidth': 'कम-बैंडविड्थ मोड',
  'disclaimer.nonGuarantee':
    'केवल योजना मार्गदर्शन। यह उपकरण लाइसेंस स्वीकृति, एनओसी जारी होने, अंतिम शुल्क या कानूनी अनुपालन की गारंटी नहीं देता।',
  'privacy.banner':
    'डिफ़ॉल्ट गोपनीयता: कभी भी ओटीपी, पोर्टल पासवर्ड, आधार, पैन, जीएसटीआईएन, फ़ोन नंबर दर्ज न करें या दस्तावेज़ अपलोड न करें।',
  'controls.jurisdiction': 'नगरपालिका प्राधिकरण / शहर',
  'controls.financialYear': 'वित्तीय / योजना वर्ष',
  'controls.asOfDate': 'योजना संदर्भ तिथि',
  'controls.serviceType': 'सेवा / कार्यप्रवाह प्रकार',
  'controls.tradeCategory': 'व्यापार लाइसेंस श्रेणी',
  'controls.areaSqFt': 'कुल क्षेत्रफल (वर्ग फुट)',
  'controls.motorHp': 'स्थापित मोटर क्षमता (HP)',
  'controls.plainLanguage': 'सरल भाषा मोड',
  'controls.lowBandwidth': 'कम-बैंडविड्थ दृश्य',
  'controls.language': 'भाषा',
  'tabs.journey': '1. चरण और एनओसी योजना',
  'tabs.fees': '2. दिनांकित शुल्क और सूचनाएं',
  'tabs.checklist': '3. दस्तावेज़ जांच सूची',
  'tabs.terminology': '4. सरल शब्दावली',
  'tabs.summary': '5. प्रगति और प्रिंट सारांश',
  'tabs.verification': '6. रिपोर्ट और सत्यापन कतार',
  'status.active': 'सत्यापित सक्रिय',
  'status.expiring_soon': 'शीघ्र समाप्त — पुनः जांचें',
  'status.expired': 'समाप्त / पुराना (>180 दिन)',
  'status.stale_link': 'पुराना आधिकारिक लिंक',
  'status.unavailable': 'सेवा / नियम उपलब्ध नहीं',
  'status.not_specified': 'संबद्ध आधिकारिक स्रोत द्वारा निर्दिष्ट नहीं है।',
  'offline.banner':
    'ऑफ़लाइन / कम-बैंडविड्थ मोड सक्रिय है। बंडल किए गए आधिकारिक नियम और स्थानीय जांच सूची दिखाई जा रही है।',
  'fallback.notice':
    'कुछ लेबल या आधिकारिक परिपत्र अंग्रेज़ी में दिखाए गए हैं क्योंकि चयनित भाषा में सत्यापित अनुवाद उपलब्ध नहीं है।',
  'progress.heading': 'निजी डिवाइस-आधारित प्रगति ट्रैकर',
  'progress.save': 'प्रगति स्थानीय रूप से सहेजें',
  'progress.export': 'प्रगति निर्यात करें (JSON)',
  'progress.clear': 'सहेजी गई प्रगति हटाएं',
  'summary.print': 'साक्ष्य / अनुरोध सारांश प्रिंट करें',
  'summary.copy': 'सादा पाठ सारांश कॉपी करें',
  'report.heading': 'गलत प्रविष्टि या बदले हुए नियम की रिपोर्ट करें',
  'report.submit': 'सत्यापन कतार में रिपोर्ट भेजें',
  'queue.heading': 'मानव सत्यापन कतार और ऑडिट योग्य सुधार इतिहास',
});

export const PLANNER_MESSAGES_BN = Object.freeze({
  'header.title': 'পৌর ট্রেড লাইসেন্স নবায়ন ও বহু-বিভাগীয় এনওসি নির্ভরতা পরিকল্পক',
  'controls.jurisdiction': 'পৌর কর্তৃপক্ষ / শহর',
  'controls.financialYear': 'অর্থবর্ষ / প্রকল্প বছর',
  'controls.serviceType': 'পরিষেবার ধরন',
  'controls.tradeCategory': 'ব্যবসার লাইসেন্স বিভাগ',
  'tabs.journey': '১. ধাপ ও এনওসি পরিকল্পনা',
  'tabs.fees': '২. তারিখযুক্ত ফি ও বিজ্ঞপ্তি',
  'tabs.checklist': '৩. নথির চেকলিস্ট',
  'tabs.terminology': '৪. সহজ পরিভাষা',
  'tabs.summary': '৫. অগ্রগতি ও প্রিন্ট সারাংশ',
  'tabs.verification': '৬. রিপোর্ট ও যাচাই সারি',
  'summary.print': 'প্রিন্টযোগ্য সারাংশ',
  'fallback.notice':
    'নির্বাচিত ভাষায় যাচাইকৃত অনুবাদ না থাকায় কিছু অংশ ইংরেজিতে দেখানো হয়েছে।',
});

export const PLANNER_MESSAGES_TA = Object.freeze({
  'header.title': 'நகராட்சி வணிக உரிமம் புதுப்பித்தல் மற்றும் துறைசார் NOC திட்டமிடுபவர்',
  'controls.jurisdiction': 'நகராட்சி ஆணையம் / நகரம்',
  'controls.financialYear': 'நிதியாண்டு / திட்ட ஆண்டு',
  'controls.serviceType': 'சேவை வகை',
  'controls.tradeCategory': 'வணிக உரிம வகை',
  'tabs.journey': '1. நிலைகள் & NOC திட்டம்',
  'tabs.fees': '2. தேதியிட்ட கட்டணங்கள்',
  'tabs.checklist': '3. ஆவண சரிபார்ப்பு பட்டியல்',
  'tabs.terminology': '4. எளிய சொற்கள்',
  'tabs.summary': '5. முன்னேற்றம் & அச்சு சுருக்கம்',
  'tabs.verification': '6. புகார்கள் & சரிபார்ப்பு வரிசை',
  'summary.print': 'சான்று சுருக்கத்தை அச்சிடு',
  'fallback.notice':
    'தேர்ந்தெடுக்கப்பட்ட மொழியில் சரிபார்க்கப்பட்ட மொழிபெயர்ப்பு இல்லாததால் சில பகுதிகள் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
});

const DICTIONARIES = {
  en: PLANNER_MESSAGES_EN,
  hi: PLANNER_MESSAGES_HI,
  bn: PLANNER_MESSAGES_BN,
  ta: PLANNER_MESSAGES_TA,
};

export function translatePlannerMessage(language = 'en', key) {
  const lang = typeof language === 'string' && DICTIONARIES[language] ? language : 'en';
  const dict = DICTIONARIES[lang];
  if (Object.prototype.hasOwnProperty.call(dict, key)) {
    return { text: dict[key], usedFallback: false, language: lang };
  }
  return {
    text: PLANNER_MESSAGES_EN[key] || key,
    usedFallback: lang !== 'en',
    language: 'en',
  };
}

export function getPlannerLanguageStatus(language = 'en') {
  const lang = typeof language === 'string' && DICTIONARIES[language] ? language : 'en';
  const totalKeys = Object.keys(PLANNER_MESSAGES_EN).length;
  const translatedKeys = Object.keys(DICTIONARIES[lang]).length;
  return {
    language: lang,
    translatedKeys,
    totalKeys,
    isPartialFallback: translatedKeys < totalKeys,
  };
}
