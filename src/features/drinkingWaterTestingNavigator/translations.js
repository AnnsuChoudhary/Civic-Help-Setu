/**
 * @file translations.js
 * @description Bilingual UI labels (English & Hindi) and plain-language
 * drinking-water quality glossary (#7281).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
]);

export const UI_COPY = Object.freeze({
  en: {
    eyebrow: 'Civic Help Setu · Water Safety Guide',
    title: 'Drinking Water Quality Testing and Contamination Response Navigator',
    subtitle:
      'Find verified testing authorities, compare government and NABL laboratories, follow official sample-handling guidance, check health-emergency signposting, and keep a local redacted record of reports and remediation.',
    safeguardTitle: 'Independent Informational Guide — Not a Government Portal',
    safeguardBody:
      'Civic Help Setu is not affiliated with BIS, Ministry of Jal Shakti, JJM, NABL, MoHUA/CPHEEO, CPCB, MoHFW/IDSP, any State Water Board, or municipality. Nothing entered here is submitted externally, and this tool cannot certify water safe or diagnose illness.',
    offlineTitle: 'Offline Mode Active',
    offlineBody:
      'You can keep reviewing guidance and updating local records on this device. External official links require an internet connection to verify latest updates.',
    tabs: {
      route: '1. Route & Safety',
      labs: '2. Labs & Fees',
      sampling: '3. Sample Handling',
      limits: '4. Limits & Advisories',
      escalation: '5. Draft & Escalation',
      log: '6. Report & Response Log',
      sources: '7. Sources & Freshness',
      glossary: '8. Report Gap & Glossary',
    },
    languageLabel: 'Language',
    refDateLabel: 'Reference date',
  },
  hi: {
    eyebrow: 'सिविक हेल्प सेतु · पेयजल सुरक्षा मार्गदर्शिका',
    title: 'पेयजल गुणवत्ता परीक्षण एवं संदूषण प्रतिक्रिया नेविगेटर',
    subtitle:
      'सत्यापित परीक्षण प्राधिकरण खोजें, सरकारी व NABL प्रयोगशालाओं की तुलना करें, आधिकारिक सैंपल-हैंडलिंग निर्देश पढ़ें, स्वास्थ्य-आपातकालीन संकेत देखें और शिकायतों व सुधार का निजी (रिडैक्टेड) रिकॉर्ड स्थानीय रूप से रखें।',
    safeguardTitle: 'स्वतंत्र सूचनात्मक मार्गदर्शिका — सरकारी पोर्टल नहीं',
    safeguardBody:
      'सिविक हेल्प सेतु BIS, जल शक्ति मंत्रालय, JJM, NABL, MoHUA/CPHEEO, CPCB, MoHFW/IDSP, किसी राज्य जल बोर्ड या नगर निकाय से संबद्ध नहीं है। यहाँ दर्ज कोई भी जानकारी बाहर नहीं भेजी जाती, और यह टूल पानी को सुरक्षित प्रमाणित या बीमारी का निदान नहीं करता।',
    offlineTitle: 'ऑफ़लाइन मोड सक्रिय',
    offlineBody:
      'आप इस डिवाइस पर मार्गदर्शन और स्थानीय रिकॉर्ड देखना/अपडेट करना जारी रख सकते हैं। आधिकारिक बाहरी लिंक की ताज़ा पुष्टि के लिए इंटरनेट आवश्यक है।',
    tabs: {
      route: '1. प्राधिकरण व सुरक्षा',
      labs: '2. लैब व शुल्क',
      sampling: '3. सैंपल नियम',
      limits: '4. मानक व एडवाइज़री',
      escalation: '5. ड्राफ्ट व शिकायत',
      log: '6. रिपोर्ट व फॉलो-अप लॉग',
      sources: '7. स्रोत व ताज़गी',
      glossary: '8. डेटा सुधार व शब्दावली',
    },
    languageLabel: 'भाषा',
    refDateLabel: 'संदर्भ तिथि',
  },
});

export function getCopy(lang) {
  return UI_COPY[lang] || UI_COPY.en;
}

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'BIS IS 10500:2012',
    definition:
      'India’s national specification for drinking water quality (Second Revision). Covers physical, chemical, toxic, and microbiological parameters. Always check the latest BIS amendments on standards.bis.gov.in because older PDFs omit Amendment No. 1 (2015) changes to Arsenic and Iron.',
  },
  {
    term: 'Acceptable vs. Permissible Limit',
    definition:
      '“Acceptable limit” is the desirable safe target. “Permissible limit in the absence of an alternate source” applies ONLY where no safer water source is available and relaxation is permitted. Parameters marked “No relaxation” (such as pH, Nitrate, Lead, Total Coliform, E. coli) must not exceed the acceptable limit.',
  },
  {
    term: 'NABL Accreditation (ISO/IEC 17025)',
    definition:
      'Formal recognition by the National Accreditation Board for Testing and Calibration Laboratories confirming a lab’s competence for specific tests. Accreditation applies ONLY to the exact parameters and test methods listed in the lab’s active scope certificate — always verify scope and expiry date.',
  },
  {
    term: 'JJM-WQMIS',
    definition:
      'Jal Jeevan Mission’s Water Quality Management Information System (ejalshakti.gov.in), publishing reported water-quality monitoring summaries and helping citizens locate government or recognized testing laboratories.',
  },
  {
    term: 'Field Test Kit (FTK)',
    definition:
      'Portable screening kits (e.g., strips, colour comparators, H2S vials) used mainly for rural awareness checks. FTKs are screening tools only — they cannot replace certified laboratory testing for legal disputes, chemical toxics, or declaring unsafe water cleared.',
  },
  {
    term: 'Sodium Thiosulfate (Sterile Bottle Preservative)',
    definition:
      'A harmless chemical pre-placed inside sterile bacteriological sample bottles by laboratories when sampling chlorinated public supply. It neutralizes leftover chlorine during transport so live bacteria are not falsely destroyed before testing.',
  },
  {
    term: 'Total Coliform & E. coli',
    definition:
      'Indicator bacteria measured per 100 mL sample. Detecting them signals potential faecal or environmental contamination pathways; IS 10500 requires them to be “Not detectable” in any 100 mL sample. A water test never diagnoses illness in an individual.',
  },
  {
    term: 'Turbidity (NTU)',
    definition:
      'Nephelometric Turbidity Units measuring cloudiness caused by suspended particles. Low turbidity does NOT guarantee water is free of invisible microbes, arsenic, lead, or nitrate.',
  },
  {
    term: 'Boil Water vs. Do Not Drink vs. Do Not Use',
    definition:
      '“Boil water” addresses microbial risk only (boiling concentrates heavy metals/nitrate/chemicals). “Do not drink” means use alternate water for drinking and cooking — do not rely on boiling. “Do not use” means avoid all tap-water contact until the authority lifts the notice.',
  },
  {
    term: 'Chain of Custody',
    definition:
      'A written trail recording who collected a water sample, bottle ID, exact date/time, location, transport temperature, and who received it at the lab. Crucial when test findings are disputed or escalated.',
  },
  {
    term: 'IDSP / IHIP',
    definition:
      'India’s Integrated Disease Surveillance Programme (under NCDC/MoHFW) and its digital reporting platform (IHIP) used by public-health authorities to track waterborne disease clusters such as cholera, acute diarrhoeal disease, typhoid, and hepatitis.',
  },
  {
    term: 'CPHEEO',
    definition:
      'Central Public Health and Environmental Engineering Organisation under MoHUA, issuing engineering manuals for urban piped drinking-water supply, treatment, and distribution monitoring.',
  },
]);
