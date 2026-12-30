/**
 * @file translations.js
 * @description Bilingual UI copy (English & Hindi) for Public Health Scheme
 * Claim Rejection and Hospital Empanelment Dispute (#6934).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
]);

const COPY = Object.freeze({
  en: {
    eyebrow: 'Independent Informational Guide',
    title: 'Public Health Scheme Claim Rejection & Hospital Empanelment Dispute',
    subtitle:
      'Jurisdiction-aware guide to identify the right central, state, district, or local health authority, interpret rejection or empanelment status, prepare documents safely, and follow official escalation steps.',
    offlineBanner:
      'You are offline. Saved guidance, checklist progress, and your local follow-up log stay available on this device. External official links require internet access.',
    clearLocalBtn: 'Clear Local Device Data',
    clearConfirmed: 'All locally saved notes and checklist progress on this device have been cleared.',
    storageNote: 'Local device storage only — nothing entered here is submitted to any government agency.',
    referenceDateLabel: 'Freshness check reference date',
    tabs: {
      route: '1. Find Authority',
      status: '2. Status Explainer',
      checklist: '3. Docs & Draft',
      followup: '4. Local Log',
      escalation: '5. Escalation Ladder',
      sources: '6. Official Sources',
      correction: '7. Report Gap',
      glossary: '8. Glossary',
    },
    routeHeading: 'Central, State, District & Local-Body Jurisdiction Finder',
    stateLabel: 'State / Union Territory',
    schemeLabel: 'Public Health Scheme',
    disputeLabel: 'Dispute Type',
    contextLabel: 'Care / Facility Context',
    emergencyLabel: 'Active medical emergency or urgent stabilization needed right now',
    writtenLabel: 'I already have a dated written rejection, query memo, or portal screenshot',
    applyBtn: 'Update Authority Route',
    primaryAuthorityLabel: 'Recommended Primary Authority',
    levelLabels: {
      central: 'Central Level',
      state: 'State / UT Level',
      district: 'District Level',
      local_body: 'Local Body Level',
      quasi_judicial: 'Consumer / Legal Aid',
      hospital_desk: 'Hospital Desk',
    },
  },
  hi: {
    eyebrow: 'स्वतंत्र सूचनात्मक मार्गदर्शिका',
    title: 'सार्वजनिक स्वास्थ्य योजना दावा अस्वीकृति और अस्पताल पैनल विवाद',
    subtitle:
      'सही केंद्रीय, राज्य, जिला या स्थानीय स्वास्थ्य प्राधिकरण की पहचान करें, अस्वीकृति/पैनल स्थिति समझें, दस्तावेज़ सुरक्षित रूप से तैयार करें और आधिकारिक अपील चरण जानें।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। सहेजी गई मार्गदर्शिका, चेकलिस्ट और स्थानीय फ़ॉलो-अप लॉग इस डिवाइस पर उपलब्ध रहते हैं। बाहरी आधिकारिक लिंक के लिए इंटरनेट आवश्यक है।',
    clearLocalBtn: 'स्थानीय डिवाइस डेटा साफ़ करें',
    clearConfirmed: 'इस डिवाइस पर सहेजे गए सभी स्थानीय नोट्स और चेकलिस्ट डेटा साफ़ कर दिए गए हैं।',
    storageNote: 'केवल इस डिवाइस पर सहेजा जाता है — यहाँ दर्ज की गई जानकारी किसी भी सरकारी पोर्टल पर नहीं भेजी जाती।',
    referenceDateLabel: 'स्रोत ताज़गी जाँच तिथि',
    tabs: {
      route: '1. प्राधिकरण खोजें',
      status: '2. स्थिति समझें',
      checklist: '3. दस्तावेज़ व ड्राफ़्ट',
      followup: '4. स्थानीय लॉग',
      escalation: '5. अपील क्रम',
      sources: '6. आधिकारिक स्रोत',
      correction: '7. त्रुटि रिपोर्ट',
      glossary: '8. शब्दावली',
    },
    routeHeading: 'केंद्रीय, राज्य, जिला और स्थानीय निकाय क्षेत्राधिकार मार्गदर्शक',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    schemeLabel: 'सार्वजनिक स्वास्थ्य योजना',
    disputeLabel: 'विवाद का प्रकार',
    contextLabel: 'अस्पताल / सेवा संदर्भ',
    emergencyLabel: 'क्या अभी तत्काल चिकित्सा आपातकाल (Emergency) है?',
    writtenLabel: 'मेरे पास दिनांकित लिखित अस्वीकृति, क्वेरी मेमो या पोर्टल स्क्रीनशॉट है',
    applyBtn: 'प्राधिकरण मार्ग अपडेट करें',
    primaryAuthorityLabel: 'अनुशंसित मुख्य प्राधिकरण',
    levelLabels: {
      central: 'केंद्रीय स्तर',
      state: 'राज्य / UT स्तर',
      district: 'जिला स्तर',
      local_body: 'स्थानीय निकाय स्तर',
      quasi_judicial: 'उपभोक्ता / विधिक सहायता',
      hospital_desk: 'अस्पताल हेल्पडेस्क',
    },
  },
});

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
