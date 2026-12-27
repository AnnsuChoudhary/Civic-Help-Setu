/**
 * @file translations.js
 * @description Plain-language English (en) and Hindi (hi) UI copy and maritime
 * civic glossary for the State Coastal Fisher Safety Alert Hub (#6484).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
]);

export const UI_COPY = Object.freeze({
  en: {
    eyebrow: 'Civic Safety Reference Hub',
    title: 'Coastal Fisher Safety Alert, Weather Advisory & Harbour Closure Hub',
    subtitle:
      'Unified reference linking official weather/ocean bulletins, harbour closure notices, fisheries advisories, and authorized emergency contacts with clear issue and expiry times.',
    boundaryTitle: 'Important Safety & Non-Advisory Notice',
    boundaryBody:
      'This hub does NOT generate independent weather, cyclone, or navigation warnings, does NOT declare waters safe or fishing permitted, and does NOT submit applications or verify eligibility. Always open the linked official government source before any sea trip.',
    demoNotice:
      'All alert/closure cards below are privacy-safe illustrative sample records demonstrating active, superseded, conflicting, expired, incomplete, stale, and unavailable source states. Official portal URLs and listed control room references are real government sources with visible verification dates.',
    tabs: {
      alerts: 'Alerts & Closures',
      contacts: 'Emergency Contacts',
      authority: 'Authority & Steps',
      sources: 'Official Sources',
      tracker: 'Reference Tracker',
      print: 'Low-Bandwidth Sheet',
    },
    filters: {
      state: 'Coastal State / UT',
      category: 'Notice Type',
      status: 'Lifecycle Status',
      search: 'Search harbour, district, or authority',
      searchPlaceholder: 'e.g. Ratnagiri, high-wave, INCOIS...',
      includeSuperseded: 'Show superseded older versions',
      allStates: 'All states / UTs',
      allCategories: 'All notice types',
      allStatuses: 'All statuses',
      reset: 'Clear filters',
    },
    categories: {
      coastal_safety_alert: 'Coastal Safety Alert',
      weather_advisory: 'Weather Advisory',
      harbour_closure: 'Harbour Closure',
      fisheries_advisory: 'Fisheries Advisory',
    },
    statuses: {
      active: 'Active (within listed window)',
      expired: 'Expired — check fresh bulletin',
      superseded: 'Superseded (replaced)',
      conflicting: 'Conflict — verify officially',
      expiry_unconfirmed: 'Expiry not confirmed',
      unavailable: 'Source unavailable',
      stale: 'Stale verification',
      invalid_time: 'Invalid date/time',
    },
    simulateOffline: 'Simulate Unavailable Feed',
    restoreFeed: 'Restore Sample Feed',
    retryFeed: 'Retry Loading Feed',
    glossaryTitle: 'Plain-Language Maritime Terms',
    printAction: 'Print Summary Sheet',
    copyAction: 'Copy Plain-Text Summary',
    copied: 'Summary copied (masked references only).',
  },
  hi: {
    eyebrow: 'नागरिक सुरक्षा संदर्भ केंद्र',
    title: 'तटीय मछुआरा सुरक्षा चेतावनी, मौसम सलाह एवं बंदरगाह बंदी केंद्र',
    subtitle:
      'आधिकारिक मौसम/समुद्री बुलेटिन, बंदरगाह बंदी सूचनाएं, मत्स्य परामर्श और अधिकृत आपातकालीन संपर्क — जारी समय, समाप्ति समय और सत्यापन तिथि के साथ।',
    boundaryTitle: 'महत्वपूर्ण सुरक्षा और गैर-सलाह सूचना',
    boundaryBody:
      'यह केंद्र स्वतंत्र मौसम, चक्रवात या नौवहन चेतावनियाँ नहीं बनाता, समुद्र को सुरक्षित या मछली पकड़ने को अनुमति-प्राप्त घोषित नहीं करता, और न ही आवेदन जमा करता है या पात्रता सत्यापित करता है। समुद्र में जाने से पहले हमेशा लिंक किए गए आधिकारिक सरकारी स्रोत को देखें।',
    demoNotice:
      'नीचे दिए गए अलर्ट/बंदी कार्ड केवल गोपनीयता-सुरक्षित नमूना रिकॉर्ड हैं। आधिकारिक पोर्टल लिंक और सूचीबद्ध नियंत्रण कक्ष संदर्भ सत्यापन तिथियों के साथ वास्तविक सरकारी स्रोत हैं।',
    tabs: {
      alerts: 'चेतावनियाँ और बंदी',
      contacts: 'आपातकालीन संपर्क',
      authority: 'अधिकारी और चरण',
      sources: 'आधिकारिक स्रोत',
      tracker: 'संदर्भ ट्रैकर',
      print: 'सरल/प्रिंट शीट',
    },
    filters: {
      state: 'तटीय राज्य / केंद्र शासित प्रदेश',
      category: 'सूचना प्रकार',
      status: 'स्थिति',
      search: 'बंदरगाह, जिला या अधिकारी खोजें',
      searchPlaceholder: 'जैसे रत्नागिरी, हाई-वेव, INCOIS...',
      includeSuperseded: 'पुराने प्रतिस्थापित संस्करण दिखाएं',
      allStates: 'सभी राज्य / UT',
      allCategories: 'सभी सूचना प्रकार',
      allStatuses: 'सभी स्थितियाँ',
      reset: 'फ़िल्टर हटाएं',
    },
    categories: {
      coastal_safety_alert: 'तटीय सुरक्षा चेतावनी',
      weather_advisory: 'मौसम सलाह',
      harbour_closure: 'बंदरगाह बंदी',
      fisheries_advisory: 'मत्स्य परामर्श',
    },
    statuses: {
      active: 'सक्रिय (सूचीबद्ध अवधि में)',
      expired: 'समाप्त — नया बुलेटिन देखें',
      superseded: 'प्रतिस्थापित (नया संस्करण जारी)',
      conflicting: 'विरोधाभास — आधिकारिक पुष्टि करें',
      expiry_unconfirmed: 'समाप्ति समय अपुष्ट',
      unavailable: 'स्रोत अनुपलब्ध',
      stale: 'सत्यापन पुराना है',
      invalid_time: 'अमान्य तिथि/समय',
    },
    simulateOffline: 'अनुपलब्ध फ़ीड दिखाएं',
    restoreFeed: 'नमूना फ़ीड वापस लाएं',
    retryFeed: 'पुनः प्रयास करें',
    glossaryTitle: 'सरल भाषा में समुद्री शब्दावली',
    printAction: 'सारांश प्रिंट करें',
    copyAction: 'सादा-पाठ सारांश कॉपी करें',
    copied: 'सारांश कॉपी हो गया (केवल मास्क किए गए संदर्भ)।',
  },
});

export const MARITIME_GLOSSARY = Object.freeze([
  {
    term: 'Issue time vs Expiry time',
    en: 'Issue time is when the authority released the notice. Expiry time is when that bulletin window ends. An expired alert never guarantees calm seas.',
    hi: 'जारी समय वह समय है जब सूचना प्रकाशित हुई। समाप्ति समय उस अवधि का अंत है। समाप्त चेतावनी का अर्थ सुरक्षित समुद्र नहीं है।',
  },
  {
    term: 'Harbour closure vs Weather advisory',
    en: 'IMD/INCOIS publish weather and ocean warnings. A formal harbour closure or departure restriction is issued by the Port/Harbour or Fisheries authority.',
    hi: 'IMD/INCOIS मौसम और समुद्र की चेतावनियाँ देते हैं। बंदरगाह बंदी का औपचारिक आदेश बंदरगाह या मत्स्य विभाग जारी करता है।',
  },
  {
    term: 'Superseding notice (v1 → v2)',
    en: 'An updated bulletin that explicitly states it replaces an earlier notice for the same harbour/zone.',
    hi: 'नया बुलेटिन जो स्पष्ट रूप से बताता है कि उसने उसी क्षेत्र की पिछली सूचना को बदल दिया है।',
  },
  {
    term: 'Conflicting notices',
    en: 'Two active notices for the same harbour/zone with different expiry times and no replacement link. Always confirm with the issuing office.',
    hi: 'एक ही क्षेत्र के लिए अलग-अलग समाप्ति समय वाली दो सूचनाएं जिनमें प्रतिस्थापन लिंक नहीं है। हमेशा आधिकारिक कार्यालय से पुष्टि करें।',
  },
  {
    term: 'Seasonal fishing ban',
    en: 'An annual conservation restriction published by the state/central fisheries department, separate from short-term storm warnings.',
    hi: 'मत्स्य विभाग द्वारा जारी वार्षिक संरक्षण प्रतिबंध, जो अल्पकालिक तूफ़ान चेतावनी से अलग होता है।',
  },
]);
