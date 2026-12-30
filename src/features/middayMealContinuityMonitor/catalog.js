/**
 * Verified jurisdiction-aware reference catalog for the
 * Public School Mid-Day Meal Quality and Service Continuity Monitor (#6936).
 *
 * Anti-fabrication rules:
 *  - Every URL is a credential-free HTTPS official .gov.in / .nic.in URL already
 *    verified in Civic Help Setu.
 *  - Unlisted states/UTs fall back explicitly to India.gov.in with an `incomplete`
 *    flag — never invented state portal URLs or local officer phone numbers.
 *  - Live meal counts, stock registers, and inspection feeds are NOT connected;
 *    they are marked explicitly as `unavailable`.
 */

import { DEFAULT_REFERENCE_DATE } from './schema.js';

export const CATALOG_METADATA = Object.freeze({
  issueNumber: 6936,
  catalogVersion: '2026.12.1',
  referenceDate: DEFAULT_REFERENCE_DATE,
  ruleVersion: '2026.4-pm-poshan',
  staleThresholdDays: 180,
});

export const OFFICIAL_SOURCES = Object.freeze([
  {
    id: 'src_pmposhan_portal',
    title: 'PM POSHAN National Scheme Portal (MoE / DoSEL)',
    authority: 'Department of School Education & Literacy (DoSEL), Ministry of Education',
    tier: 'central',
    geography: 'All India (Central framework)',
    sourceUrl: 'https://pmposhan.education.gov.in/',
    lastVerified: '2026-11-28',
    ruleVersion: '2026.4-pm-poshan',
    dataQuality: 'verified',
    summary:
      'National policy portal for PM POSHAN covering hot cooked meal norms, Balvatika & Classes I–VIII eligibility, and scheme circulars.',
    conflictNote: '',
  },
  {
    id: 'src_pmposhan_guidelines_2023',
    title: 'PM POSHAN Scheme Guidelines (Monitoring & Grievance Chapter)',
    authority: 'Ministry of Education, Government of India',
    tier: 'central',
    geography: 'All India',
    sourceUrl:
      'https://pmposhan.education.gov.in/Files/Guidelines/2023/Guidelines%20on%20PM%20POSHAN%20SCHEME.pdf#page=116',
    lastVerified: '2026-11-15',
    ruleVersion: 'PM-POSHAN-2023-PDF',
    dataQuality: 'verified',
    summary:
      'Official guideline reference covering school/block/district monitoring committees, social audit expectations, and grievance handling.',
    conflictNote:
      'State-specific implementation orders may modify timelines, tasting rosters, or escalation offices beyond the baseline PDF.',
  },
  {
    id: 'src_parent_testing_circular',
    title: 'Circular on Parent/SMC Presence During Mid-Day Meal Testing',
    authority: 'Ministry of Education (erstwhile MHRD)',
    tier: 'central',
    geography: 'All India (legacy baseline circular)',
    sourceUrl:
      'https://pmposhan.education.gov.in/Files/OrderCirculars/2015/Presence_of_parentsTesting_MDM.pdf',
    lastVerified: '2025-11-10',
    ruleVersion: 'MDM-2015-LEGACY',
    dataQuality: 'outdated',
    summary:
      'Legacy circular outlining meal tasting before serving in the presence of parents or School Management Committee (SMC) members.',
    conflictNote:
      'Snapshot is older than 180 days; verify whether your state education department issued a newer tasting-register circular.',
  },
  {
    id: 'src_dosel_portal',
    title: 'Department of School Education & Literacy (DoSEL)',
    authority: 'Ministry of Education, Government of India',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://dsel.education.gov.in/',
    lastVerified: '2026-10-20',
    ruleVersion: '2026.4-pm-poshan',
    dataQuality: 'verified',
    summary:
      'Parent ministry portal hosting national school education policy, Samagra Shiksha convergence, and administrative notices.',
    conflictNote: '',
  },
  {
    id: 'src_nfsa_portal',
    title: 'National Food Security Act (NFSA) Portal — Food Security Allowance Context',
    authority: 'Department of Food & Public Distribution',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://nfsa.gov.in/',
    lastVerified: '2026-09-12',
    ruleVersion: 'NFSA-2013-FSA',
    dataQuality: 'conflicting',
    summary:
      'Statutory food security framework underpinning meal entitlements and Food Security Allowance (FSA) rules when meals cannot be served.',
    conflictNote:
      'Conflict/variation: State notifications differ on the exact threshold of consecutive missed days, dry-ration vs. cash substitution, and disbursement schedule during school closures or supply breaks. Confirm your state FSA order.',
  },
  {
    id: 'src_indiacode_rules',
    title: 'India Code — Statutory Acts & Rules Repository',
    authority: 'Legislative Department, Ministry of Law & Justice',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://www.indiacode.nic.in/',
    lastVerified: '2026-10-05',
    ruleVersion: 'INDIACODE-2026',
    dataQuality: 'verified',
    summary:
      'Official repository for statutory texts including NFSA 2013 and RTE Act 2009 references. Verify latest amendments directly.',
    conflictNote: '',
  },
  {
    id: 'src_fssai_eat_right',
    title: 'FSSAI Eat Right School Initiative',
    authority: 'Food Safety and Standards Authority of India (FSSAI)',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://eatrightindia.gov.in/eatrightschool',
    lastVerified: '2026-10-18',
    ruleVersion: 'FSSAI-ERS-2026',
    dataQuality: 'verified',
    summary:
      'Food hygiene, kitchen sanitation, and safe-food handling guidance for school campuses (including private campuses outside PM POSHAN).',
    conflictNote: '',
  },
  {
    id: 'src_fssai_foscos',
    title: 'FoSCoS — Food Safety Compliance System (FSSAI)',
    authority: 'Food Safety and Standards Authority of India (FSSAI)',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://foscos.fssai.gov.in/',
    lastVerified: '2026-10-14',
    ruleVersion: 'FSSAI-FOSCOS-2026',
    dataQuality: 'verified',
    summary:
      'Official food business licensing and compliance system, useful when checking centralized kitchen / NGO food operator compliance.',
    conflictNote:
      'Centralized kitchen NGOs and state food-safety wings share inspection duties; confirm whether complaint goes to District Food Safety Officer or Education Dept.',
  },
  {
    id: 'src_cpgrams',
    title: 'CPGRAMS Central Public Grievance Portal',
    authority: 'DARPG, Government of India',
    tier: 'central',
    geography: 'All India (Central & routed state escalation)',
    sourceUrl: 'https://pgportal.gov.in/',
    lastVerified: '2026-12-01',
    ruleVersion: 'CPGRAMS-2026',
    dataQuality: 'verified',
    summary:
      'Formal online public grievance redressal channel for unresolved systemic escalations after school/block/district channels.',
    conflictNote: '',
  },
  {
    id: 'src_rti_online',
    title: 'RTI Online Portal (Central Public Authorities)',
    authority: 'DoPT, Government of India',
    tier: 'central',
    geography: 'Central authorities (states maintain separate RTI portals)',
    sourceUrl: 'https://rtionline.gov.in/',
    lastVerified: '2026-11-22',
    ruleVersion: 'RTI-2005-CENTRAL',
    dataQuality: 'verified',
    summary:
      'Request official records such as inspection registers, foodgrain lifting logs, or cooking-cost release orders from central authorities.',
    conflictNote:
      'State education departments generally require state RTI portals or offline IPO/postal applications rather than the central portal.',
  },
  {
    id: 'src_ncpcr_ebaalnidan',
    title: 'NCPCR e-Baal Nidan Portal',
    authority: 'National Commission for Protection of Child Rights (NCPCR)',
    tier: 'central',
    geography: 'All India',
    sourceUrl: 'https://ebaalnidan.nic.in/',
    lastVerified: '2026-11-05',
    ruleVersion: 'NCPCR-2026',
    dataQuality: 'verified',
    summary:
      'Safe escalation route for serious or systemic child-rights and nutrition-denial violations where routine administrative redressal fails.',
    conflictNote:
      'Do not treat as an emergency dispatch line; acute medical or safety danger requires 112 / 108 / 1098.',
  },
  {
    id: 'src_mh_education',
    title: 'Maharashtra School Education Department Portal',
    authority: 'School Education & Sports Department, Government of Maharashtra',
    tier: 'state',
    geography: 'Maharashtra',
    sourceUrl: 'https://education.maharashtra.gov.in/',
    lastVerified: '2026-11-02',
    ruleVersion: 'MH-MDM-2026',
    dataQuality: 'verified',
    summary:
      'State education portal covering government and aided school oversight, circular updates, and district Zilla Parishad linkages.',
    conflictNote: '',
  },
  {
    id: 'src_mh_aaplesarkar',
    title: 'Aaple Sarkar Grievance & Citizen Portal (Maharashtra)',
    authority: 'Government of Maharashtra',
    tier: 'state',
    geography: 'Maharashtra',
    sourceUrl: 'https://aaplesarkar.mahaonline.gov.in/',
    lastVerified: '2026-11-02',
    ruleVersion: 'MH-GRIEV-2026',
    dataQuality: 'verified',
    summary:
      'State-level grievance filing and tracking portal for unresolved block/district education office service interruptions.',
    conflictNote: '',
  },
  {
    id: 'src_up_basic_edu',
    title: 'Uttar Pradesh Basic Education Portal',
    authority: 'Department of Basic Education, Government of Uttar Pradesh',
    tier: 'state',
    geography: 'Uttar Pradesh',
    sourceUrl: 'https://basiceducation.up.gov.in/',
    lastVerified: '2026-10-25',
    ruleVersion: 'UP-PM-POSHAN-2026',
    dataQuality: 'verified',
    summary:
      'State portal for primary/upper primary school administration and state PM POSHAN directives.',
    conflictNote: '',
  },
  {
    id: 'src_up_jansunwai',
    title: 'Jansunwai Samadhan Portal (Uttar Pradesh)',
    authority: 'Government of Uttar Pradesh',
    tier: 'state',
    geography: 'Uttar Pradesh',
    sourceUrl: 'https://jansunwai.up.nic.in/',
    lastVerified: '2026-11-18',
    ruleVersion: 'UP-JANSUNWAI-2026',
    dataQuality: 'verified',
    summary:
      'Official integrated grievance redressal system routing complaints to BSA, BEO, or District Magistrate offices.',
    conflictNote: '',
  },
  {
    id: 'src_tn_schools',
    title: 'Tamil Nadu School Education Portal',
    authority: 'School Education Department, Government of Tamil Nadu',
    tier: 'state',
    geography: 'Tamil Nadu',
    sourceUrl: 'https://tnschools.gov.in/',
    lastVerified: '2026-11-08',
    ruleVersion: 'TN-NUTRITIOUS-2026',
    dataQuality: 'conflicting',
    summary:
      'State education portal covering school governance alongside Tamil Nadu’s state-supplemented Nutritious Meal Programme.',
    conflictNote:
      'State supplemental components (such as eggs/menu enhancements) follow state Social Welfare & Nutritious Meal Programme orders that may differ from baseline central PM POSHAN norms.',
  },
  {
    id: 'src_tn_cmcell',
    title: 'Tamil Nadu Chief Minister’s Special Cell Grievance Portal',
    authority: 'Government of Tamil Nadu',
    tier: 'state',
    geography: 'Tamil Nadu',
    sourceUrl: 'https://cmcell.tn.gov.in/',
    lastVerified: '2026-10-30',
    ruleVersion: 'TN-CMCELL-2026',
    dataQuality: 'verified',
    summary:
      'State-level public petition portal for escalating unresolved district/block school meal interruptions.',
    conflictNote: '',
  },
  {
    id: 'src_dl_edudel',
    title: 'Directorate of Education, GNCT of Delhi',
    authority: 'Directorate of Education, Government of NCT of Delhi',
    tier: 'state',
    geography: 'NCT of Delhi',
    sourceUrl: 'https://www.edudel.nic.in/',
    lastVerified: '2026-11-10',
    ruleVersion: 'DL-MDM-2026',
    dataQuality: 'conflicting',
    summary:
      'State portal for Delhi government schools; note separate municipal governance for MCD primary schools.',
    conflictNote:
      'Jurisdiction split: Government secondary/senior schools fall under DoE (GNCTD), while primary schools may fall under MCD Education Dept. Verify school management body first.',
  },
  {
    id: 'src_dl_pgms',
    title: 'PGMS Public Grievance Monitoring System (Delhi)',
    authority: 'Government of NCT of Delhi',
    tier: 'state',
    geography: 'NCT of Delhi',
    sourceUrl: 'https://pgms.delhi.gov.in/',
    lastVerified: '2026-11-10',
    ruleVersion: 'DL-PGMS-2026',
    dataQuality: 'verified',
    summary:
      'Delhi public grievance system for tracking unresolved school-level service continuity and quality issues.',
    conflictNote: '',
  },
  {
    id: 'src_hp_mdm_register',
    title: 'Himachal Pradesh MDM Grievance Registration',
    authority: 'Elementary Education Department, Government of Himachal Pradesh',
    tier: 'state',
    geography: 'Himachal Pradesh',
    sourceUrl: 'https://mdmhp.nic.in/Grievance/Register',
    lastVerified: '2026-10-12',
    ruleVersion: 'HP-MDM-2026',
    dataQuality: 'verified',
    summary:
      'Dedicated state Mid-Day Meal grievance registration endpoint for school-level meal quality and supply issues.',
    conflictNote: '',
  },
  {
    id: 'src_hp_mdm_track',
    title: 'Himachal Pradesh MDM Grievance Status Tracking',
    authority: 'Elementary Education Department, Government of Himachal Pradesh',
    tier: 'state',
    geography: 'Himachal Pradesh',
    sourceUrl: 'https://mdmhp.nic.in/Grievanc/Index/TR',
    lastVerified: '2026-10-12',
    ruleVersion: 'HP-MDM-2026',
    dataQuality: 'verified',
    summary:
      'Dedicated state status-tracking page for previously submitted HP MDM grievance references.',
    conflictNote: '',
  },
  {
    id: 'src_hp_cm_helpline',
    title: 'Himachal Pradesh CM Helpline (Mukhyamantri Seva Sankalp)',
    authority: 'Department of Information Technology, Govt of Himachal Pradesh',
    tier: 'state',
    geography: 'Himachal Pradesh',
    sourceUrl: 'https://dit.hp.gov.in/cm-helpline/',
    lastVerified: '2026-09-20',
    ruleVersion: 'HP-1100-2026',
    dataQuality: 'verified',
    summary:
      'State citizen helpline reference for escalations beyond block/district school offices.',
    conflictNote: '',
  },
  {
    id: 'src_wb_gov',
    title: 'Government of West Bengal Official Portal',
    authority: 'Government of West Bengal',
    tier: 'state',
    geography: 'West Bengal',
    sourceUrl: 'https://wb.gov.in/',
    lastVerified: '2026-08-18',
    ruleVersion: 'WB-PORTAL-2026',
    dataQuality: 'incomplete',
    summary:
      'Official state portal directory; dedicated district/block PM POSHAN grievance links are not individually indexed here.',
    conflictNote: '',
  },
  {
    id: 'src_india_gov_states',
    title: 'India.gov.in — Official Websites of States & UTs',
    authority: 'National Informatics Centre (NIC), Government of India',
    tier: 'state',
    geography: 'Unlisted States & Union Territories (fallback directory)',
    sourceUrl: 'https://www.india.gov.in/official-website-states-and-union-territories',
    lastVerified: '2026-12-05',
    ruleVersion: 'INDIA-GOV-2026',
    dataQuality: 'incomplete',
    summary:
      'Authoritative fallback directory to locate official education department and grievance portals for states/UTs not yet individually indexed.',
    conflictNote:
      'Specific block/district MDM officer contacts and local SLA windows are not centrally indexed here.',
  },
  {
    id: 'src_live_ams_unavailable',
    title: 'Live Daily School Meal Serving & Stock Feed (Not Connected)',
    authority: 'PM POSHAN Automated Monitoring System / State Portals',
    tier: 'district',
    geography: 'School / Block level',
    sourceUrl: '',
    lastVerified: null,
    ruleVersion: 'LIVE-FEED-UNAVAILABLE',
    dataQuality: 'unavailable',
    summary:
      'Real-time daily meal counts, cooking-cost fund transfers, foodgrain stock balances, and cook honorarium payment status are NOT connected to Civic Help Setu.',
    conflictNote:
      'Always verify live status through the school noticeboard, SMC register, or Block/District Education Office.',
  },
  {
    id: 'src_local_honorarium_incomplete',
    title: 'Block/Local Officer Directory & Cook-cum-Helper Payment SLAs',
    authority: 'District Education Office / Local Body (varies by state)',
    tier: 'local_body',
    geography: 'District, Block & Ward / Gram Panchayat',
    sourceUrl: 'https://pmposhan.education.gov.in/',
    lastVerified: '2026-07-01',
    ruleVersion: 'LOCAL-DIRECTORY-PARTIAL',
    dataQuality: 'incomplete',
    summary:
      'Local officer names, phone numbers, and exact cook-cum-helper honorarium release dates vary by district/block and are never guessed here.',
    conflictNote: '',
  },
]);

