/**
 * Multilingual UI message catalog for Public Transport Fare Revision and
 * Passenger Entitlement Change Explainer (#3824).
 *
 * Aligns with LanguageContext (`en`, `hi`, `bn`, `ta`).
 * Missing translations deterministically fall back to English and signal
 * `usedFallback: true` so the UI displays a transparent fallback banner.
 */

export const FARE_MESSAGES_EN = Object.freeze({
  'header.eyebrow': 'Public Transport Access & Tariffs',
  'header.title': 'Public Transport Fare Revision & Passenger Entitlement Explainer',
  'header.subtitle': 'Compare dated official fare revisions by route or zone, inspect concession rules and supersession history, keep private checklists offline, and report fare mismatches for human review.',
  'header.badge': 'Official-Source Traceable',
  'disclaimer.nonDetermination': 'No legal conclusion, entitlement, fee, deadline, or status is inferred from incomplete records. Missing, stale (>180 days), or conflicting entries are visibly flagged.',
  'disclaimer.privacy': 'Privacy & Credential Safety: Do not enter passwords, OTPs, Aadhaar, PAN, phone numbers, emails, bank/UPI details, or pass serial numbers. Private notes stay on this device only.',
  'controls.lowBandwidthOn': 'Low-bandwidth mode: ON (compact text view)',
  'controls.lowBandwidthOff': 'Low-bandwidth mode: OFF',
  'controls.plainLanguageOn': 'Plain-language mode: ON',
  'controls.plainLanguageOff': 'Plain-language mode: OFF',
  'step1.title': 'Step 1 · Jurisdiction, Authority & Route / Zone',
  'step2.title': 'Step 2 · Fare Revision Comparison & Concession Rules',
  'step3.title': 'Step 3 · Effective Date & Supersession History',
  'step4.title': 'Step 4 · Passenger Checklist, Private Notes & Case Summary',
  'step5.title': 'Step 5 · Report Mismatch, Conflict or Source Correction',
  'filters.state': 'State / Union Territory',
  'filters.mode': 'Transport Mode',
  'filters.authority': 'Transport Authority / Operator',
  'filters.category': 'Revision Category',
  'filters.passengerGroup': 'Passenger Entitlement Group',
  'filters.search': 'Search route, zone, notice number, or city',
  'filters.reset': 'Reset filters',
  'states.offline': 'You are offline. Showing bundled official-source fixtures and device-only checklists. Mismatch submissions will resume when connected.',
  'states.serviceUnavailable': 'Live moderation/lookup service is temporarily unavailable. Showing local official fixtures and offline tools.',
  'states.emptyTitle': 'No verified fare revision record found for this selection',
  'states.emptyBody': 'A missing lookup does not mean fares are unchanged—check the issuing transport authority portal or report a coverage gap below.',
  'fallback.notice': 'Some labels or official notice clauses are displayed in English because a reviewed translation in your selected language is unavailable.',
  'glossary.title': 'Contextual Plain-Language Glossary',
  'checklist.title': 'Verification Checklist & Private Evidence Notes (Device-Only)',
  'summary.title': 'Printable Case Summary (Privacy-Minimised)',
  'report.title': 'Submit Passenger Mismatch or Source Correction (Human-Reviewed)',
});

