/**
 * @file translations.js
 * @description Plain-language English (`en`) and Hindi (`hi`) UI copy and civic glossary
 * for the Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]);

const COPY = {
  en: {
    eyebrow: 'Ward Environmental Compliance Reference',
    badgeText: 'Read-only civic reference',
    title: 'Urban Construction Dust Mitigation & Roadside Compliance Monitor',
    subtitle:
      'Ward-level reference for applicable dust-control measures, construction-site notices, published inspection records, corrective actions, and official complaint channels — keeping unverified citizen reports strictly separate from official findings.',
    disclaimerTitle: 'Important boundary — not a government filing or enforcement portal',
    disclaimerBody:
      'This tool does not submit complaints, issue show-cause notices, verify site compliance, or declare violations. Every official link points to a verified .gov.in or .nic.in source with visible verification dates. Sample ward records are clearly labeled illustrative_demo.',
    languageLabel: 'Language',
    asOfLabel: 'Freshness check date',
    tabs: {
      ward: 'Ward Records',
      measures: 'Dust Rules & Authority Finder',
      tracker: 'Recurring Issues & Corrective Actions',
      notes: 'Local Observation Log',
      sources: 'Official Sources',
      glossary: 'Plain-Language Glossary',
    },
    metrics: {
      totalRecords: 'Ward sample records',
      officialCount: 'Published official records',
      citizenCount: 'Unverified citizen reports',
      staleOrUnavailable: 'Stale / unavailable / conflicting',
    },
    separationBannerTitle: 'Citizen reports are never counted as official findings',
    separationBannerBody:
      'Recurring citizen observations may help residents spot patterns along a road corridor, but they do NOT prove a statutory violation or replace an authority inspection.',
    filters: {
      searchLabel: 'Search ward, corridor, notice, or action',
      searchPlaceholder: 'e.g. Ring Road, Ward 14, stockpile, wheel wash…',
      stateLabel: 'State / UT',
      wardLabel: 'Ward / Zone',
      recordClassLabel: 'Record type',
      freshnessLabel: 'Source status',
      all: 'All',
      reset: 'Reset filters',
    },
    controls: {
      simulateError: 'Preview unavailable source state',
      simulateLoading: 'Preview loading state',
      restoreData: 'Restore loaded records',
      printSummary: 'Print / save redacted summary',
    },
    emptyTitle: 'No matching ward records',
    emptyMessage:
      'No records match the current state, ward, record type, or status filters. Reset filters or inspect official complaint channels in the Dust Rules & Authority Finder tab.',
    errorTitle: 'Official source feed temporarily unavailable',
    errorMessage:
      'No live government API is connected to this preview, and the simulated source check failed. Check the official portal links directly before taking action.',
    loadingTitle: 'Checking ward records and source freshness',
    loadingMessage: 'Validating official URLs, effective dates, and revocation status…',
    localNote: {
      heading: 'Local-only observation & complaint reference log',
      intro:
        'Use this offline browser form to organize factual observations from public areas or store a masked external complaint reference. Nothing is sent to a server or government portal.',
      privacyNotice:
        'Privacy guard: Do not enter Aadhaar, phone numbers, email addresses, OTPs, vehicle license plates, bank details, or private names. Any detected identifier is automatically redacted and complaint references are stored masked only.',
      saveBtn: 'Save redacted local note',
      clearAllBtn: 'Clear all local notes',
      deleteBtn: 'Remove',
      savedBanner: 'Saved locally in this browser only. Marked as unverified citizen note.',
      emptySaved: 'No local observation notes saved yet.',
      ackText:
        'I understand this note stays in my browser only, is NOT submitted to any authority, and is NOT an official compliance finding.',
    },
    statusLabels: {
      verified: 'Verified snapshot',
      effective_later: 'Published (effective later)',
      stale: 'Stale — re-verify online',
      revoked: 'Revoked / historical',
      superseded: 'Superseded (newer version)',
      conflicting: 'Conflicting records',
      incomplete: 'Incomplete metadata',
      unavailable: 'Source unavailable',
    },
    recordClassLabels: {
      official_inspection: 'Published inspection record',
      site_notice: 'Construction-site notice',
      corrective_action: 'Published corrective action',
      citizen_report: 'Unverified citizen report',
    },
  },
  hi: {
    eyebrow: 'वार्ड पर्यावरण अनुपालन संदर्भ',
    badgeText: 'केवल पठन हेतु नागरिक संदर्भ',
    title: 'शहरी निर्माण धूल नियंत्रण निरीक्षण एवं सड़क अनुपालन मॉनिटर',
    subtitle:
      'लागू धूल-नियंत्रण उपायों, निर्माण-स्थल नोटिस, प्रकाशित निरीक्षण रिकॉर्ड, सुधारात्मक कार्रवाइयों और आधिकारिक शिकायत चैनलों का वार्ड-स्तरीय संदर्भ — जहाँ असत्यापित नागरिक रिपोर्टों को आधिकारिक निष्कर्षों से अलग रखा जाता है।',
    disclaimerTitle: 'महत्वपूर्ण सीमा — यह सरकारी शिकायत या प्रवर्तन पोर्टल नहीं है',
    disclaimerBody:
      'यह उपकरण शिकायत दर्ज नहीं करता, नोटिस जारी नहीं करता, और उल्लंघन प्रमाणित नहीं करता। सभी आधिकारिक लिंक सत्यापित .gov.in या .nic.in स्रोतों की ओर संकेत करते हैं। नमूना वार्ड रिकॉर्ड स्पष्ट रूप से illustrative_demo के रूप में चिह्नित हैं।',
    languageLabel: 'भाषा',
    asOfLabel: 'स्रोत ताज़गी जांच तिथि',
    tabs: {
      ward: 'वार्ड रिकॉर्ड',
      measures: 'धूल नियम व प्राधिकरण खोजें',
      tracker: 'दोहराए गए मुद्दे व सुधारात्मक कार्रवाई',
      notes: 'स्थानीय अवलोकन लॉग',
      sources: 'आधिकारिक स्रोत',
      glossary: 'सरल शब्दावली',
    },
    metrics: {
      totalRecords: 'वार्ड नमूना रिकॉर्ड',
      officialCount: 'प्रकाशित आधिकारिक रिकॉर्ड',
      citizenCount: 'असत्यापित नागरिक रिपोर्ट',
      staleOrUnavailable: 'पुराने / अनुपलब्ध / विरोधाभासी',
    },
    separationBannerTitle: 'नागरिक रिपोर्टों को आधिकारिक निष्कर्ष नहीं माना जाता',
    separationBannerBody:
      'एक ही सड़क पर बार-बार दर्ज नागरिक अवलोकन पैटर्न पहचानने में मदद कर सकते हैं, लेकिन वे वैधानिक उल्लंघन सिद्ध नहीं करते और न ही आधिकारिक निरीक्षण का स्थान लेते हैं।',
    filters: {
      searchLabel: 'वार्ड, सड़क, नोटिस या कार्रवाई खोजें',
      searchPlaceholder: 'जैसे: रिंग रोड, वार्ड 14, ढकी सामग्री…',
      stateLabel: 'राज्य / केंद्र शासित प्रदेश',
      wardLabel: 'वार्ड / ज़ोन',
      recordClassLabel: 'रिकॉर्ड प्रकार',
      freshnessLabel: 'स्रोत स्थिति',
      all: 'सभी',
      reset: 'फ़िल्टर रीसेट करें',
    },
    controls: {
      simulateError: 'अनुपलब्ध स्रोत स्थिति देखें',
      simulateLoading: 'लोडिंग स्थिति देखें',
      restoreData: 'रिकॉर्ड पुनः दिखाएं',
      printSummary: 'गोपनीय सारांश प्रिंट / सहेजें',
    },
    emptyTitle: 'कोई मेल खाने वाला वार्ड रिकॉर्ड नहीं',
    emptyMessage:
      'वर्तमान फ़िल्टर से कोई रिकॉर्ड मेल नहीं खा रहा है। फ़िल्टर रीसेट करें या "धूल नियम व प्राधिकरण खोजें" टैब में आधिकारिक शिकायत चैनल देखें।',
    errorTitle: 'आधिकारिक स्रोत फ़ीड अस्थायी रूप से अनुपलब्ध',
    errorMessage:
      'इस संदर्भ में कोई लाइव सरकारी API जुड़ा नहीं है। कार्रवाई करने से पहले सीधे आधिकारिक पोर्टल लिंक पर जांचें।',
    loadingTitle: 'वार्ड रिकॉर्ड और स्रोत तिथि जांची जा रही है',
    loadingMessage: 'आधिकारिक URL, प्रभावी तिथियों और निरस्तीकरण स्थिति का सत्यापन…',
    localNote: {
      heading: 'केवल स्थानीय अवलोकन एवं शिकायत संदर्भ लॉग',
      intro:
        'सार्वजनिक स्थान से तथ्यात्मक अवलोकन व्यवस्थित करने या मास्क्ड शिकायत संदर्भ सहेजने के लिए इस ऑफ़लाइन फ़ॉर्म का उपयोग करें। कुछ भी किसी सर्वर या सरकारी पोर्टल पर नहीं भेजा जाता।',
      privacyNotice:
        'गोपनीयता सुरक्षा: आधार, फ़ोन नंबर, ईमेल, OTP, वाहन नंबर प्लेट, बैंक विवरण या निजी नाम दर्ज न करें। पहचाने गए व्यक्तिगत डेटा को स्वचालित रूप से हटाया जाता है और संदर्भ संख्या केवल मास्क्ड रूप में सहेजी जाती है।',
      saveBtn: 'गोपनीय स्थानीय नोट सहेजें',
      clearAllBtn: 'सभी स्थानीय नोट हटाएं',
      deleteBtn: 'हटाएं',
      savedBanner: 'केवल इस ब्राउज़र में सहेजा गया। असत्यापित नागरिक नोट के रूप में चिह्नित।',
      emptySaved: 'अभी कोई स्थानीय नोट सहेजा नहीं गया है।',
      ackText:
        'मैं समझता/समझती हूँ कि यह नोट केवल मेरे ब्राउज़र में रहता है, किसी प्राधिकरण को नहीं भेजा जाता, और आधिकारिक निष्कर्ष नहीं है।',
    },
    statusLabels: {
      verified: 'सत्यापित स्नैपशॉट',
      effective_later: 'प्रकाशित (बाद में प्रभावी)',
      stale: 'पुराना — ऑनलाइन पुनः जांचें',
      revoked: 'निरस्त / ऐतिहासिक',
      superseded: 'प्रतिस्थापित (नया संस्करण)',
      conflicting: 'विरोधाभासी रिकॉर्ड',
      incomplete: 'अपूर्ण विवरण',
      unavailable: 'स्रोत अनुपलब्ध',
    },
    recordClassLabels: {
      official_inspection: 'प्रकाशित निरीक्षण रिकॉर्ड',
      site_notice: 'निर्माण-स्थल नोटिस',
      corrective_action: 'प्रकाशित सुधारात्मक कार्रवाई',
      citizen_report: 'असत्यापित नागरिक रिपोर्ट',
    },
  },
};

export function getCopy(locale = 'en') {
  return COPY[locale] || COPY.en;
}

export const DUST_GLOSSARY = Object.freeze([
  {
    term: 'ULB (Urban Local Body)',
    plain:
      'Municipal Corporation, Municipality, or Town Panchayat responsible for local roads, ward sanitation, footpaths, storm drains, and roadside construction debris.',
  },
  {
    term: 'SPCB / PCC',
    plain:
      'State Pollution Control Board or UT Pollution Control Committee (such as DPCC, MPCB, KSPCB, TNPCB) that sets and enforces state-level air pollution and dust-control directions.',
  },
  {
    term: 'CPCB',
    plain:
      'Central Pollution Control Board — India’s national statutory body publishing Ambient Air Quality Standards (NAAQS) and technical guidelines.',
  },
  {
    term: 'CAQM & GRAP',
    plain:
      'Commission for Air Quality Management (Delhi NCR & adjoining areas) and the Graded Response Action Plan — stage-based restrictions activated during severe air pollution.',
  },
  {
    term: 'C&D Waste Rules, 2025',
    plain:
      'Environment (Construction and Demolition) Waste Management Rules, 2025 (notified 2 April 2025, effective 1 April 2026), superseding the 2016 rules.',
  },
  {
    term: 'Site Notice / Display Board',
    plain:
      'Official permit, mitigation, or show-cause notice displayed at or published for a construction site. Only an authority notice establishes legal obligations.',
  },
  {
    term: 'Published Inspection Record',
    plain:
      'An inspection summary or action log issued by a municipal, building, or pollution-control authority — distinct from visual reports logged by residents.',
  },
  {
    term: 'Unverified Citizen Report',
    plain:
      'A resident’s factual observation from a public area. Useful for awareness and preparing complaints, but never treated as a measured reading or official violation.',
  },
  {
    term: 'Corrective Action',
    plain:
      'A documented step required or reported after an official inspection (e.g., covering stockpiles, clearing road silt, erecting perimeter screening).',
  },
  {
    term: 'CPGRAMS',
    plain:
      'Centralized Public Grievance Redress and Monitoring System (pgportal.gov.in) — fallback escalation channel when a local department is linked or unlisted.',
  },
]);
