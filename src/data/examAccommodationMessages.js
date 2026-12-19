/**
 * Multilingual UI messages for the Public Examination Accommodation Request and
 * Appeal Journey Planner (#3833).
 *
 * Supported languages align with LanguageContext (en, hi, bn, ta).
 * Missing keys and official circular texts fall back transparently to English
 * with an explicit fallback notice.
 */

export const PLANNER_MESSAGES_EN = Object.freeze({
  'header.eyebrow': 'Accessible Examinations & Rights Redressal',
  'header.title': 'Public Examination Accommodation Request & Appeal Journey Planner',
  'header.subtitle':
    'Check exam-board rules for scribes, compensatory time, assistive devices, and accessible centres—with official source timestamps, checklists, private request/appeal tracking, and printable evidence summaries.',
  'privacy.banner':
    'Privacy-by-Default: Never enter OTPs, passwords, Aadhaar, PAN, phone numbers, emails, roll numbers, or medical diagnoses. Private tracker progress stays on this device only.',
  'filters.heading': 'Select Jurisdiction, Exam Board, Exam Year & Accommodation',
  'filters.jurisdiction': 'Jurisdiction (National / State)',
  'filters.board': 'Examination Authority / Board',
  'filters.examYear': 'Exam Year / Cycle',
  'filters.serviceType': 'Accommodation Type',
  'filters.status': 'Provenance Status',
  'filters.search': 'Search circular, board, or rule',
  'filters.reset': 'Reset Filters',
  'controls.plainLanguage': 'Plain Language Mode',
  'controls.lowBandwidth': 'Low-Bandwidth Text Mode',
  'controls.copyShareLink': 'Copy Safe Filter Link',
  'controls.printSummary': 'Print Request & Evidence Summary',
  'sections.officialRules': 'Official Board Rules & Source Provenance',
  'sections.journeyPlanner': 'Step-by-Step Request & Appeal Journey',
  'sections.privateTracker': 'My Private Request, Decision & Appeal Tracker (Device-Only)',
  'sections.printableSummary': 'Printable Evidence & Request Summary',
  'sections.communityReports': 'Community Reports & Auditable Correction History (Separate from Official Rules)',
  'sections.reportForm': 'Report Incorrect Rule, Changed Notice, Stale Link, or Coverage Gap',
  'states.loading': 'Loading verified examination accommodation rules…',
  'states.offline':
    'Offline Mode: Live verification sync is unavailable. Showing bundled verified snapshot and your device-only private tracker.',
  'states.unavailable':
    'Live planner service is temporarily unavailable. Showing bundled verified snapshot; do not assume missing rules are unavailable at your board.',
  'states.emptyTitle': 'No official rule entries match your selected filters',
  'states.emptyBody':
    'Zero matching records means a coverage gap or filter mismatch—never assume an accommodation is unavailable without checking your Exam Board portal.',
  'fallback.notice':
    'Some labels or official circular texts remain in English because a human-reviewed translation in your selected language is not yet available.',
});

export const PLANNER_MESSAGES_HI = Object.freeze({
  'header.eyebrow': 'सुलभ परीक्षा एवं अधिकार निवारण',
  'header.title': 'सार्वजनिक परीक्षा सुविधा अनुरोध और अपील यात्रा योजनाकार',
  'header.subtitle':
    'स्क्राइब (लेखक), अतिरिक्त समय, सहायक उपकरण और सुलभ परीक्षा केंद्र से जुड़े बोर्ड नियमों, दस्तावेज़ चेकलिस्ट, निजी ट्रैकिंग और प्रिंट करने योग्य सारांश की जानकारी देखें।',
  'privacy.banner':
    'डिफ़ॉल्ट गोपनीयता: कभी भी OTP, पासवर्ड, आधार, पैन, फ़ोन नंबर, ईमेल, रोल नंबर या चिकित्सीय निदान दर्ज न करें। निजी प्रगति केवल इसी डिवाइस पर रहती है।',
  'filters.heading': 'अधिकार क्षेत्र, परीक्षा बोर्ड, परीक्षा वर्ष और सुविधा चुनें',
  'filters.jurisdiction': 'अधिकार क्षेत्र (राष्ट्रीय / राज्य)',
  'filters.board': 'परीक्षा प्राधिकरण / बोर्ड',
  'filters.examYear': 'परीक्षा वर्ष / सत्र',
  'filters.serviceType': 'सुविधा का प्रकार',
  'filters.status': 'स्रोत स्थिति',
  'filters.search': 'परिपत्र, बोर्ड या नियम खोजें',
  'filters.reset': 'फ़िल्टर रीसेट करें',
  'controls.plainLanguage': 'सरल भाषा मोड',
  'controls.lowBandwidth': 'कम-बैंडविड्थ टेक्स्ट मोड',
  'controls.copyShareLink': 'सुरक्षित फ़िल्टर लिंक कॉपी करें',
  'controls.printSummary': 'अनुरोध एवं साक्ष्य सारांश प्रिंट करें',
  'sections.officialRules': 'आधिकारिक बोर्ड नियम और स्रोत प्रमाण',
  'sections.journeyPlanner': 'चरणबद्ध अनुरोध और अपील यात्रा',
  'sections.privateTracker': 'मेरा निजी अनुरोध, निर्णय और अपील ट्रैकर (केवल डिवाइस पर)',
  'sections.printableSummary': 'प्रिंट करने योग्य साक्ष्य एवं अनुरोध सारांश',
  'sections.communityReports': 'समुदाय रिपोर्ट और ऑडिट योग्य सुधार इतिहास (आधिकारिक नियमों से अलग)',
  'sections.reportForm': 'गलत नियम, बदली सूचना, टूटे लिंक या कवरेज अंतराल की रिपोर्ट करें',
  'states.loading': 'सत्यापित परीक्षा सुविधा नियम लोड हो रहे हैं…',
  'states.offline': 'ऑफ़लाइन मोड: लाइव सिंक उपलब्ध नहीं है। बंडल किए गए सत्यापित नियम और स्थानीय ट्रैकर दिखाए जा रहे हैं।',
  'states.emptyTitle': 'चुने गए फ़िल्टर से कोई आधिकारिक नियम मेल नहीं खाता',
  'fallback.notice':
    'चयनित भाषा में सत्यापित अनुवाद उपलब्ध न होने के कारण कुछ लेबल और आधिकारिक परिपत्र अंग्रेज़ी में दिखाए जा रहे हैं।',
});

