/**
 * @file translations.js
 * @description Plain-language UI strings (English & Hindi) and glossary for the
 * Urban Construction Dust Mitigation Inspection and Roadside Compliance Monitor (#6481).
 */

export const SUPPORTED_LOCALES = Object.freeze([
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी (Hindi)' },
]);

const COPY = Object.freeze({
  en: {
    eyebrow: 'Air Quality & Municipal Compliance',
    title: 'Urban Construction Dust Mitigation Inspection & Roadside Compliance Monitor',
    subtitle:
      'Ward-level reference for applicable dust-control measures, construction-site notices, published inspection records, corrective actions, and official complaint channels — keeping unverified citizen reports clearly separate from official findings.',
    demoBanner:
      'Transparency notice: Official government portals listed here are verified source references. All ward-level notices, inspection records, corrective actions, and citizen reports in the monitor are fictional illustrative sample data — no live government feed is connected and nothing is submitted from this page.',
    nonOfficialWarning:
      'This tool does not submit complaints, verify legal compliance or eligibility, determine violations, or treat unverified citizen reports as official findings.',
    tabs: {
      monitor: 'Ward Monitor',
      controls: 'Dust Controls & Steps',
      authority: 'Authority & Draft Prep',
      sources: 'Official Sources & Rules',
      glossary: 'Glossary',
    },
    filters: {
      searchLabel: 'Search ward, corridor, notice or authority',
      searchPlaceholder: 'e.g., Ward 104, Link Road, DPCC, barrier...',
      stateLabel: 'State / UT',
      districtLabel: 'District / City',
      departmentLabel: 'Department / Agency',
      categoryLabel: 'Record type',
      statusLabel: 'Verification status',
      allStates: 'All states',
      allDistricts: 'All districts',
      allDepartments: 'All departments',
      allCategories: 'All record types',
      allStatuses: 'All statuses',
      reset: 'Reset filters',
    },
    sections: {
      officialHeading: 'Published Official Records (Illustrative Demo)',
      officialNote:
        'Construction-site notices, official inspection records, and published corrective actions. Each item displays its source status, version, and last-verified date.',
      citizenHeading: 'Unverified Citizen Report Stream (Strictly Separate)',
      citizenNote:
        'Community observations are kept visually and logically separate from official records. Repeated citizen reports do not establish a violation or replace an official inspection.',
      recurringHeading: 'Recurring Ward & Corridor Tracker',
      recurringNote:
        'Groups linked official notices, inspections, corrective actions, and unverified citizen observations by ward corridor without promoting citizen reports into official findings.',
    },
    controls: {
      print: 'Print / Save PDF',
      asOfDate: 'Check freshness as of',
      simulateLoading: 'Preview loading state',
      simulateError: 'Preview source error',
      retry: 'Restore monitor',
      language: 'Language',
    },
    metrics: {
      officialNotices: 'Site notices (demo)',
      officialInspections: 'Official inspections (demo)',
      correctiveActions: 'Corrective actions (demo)',
      citizenReports: 'Unverified citizen reports',
      staleOrAttention: 'Stale / unavailable / flagged',
    },
    empty: {
      title: 'No matching ward records found',
      message: 'Try widening your filters or resetting the search query. Official source links remain available in the Official Sources & Rules tab.',
    },
    error: {
      title: 'Simulated source feed unavailable',
      message: 'The external municipal/SPCB disclosure feed could not be reached. Last-verified official portal links remain available offline for direct confirmation.',
    },
    loading: {
      title: 'Loading ward compliance reference',
      message: 'Checking record freshness dates and separating official records from unverified citizen observations...',
    },
  },
  hi: {
    eyebrow: 'वायु गुणवत्ता एवं नगर निगम अनुपालन',
    title: 'शहरी निर्माण धूल नियंत्रण निरीक्षण एवं सड़क-किनारे अनुपालन मॉनिटर',
    subtitle:
      'वार्ड-स्तरीय धूल नियंत्रण उपाय, निर्माण-स्थल नोटिस, प्रकाशित निरीक्षण रिकॉर्ड, सुधारात्मक कार्रवाइयाँ और आधिकारिक शिकायत चैनल — असत्यापित नागरिक रिपोर्टों को आधिकारिक निष्कर्षों से स्पष्ट रूप से अलग रखते हुए।',
    demoBanner:
      'पारदर्शिता सूचना: यहाँ दिए गए सरकारी पोर्टल आधिकारिक संदर्भ हैं। मॉनिटर में दिखाए गए सभी वार्ड रिकॉर्ड, नोटिस, निरीक्षण और नागरिक रिपोर्ट केवल काल्पनिक नमूना डेटा हैं — कोई लाइव सरकारी फ़ीड जुड़ा नहीं है और इस पेज से कोई शिकायत जमा नहीं होती।',
    nonOfficialWarning:
      'यह टूल कोई शिकायत जमा नहीं करता, पात्रता या उल्लंघन की पुष्टि नहीं करता, और असत्यापित नागरिक रिपोर्ट को आधिकारिक निष्कर्ष नहीं मानता।',
    tabs: {
      monitor: 'वार्ड मॉनिटर',
      controls: 'धूल नियंत्रण उपाय व चरण',
      authority: 'प्राधिकरण एवं ड्राफ्ट तैयारी',
      sources: 'आधिकारिक स्रोत व नियम',
      glossary: 'शब्दावली',
    },
    filters: {
      searchLabel: 'वार्ड, कॉरिडोर, नोटिस या प्राधिकरण खोजें',
      searchPlaceholder: 'जैसे: Ward 104, Link Road, DPCC...',
      stateLabel: 'राज्य / केंद्रशासित प्रदेश',
      districtLabel: 'ज़िला / शहर',
      departmentLabel: 'विभाग / एजेंसी',
      categoryLabel: 'रिकॉर्ड प्रकार',
      statusLabel: 'सत्यापन स्थिति',
      allStates: 'सभी राज्य',
      allDistricts: 'सभी ज़िले',
      allDepartments: 'सभी विभाग',
      allCategories: 'सभी रिकॉर्ड प्रकार',
      allStatuses: 'सभी स्थितियाँ',
      reset: 'फ़िल्टर रीसेट करें',
    },
    sections: {
      officialHeading: 'प्रकाशित आधिकारिक रिकॉर्ड (काल्पनिक नमूना)',
      officialNote:
        'निर्माण-स्थल नोटिस, आधिकारिक निरीक्षण रिकॉर्ड और प्रकाशित सुधारात्मक कार्रवाइयाँ। प्रत्येक आइटम की सत्यापन स्थिति और तिथि दिखती है।',
      citizenHeading: 'असत्यापित नागरिक रिपोर्ट (स्पष्ट रूप से अलग)',
      citizenNote:
        'नागरिक टिप्पणियाँ आधिकारिक रिकॉर्ड से अलग रखी जाती हैं। दोहराई गई नागरिक रिपोर्टें किसी उल्लंघन की पुष्टि नहीं करतीं।',
      recurringHeading: 'पुनरावर्ती वार्ड एवं कॉरिडोर ट्रैकर',
      recurringNote:
        'एक ही कॉरिडोर के नोटिस, निरीक्षण, सुधारात्मक कार्रवाई और असत्यापित रिपोर्ट को बिना आपस में मिलाए एक साथ दिखाता है।',
    },
    controls: {
      print: 'प्रिंट / PDF सहेजें',
      asOfDate: 'इस तिथि के अनुसार ताज़गी जांचें',
      simulateLoading: 'लोडिंग स्थिति देखें',
      simulateError: 'स्रोत त्रुटि देखें',
      retry: 'मॉनिटर वापस लाएँ',
      language: 'भाषा',
    },
    metrics: {
      officialNotices: 'साइट नोटिस (नमूना)',
      officialInspections: 'आधिकारिक निरीक्षण (नमूना)',
      correctiveActions: 'सुधारात्मक कार्रवाई (नमूना)',
      citizenReports: 'असत्यापित नागरिक रिपोर्ट',
      staleOrAttention: 'पुराने / अनुपलब्ध / चिह्नित',
    },
    empty: {
      title: 'कोई मिलान करने वाला वार्ड रिकॉर्ड नहीं मिला',
      message: 'कृपया फ़िल्टर बदलें या रीसेट करें। आधिकारिक पोर्टल लिंक "आधिकारिक स्रोत व नियम" टैब में उपलब्ध हैं।',
    },
    error: {
      title: 'स्रोत फ़ीड अनुपलब्ध (नमूना त्रुटि)',
      message: 'नगर निगम/SPCB फ़ीड से संपर्क नहीं हो सका। सीधी पुष्टि के लिए सत्यापित सरकारी पोर्टल लिंक उपलब्ध हैं।',
    },
    loading: {
      title: 'वार्ड अनुपालन संदर्भ लोड हो रहा है',
      message: 'रिकॉर्ड की तिथि जांची जा रही है और आधिकारिक रिकॉर्ड को नागरिक रिपोर्ट से अलग किया जा रहा है...',
    },
  },
});

