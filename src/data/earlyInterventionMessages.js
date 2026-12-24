/**
 * Translation-ready interface strings for the Early Intervention Centre & Disability Support
 * Referral Directory (#3700).
 *
 * Supported Indian languages (matching Civic Help Setu LanguageContext):
 * - en: English (complete base dictionary)
 * - hi: Hindi (complete UI labels)
 * - bn: Bengali (core navigation & headings translated; missing keys fall back transparently to English)
 * - ta: Tamil (core navigation & headings translated; missing keys fall back transparently to English)
 *
 * Service records (official authority names, legal criteria, source citations) stay in English
 * until reviewed translations are added.
 */

export const DIRECTORY_SUPPORTED_LOCALES = Object.freeze(['en', 'hi', 'bn', 'ta']);

export const DIRECTORY_MESSAGES = Object.freeze({
  en: Object.freeze({
    'filters.unknownAge': ' Entries without published age limits remain visible for follow-up.',
    'source.open': 'View official source',
    'page.eyebrow': 'Child Support & Disability Referral Directory',
    'page.title': 'Early Intervention & Disability Support Directory',
    'page.subtitle':
      'Official-source guide to government-supported early-intervention centres, referral routes, age ranges, appointment rules, and disability scheme navigation for children.',
    'notice.informationalTitle': 'Informational Guide Only — Not Medical Diagnosis or Screening',
    'notice.informationalBody':
      'This directory explains official referral pathways and public schemes. It does not diagnose, screen, or grade a child’s health or development. In a medical or child safety emergency, call 112 (Emergency) or 1098 (Childline).',
    'notice.streamSeparation':
      'Medical Care vs. Scheme Navigation: Early-intervention centres (such as RBSK DEICs and National Institutes) provide clinical therapy and medical review. Scheme portals (UDID, Niramaya, ADIP, Samagra Shiksha) handle certification, aids, insurance, and school support.',
    'notice.privacyBanner':
      'Child Data Protection: Never enter a child’s name, date of birth, Aadhaar, UDID number, phone number, or medical/diagnostic notes. Private preparation notes stay only on this device and are never put into shareable URLs, analytics, or public maps.',
    'notice.translationFallback':
      'Some interface labels are unavailable in your selected language and are shown in English. Official facility and scheme rules stay in English.',
    'filters.heading': 'Find Centres & Scheme Pathways',
    'filters.streamLabel': 'Support stream',
    'filters.streamAll': 'All (Medical Care & Scheme Navigation)',
    'filters.streamMedical': 'Medical & Early-Intervention Care',
    'filters.streamScheme': 'Scheme & Entitlement Navigation',
    'filters.stateLabel': 'State / Union Territory',
    'filters.districtLabel': 'District',
    'filters.categoryLabel': 'Service category',
    'filters.referralLabel': 'Referral route',
    'filters.appointmentLabel': 'Appointment rule',
    'filters.statusLabel': 'Verification status',
    'filters.ageLabel': 'Child age (years, optional filter — never shared in URLs)',
    'filters.searchLabel': 'Search centres, schemes, or authorities',
    'filters.reset': 'Reset all filters',
    'filters.share': 'Copy shareable filter link',
    'filters.plainLanguage': 'Plain-language summary mode',
    'results.heading': 'Verified Centres & Scheme Pathways',
    'stream.medical_care': 'Medical / Early-Intervention Care',
    'stream.scheme_navigation': 'Scheme & Benefit Navigation',
    'status.active': 'Active (Source Verified)',
    'status.expired': 'Expired',
    'status.paused': 'Paused / Conditional',
    'status.unavailable': 'Unavailable',
    'status.awaiting_verification': 'Awaiting Verification',
    'status.staleTag': 'Source check > 180 days old — re-verify',
    'eligibility.heading': 'Informational Age & Jurisdiction Check',
    'eligibility.disclaimer':
      'Checks published age range and state/district scope only. Never predicts approval or replaces an official medical board or centre intake.',
    'notes.heading': 'Private Caregiver Preparation Notes (This Device Only)',
    'notes.exportJson': 'Export notes (JSON)',
    'notes.deleteEntry': 'Delete note for this entry',
    'notes.deleteAll': 'Delete all saved notes',
    'state.loading': 'Loading Early Intervention & Disability Support Directory…',
    'state.empty': 'No centres or scheme rules match these filters.',
    'state.emptyGuidance':
      'Zero results here does not mean no official centre exists in your area. Try resetting filters or contacting your District Hospital RBSK/DEIC helpdesk.',
    'state.offline':
      'You appear to be offline. Cached directory records and your device-local notes remain readable, while external official government links require internet access.',
    'state.unavailable':
      'Directory data is temporarily unavailable. Check your connection or retry below; you can also visit rbsk.mohfw.gov.in or swavlambancard.gov.in directly.',
    'state.retry': 'Retry loading directory',
  }),

  hi: Object.freeze({
    'filters.unknownAge': ' जिनकी आयु सीमा प्रकाशित नहीं है, वे भी दिखाई देते हैं।',
    'source.open': 'आधिकारिक स्रोत देखें',
    'page.eyebrow': 'बाल सहायता एवं दिव्यांगजन रेफरल निर्देशिका',
    'page.title': 'प्रारंभिक हस्तक्षेप (Early Intervention) एवं दिव्यांग सहायता निर्देशिका',
    'page.subtitle':
      'बच्चों के लिए सरकारी प्रारंभिक हस्तक्षेप केंद्रों, रेफरल मार्गों, आयु सीमा, अपॉइंटमेंट नियमों और सरकारी योजनाओं की आधिकारिक-स्रोत आधारित जानकारी।',
    'notice.informationalTitle': 'केवल जानकारी के लिए — चिकित्सा निदान या जांच नहीं',
    'notice.informationalBody':
      'यह निर्देशिका केवल आधिकारिक रेफरल मार्ग और सरकारी योजनाओं की जानकारी देती है। यह किसी बच्चे की स्वास्थ्य जांच या निदान नहीं करती। आपात स्थिति में 112 या चाइल्डलाइन 1098 पर कॉल करें।',
    'notice.streamSeparation':
      'चिकित्सा सेवा बनाम योजना मार्गदर्शन: प्रारंभिक हस्तक्षेप केंद्र (जैसे RBSK DEIC और राष्ट्रीय संस्थान) थेरेपी और चिकित्सा सहायता देते हैं। योजना पोर्टल (UDID, निरामया, ADIP, समग्र शिक्षा) प्रमाणपत्र, सहायक उपकरण, बीमा और स्कूल सहायता से जुड़े हैं।',
    'notice.privacyBanner':
      'बाल डेटा सुरक्षा: बच्चे का नाम, जन्मतिथि, आधार, UDID नंबर, फोन नंबर या चिकित्सा विवरण कभी दर्ज न करें। निजी तैयारी नोट्स केवल आपके इस डिवाइस में रहते हैं और शेयर लिंक या मैप में नहीं जाते।',
    'notice.translationFallback':
      'कुछ लेबल हिन्दी में उपलब्ध न होने पर अंग्रेज़ी में दिखाए गए हैं। आधिकारिक केंद्र और योजना नियम अंग्रेज़ी में ही रहते हैं।',
    'filters.heading': 'केंद्र और योजना मार्ग खोजें',
    'filters.streamLabel': 'सहायता प्रकार',
    'filters.streamAll': 'सभी (चिकित्सा सेवा और योजना मार्गदर्शन)',
    'filters.streamMedical': 'चिकित्सा एवं प्रारंभिक हस्तक्षेप सेवा',
    'filters.streamScheme': 'योजना एवं अधिकार मार्गदर्शन',
    'filters.stateLabel': 'राज्य / केंद्र शासित प्रदेश',
    'filters.districtLabel': 'जिला',
    'filters.categoryLabel': 'सेवा श्रेणी',
    'filters.referralLabel': 'रेफरल मार्ग',
    'filters.appointmentLabel': 'अपॉइंटमेंट नियम',
    'filters.statusLabel': 'सत्यापन स्थिति',
    'filters.ageLabel': 'बच्चे की आयु (वर्ष में, वैकल्पिक — URL में साझा नहीं होती)',
    'filters.searchLabel': 'केंद्र, योजना या विभाग खोजें',
    'filters.reset': 'सभी फ़िल्टर रीसेट करें',
    'filters.share': 'शेयर करने योग्य फ़िल्टर लिंक कॉपी करें',
    'filters.plainLanguage': 'सरल भाषा सारांश मोड',
    'results.heading': 'सत्यापित केंद्र और योजना मार्ग',
    'stream.medical_care': 'चिकित्सा / प्रारंभिक हस्तक्षेप सेवा',
    'stream.scheme_navigation': 'योजना एवं लाभ मार्गदर्शन',
    'status.active': 'सक्रिय (आधिकारिक स्रोत सत्यापित)',
    'status.expired': 'समाप्त (Expired)',
    'status.paused': 'अस्थायी रूप से रुका / सशर्त',
    'status.unavailable': 'अनुपलब्ध',
    'status.awaiting_verification': 'सत्यापन लंबित',
    'status.staleTag': 'स्रोत जांच 180 दिन से पुरानी — पुनः सत्यापित करें',
    'eligibility.heading': 'आयु और क्षेत्र जानकारी जांच',
    'eligibility.disclaimer':
      'यह केवल प्रकाशित आयु सीमा और राज्य/जिला दायरे की जांच करता है। यह पात्रता निर्णय या चिकित्सा बोर्ड का विकल्प नहीं है।',
    'notes.heading': 'निजी तैयारी नोट्स (केवल इस डिवाइस पर)',
    'notes.exportJson': 'नोट्स एक्सपोर्ट करें (JSON)',
    'notes.deleteEntry': 'इस केंद्र का नोट हटाएं',
    'notes.deleteAll': 'सभी सहेजे गए नोट्स हटाएं',
    'state.loading': 'प्रारंभिक हस्तक्षेप एवं दिव्यांग सहायता निर्देशिका लोड हो रही है…',
    'state.empty': 'इन फ़िल्टर से कोई केंद्र या योजना नियम नहीं मिला।',
    'state.emptyGuidance':
      'यहाँ परिणाम न दिखने का अर्थ यह नहीं है कि सरकारी केंद्र मौजूद नहीं है। फ़िल्टर रीसेट करें या अपने जिला अस्पताल के RBSK/DEIC हेल्पडेस्क से संपर्क करें।',
    'state.offline':
      'आप ऑफ़लाइन प्रतीत होते हैं। कैश की गई निर्देशिका और इस डिवाइस पर सहेजे गए नोट्स पढ़े जा सकते हैं; बाहरी सरकारी लिंक के लिए इंटरनेट आवश्यक है।',
    'state.unavailable':
      'निर्देशिका डेटा अस्थायी रूप से उपलब्ध नहीं है। कृपया पुनः प्रयास करें या सीधे rbsk.mohfw.gov.in / swavlambancard.gov.in देखें।',
    'state.retry': 'पुनः लोड करें',
  }),

  bn: Object.freeze({
    'page.eyebrow': 'শিশু সহায়তা ও প্রতিবন্ধী রেফারেল নির্দেশিকা',
    'page.title': 'প্রারম্ভিক হস্তক্ষেপ ও প্রতিবন্ধী সহায়তা নির্দেশিকা',
    'page.subtitle':
      'শিশুদের জন্য সরকারি প্রারম্ভিক হস্তক্ষেপ কেন্দ্র, রেফারেল পথ, বয়সসীমা, অ্যাপয়েন্টমেন্ট নিয়ম ও প্রকল্প সহায়তার তথ্য।',
    'notice.informationalTitle': 'শুধুমাত্র তথ্যের জন্য — চিকিৎসা নির্ণয় বা স্ক্রিনিং নয়',
    'notice.translationFallback':
      'আপনার নির্বাচিত ভাষায় কিছু লেবেল অনুপলব্ধ থাকায় ইংরেজিতে দেখানো হচ্ছে। সরকারি কেন্দ্র ও প্রকল্পের তথ্য ইংরেজিতেই থাকে।',
    'filters.heading': 'কেন্দ্র ও প্রকল্প খুঁজুন',
    'filters.reset': 'সব ফিল্টার রিসেট করুন',
    'results.heading': 'যাচাইকৃত কেন্দ্র ও প্রকল্পের পথ',
    'status.active': 'সক্রিয় (উৎস যাচাইকৃত)',
    'status.awaiting_verification': 'যাচাইয়ের অপেক্ষায়',
  }),

  ta: Object.freeze({
    'page.eyebrow': 'குழந்தை ஆதரவு மற்றும் மாற்றுத்திறனாளி வழிகாட்டி',
    'page.title': 'ஆரம்பகால தலையீடு மற்றும் மாற்றுத்திறனாளி ஆதரவு பட்டியல்',
    'page.subtitle':
      'குழந்தைகளுக்கான அரசு ஆரம்பகால தலையீட்டு மையங்கள், பரிந்துரை வழிகள், வயது வரம்புகள் மற்றும் திட்ட வழிகாட்டுதல்.',
    'notice.informationalTitle': 'தகவலுக்காக மட்டுமே — மருத்துவ நோயறிதல் அல்லது பரிசோதனை அல்ல',
    'notice.translationFallback':
      'நீங்கள் தேர்ந்தெடுத்த மொழியில் சில தலைப்புகள் இல்லாததால் ஆங்கிலத்தில் காட்டப்படுகின்றன. அதிகாரப்பூர்வ பதிவுகள் ஆங்கிலத்தில் இருக்கும்.',
    'filters.heading': 'மையங்கள் மற்றும் திட்டங்களைத் தேடுங்கள்',
    'filters.reset': 'அனைத்து வடிகட்டிகளையும் மீட்டமை',
    'results.heading': 'சரிபார்க்கப்பட்ட மையங்கள் மற்றும் திட்ட வழிகள்',
    'status.active': 'செயலில் உள்ளது (சரிபார்க்கப்பட்டது)',
    'status.awaiting_verification': 'சரிபார்ப்பு நிலுவையில் உள்ளது',
  }),
});

