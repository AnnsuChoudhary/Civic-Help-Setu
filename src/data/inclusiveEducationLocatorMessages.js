/**
 * Translation-ready UI messages for the Inclusive Education Resource Centre
 * and Special Educator Facility Locator (#3699, #3719).
 *
 * Supported languages align with the app's LanguageContext:
 * - en: English (complete base dictionary)
 * - hi: Hindi (partial/core UI coverage; missing keys fall back cleanly to English)
 * - bn: Bengali (core UI coverage; missing keys fall back cleanly to English)
 * - ta: Tamil (core UI coverage; missing keys fall back cleanly to English)
 *
 * Official scheme texts and facility source records remain in English unless
 * officially published translations are verified, and a clear fallback notice
 * is always displayed when translation is unavailable.
 */

export const LOCATOR_MESSAGES_EN = Object.freeze({
  'header.eyebrow': 'Inclusive Education & Special Support',
  'header.title': 'Inclusive Education Resource Centre & Special Educator Locator',
  'header.subtitle': 'Find officially recognised resource centres, special educators, block resource rooms, and assessment support by state and district—with transparent source dates and coverage gaps.',
  'header.badge': 'Official-Source Verified',
  'header.plainOn': 'Plain-Language Guide: On',
  'header.plainOff': 'Plain-Language Guide: Off',
  'header.shareLink': 'Share Filter Link',
  'privacy.banner': 'Child Privacy Protection: This locator never stores or displays children’s names, school records, clinical diagnoses, or UDID numbers. Keep private preparation notes local and out of shared links or correction forms.',
  'filters.heading': 'Search by State, District & Support Need',
  'filters.state': 'State / Union Territory',
  'filters.district': 'District',
  'filters.category': 'Service Category',
  'filters.status': 'Record Status',
  'filters.ageBand': 'Age / Grade Coverage',
  'filters.search': 'Search centre, authority, or district',
  'filters.reset': 'Reset all filters',
  'filters.allStates': 'All States / UTs',
  'filters.allDistricts': 'All Districts',
  'filters.allCategories': 'All Service Categories',
  'filters.allStatuses': 'All Statuses',
  'filters.allAges': 'All Ages / Grades',
  'filters.wheelchairOnly': 'Recorded wheelchair ramp only',
  'filters.ageUnverifiedNote': 'Entries whose age/grade coverage is unverified are hidden while an age/grade filter is active. Select "All Ages / Grades" to inspect unverified district listings.',
  'view.list': 'Accessible List View',
  'view.schematic': 'District Coverage View',
  'results.heading': 'District Facility & Resource Centre Directory',
  'schemes.heading': 'Official Scheme Rules, Referral Routes & Provenance',
  'status.active': 'Active (Verified)',
  'status.expired': 'Expired (>180 days — Re-verify)',
  'status.paused': 'Paused (Temporarily Suspended)',
  'status.unavailable': 'Unavailable / Coverage Gap',
  'status.awaiting_verification': 'Awaiting Verification',
  'states.loading': 'Loading inclusive education resource directory…',
  'states.offline': 'You are offline. Showing bundled official framework records and locally saved notes. Online sync and correction submission will resume when connected.',
  'states.serviceUnavailable': 'Live directory sync is temporarily unavailable. Showing bundled verified framework records and local tools.',
  'states.retrySync': 'Retry live sync',
  'states.emptyTitle': 'No facility records match your current filters',
  'states.emptyBody': 'Zero matching entries in this locator represents a coverage gap or filter mismatch—it does not mean government inclusive-education support is unavailable in your district.',
  'states.reportMissing': 'Report a missing district / coverage gap',
  'card.ageGrade': 'Age / Grade Coverage',
  'card.referralRoute': 'Referral Route',
  'card.operatingAuthority': 'Operating Authority',
  'card.issuingAuthority': 'Issuing / Approving Authority',
  'card.timings': 'Timings',
  'card.pubEffective': 'Publication / Effective Date',
  'card.verificationDate': 'Source Verification Date',
  'card.officialSource': 'Official Source',
  'card.districtSource': 'District Reference',
  'card.accessibilityHeading': 'Physical & Communication Accessibility',
  'card.withheldOperational': 'Withheld — re-verify current schedule and intake directly on the official portal before visiting.',
  'notes.heading': 'My Private Preparation Notes (Device-Only)',
  'notes.privacyNotice': 'Stored unencrypted only in this browser until deleted; avoid shared devices. Never sent to the server, public maps, analytics, or shareable URLs. Do not enter a child’s name, roll number, Aadhaar, phone, or diagnosis.',
  'notes.save': 'Save Private Note Locally',
  'notes.export': 'Export Notes (JSON)',
  'notes.deleteOne': 'Delete Selected Note',
  'notes.deleteAll': 'Delete All Saved Notes',
  'correction.heading': 'Report a Correction or Coverage Gap',
  'correction.subtitle': 'Submit an official circular update, accessibility correction, or missing district BRC/resource centre for human review. Never include child or personal details.',
  'correction.submit': 'Submit Correction for Review',
  'fallback.notice': 'Some labels or official scheme texts are shown in English because a reviewed translation in your selected language is unavailable.',
});

