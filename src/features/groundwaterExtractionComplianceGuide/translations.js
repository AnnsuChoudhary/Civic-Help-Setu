/**
 * Bilingual UI strings (en / hi) and regulatory glossary for the Groundwater
 * Extraction Permission and Borewell Compliance Guide (#6856).
 */

export const TRANSLATIONS = {
  en: {
    eyebrow: 'Civic Information & Compliance Navigation',
    title: 'Groundwater Extraction Permission and Borewell Compliance Guide',
    subtitle:
      'Identify the likely central (CGWA), state (SGWA), or district regulator for your groundwater use, review renewal and reporting duties, compare national vs. state rules, and inspect official source freshness.',
    badge: 'Information Aid Only',
    skipToMain: 'Skip to main compliance workflow',
    languageLabel: 'Language',
    scopeHeading: 'Important Scope & Non-Government Disclaimer',
    scopeBody:
      'Civic Help Setu is an independent informational and navigation aid — not a government agency, legal opinion, permit issuer, emergency dispatch service, or guarantee of eligibility or NOC approval. Nothing entered here is sent to CGWA, any State authority, or any server.',
    storageHeading: 'Privacy & Browser-Only Storage',
    storageBody:
      'No personal name, Aadhaar, PAN, phone, email, exact coordinates, plot/khasra number, or borewell ID is collected. Optional compliance reminders are automatically redacted and stored solely in this browser\'s localStorage. Clear all saved data anytime.',
    offlineNotice:
      'You appear to be offline. Cached reference guidance and local notes remain available, but external government portals cannot be opened until connectivity returns.',
    tabs: {
      pathway: '1. Pathway Finder',
      renewal: '2. Renewal & Reporting',
      matrix: '3. National vs State Rules',
      tracker: '4. Local Compliance Log',
      sources: '5. Official Sources',
      report: '6. Report Outdated Info',
      glossary: '7. Glossary & Limits',
    },
    demoControlsLabel: 'Preview UI states (accessibility & QA)',
    showLoading: 'Preview Loading',
    showEmpty: 'Preview Empty Filter',
    showError: 'Preview Error',
    resetView: 'Reset Normal View',
    lastCatalogReview: 'Catalog last reviewed',
    ruleVersion: 'Rule reference version',
  },
  hi: {
    eyebrow: 'नागरिक जानकारी और अनुपालन मार्गदर्शन',
    title: 'भूजल निकासी अनुमति और बोरवेल अनुपालन गाइड',
    subtitle:
      'अपने भूजल उपयोग के लिए संभावित केंद्रीय (CGWA), राज्य (SGWA) या जिला नियामक की पहचान करें, नवीनीकरण और रिपोर्टिंग दायित्व देखें, राष्ट्रीय बनाम राज्य नियमों की तुलना करें और आधिकारिक स्रोतों की ताज़गी जांचें।',
    badge: 'केवल सूचनात्मक सहायता',
    skipToMain: 'मुख्य कार्यप्रवाह पर जाएँ',
    languageLabel: 'भाषा',
    scopeHeading: 'महत्वपूर्ण सीमा और गैर-सरकारी अस्वीकरण',
    scopeBody:
      'सिविक हेल्प सेतु एक स्वतंत्र सूचनात्मक मार्गदर्शन मंच है — यह सरकारी एजेंसी, कानूनी निर्धारण, अनुमति जारीकर्ता, आपातकालीन सेवा या पात्रता/NOC स्वीकृति की गारंटी नहीं है। यहाँ दर्ज जानकारी किसी सरकारी पोर्टल या सर्वर पर नहीं भेजी जाती।',
    storageHeading: 'गोपनीयता और केवल-ब्राउज़र स्टोरेज',
    storageBody:
      'नाम, आधार, पैन, फ़ोन, ईमेल, सटीक निर्देशांक, खसरा/प्लॉट संख्या या बोरवेल आईडी नहीं माँगी जाती। वैकल्पिक अनुपालन नोट्स सहेजने से पहले संवेदनशील पहचान छिपाई जाती है और केवल आपके ब्राउज़र के localStorage में रखा जाता है।',
    offlineNotice:
      'आप ऑफ़लाइन प्रतीत होते हैं। सहेजी गई संदर्भ जानकारी और स्थानीय नोट्स उपलब्ध हैं, परंतु बाहरी सरकारी पोर्टल ऑनलाइन होने पर ही खुलेंगे।',
    tabs: {
      pathway: '1. अनुमति मार्ग खोजें',
      renewal: '2. नवीनीकरण व रिपोर्टिंग',
      matrix: '3. राष्ट्रीय बनाम राज्य नियम',
      tracker: '4. स्थानीय अनुपालन लॉग',
      sources: '5. आधिकारिक स्रोत',
      report: '6. पुरानी जानकारी रिपोर्ट करें',
      glossary: '7. शब्दावली व सीमाएँ',
    },
    demoControlsLabel: 'UI स्थिति पूर्वावलोकन (सुलभता एवं जांच)',
    showLoading: 'लोडिंग देखें',
    showEmpty: 'खाली परिणाम देखें',
    showError: 'त्रुटि देखें',
    resetView: 'सामान्य दृश्य पर लौटें',
    lastCatalogReview: 'कैटलॉग अंतिम समीक्षा',
    ruleVersion: 'नियम संदर्भ संस्करण',
  },
};

