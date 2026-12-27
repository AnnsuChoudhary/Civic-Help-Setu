/**
 * @file translations.js
 * @description Plain-language UI strings (English & Hindi) and regulatory glossary
 * for the District Air Pollution Industrial Complaint & Action-Taken Disclosure Tracker.
 */

export const TRANSLATIONS = {
  en: {
    eyebrow: 'Air Quality Accountability',
    badge: 'Local-Only Demo & Official Guide',
    title: 'District Air Pollution Industrial Complaint & Action-Taken Disclosure Tracker',
    subtitle:
      'Identify the right pollution regulator, prepare privacy-safe complaint notes locally, review evidence safety guidance, and follow published inspection or action-taken disclosures with visible source dates.',
    disclaimerTitle: 'Important non-submission & source notice',
    disclaimerBody:
      'This tool is not a government submission portal, does not file complaints on your behalf, and does not verify eligibility or live compliance status. No live government feed is connected — sample disclosures below are clearly labeled fictional examples.',
    tabs: {
      disclosures: 'Inspection & Action Disclosures',
      routing: 'Find Authority & Evidence Safety',
      draft: 'Local Complaint Note Builder',
      sources: 'Official Sources & Glossary',
    },
    stats: {
      total: 'Total records',
      fresh: 'Verified & current',
      stale: 'Stale (>180d)',
      unavailable: 'Unavailable',
      attention: 'Needs review',
    },
    filtersHeading: 'Filter published sample disclosures',
    searchLabel: 'Search unit code, sector, district or outcome',
    stateLabel: 'State / UT',
    districtLabel: 'District',
    categoryLabel: 'Pollution category',
    tierLabel: 'Authority tier',
    statusLabel: 'Disclosure status',
    resetFilters: 'Reset filters',
    allStates: 'All states',
    allDistricts: 'All districts',
    allCategories: 'All categories',
    allTiers: 'All tiers',
    allStatuses: 'All statuses',
    previewOffline: 'Preview offline mode',
    exitOffline: 'Exit offline preview',
    simulateError: 'Simulate source outage',
    offlineBanner:
      'Offline preview active: Showing locally bundled official reference links and fictional sample records. Live official portals cannot be checked offline.',
    emergencyBanner:
      'Acute chemical odour, gas leak, or respiratory emergency? Move upwind immediately, protect children/elders, seek medical care, and dial 112. Do not wait to file an online note.',
  },
  hi: {
    eyebrow: 'वायु गुणवत्ता जवाबदेही',
    badge: 'स्थानीय डेमो और आधिकारिक मार्गदर्शिका',
    title: 'जिला वायु प्रदूषण औद्योगिक शिकायत एवं कार्रवाई प्रकटीकरण ट्रैकर',
    subtitle:
      'सही प्रदूषण नियामक की पहचान करें, गोपनीयता-सुरक्षित शिकायत नोट स्थानीय रूप से तैयार करें, साक्ष्य सुरक्षा दिशानिर्देश पढ़ें और स्रोत तिथियों के साथ प्रकाशित निरीक्षण/कार्रवाई रिपोर्ट देखें।',
    disclaimerTitle: 'महत्वपूर्ण सूचना (आधिकारिक आवेदन पोर्टल नहीं)',
    disclaimerBody:
      'यह टूल कोई सरकारी शिकायत पोर्टल नहीं है, आपकी ओर से शिकायत दर्ज नहीं करता, और न ही पात्रता या लाइव अनुपालन स्थिति की पुष्टि करता है। कोई लाइव सरकारी फ़ीड जुड़ा नहीं है — नीचे दिए गए नमूना रिकॉर्ड स्पष्ट रूप से काल्पनिक उदाहरण हैं।',
    tabs: {
      disclosures: 'निरीक्षण और कार्रवाई रिपोर्ट',
      routing: 'अधिकारी खोजें व साक्ष्य सुरक्षा',
      draft: 'स्थानीय शिकायत नोट निर्माता',
      sources: 'आधिकारिक स्रोत व शब्दावली',
    },
    stats: {
      total: 'कुल रिकॉर्ड',
      fresh: 'सत्यापित व वर्तमान',
      stale: 'पुराने (>180 दिन)',
      unavailable: 'अनुपलब्ध',
      attention: 'समीक्षा आवश्यक',
    },
    filtersHeading: 'प्रकाशित नमूना रिपोर्ट फ़िल्टर करें',
    searchLabel: 'यूनिट कोड, क्षेत्र, जिला या परिणाम खोजें',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    districtLabel: 'जिला',
    categoryLabel: 'प्रदूषण श्रेणी',
    tierLabel: 'प्राधिकरण स्तर',
    statusLabel: 'रिपोर्ट स्थिति',
    resetFilters: 'फ़िल्टर रीसेट करें',
    allStates: 'सभी राज्य',
    allDistricts: 'सभी जिले',
    allCategories: 'सभी श्रेणियाँ',
    allTiers: 'सभी स्तर',
    allStatuses: 'सभी स्थितियाँ',
    previewOffline: 'ऑफ़लाइन मोड देखें',
    exitOffline: 'ऑफ़लाइन मोड बंद करें',
    simulateError: 'स्रोत व्यवधान जाँचें',
    offlineBanner:
      'ऑफ़लाइन पूर्वावलोकन सक्रिय है: केवल स्थानीय रूप से उपलब्ध आधिकारिक संदर्भ लिंक और काल्पनिक नमूना रिकॉर्ड दिखाए जा रहे हैं।',
    emergencyBanner:
      'तीव्र रासायनिक गंध, गैस रिसाव या सांस लेने में गंभीर समस्या? तुरंत हवा के विपरीत सुरक्षित स्थान पर जाएं, चिकित्सा सहायता लें और 112 पर कॉल करें।',
  },
};

