export const UI_COPY = Object.freeze({
  en: {
    eyebrow: 'Civic Infrastructure & Monsoon Safety',
    title: 'Urban Flooding and Waterlogging Multi-Agency Grievance Guide',
    subtitle:
      'Find whether an issue requires urgent emergency response or routine multi-agency civic reporting, log repeat incidents safely in your browser, and check official source freshness without exposing personal data.',
    disclaimerTitle: 'Independent informational guide — NOT a government portal',
    disclaimerBody:
      'Civic Help Setu is not affiliated with NDMA, IMD, MoHUA, CEA, any State Government, DISCOM, or Municipal Corporation. Nothing entered here is submitted on your behalf, and no resolution timeline, pumping action, or compensation is guaranteed.',
    offlineBanner:
      '[OFFLINE] You appear to be offline. Local routing, checklists, evidence logging, and redacted exports still work; official source links need a connection.',
    languageLabel: 'Language',
    compactPrintLabel: 'Compact print view',
    printBtn: 'Print guide',
    exportTxtBtn: 'Export redacted (.txt)',
    exportJsonBtn: 'Export redacted (.json)',
    tabs: {
      route: '1. Triage & Routing',
      checklist: '2. Safe Checklist',
      log: '3. Evidence Log',
      repeat: '4. Repeat & Escalate',
      sources: '5. Sources',
      correction: '6. Report Gap',
      glossary: '7. Glossary',
    },
    loadingTitle: 'Loading flooding grievance guide',
    loadingMessage: 'Preparing agency routing rules and official reference sources...',
    errorTitle: 'Could not load guide view',
    errorMessage: 'A local rendering issue interrupted this workspace. Retry to continue safely offline.',
    consentLabel:
      'Allow saving my redacted draft choices and evidence log only in this browser (no server upload)',
    saveDraftBtn: 'Save local draft',
    withdrawBtn: 'Withdraw consent & clear saved data',
    storageNotePrefix: 'Storage mode:',
    emergencyHeading: 'URGENT SAFETY & EMERGENCY RESPONSE — Call immediately',
    routineHeading: 'Routine Civic Grievance Pathway (Non-immediate)',
    skipToContent: 'Skip to active guide panel',
  },
  hi: {
    eyebrow: 'नागरिक बुनियादी ढाँचा और मानसून सुरक्षा',
    title: 'शहरी बाढ़ और जलभराव बहु-एजेंसी शिकायत मार्गदर्शिका',
    subtitle:
      'जानें कि समस्या के लिए तत्काल आपातकालीन सहायता चाहिए या सामान्य नागरिक शिकायत चैनल, बार-बार होने वाले जलभराव का सुरक्षित स्थानीय लॉग रखें और आधिकारिक स्रोतों की ताज़गी जांचें।',
    disclaimerTitle: 'स्वतंत्र सूचनात्मक मार्गदर्शिका — यह सरकारी पोर्टल नहीं है',
    disclaimerBody:
      'Civic Help Setu NDMA, IMD, MoHUA, CEA, किसी राज्य सरकार, DISCOM या नगर निगम से संबद्ध नहीं है। यहाँ दर्ज कोई भी जानकारी सरकार को भेजी नहीं जाती और किसी परिणाम या समय-सीमा की गारंटी नहीं है।',
    offlineBanner:
      '[OFFLINE] आप ऑफ़लाइन प्रतीत होते हैं। स्थानीय रूटिंग, चेकलिस्ट, साक्ष्य लॉग और रेडैक्टेड एक्सपोर्ट काम करेंगे; आधिकारिक लिंक के लिए इंटरनेट आवश्यक है।',
    languageLabel: 'भाषा',
    compactPrintLabel: 'कॉम्पैक्ट प्रिंट व्यू',
    printBtn: 'प्रिंट करें',
    exportTxtBtn: 'रेडैक्टेड एक्सपोर्ट (.txt)',
    exportJsonBtn: 'रेडैक्टेड एक्सपोर्ट (.json)',
    tabs: {
      route: '1. आपात व रूटिंग',
      checklist: '2. सुरक्षित चेकलिस्ट',
      log: '3. साक्ष्य लॉग',
      repeat: '4. पुनरावृत्ति व अपील',
      sources: '5. स्रोत',
      correction: '6. त्रुटि रिपोर्ट',
      glossary: '7. शब्दावली',
    },
    loadingTitle: 'बाढ़ शिकायत मार्गदर्शिका लोड हो रही है',
    loadingMessage: 'एजेंसी रूटिंग नियम और आधिकारिक स्रोत तैयार किए जा रहे हैं...',
    errorTitle: 'मार्गदर्शिका लोड नहीं हो सकी',
    errorMessage: 'एक स्थानीय त्रुटि के कारण यह स्क्रीन रुक गई। फिर से प्रयास करें।',
    consentLabel:
      'मेरे रेडैक्टेड ड्राफ़्ट और साक्ष्य लॉग को केवल इसी ब्राउज़र में सहेजने की अनुमति दें (सर्वर पर कुछ नहीं भेजा जाएगा)',
    saveDraftBtn: 'स्थानीय ड्राफ़्ट सहेजें',
    withdrawBtn: 'सहमति वापस लें और डेटा हटाएं',
    storageNotePrefix: 'स्टोरेज माध्यम:',
    emergencyHeading: 'तत्काल सुरक्षा व आपातकालीन प्रतिक्रिया — तुरंत कॉल करें',
    routineHeading: 'सामान्य नागरिक शिकायत मार्ग (तत्काल खतरा नहीं)',
    skipToContent: 'सक्रिय मार्गदर्शिका पैनल पर जाएं',
  },
});

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Stormwater Drain (SWD) vs Sewer Line',
    plain:
      'Stormwater drains carry rainwater from roads and catchpits; sanitary sewers carry household wastewater. In some cities they are maintained by different wings or agencies, which often causes handoff delays.',
    sourceId: 'src-mohua-cpheeo',
  },
  {
    term: 'Pre-Monsoon Desilting',
    plain:
      'Routine removal of silt, plastic, and debris from drains before heavy rains. NDMA Urban Flooding Guidelines highlight catchment-based cleaning ahead of the monsoon (target cited as March 31 in guideline documents; verify your city’s annual tender schedule).',
    sourceId: 'src-ndma-urban-flooding',
  },
  {
    term: 'ERSS (112)',
    plain:
      'India’s single pan-India Emergency Response Support System for immediate life-safety, rescue, fire, police, and ambulance dispatch.',
    sourceId: 'src-ndma-sachet',
  },
  {
    term: '1070 / 1077 Control Rooms',
    plain:
      '1070 is the typical State Disaster/Relief Control Room number and 1077 is the District Disaster Control Room helpline in most States/UTs. Availability can vary locally; always confirm on your district portal.',
    sourceId: 'src-ndma-sachet',
  },
  {
    term: 'DISCOM',
    plain:
      'Electricity Distribution Company responsible for street-level power lines, poles, transformers, feeder pillars, and consumer connections in your area.',
    sourceId: 'src-cea-safety-2023',
  },
  {
    term: 'Residual Current Device (RCD / ELCB)',
    plain:
      'A protective device required in installations under CEA safety regulations that automatically disconnects power when dangerous leakage current occurs (such as in damp or waterlogged conditions).',
    sourceId: 'src-cea-safety-2023',
  },
  {
    term: 'Electrical Safety Officer / Chief Electrical Inspector',
    plain:
      'Under the Electricity Act, 2003 and CEA Regulations, utilities appoint Electrical Safety Officers, and State Governments appoint Electrical Inspectors to inspect hazardous installations and unresolved electrical safety violations.',
    sourceId: 'src-cea-safety-2023',
  },
  {
    term: 'CGRF & Electricity Ombudsman',
    plain:
      'Statutory consumer escalation forums under Section 42(5) and 42(6) of the Electricity Act, 2003 for unresolved electricity supply/service complaints after contacting the DISCOM. (Immediate live-wire hazards must still be reported to emergency services first.)',
    sourceId: 'src-powermin-rights',
  },
  {
    term: 'CPGRAMS',
    plain:
      'Centralised Public Grievance Redress and Monitoring System (pgportal.gov.in) operated by DARPG for central ministries and routed state/civic grievances. Local emergency response should never wait for CPGRAMS.',
    sourceId: 'src-cpgrams',
  },
  {
    term: 'CAP / SACHET Alerts',
    plain:
      'Common Alerting Protocol (CAP) geo-targeted disaster warnings issued on NDMA’s SACHET portal combining inputs from IMD, CWC, and SDMAs.',
    sourceId: 'src-ndma-sachet',
  },
]);