export const STATE_PROFILES = Object.freeze({
  MH: {
    code: 'MH',
    nameEn: 'Maharashtra',
    nameHi: 'महाराष्ट्र',
    stateAuthority: 'Directorate of Primary Education / School Education & Sports Dept, Maharashtra',
    districtAuthority: 'District Education Officer (Primary) / Zilla Parishad & Block Education Officer (BEO)',
    portalSourceId: 'src_mh_education',
    grievanceSourceId: 'src_mh_aaplesarkar',
    ruleVersion: 'MH-MDM-2026',
    hasDedicatedPortal: true,
    notesEn:
      'Rural primary schools are commonly coordinated via Zilla Parishad Education Officers; urban municipal schools route through the respective Municipal Corporation Education Department.',
    notesHi:
      'ग्रामीण प्राथमिक विद्यालय सामान्यतः जिला परिषद शिक्षा अधिकारी के अंतर्गत और शहरी स्कूल नगर निगम शिक्षा विभाग के माध्यम से संचालित होते हैं।',
  },
  UP: {
    code: 'UP',
    nameEn: 'Uttar Pradesh',
    nameHi: 'उत्तर प्रदेश',
    stateAuthority: 'PM POSHAN Authority / Department of Basic Education, Uttar Pradesh',
    districtAuthority: 'Basic Shiksha Adhikari (BSA) & Block Education Officer (BEO)',
    portalSourceId: 'src_up_basic_edu',
    grievanceSourceId: 'src_up_jansunwai',
    ruleVersion: 'UP-PM-POSHAN-2026',
    hasDedicatedPortal: true,
    notesEn:
      'Continuity breaks or quality complaints can be tracked locally with SMC/BEO and escalated via Jansunwai Samadhan to BSA / District Magistrate.',
    notesHi:
      'भोजन आपूर्ति बाधा या गुणवत्ता शिकायतें स्थानीय स्तर पर SMC/BEO से जाँची जाती हैं और जनसुनवाई समाधान के माध्यम से BSA/जिलाधिकारी तक भेजी जा सकती हैं।',
  },
  TN: {
    code: 'TN',
    nameEn: 'Tamil Nadu',
    nameHi: 'तमिलनाडु',
    stateAuthority: 'School Education Dept & Nutritious Meal Programme Wing, Tamil Nadu',
    districtAuthority: 'District Collector / Chief Educational Officer (CEO) & Block Development Office',
    portalSourceId: 'src_tn_schools',
    grievanceSourceId: 'src_tn_cmcell',
    ruleVersion: 'TN-NUTRITIOUS-2026',
    hasDedicatedPortal: true,
    notesEn:
      'State-supplemented menu items follow Tamil Nadu Nutritious Meal Programme orders, which may differ from baseline central PM POSHAN norms.',
    notesHi:
      'राज्य-समर्थित मेनू आइटम तमिलनाडु पौष्टिक भोजन कार्यक्रम के आदेशों के अनुसार होते हैं, जो केंद्रीय आधार मानकों से भिन्न हो सकते हैं।',
  },
  DL: {
    code: 'DL',
    nameEn: 'NCT of Delhi',
    nameHi: 'दिल्ली',
    stateAuthority: 'Directorate of Education (GNCTD) / Municipal Corporation of Delhi (primary)',
    districtAuthority: 'Deputy Director of Education (District) / Zonal Education Officer (MCD)',
    portalSourceId: 'src_dl_edudel',
    grievanceSourceId: 'src_dl_pgms',
    ruleVersion: 'DL-MDM-2026',
    hasDedicatedPortal: true,
    notesEn:
      'Confirm management authority before escalating: GNCTD DoE manages Delhi govt schools while MCD manages many municipal primary schools. Centralized NGO kitchens are common.',
    notesHi:
      'शिकायत से पहले स्कूल प्रबंधन की पुष्टि करें: सरकारी स्कूल DoE के अंतर्गत और कई प्राथमिक स्कूल MCD के अंतर्गत आते हैं।',
  },
  HP: {
    code: 'HP',
    nameEn: 'Himachal Pradesh',
    nameHi: 'हिमाचल प्रदेश',
    stateAuthority: 'Elementary Education Department, Government of Himachal Pradesh',
    districtAuthority: 'Deputy Director (Elementary Education) & Block Elementary Education Officer (BEEO)',
    portalSourceId: 'src_hp_mdm_register',
    grievanceSourceId: 'src_hp_mdm_track',
    ruleVersion: 'HP-MDM-2026',
    hasDedicatedPortal: true,
    notesEn:
      'Himachal Pradesh provides dedicated MDM grievance registration and tracking pages, with CM Helpline as an additional escalation reference.',
    notesHi:
      'हिमाचल प्रदेश में MDM शिकायत पंजीकरण और ट्रैकिंग पेज उपलब्ध हैं, और CM हेल्पलाइन अतिरिक्त एस्केलेशन विकल्प है।',
  },
  WB: {
    code: 'WB',
    nameEn: 'West Bengal',
    nameHi: 'पश्चिम बंगाल',
    stateAuthority: 'School Education Department, Government of West Bengal',
    districtAuthority: 'District Inspector of Schools (PE/SE) & Block Development Officer (BDO)',
    portalSourceId: 'src_wb_gov',
    grievanceSourceId: 'src_cpgrams',
    ruleVersion: 'WB-PORTAL-2026',
    hasDedicatedPortal: false,
    notesEn:
      'Only the official state portal is indexed here; verify district/block PM POSHAN contact details directly from the school noticeboard or BDO office.',
    notesHi:
      'यहाँ केवल आधिकारिक राज्य पोर्टल सूचीबद्ध है; जिले/ब्लॉक के PM POSHAN संपर्क सीधे स्कूल नोटिस बोर्ड या BDO कार्यालय से सत्यापित करें।',
  },
  GENERIC: {
    code: 'GENERIC',
    nameEn: 'Other State / Union Territory (Fallback)',
    nameHi: 'अन्य राज्य / केंद्र शासित प्रदेश (फ़ॉलबैक)',
    stateAuthority: 'State / UT School Education Department (PM POSHAN Nodal Cell)',
    districtAuthority: 'District Education Officer (DEO) / District Nodal Officer & Block Education Officer (BEO)',
    portalSourceId: 'src_india_gov_states',
    grievanceSourceId: 'src_cpgrams',
    ruleVersion: 'GENERIC-FALLBACK-2026',
    hasDedicatedPortal: false,
    notesEn:
      'This state/UT does not yet have a dedicated verified portal indexed in this tool. Use India.gov.in to find the official state Education Department portal and grievance cell.',
    notesHi:
      'इस राज्य/केंद्र शासित प्रदेश का समर्पित पोर्टल अभी यहाँ सूचीबद्ध नहीं है। आधिकारिक शिक्षा विभाग पोर्टल खोजने के लिए India.gov.in का उपयोग करें।',
  },
});

