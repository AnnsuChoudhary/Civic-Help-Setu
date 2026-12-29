/**
 * @file translations.js
 * @description Bilingual plain-language UI copy (`en`, `hi`) for the Electricity
 * Connection Guide for Tenants and Informal Settlement Residents (#7284).
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
]);

const COPY = {
  en: {
    eyebrow: 'Civic Utility Rights · Independent Guide',
    title: 'Electricity Connection Guide for Tenants & Informal Settlement Residents',
    subtitle:
      'Jurisdiction-aware guidance that separates legal rights from utility-specific practices, lists only verified occupancy proof alternatives, explains electrical safety duties, and maps grievance routes with official sources.',
    safeguardTitle: 'Independent Informational Guide — Not a Government or DISCOM Portal',
    safeguardBody:
      'Civic Help Setu is not affiliated with any government ministry, electricity regulator (CERC/SERC), or distribution licensee (DISCOM). This tool does NOT submit applications, does NOT guarantee connection eligibility, and does NOT collect sensitive personal data (do not enter Aadhaar, PAN, meter/CA numbers, phone numbers, or upload documents).',
    offlineBanner:
      'You appear to be offline. Cached guidance and local notes still work, but official portal links cannot be checked live right now.',
    emergencyTitle: 'Immediate Electrical Hazard — Call 112 / DISCOM Helpline 1912 First',
    emergencyBody:
      'Keep clear of bare wires, sparking meters, flooded sockets, or fallen cables. Never touch live wiring or try to connect electricity directly. Call emergency services (112) if anyone is injured or there is fire risk, and report line faults via 1912 (or the fault number printed on the nearest utility pole/bill).',
    tabs: {
      navigator: '1. Guided Navigator',
      lawVsPractice: '2. Law vs Practice & Docs',
      compare: '3. Compare States',
      safety: '4. Safety Readiness',
      grievance: '5. Grievance & Log',
      prepNote: '6. Prep Note',
      sources: '7. Sources & Gaps',
      glossary: '8. Glossary',
    },
    controlsHeading: 'Tell Us Your Situation (No Personal Data Stored)',
    stateLabel: 'State / Union Territory',
    tenancyLabel: 'Tenancy / occupancy situation',
    areaLabel: 'Area category (for timeline rules)',
    scenarioLabel: 'Connection request type',
    existingLineLabel: 'Distribution line / supply pole already exists near the premises',
    landlordCutoffLabel: 'Landlord is withholding, cutting off, or refusing to restore existing electricity',
    arrearsLabel: 'There are unpaid previous electricity dues linked to this premises',
    liveHazardLabel: 'There is an immediate safety hazard (sparking, bare wires, shock, floodwater, or fire risk)',
    refDateLabel: 'Freshness check date (YYYY-MM-DD)',
    noGuaranteeNotice:
      'Informational only — eligibility is NOT promised. Final acceptance depends on site verification, lawful occupancy review, technical feasibility, clearance of lawful dues, and your DISCOM’s current Supply Code.',
    printBtn: 'Print / Save PDF',
    resetBtn: 'Reset Filters',
  },
  hi: {
    eyebrow: 'नागरिक उपयोगिता अधिकार · स्वतंत्र मार्गदर्शिका',
    title: 'किरायेदारों और अनौपचारिक बस्ती निवासियों के लिए बिजली कनेक्शन मार्गदर्शिका',
    subtitle:
      'क्षेत्राधिकार-आधारित जानकारी जो कानूनी अधिकारों और बिजली कंपनी (DISCOM) की प्रथाओं को अलग दिखाती है, केवल सत्यापित कब्ज़ा प्रमाण विकल्प बताती है, सुरक्षा नियम समझाती है और आधिकारिक स्रोतों के साथ शिकायत मार्ग देती है।',
    safeguardTitle: 'स्वतंत्र सूचनात्मक मार्गदर्शिका — सरकारी या DISCOM पोर्टल नहीं',
    safeguardBody:
      'Civic Help Setu किसी भी मंत्रालय, विद्युत नियामक (CERC/SERC) या बिजली वितरण कंपनी (DISCOM) से संबद्ध नहीं है। यह टूल आवेदन जमा नहीं करता, कनेक्शन की गारंटी नहीं देता और संवेदनशील व्यक्तिगत डेटा एकत्र नहीं करता (आधार, पैन, मीटर/CA नंबर, फ़ोन नंबर या दस्तावेज़ दर्ज न करें)।',
    offlineBanner:
      'आप ऑफ़लाइन हैं। सहेजी गई मार्गदर्शिका और स्थानीय नोट्स उपलब्ध हैं, लेकिन अभी आधिकारिक पोर्टल लिंक लाइव नहीं खुलेंगे।',
    emergencyTitle: 'तत्काल बिजली खतरा — पहले 112 / बिजली हेल्पलाइन 1912 पर कॉल करें',
    emergencyBody:
      'खुले तारों, चिंगारी देते मीटर, पानी भरे स्विच बोर्ड या गिरे हुए केबल से दूर रहें। कभी भी लाइव तार को न छुएं और सीधे तार जोड़ने (हुकिंग) की कोशिश न करें। आग या चोट की स्थिति में 112 और लाइन फॉल्ट के लिए 1912 पर संपर्क करें।',
    tabs: {
      navigator: '1. मार्गदर्शक',
      lawVsPractice: '2. कानून बनाम प्रथा और दस्तावेज़',
      compare: '3. राज्यों की तुलना',
      safety: '4. सुरक्षा तैयारी',
      grievance: '5. शिकायत और लॉग',
      prepNote: '6. तैयारी नोट',
      sources: '7. स्रोत और कमियाँ',
      glossary: '8. शब्दावली',
    },
    controlsHeading: 'अपनी स्थिति चुनें (कोई व्यक्तिगत डेटा सहेजा नहीं जाता)',
    stateLabel: 'राज्य / केंद्र शासित प्रदेश',
    tenancyLabel: 'किरायेदारी / निवास की स्थिति',
    areaLabel: 'क्षेत्र का प्रकार (समय-सीमा नियम के लिए)',
    scenarioLabel: 'कनेक्शन अनुरोध का प्रकार',
    existingLineLabel: 'परिसर के पास बिजली की लाइन / खंभा पहले से मौजूद है',
    landlordCutoffLabel: 'मकान मालिक मौजूदा बिजली रोक रहा है या काटने की धमकी दे रहा है',
    arrearsLabel: 'इस परिसर से जुड़ा पिछला बकाया बिजली बिल है',
    liveHazardLabel: 'तत्काल सुरक्षा खतरा है (चिंगारी, खुले तार, करंट, पानी या आग का जोखिम)',
    refDateLabel: 'स्रोत ताज़गी जांच तिथि (YYYY-MM-DD)',
    noGuaranteeNotice:
      'केवल जानकारी के लिए — पात्रता का वादा नहीं किया जाता। अंतिम निर्णय स्थल जांच, वैध कब्जे की समीक्षा, तकनीकी व्यवहार्यता और आपके DISCOM के वर्तमान सप्लाई कोड पर निर्भर करता है।',
    printBtn: 'प्रिंट / PDF सहेजें',
    resetBtn: 'फ़िल्टर रीसेट करें',
  },
};

export function getCopy(lang = 'en') {
  return COPY[lang] || COPY.en;
}