export const GLOSSARY_TERMS = [
  {
    term: 'CGWA (Central Ground Water Authority)',
    definition:
      'Constituted under Section 3(3) of the Environment (Protection) Act, 1986. Directly regulates groundwater extraction in States/UTs without a notified State Ground Water Authority.',
  },
  {
    term: 'CGWB (Central Ground Water Board)',
    definition:
      'Technical and scientific body under the Ministry of Jal Shakti responsible for hydrogeological mapping, groundwater assessment (with states), and monitoring.',
  },
  {
    term: 'SGWA (State Ground Water Authority)',
    definition:
      'State or UT statutory authority established under state legislation (such as Karnataka, Maharashtra, Punjab, Haryana, UP, Kerala, Goa, Telangana, Andhra Pradesh, West Bengal, Tamil Nadu, or Delhi frameworks) that sets and enforces state-specific rules.',
  },
  {
    term: 'Bhu-Neer Portal',
    definition:
      'Centralized online portal (cgwa-bhuneer.mowr.gov.in) launched by CGWA/NIC for groundwater NOC applications, compliance tracking, and migration from the legacy NOCAP portal.',
  },
  {
    term: 'IN-GRES',
    definition:
      'India-Groundwater Resource Estimation System (ingres.iith.ac.in), developed by CGWB and IIT Hyderabad to publish block/taluk/mandal groundwater assessment categories.',
  },
  {
    term: 'NOC (No Objection Certificate)',
    definition:
      'Prior statutory permission issued by CGWA or the competent State authority allowing groundwater abstraction subject to volume, validity, metering, recharge, and reporting conditions.',
  },
  {
    term: 'KLD (Kilolitres per Day)',
    definition:
      'Unit of extraction volume equal to cubic metres per day (1 KLD = 1 m³/day = 1,000 litres/day). Thresholds for exemptions, telemetry, and water audits often depend on KLD.',
  },
  {
    term: 'Assessment Unit Categories',
    definition:
      'Blocks, taluks, mandals, or watersheds classified as Safe, Semi-Critical, Critical, Over-Exploited, or Saline based on the Dynamic Ground Water Resources assessment.',
  },
  {
    term: 'Notified Area',
    definition:
      'A district, block, taluk, watershed, or zone formally notified by CGWA or a State authority for stricter regulation, registration of existing wells, or prohibition of new extraction.',
  },
  {
    term: 'Digital Flow Meter & Telemetry',
    definition:
      'Tamper-proof water flow meter (usually with non-resettable totalizer) and telemetry module transmitting extraction data to the regulator, typically calibrated periodically as required in NOC conditions.',
  },
  {
    term: 'Piezometer / DWLR',
    definition:
      'Dedicated observation well fitted with a Digital Water Level Recorder (DWLR) to track groundwater-table fluctuations around higher-volume abstraction sites.',
  },
  {
    term: 'Water Audit',
    definition:
      'Independent assessment of water intake, usage efficiency, recycling, and losses. Under central CGWA guidelines, high-volume users (commonly above 100 KLD — confirm your NOC letter) face mandatory audit obligations.',
  },
  {
    term: 'Environmental Compensation (EC)',
    definition:
      'Monetary charge assessed under regulatory orders for illegal, unpermitted, or lapsed groundwater extraction or breach of NOC conditions. Always verify official calculation schedules.',
  },
  {
    term: 'WALTA',
    definition:
      'Water, Land and Trees Act framework adopted in Andhra Pradesh and Telangana covering well/borewell permissions, drilling rig registration, and conservation controls.',
  },
];
