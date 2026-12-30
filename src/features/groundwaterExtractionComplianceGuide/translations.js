/**
 * @file translations.js
 * @description Bilingual UI copy (English & Hindi) and regulatory glossary for
 * Groundwater Extraction Permission and Borewell Compliance Guide (#6856 / #6876).
 * Official statutory titles and URLs remain verbatim.
 */

export const COPY = {
  en: {
    eyebrow: 'Issue #6876 · Civic Navigation Aid',
    title: 'Groundwater Extraction Permission & Borewell Compliance Guide',
    subtitle:
      'Navigate central, state, district, and local-body groundwater authorities, preparation checklists, process stages, official-source freshness, and safe escalation paths — without implying approval or submitting personal data.',
    badge: 'Information Aid Only',
    skipToMain: 'Skip to main compliance workflow',
    languageLabel: 'Language',
    disclaimerTitle: 'Not a government service or legal determination',
    disclaimerBody:
      'Civic Help Setu is an independent information and navigation aid. It does not grant NOCs, determine borewell legality or exemptions, dispatch emergencies, or submit applications to any government office.',
    privacyTitle: 'Privacy & Storage Notice',
    privacyBody:
      'Session-only by default (zero browser storage writes). Sensitive identifiers, phone numbers, Aadhaar/PAN, coordinates, and reference IDs are redacted automatically and never included in public reports or plain-text summaries.',
    offlineBanner:
      'You appear to be offline. Verified static guidance and preparation checklists stay usable, but live official portal links require internet connectivity. No data is synced in the background.',
    tabs: {
      route: '1. Authority & Decision',
      docs: '2. Document Prep',
      process: '3. Stages & Statuses',
      escalation: '4. Safety & Escalation',
      sources: '5. Official Sources',
      report: '6. Report Gap / Error',
      pathway: '1. Pathway Finder',
      renewal: '2. Renewal & Reporting',
      matrix: '3. National vs State Rules',
      tracker: '4. Local Compliance Log',
      glossary: '7. Glossary & Limits',
    },
    prevStep: 'Previous step',
    nextStep: 'Next step',
    langToggle: 'हिन्दी में देखें',
    saveOptInLabel: 'Save non-sensitive draft on this device (opt-in localStorage)',
    clearDataBtn: 'Clear draft & reset',
    exportJsonBtn: 'Download private draft (.json)',
    exportTxtBtn: 'Download safe summary (.txt)',
    exportCsvBtn: 'Export checklist (.csv)',
    importJsonLabel: 'Restore private draft (.json, max 16 KB)',
    privacyShieldPrefix: 'Privacy shield redacted:',
    loadingTitle: 'Checking catalog & source records',
    loadingMsg: 'Validating local reference catalog, dates, and URL safeguards...',
    errorTitle: 'Unable to load reference guide',
    recheckBtn: 'Re-verify catalog',
    demoControlsLabel: 'Preview UI states (accessibility & QA)',
    showLoading: 'Preview Loading',
    showEmpty: 'Preview Empty Filter',
    showError: 'Preview Error',
    resetView: 'Reset Normal View',
    lastCatalogReview: 'Catalog last reviewed',
    ruleVersion: 'Rule reference version',
  },
  hi: {
    eyebrow: 'इश्यू #6876 · नागरिक मार्गदर्शन सहायक',
    title: 'भूजल निकासी अनुमति एवं बोरवेल अनुपालन मार्गदर्शिका',
    subtitle:
      'केंद्र, राज्य, जिला और स्थानीय निकाय स्तर के भूजल प्राधिकरणों, आवश्यक दस्तावेज़ तैयारी, आधिकारिक प्रक्रिया चरणों, स्रोत ताज़गी और सुरक्षित एस्केलेशन विकल्पों को समझें — बिना किसी सरकारी मंज़ूरी का दावा किए।',
    badge: 'केवल सूचनात्मक सहायता',
    skipToMain: 'मुख्य कार्यप्रवाह पर जाएँ',
    languageLabel: 'भाषा',
    disclaimerTitle: 'यह सरकारी सेवा या कानूनी निर्णय नहीं है',
    disclaimerBody:
      'सिविक हेल्प सेतु एक स्वतंत्र सूचना और मार्गदर्शन मंच है। यह एनओसी जारी नहीं करता, बोरवेल की वैधता या छूट तय नहीं करता, आपातकालीन डिस्पैच नहीं करता और किसी सरकारी कार्यालय में आवेदन जमा नहीं करता।',
    privacyTitle: 'गोपनीयता एवं स्टोरेज सूचना',
    privacyBody:
      'डिफ़ॉल्ट रूप से केवल इसी सेशन में (ब्राउज़र स्टोरेज में कुछ भी सहेजा नहीं जाता)। फ़ोन नंबर, आधार/पैन, सटीक लोकेशन निर्देशांक और संदर्भ संख्या स्वतः हटा दी जाती हैं और सार्वजनिक रिपोर्ट या सारांश में कभी नहीं जातीं।',
    offlineBanner:
      'आप ऑफ़लाइन दिखाई दे रहे हैं। सहेजी गई मार्गदर्शिका और चेकलिस्ट उपलब्ध हैं, लेकिन आधिकारिक पोर्टल लिंक के लिए इंटरनेट आवश्यक है। पृष्ठभूमि में कोई डेटा सिंक नहीं होता।',
    tabs: {
      route: '1. प्राधिकरण व निर्णय',
      docs: '2. दस्तावेज़ तैयारी',
      process: '3. चरण व स्थिति अर्थ',
      escalation: '4. सुरक्षा व एस्केलेशन',
      sources: '5. आधिकारिक स्रोत',
      report: '6. त्रुटि रिपोर्ट करें',
      pathway: '1. अनुमति मार्ग खोजें',
      renewal: '2. नवीनीकरण व रिपोर्टिंग',
      matrix: '3. राष्ट्रीय बनाम राज्य नियम',
      tracker: '4. स्थानीय अनुपालन लॉग',
      glossary: '7. शब्दावली व सीमाएँ',
    },
    prevStep: 'पिछला चरण',
    nextStep: 'अगला चरण',
    langToggle: 'View in English',
    saveOptInLabel: 'इस डिवाइस पर गैर-संवेदनशील ड्राफ्ट सहेजें (ऐच्छिक localStorage)',
    clearDataBtn: 'ड्राफ्ट मिटाएँ और रीसेट करें',
    exportJsonBtn: 'निजी ड्राफ्ट डाउनलोड करें (.json)',
    exportTxtBtn: 'सुरक्षित सारांश डाउनलोड करें (.txt)',
    exportCsvBtn: 'चेकलिस्ट निर्यात करें (.csv)',
    importJsonLabel: 'निजी ड्राफ्ट वापस लाएँ (.json, अधिकतम 16 KB)',
    privacyShieldPrefix: 'गोपनीयता सुरक्षा ने स्वतः हटाया:',
    loadingTitle: 'कैटलॉग और स्रोत रिकॉर्ड जाँचे जा रहे हैं',
    loadingMsg: 'संदर्भ डेटा, सत्यापन तिथियों और URL सुरक्षा की जाँच हो रही है...',
    errorTitle: 'मार्गदर्शिका लोड नहीं हो सकी',
    recheckBtn: 'कैटलॉग पुनः जाँचें',
    demoControlsLabel: 'UI स्थिति पूर्वावलोकन (सुलभता एवं जांच)',
    showLoading: 'लोडिंग देखें',
    showEmpty: 'खाली परिणाम देखें',
    showError: 'त्रुटि देखें',
    resetView: 'सामान्य दृश्य पर लौटें',
    lastCatalogReview: 'कैटलॉग अंतिम समीक्षा',
    ruleVersion: 'नियम संदर्भ संस्करण',
  },
};

