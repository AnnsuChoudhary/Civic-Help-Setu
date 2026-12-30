/**
 * @file translations.js
 * @description Plain-language English ('en') and Hindi ('hi') UI copy for
 * Issue #6939: Competitive Examination Accommodation and Disability Support Navigator.
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]);

export const UI_COPY = Object.freeze({
  en: {
    skipLink: 'Skip to navigator workspace',
    eyebrow: 'Civic Navigation Aid • RPwD Act 2016',
    title: 'Competitive Examination Accommodation and Disability Support Navigator',
    subtitle:
      'Identify the right central, state, district, or local-body authority, prepare non-medical documents, check official source freshness, and plan safe escalations — without submitting personal or medical data.',
    ruleVersionPrefix: 'Rule version:',
    compactPrint: 'Print / Compact view',
    normalView: 'Standard view',
    offlineBannerTitle: 'You are currently offline',
    offlineBannerBody:
      'Bundled guidance, checklists, and your local preparation tracker remain usable on this device. External government portal links need an internet connection.',
    loadingTitle: 'Loading accommodation navigator',
    loadingMessage: 'Preparing jurisdiction rules and official source metadata...',
    errorTitle: 'Could not load accommodation catalog',
    errorMessage:
      'The navigation catalog could not be initialized. You can retry loading or use your official exam notification directly.',
    tabs: {
      pathway: '1. Pathway Finder',
      documents: '2. Documents & Stages',
      sources: '3. Official Sources',
      tracker: '4. Local Prep & Corrections',
      escalation: '5. Escalation & Glossary',
    },
    trackerTitle: 'Privacy-Safe Local Preparation Tracker',
    trackerSubtitle:
      'Stored strictly in this browser (never uploaded). Use masked labels only — never enter Aadhaar, PAN, UDID numbers, roll numbers, phone numbers, emails, or clinical diagnoses.',
    correctionTitle: 'Source Correction Report Draft (Not Transmitted)',
    correctionSubtitle:
      'Flag broken URLs, wrong authorities, newer circulars, or conflicting notices. Sensitive data is stripped automatically and nothing is sent automatically.',
    emptyTrackerTitle: 'No preparation items saved yet',
    emptyTrackerMessage:
      'Add a masked reminder above or load illustrative sample entries to explore the workflow.',
    emptySourcesTitle: 'No matching official sources',
    emptySourcesMessage:
      'Try clearing the search query or switching the governance tier and freshness filters.',
    loadSamples: 'Load illustrative samples',
    clearTracker: 'Clear local tracker',
    exportCsv: 'Export CSV (safe)',
    exportJson: 'Export JSON',
    downloadSummary: 'Copy/Download Summary',
    storageBadgeLocal: 'Storage: browser localStorage only',
    storageBadgeMemory: 'Storage: session memory fallback',
  },
  hi: {
    skipLink: 'नेविगेटर कार्यक्षेत्र पर जाएँ',
    eyebrow: 'नागरिक मार्गदर्शन सहायता • आरपीडब्ल्यूडी अधिनियम 2016',
    title: 'प्रतियोगी परीक्षा सुविधा एवं दिव्यांगता सहायता नेविगेटर',
    subtitle:
      'सही केंद्र, राज्य, जिला या स्थानीय निकाय प्राधिकरण पहचानें, दस्तावेज़ तैयार करें, आधिकारिक स्रोत की ताज़गी जाँचें और सुरक्षित अपील विकल्प देखें — बिना कोई निजी या चिकित्सा डेटा साझा किए।',
    ruleVersionPrefix: 'नियम संस्करण:',
    compactPrint: 'प्रिंट / संक्षिप्त दृश्य',
    normalView: 'सामान्य दृश्य',
    offlineBannerTitle: 'आप अभी ऑफ़लाइन हैं',
    offlineBannerBody:
      'इस डिवाइस पर मार्गदर्शिका, चेकलिस्ट और आपकी स्थानीय तैयारी सूची उपलब्ध रहती है। बाहरी सरकारी लिंक खोलने के लिए इंटरनेट आवश्यक है।',
    loadingTitle: 'सुविधा नेविगेटर लोड हो रहा है',
    loadingMessage: 'क्षेत्राधिकार नियम और आधिकारिक स्रोत विवरण तैयार किए जा रहे हैं...',
    errorTitle: 'सुविधा सूची लोड नहीं हो सकी',
    errorMessage:
      'मार्गदर्शिका डेटा प्रारंभ नहीं हो सका। पुनः प्रयास करें या सीधे अपनी आधिकारिक परीक्षा सूचना देखें।',
    tabs: {
      pathway: '1. प्राधिकरण मार्गदर्शिका',
      documents: '2. दस्तावेज़ और चरण',
      sources: '3. आधिकारिक स्रोत',
      tracker: '4. स्थानीय तैयारी व सुधार',
      escalation: '5. शिकायत व शब्दावली',
    },
    trackerTitle: 'गोपनीयता-सुरक्षित स्थानीय तैयारी ट्रैकर',
    trackerSubtitle:
      'केवल इस ब्राउज़र में सहेजा जाता है (कहीं नहीं भेजा जाता)। केवल छिपे हुए (मास्क्ड) नाम लिखें — आधार, पैन, यूडीआईडी, रोल नंबर, फ़ोन, ईमेल या चिकित्सा निदान न लिखें।',
    correctionTitle: 'स्रोत सुधार ड्राफ्ट (कहीं नहीं भेजा जाएगा)',
    correctionSubtitle:
      'टूटे लिंक, गलत प्राधिकरण, नए परिपत्र या परस्पर विरोधी जानकारी की रिपोर्ट के लिए सुरक्षित ड्राफ्ट तैयार करें।',
    emptyTrackerTitle: 'अभी कोई तैयारी प्रविष्टि सहेजी नहीं गई है',
    emptyTrackerMessage:
      'ऊपर से एक मास्क्ड रिमाइंडर जोड़ें या कार्यप्रवाह समझने के लिए उदाहरण प्रविष्टियाँ लोड करें।',
    emptySourcesTitle: 'कोई मेल खाने वाला आधिकारिक स्रोत नहीं मिला',
    emptySourcesMessage:
      'खोज शब्द साफ़ करें या स्तर और ताज़गी फ़िल्टर बदलें।',
    loadSamples: 'उदाहरण प्रविष्टियाँ लोड करें',
    clearTracker: 'स्थानीय डेटा साफ़ करें',
    exportCsv: 'सुरक्षित CSV निर्यात',
    exportJson: 'JSON निर्यात',
    downloadSummary: 'सारांश डाउनलोड करें',
    storageBadgeLocal: 'स्टोरेज: केवल ब्राउज़र localStorage',
    storageBadgeMemory: 'स्टोरेज: सत्र मेमोरी (फ़ॉलबैक)',
  },
});
