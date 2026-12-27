/**
 * @file translations.js
 * @description Plain-language multilingual strings (English & Hindi) and
 * civic glossary for the Government School Midday Meal Menu, Inspection &
 * Food Safety Tracker (#6490).
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

export const TRANSLATIONS = Object.freeze({
  en: {
    eyebrow: 'PM POSHAN · School Meal Public Information',
    title: 'Government School Midday Meal Menu, Inspection & Food Safety Tracker',
    subtitle:
      'Explore school- and block-level published meal menus, clearly separated official inspection summaries and community observations, food safety advisories, and official complaint routes. Student identities are protected locally.',
    disclaimerTitle: 'Independent public-information tool — no government submission integration',
    disclaimerBody:
      'Civic Help Setu does not submit complaints, verify scheme eligibility, or retrieve live inspection scores from government portals. All sample school/block entries are clearly labelled illustrative data.',
    emergencyBanner:
      'Food-safety emergency: If any child shows acute illness symptoms after a meal, call 112 or 108 immediately and seek medical care before using online portals.',
    simulateOffline: 'Simulate offline view',
    offlineNotice:
      'You are viewing bundled offline reference data. Source freshness checks rely on the last-verified dates saved in this catalog.',
    loadingTitle: 'Loading midday meal tracker',
    loadingMessage: 'Preparing menus, inspection summaries, advisories, and verified source metadata...',
    errorTitle: 'Unable to load meal tracker view',
    errorMessage:
      'The selected view could not be loaded right now. Retry below or continue using verified offline reference links.',
    emptyTitle: 'No matching records found',
    emptyMessage:
      'No menu, inspection, or advisory records match your current state, block, school, or status filter.',
    resetFilters: 'Reset filters',
    tabs: {
      menus: 'Published Menus',
      inspections: 'Inspections & Observations',
      advisories: 'Food Safety Advisories',
      complaints: 'Complaint Channels',
      sources: 'Official Sources & Glossary',
    },
    filters: {
      state: 'State / UT',
      district: 'District / Block',
      school: 'School Scope',
      schoolType: 'School Management Type',
      department: 'Department / Agency',
      status: 'Verification Status',
      search: 'Search menus, notes, or sources',
      onlyFlagged: 'Show only stale / incomplete / conflicting / unavailable',
      allStates: 'All states & Central',
      allDistricts: 'All districts / blocks',
      allSchools: 'All schools in view',
      allTypes: 'All school types',
      allDepartments: 'All departments',
      allStatuses: 'All statuses',
    },
    badges: {
      officialRecord: 'Official Record',
      officialReference: 'Official Reference',
      communityObservation: 'Community Observation (Unverified)',
      sampleDemo: 'Sample Demo Data',
      liveUnavailable: 'Live Feed Not Connected',
    },
    labels: {
      source: 'Source',
      jurisdiction: 'Jurisdiction',
      published: 'Published',
      effective: 'Effective',
      lastVerified: 'Last verified',
      notConfirmed: 'Not confirmed',
      freshness: 'Freshness check',
      leavesSite: '(opens external official site)',
      officialRequirement: 'Official rule / requirement',
      plainExplanation: 'Plain-language explanation',
      limitation: 'Scope & limitation',
      department: 'Department',
      documentsNeeded: 'Documents / details to keep ready',
      dataKind: 'Record origin',
      printSummary: 'Print privacy-safe view',
    },
    privacyBanner:
      'Student privacy protection: Never enter student names, roll/admission numbers, Aadhaar, phone numbers, parent emails, or medical details. Local drafts automatically redact sensitive patterns and mask saved reference codes.',
  },
  hi: {
    eyebrow: 'पीएम पोषण · विद्यालय भोजन जन-जानकारी',
    title: 'सरकारी विद्यालय मध्याह्न भोजन मेनू, निरीक्षण एवं खाद्य सुरक्षा ट्रैकर',
    subtitle:
      'विद्यालय व ब्लॉक स्तर पर प्रकाशित भोजन मेनू, अलग-अलग दर्शाई गई आधिकारिक निरीक्षण रिपोर्ट और सामुदायिक टिप्पणियाँ, खाद्य सुरक्षा परामर्श तथा आधिकारिक शिकायत माध्यम देखें। छात्र पहचान की गोपनीयता सुरक्षित रखी जाती है।',
    disclaimerTitle: 'स्वतंत्र जन-जानकारी उपकरण — कोई सरकारी शिकायत सबमिशन एकीकरण नहीं',
    disclaimerBody:
      'सिविक हेल्प सेतु सरकारी पोर्टलों पर शिकायत दर्ज नहीं करता, पात्रता सत्यापित नहीं करता, और लाइव निरीक्षण स्कोर नहीं लाता। सभी नमूना विद्यालय/ब्लॉक डेटा स्पष्ट रूप से उदाहरण स्वरूप दर्शाए गए हैं।',
    emergencyBanner:
      'खाद्य सुरक्षा आपातकाल: यदि भोजन के बाद किसी बच्चे में अचानक गंभीर बीमारी के लक्षण दिखें, तो ऑनलाइन पोर्टल से पहले तुरंत 112 या 108 पर कॉल करें और चिकित्सा सहायता लें।',
    simulateOffline: 'ऑफ़लाइन दृश्य आज़माएँ',
    offlineNotice:
      'आप ऑफ़लाइन संदर्भ डेटा देख रहे हैं। स्रोत की ताज़गी की जाँच इस कैटलॉग में दर्ज अंतिम सत्यापन तिथियों पर आधारित है।',
    loadingTitle: 'मध्याह्न भोजन ट्रैकर लोड हो रहा है',
    loadingMessage: 'मेनू, निरीक्षण सारांश, परामर्श और सत्यापित स्रोत जानकारी तैयार की जा रही है...',
    errorTitle: 'डेटा लोड करने में समस्या',
    errorMessage:
      'वर्तमान दृश्य लोड नहीं हो सका। पुनः प्रयास करें या नीचे दिए गए आधिकारिक संदर्भ लिंक देखें।',
    emptyTitle: 'कोई मिलते-जुलते रिकॉर्ड नहीं मिले',
    emptyMessage:
      'आपके वर्तमान राज्य, ब्लॉक, विद्यालय या स्थिति फ़िल्टर से कोई मेनू, निरीक्षण या परामर्श रिकॉर्ड मेल नहीं खा रहा है।',
    resetFilters: 'फ़िल्टर रीसेट करें',
    tabs: {
      menus: 'प्रकाशित मेनू',
      inspections: 'निरीक्षण व टिप्पणियाँ',
      advisories: 'खाद्य सुरक्षा परामर्श',
      complaints: 'शिकायत माध्यम',
      sources: 'आधिकारिक स्रोत व शब्दावली',
    },
    filters: {
      state: 'राज्य / केंद्रशासित प्रदेश',
      district: 'ज़िला / ब्लॉक',
      school: 'विद्यालय चयन',
      schoolType: 'विद्यालय प्रबंधन प्रकार',
      department: 'विभाग / एजेंसी',
      status: 'सत्यापन स्थिति',
      search: 'मेनू, टिप्पणी या स्रोत खोजें',
      onlyFlagged: 'केवल पुराने / अधूरे / परस्पर विरोधी / अनुपलब्ध दिखाएँ',
      allStates: 'सभी राज्य व केंद्र',
      allDistricts: 'सभी ज़िले / ब्लॉक',
      allSchools: 'सभी विद्यालय',
      allTypes: 'सभी विद्यालय प्रकार',
      allDepartments: 'सभी विभाग',
      allStatuses: 'सभी स्थितियाँ',
    },
    badges: {
      officialRecord: 'आधिकारिक रिकॉर्ड',
      officialReference: 'आधिकारिक संदर्भ',
      communityObservation: 'सामुदायिक टिप्पणी (असत्यापित)',
      sampleDemo: 'नमूना डेमो डेटा',
      liveUnavailable: 'लाइव फ़ीड जुड़ा नहीं है',
    },
    labels: {
      source: 'स्रोत',
      jurisdiction: 'क्षेत्राधिकार',
      published: 'प्रकाशन तिथि',
      effective: 'लागू तिथि',
      lastVerified: 'अंतिम सत्यापन',
      notConfirmed: 'पुष्टि नहीं',
      freshness: 'ताज़गी जाँच',
      leavesSite: '(बाहरी आधिकारिक साइट खुलती है)',
      officialRequirement: 'आधिकारिक नियम / आवश्यकता',
      plainExplanation: 'सरल भाषा में समझें',
      limitation: 'सीमा और दायरा',
      department: 'विभाग',
      documentsNeeded: 'तैयार रखने योग्य विवरण / दस्तावेज़',
      dataKind: 'रिकॉर्ड स्रोत प्रकार',
      printSummary: 'गोपनीयता-सुरक्षित प्रिंट दृश्य',
    },
    privacyBanner:
      'छात्र गोपनीयता सुरक्षा: छात्र का नाम, रोल/प्रवेश संख्या, आधार, फ़ोन नंबर, अभिभावक ईमेल या स्वास्थ्य जानकारी कभी दर्ज न करें। स्थानीय ड्राफ़्ट संवेदनशील जानकारी को स्वतः छिपाते हैं और संदर्भ संख्या को मास्क करते हैं।',
  },
});

export function getCopy(locale = 'en') {
  return locale === 'hi' ? TRANSLATIONS.hi : TRANSLATIONS.en;
}

export const MDM_GLOSSARY = Object.freeze([
  {
    term: 'PM POSHAN (Pradhan Mantri Poshan Shakti Nirman)',
    meaning:
      'India’s centrally sponsored school meal scheme (formerly Mid-Day Meal Scheme) providing hot cooked meals in participating Government and Government-aided schools (Balvatika and Classes I–VIII).',
    basis: 'Official framework (DoSE&L, Ministry of Education)',
  },
  {
    term: 'SMC (School Management Committee)',
    meaning:
      'Parent-majority committee formed under RTE Act Section 21 that monitors school functioning, meal quality tasting logs, and local hygiene notices.',
    basis: 'Official framework (RTE Act, 2009 Section 21)',
  },
  {
    term: 'Official Record vs Community Observation',
    meaning:
      'An official record is published by a government department, education officer, or food-safety authority. A community observation is an unverified note shared by a parent or resident asking an authority to check something — it is never treated as a proven violation.',
    basis: 'Civic Help Setu plain-language standard',
  },
  {
    term: 'BEO / DEO / BSA / Zonal DDE',
    meaning:
      'Block and District Education Officers who supervise school meal implementation locally. Exact designations vary by state (for example, BSA in Uttar Pradesh, Zonal DDE in Delhi, Kendra Pramukh in Maharashtra, SI of Schools in West Bengal).',
    basis: 'State education administration terminology',
  },
  {
    term: 'Centralized Kitchen vs On-Site Kitchen',
    meaning:
      'Some urban schools receive cooked meals from a centralized kitchen while rural and many town schools cook meals on school premises. Hygiene and supplier-level checks may involve different contact officers.',
    basis: 'General civic guidance',
  },
  {
    term: 'Masked Complaint Reference',
    meaning:
      'A privacy safeguard that hides all but the last 4 characters of a complaint/docket number you type (for example ******8472) so shared screens and printed notes do not expose active tracking IDs.',
    basis: 'Privacy protection feature',
  },
]);