export const SCHOOL_TYPE_OPTIONS = Object.freeze([
  {
    id: 'government',
    labelEn: 'Government school (Balvatika / Classes I–VIII)',
    labelHi: 'सरकारी विद्यालय (बालवाटिका / कक्षा 1–8)',
    coveredByPmPoshan: true,
    noteEn: 'Eligible under baseline PM POSHAN guidelines; confirm class coverage locally.',
    noteHi: 'PM POSHAN दिशानिर्देशों के तहत पात्र; कक्षा कवरेज की स्थानीय पुष्टि करें।',
  },
  {
    id: 'govt_aided',
    labelEn: 'Government-aided school',
    labelHi: 'सरकारी सहायता प्राप्त विद्यालय',
    coveredByPmPoshan: true,
    noteEn: 'Generally eligible where approved by the state education department.',
    noteHi: 'राज्य शिक्षा विभाग द्वारा अनुमोदित होने पर सामान्यतः पात्र।',
  },
  {
    id: 'special_training',
    labelEn: 'Special Training Centre (STC / bridge school)',
    labelHi: 'विशेष प्रशिक्षण केंद्र (STC / ब्रिज स्कूल)',
    coveredByPmPoshan: true,
    noteEn: 'Check district sanction order with the Block Education Officer (BEO).',
    noteHi: 'खंड शिक्षा अधिकारी (BEO) से जिले के स्वीकृति आदेश की पुष्टि करें।',
  },
  {
    id: 'private_unaided',
    labelEn: 'Private unaided school (outside routine PM POSHAN)',
    labelHi: 'निजी गैर-सहायता प्राप्त विद्यालय (सामान्य PM POSHAN से बाहर)',
    coveredByPmPoshan: false,
    noteEn:
      'Routine PM POSHAN supply continuity rules generally do NOT apply. For campus food hygiene or canteen safety concerns, check FSSAI Eat Right School / FoSCoS.',
    noteHi:
      'सामान्य PM POSHAN आपूर्ति नियम लागू नहीं होते। परिसर भोजन स्वच्छता हेतु FSSAI Eat Right School / FoSCoS देखें।',
  },
]);