export const TRANSLATIONS = COPY;

export const GLOSSARY_TERMS = [
  {
    term: 'CGWA (Central Ground Water Authority)',
    definition:
      'Constituted under Section 3(3) of the Environment (Protection) Act, 1986. Directly regulates groundwater extraction in States/UTs without a notified State Ground Water Authority.',
  },
  {
    term: 'CGWB (Central Ground Water Board)',
    definition:
      'Technical and scientific body under the Ministry of Jal Shakti responsible for hydrogeological mapping, groundwater assessment (with states), and monitoring.',
  },
  {
    term: 'SGWA (State Ground Water Authority)',
    definition:
      'State or UT statutory authority established under state legislation (such as Karnataka, Maharashtra, Punjab, Haryana, UP, Kerala, Goa, Telangana, Andhra Pradesh, West Bengal, Tamil Nadu, or Delhi frameworks) that sets and enforces state-specific rules.',
  },
  {
    term: 'Bhu-Neer Portal',
    definition:
      'Centralized online portal (cgwa-bhuneer.mowr.gov.in) launched by CGWA/NIC for groundwater NOC applications, compliance tracking, and migration from the legacy NOCAP portal.',
  },
  {
    term: 'IN-GRES',
    definition:
      'India-Groundwater Resource Estimation System (ingres.iith.ac.in), developed by CGWB and IIT Hyderabad to publish block/taluk/mandal groundwater assessment categories.',
  },
  {
    term: 'NOC (No Objection Certificate)',
    definition:
      'Prior statutory permission issued by CGWA or the competent State authority allowing groundwater abstraction subject to volume, validity, metering, recharge, and reporting conditions.',
  },
  {
    term: 'KLD (Kilolitres per Day)',
    definition:
      'Unit of extraction volume equal to cubic metres per day (1 KLD = 1 m³/day = 1,000 litres/day). Thresholds for exemptions, telemetry, and water audits often depend on KLD.',
  },
  {
    term: 'Assessment Unit Categories',
    definition:
      'Blocks, taluks, mandals, or watersheds classified as Safe, Semi-Critical, Critical, Over-Exploited, or Saline based on the Dynamic Ground Water Resources assessment.',
  },
  {
    term: 'Notified Area',
    definition:
      'A district, block, taluk, watershed, or zone formally notified by CGWA or a State authority for stricter regulation, registration of existing wells, or prohibition of new extraction.',
  },
  {
    term: 'Digital Flow Meter & Telemetry',
    definition:
      'Tamper-proof water flow meter (usually with non-resettable totalizer) and telemetry module transmitting extraction data to the regulator, typically calibrated periodically as required in NOC conditions.',
  },
  {
    term: 'Piezometer / DWLR',
    definition:
      'Dedicated observation well fitted with a Digital Water Level Recorder (DWLR) to track groundwater-table fluctuations around higher-volume abstraction sites.',
  },
  {
    term: 'Water Audit',
    definition:
      'Independent assessment of water intake, usage efficiency, recycling, and losses. Under central CGWA guidelines, high-volume users (commonly above 100 KLD — confirm your NOC letter) face mandatory audit obligations.',
  },
  {
    term: 'Environmental Compensation (EC)',
    definition:
      'Monetary charge assessed under regulatory orders for illegal, unpermitted, or lapsed groundwater extraction or breach of NOC conditions. Always verify official calculation schedules.',
  },
  {
    term: 'WALTA',
    definition:
      'Water, Land and Trees Act framework adopted in Andhra Pradesh and Telangana covering well/borewell permissions, drilling rig registration, and conservation controls.',
  },
];