/**
 * State Heat Action Plan Ward Measures & Public Cooling Centre Catalog (#6487).
 *
 * Provenance rules:
 * - `official_reference`: Reuses verified HTTPS government URLs already catalogued in Civic Help Setu.
 *   Unknown dates/hours/amenities are explicitly `null` — never invented.
 * - `illustrative_demo`: Privacy-safe fictional ward-level entries for exercising schematic map pins,
 *   operating-status timestamps, accessible-alternative fallback, stale/cancelled/unavailable states.
 *   Clearly labeled in the UI and never linked to fabricated live URLs.
 */

export const NATIONAL_OFFICIAL_LINKS = Object.freeze([
  {
    id: 'ndma-heat',
    label: { en: 'NDMA Heat Wave Hub', hi: 'NDMA हीट वेव पोर्टल' },
    authority: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India',
    url: 'https://ndma.gov.in/Natural-Hazards/Heat-Wave',
    lastVerified: '2026-12-26',
  },
  {
    id: 'ndma-sachet',
    label: { en: 'NDMA SACHET Emergency Alerts', hi: 'NDMA SACHET आपातकालीन अलर्ट' },
    authority: 'National Disaster Management Authority (NDMA)',
    jurisdiction: 'All India',
    url: 'https://sachet.ndma.gov.in/',
    lastVerified: '2026-12-26',
  },
  {
    id: 'ncdc-heat',
    label: { en: 'NCDC / MoHFW National Heat Health Advisory (PDF)', hi: 'NCDC / MoHFW राष्ट्रीय गर्मी स्वास्थ्य सलाह (PDF)' },
    authority: 'National Centre for Disease Control, MoHFW',
    jurisdiction: 'All India',
    url: 'https://www.ncdc.mohfw.gov.in/uploads/pdf/heat2.pdf',
    lastVerified: '2026-12-26',
  },
  {
    id: 'moe-schools',
    label: { en: 'Ministry of Education Heat Advisory for Schools', hi: 'शिक्षा मंत्रालय विद्यालय गर्मी सलाह' },
    authority: 'Ministry of Education, Govt. of India',
    jurisdiction: 'All India',
    url: 'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1824489&lang=2&reg=48',
    lastVerified: '2026-12-26',
  },
  {
    id: 'cpgrams',
    label: { en: 'CPGRAMS Public Grievance Portal', hi: 'CPGRAMS लोक शिकायत पोर्टल' },
    authority: 'DARPG, Govt. of India',
    jurisdiction: 'All India (Central / routed grievances)',
    url: 'https://pgportal.gov.in/',
    lastVerified: '2026-12-25',
  },
]);

export const DEPARTMENT_LABELS = Object.freeze({
  disaster_management: { en: 'Disaster Management (DDMA / SDMA)', hi: 'आपदा प्रबंधन (DDMA / SDMA)' },
  municipal_corporation: { en: 'Municipal Corporation / ULB', hi: 'नगर निगम / स्थानीय निकाय' },
  water_supply: { en: 'Water Supply / Jal Works', hi: 'पेयजल आपूर्ति / जल कार्य' },
  health: { en: 'Public Health / MoHFW', hi: 'लोक स्वास्थ्य / MoHFW' },
  labour: { en: 'Labour Department', hi: 'श्रम विभाग' },
  education: { en: 'School Education', hi: 'विद्यालयी शिक्षा' },
});

export const CATEGORY_LABELS = Object.freeze({
  heat_advisory: { en: 'Heat Advisory', hi: 'गर्मी सलाह' },
  cooling_centre: { en: 'Cooling Centre / Space', hi: 'कूलिंग सेंटर / स्थान' },
  drinking_water: { en: 'Drinking Water Point', hi: 'पेयजल केंद्र' },
  ward_measure: { en: 'Ward Response Measure', hi: 'वार्ड राहत उपाय' },
});

