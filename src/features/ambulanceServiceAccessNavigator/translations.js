/**
 * @file translations.js
 * @description Bilingual UI copy (English and Hindi) for the Ambulance Service
 * Access, Referral Transfer and Complaint Navigator (#6933).
 */

export const SUPPORTED_LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
];

const COPY = {
  en: {
    eyebrow: 'Civic Health & Emergency Navigation Aid',
    badge: 'Independent Informational Guide',
    title: 'Ambulance Service Access, Referral Transfer & Complaint Navigator',
    subtitle:
      'Identify the right Central, State, District, or Local-Body authority, prepare privacy-safe documentation, understand referral stages, and check official source freshness.',
    emergencyBannerTitle: 'Not an emergency dispatch system',
    emergencyBannerBody:
      'In an immediate life-threatening emergency, call 112 (ERSS) or 108 / 102 (where active) immediately or go to the nearest emergency department. Do not wait to fill out this guide.',
    scopeBannerTitle: 'Scope & Non-Affiliation Notice',
    scopeBannerBody:
      'Civic Help Setu does not operate ambulances, confirm bed availability, submit official grievances, provide legal advice, or guarantee outcomes. Drafts stay inside your browser only.',
    offlineNotice:
      'You appear to be offline. Cached routing logic and your browser-only drafts remain usable, but external official links require a live connection.',
    clearLocalData: 'Clear local drafts',
    clearedMessage: 'All browser-stored drafts and checklist selections have been cleared.',
    simulateDateLabel: 'Freshness check date (YYYY-MM-DD)',
    languageLabel: 'Language',
    tabs: {
      route: '1. Guided Route',
      status: '2. Status Stages',
      checklist: '3. Prep & Draft',
      followup: '4. Local Log',
      escalation: '5. Escalation',
      sources: '6. Sources & Gaps',
      correction: '7. Report Gap',
      glossary: '8. Glossary',
    },
    formHeading: 'Decision Points — Match Your Situation',
    stateLabel: 'State / Union Territory',
    serviceTierLabel: 'Ambulance / Transport Type',
    issueTypeLabel: 'What happened or what do you need?',
    localContextLabel: 'Pickup / Facility Context',
    emergencyToggle: 'This is an active urgent medical situation (show emergency safety reminder first)',
    slipToggle: 'I already have a written referral slip or payment receipt',
    applyRouteButton: 'Update guidance',
    authorityBreakdownHeading: 'Central, State, District & Local-Body Roles',
    matchedSourcesHeading: 'Official Links & Freshness at Point of Use',
  },
  hi: {
    eyebrow: 'नागरिक स्वास्थ्य एवं आपातकालीन मार्गदर्शन सहायता',
    badge: 'स्वतंत्र सूचना मार्गदर्शिका',
    title: 'एम्बुलेंस सेवा पहुँच, रेफरल ट्रांसफर एवं शिकायत नेविगेटर',
    subtitle:
      'सही केंद्र, राज्य, जिला या स्थानीय निकाय प्राधिकरण की पहचान करें, गोपनीयता-सुरक्षित दस्तावेज़ तैयार करें, रेफरल चरण समझें और आधिकारिक स्रोतों की ताज़गी जांचें।',
    emergencyBannerTitle: 'यह आपातकालीन डिस्पैच प्रणाली नहीं है',
    emergencyBannerBody:
      'तत्काल जानलेवा आपातस्थिति में तुरंत 112 (ERSS) या 108 / 102 (जहाँ सक्रिय हो) पर कॉल करें या नज़दीकी आपातकालीन विभाग जाएँ। इस गाइड को भरने में समय न गँवाएँ।',
    scopeBannerTitle: 'दायरा एवं गैर-संबद्धता सूचना',
    scopeBannerBody:
      'Civic Help Setu एम्बुलेंस संचालित नहीं करता, बेड उपलब्धता की पुष्टि नहीं करता, आधिकारिक शिकायत जमा नहीं करता, कानूनी सलाह नहीं देता और किसी परिणाम की गारंटी नहीं देता। ड्राफ्ट केवल आपके ब्राउज़र में रहते हैं।',
    offlineNotice:
      'आप ऑफ़लाइन प्रतीत होते हैं। मार्गदर्शिका और आपके स्थानीय ड्राफ्ट काम करते रहेंगे, लेकिन आधिकारिक बाहरी लिंक खोलने के लिए इंटरनेट आवश्यक है।',
    clearLocalData: 'स्थानीय ड्राफ्ट हटाएँ',
    clearedMessage: 'ब्राउज़र में सहेजे गए सभी ड्राफ्ट और चेकलिस्ट चयन हटा दिए गए हैं।',
    simulateDateLabel: 'स्रोत जाँच तिथि (YYYY-MM-DD)',
    languageLabel: 'भाषा',
    tabs: {
      route: '1. मार्गदर्शन',
      status: '2. स्थिति चरण',
      checklist: '3. तैयारी व ड्राफ्ट',
      followup: '4. स्थानीय लॉग',
      escalation: '5. उच्च शिकायत',
      sources: '6. स्रोत व अंतर',
      correction: '7. सुधार रिपोर्ट',
      glossary: '8. शब्दावली',
    },
    formHeading: 'निर्णय बिंदु — अपनी स्थिति चुनें',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    serviceTierLabel: 'एम्बुलेंस / परिवहन का प्रकार',
    issueTypeLabel: 'क्या समस्या हुई या आपको क्या चाहिए?',
    localContextLabel: 'पिकअप / अस्पताल का संदर्भ',
    emergencyToggle: 'यह तत्काल चिकित्सा स्थिति है (पहले आपातकालीन सुरक्षा सूचना दिखाएँ)',
    slipToggle: 'मेरे पास लिखित रेफरल पर्ची या भुगतान रसीद है',
    applyRouteButton: 'मार्गदर्शन अपडेट करें',
    authorityBreakdownHeading: 'केंद्र, राज्य, जिला एवं स्थानीय निकाय की भूमिकाएँ',
    matchedSourcesHeading: 'आधिकारिक लिंक एवं स्रोत ताज़गी',
  },
};

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
