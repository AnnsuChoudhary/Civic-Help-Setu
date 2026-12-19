/**
 * Multilingual UI & Glossary Strings for Public Works Tender-to-Completion
 * Citizen Milestone Transparency Tracker (#3827).
 *
 * Supported languages:
 * - en: English (complete base dictionary)
 * - hi: Hindi (complete UI labels)
 * - ta: Tamil (core labels with transparent fallback to English)
 * - bn: Bengali (core labels with transparent fallback to English)
 */

export const TRACKER_SUPPORTED_LOCALES = Object.freeze(['en', 'hi', 'ta', 'bn']);

export const TRACKER_MESSAGES = Object.freeze({
  en: Object.freeze({
    'page.eyebrow': 'Public Works & Procurement Transparency',
    'page.title': 'Public Works Tender-to-Completion Milestone Tracker',
    'page.subtitle':
      'Trace tender notices, corrigenda, work orders, and physical milestones using dated official sources—while keeping citizen field observations clearly separate and flagging missing or conflicting data.',
    'guardrail.title': 'Evidence & Non-Inference Guardrail',
    'guardrail.body':
      'This tracker never invents or guesses missing deadlines, statutory fees, legal conclusions, or completion statuses. Missing, stale (>90 days), duplicate, or conflicting records are flagged explicitly. Do not enter passwords, OTPs, Aadhaar, phone numbers, emails, or personal identities.',
    'controls.languageLabel': 'Language',
    'controls.plainLanguage': 'Plain-language mode',
    'controls.lowBandwidth': 'Low-bandwidth mode',
    'controls.offlineNotice':
      'Offline or low-bandwidth mode active: cached project records, checklists, and device-only notes remain readable without external network calls.',
    'controls.translationFallback':
      'Some labels are unavailable in the selected language and are shown in English. Official government source titles remain in their published language.',
    'journey.heading': 'Step-by-Step Citizen Verification Journey',
    'journey.step1Title': '1. Find Work & Jurisdiction',
    'journey.step1Desc': 'Filter by state, authority, category, or look up a tender / work-order ID.',
    'journey.step2Title': '2. Check Sources & Amendments',
    'journey.step2Desc': 'Verify publication dates, supersession history, and extracted contract clauses.',
    'journey.step3Title': '3. Compare Milestones & Gaps',
    'journey.step3Desc': 'Review official progress milestones alongside missing, stale, or conflict alerts.',
    'journey.step4Title': '4. Checklist, Notes & Observation',
    'journey.step4Desc': 'Keep private device-only field notes or submit a non-PII citizen observation.',
    'journey.step5Title': '5. Human Review & Case Summary',
    'journey.step5Desc': 'Inspect review queues, audit history, and print or download a neutral summary.',
    'filters.jurisdiction': 'Jurisdiction (State / UT)',
    'filters.authority': 'Contracting Authority',
    'filters.category': 'Work Category',
    'filters.status': 'Work Order Status',
    'filters.search': 'Search or Lookup ID (Project, Tender, Work Order)',
    'filters.lookupBtn': 'Lookup Exact ID',
    'filters.resetBtn': 'Reset Filters',
    'sections.officialTitle': 'Official Ledger: Tender Award, Work Order & Milestones',
    'sections.officialBadge': 'Official Dated Source Record',
    'sections.citizenTitle': 'Citizen Observations (User-Submitted — Separate from Official Ledger)',
    'sections.citizenBadge': 'Citizen-Submitted — Not Official Certification',
    'sections.warningsTitle': 'Missing, Stale, Duplicate & Conflict Warnings',
    'sections.checklistTitle': 'Citizen Site-Verification Checklist (Device-Only)',
    'sections.privateNotesTitle': 'Private Evidence Notes (Device-Only, Never Published)',
    'sections.glossaryTitle': 'Contextual Plain-Language Glossary',
    'sections.reviewTitle': 'Human Review Queue & Audit History',
    'states.empty': 'No public works records match your current filters.',
    'states.lookupErrorTitle': 'Record Lookup Failed',
    'states.retry': 'Retry / Show All Works',
    'actions.printSummary': 'Printable Neutral Case Summary',
  }),

  hi: Object.freeze({
    'page.eyebrow': 'सार्वजनिक निर्माण एवं निविदा पारदर्शिता',
    'page.title': 'सार्वजनिक निर्माण निविदा-से-पूर्णता नागरिक माइलस्टोन ट्रैकर',
    'page.subtitle':
      'दिनांकित आधिकारिक स्रोतों से निविदा सूचना, शुद्धिपत्र (corrigendum), कार्य आदेश और माइलस्टोन देखें—नागरिक टिप्पणियों को अलग रखते हुए और अधूरे या विरोधाभासी डेटा को स्पष्ट चेतावनी के साथ पहचानें।',
    'guardrail.title': 'साक्ष्य एवं गैर-अनुमान सुरक्षा नियम',
    'guardrail.body':
      'यह ट्रैकर अधूरे रिकॉर्ड से कोई समय-सीमा, शुल्क, कानूनी निष्कर्ष या पूर्णता स्थिति स्वयं नहीं जोड़ता। गुम, पुराने (>90 दिन), डुप्लिकेट या विरोधाभासी डेटा को स्पष्ट रूप से चिह्नित किया जाता है। पासवर्ड, OTP, आधार, फोन नंबर या ईमेल कभी न लिखें।',
    'controls.languageLabel': 'भाषा',
    'controls.plainLanguage': 'सरल भाषा मोड',
    'controls.lowBandwidth': 'कम-बैंडविड्थ मोड',
    'controls.offlineNotice':
      'ऑफ़लाइन या कम-बैंडविड्थ मोड सक्रिय: सहेजे गए प्रोजेक्ट रिकॉर्ड, चेकलिस्ट और डिवाइस-सीमित नोट्स बिना नेटवर्क के पढ़े जा सकते हैं।',
    'controls.translationFallback':
      'कुछ लेबल चुनी गई भाषा में उपलब्ध न होने पर अंग्रेज़ी में दिखाए गए हैं। आधिकारिक दस्तावेज़ शीर्षक मूल भाषा में रहते हैं।',
    'journey.heading': 'चरण-दर-चरण नागरिक सत्यापन यात्रा',
    'journey.step1Title': '1. कार्य और क्षेत्र चुनें',
    'journey.step1Desc': 'राज्य, विभाग, श्रेणी चुनें या निविदा/कार्य आदेश संख्या खोजें।',
    'journey.step2Title': '2. आधिकारिक स्रोत और संशोधन जांचें',
    'journey.step2Desc': 'प्रकाशन तिथि, संशोधन इतिहास और अनुबंध शर्तें देखें।',
    'journey.step3Title': '3. माइलस्टोन और कमियां देखें',
    'journey.step3Desc': 'आधिकारिक प्रगति के साथ गुम, पुराने या विरोधाभासी अलर्ट जांचें।',
    'journey.step4Title': '4. चेकलिस्ट, निजी नोट्स व टिप्पणी',
    'journey.step4Desc': 'डिवाइस पर निजी नोट्स सहेजें या बिना व्यक्तिगत डेटा वाली नागरिक टिप्पणी जोड़ें।',
    'journey.step5Title': '5. मानव समीक्षा और प्रिंटेबल सारांश',
    'journey.step5Desc': 'समीक्षा कतार, ऑडिट इतिहास देखें और तटस्थ केस सारांश प्रिंट करें।',
    'filters.jurisdiction': 'क्षेत्राधिकार (राज्य / केंद्र शासित प्रदेश)',
    'filters.authority': 'अनुबंध प्राधिकरण',
    'filters.category': 'कार्य श्रेणी',
    'filters.status': 'कार्य आदेश स्थिति',
    'filters.search': 'खोजें या ID जांचें (प्रोजेक्ट, टेंडर, वर्क ऑर्डर)',
    'filters.lookupBtn': 'सटीक ID खोजें',
    'filters.resetBtn': 'फ़िल्टर रीसेट करें',
    'sections.officialTitle': 'आधिकारिक अभिलेख: निविदा, कार्य आदेश और माइलस्टोन',
    'sections.officialBadge': 'आधिकारिक दिनांकित स्रोत रिकॉर्ड',
    'sections.citizenTitle': 'नागरिक अवलोकन (उपयोगकर्ता द्वारा — आधिकारिक प्रमाण नहीं)',
    'sections.citizenBadge': 'नागरिक-प्रस्तुत — अनिश्चितता चिह्नित',
    'sections.warningsTitle': 'गुम, पुरानी, डुप्लिकेट और विरोधाभासी चेतावनियाँ',
    'sections.checklistTitle': 'नागरिक स्थल-सत्यापन चेकलिस्ट (केवल डिवाइस पर)',
    'sections.privateNotesTitle': 'निजी साक्ष्य नोट्स (केवल डिवाइस पर, प्रकाशित नहीं)',
    'sections.glossaryTitle': 'संदर्भ-आधारित सरल शब्दावली',
    'sections.reviewTitle': 'मानव समीक्षा कतार और ऑडिट इतिहास',
    'states.empty': 'आपके वर्तमान फ़िल्टर से कोई सार्वजनिक निर्माण रिकॉर्ड मेल नहीं खाता।',
    'states.lookupErrorTitle': 'रिकॉर्ड खोज विफल',
    'states.retry': 'पुनः प्रयास करें / सभी कार्य दिखाएं',
    'actions.printSummary': 'प्रिंटेबल तटस्थ केस सारांश',
  }),

  ta: Object.freeze({
    'page.eyebrow': 'பொதுப்பணி மற்றும் ஒப்பந்த வெளிப்படைத்தன்மை',
    'page.title': 'பொதுப்பணி ஒப்பந்தம் முதல் நிறைவு வரை மைல்கல் கண்காணிப்பு',
    'controls.languageLabel': 'மொழி',
    'controls.plainLanguage': 'எளிய மொழி நிலை',
    'controls.lowBandwidth': 'குறைந்த அலைவரிசை நிலை',
    'filters.resetBtn': 'வடிகட்டிகளை மீட்டமை',
    'sections.officialTitle': 'அதிகாரப்பூர்வ பதிவு: ஒப்பந்தம், பணி ஆணை மற்றும் மைல்கற்கள்',
    'sections.citizenTitle': 'குடிமக்கள் களக் குறிப்புகள் (அதிகாரப்பூர்வ சான்று அல்ல)',
    'sections.glossaryTitle': 'எளிய விளக்க அகராதி',
    'actions.printSummary': 'அச்சிடக்கூடிய நடுநிலை சுருக்கம்',
  }),

  bn: Object.freeze({
    'page.eyebrow': 'গণপূর্ত ও দরপত্র স্বচ্ছতা',
    'page.title': 'গণপূর্ত দরপত্র-থেকে-সমাপ্তি নাগরিক মাইলফলক ট্র্যাকার',
    'controls.languageLabel': 'ভাষা',
    'controls.plainLanguage': 'সহজ ভাষা মোড',
    'controls.lowBandwidth': 'কম-ব্যান্ডউইথ মোড',
    'filters.resetBtn': 'ফিল্টার রিসেট করুন',
    'sections.officialTitle': 'সরকারি নথি: দরপত্র, কার্যাদেশ ও মাইলফলক',
    'sections.citizenTitle': 'নাগরিক পর্যবেক্ষণ (সরকারি প্রত্যয়ন নয়)',
    'sections.glossaryTitle': 'সহজ ভাষার শব্দকোষ',
    'actions.printSummary': 'মুদ্রণযোগ্য নিরপেক্ষ সারাংশ',
  }),
});

/**
 * Resolves a localized UI message with transparent fallback to English.
 */
export function getTrackerMessage(locale, key) {
  const safeLocale = TRACKER_SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
  const dict = TRACKER_MESSAGES[safeLocale] || TRACKER_MESSAGES.en;
  if (Object.prototype.hasOwnProperty.call(dict, key)) {
    return { text: dict[key], isFallback: false };
  }
  const fallbackText = TRACKER_MESSAGES.en[key] ?? key;
  return { text: fallbackText, isFallback: safeLocale !== 'en' };
}

export function localeHasFallbacks(locale) {
  const safeLocale = TRACKER_SUPPORTED_LOCALES.includes(locale) ? locale : 'en';
  if (safeLocale === 'en') return false;
  const dict = TRACKER_MESSAGES[safeLocale] || {};
  return Object.keys(TRACKER_MESSAGES.en).some((k) => !Object.prototype.hasOwnProperty.call(dict, k));
}