export const STATE_AUTHORITY_GUIDES = Object.freeze([
  {
    stateCode: 'DL',
    stateName: 'NCT of Delhi',
    primaryAuthority: 'Delhi Disaster Management Authority (DDMA) & concerned Municipal Body',
    departmentNote: {
      en: 'DDMA publishes the overarching Heat Action Plan; ward cooling spaces, bus-stop shade, and water kiosks are coordinated with ULBs and DJB/health clinics.',
      hi: 'DDMA मुख्य हीट एक्शन प्लान जारी करता है; वार्ड कूलिंग स्थान, बस स्टॉप छाया और पेयजल केंद्र स्थानीय निकाय व संबंधित विभाग समन्वय करते हैं।',
    },
    portalUrl: 'https://ddma.delhi.gov.in/',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'District Disaster Management Authority (DDMA) Control Room → State Emergency Operations Centre (SEOC) / DDMA Portal → CPGRAMS (for unresolved systemic issues).',
      hi: 'जिला आपदा प्रबंधन प्राधिकरण (DDMA) नियंत्रण कक्ष → राज्य आपातकालीन संचालन केंद्र → CPGRAMS।',
    },
  },
  {
    stateCode: 'OD',
    stateName: 'Odisha',
    primaryAuthority: 'District Disaster Management Authority (DDMA) / District Administration & Municipality',
    departmentNote: {
      en: 'Odisha district Heat Wave Management Action Plans outline Jal Chhatra (water kiosks) and ward meetings; confirm active kiosk locations with your municipality.',
      hi: 'ओडिशा की जिला योजनाओं में जल छत्र और वार्ड बैठकों का उल्लेख है; सक्रिय केंद्रों की पुष्टि नगर निकाय से करें।',
    },
    portalUrl: 'https://sambalpur.odisha.gov.in/en/directory/disaster-management',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'Municipal Ward Office → District Administration / DDMA → Odisha State Disaster Management / CPGRAMS.',
      hi: 'नगर वार्ड कार्यालय → जिला प्रशासन / DDMA → राज्य आपदा प्रबंधन / CPGRAMS।',
    },
  },
  {
    stateCode: 'JK',
    stateName: 'Jammu & Kashmir',
    primaryAuthority: 'Jammu Municipal Corporation (JMC) / District Administration',
    departmentNote: {
      en: 'Public announcements describe designated visitor cooling rooms (e.g., Tawi Riverfront). Confirm open hours, step-free access, and drinking water before travelling.',
      hi: 'सार्वजनिक घोषणाओं में नामित शीतल कक्षों का उल्लेख है। जाने से पहले समय, रैंप पहुँच और पेयजल की पुष्टि करें।',
    },
    portalUrl: 'https://jmc.jk.gov.in/newsdetail.aspx?id=716',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'JMC Sanitation/Relief Wing → District Administration / DDMA Jammu → CPGRAMS.',
      hi: 'JMC राहत प्रभाग → जिला प्रशासन / DDMA जम्मू → CPGRAMS।',
    },
  },
  {
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    primaryAuthority: 'District Disaster Management Authority (DDMA) & Nagar Nigam / Jal Works',
    departmentNote: {
      en: 'District Disaster Management coordinates heat advisories alongside IMD Lucknow; municipal corporations oversee shaded transit points, piyau, and cooling halls.',
      hi: 'DDMA, IMD लखनऊ की सलाह के साथ राहत समन्वय करता है; नगर निगम छायादार स्टॉप, प्याऊ और कूलिंग हॉल सँभालते हैं।',
    },
    portalUrl: 'https://lucknow.nic.in/disaster-management/',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'Ward Municipal Zonal Office → District DDMA Control Room → State Emergency Helpline / CPGRAMS.',
      hi: 'वार्ड नगर ज़ोनल कार्यालय → जिला DDMA नियंत्रण कक्ष → राज्य आपात हेल्पलाइन / CPGRAMS।',
    },
  },
  {
    stateCode: 'GJ',
    stateName: 'Gujarat',
    primaryAuthority: 'Ahmedabad Municipal Corporation (AMC) / District Administration & GSDMA',
    departmentNote: {
      en: 'City Heat Action Plans coordinate yellow/orange/red alerts, designated cooling centres, drinking water distribution, and hospital readiness.',
      hi: 'शहर हीट एक्शन प्लान पीला/नारंगी/लाल अलर्ट, नामित कूलिंग सेंटर, पेयजल वितरण और अस्पताल तैयारी समन्वित करता है।',
    },
    portalUrl: 'https://ahmedabadcity.gov.in/',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'Municipal Ward Civic Centre → City Disaster Cell / Collectorate → GSDMA / CPGRAMS.',
      hi: 'नगर वार्ड नागरिक केंद्र → शहर आपदा सेल / कलेक्ट्रेट → GSDMA / CPGRAMS।',
    },
  },
  {
    stateCode: 'MH',
    stateName: 'Maharashtra',
    primaryAuthority: 'Municipal Corporation (e.g., NMC Nagpur), District Collectorate & Labour Dept',
    departmentNote: {
      en: 'Urban local bodies publish heat cooling points and water measures; workplace heat advisories fall under the Maharashtra Labour Department (Mahakamgar).',
      hi: 'नगर निकाय कूलिंग पॉइंट और पेयजल उपाय जारी करते हैं; कार्यस्थल गर्मी सलाह महाराष्ट्र श्रम विभाग (महाकामगार) देखता है।',
    },
    portalUrl: 'https://www.nmcnagpur.gov.in/',
    lastVerified: '2026-12-26',
    escalationPath: {
      en: 'Municipal Zone Office / Labour Officer (for workplaces) → District DDMA → State Disaster Cell / CPGRAMS.',
      hi: 'नगर ज़ोन कार्यालय / श्रम अधिकारी → जिला DDMA → राज्य आपदा सेल / CPGRAMS।',
    },
  },
]);