export const FARE_MESSAGES_HI = Object.freeze({
  'header.eyebrow': 'सार्वजनिक परिवहन किराया एवं रियायत',
  'header.title': 'सार्वजनिक परिवहन किराया संशोधन और यात्री पात्रता मार्गदर्शिका',
  'header.subtitle': 'रूट या ज़ोन के अनुसार आधिकारिक किराया संशोधन की तुलना करें, रियायत नियम और संशोधन इतिहास देखें, तथा मानव समीक्षा के लिए विसंगति रिपोर्ट दर्ज करें।',
  'header.badge': 'आधिकारिक स्रोत आधारित',
  'disclaimer.nonDetermination': 'अधूरे रिकॉर्ड से कोई कानूनी निष्कर्ष, पात्रता, शुल्क या समय-सीमा नहीं निकाली जाती। अधूरी, पुरानी (>180 दिन) या विरोधाभासी जानकारी स्पष्ट रूप से चिह्नित की जाती है।',
  'disclaimer.privacy': 'गोपनीयता सुरक्षा: पासवर्ड, ओटीपी, आधार, पैन, फ़ोन नंबर, ईमेल या पास नंबर न दर्ज करें। निजी नोट्स केवल इस डिवाइस पर रहते हैं।',
  'controls.lowBandwidthOn': 'लो-बैंडविड्थ मोड: चालू (संक्षिप्त पाठ दृश्य)',
  'controls.lowBandwidthOff': 'लो-बैंडविड्थ मोड: बंद',
  'controls.plainLanguageOn': 'सरल भाषा मोड: चालू',
  'controls.plainLanguageOff': 'सरल भाषा मोड: बंद',
  'step1.title': 'चरण 1 · क्षेत्राधिकार, प्राधिकरण और रूट / ज़ोन चुनें',
  'step2.title': 'चरण 2 · किराया तुलना और यात्री रियायत नियम',
  'step3.title': 'चरण 3 · प्रभावी तिथि और संशोधन इतिहास',
  'step4.title': 'चरण 4 · जांच सूची, निजी नोट्स और प्रिंट करने योग्य सारांश',
  'step5.title': 'चरण 5 · किराया विसंगति या स्रोत सुधार रिपोर्ट करें',
  'filters.state': 'राज्य / केंद्र शासित प्रदेश',
  'filters.mode': 'परिवहन माध्यम',
  'filters.authority': 'परिवहन प्राधिकरण / ऑपरेटर',
  'filters.category': 'संशोधन श्रेणी',
  'filters.passengerGroup': 'यात्री रियायत वर्ग',
  'filters.search': 'रूट, ज़ोन, नोटिस संख्या या शहर खोजें',
  'filters.reset': 'फ़िल्टर रीसेट करें',
  'states.offline': 'आप ऑफ़लाइन हैं। बंडल किए गए आधिकारिक रिकॉर्ड और स्थानीय जांच सूची दिखाई जा रही है।',
  'states.emptyTitle': 'इस चयन के लिए कोई सत्यापित किराया संशोधन रिकॉर्ड नहीं मिला',
  'fallback.notice': 'चयनित भाषा में सत्यापित अनुवाद उपलब्ध न होने के कारण कुछ लेबल और आधिकारिक खंड अंग्रेज़ी में दिखाए जा रहे हैं।',
  'glossary.title': 'सरल भाषा शब्दावली',
});

export const FARE_MESSAGES_BN = Object.freeze({
  'header.title': 'গণপরিবহণ ভাড়া সংশোধন ও যাত্রী ছাড় নির্দেশিকা',
  'filters.state': 'রাজ্য / কেন্দ্রশাসিত অঞ্চল',
  'filters.mode': 'পরিবহণ মাধ্যম',
  'filters.reset': 'ফিল্টার রিসেট করুন',
  'fallback.notice': 'নির্বাচিত ভাষায় যাচাইকৃত অনুবাদ উপলব্ধ না থাকায় কিছু লেবেল এবং সরকারি বিজ্ঞপ্তির অংশ ইংরেজিতে দেখানো হচ্ছে।',
});

export const FARE_MESSAGES_TA = Object.freeze({
  'header.title': 'பொதுப் போக்குவரத்து கட்டண திருத்தம் மற்றும் பயணிகள் சலுகை வழிகாட்டி',
  'filters.state': 'மாநிலம் / யூனியன் பிரதேசம்',
  'filters.mode': 'போக்குவரத்து வகை',
  'filters.reset': 'வடிகட்டிகளை மீட்டமை',
  'fallback.notice': 'தேர்ந்தெடுக்கப்பட்ட மொழியில் சரிபார்க்கப்பட்ட மொழிபெயர்ப்பு இல்லாததால் சில தலைப்புகள் மற்றும் அரசு விதிகள் ஆங்கிலத்தில் காட்டப்படுகின்றன.',
});

export const FARE_DICTIONARIES = Object.freeze({
  en: FARE_MESSAGES_EN,
  hi: FARE_MESSAGES_HI,
  bn: FARE_MESSAGES_BN,
  ta: FARE_MESSAGES_TA,
});

export function createFareTranslator(language = 'en') {
  const normalized = FARE_DICTIONARIES[language] ? language : 'en';
  const dict = FARE_DICTIONARIES[normalized];
  let usedFallback = false;

  const t = (key, explicitFallback) => {
    if (Object.prototype.hasOwnProperty.call(dict, key)) {
      return dict[key];
    }
    if (normalized !== 'en') {
      usedFallback = true;
    }
    if (Object.prototype.hasOwnProperty.call(FARE_MESSAGES_EN, key)) {
      return FARE_MESSAGES_EN[key];
    }
    return explicitFallback ?? key;
  };

  const hasFallback = () => {
    if (normalized === 'en') return false;
    return usedFallback || Object.keys(FARE_MESSAGES_EN).some((k) => !Object.prototype.hasOwnProperty.call(dict, k));
  };

  return { language: normalized, t, hasFallback };
}