export const KITCHEN_MODEL_OPTIONS = Object.freeze([
  {
    id: 'school_based_kitchen',
    labelEn: 'School-based kitchen-cum-store (SHG / SMC cooked)',
    labelHi: 'विद्यालय-आधारित रसोईघर (SHG / SMC द्वारा पकाया गया)',
    responsibilityNoteEn:
      'Head teacher, SMC, and cook-cum-helpers manage daily cooking, grain lifting, LPG/fuel, tasting register, and kitchen hygiene.',
    responsibilityNoteHi:
      'प्रधानाध्यापक, SMC और रसोइया-सह-सहायक दैनिक खाना पकाने, राशन उठान, ईंधन, चखने के रजिस्टर और स्वच्छता का प्रबंधन करते हैं।',
  },
  {
    id: 'centralized_kitchen_ngo',
    labelEn: 'Centralized kitchen / NGO / SHG cluster supplier',
    labelHi: 'केंद्रीकृत रसोईघर / NGO / क्लस्टर आपूर्तिकर्ता',
    responsibilityNoteEn:
      'Supply, food temperature, packaging, and transport sit with the contracted kitchen operator (check FSSAI license on FoSCoS), while receipt, tasting before serving, and missed-day logging sit with the school.',
    responsibilityNoteHi:
      'आपूर्ति, तापमान और परिवहन की जिम्मेदारी अनुबंधित रसोई की होती है (FoSCoS लाइसेंस जाँचें), जबकि प्राप्ति, चखने और छूटे दिनों की प्रविष्टि विद्यालय की होती है।',
  },
]);

