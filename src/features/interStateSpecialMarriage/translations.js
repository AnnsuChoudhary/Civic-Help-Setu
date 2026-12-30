/**
 * @file translations.js
 * @description English and Hindi UI copy plus plain-language statutory glossary
 * for Issue #6929: Marriage Registration Across State and Special Marriage Procedures.
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]);

export const UI_COPY = Object.freeze({
  en: {
    eyebrow: 'Civic Navigation Guide · Issue #6929',
    title: 'Marriage Registration Across State and Special Marriage Procedures',
    subtitle:
      'Identify the correct central, state, district, or local-body authority, check Special Marriage Act residence and inter-district notice rules, prepare documents safely, understand status terms, and find safe escalation options.',
    disclaimerHeading:
      'Information & Navigation Aid Only — Not a Government Service, Legal Determination, or Emergency System',
    offlineBannerPrefix: 'Offline mode:',
    offlineBannerBody:
      'Cached workflow guidance, document checklists, and your local browser tracker remain available. Official HTTPS government portals require an active internet connection.',
    safetyBannerHeading: 'Safety & Confidentiality First',
    safetyBannerBody:
      'If either party faces coercion, threats, or retaliation, contact Emergency 112, Women Helpline 181, or Free Legal Aid (NALSA/DLSA) 15100 directly. Civic Help Setu cannot dispatch emergency help.',
    compactOn: 'Compact / Print View',
    compactOff: 'Exit Compact View',
    clearDataBtn: 'Clear Local Data',
    clearDataDone: 'All local checklist ticks and tracker notes cleared from this browser.',
    loadingTitle: 'Loading cross-state marriage guidance',
    loadingMessage: 'Preparing statutory framework, state profiles, and source freshness checks...',
    errorTitle: 'Could not load marriage procedures catalog',
    errorMessage:
      'A temporary error prevented loading the local guide. Retry below or consult the linked official government directories.',
    tabs: {
      planner: '1. Jurisdiction & Authority',
      documents: '2. Checklist & Stages',
      sources: '3. Official Sources',
      tracker: '4. Local Tracker & Feedback',
      escalation: '5. Safe Escalation & Glossary',
    },
    headings: {
      planner: 'Guided Cross-State Authority & Procedure Finder',
      documents: 'Privacy-Safe Document Preparation & Process Stages',
      sources: 'Official Source Directory & Freshness Audit',
      tracker: 'Privacy-Safe Local Tracker & Source Correction Draft',
      escalation: 'Escalation Ladder, Safety Support & Plain-Language Glossary',
    },
    storageLabelLocal: 'Storage: Browser localStorage only (never uploaded)',
    storageLabelMemory: 'Storage: Session memory fallback (localStorage unavailable)',
  },
  hi: {
    eyebrow: 'नागरिक मार्गदर्शन गाइड · मुद्दा #6929',
    title: 'अंतर-राज्य विवाह पंजीकरण और विशेष विवाह प्रक्रियाएँ',
    subtitle:
      'सही केंद्र, राज्य, जिला या स्थानीय निकाय प्राधिकरण की पहचान करें, विशेष विवाह अधिनियम (SMA) के 30-दिवसीय निवास और अन्य-जिला नोटिस नियमों को समझें, सुरक्षित रूप से दस्तावेज़ तैयार करें और सुरक्षित एस्केलेशन विकल्प जानें।',
    disclaimerHeading:
      'केवल सूचना और मार्गदर्शन सहायता — सरकारी सेवा, कानूनी निर्णय या आपातकालीन प्रणाली नहीं',
    offlineBannerPrefix: 'ऑफ़लाइन मोड:',
    offlineBannerBody:
      'गाइड, दस्तावेज़ चेकलिस्ट और आपका स्थानीय ब्राउज़र ट्रैकर ऑफ़लाइन भी उपलब्ध हैं। आधिकारिक सरकारी पोर्टल खोलने के लिए इंटरनेट आवश्यक है।',
    safetyBannerHeading: 'सुरक्षा और गोपनीयता सर्वोच्च',
    safetyBannerBody:
      'यदि किसी भी पक्ष को दबाव, धमकी या हिंसा का खतरा है, तो सीधे आपातकालीन 112, महिला हेल्पलाइन 181 या निःशुल्क विधिक सहायता (NALSA/DLSA) 15100 पर संपर्क करें। सिविक हेल्प सेतु आपातकालीन सहायता नहीं भेजता।',
    compactOn: 'संक्षिप्त / प्रिंट दृश्य',
    compactOff: 'संक्षिप्त दृश्य बंद करें',
    clearDataBtn: 'स्थानीय डेटा हटाएँ',
    clearDataDone: 'इस ब्राउज़र से सभी स्थानीय चेकलिस्ट और ट्रैकर नोट्स हटा दिए गए।',
    loadingTitle: 'अंतर-राज्य विवाह मार्गदर्शन लोड हो रहा है',
    loadingMessage: 'कानूनी ढाँचा, राज्य प्रोफ़ाइल और स्रोत ताज़गी जांच तैयार की जा रही है...',
    errorTitle: 'विवाह प्रक्रिया कैटलॉग लोड नहीं हो सका',
    errorMessage:
      'एक अस्थायी त्रुटि के कारण गाइड लोड नहीं हो पाया। नीचे पुनः प्रयास करें या आधिकारिक सरकारी निर्देशिका देखें।',
    tabs: {
      planner: '1. क्षेत्राधिकार और प्राधिकरण',
      documents: '2. चेकलिस्ट और चरण',
      sources: '3. आधिकारिक स्रोत',
      tracker: '4. स्थानीय ट्रैकर और सुधार',
      escalation: '5. सुरक्षित एस्केलेशन और शब्दावली',
    },
    headings: {
      planner: 'निर्देशित अंतर-राज्य प्राधिकरण और प्रक्रिया खोजक',
      documents: 'गोपनीयता-सुरक्षित दस्तावेज़ तैयारी और प्रक्रिया चरण',
      sources: 'आधिकारिक स्रोत निर्देशिका और ताज़गी ऑडिट',
      tracker: 'स्थानीय ट्रैकर और स्रोत सुधार ड्राफ्ट',
      escalation: 'एस्केलेशन क्रम, सुरक्षा सहायता और सरल शब्दावली',
    },
    storageLabelLocal: 'स्टोरेज: केवल ब्राउज़र localStorage (कहीं भेजा नहीं जाता)',
    storageLabelMemory: 'स्टोरेज: सत्र मेमोरी फ़ॉलबैक (localStorage अनुपलब्ध)',
  },
});

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Marriage Officer (SMA)',
    definition:
      'An officer appointed by the State Government under the Special Marriage Act, 1954 (often an SDM, Sub-Registrar, or ADM) empowered to receive notices, hear objections, solemnise civil marriages, and issue certificates.',
  },
  {
    term: '30-Day Residence Rule (SMA S.5)',
    definition:
      'For civil solemnisation under Chapter II, at least one party must have resided in the Marriage Officer’s district for not less than 30 days immediately before giving notice.',
  },
  {
    term: 'Other-District Notice Forwarding (SMA S.6(3))',
    definition:
      'Where either party is not permanently residing in the district where notice is given, a copy of the notice is transmitted to the Marriage Officer of their permanent-residence district.',
  },
  {
    term: 'Objection Window (SMA S.7)',
    definition:
      'Statutory 30-day period after publication of notice during which objections may be raised strictly on grounds specified in the Act (not personal dislike or family disapproval).',
  },
  {
    term: 'Chapter III Registration (SMA S.15–18)',
    definition:
      'Procedure to register an already celebrated marriage under the Special Marriage Act when statutory conditions are met; distinct from solemnising a new civil marriage under Chapter II.',
  },
  {
    term: 'Compulsory Registration (State Rules)',
    definition:
      'State/UT rules enacted following Supreme Court directions (Seema v. Ashwani Kumar, 2006) requiring recording of already solemnised marriages with a local or district registrar.',
  },
  {
    term: 'Deficiency Memo',
    definition:
      'Written official note listing specific missing or mismatched documents. Always request this in writing rather than relying on verbal counter instructions.',
  },
  {
    term: 'District Court Appeal (SMA S.8(2) / S.17)',
    definition:
      'Statutory judicial remedy allowing parties to appeal a Marriage Officer’s written refusal order to the District Court within 30 days.',
  },
  {
    term: 'Rule Version & Last-Verified Date',
    definition:
      'Metadata shown with every Civic Help Setu source entry so you can tell which circular snapshot was checked and spot stale, incomplete, or conflicting rules.',
  },
]);
