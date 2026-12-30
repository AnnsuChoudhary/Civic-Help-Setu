/**
 * @file translations.js
 * @description Bilingual UI copy (English and Hindi) for Essential Medicine
 * Availability and Public Hospital Stock-Out Reporting (#6932).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

const COPY = Object.freeze({
  en: {
    eyebrow: 'Public Health · Navigation Guide',
    badge: 'Independent Informational Guide',
    title: 'Essential Medicine Availability & Public Hospital Stock-Out Reporting',
    subtitle:
      'Jurisdiction-aware guidance to confirm facility-tier responsibility, prepare non-personal documentation, understand escalation stages, and review verified official portals with source freshness dates.',
    scopeBannerTitle: 'Information & Navigation Aid Only — Not a Government Service',
    scopeBannerBody:
      'Civic Help Setu does not supply medicines, confirm live hospital counter stock, submit or approve grievances, recommend medication substitutes or dosage changes, dispatch emergency care, or guarantee outcomes.',
    clinicalSafetyTitle: 'Clinical & Emergency Boundary',
    clinicalSafetyBody:
      'For life-threatening emergencies, call 112 immediately or go to the nearest emergency department. Never substitute, stop, or alter prescribed medicines based on an online guide — always consult the prescribing Medical Officer.',
    offlineNotice:
      'You appear to be offline. Saved local notes and bundled reference guidance remain available, but external government links require connectivity.',
    clearLocalData: 'Clear all local data',
    localClearedMsg: 'All locally stored preferences, checklist marks, and follow-up notes were cleared.',
    tabs: {
      route: 'Guided Route',
      stages: 'Process & Status',
      checklist: 'Docs & Draft',
      tracker: 'Local Tracker',
      escalation: 'Escalation',
      sources: 'Official Sources',
      correction: 'Report Gap',
      glossary: 'Glossary',
    },
  },
  hi: {
    eyebrow: 'जन स्वास्थ्य · मार्गदर्शन सहायक',
    badge: 'स्वतंत्र सूचना मार्गदर्शिका',
    title: 'आवश्यक दवा उपलब्धता एवं सरकारी अस्पताल स्टॉक-आउट रिपोर्टिंग',
    subtitle:
      'सही प्राधिकरण पहचानने, बिना व्यक्तिगत पहचान वाले दस्तावेज़ तैयार करने, शिकायत के चरण समझने और सत्यापित सरकारी पोर्टल व तिथि जाँचने के लिए राज्य-वार मार्गदर्शिका।',
    scopeBannerTitle: 'केवल सूचना एवं मार्गदर्शन — सरकारी सेवा नहीं',
    scopeBannerBody:
      'Civic Help Setu दवा उपलब्ध नहीं कराता, लाइव अस्पताल स्टॉक की पुष्टि नहीं करता, शिकायत दर्ज/स्वीकृत नहीं करता, दवा का विकल्प या खुराक बदलाव नहीं सुझाता, और न ही किसी परिणाम की गारंटी देता है।',
    clinicalSafetyTitle: 'चिकित्सीय एवं आपातकालीन सीमा',
    clinicalSafetyBody:
      'गंभीर आपात स्थिति में तुरंत 112 पर कॉल करें या निकटतम आपातकालीन विभाग में जाएँ। किसी भी ऑनलाइन मार्गदर्शिका के आधार पर दवा बदलें, रोकें या खुराक संशोधित न करें — हमेशा अपने चिकित्सक से सलाह लें।',
    offlineNotice:
      'आप ऑफ़लाइन प्रतीत होते हैं। स्थानीय नोट्स और पहले से सहेजे गए नियम उपलब्ध हैं, लेकिन बाहरी सरकारी लिंक के लिए इंटरनेट आवश्यक है।',
    clearLocalData: 'सारा स्थानीय डेटा हटाएँ',
    localClearedMsg: 'ब्राउज़र में सहेजी गई सभी प्राथमिकताएँ, चेकलिस्ट और फॉलो-अप नोट्स हटा दिए गए।',
    tabs: {
      route: 'मार्गदर्शित चरण',
      stages: 'प्रक्रिया व स्थिति',
      checklist: 'दस्तावेज़ व ड्राफ्ट',
      tracker: 'स्थानीय ट्रैकर',
      escalation: 'शिकायत स्तर',
      sources: 'सरकारी स्रोत',
      correction: 'सुधार रिपोर्ट',
      glossary: 'शब्दावली',
    },
  },
});

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
