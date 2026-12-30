/**
 * Bilingual UI strings (English / Hindi) for
 * Anganwadi Infrastructure and Nutrition Service Gap Mapping (#6937).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

export const UI_COPY = Object.freeze({
  en: {
    skipLink: 'Skip to main workflow content',
    eyebrow: 'Civic Infrastructure & Nutrition Guide',
    title: 'Anganwadi Infrastructure & Nutrition Service Gap Mapping',
    subtitle:
      'Identify the right central, state, district, and local-body authority, verify source freshness, prepare privacy-safe documentation, understand process stages, and locate safe escalation routes.',
    badgeText: 'Information aid only · ₹0 fee',
    printCompact: 'Compact Print View',
    printExit: 'Exit Print View',
    printBtn: 'Print / Save PDF',
    offlineBanner:
      'You are offline. Static rules, checklists, and your local notebook still work on this device. External official links require internet connectivity.',
    loadingTitle: 'Loading gap-mapping guide',
    loadingMessage: 'Preparing jurisdiction rules and source freshness metadata...',
    errorTitle: 'Unable to load gap-mapping guide',
    errorMessage: 'A local rendering issue prevented loading the workflow. Retry or check your browser settings.',
    tabsLabel: 'Anganwadi gap mapping sections',
    tabs: {
      mapper: '1. Authority Mapper',
      evidence: '2. Evidence & Stages',
      register: '3. Local Gap Notebook',
      sources: '4. Sources & Corrections',
      escalation: '5. Safe Escalation',
    },
    storage: {
      local: 'Browser localStorage (consent active)',
      memory: 'Session memory only (not persisted after reload)',
      consentTitle: 'Local Privacy & Storage Control',
      consentDesc:
        'By default, notes stay in temporary session memory only. Enable local browser saving only on a trusted personal device. Civic Help Setu never uploads entries to any server.',
      enablePersist: 'Save locally on this device',
      disablePersist: 'Use memory only (clear saved copy)',
      clearAll: 'Delete all local data',
    },
    mapper: {
      heading: 'Guided Jurisdiction & Authority Mapper',
      intro:
        'Answer these steps to map central, state, district, and local-body responsibility, applicable rule versions, and transparent data-quality flags.',
      stateLabel: 'State / Union Territory',
      localBodyLabel: 'Local body type',
      areaContextLabel: 'Geography / governance context',
      domainLabel: 'Gap domain',
      categoryLabel: 'Specific gap category',
      acuteSafetyLabel:
        'Is there an immediate safety/medical danger (structural collapse risk, suspected food poisoning, heatstroke, or child in distress)?',
      emergencyHeading: 'Emergency — Do NOT rely on this web guide',
      emergencyBody:
        'Civic Help Setu is NOT an emergency dispatch system. If someone faces immediate medical or safety danger, contact official emergency services directly: 112 (Emergency), 108 (Ambulance), 1098 (Childline).',
      authorityChainHeading: 'Resolved 4-Tier Authority Chain',
      dataNoticesHeading: 'Transparent Data-Quality & Freshness Notices',
      metaRule: 'Rule version',
      metaVerified: 'Last verified',
      metaGeography: 'Geography',
      metaSource: 'Official source',
    },
    evidence: {
      heading: 'Evidence Preparation, Process Stages & Draft Brief',
      checklistHeading: 'Privacy-Safe Evidence & Document Checklist',
      stagesHeading: 'Process Stages (From Local Observation to Appeal)',
      statusesHeading: 'What Notebook Statuses Mean (and Do Not Mean)',
      draftHeading: 'Generate a Privacy-Safe Written Draft (Local Only)',
      draftTypeLabel: 'Draft type',
      draftCentreLabel: 'Public AWC code / Ward / GP (no home address)',
      draftSummaryLabel: 'Observed gap summary (auto-redacts PII)',
      copyDraft: 'Copy Draft',
      copied: 'Draft copied to clipboard.',
      copyFailed: 'Copy unavailable — select and copy text manually.',
      redactionWarning: 'Sensitive pattern(s) automatically redacted:',
    },
    register: {
      heading: 'Privacy-Safe Local Gap Notebook',
      emptyTitle: 'No gaps mapped in your local notebook yet',
      emptyMessage:
        'Add a centre-level observation below, or load invented illustrative samples to explore how filtering, redaction, and export work.',
      loadSamples: 'Load illustrative samples',
      exportJson: 'Export JSON',
      exportCsv: 'Export CSV',
      addHeading: 'Log a Gap Observation (No Child PII)',
      submitBtn: 'Add to local notebook',
      filterAll: 'All',
      privacyConfirm:
        'I confirm this entry contains NO children’s faces, names, Aadhaar, mobile numbers, ration card numbers, or private home addresses.',
    },
    sources: {
      heading: 'Official Source Directory & Freshness Audit',
      searchLabel: 'Search sources, departments, or geography',
      tierFilterLabel: 'Authority tier',
      qualityFilterLabel: 'Data quality state',
      emptyTitle: 'No sources match your filters',
      emptyMessage: 'Clear or broaden your search to view all verified, outdated, conflicting, incomplete, and unavailable references.',
      resetFilters: 'Reset filters',
      correctionHeading: 'Report Outdated, Broken, or Conflicting Source Data',
      correctionNote:
        'This form creates a sanitized local correction draft for review. It does not transmit data or automatically alter the official catalog.',
      buildCorrectionBtn: 'Create Correction Draft',
    },
    escalation: {
      heading: 'Tiered Safe Escalation, Emergency Notice & Glossary',
      emergencyBoxTitle: 'Scope Limit: Not an Emergency Dispatch System',
      emergencyBoxBody:
        'Use these official public helplines for acute medical, child-safety, or life-hazard situations. Civic Help Setu cannot dispatch responders or file complaints.',
      tipsHeading: 'Safe & Collective Escalation Practices',
      ladderHeading: '5-Tier Escalation Ladder',
      glossaryHeading: 'Key Terms & Acronyms',
    },
    footerDisclaimer:
      'Static civic information & navigation aid only. Verified dates refer to reference snapshots, not live centre inspections.',
  },
  hi: {
    skipLink: 'मुख्य कार्यप्रवाह सामग्री पर जाएँ',
    eyebrow: 'नागरिक अवसंरचना एवं पोषण मार्गदर्शन',
    title: 'आंगनवाड़ी अवसंरचना एवं पोषण सेवा अंतर मानचित्रण',
    subtitle:
      'केंद्र, राज्य, जिला और स्थानीय निकाय के सही अधिकारी की पहचान करें, स्रोत की ताज़गी जाँचें, गोपनीयता-सुरक्षित दस्तावेज़ तैयार करें, प्रक्रिया के चरण समझें और सुरक्षित एस्केलेशन विकल्प देखें।',
    badgeText: 'केवल जानकारी हेतु · ₹0 शुल्क',
    printCompact: 'सघन प्रिंट दृश्य',
    printExit: 'प्रिंट दृश्य बंद करें',
    printBtn: 'प्रिंट / PDF सहेजें',
    offlineBanner:
      'आप ऑफ़लाइन हैं। स्थिर नियम, चेकलिस्ट और आपकी स्थानीय नोटबुक इस डिवाइस पर काम करते रहेंगे। आधिकारिक लिंक खोलने के लिए इंटरनेट आवश्यक है।',
    loadingTitle: 'मार्गदर्शिका लोड हो रही है',
    loadingMessage: 'क्षेत्राधिकार नियम और स्रोत सत्यापन तिथि तैयार की जा रही है...',
    errorTitle: 'मार्गदर्शिका लोड करने में समस्या',
    errorMessage: 'एक स्थानीय त्रुटि के कारण पृष्ठ लोड नहीं हो सका। पुनः प्रयास करें।',
    tabsLabel: 'आंगनवाड़ी अंतर मानचित्रण अनुभाग',
    tabs: {
      mapper: '1. प्राधिकारी मानचित्रण',
      evidence: '2. दस्तावेज़ और चरण',
      register: '3. स्थानीय नोटबुक',
      sources: '4. स्रोत और सुधार',
      escalation: '5. सुरक्षित एस्केलेशन',
    },
    storage: {
      local: 'ब्राउज़र localStorage (सहमति सक्रिय)',
      memory: 'केवल सत्र मेमोरी (रीलोड पर नहीं सहेजा जाएगा)',
      consentTitle: 'स्थानीय गोपनीयता और संग्रहण नियंत्रण',
      consentDesc:
        'डिफ़ॉल्ट रूप से प्रविष्टियाँ केवल अस्थायी सत्र मेमोरी में रहती हैं। केवल व्यक्तिगत विश्वसनीय डिवाइस पर ही स्थानीय सेविंग चालू करें। डेटा किसी सर्वर पर नहीं भेजा जाता।',
      enablePersist: 'इस डिवाइस पर सहेजें',
      disablePersist: 'केवल मेमोरी उपयोग करें',
      clearAll: 'सभी स्थानीय डेटा हटाएँ',
    },
    mapper: {
      heading: 'निर्देशित क्षेत्राधिकार एवं प्राधिकारी मानचित्रण',
      intro:
        'केंद्र, राज्य, जिला और स्थानीय निकाय की ज़िम्मेदारी, नियम संस्करण और डेटा-गुणवत्ता चेतावनियाँ देखने के लिए ये चरण चुनें।',
      stateLabel: 'राज्य / केंद्र शासित प्रदेश',
      localBodyLabel: 'स्थानीय निकाय का प्रकार',
      areaContextLabel: 'भौगोलिक / शासन संदर्भ',
      domainLabel: 'अंतर का क्षेत्र',
      categoryLabel: 'विशिष्ट कमी की श्रेणी',
      acuteSafetyLabel:
        'क्या तत्काल सुरक्षा या चिकित्सा खतरा है (भवन गिरने का जोखिम, संदिग्ध खाद्य विषाक्तता, लू या बच्चे को संकट)?',
      emergencyHeading: 'आपातकाल — केवल इस वेब गाइड पर निर्भर न रहें',
      emergencyBody:
        'सिविक हेल्प सेतु कोई आपातकालीन डिस्पैच प्रणाली नहीं है। तत्काल खतरे में सीधे आधिकारिक नंबरों पर कॉल करें: 112 (आपातकाल), 108 (एम्बुलेंस), 1098 (चाइल्डलाइन)।',
      authorityChainHeading: 'निर्धारित 4-स्तरीय प्राधिकारी श्रृंखला',
      dataNoticesHeading: 'पारदर्शी डेटा-गुणवत्ता एवं ताज़गी सूचनाएँ',
      metaRule: 'नियम संस्करण',
      metaVerified: 'अंतिम सत्यापन',
      metaGeography: 'भौगोलिक क्षेत्र',
      metaSource: 'आधिकारिक स्रोत',
    },
    evidence: {
      heading: 'दस्तावेज़ तैयारी, प्रक्रिया चरण एवं ड्राफ्ट',
      checklistHeading: 'गोपनीयता-सुरक्षित साक्ष्य और दस्तावेज़ चेकलिस्ट',
      stagesHeading: 'प्रक्रिया के चरण (स्थानीय अवलोकन से अपील तक)',
      statusesHeading: 'नोटबुक स्थिति का अर्थ (और सीमा)',
      draftHeading: 'गोपनीयता-सुरक्षित लिखित ड्राफ्ट बनाएँ (केवल स्थानीय)',
      draftTypeLabel: 'ड्राफ्ट का प्रकार',
      draftCentreLabel: 'सार्वजनिक AWC कोड / वार्ड / ग्राम पंचायत (घर का पता नहीं)',
      draftSummaryLabel: 'देखी गई कमी का विवरण (व्यक्तिगत डेटा स्वतः छिपाया जाएगा)',
      copyDraft: 'ड्राफ्ट कॉपी करें',
      copied: 'ड्राफ्ट क्लिपबोर्ड पर कॉपी हुआ।',
      copyFailed: 'कॉपी उपलब्ध नहीं — कृपया टेक्स्ट मैन्युअल चुनकर कॉपी करें।',
      redactionWarning: 'संवेदनशील जानकारी स्वतः हटाई गई:',
    },
    register: {
      heading: 'गोपनीयता-सुरक्षित स्थानीय गैप नोटबुक',
      emptyTitle: 'अभी स्थानीय नोटबुक में कोई कमी दर्ज नहीं है',
      emptyMessage:
        'नीचे एक केंद्र-स्तरीय अवलोकन जोड़ें, या फ़िल्टरिंग और गोपनीयता सुरक्षा देखने के लिए काल्पनिक उदाहरण लोड करें।',
      loadSamples: 'उदाहरण डेटा लोड करें',
      exportJson: 'JSON निर्यात करें',
      exportCsv: 'CSV निर्यात करें',
      addHeading: 'कमी का अवलोकन जोड़ें (बच्चों का व्यक्तिगत डेटा नहीं)',
      submitBtn: 'स्थानीय नोटबुक में जोड़ें',
      filterAll: 'सभी',
      privacyConfirm:
        'मैं पुष्टि करता/करती हूँ कि इसमें बच्चों के चेहरे, नाम, आधार, मोबाइल नंबर, राशन कार्ड संख्या या निजी घर का पता शामिल नहीं है।',
    },
    sources: {
      heading: 'आधिकारिक स्रोत निर्देशिका और ताज़गी जाँच',
      searchLabel: 'स्रोत, विभाग या राज्य खोजें',
      tierFilterLabel: 'प्राधिकारी स्तर',
      qualityFilterLabel: 'डेटा-गुणवत्ता स्थिति',
      emptyTitle: 'फ़िल्टर से कोई स्रोत मेल नहीं खाता',
      emptyMessage: 'सभी सत्यापित, पुराने, परस्पर-विरोधी, अपूर्ण और अनुपलब्ध संदर्भ देखने के लिए खोज साफ करें।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      correctionHeading: 'पुराने, टूटे लिंक या परस्पर-विरोधी स्रोत की सूचना दें',
      correctionNote:
        'यह फ़ॉर्म समीक्षा के लिए केवल एक स्थानीय सुधार ड्राफ्ट बनाता है। यह डेटा भेजता नहीं है और न ही सूची को अपने आप बदलता है।',
      buildCorrectionBtn: 'सुधार ड्राफ्ट बनाएँ',
    },
    escalation: {
      heading: 'सुरक्षित एस्केलेशन, आपातकालीन सूचना एवं शब्दावली',
      emergencyBoxTitle: 'दायरा सीमा: यह आपातकालीन डिस्पैच प्रणाली नहीं है',
      emergencyBoxBody:
        'गंभीर स्वास्थ्य, बाल सुरक्षा या जीवन के खतरे की स्थिति में इन आधिकारिक हेल्पलाइन का उपयोग करें। यह साइट कोई शिकायत या आपातकालीन टीम नहीं भेजती।',
      tipsHeading: 'सुरक्षित एवं सामूहिक एस्केलेशन उपाय',
      ladderHeading: '5-स्तरीय एस्केलेशन सीढ़ी',
      glossaryHeading: 'प्रमुख शब्द एवं संक्षिप्त नाम',
    },
    footerDisclaimer:
      'केवल स्थिर नागरिक जानकारी एवं मार्गदर्शन उपकरण। सत्यापन तिथियाँ संदर्भ स्नैपशॉट दर्शाती हैं, लाइव केंद्र निरीक्षण नहीं।',
  },
});
