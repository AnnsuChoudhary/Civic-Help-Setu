/**
 * @file translations.js
 * @description Plain-language UI strings (English & Hindi) and glossary for
 * District ITI Trade Affiliation, Workshop Equipment and Apprenticeship Seat
 * Verification (#6492).
 */

export const SUPPORTED_LOCALES = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
];

export const TRANSLATIONS = {
  en: {
    eyebrow: 'Vocational Training Transparency',
    badge: 'Independent Guide',
    title: 'District ITI Trade Affiliation, Workshop Equipment & Apprenticeship Seat Verification',
    subtitle:
      'Compare ITI trade affiliation disclosures, workshop equipment readiness, and published apprenticeship opportunities side by side. Every claim is dated, linked to an official government portal, and separated from unverified local notes.',
    disclaimer:
      'Civic Help Setu is an independent civic-information platform. No live government seat feed is connected. This workspace does NOT submit applications, register apprenticeships, or verify individual eligibility.',
    tabs: {
      compare: 'Compare ITIs & Trades',
      workshop: 'Workshop Equipment',
      apprenticeship: 'Apprenticeship Seats',
      authority: 'Authority & Steps',
      report: 'Report Outdated Info',
      glossary: 'Plain-Language Glossary',
    },
    offlineBanner:
      'Offline mode active — viewing bundled official portal links and illustrative demo records. Reconnect before relying on live portal status.',
    demoNotice:
      'Institute names, unit counts, workshop ratios, and apprenticeship seat counts below are illustrative demo records used to show verification states (verified, stale, incomplete, conflicting, unavailable, superseded). Official portal links are verified government URLs.',
  },
  hi: {
    eyebrow: 'व्यावसायिक प्रशिक्षण पारदर्शिता',
    badge: 'स्वतंत्र मार्गदर्शिका',
    title: 'जिला आईटीआई ट्रेड संबद्धता, वर्कशॉप उपकरण और अप्रेंटिसशिप सीट सत्यापन',
    subtitle:
      'आईटीआई ट्रेड संबद्धता विवरण, वर्कशॉप उपकरण स्थिति और प्रकाशित अप्रेंटिसशिप अवसरों की तुलना करें। प्रत्येक जानकारी पर तारीख और आधिकारिक सरकारी पोर्टल लिंक दिया गया है।',
    disclaimer:
      'सिविक हेल्प सेतु एक स्वतंत्र नागरिक-सूचना मंच है। कोई लाइव सरकारी सीट फीड जुड़ा नहीं है। यह टूल आवेदन जमा नहीं करता, अप्रेंटिसशिप पंजीकृत नहीं करता और व्यक्तिगत पात्रता की पुष्टि नहीं करता।',
    tabs: {
      compare: 'आईटीआई व ट्रेड तुलना',
      workshop: 'वर्कशॉप उपकरण',
      apprenticeship: 'अप्रेंटिसशिप सीटें',
      authority: 'प्राधिकरण व चरण',
      report: 'पुरानी जानकारी की रिपोर्ट',
      glossary: 'सरल शब्दकोश',
    },
    offlineBanner:
      'ऑफ़लाइन मोड सक्रिय — आप संलग्न आधिकारिक लिंक और उदाहरण रिकॉर्ड देख रहे हैं। लाइव स्थिति के लिए ऑनलाइन पोर्टल जांचें।',
    demoNotice:
      'नीचे दिए गए संस्थानों के नाम, यूनिट संख्या, उपकरण अनुपात और सीटें केवल उदाहरण (demo) हैं ताकि सत्यापन स्थितियां दिख सकें। आधिकारिक पोर्टल लिंक वास्तविक सरकारी वेबसाइटें हैं।',
  },
};

export function getCopy(locale = 'en') {
  return TRANSLATIONS[locale] || TRANSLATIONS.en;
}

export const ITI_GLOSSARY = [
  {
    term: 'NCVT (National Council for Vocational Training)',
    plain:
      'Nationally recognized certification body under DGT/MSDE. Graduates receive the National Trade Certificate (NTC), generally accepted across states and central establishments.',
  },
  {
    term: 'SCVT (State Council for Vocational Training)',
    plain:
      'State-level council overseen by your State Directorate. SCVT certificates are valid within state norms; confirm recognition rules if applying for interstate or central jobs.',
  },
  {
    term: 'Affiliated Unit & Shift',
    plain:
      'An ITI is approved for a fixed number of trainees per trade unit (commonly 16–24) and specific shifts. An institute can have one NCVT unit and another SCVT or un-affiliated unit in the same trade.',
  },
  {
    term: 'MIS / DGT Institute Code',
    plain:
      'Public identifier assigned to an institute (often starting with GR for Government or PR for Private). It is not a personal trainee ID and is safe to use when checking official listings.',
  },
  {
    term: 'NSQF Level',
    plain:
      'National Skills Qualifications Framework level showing the complexity and qualification equivalence of a trade course (typically Level 3 or 4 for CTS ITI trades).',
  },
  {
    term: 'Workshop Equipment Norm',
    plain:
      'Minimum list of working machines, hand tools, measuring instruments, and safety gear prescribed by DGT/Bharat Skills for each trade unit.',
  },
  {
    term: 'NAPS / Apprenticeship India',
    plain:
      'National Apprenticeship Promotion Scheme portal where establishments publish apprenticeship opportunities and register training contracts. ITI admission does not guarantee a seat.',
  },
  {
    term: 'Superseded Record',
    plain:
      'An older affiliation order or notice replaced by a newer circular. It stays visible only for comparison and audit transparency.',
  },
];
