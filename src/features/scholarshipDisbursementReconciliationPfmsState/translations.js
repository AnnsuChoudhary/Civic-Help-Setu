/**
 * @file translations.js
 * @description Bilingual UI copy (English & Hindi) for Issue #6938.
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

export const UI_COPY = Object.freeze({
  en: {
    pageTitle: 'Scholarship Disbursement Reconciliation (PFMS & State Portals)',
    pageSubtitle:
      'Guided civic workflow to compare PFMS and State Portal status, identify the right Central / State / District / Local authority, prepare masked records, and find safe escalation options.',
    skipLink: 'Skip to reconciliation workspace',
    offlineBanner:
      'You are currently offline. Saved local notes remain available on this device, but official PFMS and State portal links require internet access.',
    loadingTitle: 'Loading scholarship reconciliation guide',
    loadingMessage: 'Preparing sourced portal rules and jurisdiction guidance...',
    errorTitle: 'Could not load reconciliation catalog',
    errorMessage:
      'A temporary problem interrupted loading the local guide metadata. Retry to restore the offline-ready workflow.',
    compactLabel: 'Compact print view',
    ruleVersionPrefix: 'Rule version:',
    tabs: {
      pathway: '1. Pathway & Authority',
      documents: '2. Checklist & Stages',
      statuses: '3. Status Comparator',
      sources: '4. Official Sources',
      register: '5. Local Register & Corrections',
      escalation: '6. Escalation & Safety',
    },
  },
  hi: {
    pageTitle: 'छात्रवृत्ति भुगतान मिलान (PFMS और राज्य पोर्टल)',
    pageSubtitle:
      'PFMS और राज्य पोर्टल की स्थिति की तुलना करने, सही केंद्र/राज्य/ज़िला/स्थानीय अधिकारी की पहचान करने, सुरक्षित दस्तावेज़ तैयार करने और शिकायत विकल्प खोजने के लिए नागरिक मार्गदर्शिका।',
    skipLink: 'सीधे मिलान कार्यक्षेत्र पर जाएँ',
    offlineBanner:
      'आप अभी ऑफ़लाइन हैं। इस डिवाइस पर सहेजे गए स्थानीय नोट उपलब्ध हैं, लेकिन आधिकारिक PFMS और राज्य पोर्टल लिंक खोलने के लिए इंटरनेट आवश्यक है।',
    loadingTitle: 'छात्रवृत्ति मिलान मार्गदर्शिका लोड हो रही है',
    loadingMessage: 'स्रोत-आधारित पोर्टल नियम और क्षेत्राधिकार जानकारी तैयार की जा रही है...',
    errorTitle: 'मिलान कैटलॉग लोड नहीं हो सका',
    errorMessage:
      'स्थानीय मार्गदर्शिका लोड करते समय अस्थायी समस्या आई। कृपया पुनः प्रयास करें।',
    compactLabel: 'संक्षिप्त प्रिंट दृश्य',
    ruleVersionPrefix: 'नियम संस्करण:',
    tabs: {
      pathway: '1. मार्ग और प्राधिकरण',
      documents: '2. चेकलिस्ट और चरण',
      statuses: '3. स्थिति तुलना',
      sources: '4. आधिकारिक स्रोत',
      register: '5. स्थानीय रजिस्टर व सुधार',
      escalation: '6. शिकायत और सुरक्षा',
    },
  },
});
