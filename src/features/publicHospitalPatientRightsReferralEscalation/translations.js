/**
 * @file translations.js
 * @description Bilingual UI strings (English & Hindi) for Public Hospital
 * Patient Rights, Medical Records and Referral Escalation (#6930).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

const COPY = Object.freeze({
  en: {
    eyebrow: 'Public Health Rights · Information & Navigation Aid',
    title: 'Public Hospital Patient Rights, Medical Records & Referral Escalation',
    subtitle:
      'Identify the right central, state, district, or local-body authority, prepare privacy-safe document and record requests, understand referral and grievance stages, and inspect official source freshness.',
    badgeText: 'Not a Government Service',
    scopeBannerTitle: 'Information & Navigation Aid Only — Not a Government Service',
    scopeBannerBody:
      'Civic Help Setu does not deliver healthcare, approve record requests, arrange beds or referrals, submit complaints, make legal determinations, or guarantee outcomes. Everything entered stays locally in your browser.',
    emergencyBannerTitle: 'Emergency & Care-Safety Boundary',
    emergencyBannerBody:
      'This tool is NOT an emergency dispatch system. For life-threatening emergencies, call 112 (or 108 ambulance) or go straight to the nearest emergency department immediately. Never delay urgent care for paperwork.',
    offlineBanner:
      'You are offline. Local reference guides, checklists, and saved notes remain available, while external official links are paused until connectivity returns.',
    liveStatusTitle: 'Live Hospital Records, Bed Availability & Grievance Tracking: UNAVAILABLE',
    liveStatusBody:
      'Civic Help Setu cannot connect to live hospital Medical Record Departments (MRD), referral portals, or grievance databases. Verify current rules and filing status directly with the hospital or official portal.',
    clearDataLabel: 'Clear All Local Data',
    clearDataConfirm: 'All local checklist ticks, drafts, and case-log entries have been cleared from this browser.',
    tabs: {
      route: 'Authority & Route',
      stages: 'Process & Statuses',
      records: 'Records & Draft',
      tracker: 'Local Case Log',
      escalation: 'Escalation Ladder',
      sources: 'Sources & Freshness',
      correction: 'Report Gap',
      glossary: 'Glossary',
    },
  },
  hi: {
    eyebrow: 'लोक स्वास्थ्य अधिकार · सूचना एवं मार्गदर्शन सहायता',
    title: 'सरकारी अस्पताल रोगी अधिकार, मेडिकल रिकॉर्ड एवं रेफरल एस्केलेशन',
    subtitle:
      'केंद्र, राज्य, जिला या स्थानीय निकाय स्तर पर सही प्राधिकरण की पहचान करें, गोपनीयता-सुरक्षित रिकॉर्ड व दस्तावेज़ अनुरोध तैयार करें, रेफरल व शिकायत चरण समझें और आधिकारिक स्रोतों की अद्यतन स्थिति देखें।',
    badgeText: 'सरकारी सेवा नहीं',
    scopeBannerTitle: 'केवल सूचना एवं मार्गदर्शन सहायता — सरकारी सेवा नहीं',
    scopeBannerBody:
      'सिविक हेल्प सेतु स्वास्थ्य सेवा प्रदान नहीं करता, मेडिकल रिकॉर्ड अनुरोध स्वीकृत नहीं करता, बेड या रेफरल की व्यवस्था नहीं करता, शिकायत दर्ज नहीं करता, कानूनी निर्णय नहीं देता और परिणाम की गारंटी नहीं देता। आपकी जानकारी केवल आपके ब्राउज़र में रहती है।',
    emergencyBannerTitle: 'आपातकालीन एवं उपचार-सुरक्षा सीमा',
    emergencyBannerBody:
      'यह टूल आपातकालीन डिस्पैच प्रणाली नहीं है। जानलेवा आपातस्थिति में तुरंत 112 (या 108 एम्बुलेंस) पर कॉल करें या निकटतम आपातकालीन विभाग जाएं। कागज़ी कार्रवाई के लिए जरूरी इलाज में देरी न करें।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। स्थानीय मार्गदर्शिका, चेकलिस्ट और सहेजे गए नोट्स उपलब्ध हैं, किंतु इंटरनेट आने तक बाहरी आधिकारिक लिंक निष्क्रिय हैं।',
    liveStatusTitle: 'लाइव अस्पताल रिकॉर्ड, बेड उपलब्धता और शिकायत ट्रैकिंग: अनुपलब्ध',
    liveStatusBody:
      'सिविक हेल्प सेतु लाइव अस्पताल रिकॉर्ड विभाग (MRD), रेफरल पोर्टल या शिकायत डेटाबेस से नहीं जुड़ सकता। वर्तमान नियम और स्थिति सीधे अस्पताल या आधिकारिक पोर्टल से सत्यापित करें।',
    clearDataLabel: 'स्थानीय डेटा साफ़ करें',
    clearDataConfirm: 'इस ब्राउज़र से सभी चेकलिस्ट चयन, ड्राफ्ट और स्थानीय केस लॉग प्रविष्टियां हटा दी गई हैं।',
    tabs: {
      route: 'प्राधिकरण और मार्ग',
      stages: 'प्रक्रिया और स्थिति',
      records: 'रिकॉर्ड और ड्राफ्ट',
      tracker: 'स्थानीय केस लॉग',
      escalation: 'एस्केलेशन क्रम',
      sources: 'स्रोत और ताज़गी',
      correction: 'त्रुटि रिपोर्ट करें',
      glossary: 'शब्दावली',
    },
  },
});

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