export const PLANNER_MESSAGES_BN = Object.freeze({
  'header.title': 'সরকারি পরীক্ষা সহায়তা অনুরোধ ও আপিল যাত্রা পরিকল্পনাকারী',
  'filters.jurisdiction': 'অধিক্ষেত্র (জাতীয় / রাজ্য)',
  'filters.board': 'পরীক্ষা কর্তৃপক্ষ / বোর্ড',
  'filters.examYear': 'পরীক্ষার বছর',
  'filters.reset': 'ফিল্টার রিসেট করুন',
  'controls.lowBandwidth': 'লো-ব্যান্ডউইথ টেক্সট মোড',
  'controls.printSummary': 'অনুরোধ ও প্রমাণ সারসংক্ষেপ প্রিন্ট করুন',
  'fallback.notice':
    'নির্বাচিত ভাষায় যাচাইকৃত অনুবাদ না থাকায় কিছু লেবেল এবং সরকারি বিজ্ঞপ্তি ইংরেজিতে দেখানো হচ্ছে।',
});

export const PLANNER_MESSAGES_TA = Object.freeze({
  'header.title': 'பொதுத் தேர்வு சலுகை கோரிக்கை மற்றும் மேல்முறையீட்டு பயணத் திட்டமிடுபவர்',
  'filters.jurisdiction': 'அதிகார வரம்பு (தேசியம் / மாநிலம்)',
  'filters.board': 'தேர்வு வாரியம் / ஆணையம்',
  'filters.examYear': 'தேர்வு ஆண்டு',
  'filters.reset': 'வடிகட்டிகளை மீட்டமை',
  'controls.lowBandwidth': 'குறைந்த அலைவரிசை உரை முறை',
  'controls.printSummary': 'கோரிக்கை & ஆதார சுருக்கத்தை அச்சிடு',
  'fallback.notice':
    'தேர்ந்தெடுக்கப்பட்ட மொழியில் சரிபார்க்கப்பட்ட மொழிபெயர்ப்பு இல்லாததால் சில தலைப்புகளும் அரசு அறிவிப்புகளும் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
});

export const PLANNER_DICTIONARIES = Object.freeze({
  en: PLANNER_MESSAGES_EN,
  hi: PLANNER_MESSAGES_HI,
  bn: PLANNER_MESSAGES_BN,
  ta: PLANNER_MESSAGES_TA,
});

export function translatePlannerMessage(language, key) {
  const code = typeof language === 'string' && PLANNER_DICTIONARIES[language] ? language : 'en';
  const dict = PLANNER_DICTIONARIES[code];
  if (dict && typeof dict[key] === 'string') {
    return { text: dict[key], isFallback: false, resolvedLanguage: code };
  }
  const enText = PLANNER_MESSAGES_EN[key];
  if (typeof enText === 'string') {
    return { text: enText, isFallback: code !== 'en', resolvedLanguage: 'en' };
  }
  return { text: key, isFallback: code !== 'en', resolvedLanguage: 'en' };
}

export function getPlannerLanguageStatus(language) {
  const code = typeof language === 'string' && PLANNER_DICTIONARIES[language] ? language : 'en';
  const totalKeys = Object.keys(PLANNER_MESSAGES_EN).length;
  const translatedKeys = Object.keys(PLANNER_DICTIONARIES[code]).filter((k) =>
    Object.prototype.hasOwnProperty.call(PLANNER_MESSAGES_EN, k)
  ).length;
  const usesFallback = translatedKeys < totalKeys || code !== 'en';
  const fallbackBanner = usesFallback
    ? translatePlannerMessage(code, 'fallback.notice').text
    : '';
  return {
    language: code,
    translatedKeys,
    totalKeys,
    coveragePercent: totalKeys ? Math.round((translatedKeys / totalKeys) * 100) : 100,
    usesFallback,
    fallbackBanner,
  };
}