export const LOCATOR_MESSAGES_HI = Object.freeze({
  'header.eyebrow': 'समावेशी शिक्षा एवं विशेष सहायता',
  'header.title': 'समावेशी शिक्षा संसाधन केंद्र और विशेष शिक्षक खोजक',
  'header.subtitle': 'राज्य और जिले के अनुसार आधिकारिक रूप से मान्यता प्राप्त संसाधन केंद्र, विशेष शिक्षक, संसाधन कक्ष और मूल्यांकन सहायता खोजें।',
  'header.badge': 'आधिकारिक स्रोत आधारित',
  'header.shareLink': 'फ़िल्टर लिंक साझा करें',
  'privacy.banner': 'बाल गोपनीयता सुरक्षा: यह निर्देशिका बच्चों के नाम, स्कूल रिकॉर्ड, चिकित्सीय निदान या यूडीआईडी संख्या कभी भी संग्रहीत या प्रदर्शित नहीं करती।',
  'filters.heading': 'राज्य, जिला और सहायता श्रेणी से खोजें',
  'filters.state': 'राज्य / केंद्र शासित प्रदेश',
  'filters.district': 'जिला',
  'filters.category': 'सेवा श्रेणी',
  'filters.status': 'रिकॉर्ड स्थिति',
  'filters.ageBand': 'आयु / कक्षा स्तर',
  'filters.search': 'केंद्र, प्राधिकरण या जिला खोजें',
  'filters.reset': 'सभी फ़िल्टर रीसेट करें',
  'filters.allStates': 'सभी राज्य / केंद्र शासित प्रदेश',
  'filters.allDistricts': 'सभी जिले',
  'filters.allCategories': 'सभी सेवा श्रेणियां',
  'filters.allStatuses': 'सभी स्थितियां',
  'filters.allAges': 'सभी आयु / कक्षाएं',
  'view.list': 'सुलभ सूची दृश्य',
  'view.schematic': 'जिला कवरेज दृश्य',
  'results.heading': 'जिला सुविधा एवं संसाधन केंद्र निर्देशिका',
  'schemes.heading': 'आधिकारिक योजना नियम, रेफरल मार्ग और स्रोत',
  'status.active': 'सक्रिय (सत्यापित)',
  'status.expired': 'समाप्त (>180 दिन — पुनः सत्यापन आवश्यक)',
  'status.paused': 'अस्थायी रूप से रोका गया',
  'status.unavailable': 'उपलब्ध नहीं / कवरेज अंतराल',
  'status.awaiting_verification': 'सत्यापन लंबित',
  'states.loading': 'समावेशी शिक्षा संसाधन निर्देशिका लोड हो रही है…',
  'states.offline': 'आप ऑफ़लाइन हैं। पहले से सहेजे गए आधिकारिक ढांचे और स्थानीय नोट्स दिखाए जा रहे हैं।',
  'states.serviceUnavailable': 'लाइव निर्देशिका सिंक अस्थायी रूप से अनुपलब्ध है। सहेजे गए आधिकारिक ढांचे और स्थानीय उपकरण दिखाए जा रहे हैं।',
  'states.retrySync': 'पुनः सिंक प्रयास करें',
  'states.emptyTitle': 'वर्तमान फ़िल्टर से कोई सुविधा रिकॉर्ड मेल नहीं खाता',
  'notes.heading': 'मेरे निजी तैयारी नोट्स (केवल इस डिवाइस पर)',
  'notes.save': 'निजी नोट स्थानीय रूप से सहेजें',
  'notes.export': 'नोट्स निर्यात करें (JSON)',
  'notes.deleteOne': 'चयनित नोट हटाएं',
  'notes.deleteAll': 'सभी सहेजे गए नोट हटाएं',
  'correction.heading': 'सुधार या कवरेज अंतराल की रिपोर्ट करें',
  'correction.submit': 'समीक्षा के लिए सुधार भेजें',
  'fallback.notice': 'कुछ लेबल या आधिकारिक योजना विवरण अंग्रेज़ी में दिखाए जा रहे हैं क्योंकि चयनित भाषा में सत्यापित अनुवाद उपलब्ध नहीं है।',
});

