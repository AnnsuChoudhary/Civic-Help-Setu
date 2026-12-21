/**
 * Multilingual UI messages for Consumer Product Recall and Unsafe Goods Public Alert Aggregator (#3823).
 *
 * Matches Civic Help Setu LanguageContext locales:
 * - en: English (complete reference dictionary)
 * - hi: Hindi (complete core UI labels & banners)
 * - bn: Bengali (core headings & status labels; missing keys transparently fall back to English)
 * - ta: Tamil (core headings & status labels; missing keys transparently fall back to English)
 */

export const RECALL_SUPPORTED_LOCALES = Object.freeze(['en', 'hi', 'bn', 'ta']);

export const RECALL_MESSAGES = Object.freeze({
  en: Object.freeze({
    'page.eyebrow': 'Consumer Safety & Recall Watch',
    'page.title': 'Consumer Product Recall & Unsafe Goods Alert Aggregator',
    'page.subtitle':
      'Jurisdiction-aware lookup of dated regulator and manufacturer recall notices, model/batch matching, supersession history, and private safety checklists.',
    'notice.boundaryTitle': 'Informational Safety Tool — Not Legal Advice or Compensation Ruling',
    'notice.boundaryBody':
      'This guide covers selected official notices from BIS and manufacturers. Check the issuer for changes. It never invents deadlines, refund amounts, or legal entitlements, and never declares a product safe when batch or source data is incomplete.',
    'notice.separationBanner':
      'Official Records vs. User Observations: Official regulator/manufacturer notices carry dated source URLs and verification dates. User-submitted observations are strictly separated, marked unverified, and require human review before any record change.',
    'notice.privacyBanner':
      'Privacy & Zero-Credential Policy: Never enter passwords, API keys, Aadhaar/PAN, phone numbers, emails, or bank/UPI details. Private evidence notes and checklists stay strictly on this device.',
    'notice.translationFallback':
      'Some interface labels are unavailable in your selected language and are shown in English. Official legal notice citations remain in their published language.',
    'controls.plainLanguage': 'Plain-language mode',
    'controls.lowBandwidth': 'Low-bandwidth compact mode',
    'controls.glossary': 'Contextual Safety Glossary',
    'journey.heading': 'Step-by-Step Safety & Action Journey',
    'matcher.heading': 'Check Your Product Model & Batch / Lot Code',
    'matcher.modelLabel': 'Model / SKU code (optional)',
    'matcher.batchLabel': 'Batch / Lot code on label',
    'matcher.checkButton': 'Check selected or all notices',
    'matcher.clearButton': 'Clear check',
    'filters.heading': 'Filter Official Recall Notices',
    'filters.stateLabel': 'State / Union Territory',
    'filters.districtLabel': 'District',
    'filters.categoryLabel': 'Product category',
    'filters.authorityLabel': 'Issuing authority',
    'filters.statusLabel': 'Notice status',
    'filters.searchLabel': 'Search product, brand, or notice ID',
    'filters.groupDuplicates': 'Group duplicate notices',
    'filters.reset': 'Reset filters',
    'filters.share': 'Copy safe filter link',
    'results.heading': 'Official Recall & Unsafe Goods Notices',
    'status.published_notice': 'Published notice · confirm current status',
    'status.active_recall': 'Active Recall',
    'status.amended': 'Amended Notice',
    'status.superseded': 'Superseded (Replaced)',
    'status.closed_resolved': 'Closed / Resolved',
    'status.conflicting_notice': 'Conflicting Notice — Human Review',
    'status.awaiting_verification': 'Awaiting Verification',
    'status.unavailable': 'Source Unavailable',
    'status.staleTag': 'Verification > 180 days old — re-verify',
    'workspace.heading': 'Private Case Checklist, Evidence Notes & Printable Summary',
    'workspace.printButton': 'Print Case Summary',
    'workspace.saveNoteButton': 'Save Local Note',
    'workspace.exportJson': 'Export Local Case (JSON)',
    'workspace.deleteNote': 'Delete Note',
    'workspace.deleteAll': 'Clear All Local Data',
    'observations.heading': 'User-Submitted Observations (Unverified — Separate From Official Data)',
    'review.heading': 'Human Review Queue & Audit History',
    'state.loading': 'Loading official recall notices…',
    'state.offline':
      'Offline mode active: cached recall notices, glossary, and your local notes remain usable. External official source links require internet access.',
    'state.lookupError':
      'Official recall lookup failed or timed out. Cached baseline notices are unavailable for this query; retry or check the official regulator portal directly.',
    'state.retry': 'Retry lookup',
    'state.empty': 'No official recall notices match your current filters.',
  }),

  hi: Object.freeze({
    'page.eyebrow': 'उपभोक्ता सुरक्षा एवं रिकॉल चेतावनी',
    'page.title': 'उपभोक्ता उत्पाद रिकॉल और असुरक्षित वस्तु सार्वजनिक चेतावनी पोर्टल',
    'page.subtitle':
      'राज्य/केंद्र स्तर की आधिकारिक रिकॉल सूचनाएं, मॉडल/बैच जांच, संशोधन इतिहास और निजी सुरक्षा चेकलिस्ट।',
    'notice.boundaryTitle': 'केवल सुरक्षा जानकारी — कानूनी निर्णय या मुआवजा आदेश नहीं',
    'notice.boundaryBody':
      'यह सेवा नियामक (CCPA, FSSAI, BIS, CDSCO, राज्य FDA) और निर्माता की दिनांकित सूचनाओं का सारांश दिखाती है। यह कभी भी अंतिम तिथि, शुल्क या कानूनी पात्रता का अनुमान नहीं लगाती।',
    'notice.separationBanner':
      'आधिकारिक रिकॉर्ड बनाम उपयोगकर्ता टिप्पणी: आधिकारिक सूचनाओं में दिनांकित स्रोत URL होता है। उपयोगकर्ता टिप्पणियां अलग रखी जाती हैं और मानव समीक्षा से पहले असत्यापित रहती हैं।',
    'notice.privacyBanner':
      'गोपनीयता नियम: कभी भी पासवर्ड, टोकन, आधार/पैन, फोन नंबर या ईमेल दर्ज न करें। निजी नोट्स और चेकलिस्ट केवल इस डिवाइस में रहते हैं।',
    'notice.translationFallback':
      'कुछ लेबल हिन्दी में उपलब्ध न होने पर अंग्रेज़ी में दिखाए गए हैं। मूल आधिकारिक नियम उद्धरण प्रकाशित भाषा में रहते हैं।',
    'controls.plainLanguage': 'सरल भाषा मोड',
    'controls.lowBandwidth': 'कम-डेटा संक्षिप्त मोड',
    'controls.glossary': 'सुरक्षा शब्दावली (Glossary)',
    'journey.heading': 'चरण-दर-चरण सुरक्षा और कार्रवाई मार्गदर्शन',
    'matcher.heading': 'अपना उत्पाद मॉडल और बैच / लॉट कोड जांचें',
    'matcher.modelLabel': 'मॉडल / SKU कोड (वैकल्पिक)',
    'matcher.batchLabel': 'लेबल पर लिखा बैच / लॉट कोड',
    'matcher.checkButton': 'नोटिस से मिलान जांचें',
    'matcher.clearButton': 'जांच साफ़ करें',
    'filters.heading': 'आधिकारिक रिकॉल सूचनाएं फ़िल्टर करें',
    'filters.stateLabel': 'राज्य / केंद्र शासित प्रदेश',
    'filters.districtLabel': 'जिला',
    'filters.categoryLabel': 'उत्पाद श्रेणी',
    'filters.authorityLabel': 'जारीकर्ता प्राधिकरण',
    'filters.statusLabel': 'सूचना स्थिति',
    'filters.searchLabel': 'उत्पाद, ब्रांड या सूचना संख्या खोजें',
    'filters.groupDuplicates': 'डुप्लिकेट सूचनाएं समूहित करें',
    'filters.reset': 'फ़िल्टर रीसेट करें',
    'filters.share': 'सुरक्षित फ़िल्टर लिंक कॉपी करें',
    'results.heading': 'आधिकारिक रिकॉल और असुरक्षित वस्तु सूचनाएं',
    'status.active_recall': 'सक्रिय रिकॉल',
    'status.amended': 'संशोधित सूचना',
    'status.superseded': 'प्रतिस्थापित (पुरानी सूचना)',
    'status.closed_resolved': 'बंद / निस्तारित',
    'status.conflicting_notice': 'परस्पर विरोधी सूचना — मानव समीक्षा',
    'status.awaiting_verification': 'सत्यापन लंबित',
    'status.unavailable': 'स्रोत अनुपलब्ध',
    'status.staleTag': 'सत्यापन 180 दिन से पुराना — पुनः जांचें',
    'workspace.heading': 'निजी केस चेकलिस्ट, प्रमाण नोट्स और प्रिंट करने योग्य सारांश',
    'workspace.printButton': 'केस सारांश प्रिंट करें',
    'workspace.saveNoteButton': 'स्थानीय नोट सहेजें',
    'workspace.exportJson': 'स्थानीय केस एक्सपोर्ट करें (JSON)',
    'workspace.deleteNote': 'नोट हटाएं',
    'workspace.deleteAll': 'सभी स्थानीय डेटा साफ़ करें',
    'observations.heading': 'उपयोगकर्ता टिप्पणियां (असत्यापित — आधिकारिक डेटा से अलग)',
    'review.heading': 'मानव समीक्षा कतार और ऑडिट इतिहास',
    'state.loading': 'आधिकारिक रिकॉल सूचनाएं लोड हो रही हैं…',
    'state.offline':
      'ऑफ़लाइन मोड सक्रिय: सहेजी गई सूचनाएं, शब्दावली और आपके स्थानीय नोट्स उपलब्ध हैं।',
    'state.lookupError':
      'आधिकारिक रिकॉल खोज विफल रही। कृपया पुनः प्रयास करें या सीधे नियामक पोर्टल देखें।',
    'state.retry': 'पुनः प्रयास करें',
    'state.empty': 'वर्तमान फ़िल्टर से कोई आधिकारिक रिकॉल सूचना नहीं मिली।',
  }),

  bn: Object.freeze({
    'page.eyebrow': 'ভোক্তা সুরক্ষা ও রিকল সতর্কতা',
    'page.title': 'ভোক্তা পণ্য রিকল ও অনিরাপদ পণ্য সতর্কতা সমাহারক',
    'notice.boundaryTitle': 'শুধুমাত্র তথ্যমূলক নিরাপত্তা টুল — আইনি সিদ্ধান্ত নয়',
    'controls.plainLanguage': 'সহজ ভাষা মোড',
    'controls.lowBandwidth': 'কম-ব্যান্ডউইথ কম্প্যাক্ট মোড',
    'controls.glossary': 'সুরক্ষা শব্দকোষ',
    'results.heading': 'সরকারি রিকল ও অনিরাপদ পণ্যের বিজ্ঞপ্তি',
    'workspace.printButton': 'কেস সারাংশ প্রিন্ট করুন',
    'state.loading': 'রিকল বিজ্ঞপ্তি লোড হচ্ছে…',
    'state.retry': 'আবার চেষ্টা করুন',
    'state.empty': 'বর্তমান ফিল্টারে কোনো সরকারি রিকল বিজ্ঞপ্তি পাওয়া যায়নি।',
  }),

  ta: Object.freeze({
    'page.eyebrow': 'நுகர்வோர் பாதுகாப்பு & திரும்பப் பெறல் எச்சரிக்கை',
    'page.title': 'நுகர்வோர் பொருள் திரும்பப் பெறல் மற்றும் பாதுகாப்பற்ற பொருள் எச்சரிக்கை தொகுப்பி',
    'notice.boundaryTitle': 'தகவல் பாதுகாப்புக் கருவி மட்டுமே — சட்ட ஆலோசனை அல்ல',
    'controls.plainLanguage': 'எளிய மொழி முறை',
    'controls.lowBandwidth': 'குறைந்த அலைவரிசை சுருக்க முறை',
    'controls.glossary': 'பாதுகாப்பு சொற்களஞ்சியம்',
    'results.heading': 'அதிகாரப்பூர்வ திரும்பப் பெறல் அறிவிப்புகள்',
    'workspace.printButton': 'வழக்குச் சுருக்கத்தை அச்சிடு',
    'state.loading': 'திரும்பப் பெறல் அறிவிப்புகள் ஏற்றப்படுகின்றன…',
    'state.retry': 'மீண்டும் முயற்சிக்கவும்',
    'state.empty': 'தற்போதைய வடிகட்டிகளுக்குப் பொருந்தும் அறிவிப்புகள் இல்லை.',
  }),
});

export function getRecallTranslationCoverage(locale = 'en') {
  const baseKeys = Object.keys(RECALL_MESSAGES.en);
  const dict = RECALL_MESSAGES[locale] || RECALL_MESSAGES.en;
  const translatedCount = baseKeys.filter((k) => typeof dict[k] === 'string' && dict[k].trim() !== '').length;
  return {
    locale: RECALL_SUPPORTED_LOCALES.includes(locale) ? locale : 'en',
    translatedCount,
    totalKeys: baseKeys.length,
    isPartialFallback: locale !== 'en' && translatedCount < baseKeys.length,
  };
}

export function resolveRecallMessage(locale, key, fallback = '') {
  const dict = RECALL_MESSAGES[locale] || RECALL_MESSAGES.en;
  if (typeof dict[key] === 'string' && dict[key].trim() !== '') {
    return dict[key];
  }
  if (typeof RECALL_MESSAGES.en[key] === 'string') {
    return RECALL_MESSAGES.en[key];
  }
  return fallback || key;
}
