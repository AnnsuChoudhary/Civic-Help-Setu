export const UI_COPY = Object.freeze({
  en: Object.freeze({
    eyebrow: 'Civic Rights Guide · Issue #7287',
    title: 'Railway Passenger Disability Assistance and Refund Rights Guide',
    subtitle:
      'Plain-language guide separating national Indian Railways policy from station-level availability, companion/escort concessions, TDR & refund rules, and accessible escalation channels.',
    disclaimerTitle: 'Independent informational guide — NOT a government portal',
    disclaimerBody:
      'Civic Help Setu is not affiliated with Indian Railways, IRCTC, or DEPwD. Nothing entered here is submitted anywhere. This guide does not make medical eligibility decisions, guarantee station equipment availability, or guarantee refund outcomes. Never enter PNR, UDID/disability certificate numbers, medical diagnoses, Aadhaar/PAN, IRCTC passwords, OTPs, PINs, or payment details.',
    offlineBanner:
      'Offline mode detected: Static reference rules remain available locally. Live train delays, e-wheelchair stock, and refund status cannot be checked offline.',
    consentLabel: 'Save my non-sensitive checklist & follow-up notes in this browser (redacted before save)',
    saveDraftBtn: 'Save Draft Locally',
    clearDataBtn: 'Withdraw Consent & Clear Data',
    printBtn: 'Print / Save PDF',
    compactPrintLabel: 'Compact print layout',
    langToggleLabel: 'हिन्दी',
    tabs: Object.freeze({
      assistance: 'Assistance & Policy',
      concessions: 'Companion Concessions',
      refunds: 'Refunds & TDR',
      contacts: 'Contacts & Escalation',
      followup: 'Follow-Up Log',
      sources: 'Official Sources',
      correction: 'Report Data Gap',
      glossary: 'Glossary',
    }),
  }),
  hi: Object.freeze({
    eyebrow: 'नागरिक अधिकार मार्गदर्शिका · मुद्दा #7287',
    title: 'रेल यात्री दिव्यांग सहायता एवं रिफंड अधिकार मार्गदर्शिका',
    subtitle:
      'राष्ट्रीय भारतीय रेल नीति और स्टेशन-स्तरीय उपलब्धता के बीच अंतर, सहयात्री/एस्कॉर्ट रियायत, टीडीआर/रिफंड नियम और सुलभ शिकायत चैनल की सरल जानकारी।',
    disclaimerTitle: 'स्वतंत्र सूचना मार्गदर्शिका — यह सरकारी पोर्टल नहीं है',
    disclaimerBody:
      'सिविक हेल्प सेतु भारतीय रेलवे, आईआरसीटीसी या डीईपीडब्ल्यूडी से संबद्ध नहीं है। यहाँ दर्ज कोई भी जानकारी कहीं भेजी नहीं जाती। यह मार्गदर्शिका चिकित्सकीय पात्रता तय नहीं करती, स्टेशन सुविधाओं की उपलब्धता या रिफंड की गारंटी नहीं देती। कृपया पीएनआर, यूडीआईडी/दिव्यांगता प्रमाणपत्र संख्या, चिकित्सकीय निदान, आधार/पैन, पासवर्ड, ओटीपी या बैंक विवरण दर्ज न करें।',
    offlineBanner:
      'ऑफ़लाइन स्थिति: नियम और मार्गदर्शिका स्थानीय रूप से उपलब्ध हैं। लाइव ट्रेन विलंब, व्हीलचेयर उपलब्धता और रिफंड स्थिति ऑफ़लाइन नहीं देखी जा सकती।',
    consentLabel: 'गैर-संवेदनशील चेकलिस्ट और फॉलो-अप नोट्स इस ब्राउज़र में सहेजें (सहेजने से पहले रेडैक्ट)',
    saveDraftBtn: 'ड्राफ्ट स्थानीय रूप से सहेजें',
    clearDataBtn: 'सहमति वापस लें व डेटा हटाएँ',
    printBtn: 'प्रिंट / पीडीएफ',
    compactPrintLabel: 'संक्षिप्त प्रिंट लेआउट',
    langToggleLabel: 'English',
    tabs: Object.freeze({
      assistance: 'सहायता व नीति',
      concessions: 'सहयात्री रियायत',
      refunds: 'रिफंड व TDR',
      contacts: 'संपर्क व शिकायत',
      followup: 'फॉलो-अप लॉग',
      sources: 'आधिकारिक स्रोत',
      correction: 'डेटा कमी बताएँ',
      glossary: 'शब्दावली',
    }),
  }),
});

export const RAILWAY_GLOSSARY = Object.freeze([
  Object.freeze({
    term: 'Divyangjan Photo ID Card',
    definition: 'Unique Railway-issued concession identity card (via divyangjanid.indianrail.gov.in) required to book Divyangjan concessional e-tickets on IRCTC.',
  }),
  Object.freeze({
    term: 'UDID (Swavlamban)',
    definition: 'Unique Disability ID issued by DEPwD under the RPwD Act, 2016. Serves as base statutory disability proof; Railway concessions still require Railway-prescribed certification.',
  }),
  Object.freeze({
    term: 'SLRD / LSLRD Coach',
    definition: 'Specially designed unreserved Second-Class Luggage-cum-Brake Van coaches earmarked for Divyangjan passengers, typically with wider doors and accessible toilet space.',
  }),
  Object.freeze({
    term: 'BOV (Battery-Operated Vehicle)',
    definition: 'Station golf-cart / electric buggy operated at select major stations for elderly, sick, and Divyangjan passengers. Fees and operating hours vary by station.',
  }),
  Object.freeze({
    term: 'Yatri Mitra Sewa',
    definition: 'IRCTC/Railway wheelchair-cum-porter assistance service offered at nominated stations; subject to station availability and advance booking.',
  }),
  Object.freeze({
    term: 'PRS (Passenger Reservation System)',
    definition: 'Physical railway ticket booking/cancellation counter. Counter tickets follow physical surrender or operations.irctc.co.in + counter cash collection rules.',
  }),
  Object.freeze({
    term: 'TDR (Ticket Deposit Receipt)',
    definition: 'Formal refund claim used after normal cancellation cutoffs or for railway disruptions (train late >3h, AC failure, lower-class travel, partially used journey).',
  }),
  Object.freeze({
    term: 'GC / EFT Certificate',
    definition: 'Guard Certificate / Excess Fare Ticket issued onboard or at a station by TTE/Guard/Station Master to prove AC failure, lower-class travel, or short termination.',
  }),
  Object.freeze({
    term: 'DRM & CCM (Refunds)',
    definition: 'Divisional Railway Manager (handles station assistance & Divyangjan ID verification) and Chief Commercial Manager (Refunds) (adjudicates TDR and special refund claims).',
  }),
  Object.freeze({
    term: 'RailMadad / Helpline 139',
    definition: 'Indian Railways unified 24x7 passenger assistance and grievance portal/helpline (12-language IVRS) for boarding support, facilities, and refund follow-up.',
  }),
  Object.freeze({
    term: 'CCPD',
    definition: 'Chief Commissioner for Persons with Disabilities (ccpdcourt.gov.in) — statutory authority hearing disability-rights complaints against Central Ministries including Indian Railways.',
  }),
  Object.freeze({
    term: 'CPGRAMS',
    definition: 'Centralised Public Grievance Redress and Monitoring System (pgportal.gov.in) — central administrative escalation portal when Railway/DRM grievances remain unresolved.',
  }),
]);