export const LOCAL_BODY_OPTIONS = Object.freeze([
  {
    id: 'gram_panchayat',
    labelEn: 'Rural — Gram Panchayat / Block Samiti',
    labelHi: 'ग्रामीण — ग्राम पंचायत / ब्लॉक समिति',
    authorityTemplate: 'Gram Panchayat / SMC / Village Education Committee',
    oversightNote:
      'Rural continuity monitoring typically involves the Gram Panchayat, School Management Committee (SMC), and Block Education Officer (BEO).',
  },
  {
    id: 'urban_local_body',
    labelEn: 'Urban — Municipality / Municipal Corporation Ward',
    labelHi: 'शहरी — नगर पालिका / नगर निगम वार्ड',
    authorityTemplate: 'ULB Education Wing / Ward Committee / SMC',
    oversightNote:
      'Urban monitoring often splits responsibility between the Municipal Corporation Education Dept (in civic schools) and the State Directorate of Education.',
  },
  {
    id: 'tribal_autonomous',
    labelEn: 'Tribal / Fifth or Sixth Schedule / Autonomous Council',
    labelHi: 'जनजातीय / पाँचवीं-छठी अनुसूची / स्वायत्त परिषद',
    authorityTemplate: 'ITDP / Autonomous District Council (ADC) / PESA Gram Sabha & SMC',
    oversightNote:
      'Special governance overlays (ITDP, ADC, or PESA Gram Sabha) may hold direct monitoring and approval roles alongside the education department.',
  },
]);

export const AREA_CONTEXT_OPTIONS = Object.freeze([
  { id: 'general_rural', labelEn: 'General rural block', labelHi: 'सामान्य ग्रामीण ब्लॉक' },
  { id: 'urban_ward', labelEn: 'Urban ward / municipal cluster', labelHi: 'शहरी वार्ड / नगर क्लस्टर' },
  {
    id: 'fifth_sixth_schedule',
    labelEn: 'Fifth / Sixth Schedule or Tribal Area',
    labelHi: 'पाँचवीं / छठी अनुसूची या जनजातीय क्षेत्र',
  },
  {
    id: 'disaster_drought_affected',
    labelEn: 'Drought / Flood / School-closure continuity area',
    labelHi: 'सूखा / बाढ़ / विद्यालय बंदी प्रभावित क्षेत्र',
  },
]);

export const DOMAIN_OPTIONS = Object.freeze([
  { id: 'service_continuity', labelEn: 'Service Continuity & Supply Breaks', labelHi: 'सेवा निरंतरता एवं आपूर्ति बाधाएँ' },
  { id: 'meal_quality_safety', labelEn: 'Meal Quality, Tasting & Hygiene', labelHi: 'भोजन गुणवत्ता, चखना एवं स्वच्छता' },
  { id: 'governance_funding', labelEn: 'Governance, Records & Fund Flow', labelHi: 'शासन, अभिलेख एवं निधि प्रवाह' },
]);