export function getCopy(locale = 'en') {
  return locale === 'hi' ? COPY.hi : COPY.en;
}

export const DUST_GLOSSARY = Object.freeze([
  {
    term: 'C&D Waste Rules, 2025 (G.S.R. 219(E))',
    plainMeaning:
      'National Construction and Demolition Waste Management Rules notified by MoEFCC on 2 April 2025 and effective from 1 April 2026, replacing the 2016 rules with Extended Producer Responsibility (EPR) and stricter handling obligations.',
  },
  {
    term: 'CAQM & GRAP',
    plainMeaning:
      'The Commission for Air Quality Management (CAQM) issues binding air-quality directions for Delhi-NCR. Its Graded Response Action Plan (GRAP) triggers stricter dust-control and construction restrictions as air quality worsens.',
  },
  {
    term: 'SPCB / PCC',
    plainMeaning:
      'State Pollution Control Boards (e.g., MPCB, KSPCB, UPPCB) and Pollution Control Committees (e.g., DPCC in Delhi) enforce pollution-control directions, inspect larger sites, and operate state dust portals.',
  },
  {
    term: 'ULB (Urban Local Body)',
    plainMeaning:
      'Municipal corporations or city councils (e.g., MCD, BMC, PMC, BBMP, GNN) that handle ward-level sweeping, roadside debris (malba), footpaths, and local public grievances.',
  },
  {
    term: 'Anti-Smog Gun / Mist Suppression',
    plainMeaning:
      'Equipment spraying fine water mist to settle airborne particulate dust at larger construction or demolition sites where required by local or regional directions.',
  },
  {
    term: 'Official Finding vs. Citizen Report',
    plainMeaning:
      'An official finding comes only from a published inspection or notice by an authorized agency. A citizen report is an unverified observation recorded for context or complaint preparation — it never confirms a violation on its own.',
  },
  {
    term: 'Published Corrective Action',
    plainMeaning:
      'An action update published by an authority or recorded after follow-up inspection (for example, repairing barricading or clearing roadside silt). Missing dates or links keep its status incomplete/unconfirmed.',
  },
  {
    term: 'CPGRAMS',
    plainMeaning:
      'Centralised Public Grievance Redress and Monitoring System (pgportal.gov.in) — the national portal used when central ministries/agencies are involved or formal escalation is needed.',
  },
]);
