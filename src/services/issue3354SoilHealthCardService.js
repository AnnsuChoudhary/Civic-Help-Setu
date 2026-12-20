/**
 * issue3354SoilHealthCardService.js
 *
 * Issue #3354: Agricultural Land Soil-Health Card Record Retrieval and Correction Assistant.
 *
 * Helps farmers:
 *   1. Locate official Soil Health Card (SHC) portals, retrieval pathways, and state
 *      soil-testing laboratories (STLs) across major Indian agricultural states.
 *   2. Understand soil-test parameter meanings, measurement units, standard SHC rating bands,
 *      and analytical/sampling limits — strictly WITHOUT prescribing crop-specific chemical
 *      fertilizer or amendment dosages.
 *   3. Build an actionable correction request checklist for mismatched farmer, plot/Khasra,
 *      area, sample/GPS, or suspected lab-anomaly records.
 *   4. Route agronomic and input decisions to qualified Agricultural Extension Officers,
 *      Krishi Vigyan Kendras (KVKs), and State Soil-Testing Laboratories.
 *
 * Scope Boundary & Non-Prescription Safeguards:
 *   - Does NOT prescribe crop-specific chemical fertilizer dosages (kg/ha of Urea/DAP/MOP/etc.),
 *     pesticide rates, or lime/gypsum quantities.
 *   - Does NOT duplicate crop insurance rejection appeals (issue3351CropInsuranceRejectionAppealService.js),
 *     land consolidation / chak road objections (issue3359LandConsolidationChakRoadService.js),
 *     or agricultural electricity pump-set tariff rights (issue3358AgriElectricityPumpTariffService.js).
 *   - Never requests, accepts, or stores Aadhaar numbers, PAN, bank/UPI details, OTPs, or portal passwords.
 */

export const ISSUE_3354_METADATA = Object.freeze({
  issueNumber: 3354,
  title: 'Agricultural Land Soil-Health Card Record Retrieval and Correction Assistant',
  jurisdiction: 'India (National Soil Health Card Scheme & State Agriculture Departments / STLs)',
  governingFramework:
    'Soil Health & Fertility Scheme (Ministry of Agriculture & Farmers Welfare, GoI), ICAR Soil-Testing Protocols, and State Department of Agriculture / State Agricultural University (SAU) Extension Guidelines',
  lastVerified: '2026-12-17',
  prescribesChemicalDosage: false,
  prescribesCropSpecificFertilizer: false,
  defersAgronomicDecisionsToExtensionOfficers: true,
  requestsLoginCredentials: false,
  asksForAadhaarOrPan: false,
  asksForBankCredentials: false,
  storesCredentials: false,
});

export const MAX_SOURCE_VERIFICATION_AGE_DAYS = 90;

export const AGRONOMIC_BOUNDARY_POLICY =
  'NON-PRESCRIPTIVE AGRONOMIC BOUNDARY: This assistant explains Soil Health Card (SHC) units, parameter meanings, rating bands, and sampling limits only. It NEVER prescribes crop-specific chemical fertilizer dosages, pesticide rates, or soil-amendment quantities. Always consult a qualified Agricultural Extension Officer (BTM/ATM/ADO), Krishi Vigyan Kendra (KVK) soil scientist, or State Soil-Testing Laboratory before deciding input applications.';

export const NO_CREDENTIALS_POLICY =
  'ZERO-CREDENTIAL PRIVACY RULE: Never share or enter full Aadhaar numbers, PAN, mobile numbers, bank account numbers, IFSC codes, UPI PINs, OTPs, or portal passwords here. Retrieve or submit Soil Health Card corrections only on the official Soil Health Card portal (https://soilhealth.dac.gov.in), your State Agriculture portal, or authorized CSC / Block Agriculture counters.';

export const SCOPE_BOUNDARY_NOTE = Object.freeze({
  summary:
    'Covers Soil Health Card record retrieval, official SHC portal & state STL links, non-prescriptive soil parameter/unit education, plot/farmer mismatch correction checklists, and qualified extension officer referrals.',
  excludedWithoutDuplication: Object.freeze([
    Object.freeze({
      topic: 'Crop Insurance Rejection & Appeal Preparation',
      handledIn: 'issue3351CropInsuranceRejectionAppealService.js',
      reason: 'Avoids duplicating PMFBY/crop-loss insurance dispute workflows.',
    }),
    Object.freeze({
      topic: 'Land Consolidation & Chak Road Record Objections',
      handledIn: 'issue3359LandConsolidationChakRoadService.js',
      reason: 'Avoids duplicating revenue consolidation / boundary demarcation objection flows.',
    }),
    Object.freeze({
      topic: 'Agricultural Electricity Connection & Pump-Set Tariff Rights',
      handledIn: 'issue3358AgriElectricityPumpTariffService.js',
      reason: 'Avoids duplicating state DISCOM agricultural pump tariff and connection rules.',
    }),
  ]),
});

export const PROHIBITED_PII_FIELDS = Object.freeze([
  'aadhaar',
  'pan',
  'password',
  'passcode',
  'pin',
  'otp',
  'bankAccount',
  'accountNumber',
  'ifsc',
  'upi',
  'cvv',
  'cardNumber',
  'biometric',
  'phone',
  'mobile',
  'email',
]);

