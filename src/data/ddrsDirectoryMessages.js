/**
 * Translation-ready interface messages for the DDRS Service Provider Directory (#3709).
 *
 * Supported Indian languages aligned with Civic Help Setu LanguageContext:
 * - en: English (complete base dictionary)
 * - hi: Hindi (complete UI labels)
 * - bn: Bengali (core navigation & headings; missing keys transparently fall back to English)
 * - ta: Tamil (core navigation & headings; missing keys transparently fall back to English)
 *
 * Official DEPwD source citations, NGO names, and statutory notices remain in English
 * unless reviewed translations exist, with an explicit fallback label shown to users.
 */

export const DDRS_SUPPORTED_LOCALES = Object.freeze(['en', 'hi', 'bn', 'ta']);

export const DDRS_MESSAGES = Object.freeze({
  en: Object.freeze({
    'page.eyebrow': 'DEPwD Rehabilitation Scheme & NGO Directory',
    'page.title': 'DDRS Service Provider Directory',
    'page.subtitle':
      'Source-verified guide to the Deendayal Divyangjan Rehabilitation Scheme (DDRS): scheme purpose, 8 official project categories, NGOs cited in DEPwD grant records, referral routes, and grievance channels.',
    'notice.distinctionTitle': 'Funded NGO vs. Government Office — Know the Difference',
    'notice.distinctionBody':
      'Organisations funded under DDRS are independent non-governmental Implementing Agencies (NGOs/VOs) receiving Grant-in-Aid — NOT government offices, District Hospitals, or DDRCs. Never assume an NGO centre is run by a government officer.',
    'notice.nonGuaranteeTitle': 'Grant Listing Does Not Guarantee Quality or Vacancies',
    'notice.nonGuaranteeBody':
      'Appearing in a DEPwD grant-release register does not verify current-day staffing, service quality, free seats, or open vacancies. Always verify live operational status, fees, and timings directly before travelling.',
    'notice.privacyTitle': 'Minimal Data & Local-Only Enquiry Notes',
    'notice.privacyBody':
      'Never enter Aadhaar, UDID numbers, PAN, phone numbers, emails, bank details, or medical/clinical records. Private enquiry notes remain in this browser only and are excluded from shareable URLs, public maps, and analytics.',
    'notice.translationFallback':
      'Some interface labels or official DEPwD records are unavailable in your selected language and are displayed in English rather than machine-translated.',
    'filters.heading': 'Filter Providers, Jurisdictions & Official Rules',
    'filters.entityType': 'Organisation / record type',
    'filters.state': 'State / Union Territory',
    'filters.district': 'District',
    'filters.category': 'DDRS service category',
    'filters.status': 'Verification status',
    'filters.search': 'Search organisation, project, district, or authority',
    'filters.hideStale': 'Hide stale source checks (> 180 days)',
    'filters.plainLanguage': 'Plain-language summary mode',
    'filters.reset': 'Reset all filters',
    'filters.share': 'Copy safe filter link',
    'status.active': 'Active (Source Verified)',
    'status.expired': 'Expired',
    'status.paused': 'Paused / Conditional',
    'status.unavailable': 'Unavailable',
    'status.awaiting_verification': 'Awaiting Verification',
    'status.stale': 'Needs re-verification (> 180 days old)',
    'entity.ddrs_funded_ngo': 'DDRS-Funded NGO / Voluntary Organisation (Not a Govt Office)',
    'entity.government_office_or_ddrc': 'Government Office / Verification Desk',
    'entity.statutory_grievance_body': 'Statutory Grievance Authority (RPwD Act)',
    'entity.scheme_rule': 'Official DDRS Scheme Rule',
    'eligibility.heading': 'Beneficiary Access & NGO Eligibility Readiness Check',
    'eligibility.disclaimer':
      'Informational readiness check only. Civic Help Setu never determines final admission, grant sanction, vacancies, or individual benefit eligibility.',
    'notes.heading': 'Private Enquiry Notes & Visit Checklist (This Device Only)',
    'notes.exportJson': 'Export notes (JSON)',
    'notes.deleteEntry': 'Delete note for this record',
    'notes.deleteAll': 'Delete all saved notes',
    'corrections.heading': 'Request a Source-Backed Directory Correction',
    'state.loading': 'Loading DDRS Service Provider Directory…',
    'state.empty': 'No DDRS providers or rules match the selected filters.',
    'state.emptyGuidance':
      'Zero results here does not mean no DDRS-funded centre operates in your district. Check the official DEPwD Grant Release archive or e-Anudaan portal, or reset filters below.',
    'state.offline':
      'You are offline. Bundled directory records and your device-local enquiry notes remain accessible; external .gov.in verification links need an active internet connection.',
    'state.unavailable':
      'Directory service is temporarily unavailable. Retry below or verify directly on official DEPwD and e-Anudaan portals.',
    'state.retry': 'Retry loading directory',
  }),

  hi: Object.freeze({
    'page.eyebrow': 'DEPwD पुनर्वास योजना एवं NGO निर्देशिका',
    'page.title': 'DDRS सेवा प्रदाता निर्देशिका',
    'page.subtitle':
      'दीनदयाल दिव्यांगजन पुनर्वास योजना (DDRS) के लिए आधिकारिक-स्रोत आधारित मार्गदर्शिका: योजना का उद्देश्य, 8 सेवा श्रेणियाँ, अनुदान प्राप्त NGO, रेफरल मार्ग और शिकायत चैनल।',
    'notice.distinctionTitle': 'अनुदान प्राप्त NGO बनाम सरकारी कार्यालय — अंतर समझें',
    'notice.distinctionBody':
      'DDRS के अंतर्गत अनुदान प्राप्त संस्थाएँ स्वतंत्र गैर-सरकारी संगठन (NGO) हैं — सरकारी कार्यालय, जिला अस्पताल या DDRC नहीं।',
    'notice.nonGuaranteeTitle': 'अनुदान सूची गुणवत्ता या खाली सीटों की गारंटी नहीं है',
    'notice.nonGuaranteeBody':
      'आधिकारिक अनुदान सूची में नाम होने का अर्थ वर्तमान स्टाफ, सेवा गुणवत्ता या रिक्त सीटों की गारंटी नहीं है। यात्रा से पहले सीधे पुष्टि करें।',
    'notice.privacyTitle': 'न्यूनतम डेटा एवं केवल इसी डिवाइस पर निजी नोट्स',
    'notice.privacyBody':
      'कभी भी आधार, UDID नंबर, पैन, फ़ोन नंबर, ईमेल, बैंक विवरण या चिकित्सा रिकॉर्ड दर्ज न करें। निजी नोट्स केवल इस ब्राउज़र में रहते हैं और शेयर लिंक या एनालिटिक्स में नहीं जाते।',
    'notice.translationFallback':
      'कुछ लेबल या आधिकारिक DEPwD विवरण आपकी चुनी हुई भाषा में उपलब्ध न होने के कारण अंग्रेज़ी में दिखाए गए हैं।',
    'filters.heading': 'सेवा प्रदाता, क्षेत्र और नियम खोजें',
    'filters.entityType': 'संस्था / रिकॉर्ड प्रकार',
    'filters.state': 'राज्य / केंद्र शासित प्रदेश',
    'filters.district': 'जिला',
    'filters.category': 'DDRS सेवा श्रेणी',
    'filters.status': 'सत्यापन स्थिति',
    'filters.search': 'संस्था, प्रोजेक्ट, जिला या विभाग खोजें',
    'filters.hideStale': '180 दिन से पुराने स्रोत छिपाएँ',
    'filters.plainLanguage': 'सरल भाषा सारांश मोड',
    'filters.reset': 'सभी फ़िल्टर रीसेट करें',
    'filters.share': 'सुरक्षित फ़िल्टर लिंक कॉपी करें',
    'status.active': 'सक्रिय (आधिकारिक स्रोत सत्यापित)',
    'status.expired': 'समाप्त (Expired)',
    'status.paused': 'रोका गया / सशर्त',
    'status.unavailable': 'अनुपलब्ध',
    'status.awaiting_verification': 'सत्यापन लंबित',
    'status.stale': 'पुनः सत्यापन आवश्यक (180 दिन से पुराना)',
    'entity.ddrs_funded_ngo': 'DDRS अनुदान प्राप्त NGO (सरकारी कार्यालय नहीं)',
    'entity.government_office_or_ddrc': 'सरकारी कार्यालय / सत्यापन डेस्क',
    'entity.statutory_grievance_body': 'वैधानिक शिकायत प्राधिकरण (RPwD अधिनियम)',
    'entity.scheme_rule': 'आधिकारिक DDRS योजना नियम',
    'eligibility.heading': 'लाभार्थी पहुँच एवं NGO पात्रता तैयारी जांच',
    'eligibility.disclaimer':
      'केवल जानकारी के लिए जांच। यह प्रवेश, अनुदान स्वीकृति या रिक्त सीटों की गारंटी नहीं देता।',
    'notes.heading': 'निजी पूछताछ नोट्स और चेकलिस्ट (केवल इस डिवाइस पर)',
    'notes.exportJson': 'नोट्स एक्सपोर्ट करें (JSON)',
    'notes.deleteEntry': 'इस रिकॉर्ड का नोट हटाएँ',
    'notes.deleteAll': 'सभी सहेजे गए नोट्स हटाएँ',
    'corrections.heading': 'स्रोत-आधारित सुधार अनुरोध तैयार करें',
    'state.loading': 'DDRS सेवा प्रदाता निर्देशिका लोड हो रही है…',
    'state.empty': 'चयनित फ़िल्टर से कोई DDRS संस्था या नियम नहीं मिला।',
    'state.emptyGuidance':
      'यहाँ शून्य परिणाम का अर्थ यह नहीं है कि आपके जिले में कोई DDRS केंद्र नहीं है। फ़िल्टर रीसेट करें या DEPwD / e-Anudaan पोर्टल देखें।',
    'state.offline':
      'आप ऑफ़लाइन हैं। कैश की गई निर्देशिका और आपके स्थानीय नोट्स उपलब्ध हैं; बाहरी सरकारी लिंक के लिए इंटरनेट आवश्यक है।',
    'state.unavailable':
      'निर्देशिका सेवा अस्थायी रूप से अनुपलब्ध है। पुनः प्रयास करें या सीधे DEPwD और e-Anudaan पोर्टल देखें।',
    'state.retry': 'पुनः लोड करें',
  }),

  bn: Object.freeze({
    'page.eyebrow': 'DEPwD পুনর্বাসন প্রকল্প ও NGO নির্দেশিকা',
    'page.title': 'DDRS পরিষেবা প্রদানকারী নির্দেশিকা',
    'page.subtitle':
      'দীনদয়াল দিব্যাঙ্গজন পুনর্বাসন প্রকল্প (DDRS)-এর সরকারি উৎস-ভিত্তিক নির্দেশিকা: প্রকল্পের উদ্দেশ্য, ৮টি বিভাগ, অনুদানপ্রাপ্ত NGO, রেফারেল ও অভিযোগের পথ।',
    'notice.translationFallback':
      'নির্বাচিত ভাষায় কিছু লেবেল ও সরকারি DEPwD তথ্য অনুপলব্ধ থাকায় ইংরেজিতে দেখানো হয়েছে।',
    'filters.heading': 'প্রতিষ্ঠান, অঞ্চল ও নিয়ম ফিল্টার করুন',
    'filters.reset': 'সব ফিল্টার রিসেট করুন',
    'status.active': 'সক্রিয় (উৎস যাচাইকৃত)',
    'status.awaiting_verification': 'যাচাইয়ের অপেক্ষায়',
    'state.retry': 'পুনরায় লোড করুন',
  }),

  ta: Object.freeze({
    'page.eyebrow': 'DEPwD மறுவாழ்வுத் திட்டம் மற்றும் NGO பட்டியல்',
    'page.title': 'DDRS சேவை வழங்குநர் பட்டியல்',
    'page.subtitle':
      'தீன்தயாள் மாற்றுத்திறனாளிகள் மறுவாழ்வுத் திட்டம் (DDRS) பற்றிய அதிகாரப்பூர்வ ஆதார வழிகாட்டி: நோக்கம், 8 சேவைப் பிரிவுகள், நிதியுதவி பெறும் NGOக்கள், பரிந்துரை மற்றும் புகார் வழிகள்.',
    'notice.translationFallback':
      'தேர்ந்தெடுத்த மொழியில் சில தலைப்புகள் மற்றும் DEPwD பதிவுகள் இல்லாததால் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
    'filters.heading': 'நிறுவனங்கள், பகுதி மற்றும் விதிகளை வடிகட்டவும்',
    'filters.reset': 'அனைத்து வடிகட்டிகளையும் மீட்டமை',
    'status.active': 'செயலில் உள்ளது (சரிபார்க்கப்பட்டது)',
    'status.awaiting_verification': 'சரிபார்ப்பு நிலுவையில் உள்ளது',
    'state.retry': 'மீண்டும் ஏற்றவும்',
  }),
});

