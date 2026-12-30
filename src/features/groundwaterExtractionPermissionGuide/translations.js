/**
 * @file translations.js
 * @description Plain-language bilingual UI strings (`en`, `hi`) and glossary
 * for the Groundwater Extraction Permission and Borewell Compliance Guide (#7282).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
]);

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'CGWA (Central Ground Water Authority)',
    definition:
      'Statutory body constituted under the Environment (Protection) Act, 1986 that regulates groundwater extraction through NOC guidelines in States/UTs without their own active groundwater authority.',
  },
  {
    term: 'CGWB (Central Ground Water Board)',
    definition:
      'National scientific agency under the Ministry of Jal Shakti responsible for monitoring, exploring, and publishing periodic Dynamic Ground Water Resources Assessments.',
  },
  {
    term: 'SGWA (State Ground Water Authority / Department)',
    definition:
      'State-level regulator created under a State Groundwater Act or administrative order (for example KGWA in Karnataka, UPGWD in Uttar Pradesh, HWRA in Haryana, PWRDA in Punjab). Stricter State rules prevail over central baselines.',
  },
  {
    term: 'NOC (No Objection Certificate)',
    definition:
      'Written permission from CGWA or the relevant State authority allowing specified groundwater extraction subject to conditions (validity window, flow meter, RWH, fees, and reporting).',
  },
  {
    term: 'Assessment Unit & Stage of Extraction',
    definition:
      'Blocks, taluks, mandals, firkas, or tehsils classified jointly by CGWB and State departments as Safe, Semi-Critical, Critical, Over-Exploited, or Saline based on recharge vs extraction.',
  },
  {
    term: 'IN-GRES & India-WRIS',
    definition:
      'Official national web platforms used to publish Dynamic Ground Water Resource assessments (IN-GRES) and GIS water layers (India-WRIS). They are reference maps — verify exact boundaries with local authorities.',
  },
  {
    term: 'Bhu-Neer Portal',
    definition:
      'CGWA online portal (`cgwa-bhuneer.mowr.gov.in`) for NOC applications, eligibility/fee calculators, query handling, and QR-enabled digital NOCs in CGWA-regulated States/UTs.',
  },
  {
    term: 'KLD / Cum/day (Cubic metres per day)',
    definition:
      'Daily groundwater extraction volume unit. 1 cubic metre (Cum) = 1 kilolitre (KL) = 1,000 litres. Thresholds like 5 Cum/day or 10 Cum/day determine specific exemption checks.',
  },
  {
    term: 'Flow Meter, Telemetry & Piezometer',
    definition:
      'Compliance instruments mandated on specified non-exempt borewells: digital flow meters record extraction volume, telemetry transmits readings, and piezometers monitor groundwater levels.',
  },
  {
    term: 'RWH (Rainwater Harvesting) & Artificial Recharge',
    definition:
      'Rooftop or plot-level structures required by many NOC conditions and municipal building bye-laws to replenish groundwater.',
  },
  {
    term: 'Environmental Compensation (EC)',
    definition:
      'Statutory penalty/compensation framework imposed for illegal, unpermitted, or post-expiry groundwater extraction. Exact calculation must be checked in the active official order.',
  },
  {
    term: 'Deemed Extension (CGWA Clause 11.0(i))',
    definition:
      'In CGWA-regulated areas only, if a complete renewal application is filed at least 90 days before expiry with required compliance reports, guidelines provide for temporary continuation pending decision. Does not excuse late or incomplete filings.',
  },
  {
    term: 'BharatKosh',
    definition:
      'Government of India non-tax receipt payment portal (`bharatkosh.gov.in`) used for central CGWA processing fees and abstraction charges. State authorities use separate state treasuries/portals.',
  },
  {
    term: 'Water Audit',
    definition:
      'Structured review of groundwater drawal, reuse, losses, and conservation required by CGWA 2023 amendment S.O. 1509(E) for designated commercial/high-volume extractors.',
  },
  {
    term: 'NGT (National Green Tribunal)',
    definition:
      'Specialized environmental tribunal under the NGT Act, 2010 handling substantial environmental disputes including unauthorized groundwater depletion and non-enforcement.',
  },
]);

export const COPY = Object.freeze({
  en: {
    eyebrow: 'Civic Water Rights & Compliance',
    badge: 'Informational Guide',
    title: 'Groundwater Extraction Permission and Borewell Compliance Guide',
    subtitle:
      'Identify the likely groundwater authority in your state, review permission/registration rules and cautious exemption notes, check source verification dates, and prepare privacy-safe complaints for suspected illegal extraction.',
    safeguardBanner:
      'Independent informational platform: Civic Help Setu is not affiliated with CGWA, CGWB, any State Ground Water Authority, or the NGT. Nothing entered here is submitted to a government portal, no legal outcomes are guaranteed, and all notes stay locally in your browser.',
    offlineBanner:
      'Offline mode detected: Static catalog rules and locally saved notes remain available. Always re-verify active portal notices and deadlines once online.',
    emergencyBanner:
      'Immediate safety or acute contamination hazard: Do not approach an uncovered borewell or inhale/handle suspect water. In an immediate life-safety emergency, dial 112 and contact local police/district disaster management or the water supply utility.',
    skipToContent: 'Skip to main guide content',
    languageLabel: 'Language',
    refDateLabel: 'Reference date',
    tabs: {
      route: 'Authority & Rule Guide',
      obligations: 'Registration, Renewal & Reporting',
      complaint: 'Report Illegal Extraction',
      log: 'Local Case Log',
      escalation: 'Escalation & Guides',
      sources: 'Official Sources & Dates',
      glossary: 'Glossary & Updates',
    },
    form: {
      state: 'State / Union Territory',
      stressZone: 'Assessment unit category',
      usageCategory: 'Usage category',
      borewellStatus: 'Borewell / NOC status',
      hazardToggle: 'Open/abandoned borewell safety hazard or acute contamination suspected',
    },
    statusLabels: {
      verified: 'Verified',
      aging: 'Aging (91–180d)',
      stale: 'Stale (>180d)',
      expired: 'Expired',
      conflicting: 'Conflicting',
      missing: 'Missing / unverified',
      unavailable: 'Unavailable',
    },
    loadingTitle: 'Loading groundwater guide',
    loadingMessage: 'Preparing jurisdiction rules and official source verification metadata...',
    errorTitle: 'Could not load groundwater guide',
    errorMessage: 'The guide reference view encountered a temporary issue. Retry or inspect official portals directly.',
  },
  hi: {
    eyebrow: 'नागरिक जल अधिकार एवं अनुपालन',
    badge: 'सूचनात्मक मार्गदर्शिका',
    title: 'भूजल निकासी अनुमति एवं बोरवेल अनुपालन मार्गदर्शिका',
    subtitle:
      'अपने राज्य में संभावित भूजल प्राधिकरण की पहचान करें, पंजीकरण/नवीनीकरण नियम और सावधानीपूर्वक छूट की शर्तें पढ़ें, आधिकारिक स्रोत की सत्यापन तिथि देखें, और संदिग्ध अवैध निकासी के लिए गोपनीयता-सुरक्षित शिकायत प्रारूप तैयार करें।',
    safeguardBanner:
      'स्वतंत्र सूचनात्मक मंच: सिविक हेल्प सेतु CGWA, CGWB, किसी भी राज्य भूजल प्राधिकरण या NGT से संबद्ध नहीं है। यहाँ दर्ज कोई भी जानकारी किसी सरकारी पोर्टल पर जमा नहीं होती, कोई कानूनी परिणाम सुनिश्चित नहीं किया जाता, और सभी नोट्स केवल आपके ब्राउज़र में स्थानीय रूप से रहते हैं।',
    offlineBanner:
      'ऑफ़लाइन मोड: स्थिर नियम सूची और स्थानीय रूप से सहेजे गए नोट्स उपलब्ध हैं। ऑनलाइन आने पर आधिकारिक पोर्टल नोटिस और अंतिम तिथियाँ पुनः सत्यापित करें।',
    emergencyBanner:
      'तत्काल सुरक्षा या गंभीर संदूषण खतरा: खुले/परित्यक्त बोरवेल के पास न जाएँ। आपातकालीन स्थिति में 112 पर कॉल करें और स्थानीय पुलिस/जिला आपदा प्रबंधन या जल आपूर्ति विभाग से संपर्क करें।',
    skipToContent: 'मुख्य मार्गदर्शिका सामग्री पर जाएँ',
    languageLabel: 'भाषा',
    refDateLabel: 'संदर्भ तिथि',
    tabs: {
      route: 'प्राधिकरण और नियम',
      obligations: 'पंजीकरण, नवीनीकरण व रिपोर्टिंग',
      complaint: 'अवैध निकासी शिकायत',
      log: 'स्थानीय केस लॉग',
      escalation: 'एस्केलेशन व सहायक गाइड',
      sources: 'आधिकारिक स्रोत व तिथियाँ',
      glossary: 'शब्दावली व अपडेट',
    },
    form: {
      state: 'राज्य / केंद्र शासित प्रदेश',
      stressZone: 'आकलन इकाई श्रेणी',
      usageCategory: 'उपयोग श्रेणी',
      borewellStatus: 'बोरवेल / NOC स्थिति',
      hazardToggle: 'खुला/परित्यक्त बोरवेल खतरा या गंभीर जल संदूषण की आशंका',
    },
    statusLabels: {
      verified: 'सत्यापित',
      aging: 'पुराना हो रहा (91–180 दिन)',
      stale: 'असत्यापित पुराना (>180 दिन)',
      expired: 'समाप्त (Expired)',
      conflicting: 'परस्पर विरोधी',
      missing: 'अनुपलब्ध / असत्यापित',
      unavailable: 'उपलब्ध नहीं',
    },
    loadingTitle: 'भूजल मार्गदर्शिका लोड हो रही है',
    loadingMessage: 'अधिकार क्षेत्र के नियम और आधिकारिक स्रोत तिथियाँ तैयार की जा रही हैं...',
    errorTitle: 'भूजल मार्गदर्शिका लोड नहीं हो सकी',
    errorMessage: 'संदर्भ दृश्य लोड करने में अस्थायी समस्या आई। पुनः प्रयास करें या सीधे आधिकारिक पोर्टल देखें।',
  },
});

export function getCopy(lang) {
  return COPY[lang] || COPY.en;
}