const INLINE_PII_PATTERNS = Object.freeze([
  { label: 'aadhaar_number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'pan_number', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'ifsc_code', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi },
  { label: 'email_address', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { label: 'indian_mobile', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g },
]);

const CROP_DOSAGE_QUERY_TERMS = Object.freeze([
  'urea',
  'dap',
  'mop',
  'ssp',
  'npk',
  'dosage',
  'dose',
  'how much fertilizer',
  'how many kg',
  'fertilizer schedule',
  'chemical quantity',
  'pesticide dose',
  'lime quantity',
  'gypsum quantity',
  'spray rate',
  'basal dose',
  'top dressing',
]);

export const OFFICIAL_SHC_PORTALS = Object.freeze([
  Object.freeze({
    id: 'national-shc-portal',
    title: 'Soil Health Card (SHC) National Portal',
    authority: 'Department of Agriculture & Farmers Welfare (DA&FW), Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://soilhealth.dac.gov.in',
    purpose: 'Official portal to track soil samples, print/download Soil Health Cards, and view state soil-testing laboratory directories.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'farmers-portal',
    title: "Farmer's Portal — Government of India",
    authority: 'Department of Agriculture & Farmers Welfare, Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://farmer.gov.in',
    purpose: 'National directory for agricultural offices, seed/soil advisories, and state agriculture schemes.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'icar-kvk-portal',
    title: 'Krishi Vigyan Kendra (KVK) Knowledge Network',
    authority: 'Indian Council of Agricultural Research (ICAR)',
    url: 'https://kvk.icar.gov.in',
    purpose: 'Locate district Krishi Vigyan Kendras (KVKs) and qualified soil-science / agronomy specialists.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'icar-iiss',
    title: 'ICAR — Indian Institute of Soil Science (IISS)',
    authority: 'Indian Council of Agricultural Research (ICAR), Bhopal',
    url: 'https://iiss.icar.gov.in',
    purpose: 'Official soil-health research standards, analytical testing protocols, and reference manuals.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'kisan-call-centre',
    title: 'Kisan Call Centre (KCC) & Kisan Knowledge Management System',
    authority: 'Ministry of Agriculture & Farmers Welfare, GoI (Toll-Free: 1800-180-1551)',
    url: 'https://dackkms.gov.in',
    purpose: 'Toll-free telephone & portal link to state agricultural graduates and extension advisors.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-agri-grievance',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Government of India',
    url: 'https://pgportal.gov.in',
    purpose: 'Formal escalation route if state/district SHC correction or lab-sample complaints remain unresolved.',
    lastVerified: '2026-12-17',
  }),
]);

export const STATE_SOIL_TESTING_LAB_ROUTES = Object.freeze([
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    stateAgriDepartment: 'Department of Agriculture, Government of Maharashtra (Krishi Maharashtra)',
    statePortalUrl: 'https://krishi.maharashtra.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Survey & Soil Testing Laboratories (DSSTLs) under Commissionerate of Agriculture, Pune, plus Mobile STLs and KVK/SAU mini-labs.',
    correctionOffice: 'Taluka Krishi Adhikari (TAO) / District Superintendent Agriculture Officer (DSAO) / Gram Sevak',
    extensionUniversities: 'MPKV Rahuri, Dr. PDKV Akola, VNMKV Parbhani, Dr. BSKKV Dapoli & District KVKs',
    helpline: '1800-180-1551 (KCC) / State Krishi Helpline',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    stateAgriDepartment: 'Department of Agriculture, Government of Uttar Pradesh (UP Agriculture)',
    statePortalUrl: 'https://agriculture.up.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'Regional & District Soil Testing Laboratories (Bhumi Parikshan Prayogshalayen) across all 75 districts and Block-level Mini STLs.',
    correctionOffice: 'Block Technical Assistant / Rajkiya Krishi Beej Bhandar / Deputy Director of Agriculture (District)',
    extensionUniversities: 'CSAUA&T Kanpur, ANDUA&T Ayodhya, SVPUA&T Meerut, SHUATS & District KVKs',
    helpline: '1800-180-1551 (KCC) / 1800-200-1050 (UP Krishi)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    stateAgriDepartment: 'Department of Agriculture & Farmers Welfare, Government of Punjab',
    statePortalUrl: 'https://agri.punjab.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories under Directorate of Agriculture & PAU Regional Research / KVK Soil Labs.',
    correctionOffice: 'Block Agriculture Officer (BAO) / Chief Agriculture Officer (CAO) / Agriculture Development Officer (ADO)',
    extensionUniversities: 'Punjab Agricultural University (PAU), Ludhiana & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    stateAgriDepartment: 'Department of Farmer Welfare & Agriculture Development, Government of Madhya Pradesh',
    statePortalUrl: 'https://mpkrishi.mp.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories (Mitti Parikshan Prayogshala) at District/Mandi/KVK centres.',
    correctionOffice: 'Senior Agriculture Development Officer (SADO) / Rural Agriculture Extension Officer (RAEO) / DDA',
    extensionUniversities: 'JNKVV Jabalpur, RVSKVV Gwalior & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    stateAgriDepartment: 'Department of Agriculture & Farmers Welfare, Government of Tamil Nadu (Uzhavan / Agriisnet)',
    statePortalUrl: 'https://www.tnagrisnet.tn.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories (STLs), Mobile STLs, and TNAU Soil Science Labs mapped via Uzhavan / SHC Portal.',
    correctionOffice: 'Assistant Director of Agriculture (ADA) at Block / Joint Director of Agriculture (JDA)',
    extensionUniversities: 'Tamil Nadu Agricultural University (TNAU), Coimbatore & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    stateAgriDepartment: 'Department of Agriculture, Government of Karnataka (Raitha Mitra)',
    statePortalUrl: 'https://raitamitra.karnataka.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Health Centres, Raitha Samparka Kendra (RSK) collection points, and University STLs.',
    correctionOffice: 'Raitha Samparka Kendra (RSK) / Assistant Director of Agriculture (ADA) / JDA',
    extensionUniversities: 'UAS Bengaluru, UAS Dharwad, UAS Raichur, KSNUAHS Shivamogga & District KVKs',
    helpline: '1800-180-1551 (KCC) / 1800-425-3553 (Raitha Sahayavani)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    stateAgriDepartment: 'Directorate of Agriculture, Government of Gujarat (iKhedut)',
    statePortalUrl: 'https://ikhedut.gujarat.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'State & District Soil Testing Laboratories, APMC / Cooperative Mini-Labs, and SAU Soil Health Labs.',
    correctionOffice: 'Gram Sevak / Taluka Implementation Officer / District Agriculture Officer (DAO)',
    extensionUniversities: 'AAU Anand, JAU Junagadh, NAU Navsari, SDAU Sardarkrushinagar & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    stateAgriDepartment: 'Department of Agriculture, Government of Rajasthan (RajKisan Sathi)',
    statePortalUrl: 'https://rajkisan.rajasthan.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District & Krishi Upaj Mandi Soil Testing Laboratories and Mobile Soil Testing Vans under Commissionerate of Agriculture.',
    correctionOffice: 'Agriculture Supervisor / Assistant Agriculture Officer (AAO) / Joint Director Agriculture',
    extensionUniversities: 'SKRAU Bikaner, MPUAT Udaipur, SKNAU Jobner, AU Kota, AU Jodhpur & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    stateAgriDepartment: 'Department of Agriculture, Government of Andhra Pradesh',
    statePortalUrl: 'https://apagrisnet.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories, AMC-level Labs, and Rythu Bharosa Kendra (RBK) / RSK sample desks.',
    correctionOffice: 'Village Agriculture Assistant (VAA) at RBK / Mandal Agriculture Officer (MAO) / ADA',
    extensionUniversities: 'ANGRAU Lam (Guntur) & District KVKs',
    helpline: '1800-180-1551 (KCC) / 155251',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TG',
    stateName: 'Telangana',
    stateAgriDepartment: 'Department of Agriculture, Government of Telangana',
    statePortalUrl: 'https://agri.telangana.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories, AMC Mini-STLs, and PJTAU Research Station Labs.',
    correctionOffice: 'Agriculture Extension Officer (AEO) at Rythu Vedika / Mandal Agriculture Officer (MAO)',
    extensionUniversities: 'Professor Jayashankar Telangana Agricultural University (PJTAU) & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'HR',
    stateName: 'Haryana',
    stateAgriDepartment: 'Department of Agriculture & Farmers Welfare, Government of Haryana',
    statePortalUrl: 'https://agriharyana.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District & Sub-Divisional Soil Testing Laboratories (including Mini-Labs in Govt. Schools/Colleges & Mandi Labs).',
    correctionOffice: 'Agriculture Development Officer (ADO) / Block Agriculture Officer (BAO) / DDA',
    extensionUniversities: 'CCS Haryana Agricultural University (HAU), Hisar & District KVKs',
    helpline: '1800-180-1551 (KCC) / 1800-180-2117',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    stateAgriDepartment: 'Department of Agriculture, Government of Bihar (DBT Agriculture)',
    statePortalUrl: 'https://dbtagriculture.bihar.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories (Mitti Janch Prayogshala) and Mobile Labs under Bihar Agriculture Dept.',
    correctionOffice: 'Kisan Salahkar / Block Agriculture Officer (BAO) / District Agriculture Officer (DAO)',
    extensionUniversities: 'BAU Sabour, RPCAU Pusa (Samastipur) & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    stateAgriDepartment: 'Department of Agriculture, Government of West Bengal (Matir Katha)',
    statePortalUrl: 'https://matirkatha.net',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'State, District, and Block-level Soil Testing Laboratories & Krishi Vigyan Kendra Labs.',
    correctionOffice: 'Assistant Director of Agriculture (ADA — Block) / Krishi Prayukti Sahayak (KPS)',
    extensionUniversities: 'BCKV Mohanpur, UBKV Cooch Behar & District KVKs',
    helpline: '1800-180-1551 (KCC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'OR',
    stateName: 'Odisha',
    stateAgriDepartment: 'Department of Agriculture & Farmers’ Empowerment, Government of Odisha (Krushak Odisha)',
    statePortalUrl: 'https://agri.odisha.gov.in',
    shcPortalUrl: 'https://soilhealth.dac.gov.in',
    soilTestingLabNetwork:
      'District Soil Testing Laboratories, Mobile Soil Testing Vans, and Block Mini-STLs.',
    correctionOffice: 'Village Agriculture Worker (VAW) / Assistant Agriculture Officer (AAO) / Block Agriculture Officer',
    extensionUniversities: 'Odisha University of Agriculture & Technology (OUAT), Bhubaneswar & District KVKs',
    helpline: '1800-180-1551 (KCC) / 155333 (Ama Krushi)',
    lastVerified: '2026-12-17',
  }),
]);

