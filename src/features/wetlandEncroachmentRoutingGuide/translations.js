/**
 * @file translations.js
 * @description Plain-language English (`en`) and Hindi (`hi`) UI copy plus
 * statutory wetland glossary for Issue #6482.
 *
 * NOTE: Hindi strings provide plain-language navigation aids. Always verify
 * operative statutory text in the published official Gazette notification.
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (सहायता)' },
]);

export const COPY = Object.freeze({
  en: {
    eyebrow: 'Environment & Land Governance',
    badge: 'Guide · Not Official Filing',
    title: 'Wetland Encroachment Case Status & Authority Routing',
    subtitle:
      'Find the right statutory wetland authority, check published boundary and notification records, prepare evidence for official submission, and track case stages privately in your browser.',
    languageLabel: 'Language',
    lowBandwidthLabel: 'Low-bandwidth / print view',
    translationNotice:
      'Plain-language guidance only. Always verify official statutory wording, deadlines, and contact addresses in the published Gazette or authority portal.',
    tabs: {
      router: '1. Authority Router',
      sources: '2. Boundary & Official Sources',
      evidence: '3. Evidence Checklist',
      tracker: '4. Case Stage Tracker',
      glossary: '5. Plain-Language Glossary',
    },
    controls: {
      stateLabel: 'State / UT variation',
      districtLabel: 'District / local office context',
      wetlandCategoryLabel: 'Wetland legal status / category',
      issueTypeLabel: 'Reported issue / violation type',
    },
  },
  hi: {
    eyebrow: 'पर्यावरण और भूमि प्रशासन',
    badge: 'मार्गदर्शिका · आधिकारिक आवेदन नहीं',
    title: 'आर्द्रभूमि अतिक्रमण मामले की स्थिति और सक्षम प्राधिकरण मार्गदर्शिका',
    subtitle:
      'सही वैधानिक आर्द्रभूमि प्राधिकरण की पहचान करें, प्रकाशित सीमा और अधिसूचना रिकॉर्ड खोजें, आधिकारिक चैनल से साक्ष्य जमा करने की तैयारी करें, और गोपनीय रूप से अपने ब्राउज़र में केस चरण ट्रैक करें।',
    languageLabel: 'भाषा',
    lowBandwidthLabel: 'लो-बैंडविड्थ / प्रिंट दृश्य',
    translationNotice:
      'यह केवल सरल भाषा में सहायता है। आधिकारिक नियमों, समय-सीमा और संपर्क पते की पुष्टि हमेशा प्रकाशित राजपत्र या सरकारी पोर्टल से करें।',
    tabs: {
      router: '1. प्राधिकरण राउटर',
      sources: '2. सीमा और आधिकारिक स्रोत',
      evidence: '3. साक्ष्य चेकलिस्ट',
      tracker: '4. केस चरण ट्रैकर',
      glossary: '5. सरल शब्दावली',
    },
    controls: {
      stateLabel: 'राज्य / केंद्र शासित प्रदेश',
      districtLabel: 'जिला / स्थानीय कार्यालय संदर्भ',
      wetlandCategoryLabel: 'आर्द्रभूमि की कानूनी श्रेणी',
      issueTypeLabel: 'समस्या / उल्लंघन का प्रकार',
    },
  },
});

export function getCopy(locale) {
  return COPY[locale] || COPY.en;
}

export const WETLAND_GLOSSARY = Object.freeze([
  {
    term: 'Wetlands Rules, 2017 (G.S.R. 1203(E))',
    meaning:
      'Central rules notified by MoEF&CC under the Environment (Protection) Act, 1986 setting out how States/UTs identify, notify, and regulate wetlands.',
  },
  {
    term: 'SWA / UTWA (State / UT Wetland Authority)',
    meaning:
      'The statutory nodal body constituted in each State or Union Territory to prepare Brief Documents, recommend notifications, and monitor wetland conservation.',
  },
  {
    term: 'District Wetland Committee (DWC)',
    meaning:
      'District-level body typically chaired by the District Magistrate / Collector that coordinates revenue surveys, boundary demarcation, and local compliance.',
  },
  {
    term: 'Brief Document (Rule 7)',
    meaning:
      'Technical baseline prepared before a draft Gazette notification. It records wetland hydrology, biodiversity, proposed boundaries, Zone of Influence, and activity rules.',
  },
  {
    term: 'NWIA / VEDAS Atlas (1:50,000)',
    meaning:
      'A remote-sensing satellite map inventory prepared by SAC-ISRO. Useful for finding candidate wetlands, but it is NOT a legally notified cadastral boundary.',
  },
  {
    term: '50 m Mean High Flood Level (HFL) Setback',
    meaning:
      'Under Rule 4(2)(vi), permanent construction (except boat jetties) is prohibited within 50 metres from the mean high flood level observed in the past 10 years, once a wetland is notified.',
  },
  {
    term: 'Rule 3 Statutory Exclusions',
    meaning:
      'River channels, paddy fields, human-made tanks built for drinking water/irrigation/aquaculture/salt, and areas already governed by Forest, Wildlife, or CRZ laws are excluded from duplicate Rule 7 notification.',
  },
  {
    term: 'Zone of Influence',
    meaning:
      'Catchment or surrounding area identified in the Brief Document / notification where activities can directly alter the wetland’s hydrology or ecological health.',
  },
  {
    term: 'Complainant & Landholder Privacy',
    meaning:
      'Public guides should protect both the person reporting an issue and private landholders. Keep phone numbers, Aadhaar/PAN, exact home addresses, and unverified accusations out of public trackers.',
  },
]);