/**
 * Resolves a UI label in `lang`, falling back cleanly to `en`, and reports whether
 * a fallback was needed so the UI can show an explicit translation-fallback notice.
 */
export function resolveDirectoryMessage(lang, key, explicitFallback = '') {
  const normalizedLang = typeof lang === 'string' && lang in DIRECTORY_MESSAGES ? lang : 'en';
  const langDict = DIRECTORY_MESSAGES[normalizedLang];
  if (langDict && typeof langDict[key] === 'string') {
    return { text: langDict[key], usedFallback: false, resolvedLang: normalizedLang };
  }
  const enText = DIRECTORY_MESSAGES.en[key];
  if (typeof enText === 'string') {
    return {
      text: enText,
      usedFallback: normalizedLang !== 'en',
      resolvedLang: 'en',
    };
  }
  return {
    text: explicitFallback || key,
    usedFallback: normalizedLang !== 'en',
    resolvedLang: 'en',
  };
}

/**
 * Computes translation coverage for a locale against the English base keys.
 */
export function getDirectoryTranslationCoverage(lang) {
  const baseKeys = Object.keys(DIRECTORY_MESSAGES.en);
  const dict = DIRECTORY_MESSAGES[lang] || {};
  const translated = baseKeys.filter((k) => typeof dict[k] === 'string' && dict[k].trim() !== '').length;
  return {
    lang,
    translated,
    total: baseKeys.length,
    isComplete: translated === baseKeys.length,
    missingKeys: baseKeys.filter((k) => typeof dict[k] !== 'string'),
  };
}