export const ISSUE_GUIDES = Object.freeze({
  cooling_centre: {
    label: { en: 'Find or verify a cooling centre / shaded rest space', hi: 'कूलिंग सेंटर या छायादार विश्राम स्थल खोजें/पुष्टि करें' },
    departmentHint: 'municipal_corporation',
    steps: {
      en: [
        'Check the entry’s "Last verified" date and seasonal window before leaving — an older or unconfirmed listing may not be open.',
        'Confirm ramp/step-free access, drinking water, and seating details; if marked "Unconfirmed", call the municipal/ward office first.',
        'If a listed centre is closed or inaccessible, use the suggested accessible alternative shown on the entry card.',
      ],
      hi: [
        'निकलने से पहले प्रविष्टि की "अंतिम सत्यापन" तिथि और मौसमी अवधि जाँचें।',
        'रैंप पहुँच, पेयजल और बैठने की व्यवस्था देखें; "अपुष्ट" होने पर पहले नगर/वार्ड कार्यालय से पुष्टि करें।',
        'बंद या असुगम होने पर कार्ड में सुझाया गया सुलभ विकल्प उपयोग करें।',
      ],
    },
    documents: {
      en: [
        'No ID card or application form should be assumed required to enter a public heat-relief space; check the issuing order if any rule applies.',
        'Optional: note the ward name, nearest public landmark, and time of visit if reporting a locked or unavailable centre.',
      ],
      hi: [
        'सार्वजनिक राहत केंद्र के लिए सामान्यतः किसी पहचान पत्र या आवेदन की आवश्यकता नहीं माननी चाहिए; लागू आदेश की जाँच करें।',
        'वैकल्पिक: बंद केंद्र की सूचना देने के लिए वार्ड नाम, नज़दीकी लैंडमार्क और समय नोट करें।',
      ],
    },
  },
  drinking_water: {
    label: { en: 'Report an empty or broken drinking water point / piyau', hi: 'खाली या खराब पेयजल केंद्र / प्याऊ की सूचना दें' },
    departmentHint: 'water_supply',
    steps: {
      en: [
        'Confirm whether the kiosk is listed as an active municipal water point (plan documents alone do not prove a kiosk exists).',
        'Contact the municipal water works / ward office with the ward number, landmark, and time observed (avoid sharing home address or phone publicly).',
        'Save any official ticket number locally using our Reference Tracker — it will be masked automatically.',
      ],
      hi: [
        'जाँचें कि प्याऊ सक्रिय नगर केंद्र के रूप में दर्ज है या केवल योजना प्रस्ताव है।',
        'वार्ड संख्या, लैंडमार्क और समय के साथ नगर जल कार्य / वार्ड कार्यालय से संपर्क करें।',
        'प्राप्त टिकट कोड को हमारे संदर्भ ट्रैकर में सुरक्षित रूप से सहेजें (यह स्वतः मास्क होगा)।',
      ],
    },
    documents: {
      en: [
        'Optional: ward number/name, nearest public landmark, date and time observed.',
        'Do not attach Aadhaar, personal medical records, or unredacted phone numbers to public posts.',
      ],
      hi: [
        'वैकल्पिक: वार्ड नाम/संख्या, नज़दीकी लैंडमार्क, दिनांक और समय।',
        'सार्वजनिक पोस्ट में आधार, स्वास्थ्य रिकॉर्ड या फ़ोन नंबर न जोड़ें।',
      ],
    },
  },
  worker_protection: {
    label: { en: 'Outdoor worker heat-safety & school-timing advisories', hi: 'बाहर काम करने वालों व विद्यालय समय की सलाह' },
    departmentHint: 'labour',
    steps: {
      en: [
        'Review the latest NCDC/MoHFW national heat health advisory and Ministry of Education guidance linked in this hub.',
        'Check your state Labour Department or District Magistrate order for peak-afternoon shift adjustments and mandatory shade/water.',
        'For acute heat illness on site, call 108/112 immediately — do not wait for a grievance portal.',
      ],
      hi: [
        'इस केंद्र में दिए NCDC/MoHFW स्वास्थ्य मार्गदर्शन और शिक्षा मंत्रालय की सलाह देखें।',
        'दोपहर की शिफ्ट में छूट, छाया और पेयजल के लिए राज्य श्रम विभाग या जिला आदेश जाँचें।',
        'गंभीर गर्मी बीमारी पर तुरंत 108/112 पर कॉल करें।',
      ],
    },
    documents: {
      en: [
        'Optional: copy or link of the published seasonal advisory order and work-site location/ward.',
        'Keep worker names and health details out of browser notes.',
      ],
      hi: [
        'वैकल्पिक: प्रकाशित सलाह आदेश का संदर्भ और कार्यस्थल वार्ड।',
        'ब्राउज़र नोट में कामगारों के नाम या स्वास्थ्य विवरण न लिखें।',
      ],
    },
  },
});

