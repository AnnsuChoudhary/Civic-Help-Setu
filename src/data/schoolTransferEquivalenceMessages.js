/**
 * Multilingual UI messages for School Transfer Certificate & Inter-State
 * Admission Equivalence Guide (#3831).
 *
 * Supported language codes align with LanguageContext: en, hi, bn, ta.
 * Missing translations in non-English dictionaries fall back cleanly to English
 * with an explicit fallback notice.
 */

export const TRANSFER_MESSAGES_EN = Object.freeze({
  'header.eyebrow': 'Education Mobility & Statutory Transfer Rights',
  'header.title': 'Government School Transfer Certificate & Inter-State Equivalence Guide',
  'header.subtitle': 'Plain-language journey for school transfers, board migration, missing or withheld TCs, mid-year moves, and official equivalence sources—with visible jurisdiction, exam year, and source verification.',
  'header.badge': 'Official-Source Linked',
  'privacy.banner': 'Privacy by Default: Never enter OTPs, passwords, Aadhaar numbers, student names, roll numbers, or upload report cards. Checklist progress stays solely on your device.',
  'journey.heading': '1. Plan Your School Transfer Journey',
  'journey.originState': 'Origin State / UT',
  'journey.destState': 'Destination State / UT',
  'journey.originBoard': 'Origin School Board',
  'journey.destBoard': 'Destination School Board',
  'journey.gradeBand': 'Class / Grade Stage',
  'journey.timing': 'Transfer Timing',
  'journey.records': 'Current Document Status',
  'journey.reset': 'Reset Journey Filters',
  'lowBandwidth.toggle': 'Low-Bandwidth Text Mode',
  'lowBandwidth.active': 'Low-bandwidth mode active: heavy panels collapsed and network sync paused unless requested.',
  'status.active': 'Active (Verified)',
  'status.changed_notice': 'Changed Notice (Updated Circular)',
  'status.conflicting_rules': 'Conflicting Rules Across Boards/States',
  'status.expired': 'Expired (>180 days — Re-verify)',
  'status.stale_link': 'Stale / Broken Official Link',
  'status.unavailable': 'Unavailable / Coverage Gap',
  'status.awaiting_verification': 'Awaiting Human Verification',
  'states.loading': 'Loading official school transfer & equivalence guidance…',
  'states.offline': 'Offline mode: displaying bundled official guidance and device-only progress checklist.',
  'states.serviceUnavailable': 'Live verification sync is temporarily unavailable. Showing bundled official rules; retry when connected.',
  'checklist.heading': '2. Private Progress Checklist & Printable Request Summary',
  'checklist.print': 'Print Evidence & Request Summary',
  'checklist.export': 'Export Progress (JSON)',
  'checklist.deleteAll': 'Clear All Saved Progress',
  'officialVsReports.heading': '3. Official Sources vs. User Reports & Correction Queue',
  'report.heading': 'Report an Incorrect Entry, Changed Notice, Conflict, or Stale Link',
  'report.submit': 'Submit Report for Human Verification',
  'history.heading': 'Auditable Correction History',
  'fallback.notice': 'Some official circular texts or labels are displayed in English because a reviewed translation in your selected language is not yet available.',
});

export const TRANSFER_MESSAGES_HI = Object.freeze({
  'header.eyebrow': 'शिक्षा स्थानांतरण और वैधानिक अधिकार',
  'header.title': 'सरकारी स्कूल ट्रांसफर सर्टिफिकेट (TC) और अंतर-राज्य प्रवेश समकक्षता मार्गदर्शिका',
  'header.subtitle': 'स्कूल बदलने, बोर्ड माइग्रेशन, गुम या रोके गए टीसी, मध्य-सत्र स्थानांतरण और आधिकारिक समकक्षता स्रोतों की सरल मार्गदर्शिका।',
  'header.badge': 'आधिकारिक स्रोत आधारित',
  'privacy.banner': 'डिफ़ॉल्ट गोपनीयता: कभी भी ओटीपी, पासवर्ड, आधार संख्या, छात्र का नाम या रोल नंबर दर्ज न करें। चेकलिस्ट प्रगति केवल आपके डिवाइस पर रहती है।',
  'journey.heading': '1. अपनी स्कूल स्थानांतरण यात्रा की योजना बनाएं',
  'journey.originState': 'मूल राज्य / केंद्र शासित प्रदेश',
  'journey.destState': 'गंतव्य राज्य / केंद्र शासित प्रदेश',
  'journey.originBoard': 'मूल शिक्षा बोर्ड',
  'journey.destBoard': 'गंतव्य शिक्षा बोर्ड',
  'journey.gradeBand': 'कक्षा स्तर',
  'journey.timing': 'स्थानांतरण का समय',
  'journey.records': 'दस्तावेज़ों की वर्तमान स्थिति',
  'journey.reset': 'फ़िल्टर रीसेट करें',
  'lowBandwidth.toggle': 'लो-बैंडविड्थ टेक्स्ट मोड',
  'status.active': 'सक्रिय (सत्यापित)',
  'status.changed_notice': 'परिवर्तित सूचना (नया परिपत्र)',
  'status.conflicting_rules': 'बोर्ड/राज्य नियमों में टकराव',
  'status.expired': 'समाप्त (>180 दिन — पुनः जांचें)',
  'status.stale_link': 'टूटा / पुराना आधिकारिक लिंक',
  'status.unavailable': 'उपलब्ध नहीं / कवरेज अंतराल',
  'status.awaiting_verification': 'मानव सत्यापन लंबित',
  'checklist.heading': '2. निजी प्रगति चेकलिस्ट और प्रिंट योग्य सारांश',
  'checklist.print': 'साक्ष्य व अनुरोध सारांश प्रिंट करें',
  'checklist.export': 'प्रगति निर्यात करें (JSON)',
  'checklist.deleteAll': 'सभी सहेजी गई प्रगति मिटाएं',
  'report.heading': 'गलत जानकारी, बदला हुआ परिपत्र, टकराव या पुराने लिंक की रिपोर्ट करें',
  'report.submit': 'समीक्षा के लिए रिपोर्ट भेजें',
  'history.heading': 'ऑडिट योग्य सुधार इतिहास',
  'fallback.notice': 'कुछ आधिकारिक नियम और लेबल अंग्रेज़ी में दिखाए जा रहे हैं क्योंकि चयनित भाषा में सत्यापित अनुवाद उपलब्ध नहीं है।',
});