export const ISSUE_CATEGORIES = Object.freeze([
  {
    id: 'foodgrain_supply_break',
    domain: 'service_continuity',
    labelEn: 'Foodgrain / ration stock interruption',
    labelHi: 'खाद्यान्न / राशन स्टॉक में रुकावट',
    typicalTriggerEn: 'Fair price shop / FCI / depot delivery delayed, leaving kitchen without rice/wheat.',
    recommendedDocs: ['doc_weekly_log', 'doc_stock_notice', 'doc_smc_minutes'],
  },
  {
    id: 'cooking_cost_fuel_break',
    domain: 'service_continuity',
    labelEn: 'Cooking cost, LPG/fuel, or grocery delay',
    labelHi: 'कुकिंग कॉस्ट, गैस/ईंधन या सामग्री में देरी',
    typicalTriggerEn: 'Meals paused or menu reduced due to LPG shortage or pending cooking-cost release.',
    recommendedDocs: ['doc_weekly_log', 'doc_menu_photo', 'doc_smc_minutes'],
  },
  {
    id: 'cook_staff_disruption',
    domain: 'service_continuity',
    labelEn: 'Cook-cum-helper absence or unpaid honorarium disruption',
    labelHi: 'रसोइया अनुपस्थिति या मानदेय देरी से सेवा बाधा',
    typicalTriggerEn: 'No alternate cooking arrangement or prolonged honorarium arrears disrupting daily service.',
    recommendedDocs: ['doc_weekly_log', 'doc_smc_minutes', 'doc_written_rep'],
  },
  {
    id: 'centralized_van_delay',
    domain: 'service_continuity',
    labelEn: 'Centralized kitchen late delivery / missed route',
    labelHi: 'केंद्रीकृत रसोई वाहन देरी / छूटा हुआ रूट',
    typicalTriggerEn: 'Cooked meal arrives cold, late, short of quantity, or skips the school entirely.',
    recommendedDocs: ['doc_delivery_log', 'doc_menu_photo', 'doc_written_rep'],
  },
  {
    id: 'fsa_substitution_gap',
    domain: 'service_continuity',
    labelEn: 'Missed meal days / Food Security Allowance (FSA) continuity gap',
    labelHi: 'छूटे भोजन दिवस / खाद्य सुरक्षा भत्ता (FSA) अंतराल',
    typicalTriggerEn: 'Extended interruption (e.g., closure/disaster/supply failure) without dry ration or FSA notice.',
    recommendedDocs: ['doc_weekly_log', 'doc_fsa_notice', 'doc_written_rep'],
  },
  {
    id: 'taste_test_hygiene',
    domain: 'meal_quality_safety',
    labelEn: 'Missing pre-serving tasting or tasting-register gap',
    labelHi: 'भोजन चखने की कमी / टेस्टिंग रजिस्टर अंतराल',
    typicalTriggerEn: 'Meals served without teacher/parent/SMC pre-serving tasting entry.',
    recommendedDocs: ['doc_tasting_check', 'doc_smc_minutes'],
  },
  {
    id: 'spoilage_contamination',
    domain: 'meal_quality_safety',
    labelEn: 'Undercooked, stale, watery, or contaminated meal',
    labelHi: 'अधपका, बासी, पतला या दूषित भोजन',
    typicalTriggerEn: 'Quality falls well below published weekly menu or shows spoilage/foreign object risk.',
    recommendedDocs: ['doc_menu_photo', 'doc_tasting_check', 'doc_sample_note'],
  },
  {
    id: 'kitchen_water_hygiene',
    domain: 'meal_quality_safety',
    labelEn: 'Kitchen sanitation, drinking water, or utensil safety gap',
    labelHi: 'रसोई स्वच्छता, पेयजल या बर्तन सुरक्षा कमी',
    typicalTriggerEn: 'Unsafe water used for cooking, broken storage, pests, or missing handwashing facility.',
    recommendedDocs: ['doc_kitchen_checklist', 'doc_smc_minutes'],
  },
  {
    id: 'menu_display_records',
    domain: 'governance_funding',
    labelEn: 'Missing weekly menu board / social audit records',
    labelHi: 'साप्ताहिक मेनू बोर्ड / सोशल ऑडिट अभिलेख अनुपलब्ध',
    typicalTriggerEn: 'Menu, grievance helpline, or inspection summary is not displayed publicly at school.',
    recommendedDocs: ['doc_menu_photo', 'doc_rti_note'],
  },
  {
    id: 'exclusion_discrimination',
    domain: 'governance_funding',
    labelEn: 'Unequal serving, caste/disability exclusion, or retaliation risk',
    labelHi: 'असमान वितरण, भेदभाव या प्रतिशोध का जोखिम',
    typicalTriggerEn: 'Any student group excluded from shared seating/meal or caregiver facing intimidation after complaining.',
    recommendedDocs: ['doc_written_rep', 'doc_smc_minutes'],
  },
]);

export const INTERRUPTION_DURATION_OPTIONS = Object.freeze([
  { id: 'none_quality_only', labelEn: 'No missed day (quality/hygiene concern only)', labelHi: 'कोई छूटा दिन नहीं (केवल गुणवत्ता/स्वच्छता)' },
  { id: 'one_to_two_days', labelEn: '1–2 missed meal days', labelHi: '1–2 दिन भोजन बाधित' },
  { id: 'three_or_more_days', labelEn: '3+ consecutive missed days (check FSA rule)', labelHi: 'लगातार 3+ दिन बाधित (FSA नियम जाँचें)' },
  { id: 'recurring_monthly', labelEn: 'Recurring breaks across the month', labelHi: 'महीने में बार-बार रुकावट' },
]);