export const PREPAREDNESS_CHECKLIST = Object.freeze([
  {
    id: 'alerts',
    en: 'Checked official NDMA SACHET or IMD district heat alert today.',
    hi: 'आज आधिकारिक NDMA SACHET या IMD जिला गर्मी अलर्ट जाँचा।',
  },
  {
    id: 'water',
    en: 'Planned drinking water bottle / ORS pack and identified a shaded stop.',
    hi: 'पेयजल बोतल / ORS पैक साथ रखने और छायादार पड़ाव की योजना बनाई।',
  },
  {
    id: 'hours',
    en: 'Confirmed cooling centre hours directly if marked stale or unconfirmed.',
    hi: 'पुराना या अपुष्ट दिखने पर कूलिंग सेंटर के समय की सीधी पुष्टि की।',
  },
  {
    id: 'alt',
    en: 'Noted a step-free accessible alternative and emergency numbers (112 / 108).',
    hi: 'रैंप-युक्त सुलभ विकल्प और आपातकालीन नंबर (112 / 108) नोट किए।',
  },
]);

export const HEAT_CATALOG = [
  // ---- OFFICIAL PUBLISHED REFERENCES (reusing verified URLs from repo) ----
  {
    id: 'dl-ddma-hap',
    category: 'ward_measure',
    department: 'disaster_management',
    dataOrigin: 'official_reference',
    stateCode: 'DL',
    state: 'NCT of Delhi',
    district: 'All Delhi Districts',
    ward: 'NCT-wide',
    authority: 'Delhi Disaster Management Authority (DDMA)',
    schematicCoord: { x: 26, y: 26 },
    amenities: {
      stepFree: null,
      seating: null,
      water: true,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: 'up-lko-demo-hall',
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Delhi Heat Wave Action Plan (2023 document, p. 51)',
          hi: 'दिल्ली हीट वेव एक्शन प्लान (2023 दस्तावेज़, पृ. 51)',
        },
        summary: {
          en: 'During heat alerts, the 2023 plan directs agencies to arrange cooling spaces and extra drinking water. It does not certify that any specific ward centre is open right now.',
          hi: 'गर्मी की चेतावनी के दौरान 2023 योजना में कूलिंग स्थान और अतिरिक्त पेयजल की व्यवस्था का निर्देश है। इससे किसी केंद्र के अभी खुले होने की पुष्टि नहीं होती।',
        },
        sourceUrl:
          'https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/nidm-heat_wave_action_plan_05.07.2023_1.pdf#page=51',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T09:00:00+05:30',
        hoursNote: null,
        extraLinks: [],
      },
      {
        version: 'v2',
        state: 'conflict',
        title: {
          en: 'Delhi Heat Action Plan (2025 document, p. 47) — date conflict flagged',
          hi: 'दिल्ली हीट एक्शन प्लान (2025 दस्तावेज़, पृ. 47) — तिथि विरोधाभास चिह्नित',
        },
        summary: {
          en: 'Calls for identifying shelters before summer, shaded cool-roof bus stops, and drinking water at worksites. Note conflict: p. 75 cites March–June survey period while p. 53 cites March–July response phase. Confirm exact dates with DDMA.',
          hi: 'गर्मी से पहले आश्रय चिह्नित करने, ठंडी छत वाले बस स्टॉप और कार्यस्थलों पर पेयजल की योजना है। विरोधाभास: पृ. 75 पर मार्च–जून और पृ. 53 पर मार्च–जुलाई अवधि है। DDMA से पुष्टि करें।',
        },
        sourceUrl:
          'https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/hap_delhi_21.4.25_1.pdf#page=47',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T09:15:00+05:30',
        hoursNote: null,
        extraLinks: [
          {
            label: 'Ward survey passage (p. 75)',
            url: 'https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/hap_delhi_21.4.25_3.pdf#page=75',
          },
          {
            label: 'Response phase passage (p. 53)',
            url: 'https://ddma.delhi.gov.in/sites/default/files/ddma/generic_multiple_files/hap_delhi_21.4.25_3.pdf#page=53',
          },
        ],
      },
    ],
  },
  {
    id: 'od-dhenkanal-jal-chhatra',
    category: 'drinking_water',
    department: 'water_supply',
    dataOrigin: 'official_reference',
    stateCode: 'OD',
    state: 'Odisha',
    district: 'Dhenkanal',
    ward: 'Every municipal ward (plan level)',
    authority: 'Dhenkanal District Administration',
    schematicCoord: { x: 74, y: 58 },
    amenities: {
      stepFree: null,
      seating: null,
      water: true,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Dhenkanal Heat Wave Management Action Plan 2023 (p. 20) — Jal Chhatra',
          hi: 'ढेंकानाल हीट वेव प्रबंधन योजना 2023 (पृ. 20) — जल छत्र',
        },
        summary: {
          en: 'Proposes a drinking water kiosk (Jal Chhatra) at a strategic point in each municipal ward and regular ward meetings. This hub does not fabricate individual kiosk addresses or live open status from the plan.',
          hi: 'प्रत्येक नगर वार्ड में उपयुक्त स्थान पर जल छत्र और नियमित वार्ड बैठक का प्रस्ताव है। इस योजना के आधार पर व्यक्तिगत प्याऊ पते या लाइव स्थिति अनुमानित नहीं की जाती।',
        },
        sourceUrl:
          'https://dhenkanal.odisha.gov.in/sites/default/files/2023-06/2023041943.pdf#page=20',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T09:30:00+05:30',
        hoursNote: null,
        extraLinks: [],
      },
    ],
  },
  {
    id: 'jk-jammu-tawi-cooling',
    category: 'cooling_centre',
    department: 'municipal_corporation',
    dataOrigin: 'official_reference',
    stateCode: 'JK',
    state: 'Jammu & Kashmir',
    district: 'Jammu',
    ward: 'Tawi Riverfront (Ward unspecified)',
    authority: 'Jammu Municipal Corporation (JMC)',
    schematicCoord: { x: 22, y: 12 },
    amenities: {
      stepFree: null,
      seating: null,
      water: null,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Tawi Riverfront Net Zero Cooling Station (JMC news item 716)',
          hi: 'तवी रिवरफ्रंट नेट ज़ीरो कूलिंग स्टेशन (JMC समाचार 716)',
        },
        summary: {
          en: 'JMC announced a solar-powered cooling room for visitors at Tawi Riverfront. Operating hours, drinking water, step-free access, and current operational status are unconfirmed — verify with JMC before travelling.',
          hi: 'JMC ने तवी रिवरफ्रंट पर आगंतुकों के लिए सौर ऊर्जा से चलने वाले शीतल कक्ष की घोषणा की। संचालन समय, पेयजल, रैंप पहुँच और वर्तमान स्थिति अपुष्ट हैं।',
        },
        sourceUrl: 'https://jmc.jk.gov.in/newsdetail.aspx?id=716',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T09:45:00+05:30',
        hoursNote: null,
        extraLinks: [],
      },
    ],
  },
  {
    id: 'in-ncdc-heat-advisory',
    category: 'heat_advisory',
    department: 'health',
    dataOrigin: 'official_reference',
    stateCode: 'IN',
    state: 'All India (National)',
    district: 'All Districts',
    ward: 'National guidance',
    authority: 'NCDC / Ministry of Health & Family Welfare',
    schematicCoord: { x: 50, y: 20 },
    amenities: {
      stepFree: null,
      seating: null,
      water: true,
      ors: true,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'National Heat Health Advisory & Outdoor Worker Guidance (PDF)',
          hi: 'राष्ट्रीय गर्मी स्वास्थ्य सलाह एवं बाहरी कामगार मार्गदर्शन (PDF)',
        },
        summary: {
          en: 'Recommends scheduling heavy outdoor work during cooler morning/evening hours, providing safe drinking water and shaded rest breaks, and seeking immediate care for heat stroke signs via 108/112.',
          hi: 'भारी बाहरी कार्य सुबह/शाम के ठंडे समय में करने, सुरक्षित पेयजल और छाया में विश्राम देने तथा हीट स्ट्रोक के लक्षण होने पर 108/112 पर संपर्क करने की सलाह है।',
        },
        sourceUrl: 'https://www.ncdc.mohfw.gov.in/uploads/pdf/heat2.pdf',
        published: '2026-05-13',
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T10:00:00+05:30',
        hoursNote: null,
        extraLinks: [
          {
            label: 'NDMA SACHET live alert portal',
            url: 'https://sachet.ndma.gov.in/',
          },
        ],
      },
    ],
  },
  {
    id: 'in-moe-school-advisory',
    category: 'ward_measure',
    department: 'education',
    dataOrigin: 'official_reference',
    stateCode: 'IN',
    state: 'All India (National)',
    district: 'All Districts',
    ward: 'All School Wards',
    authority: 'Ministry of Education, Govt. of India',
    schematicCoord: { x: 58, y: 30 },
    amenities: {
      stepFree: null,
      seating: true,
      water: true,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Ministry of Education Heat Wave Precautions for Schools',
          hi: 'शिक्षा मंत्रालय द्वारा विद्यालयों के लिए गर्मी बचाव निर्देश',
        },
        summary: {
          en: 'Advises shorter morning assemblies under cover, drinking water at multiple points, flexible uniform/footwear guidance during heat waves, and avoiding afternoon outdoor sports.',
          hi: 'प्रातः सभा छाया में और छोटी रखने, कई स्थानों पर पेयजल व्यवस्था, गर्मी में सुविधाजनक पोशाक तथा दोपहर के खेलों से बचाव की सलाह।',
        },
        sourceUrl:
          'https://www.pib.gov.in/Pressreleaseshare.aspx?PRID=1824489&lang=2&reg=48',
        published: '2022-05-11',
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T10:15:00+05:30',
        hoursNote: null,
        extraLinks: [],
      },
    ],
  },
  {
    id: 'od-sambalpur-unavailable',
    category: 'heat_advisory',
    department: 'disaster_management',
    dataOrigin: 'official_reference',
    stateCode: 'OD',
    state: 'Odisha',
    district: 'Sambalpur',
    ward: 'District-wide (feed unavailable)',
    authority: 'Sambalpur District Disaster Management Authority',
    schematicCoord: { x: 82, y: 44 },
    amenities: {
      stepFree: null,
      seating: null,
      water: null,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'unavailable',
        title: {
          en: 'Sambalpur ward-level cooling list (source currently unavailable)',
          hi: 'संबलपुर वार्ड कूलिंग सूची (स्रोत वर्तमान में अनुपलब्ध)',
        },
        summary: {
          en: 'No verified ward-level cooling centre list is indexed here yet. Use the official district disaster management directory link or NDMA SACHET alerts instead.',
          hi: 'यहाँ अभी संबलपुर की सत्यापित वार्ड कूलिंग सूची उपलब्ध नहीं है। इसके बजाय आधिकारिक जिला आपदा प्रबंधन निर्देशिका या NDMA SACHET देखें।',
        },
        sourceUrl:
          'https://sambalpur.odisha.gov.in/en/directory/disaster-management',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T10:20:00+05:30',
        hoursNote: null,
        extraLinks: [],
      },
    ],
  },
  {
    id: 'mh-nagpur-labour',
    category: 'ward_measure',
    department: 'labour',
    dataOrigin: 'official_reference',
    stateCode: 'MH',
    state: 'Maharashtra',
    district: 'Nagpur',
    ward: 'Municipal Limits (Advisory)',
    authority: 'Maharashtra Labour Department (Mahakamgar) & NMC',
    schematicCoord: { x: 46, y: 66 },
    amenities: {
      stepFree: null,
      seating: null,
      water: null,
      ors: null,
      restroom: null,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Nagpur Municipal & Labour Heat Preparedness Portal Reference',
          hi: 'नागपुर नगर व श्रम गर्मी तैयारी पोर्टल संदर्भ',
        },
        summary: {
          en: 'Directs residents and employers to official NMC and Mahakamgar portals for published seasonal worker-safety orders and designated respite spaces. No live shift order is cached here.',
          hi: 'प्रकाशित मौसमी कामगार सुरक्षा आदेशों और नामित विश्राम स्थानों के लिए आधिकारिक NMC व महाकामगार पोर्टल का संदर्भ। यहाँ कोई लाइव आदेश कैश नहीं है।',
        },
        sourceUrl: 'https://www.nmcnagpur.gov.in/',
        published: null,
        effectiveFrom: null,
        effectiveTo: null,
        lastVerified: '2026-12-26',
        statusCheckedAt: '2026-12-26T10:30:00+05:30',
        hoursNote: null,
        extraLinks: [
          {
            label: 'Maharashtra Labour Dept (Mahakamgar)',
            url: 'https://mahakamgar.maharashtra.gov.in/',
          },
        ],
      },
    ],
  },

  // ---- PRIVACY-SAFE ILLUSTRATIVE DEMO RECORDS (explicitly labeled, sourceUrl: null) ----
  {
    id: 'up-lko-demo-hall',
    category: 'cooling_centre',
    department: 'municipal_corporation',
    dataOrigin: 'illustrative_demo',
    stateCode: 'UP',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    ward: 'Ward 14 — Hazratganj (Sample)',
    authority: 'Lucknow Municipal Corporation / DDMA (Illustrative)',
    schematicCoord: { x: 48, y: 40 },
    amenities: {
      stepFree: true,
      seating: true,
      water: true,
      ors: true,
      restroom: true,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Community Hall Cooling Room — Sample Entry (v1)',
          hi: 'सामुदायिक हॉल कूलिंग कक्ष — सैंपल प्रविष्टि (v1)',
        },
        summary: {
          en: 'Illustrative demo record showing a published hall cooling space prior to updated ramp verification.',
          hi: 'अद्यतन रैंप सत्यापन से पहले नामित हॉल कूलिंग स्थान दर्शाने वाला काल्पनिक सैंपल रिकॉर्ड।',
        },
        sourceUrl: null,
        published: '2026-04-01',
        effectiveFrom: '2026-03-15',
        effectiveTo: '2026-07-15',
        lastVerified: '2026-12-10',
        statusCheckedAt: '2026-12-10T10:00:00+05:30',
        hoursNote: '09:00–18:00 (sample published hours)',
        extraLinks: [
          { label: 'Lucknow DDMA official portal', url: 'https://lucknow.nic.in/disaster-management/' },
        ],
      },
      {
        version: 'v2',
        state: 'amended',
        title: {
          en: 'Community Hall Cooling Room — Accessible Step-Free Entry (Sample)',
          hi: 'सामुदायिक हॉल कूलिंग कक्ष — रैंप-युक्त सुलभ प्रवेश (सैंपल)',
        },
        summary: {
          en: 'Privacy-safe sample entry demonstrating a fully documented cooling space with ramp access, shaded seating, chilled drinking water, ORS desk, and restrooms. Not a real-time availability claim.',
          hi: 'रैंप पहुँच, छायादार बैठने, पेयजल, ORS डेस्क और शौचालय के साथ एक गोपनीयता-सुरक्षित सैंपल प्रविष्टि। यह लाइव उपलब्धता दावा नहीं है।',
        },
        sourceUrl: null,
        published: '2026-12-18',
        effectiveFrom: '2026-12-01',
        effectiveTo: '2027-07-15',
        lastVerified: '2026-12-24',
        statusCheckedAt: '2026-12-24T11:30:00+05:30',
        hoursNote: '09:00–19:00 daily (sample; verify before travel)',
        extraLinks: [
          { label: 'IMD Lucknow weather page', url: 'https://mausam.imd.gov.in/lucknow/' },
        ],
      },
    ],
  },
  {
    id: 'up-lko-demo-busstop',
    category: 'cooling_centre',
    department: 'municipal_corporation',
    dataOrigin: 'illustrative_demo',
    stateCode: 'UP',
    state: 'Uttar Pradesh',
    district: 'Lucknow',
    ward: 'Ward 22 — Alambagh Market (Sample)',
    authority: 'Municipal Zone Office (Illustrative)',
    schematicCoord: { x: 35, y: 49 },
    amenities: {
      stepFree: false,
      seating: true,
      water: true,
      ors: false,
      restroom: false,
    },
    accessibleAlternativeId: 'up-lko-demo-hall',
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Market Shaded Canopy & Seating Stop (Sample — not step-free)',
          hi: 'बाज़ार छायादार विश्राम स्टॉप (सैंपल — रैंप उपलब्ध नहीं)',
        },
        summary: {
          en: 'Sample entry showing a stepped kerb without ramp access. Visitors needing step-free entry or ORS support are directed to the linked accessible alternative.',
          hi: 'बिना रैंप पहुँच वाला सैंपल विश्राम स्टॉप। रैंप या ORS सहायता के लिए सुझाए गए सुलभ विकल्प का उपयोग करें।',
        },
        sourceUrl: null,
        published: '2026-12-15',
        effectiveFrom: '2026-12-01',
        effectiveTo: '2027-06-30',
        lastVerified: '2026-12-23',
        statusCheckedAt: '2026-12-23T14:00:00+05:30',
        hoursNote: '08:00–20:00 (sample)',
        extraLinks: [],
      },
    ],
  },
  {
    id: 'gj-amd-demo-piyau',
    category: 'drinking_water',
    department: 'water_supply',
    dataOrigin: 'illustrative_demo',
    stateCode: 'GJ',
    state: 'Gujarat',
    district: 'Ahmedabad',
    ward: 'Ward 08 — Transit Stand (Sample · Stale)',
    authority: 'AMC Water Works (Illustrative)',
    schematicCoord: { x: 18, y: 56 },
    amenities: {
      stepFree: true,
      seating: false,
      water: true,
      ors: false,
      restroom: false,
    },
    accessibleAlternativeId: null,
    history: [
      {
        version: 'v1',
        state: 'published',
        title: {
          en: 'Public Drinking Water Kiosk / Piyau (Sample — stale verification)',
          hi: 'सार्वजनिक पेयजल केंद्र / प्याऊ (सैंपल — पुराना सत्यापन)',
        },
        summary: {
          en: 'Illustrative stale water point (last checked more than 14 days ago). Treated as unverified until refreshed by the issuing municipal authority.',
          hi: '14 दिन से अधिक पुराना सैंपल पेयजल केंद्र। प्राधिकरण द्वारा पुनः पुष्टि होने तक इसे असत्यापित माना जाता है।',
        },
        sourceUrl: null,
        published: '2026-11-01',
        effectiveFrom: '2026-11-01',
        effectiveTo: '2027-05-31',
        lastVerified: '2026-11-20',
        statusCheckedAt: '2026-11-20T09:00:00+05:30',
        hoursNote: '07:00–21:00 (stale sample)',
        extraLinks: [
          { label: 'AMC official portal', url: 'https://ahmedabadcity.gov.in/' },
        ],
      },
    ],
  },
  {
    id: 'gj-amd-demo-cancelled',
    category: 'cooling_centre',
    department: 'municipal_corporation',
    dataOrigin: 'illustrative_demo',
    stateCode: 'GJ',
    state: 'Gujarat',
    district: 'Ahmedabad',
    ward: 'Ward 19 — Civic Annex (Sample · Closed)',
    authority: 'AMC Civic Relief Cell (Illustrative)',
    schematicCoord: { x: 28, y: 69 },
    amenities: {
      stepFree: true,
      seating: true,
      water: false,
      ors: false,
      restroom: false,
    },
    accessibleAlternativeId: 'up-lko-demo-hall',
    history: [
      {
        version: 'v1',
        state: 'cancelled',
        title: {
          en: 'Temporary Hall Cooling Annex (Sample — withdrawn)',
          hi: 'अस्थायी हॉल कूलिंग कक्ष (सैंपल — वापस लिया गया)',
        },
        summary: {
          en: 'Illustrative withdrawn entry demonstrating how cancelled or closed seasonal centres are clearly flagged so citizens do not travel unnecessarily.',
          hi: 'वापस लिए गए या बंद मौसमी केंद्र का सैंपल उदाहरण ताकि नागरिक अनावश्यक यात्रा न करें।',
        },
        sourceUrl: null,
        published: '2026-12-01',
        effectiveFrom: '2026-12-01',
        effectiveTo: '2026-12-15',
        lastVerified: '2026-12-20',
        statusCheckedAt: '2026-12-20T16:10:00+05:30',
        hoursNote: 'Closed — sample maintenance withdrawal',
        extraLinks: [],
      },
    ],
  },
];