export const LOCATOR_MESSAGES_BN = Object.freeze({
  'header.title': 'অন্তর্ভুক্তিমূলক শিক্ষা রিসোর্স সেন্টার ও বিশেষ শিক্ষক লোকেটর',
  'filters.state': 'রাজ্য / কেন্দ্রশাসিত অঞ্চল',
  'filters.district': 'জেলা',
  'filters.reset': 'সব ফিল্টার রিসেট করুন',
  'status.active': 'সক্রিয় (যাচাইকৃত)',
  'status.unavailable': 'তথ্য অনুপলব্ধ / কভারেজ ঘাটতি',
  'fallback.notice': 'নির্বাচিত ভাষায় যাচাইকৃত অনুবাদ উপলব্ধ না থাকায় কিছু লেবেল এবং সরকারি নথির তথ্য ইংরেজিতে দেখানো হচ্ছে।',
});

export const LOCATOR_MESSAGES_TA = Object.freeze({
  'header.title': 'உள்ளடக்கிய கல்வி வள மையம் மற்றும் சிறப்பு கல்வியாளர் தேடி',
  'filters.state': 'மாநிலம் / யூனியன் பிரதேசம்',
  'filters.district': 'மாவட்டம்',
  'filters.reset': 'அனைத்து வடிகட்டிகளையும் மீட்டமை',
  'status.active': 'செயலில் (சரிபார்க்கப்பட்டது)',
  'status.unavailable': 'கிடைக்கவில்லை / தகவல் இடைவெளி',
  'fallback.notice': 'தேர்ந்தெடுக்கப்பட்ட மொழியில் சரிபார்க்கப்பட்ட மொழிபெயர்ப்பு இல்லாததால் சில தலைப்புகளும் அரசு விதிகளும் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
});

export const LOCATOR_DICTIONARIES = Object.freeze({
  en: LOCATOR_MESSAGES_EN,
  hi: LOCATOR_MESSAGES_HI,
  bn: LOCATOR_MESSAGES_BN,
  ta: LOCATOR_MESSAGES_TA,
});

/**
 * Translates a locator UI key with transparent fallback reporting.
 * Never returns raw keys when English exists; marks `isFallback: true`
 * whenever a non-English locale falls back to English.
 */
export function translateLocatorMessage(language, key) {
  const code = typeof language === 'string' && LOCATOR_DICTIONARIES[language] ? language : 'en';
  const dict = LOCATOR_DICTIONARIES[code];
  if (dict && typeof dict[key] === 'string') {
    return {
      text: dict[key],
      isFallback: false,
      resolvedLanguage: code,
    };
  }
  const enText = LOCATOR_MESSAGES_EN[key];
  if (typeof enText === 'string') {
    return {
      text: enText,
      isFallback: code !== 'en',
      resolvedLanguage: 'en',
    };
  }
  return {
    text: key,
    isFallback: code !== 'en',
    resolvedLanguage: 'en',
  };
}

/**
 * Computes translation readiness for a locale and returns the fallback banner text
 * whenever any UI labels or official rule records remain in English.
 */
export function getLocatorLanguageStatus(language) {
  const code = typeof language === 'string' && LOCATOR_DICTIONARIES[language] ? language : 'en';
  const totalKeys = Object.keys(LOCATOR_MESSAGES_EN).length;
  const translatedKeys = Object.keys(LOCATOR_DICTIONARIES[code]).filter(
    (k) => Object.prototype.hasOwnProperty.call(LOCATOR_MESSAGES_EN, k)
  ).length;

  const hasMissingUiTranslations = translatedKeys < totalKeys;
  const officialRecordsInEnglishOnly = code !== 'en';
  const fallbackResult = translateLocatorMessage(code, 'fallback.notice');

  return {
    language: code,
    translatedKeys,
    totalKeys,
    coveragePercent: totalKeys ? Math.round((translatedKeys / totalKeys) * 100) : 100,
    usesFallback: hasMissingUiTranslations || officialRecordsInEnglishOnly,
    fallbackBanner: hasMissingUiTranslations || officialRecordsInEnglishOnly ? fallbackResult.text : '',
  };
}
