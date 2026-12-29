/**
 * @file translations.js
 * @description Plain-language bilingual UI strings (`en`, `hi`) and
 * accessibility glossary for the Public Transport Accessibility Audit and
 * Complaint Workflow (#7285).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
]);

export const UI_COPY = Object.freeze({
  en: {
    skipLink: 'Skip to workflow content',
    eyebrow: 'Civic Accessibility Tool',
    badge: 'Independent Informational Guide',
    title: 'Public Transport Accessibility Audit & Complaint Workflow',
    subtitle:
      'Document inaccessible stations, buses, bus stops, ticket counters, lifts, and passenger information systems, find the right operator or statutory authority, prepare accessible evidence, and track follow-ups privately in your browser.',
    disclaimerHeading: 'Independent informational platform — no auto-submission',
    disclaimerBody:
      'Civic Help Setu is not a government portal, does not submit complaints on your behalf, and cannot guarantee fees, timelines, or outcomes. Do not enter Aadhaar, PAN, PNR/ticket numbers, UDID card IDs, medical records, phone numbers, or home addresses.',
    offlineNotice:
      'You appear to be offline. Drafts and follow-up records stay available locally in your browser. External official links require internet access.',
    storageMemoryNotice:
      'Browser storage is unavailable or restricted. Changes are kept in memory for this session only — export a copy before closing.',
    languageLabel: 'Language',
    referenceDateLabel: 'Freshness check date',
    resetDemoLabel: 'Clear local drafts',
    tabsAriaLabel: 'Accessibility audit workflow sections',
    tabs: {
      report: '1. Audit & Route',
      evidence: '2. Evidence',
      draft: '3. Complaint Brief',
      followup: '4. Follow-Up Log',
      escalation: '5. Escalation',
      sources: '6. Official Sources',
      correction: '7. Report Gap',
      glossary: '8. Glossary',
    },
    loadingTitle: 'Loading accessibility workflow',
    loadingMessage: 'Preparing verified official references and local workspace...',
    errorTitle: 'Could not load workflow state',
    errorMessage: 'A temporary problem prevented loading the workspace view. Retry or clear local drafts safely.',
    loadDemoErrorBtn: 'Simulate error state',
    loadDemoLoadingBtn: 'Simulate loading state',
    printBtn: 'Print summary',
  },
  hi: {
    skipLink: 'मुख्य कार्यप्रवाह पर जाएँ',
    eyebrow: 'नागरिक सुगम्यता उपकरण',
    badge: 'स्वतंत्र सूचना मार्गदर्शिका',
    title: 'सार्वजनिक परिवहन सुगम्यता ऑडिट और शिकायत कार्यप्रवाह',
    subtitle:
      'असुगम स्टेशनों, बसों, बस स्टॉप, टिकट काउंटरों, लिफ्टों और यात्री सूचना प्रणालियों की बाधाएँ दर्ज करें, सही ऑपरेटर या वैधानिक प्राधिकरण खोजें, सुगम साक्ष्य तैयार करें और अपने ब्राउज़र में निजी रूप से फॉलो-अप रखें।',
    disclaimerHeading: 'स्वतंत्र सूचना मंच — स्वतः शिकायत जमा नहीं होती',
    disclaimerBody:
      'Civic Help Setu कोई सरकारी पोर्टल नहीं है, आपकी ओर से शिकायत जमा नहीं करता और न ही शुल्क, समय-सीमा या परिणाम की गारंटी देता है। कृपया आधार, पैन, पीएनआर/टिकट नंबर, यूडीआईडी कार्ड नंबर, मेडिकल रिकॉर्ड, फ़ोन नंबर या घर का पता दर्ज न करें।',
    offlineNotice:
      'आप ऑफ़लाइन प्रतीत होते हैं। ड्राफ्ट और फॉलो-अप रिकॉर्ड आपके ब्राउज़र में स्थानीय रूप से उपलब्ध रहेंगे। आधिकारिक बाहरी लिंक के लिए इंटरनेट आवश्यक है।',
    storageMemoryNotice:
      'ब्राउज़र स्टोरेज उपलब्ध नहीं है। बदलाव केवल इस सत्र तक मेमोरी में रहेंगे — बंद करने से पहले कॉपी एक्सपोर्ट करें।',
    languageLabel: 'भाषा',
    referenceDateLabel: 'ताज़गी जाँच तिथि',
    resetDemoLabel: 'स्थानीय ड्राफ्ट हटाएँ',
    tabsAriaLabel: 'सुगम्यता ऑडिट कार्यप्रवाह अनुभाग',
    tabs: {
      report: '1. ऑडिट और रूट',
      evidence: '2. साक्ष्य',
      draft: '3. शिकायत ड्राफ्ट',
      followup: '4. फॉलो-अप लॉग',
      escalation: '5. एस्केलेशन',
      sources: '6. आधिकारिक स्रोत',
      correction: '7. डेटा सुधार',
      glossary: '8. शब्दावली',
    },
    loadingTitle: 'सुगम्यता कार्यप्रवाह लोड हो रहा है',
    loadingMessage: 'आधिकारिक संदर्भ और स्थानीय कार्यक्षेत्र तैयार किया जा रहा है...',
    errorTitle: 'कार्यप्रवाह लोड नहीं हो सका',
    errorMessage: 'एक अस्थायी समस्या आई। कृपया पुनः प्रयास करें या स्थानीय ड्राफ्ट रीसेट करें।',
    loadDemoErrorBtn: 'त्रुटि स्थिति देखें',
    loadDemoLoadingBtn: 'लोडिंग स्थिति देखें',
    printBtn: 'सारांश प्रिंट करें',
  },
});

export const GLOSSARY_ITEMS = Object.freeze([
  {
    term: 'RPwD Act, 2016 (Sections 40, 41 & 46)',
    plain:
      'India’s primary disability rights law. Section 41 covers accessible public transport, Section 40 directs standards-making, and Section 46 covers timeframes for making services accessible.',
    sourceId: 'src-rpwd-act',
  },
  {
    term: 'RPwD Rules, 2017 — Rule 15',
    plain:
      'Rules specifying accessibility standards across the physical environment, transport (including the Bus Body Code), and information/communication systems. Check DEPwD for amendments.',
    sourceId: 'src-rpwd-rules',
  },
  {
    term: 'Harmonised Guidelines (2021)',
    plain:
      'MoHUA/NIUA technical standards explaining practical design for ramps, lifts, tactile paving, lowered ticket counters, accessible toilets, signage, and wayfinding.',
    sourceId: 'src-hg-2021',
  },
  {
    term: 'AIS-153 / Bus Body Code',
    plain:
      'Automotive standards notified under MoRTH’s motor-vehicle rules describing accessibility features such as priority seats, grab rails, wheelchair bays, and boarding ramps on covered buses.',
    sourceId: 'src-morth',
  },
  {
    term: 'Passenger Information System (PIS)',
    plain:
      'LED/digital departure boards, audio stop announcements, platform change alerts, route maps, kiosks, and companion mobile/web notices used by passengers.',
    sourceId: 'src-hg-2021',
  },
  {
    term: 'Alt Text & Audio Transcript',
    plain:
      'Short text describing what a photo shows (alt text) or summarizing what an audio clip says (transcript). Makes complaints readable by screen readers, deaf/hard-of-hearing reviewers, and text portals.',
    sourceId: 'src-rpwd-rules',
  },
  {
    term: 'RailMadad (139)',
    plain:
      'Indian Railways’ official 24x7 grievance portal, app, and integrated helpline (call 139 or SMS MADAD to 139) for station, lift, ramp, coach, and Kolkata Metro accessibility issues.',
    sourceId: 'src-railmadad',
  },
  {
    term: 'SCPD (State Commissioner for Persons with Disabilities)',
    plain:
      'State-level statutory authority under the RPwD Act 2016 that hears accessibility complaints involving state/city transport undertakings and local public infrastructure.',
    sourceId: 'src-accessible-india',
  },
  {
    term: 'CCPD (Chief Commissioner for Persons with Disabilities)',
    plain:
      'National statutory authority under the RPwD Act 2016 for accessibility grievances involving central bodies such as Indian Railways and central standards.',
    sourceId: 'src-ccpd',
  },
  {
    term: 'CPGRAMS (pgportal.gov.in)',
    plain:
      'Centralized Public Grievance Redress and Monitoring System operated by DARPG for unresolved central ministry grievances and online appeals.',
    sourceId: 'src-cpgrams',
  },
  {
    term: 'Stale / Conflicting / Unavailable Status',
    plain:
      'Freshness labels showing when a source has not been verified within 180 days (stale), when multiple agencies share overlapping duties (conflicting), or when no verified HTTPS portal is available (unavailable).',
    sourceId: 'src-edge-conflicting-stop',
  },
]);

export function getCopy(lang) {
  return UI_COPY[lang] || UI_COPY.en;
}
