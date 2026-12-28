/**
 * @file translations.js
 * @description Plain-language English and Hindi copy plus glossary terms for
 * the Public E-Waste Producer Take-Back Obligation and Authorized Collection
 * Route Navigator (#6478).
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]);

const COPY = {
  en: {
    eyebrow: 'E-Waste & EPR Citizen Guide',
    title: 'Public E-Waste Producer Take-Back Obligation and Authorized Collection Route Navigator',
    subtitle:
      'Plain-language guidance for households, institutions, and bulk consumers to find authorized e-waste channels, understand producer take-back obligations, check official registration references, prepare handover receipts, and draft local reports for misleading claims.',
    disclaimerTitle: 'Important scope notice',
    disclaimerBody:
      'Civic Help Setu is an independent civic-information guide. This tool is NOT a government submission portal, does NOT verify live CPCB/SPCB authorization numbers, and does NOT submit complaints or eligibility claims on your behalf. All sample route entries are clearly labeled fictional demonstrations.',
    tabs: {
      navigator: 'Authority & Take-Back Guide',
      routes: 'Collection Routes',
      receipt: 'Registration & Receipt Guide',
      report: 'Report Misleading Claim',
      sources: 'Official Sources',
      glossary: 'Glossary',
    },
    languageLabel: 'Language',
    asOfLabel: 'Verified as of',
    dataHealthTitle: 'Route Data Health',
    resetFilters: 'Reset filters',
    printSummary: 'Print local summary',
    noRoutesTitle: 'No matching collection route entries',
    noRoutesMessage:
      'No sample entries match the selected filters. Reset filters or consult the official CPCB / State PCB portals directly.',
  },
  hi: {
    eyebrow: 'ई-कचरा एवं EPR नागरिक मार्गदर्शिका',
    title: 'सार्वजनिक ई-कचरा उत्पादक टेक-बैक दायित्व और अधिकृत संग्रह मार्ग नेविगेटर',
    subtitle:
      'घरों, संस्थानों और बल्क उपभोक्ताओं के लिए अधिकृत ई-कचरा चैनल पहचानने, उत्पादक टेक-बैक दायित्व समझने, पंजीकरण संदर्भ जांचने, हैंडओवर रसीद तैयार करने और भ्रामक दावों की स्थानीय रिपोर्ट बनाने हेतु सरल मार्गदर्शिका।',
    disclaimerTitle: 'महत्वपूर्ण कार्यक्षेत्र सूचना',
    disclaimerBody:
      'Civic Help Setu एक स्वतंत्र नागरिक सूचना मार्गदर्शिका है। यह कोई सरकारी आवेदन पोर्टल नहीं है, लाइव CPCB/SPCB पंजीकरण सत्यापित नहीं करता है और आपकी ओर से कोई शिकायत जमा नहीं करता है। सभी नमूना प्रविष्टियां स्पष्ट रूप से काल्पनिक उदाहरण हैं।',
    tabs: {
      navigator: 'प्राधिकरण व टेक-बैक गाइड',
      routes: 'संग्रह मार्ग',
      receipt: 'पंजीकरण व रसीद गाइड',
      report: 'भ्रामक दावा रिपोर्ट',
      sources: 'आधिकारिक स्रोत',
      glossary: 'शब्दावली',
    },
    languageLabel: 'भाषा',
    asOfLabel: 'सत्यापन तिथि',
    dataHealthTitle: 'डेटा स्वास्थ्य सारांश',
    resetFilters: 'फ़िल्टर रीसेट करें',
    printSummary: 'स्थानीय सारांश प्रिंट करें',
    noRoutesTitle: 'कोई मेल खाने वाला संग्रह मार्ग नहीं मिला',
    noRoutesMessage:
      'चयनित फ़िल्टर से कोई नमूना प्रविष्टि मेल नहीं खाती। फ़िल्टर रीसेट करें या सीधे आधिकारिक CPCB / राज्य PCB पोर्टल देखें।',
  },
};

export function getCopy(locale = 'en') {
  return COPY[locale] || COPY.en;
}

export const EWASTE_GLOSSARY = Object.freeze([
  {
    term: 'EPR (Extended Producer Responsibility)',
    meaning:
      'Legal responsibility of producers (brands, manufacturers, importers) to ensure environmentally sound recycling of end-of-life Schedule-I electronics via digital certificates on the CPCB EPR portal.',
  },
  {
    term: 'EEE (Electrical and Electronic Equipment)',
    meaning:
      'Covered devices listed under Schedule-I of the E-Waste (Management) Rules, 2022, including IT/telecom equipment, consumer electronics, and appliances.',
  },
  {
    term: 'Bulk Consumer',
    meaning:
      'Large users such as government departments, PSUs, banks, educational institutions, hospitals, and enterprises. Bulk consumers do NOT need to register on the CPCB EPR portal, but must hand over e-waste only to authorized channels and keep records.',
  },
  {
    term: 'CPCB & SPCB / PCC',
    meaning:
      'Central Pollution Control Board (national EPR registry & rules) and State Pollution Control Boards / Pollution Control Committees (state/UT consent-to-operate lists and local inspections).',
  },
  {
    term: 'CTO (Consent to Operate)',
    meaning:
      'State PCB/PCC operational permission required for recycling/dismantling facilities. An old directory listing does not prove a facility still holds active CTO.',
  },
  {
    term: 'Authorized Recycler vs. Refurbisher',
    meaning:
      'Refurbishers extend usable life of electronics before disposal; recyclers dismantle and recover materials safely. Both must register on the CPCB EPR portal.',
  },
  {
    term: 'Handover Receipt / Manifest',
    meaning:
      'Written or digital acknowledgement noting the receiving entity name, device category, quantity or approximate weight, and handover date.',
  },
  {
    term: 'Environmental Compensation (EC)',
    meaning:
      'Financial penalty levied under CPCB guidelines for non-compliance, unregistered operation, or false EPR/recycling claims.',
  },
]);