export const TRANSFER_MESSAGES_BN = Object.freeze({
  'header.title': 'সরকারি স্কুল ট্রান্সফার সার্টিফিকেট ও আন্তঃরাজ্য ভর্তি সমতুল্যতা নির্দেশিকা',
  'journey.originState': 'আগের রাজ্য / কেন্দ্রশাসিত অঞ্চল',
  'journey.destState': 'গন্তব্য রাজ্য / কেন্দ্রশাসিত অঞ্চল',
  'journey.reset': 'ফিল্টার রিসেট করুন',
  'status.active': 'সক্রিয় (যাচাইকৃত)',
  'status.unavailable': 'তথ্য অনুপলব্ধ / কভারেজ ঘাটতি',
  'fallback.notice': 'নির্বাচিত ভাষায় যাচাইকৃত অনুবাদ উপলব্ধ না থাকায় কিছু লেবেল ও সরকারি নির্দেশিকা ইংরেজিতে দেখানো হচ্ছে।',
});

export const TRANSFER_MESSAGES_TA = Object.freeze({
  'header.title': 'அரசுப் பள்ளி மாற்றுச் சான்றிதழ் மற்றும் மாநிலங்களுக்கு இடையிலான சேர்க்கை சமநிலை வழிகாட்டி',
  'journey.originState': 'முந்தைய மாநிலம் / யூனியன் பிரதேசம்',
  'journey.destState': 'செல்லும் மாநிலம் / யூனியன் பிரதேசம்',
  'journey.reset': 'வடிகட்டிகளை மீட்டமை',
  'status.active': 'செயலில் (சரிபார்க்கப்பட்டது)',
  'status.unavailable': 'கிடைக்கவில்லை / தகவல் இடைவெளி',
  'fallback.notice': 'தேர்ந்தெடுக்கப்பட்ட மொழியில் சரிபார்க்கப்பட்ட மொழிபெயர்ப்பு இல்லாததால் சில தலைப்புகளும் அரசு விதிகளும் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
});

export const TRANSFER_DICTIONARIES = Object.freeze({
  en: TRANSFER_MESSAGES_EN,
  hi: TRANSFER_MESSAGES_HI,
  bn: TRANSFER_MESSAGES_BN,
  ta: TRANSFER_MESSAGES_TA,
});

export function translateTransferMessage(language = 'en', key) {
  const dict = TRANSFER_DICTIONARIES[language] || TRANSFER_MESSAGES_EN;
  if (Object.prototype.hasOwnProperty.call(dict, key)) {
    return { text: dict[key], isFallback: false };
  }
  return {
    text: TRANSFER_MESSAGES_EN[key] || key,
    isFallback: language !== 'en',
  };
}

export function getTransferLanguageStatus(language = 'en') {
  const total = Object.keys(TRANSFER_MESSAGES_EN).length;
  const dict = TRANSFER_DICTIONARIES[language] || TRANSFER_MESSAGES_EN;
  const translated = Object.keys(TRANSFER_MESSAGES_EN).filter((k) =>
    Object.prototype.hasOwnProperty.call(dict, k)
  ).length;
  return {
    language,
    translatedCount: translated,
    totalCount: total,
    usesEnglishFallback: language !== 'en' || translated < total,
  };
}