export const EVIDENCE_CHECKLIST = Object.freeze([
  {
    id: 'doc_weekly_log',
    labelEn: 'Date-wise meal continuity log (served / paused / partial, public school code only)',
    labelHi: 'तिथि-वार भोजन निरंतरता लॉग (केवल सार्वजनिक स्कूल कोड सहित)',
    privacyNote: 'Never record student names, roll numbers, or Aadhaar.',
  },
  {
    id: 'doc_menu_photo',
    labelEn: 'Photo of displayed weekly menu board or meal tray (no children’s faces)',
    labelHi: 'साप्ताहिक मेनू बोर्ड या भोजन थाली का फ़ोटो (बच्चों के चेहरे बिना)',
    privacyNote: 'Crop out faces, uniforms showing names, and location metadata before sharing.',
  },
  {
    id: 'doc_stock_notice',
    labelEn: 'Written note or noticeboard record of grain/fuel stock-out date',
    labelHi: 'खाद्यान्न/ईंधन कमी की तिथि का लिखित नोट या नोटिस बोर्ड विवरण',
    privacyNote: 'Institutional dates and quantities only.',
  },
  {
    id: 'doc_delivery_log',
    labelEn: 'Centralized kitchen arrival time, container seal & temperature observation note',
    labelHi: 'केंद्रीकृत रसोई आगमन समय, सील व तापमान अवलोकन नोट',
    privacyNote: 'Do not photograph delivery driver ID cards or personal phones.',
  },
  {
    id: 'doc_tasting_check',
    labelEn: 'Pre-serving tasting status note (whether tasted by teacher/SMC before serving)',
    labelHi: 'परोसने से पहले भोजन चखने की स्थिति का नोट',
    privacyNote: 'Avoid naming individual minors or private household details.',
  },
  {
    id: 'doc_sample_note',
    labelEn: 'Written note on whether sealed food sample was retained for food-safety check',
    labelHi: 'जाँच हेतु सीलबंद भोजन नमूना रखे जाने का नोट',
    privacyNote: 'In suspected food poisoning, call 108/112 immediately — do not wait for paperwork.',
  },
  {
    id: 'doc_kitchen_checklist',
    labelEn: 'Kitchen hygiene observation (water source, covered bins, pest-free storage, handwash)',
    labelHi: 'रसोई स्वच्छता अवलोकन (जल स्रोत, ढके कूड़ेदान, सुरक्षित भंडारण, हाथ धोना)',
    privacyNote: 'Photograph facilities only when no students or staff are in frame.',
  },
  {
    id: 'doc_fsa_notice',
    labelEn: 'Copy/date of any state closure or Food Security Allowance (FSA) circular shown at school',
    labelHi: 'विद्यालय में प्रदर्शित बंदी या खाद्य सुरक्षा भत्ता (FSA) परिपत्र का विवरण',
    privacyNote: 'Compare with your state’s official FSA notification.',
  },
  {
    id: 'doc_smc_minutes',
    labelEn: 'School Management Committee (SMC) meeting date & written acknowledgment receipt',
    labelHi: 'SMC बैठक तिथि और लिखित पावती रसीद',
    privacyNote: 'Keep a copy of the stamped/dated receiving slip.',
  },
  {
    id: 'doc_written_rep',
    labelEn: 'Factual, neutral written representation signed by caregiver/SMC member (external submission only)',
    labelHi: 'तथ्यात्मक लिखित अभ्यावेदन (केवल बाहरी आधिकारिक पोर्टल/कार्यालय हेतु)',
    privacyNote: 'This tool prepares a local draft only; never transmits submissions.',
  },
  {
    id: 'doc_rti_note',
    labelEn: 'Record-request checklist (inspection log, lifting register, cooking-cost release summary)',
    labelHi: 'अभिलेख अनुरोध सूची (निरीक्षण लॉग, राशन उठान, कुकिंग कॉस्ट विवरण)',
    privacyNote: 'Use state RTI portal/offline IPO for state departments; rtionline.gov.in is central.',
  },
]);

export const PROCESS_STAGES = Object.freeze([
  {
    step: 1,
    titleEn: 'Immediate School & Safety Check',
    titleHi: 'तत्काल विद्यालय एवं सुरक्षा जाँच',
    descEn:
      'If there is suspected illness or food contamination, call 108/112 immediately. For non-emergency continuity or quality issues, confirm facts with the Head Teacher / SMC without exposing child identities.',
    descHi:
      'यदि बीमारी या भोजन दूषित होने की आशंका हो तो तुरंत 108/112 पर कॉल करें। अन्य मामलों में बच्चों की पहचान उजागर किए बिना प्रधानाध्यापक / SMC से तथ्यों की पुष्टि करें।',
    timelineNote: 'Same day (emergency: immediate)',
  },
  {
    step: 2,
    titleEn: 'Record Observation & Check Published Norms',
    titleHi: 'अवलोकन दर्ज करें एवं प्रकाशित नियम जाँचें',
    descEn:
      'Compare meal status against the school’s displayed weekly menu and verify whether the issue is a one-off disruption, 3+ missed days (possible FSA trigger), or a recurring supply break.',
    descHi:
      'स्कूल के साप्ताहिक मेनू बोर्ड से स्थिति की तुलना करें और जाँचें कि यह एक-दिवसीय बाधा है, लगातार 3+ दिन (FSA जाँच) है, या आवर्ती समस्या।',
    timelineNote: 'Day 1–2',
  },
  {
    step: 3,
    titleEn: 'Block / Municipal Education Office Follow-Up',
    titleHi: 'ब्लॉक / नगर शिक्षा कार्यालय में फ़ॉलो-अप',
    descEn:
      'Submit your factual written representation to the BEO / Municipal Education Wing (or ITDP/ADC in tribal schedule areas) and obtain a dated diary or acknowledgment number.',
    descHi:
      'BEO / नगर शिक्षा विभाग (या जनजातीय क्षेत्रों में ITDP/ADC) को लिखित शिकायत देकर तिथि-युक्त पावती संख्या प्राप्त करें।',
    timelineNote: 'Timeline varies by state',
  },
  {
    step: 4,
    titleEn: 'District Education / State Grievance Portal Escalation',
    titleHi: 'जिला शिक्षा / राज्य शिकायत पोर्टल पर एस्केलेशन',
    descEn:
      'If unresolved locally, escalate via your state grievance portal (e.g., Aaple Sarkar, Jansunwai, CM Cell, PGMS, HP MDM Portal) or District Nodal Officer with your diary number.',
    descHi:
      'स्थानीय समाधान न होने पर राज्य शिकायत पोर्टल या जिला नोडल अधिकारी के पास पावती संख्या के साथ एस्केलेट करें।',
    timelineNote: 'Check state Citizen Charter',
  },
  {
    step: 5,
    titleEn: 'External Oversight, RTI & Rights Escalation',
    titleHi: 'बाहरी निगरानी, RTI एवं अधिकार एस्केलेशन',
    descEn:
      'For persistent systemic interruptions, consider CPGRAMS, state/central RTI for official lifting/inspection logs, Food Safety Officer (centralized kitchens), or NCPCR e-Baal Nidan for child-rights denials.',
    descHi:
      'लगातार व्यवस्थागत बाधाओं के लिए CPGRAMS, RTI, खाद्य सुरक्षा अधिकारी (केंद्रीकृत रसोई), या NCPCR e-Baal Nidan का उपयोग करें।',
    timelineNote: 'Formal statutory route',
  },
]);

