/**
 * @file translations.js
 * @description Bilingual UI copy (English & Hindi) and regulatory glossary
 * for the Food Safety Complaint Investigation and FSSAI Licence Verification
 * Guide (#6935).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
]);

const COPY = {
  en: {
    skipLink: 'Skip to main workflow',
    eyebrow: 'Food Safety & FSSAI Verification',
    title: 'Food Safety Complaint Investigation & FSSAI Licence Verification',
    subtitle:
      'Find the right authority across central, state, district, and local bodies, inspect 14-digit FSSAI number structure, prepare privacy-safe complaints, and review official source freshness.',
    safeguardBanner:
      'Information & navigation aid only. Civic Help Setu is NOT a government portal, does NOT verify live FSSAI licence status, does NOT submit complaints, and does NOT give legal determinations or emergency dispatch.',
    emergencyTitle: 'Medical emergency? Call 112 / 108 immediately.',
    emergencyBody:
      'Suspected food poisoning, breathing trouble, severe allergic reaction, or dehydration requires urgent medical care. Do NOT delay treatment to collect photos or file a complaint.',
    offlineBanner:
      'You are offline. Local navigation, structural FSSAI checks, draft building, and saved browser notes continue working. Official external portals require internet access.',
    langLabel: 'Language',
    refDateLabel: 'Reference date',
    resetBtn: 'Clear local notes',
    resetDone: 'Local saved notes and checklist selections were cleared from this browser.',
    tabs: {
      route: 'Authority Finder',
      verify: 'FSSAI Check',
      stages: 'Investigation Stages',
      checklist: 'Evidence & Draft',
      followup: 'Follow-Up Log',
      escalation: 'Escalation',
      sources: 'Sources & Freshness',
      correction: 'Report Gap',
      glossary: 'Glossary',
    },
    glossaryTitle: 'Food Safety Terms & Statutory Glossary',
    glossaryIntro:
      'Plain-language reference for key Food Safety and Standards Act, 2006 terms. Definitions summarize general concepts only — verify current rules on official FSSAI portals.',
  },
  hi: {
    skipLink: 'मुख्य वर्कफ़्लो पर जाएँ',
    eyebrow: 'खाद्य सुरक्षा और FSSAI सत्यापन',
    title: 'खाद्य सुरक्षा शिकायत जांच और FSSAI लाइसेंस सत्यापन',
    subtitle:
      'केंद्र, राज्य, जिला और स्थानीय निकाय स्तर पर सही प्राधिकरण पहचानें, 14-अंकीय FSSAI नंबर की संरचना जांचें, गोपनीयता-सुरक्षित शिकायत ड्राफ्ट तैयार करें और आधिकारिक स्रोतों की अद्यतन स्थिति देखें।',
    safeguardBanner:
      'यह केवल जानकारी और मार्गदर्शन सहायता है। Civic Help Setu कोई सरकारी पोर्टल नहीं है, यह लाइव FSSAI लाइसेंस सत्यापित नहीं करता, शिकायत दर्ज नहीं करता, और न ही कानूनी निर्णय या आपातकालीन सेवा प्रदान करता है।',
    emergencyTitle: 'चिकित्सा आपातकाल? तुरंत 112 / 108 पर कॉल करें।',
    emergencyBody:
      'संदिग्ध फूड पॉइज़निंग, सांस लेने में कठिनाई, गंभीर एलर्जी या निर्जलीकरण की स्थिति में तुरंत चिकित्सा सहायता लें। शिकायत या फ़ोटो लेने के लिए इलाज में देरी न करें।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। स्थानीय मार्गदर्शन, FSSAI संरचना जांच, ड्राफ्ट निर्माण और सहेजे गए ब्राउज़र नोट्स काम करते रहेंगे। बाहरी सरकारी पोर्टल के लिए इंटरनेट आवश्यक है।',
    langLabel: 'भाषा',
    refDateLabel: 'संदर्भ तिथि',
    resetBtn: 'स्थानीय नोट्स साफ़ करें',
    resetDone: 'इस ब्राउज़र में सहेजे गए स्थानीय नोट्स और चेकलिस्ट हटा दिए गए हैं।',
    tabs: {
      route: 'प्राधिकरण खोजें',
      verify: 'FSSAI जांच',
      stages: 'जांच के चरण',
      checklist: 'सबूत और ड्राफ्ट',
      followup: 'फ़ॉलो-अप लॉग',
      escalation: 'आगे शिकायत',
      sources: 'स्रोत और अद्यतनता',
      correction: 'त्रुटि रिपोर्ट',
      glossary: 'शब्दावली',
    },
    glossaryTitle: 'खाद्य सुरक्षा शब्दावली एवं कानूनी परिभाषाएँ',
    glossaryIntro:
      'खाद्य सुरक्षा और मानक अधिनियम, 2006 के प्रमुख शब्दों का सरल परिचय। नवीनतम नियमों की पुष्टि हमेशा आधिकारिक FSSAI पोर्टल पर करें।',
  },
};

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'FSSA 2006',
    meaning: 'Food Safety and Standards Act, 2006 — India’s primary law governing food safety, hygiene, labelling, licensing, sampling, adjudication, and penalties.',
  },
  {
    term: 'FoSCoS',
    meaning: 'Food Safety Compliance System (foscos.fssai.gov.in) — FSSAI’s official online portal for licensing, FBO search/licence verification, and consumer grievances (Food Safety Connect).',
  },
  {
    term: 'Central Licence / State Licence / Basic Registration',
    meaning: 'Three statutory tiers under FSSA 2006. Basic Registration (prefix 2) covers petty food operators. Licences (prefix 1) cover medium operators (State) and large/importer/e-commerce/central-premises operators (Central, state code 00).',
  },
  {
    term: 'FBO (Food Business Operator)',
    meaning: 'Any undertaking (public or private) carrying out manufacturing, processing, packaging, storage, transport, distribution, import, catering, or sale of food.',
  },
  {
    term: 'DO (Designated Officer)',
    meaning: 'District- or zone-level official supervising licensing/registration, reviewing complaints, assigning inspections, and initiating adjudication or prosecution.',
  },
  {
    term: 'FSO (Food Safety Officer)',
    meaning: 'Field enforcement officer authorized to inspect premises, issue improvement notices, and collect formal food samples with notice (commonly Form VA).',
  },
  {
    term: 'Adjudicating Officer (ADM)',
    meaning: 'Typically an Additional District Magistrate empowered under Section 68 to adjudicate non-imprisonment contraventions (Sections 51–56) and compensation applications (Section 65).',
  },
  {
    term: 'FSAT (Food Safety Appellate Tribunal)',
    meaning: 'Statutory appellate body hearing appeals against orders passed by an Adjudicating Officer under FSSA 2006.',
  },
  {
    term: 'Schedule 4',
    meaning: 'Mandatory sanitary and hygiene standards covering potable water, temperature control, pest control, waste disposal, and food-handler health.',
  },
  {
    term: 'Municipal Health Trade Licence vs FSSAI Licence',
    meaning: 'Two separate legal requirements. An FSSAI licence certifies food safety compliance; a Municipal Health Trade Licence permits commercial operation within local urban body limits.',
  },
  {
    term: 'Food Safety vs PDS (Ration Shop)',
    meaning: 'PDS/ration quantity, card, and entitlement disputes belong to the State Food & Civil Supplies Department (NFSA). Unsafe/contaminated grain also engages FSSAI/State Food Safety.',
  },
]);

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