export const GLOSSARY_TERMS = [
  {
    term: 'CPCB',
    fullName: 'Central Pollution Control Board',
    meaning: 'National statutory body under MoEFCC that sets air-quality standards, runs SAMEER/PRANA/OCEMS guidance, and handles severe escalations.',
  },
  {
    term: 'SPCB / PCC',
    fullName: 'State Pollution Control Board / Pollution Control Committee',
    meaning: 'State or UT authority that grants industrial consents, inspects factories, tests stack emissions, and issues closure or repair notices.',
  },
  {
    term: 'CAQM',
    fullName: 'Commission for Air Quality Management (NCR & Adjoining Areas)',
    meaning: 'Regional statutory commission covering Delhi NCR and adjoining districts in Haryana, Uttar Pradesh, and Rajasthan, including GRAP enforcement.',
  },
  {
    term: 'CTE / CTO',
    fullName: 'Consent to Establish / Consent to Operate',
    meaning: 'Mandatory approvals granted by an SPCB/PCC before an industrial unit is built (CTE) or allowed to run (CTO).',
  },
  {
    term: 'OCEMS',
    fullName: 'Online Continuous Emission Monitoring System',
    meaning: 'Sensor system mandated on high-polluting industries to stream real-time stack emission data to CPCB/SPCB servers.',
  },
  {
    term: 'GRAP',
    fullName: 'Graded Response Action Plan',
    meaning: 'Emergency set of escalating pollution restrictions enforced in Delhi NCR based on Air Quality Index (AQI) bands.',
  },
  {
    term: 'NCAP / PRANA',
    fullName: 'National Clean Air Programme / Portal for Regulation of Air-Pollution in Non-Attainment Cities',
    meaning: 'National programme and monitoring portal tracking city-level air-quality improvement plans and disclosures.',
  },
  {
    term: 'NGT',
    fullName: 'National Green Tribunal',
    meaning: 'Specialized environmental court for substantial disputes, enforcement of environmental laws, and oversight of action-taken reports.',
  },
];