export const STATUS_EXPLANATIONS = Object.freeze([
  {
    status: 'observed',
    labelEn: 'Observed locally',
    meaningEn: 'Logged in your private browser notebook only. Not verified by any authority.',
    notMeaningEn: 'Does NOT mean a complaint has been filed or confirmed officially.',
  },
  {
    status: 'checked_with_smc',
    labelEn: 'Checked with SMC / School',
    meaningEn: 'You discussed or verified the date/context with the Head Teacher or SMC member.',
    notMeaningEn: 'Does NOT guarantee corrective action or stock replenishment has started.',
  },
  {
    status: 'draft_prepared',
    labelEn: 'Draft prepared',
    meaningEn: 'A sanitized written brief is ready to copy or print for external submission.',
    notMeaningEn: 'Civic Help Setu has NOT sent or submitted this draft to any office.',
  },
  {
    status: 'submitted_externally',
    labelEn: 'Submitted externally',
    meaningEn: 'You manually filed this on an official portal or office and noted your own receipt.',
    notMeaningEn: 'Status is self-tracked; this tool cannot check live portal progress.',
  },
  {
    status: 'fsa_claim_tracked',
    labelEn: 'FSA continuity check noted',
    meaningEn: 'You flagged an extended missed-meal gap to verify state Food Security Allowance rules.',
    notMeaningEn: 'Does NOT determine legal eligibility for cash or dry-ration compensation.',
  },
  {
    status: 'follow_up_needed',
    labelEn: 'Follow-up needed',
    meaningEn: 'Awaiting written reply, delivery resumption, or escalation to district/state portal.',
    notMeaningEn: 'Does NOT automatically send reminders or escalate your case.',
  },
  {
    status: 'resolved_reported',
    labelEn: 'Resolved (user-reported)',
    meaningEn: 'You recorded that meals resumed or the quality gap appeared addressed.',
    notMeaningEn: 'Not an official government closure certificate or audit sign-off.',
  },
]);

export const SAFE_ESCALATION_CHANNELS = Object.freeze([
  {
    id: 'esc_emergency',
    titleEn: 'Emergency Services (Immediate Risk Only)',
    authority: 'National Emergency Response / Ambulance / Childline',
    contactDisplay: '112 (Emergency) · 108 (Ambulance) · 1098 (Childline)',
    sourceUrl: 'https://ebaalnidan.nic.in/',
    scopeEn:
      'Use immediately for suspected food poisoning, severe allergic reaction, kitchen fire/gas leak, structural hazard, or child in acute distress. Do NOT wait for this web workflow.',
    isEmergency: true,
  },
  {
    id: 'esc_cpgrams',
    titleEn: 'CPGRAMS (Unresolved Systemic Interruptions)',
    authority: 'DARPG, Government of India',
    contactDisplay: 'Online portal (https://pgportal.gov.in/)',
    sourceUrl: 'https://pgportal.gov.in/',
    scopeEn: 'Use when school, block, and district authorities have not resolved persistent supply or quality failures.',
    isEmergency: false,
  },
  {
    id: 'esc_ncpcr',
    titleEn: 'NCPCR e-Baal Nidan (Child-Rights & Discrimination)',
    authority: 'National Commission for Protection of Child Rights',
    contactDisplay: 'Online portal (https://ebaalnidan.nic.in/)',
    sourceUrl: 'https://ebaalnidan.nic.in/',
    scopeEn:
      'Appropriate for systemic denial of meals, caste/disability exclusion, retaliation risks, or unsafe serving conditions after immediate risk is stabilized.',
    isEmergency: false,
  },
  {
    id: 'esc_fssai',
    titleEn: 'FSSAI Food Safety Compliance (Centralized Kitchens & Hygiene)',
    authority: 'Food Safety and Standards Authority of India (FoSCoS)',
    contactDisplay: 'Online compliance reference (https://foscos.fssai.gov.in/)',
    sourceUrl: 'https://foscos.fssai.gov.in/',
    scopeEn:
      'Check licensing/compliance norms for centralized kitchen operators or private school campus cafeterias outside PM POSHAN.',
    isEmergency: false,
  },
  {
    id: 'esc_rti',
    titleEn: 'RTI Record Request (Central Authorities)',
    authority: 'DoPT RTI Online Portal',
    contactDisplay: 'https://rtionline.gov.in/ (use state RTI channel for state schools)',
    sourceUrl: 'https://rtionline.gov.in/',
    scopeEn:
      'Obtain copies of inspection logs, foodgrain lifting orders, or cooking-cost releases. Avoid naming children in RTI text.',
    isEmergency: false,
  },
]);

export const ILLUSTRATIVE_SAMPLE_ENTRIES = Object.freeze([
  {
    id: 'sample_continuity_01',
    title: 'Sample: 3-day LPG & cooking-cost pause (Illustrative)',
    schoolLabel: 'DEMO-SCH-104 (Invented)',
    wardOrBlock: 'Example Block North',
    stateCode: 'MH',
    schoolType: 'government',
    kitchenModel: 'school_based_kitchen',
    localBodyType: 'gram_panchayat',
    areaContext: 'general_rural',
    domain: 'service_continuity',
    categoryId: 'cooking_cost_fuel_break',
    interruptionDuration: 'three_or_more_days',
    missedMealDays: 3,
    severity: 'high',
    status: 'fsa_claim_tracked',
    dataQuality: 'incomplete',
    observationDate: '2026-12-18',
    notes:
      'Illustrative invented entry only: hot cooked meal paused for 3 school days pending refill notice. Checking local SMC record and state FSA order.',
    photoSafetyConfirmed: true,
    redactionCount: 0,
    redactedTypes: [],
    createdAt: '2026-12-18T09:00:00.000Z',
    updatedAt: '2026-12-18T09:00:00.000Z',
  },
  {
    id: 'sample_centralized_02',
    title: 'Sample: Centralized kitchen late arrival & missing tasting entry (Illustrative)',
    schoolLabel: 'DEMO-SCH-219 (Invented)',
    wardOrBlock: 'Example Ward 12',
    stateCode: 'DL',
    schoolType: 'government',
    kitchenModel: 'centralized_kitchen_ngo',
    localBodyType: 'urban_local_body',
    areaContext: 'urban_ward',
    domain: 'meal_quality_safety',
    categoryId: 'centralized_van_delay',
    interruptionDuration: 'none_quality_only',
    missedMealDays: 0,
    severity: 'medium',
    status: 'observed',
    dataQuality: 'conflicting',
    observationDate: '2026-12-22',
    notes:
      'Illustrative invented entry only: delivery van arrived 55 min late; checking whether school falls under DoE or MCD before notifying.',
    photoSafetyConfirmed: true,
    redactionCount: 0,
    redactedTypes: [],
    createdAt: '2026-12-22T10:30:00.000Z',
    updatedAt: '2026-12-22T10:30:00.000Z',
  },
]);
