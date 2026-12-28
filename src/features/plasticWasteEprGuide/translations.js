/**
 * @file translations.js
 * @description Plain-language UI strings (English & Hindi) and acronym glossary
 * for the Plastic Waste EPR Certificate Verification Guide (#6479).
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
]);

export const EPR_GLOSSARY = Object.freeze([
  {
    term: 'EPR',
    full: 'Extended Producer Responsibility',
    definition:
      'Legal responsibility requiring producers, importers, and brand owners to ensure environmentally sound management and recycling/end-of-life processing of plastic packaging introduced into the market.',
  },
  {
    term: 'PIBO',
    full: 'Producer, Importer, or Brand Owner',
    definition:
      'Entities covered under Plastic Waste Management Rules Schedule II. Multi-state PIBOs (more than 2 States/UTs) register with CPCB; 1–2 State/UT PIBOs register through the respective SPCB/PCC.',
  },
  {
    term: 'PWP',
    full: 'Plastic Waste Processor',
    definition:
      'Facilities such as recyclers, waste-to-energy plants, co-processors, or industrial composters registered with the host SPCB/PCC.',
  },
  {
    term: 'CPCB',
    full: 'Central Pollution Control Board',
    definition:
      'National statutory body under MoEFCC operating the unified Common EPR Portal (epr.cpcb.gov.in) and PWM Dashboard.',
  },
  {
    term: 'SPCB / PCC',
    full: 'State Pollution Control Board / Pollution Control Committee',
    definition:
      'State or Union Territory regulator handling CTE/CTO consents, regional inspections, 1–2 state PIBO reviews, and host-state PWP registrations.',
  },
  {
    term: 'ULB',
    full: 'Urban Local Body',
    definition:
      'Municipal corporation, municipality, or town panchayat responsible for local waste segregation, MRFs, and SUP field enforcement. Does not issue central EPR certificates.',
  },
  {
    term: 'PWM Rules',
    full: 'Plastic Waste Management Rules, 2016 (as amended)',
    definition:
      'Subordinate rules under the Environment (Protection) Act, 1986, including the 2022 EPR Guidelines, 2024 compostable certification rules, and 2025 Rule 11 QR/barcode provisions.',
  },
  {
    term: 'SUP',
    full: 'Single-Use Plastic',
    definition:
      'Specified low-utility, high-litter plastic items banned nationwide effective 1 July 2022. Separate from plastic packaging EPR obligations.',
  },
  {
    term: 'Rule 11 QR / Barcode',
    full: 'Digital Packaging Disclosure (2025 Amendment)',
    definition:
      'Amendment effective 1 July 2025 allowing PIBOs to share mandatory packaging details via QR codes, barcodes, product brochures, or unique IDs reported to CPCB.',
  },
  {
    term: 'EC',
    full: 'Environmental Compensation',
    definition:
      'Statutory monetary penalty levied only by competent regulators (CPCB/SPCB/PCC) after due process—never calculated or declared by this civic explainer.',
  },
]);

const COPY = {
  en: {
    eyebrow: 'Civic Public Verification Guide',
    title: 'Plastic Waste EPR Certificate Verification Guide',
    subtitle:
      'Plain-language explainer for checking producer, importer, brand-owner, and processor EPR disclosures using official government portals — with dated sources, jurisdiction routing, and privacy-safe notes.',
    badgeText: 'Guide Only · Not a Compliance Certificate',
    complianceWarningTitle: 'Does not certify legal compliance or submit applications',
    complianceWarningBody:
      'This tool is an educational explainer with fictional sample records (illustrative_demo). It does NOT verify eligibility, authenticate live EPR certificates, issue compliance findings, declare violations, or submit applications to CPCB/SPCB/PCC.',
    sampleBannerTitle: 'Privacy-safe sample records loaded (no live government feed)',
    sampleBannerBody:
      'Every record card in the Explorer below uses fictional sample data to show verified, stale, unavailable, conflicting, incomplete, and superseded states. Always check the official government portal link directly.',
    offlineBanner:
      'Offline mode active: live external portal links cannot be fetched right now. Saved verification notes remain local in your browser.',
    simulateOffline: 'Simulate offline',
    simulateOnline: 'Go back online',
    tabs: {
      explorer: 'Verification Explorer',
      pathways: 'Role Pathways & Draft',
      rules: 'Rules & Jurisdictions',
      sources: 'Official Sources',
      glossary: 'Plain-Language Glossary',
    },
    filtersHeading: 'Filter sample disclosures',
    searchLabel: 'Search entity, district, or rule version',
    searchPlaceholder: 'e.g. Pune, recycled, compostable, Rule 11...',
    stateLabel: 'State / UT',
    roleLabel: 'Entity / Role',
    recordTypeLabel: 'Record type',
    statusLabel: 'Verification status',
    resetFilters: 'Reset filters',
    allOption: 'All',
    resultsCount: (shown, total) => `Showing ${shown} of ${total} sample records`,
    emptyTitle: 'No matching sample records',
    emptyMessage:
      'Try clearing one or more filters or searching a broader term. An empty filter result does NOT mean no official record exists.',
    loadingTitle: 'Loading verification explainer',
    loadingMessage: 'Preparing jurisdiction rules and dated source references...',
    errorTitle: 'Could not refresh sample dataset',
    errorMessage:
      'The explainer dataset could not be reloaded. Your local verification notes and official links below remain available.',
    openOfficialPortal: 'Open official portal',
    linkUnavailable: 'Official link unavailable — verify directly with host board',
    lastReviewedLabel: 'Last reviewed',
    publishedLabel: 'Published',
    reportingPeriodLabel: 'Reporting period',
    authorityLabel: 'Authority',
    ruleVersionLabel: 'Rule version',
    staleDaysNote: (days) => `${days} days since review`,
    dataHealthHeading: 'Source & sample freshness snapshot',
    healthTotal: 'Total shown',
    healthVerified: 'Reviewed',
    healthStale: 'Stale (>180d)',
    healthRisk: 'Unavailable / Conflict',
    footerDisclaimer:
      'All official links open external government domains. Verify rule dates and registration status directly on the issuing regulator portal.',
  },
  hi: {
    eyebrow: 'नागरिक सार्वजनिक सत्यापन मार्गदर्शिका',
    title: 'प्लास्टिक अपशिष्ट EPR प्रमाणपत्र सत्यापन मार्गदर्शिका',
    subtitle:
      'आधिकारिक सरकारी पोर्टलों का उपयोग करके उत्पादक, आयातक, ब्रांड-ओनर और प्रोसेसर EPR जानकारी की जांच करने हेतु सरल मार्गदर्शिका — दिनांकित स्रोतों और गोपनीयता-सुरक्षित नोट्स के साथ।',
    badgeText: 'केवल मार्गदर्शिका · अनुपालन प्रमाणपत्र नहीं',
    complianceWarningTitle: 'यह कानूनी अनुपालन प्रमाणित नहीं करता और आवेदन जमा नहीं करता',
    complianceWarningBody:
      'यह टूल काल्पनिक नमूना रिकॉर्ड (illustrative_demo) के साथ एक शैक्षणिक मार्गदर्शिका है। यह पात्रता की पुष्टि नहीं करता, लाइव EPR प्रमाणपत्र प्रमाणित नहीं करता, उल्लंघन घोषित नहीं करता, और न ही CPCB/SPCB/PCC को कोई आवेदन भेजता है।',
    sampleBannerTitle: 'गोपनीयता-सुरक्षित नमूना रिकॉर्ड (कोई लाइव सरकारी फ़ीड नहीं)',
    sampleBannerBody:
      'नीचे दिए गए एक्सप्लोरर में सभी कार्ड काल्पनिक नमूने हैं जो सत्यापित, पुराने, अनुपलब्ध, परस्पर विरोधी, अधूरे और प्रतिस्थापित स्थितियाँ दिखाते हैं। हमेशा सीधे आधिकारिक सरकारी पोर्टल की जाँच करें।',
    offlineBanner:
      'ऑफ़लाइन मोड सक्रिय है: बाहरी पोर्टल लिंक अभी लोड नहीं किए जा सकते। सहेजे गए नोट्स आपके ब्राउज़र में स्थानीय रूप से सुरक्षित हैं।',
    simulateOffline: 'ऑफ़लाइन मोड आज़माएँ',
    simulateOnline: 'ऑनलाइन लौटें',
    tabs: {
      explorer: 'सत्यापन एक्सप्लोरर',
      pathways: 'भूमिका मार्गदर्शिका व नोट',
      rules: 'नियम व अधिकार क्षेत्र',
      sources: 'आधिकारिक स्रोत',
      glossary: 'सरल शब्दावली',
    },
    filtersHeading: 'नमूना रिकॉर्ड फ़िल्टर करें',
    searchLabel: 'संस्था, जिला या नियम संस्करण खोजें',
    searchPlaceholder: 'उदा. पुणे, कम्पोस्टेबल, Rule 11...',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    roleLabel: 'संस्था / भूमिका',
    recordTypeLabel: 'रिकॉर्ड प्रकार',
    statusLabel: 'सत्यापन स्थिति',
    resetFilters: 'फ़िल्टर रीसेट करें',
    allOption: 'सभी',
    resultsCount: (shown, total) => `${total} में से ${shown} नमूना रिकॉर्ड दिखाए जा रहे हैं`,
    emptyTitle: 'कोई मेल खाने वाला नमूना रिकॉर्ड नहीं मिला',
    emptyMessage:
      'एक या अधिक फ़िल्टर हटाकर पुनः प्रयास करें। खाली परिणाम का अर्थ यह नहीं है कि आधिकारिक रिकॉर्ड मौजूद नहीं है।',
    loadingTitle: 'मार्गदर्शिका लोड हो रही है',
    loadingMessage: 'अधिकार क्षेत्र नियम और दिनांकित स्रोत तैयार किए जा रहे हैं...',
    errorTitle: 'नमूना डेटा पुनः लोड नहीं हो सका',
    errorMessage:
      'डेटासेट लोड नहीं हो सका। आपके स्थानीय सत्यापन नोट्स और नीचे दिए गए आधिकारिक लिंक उपलब्ध हैं।',
    openOfficialPortal: 'आधिकारिक पोर्टल खोलें',
    linkUnavailable: 'आधिकारिक लिंक अनुपलब्ध — संबंधित बोर्ड से सीधे सत्यापित करें',
    lastReviewedLabel: 'अंतिम समीक्षा',
    publishedLabel: 'प्रकाशन तिथि',
    reportingPeriodLabel: 'रिपोर्टिंग अवधि',
    authorityLabel: 'प्राधिकरण',
    ruleVersionLabel: 'नियम संस्करण',
    staleDaysNote: (days) => `समीक्षा के बाद ${days} दिन`,
    dataHealthHeading: 'स्रोत एवं नमूना ताज़गी सारांश',
    healthTotal: 'कुल रिकॉर्ड',
    healthVerified: 'समीक्षित',
    healthStale: 'पुराने (>180 दिन)',
    healthRisk: 'अनुपलब्ध / विरोधाभास',
    footerDisclaimer:
      'सभी आधिकारिक लिंक बाहरी सरकारी वेबसाइटों पर खुलते हैं। नियम तिथियों और पंजीकरण स्थिति की पुष्टि सीधे नियामक पोर्टल पर करें।',
  },
};

export function getCopy(locale = 'en') {
  return COPY[locale] || COPY.en;
}