export const SHC_RETRIEVAL_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'shc_portal_print',
    label: 'National Soil Health Card Portal (Self-Service Download & Sample Tracking)',
    portalUrl: 'https://soilhealth.dac.gov.in',
    requiredIdentifiers: Object.freeze([
      'State, District, Sub-District/Block, and Village name',
      'Sample Number / Card Number OR Farmer Name / Survey-Khasra Number / Registered Mobile (entered only on the official portal)',
    ]),
    steps: Object.freeze([
      'Open https://soilhealth.dac.gov.in in a browser.',
      'Select "Farmer Corner" -> "Track Sample" (for pending tests) or "Print Soil Health Card" (for generated cards).',
      'Choose State, District, Block, and Village, then search by Farmer Name, Sample ID, or Khasra/Survey number.',
      'Download or print the PDF Soil Health Card and verify the testing cycle year, plot number, and lab name.',
    ]),
    privacyNote: 'Never enter OTPs or Aadhaar numbers into third-party websites or helper tools — use only https://soilhealth.dac.gov.in.',
  }),
  Object.freeze({
    id: 'csc_or_vlw_assisted',
    label: 'Village Level Worker / Block Agriculture Office / CSC Assisted Retrieval',
    portalUrl: 'https://soilhealth.dac.gov.in',
    requiredIdentifiers: Object.freeze([
      'Soil Sample Acknowledgement Slip or Lab Sample Barcode (if available)',
      'Survey / Khasra / Gat / Khata number and Village name',
      'Landholder name as recorded in local revenue records (RoR / 7-12 / Khatauni / Jamabandi)',
    ]),
    steps: Object.freeze([
      'Visit your Gram Panchayat Krishi Sevak / Village Agriculture Worker / Block Agriculture Office or nearest Common Service Centre (CSC).',
      'Provide your Sample ID or Village + Survey/Khasra number to look up the SHC cycle record on the official portal.',
      'Verify whether your plot was tested individually or mapped under a composite grid sample.',
      'Collect a stamped/printed copy or request correction if farmer/plot details are mismatched.',
    ]),
    privacyNote: 'Keep original land documents safe; submit only self-attested copies when filing an official correction.',
  }),
  Object.freeze({
    id: 'stl_or_kvk_counter',
    label: 'District Soil-Testing Laboratory (STL) or Krishi Vigyan Kendra (KVK) Counter',
    portalUrl: 'https://kvk.icar.gov.in',
    requiredIdentifiers: Object.freeze([
      'STL Sample Registration / Barcode Number and Collection Date',
      'Village, Block, and Khasra/Survey number',
    ]),
    steps: Object.freeze([
      'Contact the District Soil-Testing Laboratory (STL) or district Krishi Vigyan Kendra (KVK) listed for your state.',
      'Quote your Sample Barcode / Dispatch Register date to confirm whether lab analysis has been uploaded to the SHC portal.',
      'If analysis is complete in the lab register but missing online, request the STL Nodal Officer to synchronize/upload the record.',
      'If your existing card is over 2–3 years old, ask the extension officer when the next post-harvest soil sampling cycle is scheduled.',
    ]),
    privacyNote: 'Do not pay unauthorized intermediaries; government Soil Health Card testing and portal printing follow official state norms.',
  }),
]);

export const RETRIEVAL_ISSUE_GUIDES = Object.freeze([
  Object.freeze({
    id: 'RECORD_NOT_FOUND_ONLINE',
    title: 'Soil Health Card Not Found When Searching Online',
    likelyCauses: Object.freeze([
      'Spelling mismatch in farmer name or transliteration difference (English vs. regional script) on the SHC portal.',
      'Sample was mapped under a joint landholder name or previous cycle owner.',
      'Grid-based composite sampling mapped the card under an adjacent Survey/Khasra number in the same grid.',
      'Lab report was completed locally but not yet uploaded/synced to https://soilhealth.dac.gov.in.',
    ]),
    recommendedActions: Object.freeze([
      'Try searching by Village + Survey/Khasra number or Sample Number instead of Farmer Name on https://soilhealth.dac.gov.in.',
      'Check previous SHC cycles (Cycle I / II / Village Saturation Cycles) with your Village Level Worker / Block Agriculture Office.',
      'If still missing despite sample submission, submit a Missing Record / Sync Request with your Sample Receipt at the Block Agriculture Office or District STL.',
    ]),
  }),
  Object.freeze({
    id: 'SAMPLE_STATUS_PENDING_AT_LAB',
    title: 'Sample Collected Long Ago But Card Still Shows Pending',
    likelyCauses: Object.freeze([
      'Sample is still in transit from the collection camp or queued in the District STL batch.',
      'Sample container label/barcode was illegible or rejected at lab intake (requiring re-sampling).',
      'Lab testing completed but awaiting digital approval by the STL Nodal Officer.',
    ]),
    recommendedActions: Object.freeze([
      'Use "Track Sample" on https://soilhealth.dac.gov.in with your Sample Number.',
      'If stuck beyond 30–45 days after collection, ask your Block Agriculture Officer (BAO/ADO) to verify dispatch batch status with the District STL.',
      'If the sample was rejected due to damaged label or wet/contaminated bag, schedule a fresh sample collection before sowing.',
    ]),
  }),
  Object.freeze({
    id: 'OLD_CYCLE_CARD_EXPIRED',
    title: 'Retrieved Card Is Older Than 2–3 Years',
    likelyCauses: Object.freeze([
      'SHC nutrient measurements change across cropping seasons, rainfall, irrigation, and manure/fertilizer use.',
      'Standard Soil Health Card cycles recommend re-testing every 2–3 years (post-harvest, before applying basal nutrients).',
    ]),
    recommendedActions: Object.freeze([
      'Treat older cards as historical reference only — do not rely on 3+ year old nutrient values.',
      'Request fresh soil sampling through your Block Agriculture Office, KVK, or District STL after harvest and before field preparation.',
    ]),
  }),
  Object.freeze({
    id: 'COMPOSITE_GRID_SAMPLE_MAPPING',
    title: 'Plot Linked to a Grid / Neighbouring Survey Number',
    likelyCauses: Object.freeze([
      'Earlier SHC cycles used uniform grid sampling (e.g., 2.5 ha irrigated / 10 ha rainfed grids) where one representative sample covered adjacent plots.',
      'Current plot boundaries changed due to family partition, sale, or land consolidation.',
    ]),
    recommendedActions: Object.freeze([
      'Ask your local Extension Officer / STL whether individual plot sampling is available for your landholding.',
      'File a plot-mapping correction checklist if your specific Khasra/Survey number or ownership changed after revenue mutation.',
    ]),
  }),
]);

export const UNIT_EXPLANATIONS = Object.freeze([
  Object.freeze({
    unit: 'pH',
    fullName: 'Potential of Hydrogen (Soil Reaction Scale, 1–14, dimensionless)',
    plainMeaning:
      'Measures how acidic or alkaline (basic) the soil water suspension is. 7.0 is chemically neutral; below 7.0 is acidic and above 7.0 is alkaline.',
    whyItMatters:
      'Soil pH controls whether nutrients already present in soil stay dissolved and available to roots or get locked up chemically.',
  }),
  Object.freeze({
    unit: 'dS/m',
    fullName: 'deciSiemens per metre (Electrical Conductivity — EC)',
    plainMeaning:
      'Measures total dissolved salts in soil water extract by how easily electricity passes through it. Higher dS/m means higher salt concentration (salinity).',
    whyItMatters:
      'Excess soluble salts make it harder for roots to absorb water and can stress salt-sensitive crops.',
  }),
  Object.freeze({
    unit: '%',
    fullName: 'Percent by weight (used for Organic Carbon — OC)',
    plainMeaning:
      'Indicates grams of organic carbon per 100 grams of dry soil. It is a proxy indicator for soil organic matter (humus).',
    whyItMatters:
      'Higher organic carbon improves water holding capacity, soil structure, beneficial microbes, and gradual nutrient retention.',
  }),
  Object.freeze({
    unit: 'kg/ha',
    fullName: 'Kilograms per hectare (used for Available N, P, K)',
    plainMeaning:
      'Estimates the plant-available fraction of Nitrogen (N), Phosphorus (P), or Potassium (K) in the top ~15 cm plough layer of one hectare (10,000 sq. m) of soil — NOT the total fertilizer weight to apply.',
    whyItMatters:
      'A reading of e.g. 240 kg/ha Available Nitrogen is a lab fertility index of existing available soil N, NOT a command to apply 240 kg of fertilizer.',
  }),
  Object.freeze({
    unit: 'ppm',
    fullName: 'Parts per million (equivalent to mg/kg, used for S, Zn, B, Fe, Mn, Cu)',
    plainMeaning:
      'Milligrams of extractable nutrient per kilogram of dry soil (1 ppm = 1 mg/kg). Used for secondary nutrient Sulphur (S) and micronutrients present in tiny amounts.',
    whyItMatters:
      'Even small shortfalls below critical ppm thresholds can limit enzyme function, chlorophyll, or grain setting, while excessive micronutrient buildup can cause toxicity.',
  }),
]);

