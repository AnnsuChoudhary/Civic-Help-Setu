/**
 * @file translations.js
 * @description Plain-language English and Hindi UI strings for the Electricity
 * Billing Dispute and Meter Testing Case Manager (#7283).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
]);

const STRINGS = {
  en: {
    eyebrow: 'Electricity Consumer Rights',
    title: 'Electricity Billing Dispute & Meter Testing Case Manager',
    subtitle:
      'Step-by-step civic case guide for abnormal bills, defective meters, security-deposit disputes, disconnection notices, and CGRF/Ombudsman escalation — with official sources and zero invented rules.',
    independentBanner:
      'Independent Informational Guide — Not affiliated with the Ministry of Power, any SERC/JERC, CGRF, Ombudsman, or DISCOM. Does not submit complaints on your behalf, guarantee outcomes, or collect personal data.',
    offlineBanner:
      'You are offline. Saved checklists, case logs, and statutory rules remain accessible locally in your browser.',
    storageMemoryNote:
      'Browser storage is unavailable. Notes are kept temporarily in memory for this tab only.',
    tabs: {
      route: 'Routing & Deadlines',
      compare: 'Bill Comparison',
      checklist: 'Evidence & Draft',
      escalation: 'CGRF & Case Log',
      states: 'Compare States',
      sources: 'Sources & Gaps',
      glossary: 'Glossary',
    },
    intakeHeading: '1. Guided Case Setup',
    stateLabel: 'State / Union Territory',
    discomLabel: 'Distribution Company (DISCOM)',
    disputeTypeLabel: 'Dispute Type',
    meterTypeLabel: 'Meter Type',
    categoryLabel: 'Connection Category',
    refDateLabel: 'Reference Date (freshness check)',
    triggerDateLabel: 'Complaint / Notice / Filing Date (optional)',
    resetButton: 'Reset Local Case Data',
    retryButton: 'Reload Workspace',
  },
  hi: {
    eyebrow: 'विद्युत उपभोक्ता अधिकार',
    title: 'बिजली बिल विवाद और मीटर परीक्षण केस मैनेजर',
    subtitle:
      'असामान्य बिल, खराब मीटर, सुरक्षा जमा विवाद, कनेक्शन काटने का नोटिस और CGRF/ओम्बड्समैन अपील के लिए आधिकारिक स्रोतों के साथ चरण-दर-चरण मार्गदर्शिका।',
    independentBanner:
      'स्वतंत्र सूचनात्मक मार्गदर्शिका — विद्युत मंत्रालय, किसी SERC/JERC, CGRF, ओम्बड्समैन या DISCOM से संबद्ध नहीं है। यह आपकी ओर से शिकायत दर्ज नहीं करती और न ही व्यक्तिगत डेटा एकत्र करती है।',
    offlineBanner:
      'आप ऑफलाइन हैं। सहेजी गई चेकलिस्ट, केस लॉग और नियम आपके ब्राउज़र में स्थानीय रूप से उपलब्ध हैं।',
    storageMemoryNote:
      'ब्राउज़र स्टोरेज उपलब्ध नहीं है। नोट्स केवल इस टैब की मेमोरी में अस्थायी रूप से रहेंगे।',
    tabs: {
      route: 'रूटिंग और समय-सीमा',
      compare: 'बिल तुलना',
      checklist: 'साक्ष्य और ड्राफ्ट',
      escalation: 'CGRF और केस लॉग',
      states: 'राज्यों की तुलना',
      sources: 'स्रोत और कमियाँ',
      glossary: 'शब्दावली',
    },
    intakeHeading: '1. केस सेटअप',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    discomLabel: 'विद्युत वितरण कंपनी (DISCOM)',
    disputeTypeLabel: 'विवाद का प्रकार',
    meterTypeLabel: 'मीटर का प्रकार',
    categoryLabel: 'कनेक्शन श्रेणी',
    refDateLabel: 'संदर्भ तिथि (स्रोत जांच)',
    triggerDateLabel: 'शिकायत / नोटिस / फाइलिंग तिथि (वैकल्पिक)',
    resetButton: 'स्थानीय केस डेटा रीसेट करें',
    retryButton: 'वर्कस्पेस फिर से लोड करें',
  },
};

export function getCopy(lang = 'en') {
  return STRINGS[lang] || STRINGS.en;
}
