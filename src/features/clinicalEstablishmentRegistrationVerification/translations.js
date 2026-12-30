/**
 * @file translations.js
 * @description Bilingual UI copy (English and Hindi) for Clinical Establishment
 * Registration Verification and Complaint Evidence (#6931).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

const COPY = Object.freeze({
  en: {
    eyebrow: 'Healthcare Regulation · Information & Navigation Aid',
    title: 'Clinical Establishment Registration Verification & Complaint Evidence',
    subtitle:
      'Identify the right registering authority across Central, State, District, and Local tiers, check verification distinctions, prepare privacy-safe complaint evidence, and review official source freshness.',
    badgeText: 'Not a Government Service',
    scopeBannerTitle: 'Information & Navigation Aid Only — Not a Government Service',
    scopeBannerBody:
      'Civic Help Setu does not register or approve establishments, verify live registry status, submit complaints, determine legal negligence, or guarantee outcomes. Everything you enter stays in your browser.',
    emergencyBannerTitle: 'Emergency & Safety Boundary',
    emergencyBannerBody:
      'For life-threatening medical emergencies, call 112 (or 108 ambulance) or go straight to the nearest emergency department. Do not delay urgent care to verify paperwork.',
    offlineBanner:
      'You are offline. Embedded reference summaries remain available, external links are disabled until connectivity returns, and live official portals cannot be checked.',
    clearDataLabel: 'Clear All Local Data',
    clearDataConfirm: 'All local checklist ticks and evidence log entries have been cleared from this browser.',
    liveRegistryTitle: 'Live Registration Registry Lookup: UNAVAILABLE',
    liveRegistryBody:
      'Civic Help Setu cannot query live government registers in real time. Verify active status directly on the official state/central portal or with your District Registering Authority.',
    tabs: {
      route: 'Authority & Route',
      stages: 'Process & Statuses',
      evidence: 'Evidence & Draft',
      tracker: 'Local Evidence Log',
      escalation: 'Escalation Ladder',
      sources: 'Sources & Freshness',
      correction: 'Report Gap',
      glossary: 'Glossary',
    },
  },
  hi: {
    eyebrow: 'स्वास्थ्य सेवा नियमन · सूचना एवं मार्गदर्शन सहायता',
    title: 'क्लिनिकल एस्टैब्लिशमेंट पंजीकरण सत्यापन एवं शिकायत साक्ष्य मार्गदर्शिका',
    subtitle:
      'केंद्र, राज्य, जिला और स्थानीय निकाय स्तर पर सही पंजीकरण प्राधिकरण की पहचान करें, सत्यापन नियम समझें, गोपनीयता-सुरक्षित शिकायत साक्ष्य तैयार करें और आधिकारिक स्रोतों की अद्यतन स्थिति देखें।',
    badgeText: 'सरकारी सेवा नहीं',
    scopeBannerTitle: 'केवल सूचना एवं मार्गदर्शन सहायता — सरकारी सेवा नहीं',
    scopeBannerBody:
      'सिविक हेल्प सेतु किसी संस्थान का पंजीकरण या अनुमोदन नहीं करता, लाइव रजिस्टर स्थिति की पुष्टि नहीं करता, शिकायत दर्ज नहीं करता, कानूनी निर्णय नहीं देता और परिणाम की गारंटी नहीं देता। आपकी जानकारी केवल आपके ब्राउज़र में रहती है।',
    emergencyBannerTitle: 'आपातकालीन एवं सुरक्षा सीमा',
    emergencyBannerBody:
      'जानलेवा आपातस्थिति में तुरंत 112 (या 108 एम्बुलेंस) पर कॉल करें या निकटतम आपातकालीन विभाग जाएं। कागज़ी जांच के कारण इलाज में देरी न करें।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। संक्षिप्त संदर्भ उपलब्ध हैं, किंतु इंटरनेट आने तक बाहरी लिंक निष्क्रिय हैं और लाइव पोर्टल जांचा नहीं जा सकता।',
    clearDataLabel: 'स्थानीय डेटा साफ़ करें',
    clearDataConfirm: 'इस ब्राउज़र से सभी चेकलिस्ट चयन और स्थानीय साक्ष्य प्रविष्टियां हटा दी गई हैं।',
    liveRegistryTitle: 'लाइव पंजीकरण रजिस्ट्री जांच: अनुपलब्ध',
    liveRegistryBody:
      'सिविक हेल्प सेतु लाइव सरकारी रजिस्टर नहीं जांच सकता। सक्रिय स्थिति सीधे आधिकारिक पोर्टल या जिला पंजीकरण प्राधिकरण से सत्यापित करें।',
    tabs: {
      route: 'प्राधिकरण और मार्ग',
      stages: 'प्रक्रिया और स्थिति',
      evidence: 'साक्ष्य और ड्राफ्ट',
      tracker: 'स्थानीय साक्ष्य लॉग',
      escalation: 'एस्केलेशन क्रम',
      sources: 'स्रोत और ताज़गी',
      correction: 'त्रुटि रिपोर्ट करें',
      glossary: 'शब्दावली',
    },
  },
});

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