/**
 * Resolves a UI label in `lang` with explicit fallback to English (`en`),
 * returning whether fallback occurred so the UI can warn users transparently.
 */
export function resolveDdrsMessage(lang, key, explicitFallback = '') {
  const normalizedLang = typeof lang === 'string' && lang in DDRS_MESSAGES ? lang : 'en';
  const langDict = DDRS_MESSAGES[normalizedLang];
  if (langDict && typeof langDict[key] === 'string') {
    return { text: langDict[key], usedFallback: false, resolvedLang: normalizedLang };
  }
  const enText = DDRS_MESSAGES.en[key];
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
 * Computes UI translation coverage for a locale relative to English base keys.
 */
export function getDdrsTranslationCoverage(lang) {
  const normalizedLang = typeof lang === 'string' && lang in DDRS_MESSAGES ? lang : 'en';
  const baseKeys = Object.keys(DDRS_MESSAGES.en);
  const dict = DDRS_MESSAGES[normalizedLang] || {};
  const translated = baseKeys.filter((k) => typeof dict[k] === 'string' && dict[k].trim() !== '').length;
  return {
    lang: normalizedLang,
    translated,
    total: baseKeys.length,
    percent: baseKeys.length ? Math.round((translated / baseKeys.length) * 100) : 100,
    isComplete: translated === baseKeys.length,
    missingKeys: baseKeys.filter((k) => typeof dict[k] !== 'string'),
  };
}

/**
 * Resolves a localized field (`projectTitle` or `plainLanguageSummary`) on a directory record,
 * flagging transparent English fallback when no reviewed translation exists.
 */
export function getLocalizedDdrsRecordField(record, field, lang = 'en') {
  const translated = lang && lang !== 'en' ? record?.translations?.[lang]?.[field] : undefined;
  if (typeof translated === 'string' && translated.trim()) {
    return { text: translated, isFallback: false };
  }
  const base = record?.[field];
  return {
    text: typeof base === 'string' ? base : '',
    isFallback: Boolean(lang && lang !== 'en' && typeof base === 'string' && base.length > 0),
  };
}
