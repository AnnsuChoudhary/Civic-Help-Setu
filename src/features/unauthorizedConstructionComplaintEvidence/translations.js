/**
 * @file translations.js
 * @description Plain-language English and Hindi summary copy plus glossary
 * terms for Issue #7279: Unauthorized Construction Complaint Evidence and
 * Follow-Up System.
 */

export const SUPPORTED_LANGUAGES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Plain Summary)' },
]);

export const UI_COPY = Object.freeze({
  en: {
    skipLink: 'Skip to main workflow',
    eyebrow: 'Independent Civic Information Guide',
    title: 'Unauthorized Construction Complaint Evidence and Follow-Up System',
    subtitle:
      'Document suspected unauthorized construction safely using neutral language, identify the competent authority and overlaps, prepare privacy-conscious evidence notes, and track local complaint acknowledgements and follow-up actions.',
    badgeText: 'No live filing · Local-only notes',
    nonAffiliation:
      'Civic Help Setu is an independent informational platform — not a government agency. It does not declare construction violations, submit complaints on your behalf, fetch live docket status, or guarantee enforcement outcomes.',
    offlineBanner:
      'You appear to be offline. Local guidance, redaction tools, and saved notes remain available; official portals require internet access.',
    printToggleOn: 'Compact print view',
    printToggleOff: 'Standard layout',
    tabs: {
      routing: 'Authority Router',
      evidence: 'Evidence & Redaction',
      sources: 'Sources, Rules & Deadlines',
      log: 'Acknowledgements & Follow-Up',
      guide: 'Process & Glossary',
    },
    loadingTitle: 'Loading workflow reference',
    loadingMessage: 'Preparing local jurisdiction profiles, rules, and official source checks...',
    errorTitle: 'Could not load workflow reference',
    errorMessage: 'The reference view hit a temporary issue. Retry or contact your local municipal/ward office directly.',
  },
  hi: {
    skipLink: 'मुख्य कार्यप्रवाह पर जाएँ',
    eyebrow: 'स्वतंत्र नागरिक सूचना मार्गदर्शिका',
    title: 'अनधिकृत निर्माण शिकायत साक्ष्य और फ़ॉलो-अप प्रणाली',
    subtitle:
      'तटस्थ भाषा में संदिग्ध अनधिकृत निर्माण का सुरक्षित दस्तावेज़ीकरण करें, सक्षम प्राधिकरण की पहचान करें, गोपनीयता-सुरक्षित साक्ष्य नोट्स तैयार करें और स्थानीय पावती व फ़ॉलो-अप दर्ज करें।',
    badgeText: 'लाइव फाइलिंग नहीं · केवल स्थानीय नोट्स',
    nonAffiliation:
      'Civic Help Setu एक स्वतंत्र सूचना मंच है — यह सरकारी एजेंसी नहीं है। यह किसी निर्माण को उल्लंघन घोषित नहीं करता, आपकी ओर से शिकायत दर्ज नहीं करता, लाइव स्थिति नहीं दिखाता और न ही किसी परिणाम की गारंटी देता है।',
    offlineBanner:
      'आप ऑफ़लाइन प्रतीत होते हैं। स्थानीय मार्गदर्शिका और सहेजे गए नोट्स उपलब्ध हैं; आधिकारिक पोर्टल के लिए इंटरनेट आवश्यक है।',
    printToggleOn: 'संक्षिप्त प्रिंट दृश्य',
    printToggleOff: 'सामान्य लेआउट',
    tabs: {
      routing: 'प्राधिकरण मार्गदर्शक',
      evidence: 'साक्ष्य व संपादन (Redaction)',
      sources: 'स्रोत, नियम व समयसीमा',
      log: 'पावती व फ़ॉलो-अप लॉग',
      guide: 'प्रक्रिया व शब्दावली',
    },
    loadingTitle: 'कार्यप्रवाह संदर्भ लोड हो रहा है',
    loadingMessage: 'स्थानीय क्षेत्राधिकार विवरण और आधिकारिक स्रोत जांच तैयार की जा रही है...',
    errorTitle: 'कार्यप्रवाह संदर्भ लोड नहीं हो सका',
    errorMessage: 'एक अस्थायी समस्या आई। पुनः प्रयास करें या सीधे अपने वार्ड/नगर कार्यालय से संपर्क करें।',
  },
});

export const GLOSSARY_TERMS = Object.freeze([
  {
    term: 'Sanctioned Building Plan',
    plainMeaning:
      'The official drawing and permit issued by the competent municipal or planning authority approving floors, height, setbacks, and land use before construction starts.',
  },
  {
    term: 'Setback / Open Space',
    plainMeaning:
      'Mandatory open distance between a building wall and the plot boundary for light, ventilation, drainage, and fire-tender access. Rules vary by city and plot size.',
  },
  {
    term: 'FSI / FAR (Floor Space Index / Floor Area Ratio)',
    plainMeaning:
      'The ratio of total built-up floor area allowed relative to the plot area under local master plans and building bye-laws.',
  },
  {
    term: 'Occupancy Certificate (OC) / Completion Certificate (CC)',
    plainMeaning:
      'Certificates issued after construction finishes, confirming that the building aligns with the approved plan and safety norms before lawful occupation.',
  },
  {
    term: 'Show-Cause / Stop-Work Notice',
    plainMeaning:
      'Formal administrative notices issued by an authority directing a property owner to explain a suspected deviation or pause work pending verification. Citizens cannot issue or assume these notices exist.',
  },
  {
    term: 'Compoundable vs Non-Compoundable Deviation',
    plainMeaning:
      'Some minor deviations may be regularized upon paying prescribed fees under state law (compoundable), while major violations (e.g., road/drain encroachment or unauthorized floors) may not be. Only the competent authority decides.',
  },
  {
    term: 'Acknowledgement / Docket Number',
    plainMeaning:
      'The unique receipt ID issued by an official portal or stamped at a ward office confirming a complaint was received. It does NOT confirm a violation or guarantee action.',
  },
  {
    term: 'Cantonment Board',
    plainMeaning:
      'A separate civil local body inside notified military-station limits governed by the Cantonments Act, 2006 (portal: eChhawani), distinct from adjacent municipal corporations.',
  },
  {
    term: 'AMASR Prohibited / Regulated Zone',
    plainMeaning:
      'Heritage protection zones (commonly 100 m prohibited and 200 m regulated) around centrally protected monuments overseen by ASI and NMA.',
  },
  {
    term: 'RTI Act, 2005 & First Appeal',
    plainMeaning:
      'Right to Information requests let Indian citizens request official records such as sanctioned plans or action-taken reports. Central RTI fee is ₹10 (BPL exempt) with a 30-day reply window; First Appeal goes to the FAA within 30 days.',
  },
  {
    term: 'CPGRAMS',
    plainMeaning:
      'Centralized Public Grievance Redress and Monitoring System (pgportal.gov.in) for administrative grievances involving Central ministries and linked State portals — distinct from statutory RTI requests.',
  },
]);