export const SOIL_TEST_PARAMETERS = Object.freeze([
  Object.freeze({
    code: 'pH',
    name: 'Soil pH (Soil Reaction)',
    category: 'Physical / Chemical Reaction',
    unit: 'pH scale (1–14, dimensionless)',
    meaning:
      'Indicates acidity or alkalinity of the soil solution. Strongly acidic or strongly alkaline soils reduce availability of multiple nutrients and microbial activity.',
    ratingBands: Object.freeze([
      { status: 'STRONGLY_ACIDIC', label: 'Acidic (< 6.5)', min: null, max: 6.5, inclusiveMax: false },
      { status: 'NEUTRAL', label: 'Neutral (6.5 – 7.5)', min: 6.5, max: 7.5, inclusiveMin: true, inclusiveMax: true },
      { status: 'MODERATELY_ALKALINE', label: 'Moderately Alkaline (7.5 – 8.5)', min: 7.5, max: 8.5, inclusiveMin: false, inclusiveMax: true },
      { status: 'STRONGLY_ALKALINE', label: 'Strongly Alkaline (> 8.5)', min: 8.5, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'pH alone does not distinguish saline vs. sodic soils; EC and Exchangeable Sodium Percentage (ESP) testing plus Extension Officer review are needed before any soil amendment.',
    extensionOfficerAction:
      'Consult a KVK soil scientist or Block Agriculture Officer to review pH together with EC, soil texture, and irrigation water pH.',
  }),
  Object.freeze({
    code: 'EC',
    name: 'Electrical Conductivity (EC)',
    category: 'Physical / Salinity Indicator',
    unit: 'dS/m (deciSiemens per metre)',
    meaning:
      'Measures soluble salt concentration in the soil extract. High EC signals salinity stress that can hinder germination and water uptake.',
    ratingBands: Object.freeze([
      { status: 'NORMAL', label: 'Normal (< 1.0 dS/m)', min: null, max: 1.0, inclusiveMax: false },
      { status: 'MEDIUM_SALINITY', label: 'Medium / Critical Salinity (1.0 – 2.0 dS/m)', min: 1.0, max: 2.0, inclusiveMin: true, inclusiveMax: true },
      { status: 'HIGH_SALINITY', label: 'Injurious / High Salinity (> 2.0 dS/m)', min: 2.0, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'EC values fluctuate with recent rainfall, evaporation, and irrigation water salinity; laboratory method (1:2 soil-water vs. saturation paste) affects thresholds.',
    extensionOfficerAction:
      'Have both soil EC and borewell/canal irrigation water tested by the District STL or KVK before choosing salt-tolerant varieties or drainage measures.',
  }),
  Object.freeze({
    code: 'OC',
    name: 'Organic Carbon (OC)',
    category: 'Soil Health / Organic Matter Proxy',
    unit: '% (percent)',
    meaning:
      'Reflects decomposed organic matter in soil, supporting moisture retention, crumb structure, and biological nutrient cycling.',
    ratingBands: Object.freeze([
      { status: 'LOW', label: 'Low (< 0.50%)', min: null, max: 0.5, inclusiveMax: false },
      { status: 'MEDIUM', label: 'Medium (0.50% – 0.75%)', min: 0.5, max: 0.75, inclusiveMin: true, inclusiveMax: true },
      { status: 'HIGH', label: 'High (> 0.75%)', min: 0.75, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'Samples contaminated with surface crop residue or collected right next to compost/FYM heaps can artificially inflate OC.',
    extensionOfficerAction:
      'Discuss locally feasible organic-matter practices (compost, green manuring, residue retention) with your Block Extension Officer or KVK.',
  }),
  Object.freeze({
    code: 'N',
    name: 'Available Nitrogen (N)',
    category: 'Primary Macronutrient',
    unit: 'kg/ha',
    meaning:
      'Measures mineralizable/available nitrogen index in topsoil (typically alkaline permanganate method). Nitrogen supports leaf and vegetative growth.',
    ratingBands: Object.freeze([
      { status: 'LOW', label: 'Low (< 280 kg/ha)', min: null, max: 280, inclusiveMax: false },
      { status: 'MEDIUM', label: 'Medium (280 – 560 kg/ha)', min: 280, max: 560, inclusiveMin: true, inclusiveMax: true },
      { status: 'HIGH', label: 'High (> 560 kg/ha)', min: 560, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'Soil nitrogen changes rapidly with moisture, temperature, leaching, and biological activity. This lab index is NOT a fertilizer dosage prescription.',
    extensionOfficerAction:
      'Ask a qualified Extension Officer or KVK agronomist to align crop-specific nitrogen timing and source decisions with local season conditions.',
  }),
  Object.freeze({
    code: 'P',
    name: 'Available Phosphorus (P)',
    category: 'Primary Macronutrient',
    unit: 'kg/ha',
    meaning:
      'Measures extractable phosphorus (Olsen method in neutral/alkaline soils or Bray method in acidic soils). Phosphorus supports root growth and energy transfer.',
    ratingBands: Object.freeze([
      { status: 'LOW', label: 'Low (< 10 kg/ha)', min: null, max: 10, inclusiveMax: false },
      { status: 'MEDIUM', label: 'Medium (10 – 25 kg/ha)', min: 10, max: 25, inclusiveMin: true, inclusiveMax: true },
      { status: 'HIGH', label: 'High (> 25 kg/ha)', min: 25, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'Phosphorus availability depends strongly on soil pH and the extraction method used (Olsen vs. Bray); comparing values across different methods can mislead.',
    extensionOfficerAction:
      'Confirm the extraction method on your card and consult your ADO/KVK specialist for crop-appropriate nutrient guidance.',
  }),
  Object.freeze({
    code: 'K',
    name: 'Available Potassium (K)',
    category: 'Primary Macronutrient',
    unit: 'kg/ha',
    meaning:
      'Measures exchangeable/available potassium supporting water regulation, stalk strength, and stress resilience.',
    ratingBands: Object.freeze([
      { status: 'LOW', label: 'Low (< 108 kg/ha)', min: null, max: 108, inclusiveMax: false },
      { status: 'MEDIUM', label: 'Medium (108 – 280 kg/ha)', min: 108, max: 280, inclusiveMin: true, inclusiveMax: true },
      { status: 'HIGH', label: 'High (> 280 kg/ha)', min: 280, max: null, inclusiveMin: false },
    ]),
    limitNote:
      'Some states/labs use 120–280 kg/ha as the medium band depending on regional clay mineralogy; non-exchangeable K reserves vary by soil type.',
    extensionOfficerAction:
      'Verify state-specific K band thresholds with your District STL or State Agricultural University extension desk.',
  }),
  Object.freeze({
    code: 'S',
    name: 'Available Sulphur (S)',
    category: 'Secondary Nutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures plant-available sulphate-sulphur important for protein synthesis and oilseed/pulse quality.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 10 ppm)', min: null, max: 10, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 10 ppm)', min: 10, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'Sulphate-S is mobile in sandy soils and can fluctuate after heavy rain or irrigation.',
    extensionOfficerAction:
      'Discuss crop sensitivity (e.g., oilseeds/pulses) and balanced nutrient planning with a qualified Extension Officer.',
  }),
  Object.freeze({
    code: 'Zn',
    name: 'Available Zinc (Zn)',
    category: 'Micronutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures DTPA-extractable zinc involved in plant growth hormones and enzyme systems.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 0.6 ppm)', min: null, max: 0.6, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 0.6 ppm)', min: 0.6, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'High soil pH and high phosphorus levels can reduce plant zinc uptake even when lab numbers look borderline.',
    extensionOfficerAction:
      'Consult a KVK soil specialist before applying any micronutrient salts, as excess micronutrients can harm soil health.',
  }),
  Object.freeze({
    code: 'B',
    name: 'Available Boron (B)',
    category: 'Micronutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures hot-water soluble boron critical for flowering, pollination, and cell-wall development.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 0.5 ppm)', min: null, max: 0.5, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 0.5 ppm)', min: 0.5, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'Boron has a narrow margin between deficiency and toxicity; never apply boron without qualified agronomic supervision.',
    extensionOfficerAction:
      'Seek mandatory Extension Officer / KVK confirmation before any boron intervention due to crop toxicity risk.',
  }),
  Object.freeze({
    code: 'Fe',
    name: 'Available Iron (Fe)',
    category: 'Micronutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures DTPA-extractable iron required for chlorophyll formation and plant respiration.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 4.5 ppm)', min: null, max: 4.5, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 4.5 ppm)', min: 4.5, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'Calcareous/high-pH soils and aerobic vs. flooded conditions strongly alter iron availability in the field.',
    extensionOfficerAction:
      'Confirm visual leaf symptoms and soil pH context with a qualified Extension Officer or KVK scientist.',
  }),
  Object.freeze({
    code: 'Mn',
    name: 'Available Manganese (Mn)',
    category: 'Micronutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures DTPA-extractable manganese supporting photosynthesis and nitrogen metabolism.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 2.0 ppm)', min: null, max: 2.0, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 2.0 ppm)', min: 2.0, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'Soil moisture, compaction, and pH strongly influence manganese availability beyond the dry-lab number.',
    extensionOfficerAction:
      'Verify field drainage and crop context with your Block Extension Officer or KVK specialist.',
  }),
  Object.freeze({
    code: 'Cu',
    name: 'Available Copper (Cu)',
    category: 'Micronutrient',
    unit: 'ppm (mg/kg)',
    meaning:
      'Measures DTPA-extractable copper required in trace amounts for plant enzymes and grain formation.',
    ratingBands: Object.freeze([
      { status: 'DEFICIENT', label: 'Deficient (< 0.2 ppm)', min: null, max: 0.2, inclusiveMax: false },
      { status: 'SUFFICIENT', label: 'Sufficient (>= 0.2 ppm)', min: 0.2, max: null, inclusiveMin: true },
    ]),
    limitNote:
      'Metal-tool contamination during sample collection can distort micronutrient readings; use clean plastic buckets and standard augers/khurpi.',
    extensionOfficerAction:
      'If copper or other micronutrient values look unexpectedly high/low, confirm sampling hygiene and re-test through the District STL.',
  }),
]);

export const SOIL_TEST_INTERPRETATION_LIMITS = Object.freeze([
  Object.freeze({
    id: 'TOPSOIL_SNAPSHOT',
    title: 'Topsoil (~15 cm) Point-in-Time Snapshot',
    detail:
      'Standard SHC tests analyze a composite topsoil sample (~0–15 cm) taken on one date. Subsoil hardpans, root-zone moisture, and seasonal shifts are not captured.',
  }),
  Object.freeze({
    id: 'NOT_A_DOSAGE_PRESCRIPTION',
    title: 'Readings Are Fertility Indices, Not Chemical Prescriptions',
    detail:
      'Units such as kg/ha (for N, P, K) or ppm (for S and micronutrients) describe extractable soil status — never the kilograms of chemical fertilizer to buy or apply.',
  }),
  Object.freeze({
    id: 'SAMPLING_TIMING_AND_CONTAMINATION',
    title: 'Sampling Timing & Contamination Sensitivity',
    detail:
      'Soil collected within 30–60 days after fertilizer/manure application, near field bunds, water channels, or manure pits, or in rusted metal containers can produce skewed readings.',
  }),
  Object.freeze({
    id: 'LOCAL_CONTEXT_REQUIRED',
    title: 'Crop, Water & Soil Texture Context Required',
    detail:
      'Safe agronomic decisions depend on crop variety, irrigation water salinity/pH, soil texture (sandy vs. clay), previous residue/FYM history, and local rainfall — requiring a qualified Extension Officer.',
  }),
]);

export const CORRECTION_MISMATCH_CATEGORIES = Object.freeze([
  Object.freeze({
    id: 'FARMER_NAME_OR_GUARDIAN_MISMATCH',
    label: 'Farmer Name, Father/Spouse Name, or Joint-Owner Spelling Mismatch',
    correctionChannel: 'PORTAL_METADATA_CORRECTION',
    authority: 'Village Level Worker (VLW / Gram Sevak) -> Block Agriculture Officer (BAO/ADO) -> District STL Nodal Officer',
    summary:
      'Updates typographical, transliteration, or ownership-mutation mismatches on the Soil Health Card record without re-testing soil.',
    mandatoryDocIds: Object.freeze(['existing_shc_or_sample_id', 'ror_land_record_extract', 'correction_application_note']),
    optionalDocIds: Object.freeze(['mutation_order_copy']),
  }),
  Object.freeze({
    id: 'SURVEY_KHASRA_PLOT_MISMATCH',
    label: 'Wrong Khasra / Survey / Gat / Khata Number or Village/Block Mapping',
    correctionChannel: 'PORTAL_METADATA_AND_PLOT_VERIFICATION',
    authority: 'Village Level Worker + Local Revenue Verification (Patwari/Lekhpal/Talathi) -> Block Agriculture Officer',
    summary:
      'Corrects mis-entered survey/khasra numbers or separates a plot wrongly grouped under a neighbouring survey number.',
    mandatoryDocIds: Object.freeze([
      'existing_shc_or_sample_id',
      'ror_land_record_extract',
      'village_plot_boundary_reference',
      'correction_application_note',
    ]),
    optionalDocIds: Object.freeze(['sample_collection_ack_slip', 'mutation_order_copy']),
  }),
  Object.freeze({
    id: 'AREA_OR_IRRIGATION_MISMATCH',
    label: 'Incorrect Land Area (Hectare/Acre/Bigha) or Irrigated/Rainfed Status',
    correctionChannel: 'PORTAL_METADATA_CORRECTION',
    authority: 'Block Agriculture Officer (BAO/ADO) / District SHC Nodal Cell',
    summary:
      'Fixes unit-conversion errors (acre/bigha entered as hectare) or irrigation source flags recorded during field entry.',
    mandatoryDocIds: Object.freeze(['existing_shc_or_sample_id', 'ror_land_record_extract', 'correction_application_note']),
    optionalDocIds: Object.freeze(['irrigation_source_proof']),
  }),
  Object.freeze({
    id: 'SAMPLE_OR_GEO_COORDINATE_MISMATCH',
    label: 'Wrong GPS Coordinates, Wrong Sample Barcode, or Another Plot’s Lab Data',
    correctionChannel: 'FIELD_VERIFICATION_AND_RESAMPLING',
    authority: 'District Soil-Testing Laboratory (STL) Nodal Officer + Block Agriculture Officer',
    summary:
      'Triggered when a sample barcode or GPS point was swapped during campaign collection. Often requires fresh geo-tagged soil sampling.',
    mandatoryDocIds: Object.freeze([
      'existing_shc_or_sample_id',
      'sample_collection_ack_slip',
      'ror_land_record_extract',
      'correction_application_note',
    ]),
    optionalDocIds: Object.freeze(['village_plot_boundary_reference']),
  }),
  Object.freeze({
    id: 'MOBILE_OR_RECORD_LINKAGE_MISMATCH',
    label: 'Outdated Mobile Number Blocking SMS Alerts or Portal Record Linkage',
    correctionChannel: 'PORTAL_METADATA_CORRECTION',
    authority: 'Authorized CSC / Block Agriculture Office / Village Agriculture Assistant (with in-person verification)',
    summary:
      'Updates farmer contact linkage on the official SHC portal. Never share OTPs or PINs outside the official government counter/portal.',
    mandatoryDocIds: Object.freeze(['existing_shc_or_sample_id', 'ror_land_record_extract', 'correction_application_note']),
    optionalDocIds: Object.freeze(['sample_collection_ack_slip']),
  }),
  Object.freeze({
    id: 'SUSPECTED_LAB_RESULT_ANOMALY',
    label: 'Suspected Lab Result Error or Implausible Soil-Test Values',
    correctionChannel: 'LAB_REGISTER_AUDIT_AND_RESAMPLING',
    authority: 'District Soil-Testing Laboratory (STL) Chemist + Krishi Vigyan Kendra (KVK) Soil Scientist',
    summary:
      'Requests cross-check against the physical STL lab register for transcription errors, or fresh V-shaped composite re-sampling if field contamination occurred.',
    mandatoryDocIds: Object.freeze([
      'existing_shc_or_sample_id',
      'sample_collection_ack_slip',
      'correction_application_note',
    ]),
    optionalDocIds: Object.freeze(['previous_cycle_shc_copy', 'ror_land_record_extract']),
  }),
]);

export const CORRECTION_SUPPORTING_DOCUMENTS = Object.freeze({
  existing_shc_or_sample_id: Object.freeze({
    id: 'existing_shc_or_sample_id',
    label: 'Existing Soil Health Card Printout / Sample ID / Barcode Reference',
    detail: 'Printed SHC PDF or Sample Number from https://soilhealth.dac.gov.in showing the mismatched fields.',
    privacyHandling: 'Keep only SHC Sample ID, testing cycle, and plot identifiers; mask unrelated personal IDs.',
  }),
  ror_land_record_extract: Object.freeze({
    id: 'ror_land_record_extract',
    label: 'Current Land Record Extract (RoR / Khatauni / Jamabandi / 7-12 / Patta)',
    detail: 'Official state revenue portal extract confirming farmer name, Khasra/Survey/Gat number, and cultivated area.',
    privacyHandling: 'Do NOT attach unmasked Aadhaar/PAN or bank passbooks; submit only official land-record extract.',
  }),
  correction_application_note: Object.freeze({
    id: 'correction_application_note',
    label: 'Written SHC Correction Request (Clearly Highlighting Existing vs. Correct Values)',
    detail: 'Short signed request listing Sample ID, exact field in error, and the verified value to update.',
    privacyHandling: 'Submit in person to the Block Agriculture Office / VLW or via the state agriculture grievance desk.',
  }),
  village_plot_boundary_reference: Object.freeze({
    id: 'village_plot_boundary_reference',
    label: 'Village Map / Cadastral Plot Reference (or Joint-Owner No-Objection Note if partitioned)',
    detail: 'Helps confirm exact Khasra/Survey boundary when multiple sub-divisions share a parent survey number.',
    privacyHandling: 'Reference only survey/plot numbers.',
  }),
  sample_collection_ack_slip: Object.freeze({
    id: 'sample_collection_ack_slip',
    label: 'Soil Sample Collection Acknowledgement Slip / Dispatch Date Note',
    detail: 'Proves when and by whom the soil sample was collected and tagged for STL testing.',
    privacyHandling: 'Keep a photocopy/photo of the slip for follow-up.',
  }),
  mutation_order_copy: Object.freeze({
    id: 'mutation_order_copy',
    label: 'Revenue Mutation / Partition Order Copy (if ownership changed recently)',
    detail: 'Supports updating farmer name after inheritance, partition, or purchase.',
    privacyHandling: 'Redact Aadhaar/PAN numbers if printed on ancillary copies.',
  }),
  irrigation_source_proof: Object.freeze({
    id: 'irrigation_source_proof',
    label: 'Irrigation Status Reference (Canal Passbook / Minor Irrigation / Borewell Entry in RoR)',
    detail: 'Supports changing plot classification between irrigated and rainfed.',
    privacyHandling: 'Do not include bank or electricity consumer passwords.',
  }),
  previous_cycle_shc_copy: Object.freeze({
    id: 'previous_cycle_shc_copy',
    label: 'Previous Cycle Soil Health Card (if available for comparison)',
    detail: 'Helps the STL chemist/KVK specialist spot sudden transcription errors (e.g., decimal shift in OC or Zn).',
    privacyHandling: 'Compare parameter values only.',
  }),
});

export const CORRECTION_WORKFLOW_STEPS = Object.freeze([
  Object.freeze({
    step: 1,
    title: 'Download & Highlight Exact Mismatches',
    detail: 'Print or save the existing SHC from https://soilhealth.dac.gov.in and circle each mismatched item (name, Khasra/Survey no., area, or parameter anomaly).',
  }),
  Object.freeze({
    step: 2,
    title: 'Match Against Official Revenue Record (RoR / Khatauni / 7-12)',
    detail: 'Verify exact spelling, plot number, and area in hectares/acres against your state land-record extract before approaching the office.',
  }),
  Object.freeze({
    step: 3,
    title: 'Submit Request at Village / Block Agriculture Office or District STL',
    detail: 'Hand over the correction request and supporting copies to the Village Level Worker / Block Agriculture Officer (for metadata/plot fixes) or District STL (for barcode/lab-data audits). Collect a dated receiving acknowledgement.',
  }),
  Object.freeze({
    step: 4,
    title: 'Verify Updated Record Online or Complete Fresh Re-Sampling',
    detail: 'Track the updated SHC on https://soilhealth.dac.gov.in. If GPS/sample mix-up or contamination occurred, arrange fresh post-harvest V-shaped composite soil sampling with the field staff.',
  }),
]);

export const EXTENSION_OFFICER_ROLES = Object.freeze([
  Object.freeze({
    id: 'block_extension_officer',
    title: 'Block Technology Manager (BTM) / Assistant Technology Manager (ATM) / ADO',
    office: 'Block Agriculture Office / ATMA Cell (State Department of Agriculture)',
    handlesTopics: Object.freeze([
      'Interpreting Soil Health Card bands for your block’s soil type and upcoming Kharif/Rabi season',
      'Coordinating SHC metadata corrections, sample tracking, and fresh field sampling',
      'Guiding crop-specific nutrient planning without unsafe over-application',
    ]),
    officialLink: 'https://farmer.gov.in',
  }),
  Object.freeze({
    id: 'kvk_soil_specialist',
    title: 'Krishi Vigyan Kendra (KVK) Subject Matter Specialist — Soil Science / Agronomy',
    office: 'District Krishi Vigyan Kendra (ICAR-KVK)',
    handlesTopics: Object.freeze([
      'Crop-specific fertilizer and integrated nutrient management (INM) advice based on your SHC',
      'Managing acidic, saline, or sodic soils (pH/EC extremes) and micronutrient deficiencies (Zn, B, Fe, Mn, Cu)',
      'Evaluating irrigation water quality together with soil health readings',
    ]),
    officialLink: 'https://kvk.icar.gov.in',
  }),
  Object.freeze({
    id: 'stl_soil_chemist',
    title: 'District Soil-Testing Laboratory (STL) Soil Chemist / Nodal Officer',
    office: 'District Soil-Testing Laboratory (State Agriculture Department)',
    handlesTopics: Object.freeze([
      'Auditing suspected lab-report transcription errors or anomalous readings against lab registers',
      'Confirming extraction method (e.g., Olsen P vs. Bray P) and sample barcode status',
      'Synchronizing pending lab results onto https://soilhealth.dac.gov.in',
    ]),
    officialLink: 'https://soilhealth.dac.gov.in',
  }),
  Object.freeze({
    id: 'kisan_call_centre',
    title: 'Kisan Call Centre (KCC) Agricultural Graduate / SAU Extension Desk',
    office: 'Ministry of Agriculture & Farmers Welfare (Toll-Free: 1800-180-1551)',
    handlesTopics: Object.freeze([
      'Immediate regional-language phone guidance and referral to nearest KVK / Block Agriculture Officer',
      'Escalating unresolved SHC portal or extension access queries',
    ]),
    officialLink: 'https://dackkms.gov.in',
  }),
]);

/**
 * Escapes HTML special characters to ensure generated prep sheets are XSS-safe.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function redactInlinePii(text) {
  let output = String(text ?? '');
  for (const { regex } of INLINE_PII_PATTERNS) {
    output = output.replace(regex, '[REDACTED_PII]');
  }
  return output.trim();
}

/**
 * Strips prohibited PII keys and redacts inline Aadhaar/PAN/mobile/email/IFSC patterns.
 */
export function sanitizeFarmerSoilInput(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null object.');
  }

  const sanitized = {};
  const redactedFields = [];

  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = key.toLowerCase();
    const isProhibited = PROHIBITED_PII_FIELDS.some((field) =>
      normalizedKey.includes(field.toLowerCase())
    );

    if (isProhibited) {
      redactedFields.push(key);
      continue;
    }

    if (typeof value === 'string') {
      const cleaned = redactInlinePii(value);
      if (cleaned.includes('[REDACTED_PII]')) {
        redactedFields.push(`${key}:inline_pii`);
      }
      sanitized[key] = cleaned;
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string' ? redactInlinePii(item) : item
      );
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    redactedFields,
    redactedCount: redactedFields.length,
    privacyPolicy: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Evaluates whether an official portal verification date is fresh (<= 90 days) or stale.
 */
export function evaluatePortalVerificationFreshness(lastVerified, referenceDate = new Date()) {
  const verifiedMs = Date.parse(lastVerified);
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);

  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return {
      isFresh: false,
      ageDays: null,
      status: 'UNKNOWN',
      guidance: 'Verify latest laboratory directory and timings on https://soilhealth.dac.gov.in.',
    };
  }

  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  const isFresh = ageDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS;
  return {
    isFresh,
    ageDays,
    status: isFresh ? 'FRESH' : 'STALE_VERIFY_OFFICIAL_PORTAL',
    guidance: isFresh
      ? 'Directory entry recently verified; confirm local STL working hours before visiting.'
      : 'Directory verification is older than 90 days; confirm current district STL contact on https://soilhealth.dac.gov.in.',
  };
}

/**
 * Routes a farmer to the official Soil Health Card portal and state soil-testing laboratory network.
 */
export function routeSoilHealthPortalAndLab({
  stateCodeOrName = '',
  districtName = '',
  asOfDate = new Date(),
} = {}) {
  const query = String(stateCodeOrName ?? '').trim().toLowerCase();
  const matchedState = STATE_SOIL_TESTING_LAB_ROUTES.find(
    (entry) =>
      entry.stateCode.toLowerCase() === query ||
      entry.stateName.toLowerCase() === query
  );

  const nationalShcPortal = OFFICIAL_SHC_PORTALS[0];
  const cleanDistrict = redactInlinePii(String(districtName ?? ''));

  if (!matchedState) {
    return {
      matched: false,
      queriedState: String(stateCodeOrName ?? '').trim(),
      districtName: cleanDistrict || null,
      nationalShcPortal,
      officialPortals: OFFICIAL_SHC_PORTALS,
      availableStates: STATE_SOIL_TESTING_LAB_ROUTES.map((item) => ({
        stateCode: item.stateCode,
        stateName: item.stateName,
        statePortalUrl: item.statePortalUrl,
      })),
      fallbackGuidance:
        'State not in quick-index or omitted. Use https://soilhealth.dac.gov.in ("Soil Health Lab" / "Farmer Corner") and https://kvk.icar.gov.in to locate your district STL and KVK.',
      freshness: evaluatePortalVerificationFreshness(nationalShcPortal.lastVerified, asOfDate),
    };
  }

  return {
    matched: true,
    stateCode: matchedState.stateCode,
    stateName: matchedState.stateName,
    districtName: cleanDistrict || null,
    nationalShcPortal,
    stateAgriDepartment: matchedState.stateAgriDepartment,
    statePortalUrl: matchedState.statePortalUrl,
    shcPortalUrl: matchedState.shcPortalUrl,
    soilTestingLabNetwork: matchedState.soilTestingLabNetwork,
    correctionOffice: matchedState.correctionOffice,
    extensionUniversities: matchedState.extensionUniversities,
    helpline: matchedState.helpline,
    officialPortals: OFFICIAL_SHC_PORTALS,
    freshness: evaluatePortalVerificationFreshness(matchedState.lastVerified, asOfDate),
  };
}

/**
 * Returns official SHC retrieval pathways and troubleshooting steps for missing or delayed cards.
 */
export function getShcRetrievalGuide({
  preferredChannelId = 'shc_portal_print',
  issueId = null,
  stateCodeOrName = '',
} = {}) {
  const channel =
    SHC_RETRIEVAL_CHANNELS.find((item) => item.id === preferredChannelId) ||
    SHC_RETRIEVAL_CHANNELS[0];
  const issueGuide = issueId
    ? RETRIEVAL_ISSUE_GUIDES.find((item) => item.id === issueId) || null
    : null;
  const routing = stateCodeOrName ? routeSoilHealthPortalAndLab({ stateCodeOrName }) : null;

  return {
    selectedChannel: channel,
    allChannels: SHC_RETRIEVAL_CHANNELS,
    troubleshootingGuide: issueGuide,
    allTroubleshootingGuides: RETRIEVAL_ISSUE_GUIDES,
    portalRouting: routing,
    privacyPolicy: NO_CREDENTIALS_POLICY,
  };
}

function classifyBand(value, ratingBands) {
  for (const band of ratingBands) {
    const minOk =
      band.min === null ||
      (band.inclusiveMin ? value >= band.min : value > band.min);
    const maxOk =
      band.max === null ||
      (band.inclusiveMax ? value <= band.max : value < band.max);
    if (minOk && maxOk) {
      return band;
    }
  }
  return null;
}

/**
 * Detects crop-specific chemical fertilizer/pesticide dosage queries and refuses them safely,
 * redirecting the farmer to qualified Extension Officers.
 */
export function checkCropDosageRequestRefusal(queryText = '') {
  const normalized = String(queryText ?? '').trim().toLowerCase();
  const matchedTerms = CROP_DOSAGE_QUERY_TERMS.filter((term) => normalized.includes(term));
  const isDosageRequest = matchedTerms.length > 0;

  return {
    isDosageRequest,
    matchedTerms,
    prescribesChemicalDosage: false,
    prescribesCropSpecificFertilizer: false,
    refusalReason: isDosageRequest
      ? 'This assistant cannot prescribe crop-specific chemical fertilizer quantities, brand mixtures, or pesticide/amendment dosages.'
      : null,
    policy: AGRONOMIC_BOUNDARY_POLICY,
    recommendedOfficers: EXTENSION_OFFICER_ROLES,
  };
}

/**
 * Explains a single soil-test parameter, its unit, SHC rating bands, and optional reading status
 * strictly without prescribing crop-specific chemical dosages.
 */
export function explainSoilParameter(parameterCode, observedValue = null) {
  const normalizedCode = String(parameterCode ?? '').trim().toLowerCase();
  const parameter =
    SOIL_TEST_PARAMETERS.find((item) => item.code.toLowerCase() === normalizedCode) ||
    (normalizedCode.length >= 3
      ? SOIL_TEST_PARAMETERS.find((item) => item.name.toLowerCase().includes(normalizedCode))
      : undefined);

  if (!parameter) {
    return {
      found: false,
      parameterCode: String(parameterCode ?? '').trim(),
      availableCodes: SOIL_TEST_PARAMETERS.map((item) => item.code),
      prescribesChemicalDosage: false,
      prescribesCropSpecificFertilizer: false,
      policy: AGRONOMIC_BOUNDARY_POLICY,
    };
  }

  let classification = null;
  let plausibilityWarning = null;

  if (observedValue !== null && observedValue !== undefined && observedValue !== '') {
    const numericValue = Number(observedValue);
    if (!Number.isFinite(numericValue) || numericValue < 0) {
      plausibilityWarning =
        'Observed reading must be a non-negative number. Verify the printed number and unit on your Soil Health Card or contact the District STL.';
    } else {
      if (parameter.code === 'pH' && (numericValue < 3.0 || numericValue > 11.0)) {
        plausibilityWarning =
          'pH outside 3.0–11.0 is highly unusual for agricultural soils and may indicate a lab transcription error or contaminated sample; verify with the District STL.';
      }
      classification = classifyBand(numericValue, parameter.ratingBands);
    }
  }

  return {
    found: true,
    code: parameter.code,
    name: parameter.name,
    category: parameter.category,
    unit: parameter.unit,
    meaning: parameter.meaning,
    ratingBands: parameter.ratingBands,
    observedValue:
      observedValue !== null && observedValue !== undefined && observedValue !== ''
        ? Number(observedValue)
        : null,
    classification,
    plausibilityWarning,
    limitNote: parameter.limitNote,
    extensionOfficerAction: parameter.extensionOfficerAction,
    prescribesChemicalDosage: false,
    prescribesCropSpecificFertilizer: false,
    defersAgronomicDecisionsToExtensionOfficers: true,
    agronomicBoundaryPolicy: AGRONOMIC_BOUNDARY_POLICY,
  };
}

/**
 * Summarizes an entire Soil Health Card reading set (e.g., { pH: 7.8, EC: 1.4, OC: 0.42, N: 210, Zn: 0.4 })
 * with unit explanations, parameter classifications, interpretation limits, and extension officer referrals.
 */
export function interpretSoilHealthCardSummary({
  readings = {},
  farmerQuery = '',
  stateCodeOrName = '',
} = {}) {
  const dosageGuard = checkCropDosageRequestRefusal(farmerQuery);
  const explainedParameters = [];
  const flaggedAttentionAreas = [];
  const unknownCodes = [];

  for (const [code, value] of Object.entries(readings || {})) {
    const explanation = explainSoilParameter(code, value);
    if (!explanation.found) {
      unknownCodes.push(code);
      continue;
    }
    explainedParameters.push(explanation);

    const status = explanation.classification?.status || '';
    if (
      explanation.plausibilityWarning ||
      ['LOW', 'DEFICIENT', 'STRONGLY_ACIDIC', 'STRONGLY_ALKALINE', 'HIGH_SALINITY', 'MEDIUM_SALINITY'].includes(
        status
      )
    ) {
      flaggedAttentionAreas.push({
        code: explanation.code,
        name: explanation.name,
        status: explanation.classification?.label || 'Check Value',
        guidance: explanation.extensionOfficerAction,
      });
    }
  }

  return {
    prescribesChemicalDosage: false,
    prescribesCropSpecificFertilizer: false,
    defersAgronomicDecisionsToExtensionOfficers: true,
    agronomicBoundaryPolicy: AGRONOMIC_BOUNDARY_POLICY,
    dosageGuard,
    unitExplanations: UNIT_EXPLANATIONS,
    explainedParameters,
    unknownCodes,
    flaggedAttentionAreas,
    interpretationLimits: SOIL_TEST_INTERPRETATION_LIMITS,
    extensionOfficerReferral: getExtensionOfficerReferral({
      stateCodeOrName,
      flaggedParameters: flaggedAttentionAreas.map((item) => item.code),
    }),
  };
}

/**
 * Builds a tailored Soil Health Card correction request checklist for mismatched plot or farmer details.
 */
export function buildCorrectionRequestChecklist({
  mismatchTypes = ['SURVEY_KHASRA_PLOT_MISMATCH'],
  stateCodeOrName = '',
  availableDocuments = [],
} = {}) {
  const requestedIds = Array.isArray(mismatchTypes) && mismatchTypes.length > 0
    ? mismatchTypes
    : ['SURVEY_KHASRA_PLOT_MISMATCH'];

  const matchedCategories = CORRECTION_MISMATCH_CATEGORIES.filter((cat) =>
    requestedIds.includes(cat.id)
  );
  const categories =
    matchedCategories.length > 0 ? matchedCategories : [CORRECTION_MISMATCH_CATEGORIES[1]];

  const mandatorySet = new Set();
  const optionalSet = new Set();
  const channels = new Set();

  for (const cat of categories) {
    channels.add(cat.correctionChannel);
    cat.mandatoryDocIds.forEach((docId) => mandatorySet.add(docId));
    cat.optionalDocIds.forEach((docId) => optionalSet.add(docId));
  }

  const availableSet = new Set(Array.isArray(availableDocuments) ? availableDocuments : []);
  const mandatoryDocuments = Array.from(mandatorySet)
    .map((id) => CORRECTION_SUPPORTING_DOCUMENTS[id])
    .filter(Boolean);
  const optionalDocuments = Array.from(optionalSet)
    .filter((id) => !mandatorySet.has(id))
    .map((id) => CORRECTION_SUPPORTING_DOCUMENTS[id])
    .filter(Boolean);

  const readyDocumentIds = mandatoryDocuments
    .filter((doc) => availableSet.has(doc.id))
    .map((doc) => doc.id);
  const missingMandatoryDocuments = mandatoryDocuments.filter(
    (doc) => !availableSet.has(doc.id)
  );

  const routing = stateCodeOrName ? routeSoilHealthPortalAndLab({ stateCodeOrName }) : null;

  return {
    selectedMismatches: categories,
    correctionChannels: Array.from(channels),
    requiresFieldResampling:
      channels.has('FIELD_VERIFICATION_AND_RESAMPLING') ||
      channels.has('LAB_REGISTER_AUDIT_AND_RESAMPLING'),
    mandatoryDocuments,
    optionalDocuments,
    readyDocumentIds,
    missingMandatoryDocuments,
    readinessStatus:
      missingMandatoryDocuments.length === 0
        ? 'READY_TO_SUBMIT_AT_AGRICULTURE_OFFICE'
        : 'GATHER_MISSING_DOCUMENTS',
    workflowSteps: CORRECTION_WORKFLOW_STEPS,
    submissionOffice:
      routing?.matched
        ? routing.correctionOffice
        : 'Village Level Worker / Block Agriculture Officer / District Soil-Testing Laboratory',
    portalRouting: routing,
    privacyPolicy: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Directs agronomic, nutrient, reclamation, and lab-audit questions to qualified human experts.
 */
export function getExtensionOfficerReferral({
  stateCodeOrName = '',
  flaggedParameters = [],
  topic = 'general_agronomy',
} = {}) {
  const routing = stateCodeOrName ? routeSoilHealthPortalAndLab({ stateCodeOrName }) : null;
  const normalizedFlags = new Set(
    (Array.isArray(flaggedParameters) ? flaggedParameters : []).map((p) => String(p).toUpperCase())
  );

  const reasonsForHumanExtension = [
    'Crop-specific fertilizer selection, dosage calculations, and split application timing',
    'Local soil texture, moisture regime, previous FYM/residue history, and target yield calibration',
  ];

  if (normalizedFlags.has('PH') || normalizedFlags.has('EC')) {
    reasonsForHumanExtension.push(
      'Acidic/alkaline/saline soil management and irrigation water compatibility assessment'
    );
  }
  if (
    ['ZN', 'B', 'FE', 'MN', 'CU'].some((micro) => normalizedFlags.has(micro))
  ) {
    reasonsForHumanExtension.push(
      'Micronutrient deficiency verification (avoiding toxicity from excessive boron/zinc/copper application)'
    );
  }

  return {
    topic,
    defersAgronomicDecisionsToExtensionOfficers: true,
    prescribesChemicalDosage: false,
    agronomicBoundaryPolicy: AGRONOMIC_BOUNDARY_POLICY,
    reasonsForHumanExtension,
    recommendedOfficers: EXTENSION_OFFICER_ROLES,
    stateExtensionNetwork: routing?.matched
      ? {
          stateName: routing.stateName,
          stateAgriDepartment: routing.stateAgriDepartment,
          statePortalUrl: routing.statePortalUrl,
          extensionUniversities: routing.extensionUniversities,
          correctionOffice: routing.correctionOffice,
          helpline: routing.helpline,
        }
      : {
          nationalKvkPortal: 'https://kvk.icar.gov.in',
          kisanCallCentre: '1800-180-1551 (https://dackkms.gov.in)',
        },
  };
}

/**
 * Generates an XSS-escaped offline HTML preparation sheet for farmers to carry to their
 * Block Agriculture Office, District STL, or Krishi Vigyan Kendra (KVK).
 */
export function buildSoilHealthPrepSheetHtml({
  stateCodeOrName = '',
  districtName = '',
  mismatchTypes = ['SURVEY_KHASRA_PLOT_MISMATCH'],
  readings = {},
  availableDocuments = [],
} = {}) {
  const routing = routeSoilHealthPortalAndLab({ stateCodeOrName, districtName });
  const checklist = buildCorrectionRequestChecklist({
    mismatchTypes,
    stateCodeOrName,
    availableDocuments,
  });
  const summary = interpretSoilHealthCardSummary({
    readings,
    stateCodeOrName,
  });

  const locationHeading = routing.matched
    ? `${routing.stateName}${routing.districtName ? ` (${routing.districtName})` : ''}`
    : 'India — National Soil Health Card Guidance';

  const portalSection = routing.matched
    ? `<p><strong>State Portal:</strong> ${escapeHtml(routing.stateAgriDepartment)} — ${escapeHtml(
        routing.statePortalUrl
      )}</p>
       <p><strong>Soil-Testing Lab Network:</strong> ${escapeHtml(routing.soilTestingLabNetwork)}</p>
       <p><strong>Correction Office:</strong> ${escapeHtml(routing.correctionOffice)}</p>
       <p><strong>Extension Universities / KVKs:</strong> ${escapeHtml(routing.extensionUniversities)}</p>`
    : `<p><strong>National SHC Portal:</strong> https://soilhealth.dac.gov.in</p>
       <p><strong>KVK Directory:</strong> https://kvk.icar.gov.in</p>`;

  const parameterRows = summary.explainedParameters
    .map(
      (param) =>
        `<li><strong>${escapeHtml(param.name)} (${escapeHtml(param.code)}):</strong> ${escapeHtml(
          param.observedValue ?? 'Not entered'
        )} ${escapeHtml(param.unit)} — ${escapeHtml(
          param.classification ? param.classification.label : 'Band reference only'
        )}</li>`
    )
    .join('');

  const checklistRows = checklist.mandatoryDocuments
    .map((doc) => `<li>${escapeHtml(doc.label)} — ${escapeHtml(doc.detail)}</li>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Soil Health Card Retrieval &amp; Correction Prep Sheet (#3354)</title>
</head>
<body>
  <main>
    <h1>Soil Health Card Record Retrieval &amp; Correction Preparation Sheet</h1>
    <p><strong>Location:</strong> ${escapeHtml(locationHeading)}</p>
    <p><strong>Official SHC Portal:</strong> https://soilhealth.dac.gov.in</p>
    <p><strong>Agronomic Boundary:</strong> ${escapeHtml(AGRONOMIC_BOUNDARY_POLICY)}</p>
    <p><strong>Privacy Rule:</strong> ${escapeHtml(NO_CREDENTIALS_POLICY)}</p>
    <section>
      <h2>Official Portals &amp; State Soil-Testing Laboratories</h2>
      ${portalSection}
    </section>
    <section>
      <h2>Soil-Test Parameters &amp; Units (Non-Prescriptive Summary)</h2>
      <ul>${parameterRows || '<li>Bring your printed Soil Health Card or Sample ID to review parameters with an Extension Officer.</li>'}</ul>
    </section>
    <section>
      <h2>Correction Request Document Checklist</h2>
      <ul>${checklistRows}</ul>
    </section>
    <section>
      <h2>Qualified Extension Officer Referral</h2>
      <p>Take this preparation sheet to your Block Technology Manager (BTM/ATM), Agriculture Development Officer (ADO), or District KVK Soil Scientist (https://kvk.icar.gov.in | Kisan Call Centre: 1800-180-1551) for crop-specific agronomic advice.</p>
    </section>
  </main>
</body>
</html>`;
}

/**
 * Convenience aggregator returning the complete Issue #3354 Soil Health Card assistant payload.
 */
export function getSoilHealthCardAssistant({
  stateCodeOrName = '',
  districtName = '',
  asOfDate = new Date(),
  preferredChannelId = 'shc_portal_print',
  retrievalIssueId = null,
  readings = {},
  farmerQuery = '',
  mismatchTypes = ['SURVEY_KHASRA_PLOT_MISMATCH'],
  availableDocuments = [],
} = {}) {
  const sanitizedInput = sanitizeFarmerSoilInput({
    stateCodeOrName,
    districtName,
    farmerQuery,
  });

  const portalAndLabRouting = routeSoilHealthPortalAndLab({
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
    districtName: sanitizedInput.sanitized.districtName,
    asOfDate,
  });

  const retrievalGuide = getShcRetrievalGuide({
    preferredChannelId,
    issueId: retrievalIssueId,
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
  });

  const parameterSummary = interpretSoilHealthCardSummary({
    readings,
    farmerQuery: sanitizedInput.sanitized.farmerQuery,
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
  });

  const correctionChecklist = buildCorrectionRequestChecklist({
    mismatchTypes,
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
    availableDocuments,
  });

  return {
    metadata: ISSUE_3354_METADATA,
    agronomicBoundaryPolicy: AGRONOMIC_BOUNDARY_POLICY,
    privacyPolicy: NO_CREDENTIALS_POLICY,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
    redactedCount: sanitizedInput.redactedCount,
    portalAndLabRouting,
    retrievalGuide,
    parameterSummary,
    correctionChecklist,
  };
}
