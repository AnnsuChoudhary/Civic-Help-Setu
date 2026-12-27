/**
 * @file translations.js
 * @description Plain-language multilingual UI strings (English & Hindi) and
 * biodiversity governance glossary separating statutory terms from civic guidance.
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
]);

export const TRANSLATIONS = Object.freeze({
  en: {
    eyebrow: 'Environment & Local Governance',
    badgeText: 'Independent Directory',
    title: 'District Biodiversity Management Committee & PBR Directory',
    subtitle:
      'Search Biodiversity Management Committees (BMCs), People’s Biodiversity Registers (PBRs), state/department variations, official access or correction steps, and community-knowledge safeguards.',
    disclaimerTitle: 'Independent civic-information tool — not a government submission portal',
    disclaimerBody:
      'Civic Help Setu does not submit PBR requests, corrections, or Form 11 filings, does not verify statutory eligibility, and is not connected to a live government database. Entries marked "Illustrative Sample" are privacy-safe demonstration records.',
    tabs: {
      directory: 'BMC & PBR Directory',
      process: 'Access & Correction Steps',
      knowledge: 'Community Knowledge Guide',
      rules: 'State & Dept. Variations',
      sources: 'Official Sources',
      glossary: 'Plain-Language Glossary',
    },
    filters: {
      searchLabel: 'Search committees, districts, registers, or departments',
      searchPlaceholder: 'e.g. Ernakulam, sacred grove, wetland, KSBB, rice...',
      stateLabel: 'State / UT',
      districtLabel: 'District (sample)',
      bodyTypeLabel: 'Local body type',
      pbrStatusLabel: 'PBR status',
      verificationLabel: 'Source / freshness status',
      allOption: 'All',
      resetBtn: 'Clear filters',
    },
    states: {
      loadingTitle: 'Loading biodiversity directory',
      loadingMessage: 'Preparing BMC, PBR, and official source records...',
      emptyTitle: 'No matching BMC or PBR records',
      emptyMessage:
        'Try broadening your locality filters or clearing the search query. If your district is not listed in the sample directory, check the Official Sources tab for your State Biodiversity Board portal.',
      errorTitle: 'Could not load directory preview',
      errorMessage: 'The simulated directory preview failed to load. Retry to continue using verified offline reference data.',
      offlineNotice:
        'You are viewing in offline mode. Only bundled official source links and locally saved redacted drafts are available; live portal status cannot be checked right now.',
    },
  },
  hi: {
    eyebrow: 'पर्यावरण और स्थानीय शासन',
    badgeText: 'स्वतंत्र निर्देशिका',
    title: 'जिला जैव विविधता प्रबंधन समिति (BMC) एवं PBR निर्देशिका',
    subtitle:
      'जैव विविधता प्रबंधन समितियों (BMC), लोक जैव विविधता रजिस्टरों (PBR), राज्य/विभाग विविधताओं, आधिकारिक पहुँच या सुधार प्रक्रिया और सामुदायिक ज्ञान सुरक्षा मार्गदर्शन को खोजें।',
    disclaimerTitle: 'स्वतंत्र नागरिक-सूचना उपकरण — सरकारी आवेदन पोर्टल नहीं',
    disclaimerBody:
      'Civic Help Setu कोई PBR अनुरोध, सुधार या Form 11 जमा नहीं करता, पात्रता सत्यापित नहीं करता, और किसी लाइव सरकारी डेटाबेस से जुड़ा नहीं है। "Illustrative Sample" चिह्नित प्रविष्टियाँ गोपनीयता-सुरक्षित उदाहरण हैं।',
    tabs: {
      directory: 'BMC एवं PBR निर्देशिका',
      process: 'पहुँच और सुधार चरण',
      knowledge: 'सामुदायिक ज्ञान मार्गदर्शन',
      rules: 'राज्य व विभाग विविधताएँ',
      sources: 'आधिकारिक स्रोत',
      glossary: 'सरल शब्दावली',
    },
    filters: {
      searchLabel: 'समिति, जिला, रजिस्टर या विभाग खोजें',
      searchPlaceholder: 'जैसे: केरल, वेटलैंड, पंचायत, KSBB...',
      stateLabel: 'राज्य / केंद्र शासित प्रदेश',
      districtLabel: 'जिला (उदाहरण)',
      bodyTypeLabel: 'स्थानीय निकाय प्रकार',
      pbrStatusLabel: 'PBR स्थिति',
      verificationLabel: 'स्रोत / अद्यतन स्थिति',
      allOption: 'सभी',
      resetBtn: 'फ़िल्टर हटाएँ',
    },
    states: {
      loadingTitle: 'निर्देशिका लोड हो रही है',
      loadingMessage: 'BMC, PBR और आधिकारिक स्रोत विवरण तैयार किए जा रहे हैं...',
      emptyTitle: 'कोई मिलान करने वाली प्रविष्टि नहीं मिली',
      emptyMessage:
        'फ़िल्टर कम करें या खोज शब्द बदलें। यदि आपका जिला उदाहरण सूची में नहीं है, तो आधिकारिक स्रोत टैब में अपने राज्य जैव विविधता बोर्ड का पोर्टल देखें।',
      errorTitle: 'निर्देशिका पूर्वावलोकन लोड नहीं हो सका',
      errorMessage: 'सहेजे गए संदर्भ डेटा को पुनः लोड करने के लिए पुनः प्रयास करें।',
      offlineNotice:
        'आप ऑफ़लाइन मोड में देख रहे हैं। केवल बंडल किए गए आधिकारिक लिंक और स्थानीय संपादित (redacted) ड्राफ्ट उपलब्ध हैं।',
    },
  },
});

export function getCopy(locale = 'en') {
  return TRANSLATIONS[locale] || TRANSLATIONS.en;
}

export const BIODIVERSITY_GLOSSARY = Object.freeze([
  {
    term: 'BMC (Biodiversity Management Committee)',
    kind: 'Statutory body',
    plain:
      'A committee constituted by every local body (Gram Panchayat, Municipality, or Corporation) under Section 41 of the Biological Diversity Act, 2002 to promote conservation, sustainable use, and local documentation of biodiversity.',
  },
  {
    term: 'PBR (People’s Biodiversity Register)',
    kind: 'Official local record',
    plain:
      'A structured register prepared by a BMC with local community consultation that records local plants, animals, crops, habitats, and associated traditional knowledge.',
  },
  {
    term: 'SBB (State Biodiversity Board)',
    kind: 'State statutory authority',
    plain:
      'The state-level board that guides BMCs, supports PBR preparation, regulates access for Indian entities where applicable, and advises the State Government on biodiversity matters.',
  },
  {
    term: 'NBA (National Biodiversity Authority)',
    kind: 'National statutory authority',
    plain:
      'The autonomous national body under MoEFCC implementing the Biological Diversity Act, 2002 (as amended in 2023) and operating national ABS/BMC portals.',
  },
  {
    term: 'TSG (Technical Support Group)',
    kind: 'District advisory group',
    plain:
      'A multidisciplinary group of specialists and officials assisting local BMCs with scientific identification, verification, and periodic updating of PBRs.',
  },
  {
    term: 'PIC (Prior Informed Consent)',
    kind: 'Community safeguard',
    plain:
      'Asking and receiving clear, voluntary permission from local communities or knowledge holders before documenting, sharing, or using their traditional knowledge.',
  },
  {
    term: 'ABS (Access and Benefit Sharing)',
    kind: 'Legal mechanism',
    plain:
      'Rules ensuring that when biological resources or associated knowledge are accessed for research or commercial use, fair benefits are shared with conserving communities.',
  },
  {
    term: 'TKDL (Traditional Knowledge Digital Library)',
    kind: 'National prior-art repository',
    plain:
      'A CSIR/Ministry of AYUSH database recording codified traditional Indian medicine texts to prevent erroneous patents abroad.',
  },
  {
    term: 'Form 11',
    kind: 'Statutory self-declaration',
    plain:
      'A compliance declaration mechanism linked with the NBA BMC portal for entities claiming exemption for cultivated medicinal plants under Section 7(2). Always verify live requirements on the official portal.',
  },
]);
