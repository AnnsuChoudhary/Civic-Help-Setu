/**
 * Bilingual UI strings (English / Hindi) for the
 * Public School Mid-Day Meal Quality and Service Continuity Monitor (#6936).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

export const UI_COPY = Object.freeze({
  en: {
    skipLink: 'Skip to main monitor workflow',
    eyebrow: 'School Nutrition & Continuity Guide',
    title: 'Public School Mid-Day Meal Quality & Service Continuity Monitor',
    subtitle:
      'Identify the right central, state, district, and local-body authority, check source freshness, prepare privacy-safe documentation, track continuity logs locally, and locate safe escalation options.',
    badgeText: 'Information aid only · ₹0 fee',
    printCompact: 'Compact Print View',
    printExit: 'Exit Print View',
    printBtn: 'Print / Save PDF',
    disclaimerBanner:
      'Scope notice: Civic Help Setu is an independent information and navigation aid only. It does NOT deliver or approve meals, connect to live government feeds, submit complaints, give legal determinations, dispatch emergency responders, or guarantee outcomes.',
    offlineBanner:
      'You are offline. Static rules, checklists, and your local continuity logbook remain available on this device. External official links require internet access.',
    loadingTitle: 'Loading meal continuity monitor',
    loadingMessage: 'Preparing jurisdiction rules and source freshness metadata...',
    errorTitle: 'Unable to load meal continuity monitor',
    errorMessage:
      'A local rendering error prevented loading this workflow. Retry or check your browser settings.',
    tabsLabel: 'Mid-day meal continuity monitor sections',
    tabs: {
      monitor: '1. Authority Monitor',
      evidence: '2. Evidence & Stages',
      logbook: '3. Local Continuity Log',
      sources: '4. Sources & Corrections',
      escalation: '5. Safe Escalation',
    },
    storage: {
      local: 'Browser localStorage (consent active)',
      memory: 'Session memory only (cleared on reload)',
      consentTitle: 'Local Privacy & Storage Control',
      consentDesc:
        'By default, entries stay in temporary session memory only. Enable local browser saving only on a trusted personal device. Civic Help Setu never uploads your entries.',
      enablePersist: 'Save locally on this device',
      disablePersist: 'Use memory only (clear saved copy)',
      clearAll: 'Delete all local data',
    },
    monitor: {
      heading: 'Guided Jurisdiction & Continuity Mapper',
      intro:
        'Select your school and governance details to map all four authority tiers, rule versions, kitchen-model responsibility splits, and transparent data-quality notices.',
      stateLabel: 'State / Union Territory',
      schoolTypeLabel: 'School eligibility type',
      kitchenModelLabel: 'Kitchen delivery model',
      localBodyLabel: 'Local body type',
      areaContextLabel: 'Geography / special context',
      domainLabel: 'Monitoring domain',
      categoryLabel: 'Specific issue category',
      durationLabel: 'Meal interruption duration',
      acuteSafetyLabel:
        'Is there an immediate safety or medical risk (suspected food poisoning, contamination causing illness, gas/fire hazard, or child in distress)?',
      emergencyHeading: 'Emergency — Do NOT rely on this web guide',
      emergencyBody:
        'Civic Help Setu is NOT an emergency dispatch system. For immediate medical or safety danger, call official emergency services directly: 112 (Emergency), 108 (Ambulance), 1098 (Childline).',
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
      recommendedHeading: 'Recommended for selected issue',
      additionalHeading: 'Additional supporting checks',
      stagesHeading: 'Process Stages (School Check to External Oversight)',
      statusesHeading: 'What Logbook Statuses Mean (and Do Not Mean)',
      draftHeading: 'Generate a Privacy-Safe Written Draft (Local Only)',
      draftTypeLabel: 'Draft type',
      draftSchoolLabel: 'Public school code / Ward / Block (no student names)',
      draftSummaryLabel: 'Factual observation summary (auto-redacts PII)',
      copyDraft: 'Copy Draft',
      copied: 'Draft copied to clipboard.',
      copyFailed: 'Copy unavailable — select and copy text manually.',
      redactionWarning: 'Sensitive pattern(s) automatically redacted:',
    },
    logbook: {
      heading: 'Local Continuity & Quality Logbook',
      intro:
        'Keep a private, non-identifying record of missed meal days, quality checks, or centralized kitchen delays. Never enter student names, roll numbers, Aadhaar, or phone numbers.',
      emptyTitle: 'No continuity observations saved yet',
      emptyMessage:
        'Add a school-level continuity or meal-quality observation above, or load clearly marked illustrative examples to explore the layout.',
      loadSample: 'Load Illustrative Examples',
      exportCsv: 'Export Safe CSV',
      exportJson: 'Export Safe JSON',
      addTitle: 'Add Continuity / Quality Observation',
      saveEntry: 'Save to Local Logbook',
      deleteEntry: 'Delete',
    },
    sources: {
      heading: 'Source Freshness Audit & Correction Reporting',
      intro:
        'Review every official reference URL, authority, geography scope, rule version, last-verified date, and transparent data-quality flag. Sources older than 180 days are automatically flagged outdated.',
      filterTierLabel: 'Filter by tier',
      filterQualityLabel: 'Filter by data quality',
      searchLabel: 'Search sources',
      correctionHeading: 'Prepare a Source Correction Draft (Local Only)',
      correctionIntro:
        'Spotted a broken link, outdated circular, or wrong state authority? Generate a sanitized local correction draft to review and share in the project issue tracker. Drafts never auto-modify catalog data.',
      submitCorrection: 'Save Correction Draft',
    },
    escalation: {
      heading: 'Safe Escalation Options & Scope Boundaries',
      intro:
        'Start at the school/SMC and block levels when safe to do so, keep dated acknowledgments, and escalate through official public channels if interruptions persist.',
      scopeHeading: 'What Civic Help Setu Does NOT Do',
      privacyHeading: 'Data Minimization & Child-Safety Rules',
    },
  },
  hi: {
    skipLink: 'मुख्य मॉनिटर वर्कफ़्लो पर जाएँ',
    eyebrow: 'विद्यालय पोषण एवं निरंतरता मार्गदर्शिका',
    title: 'सरकारी विद्यालय मध्याह्न भोजन गुणवत्ता एवं सेवा निरंतरता मॉनिटर',
    subtitle:
      'सही केंद्र, राज्य, जिला और स्थानीय निकाय प्राधिकरण की पहचान करें, स्रोत की ताज़गी जाँचें, गोपनीयता-सुरक्षित दस्तावेज़ तैयार करें, स्थानीय लॉग रखें और सुरक्षित एस्केलेशन विकल्प जानें।',
    badgeText: 'केवल सूचना सहायता · ₹0 शुल्क',
    printCompact: 'संक्षिप्त प्रिंट दृश्य',
    printExit: 'प्रिंट दृश्य बंद करें',
    printBtn: 'प्रिंट / PDF सहेजें',
    disclaimerBanner:
      'दायरा सूचना: सिविक हेल्प सेतु केवल एक स्वतंत्र सूचना और नेविगेशन सहायता उपकरण है। यह भोजन वितरित या स्वीकृत नहीं करता, लाइव सरकारी फ़ीड से नहीं जुड़ता, शिकायत दर्ज नहीं करता, कानूनी निर्णय नहीं देता, आपातकालीन सहायता नहीं भेजता और किसी परिणाम की गारंटी नहीं देता।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। स्थिर नियम, चेकलिस्ट और आपकी स्थानीय लॉगबुक इस डिवाइस पर काम करती रहेंगी। बाहरी आधिकारिक लिंक के लिए इंटरनेट आवश्यक है।',
    loadingTitle: 'मध्याह्न भोजन निरंतरता मॉनिटर लोड हो रहा है',
    loadingMessage: 'क्षेत्राधिकार नियम और स्रोत सत्यापन जानकारी तैयार की जा रही है...',
    errorTitle: 'मॉनिटर लोड करने में असमर्थ',
    errorMessage:
      'एक स्थानीय रेंडरिंग त्रुटि के कारण यह वर्कफ़्लो लोड नहीं हो सका। पुनः प्रयास करें।',
    tabsLabel: 'मध्याह्न भोजन निरंतरता मॉनिटर अनुभाग',
    tabs: {
      monitor: '1. प्राधिकरण मॉनिटर',
      evidence: '2. साक्ष्य व चरण',
      logbook: '3. स्थानीय निरंतरता लॉग',
      sources: '4. स्रोत व सुधार',
      escalation: '5. सुरक्षित एस्केलेशन',
    },
    storage: {
      local: 'ब्राउज़र localStorage (सहमति सक्रिय)',
      memory: 'केवल सत्र मेमोरी (रीलोड पर साफ़)',
      consentTitle: 'स्थानीय गोपनीयता एवं संग्रहण नियंत्रण',
      consentDesc:
        'डिफ़ॉल्ट रूप से आपकी प्रविष्टियाँ केवल अस्थायी सत्र मेमोरी में रहती हैं। विश्वसनीय निजी डिवाइस पर ही स्थानीय सहेजना सक्रिय करें।',
      enablePersist: 'इस डिवाइस पर स्थानीय सहेजें',
      disablePersist: 'केवल मेमोरी उपयोग करें (सहेजी प्रति साफ़ करें)',
      clearAll: 'सभी स्थानीय डेटा हटाएँ',
    },
    monitor: {
      heading: 'निर्देशित क्षेत्राधिकार एवं निरंतरता मैपर',
      intro:
        'चारों प्राधिकरण स्तरों, नियम संस्करणों, रसोई मॉडल की जिम्मेदारी और डेटा-गुणवत्ता सूचनाओं को देखने के लिए अपने विद्यालय का विवरण चुनें।',
      stateLabel: 'राज्य / केंद्र शासित प्रदेश',
      schoolTypeLabel: 'विद्यालय पात्रता प्रकार',
      kitchenModelLabel: 'रसोई वितरण मॉडल',
      localBodyLabel: 'स्थानीय निकाय प्रकार',
      areaContextLabel: 'भौगोलिक / विशेष संदर्भ',
      domainLabel: 'निगरानी क्षेत्र',
      categoryLabel: 'विशिष्ट समस्या श्रेणी',
      durationLabel: 'भोजन बाधा की अवधि',
      acuteSafetyLabel:
        'क्या तत्काल सुरक्षा या चिकित्सकीय जोखिम है (संभावित फूड पॉइज़निंग, गैस/आग खतरा या बच्चा संकट में)?',
      emergencyHeading: 'आपातकाल — इस वेब गाइड पर निर्भर न रहें',
      emergencyBody:
        'सिविक हेल्प सेतु आपातकालीन डिस्पैच प्रणाली नहीं है। तत्काल खतरे में सीधे कॉल करें: 112 (आपातकाल), 108 (एम्बुलेंस), 1098 (चाइल्डलाइन)।',
      authorityChainHeading: '4-स्तरीय प्राधिकरण श्रृंखला',
      dataNoticesHeading: 'पारदर्शी डेटा-गुणवत्ता व ताज़गी सूचनाएँ',
      metaRule: 'नियम संस्करण',
      metaVerified: 'अंतिम सत्यापन',
      metaGeography: 'क्षेत्र',
      metaSource: 'आधिकारिक स्रोत',
    },
    evidence: {
      heading: 'साक्ष्य तैयारी, प्रक्रिया चरण और ड्राफ़्ट पत्र',
      checklistHeading: 'गोपनीयता-सुरक्षित साक्ष्य एवं दस्तावेज़ सूची',
      recommendedHeading: 'चयनित समस्या हेतु अनुशंसित',
      additionalHeading: 'अतिरिक्त सहायक जाँचें',
      stagesHeading: 'प्रक्रिया चरण (विद्यालय जाँच से बाहरी निगरानी तक)',
      statusesHeading: 'लॉगबुक स्थितियों का अर्थ (और क्या अर्थ नहीं है)',
      draftHeading: 'गोपनीयता-सुरक्षित लिखित ड्राफ़्ट बनाएँ (केवल स्थानीय)',
      draftTypeLabel: 'ड्राफ़्ट प्रकार',
      draftSchoolLabel: 'सार्वजनिक स्कूल कोड / वार्ड / ब्लॉक (छात्र नाम नहीं)',
      draftSummaryLabel: 'तथ्यात्मक अवलोकन सारांश (PII स्वतः हटाता है)',
      copyDraft: 'ड्राफ़्ट कॉपी करें',
      copied: 'ड्राफ़्ट क्लिपबोर्ड पर कॉपी हो गया।',
      copyFailed: 'कॉपी उपलब्ध नहीं — पाठ को मैन्युअल रूप से कॉपी करें।',
      redactionWarning: 'संवेदनशील पैटर्न स्वतः हटाए गए:',
    },
    logbook: {
      heading: 'स्थानीय निरंतरता एवं गुणवत्ता लॉगबुक',
      intro:
        'छूटे भोजन दिनों, गुणवत्ता जाँच या केंद्रीकृत रसोई देरी का निजी, गैर-पहचान वाला रिकॉर्ड रखें। छात्र का नाम, रोल नंबर, आधार या फोन नंबर कभी न लिखें।',
      emptyTitle: 'अभी कोई अवलोकन सहेजा नहीं गया है',
      emptyMessage:
        'ऊपर एक विद्यालय-स्तरीय अवलोकन जोड़ें, या लेआउट देखने के लिए काल्पनिक उदाहरण लोड करें।',
      loadSample: 'उदाहरण प्रविष्टियाँ लोड करें',
      exportCsv: 'सुरक्षित CSV निर्यात',
      exportJson: 'सुरक्षित JSON निर्यात',
      addTitle: 'निरंतरता / गुणवत्ता अवलोकन जोड़ें',
      saveEntry: 'स्थानीय लॉगबुक में सहेजें',
      deleteEntry: 'हटाएँ',
    },
    sources: {
      heading: 'स्रोत ताज़गी ऑडिट एवं सुधार रिपोर्टिंग',
      intro:
        'हर आधिकारिक URL, प्राधिकरण, क्षेत्र, नियम संस्करण, अंतिम सत्यापन तिथि और डेटा-गुणवत्ता स्थिति की जाँच करें। 180 दिन से पुराने स्रोत स्वतः पुराने चिह्नित होते हैं।',
      filterTierLabel: 'स्तर अनुसार फ़िल्टर',
      filterQualityLabel: 'डेटा गुणवत्ता अनुसार फ़िल्टर',
      searchLabel: 'स्रोत खोजें',
      correctionHeading: 'स्रोत सुधार ड्राफ़्ट तैयार करें (केवल स्थानीय)',
      correctionIntro:
        'कोई टूटा लिंक, पुराना परिपत्र या गलत प्राधिकरण दिखा? समीक्षा के लिए स्थानीय सुधार ड्राफ़्ट तैयार करें। यह कैटलॉग को स्वतः नहीं बदलता।',
      submitCorrection: 'सुधार ड्राफ़्ट सहेजें',
    },
    escalation: {
      heading: 'सुरक्षित एस्केलेशन विकल्प और दायरा सीमाएँ',
      intro:
        'सुरक्षित हो तो विद्यालय/SMC व ब्लॉक स्तर से शुरुआत करें, तिथि-युक्त पावती रखें और समस्या बनी रहने पर आधिकारिक पोर्टल से एस्केलेट करें।',
      scopeHeading: 'सिविक हेल्प सेतु क्या नहीं करता',
      privacyHeading: 'डेटा न्यूनीकरण और बाल-सुरक्षा नियम',
    },
  },
});
