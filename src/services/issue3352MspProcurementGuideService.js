/**
 * Minimum Support Price (MSP) Procurement Centre Token and Payment Status Guide (#3352)
 *
 * Civic guidance service helping Indian farmers navigate notified-crop MSP procurement:
 *   1. Route to state and crop-specific official procurement portals and nodal agencies.
 *   2. Clearly distinguish CCEA MSP announcements from actual procurement eligibility
 *      and active procurement centre operations.
 *   3. Explain the end-to-end official procurement workflow: pre-season registration,
 *      token/slot allotment, Fair Average Quality (FAQ) checks, weighment receipts,
 *      and DBT/PFMS payment reference follow-up.
 *   4. Generate an actionable farmer checklist for land/crop records and sale receipts.
 *   5. Enforce explicit "Live token/payment data unavailable" labelling unless connected
 *      to a verified authoritative government feed, with strict zero-credential privacy.
 *
 * Scope Boundary (No Duplication):
 *   - Does NOT duplicate PMFBY crop insurance claim rejection appeals
 *     (issue3351CropInsuranceRejectionAppealService.js),
 *     Soil Health Card record retrieval (issue3354SoilHealthCardService.js),
 *     agricultural pump-set electricity tariffs (issue3358AgriElectricityPumpTariffService.js),
 *     or land consolidation / chak road objections (issue3359LandConsolidationChakRoadService.js).
 *   - Never requests, accepts, or stores Aadhaar numbers, PAN, bank account numbers,
 *     IFSC codes, mobile numbers, OTPs, or portal passwords.
 */

export const ISSUE_3352_METADATA = Object.freeze({
  issueNumber: 3352,
  title: 'Minimum Support Price Procurement Centre Token and Payment Status Guide',
  jurisdiction: 'India (DFPD, FCI, DA&FW / PSS, State Food & Civil Supplies and Co-op Procurement Agencies)',
  governingFramework:
    'Department of Food & Public Distribution (DFPD) Central Pool Procurement Policy, DA&FW Price Support Scheme (PSS) Guidelines, Uniform Specification (FAQ) Quality Norms, and PFMS DBT Framework',
  lastVerified: '2026-12-17',
  liveDataConnectedByDefault: false,
  requestsLoginCredentials: false,
  asksForAadhaarOrPan: false,
  asksForBankCredentials: false,
  storesCredentials: false,
});

export const MAX_SOURCE_VERIFICATION_AGE_DAYS = 90;

export const LIVE_FEED_DISCLAIMER_LABEL =
  'LIVE TOKEN & PAYMENT DATA UNAVAILABLE — NO AUTHORITATIVE FEED CONNECTED';

export const LIVE_DATA_AVAILABILITY_POLICY =
  'UNCONNECTED STATUS GUARDRAIL: Live procurement centre token availability, slot queues, procurement centre stock capacity, and live DBT/PFMS payment status are UNAVAILABLE unless this service is connected to a verified authoritative government feed (*.gov.in / *.nic.in). Never rely on estimated or placeholder token/payment statuses; verify live status directly on your State Procurement Portal or PFMS (https://pfms.nic.in).';

export const NO_CREDENTIALS_POLICY =
  'ZERO-CREDENTIAL PRIVACY RULE: Never share or enter full Aadhaar numbers, PAN, mobile numbers, bank account numbers, IFSC codes, UPI IDs, OTPs, or portal passwords here. Check live registration, token slots, and payment references only on official State Procurement Portals, PFMS (https://pfms.nic.in), or authorized PACS/Mandi counters.';

export const MSP_VS_PROCUREMENT_DISTINCTION = Object.freeze({
  headline:
    'MSP Announcement != Automatic Procurement: Cabinet MSP declaration sets the floor price benchmark, while actual sale at MSP depends on state crop notification, verified land/sowing registration, FAQ quality compliance, quantity caps, and active centre operations.',
  keyDistinctions: Object.freeze([
    Object.freeze({
      id: 'announcement_vs_notification',
      aspect: 'CACP Recommendation & CCEA MSP Announcement vs. State Procurement Notification',
      mspAnnouncement:
        'Union Cabinet (CCEA) announces MSP for 22 mandated Kharif/Rabi/Commercial crops (plus FRP for Sugarcane) based on CACP recommendations before sowing.',
      actualProcurementAndCentreOps:
        'Actual MSP buying occurs only when DFPD (Central Pool) or DA&FW (PSS) sanctions procurement for that state/season and the State Government notifies active centres, opening dates, and per-acre/per-farmer caps.',
    }),
    Object.freeze({
      id: 'universal_eligibility_vs_verified_registration',
      aspect: 'Crop Grown vs. Verified Farmer Registration & Land/Sowing Record',
      mspAnnouncement:
        'MSP applies conceptually to all notified crops across India.',
      actualProcurementAndCentreOps:
        'At procurement centres, only farmers with pre-approved portal/PACS registration, verified land ownership or valid tenancy consent, and matched crop-sowing entries (Girdawari / e-Crop / Satbara / Khatauni) are allotted tokens.',
    }),
    Object.freeze({
      id: 'headline_rate_vs_faq_quality',
      aspect: 'Headline MSP Rate vs. Fair Average Quality (FAQ) Compliance',
      mspAnnouncement:
        'Published MSP rate assumes Fair Average Quality (FAQ) produce.',
      actualProcurementAndCentreOps:
        'Centres test moisture, foreign matter, damaged/discoloured/shrivelled/weevilled grain. Excess moisture or trash leads to cleaning/drying directions or written FAQ rejection rather than automatic purchase.',
    }),
    Object.freeze({
      id: 'market_price_vs_centre_capacity',
      aspect: 'Mandated Price Support vs. Centre Operational Readiness & Caps',
      mspAnnouncement:
        'Announced MSP remains fixed for the marketing season.',
      actualProcurementAndCentreOps:
        'Centres operate within notified marketing windows, daily slot capacity, bardana (gunny bag) stock, electronic weighbridge availability, and PSS/State procurement ceilings (e.g., per-acre yield cap or sanctioned state quota).',
    }),
  ]),
});

export const SCOPE_BOUNDARY_NOTE = Object.freeze({
  summary:
    'Covers MSP procurement workflows, state and crop-specific official portals, MSP announcement vs. eligibility/centre operations distinction, FAQ quality checks, farmer land/crop/sale-receipt checklists, payment reference follow-up, and explicit live-feed unavailability guardrails.',
  excludedWithoutDuplication: Object.freeze([
    Object.freeze({
      topic: 'Crop Insurance Claim Rejection & Appeals (PMFBY)',
      handledIn: 'issue3351CropInsuranceRejectionAppealService.js',
      reason: 'Avoids duplicating insurance claim rejection and appeal workflows.',
    }),
    Object.freeze({
      topic: 'Soil Health Card Record Retrieval & Correction',
      handledIn: 'issue3354SoilHealthCardService.js',
      reason: 'Avoids duplicating Soil Health Card portal routing and soil-parameter guidance.',
    }),
    Object.freeze({
      topic: 'Agricultural Electricity Connection & Pump-Set Tariff Rights',
      handledIn: 'issue3358AgriElectricityPumpTariffService.js',
      reason: 'Avoids duplicating state DISCOM pump-set tariff and billing rules.',
    }),
    Object.freeze({
      topic: 'Land Consolidation & Chak Road Objections',
      handledIn: 'issue3359LandConsolidationChakRoadService.js',
      reason: 'Avoids duplicating revenue consolidation and boundary objection workflows.',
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

export const OFFICIAL_NATIONAL_PROCUREMENT_SOURCES = Object.freeze([
  Object.freeze({
    id: 'dfpd-procurement',
    title: 'Department of Food & Public Distribution (DFPD)',
    authority: 'Ministry of Consumer Affairs, Food & Public Distribution, GoI',
    url: 'https://dfpd.gov.in',
    scope: 'Central Pool procurement policy for Wheat, Paddy/Rice, and Coarse Grains, Uniform FAQ Specifications, and DCP/Non-DCP guidelines.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'fci-portal',
    title: 'Food Corporation of India (FCI)',
    authority: 'Food Corporation of India, Government of India',
    url: 'https://fci.gov.in',
    scope: 'Central Pool wheat/paddy/coarse grain procurement operations, state-wise procurement guidelines, and quality control manuals.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'agricoop-pss',
    title: 'Department of Agriculture & Farmers Welfare (DA&FW) — Price Support Scheme (PSS)',
    authority: 'Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://agricoop.gov.in',
    scope: 'MSP notifications, PSS procurement sanctions for pulses, oilseeds, and copra via Central Nodal Agencies (NAFED/NCCF), and PDPS/MIS frameworks.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cacp-msp-reports',
    title: 'Commission for Agricultural Costs and Prices (CACP)',
    authority: 'Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://cacp.dacnet.nic.in',
    scope: 'Official MSP price policy reports and notified crop lists (distinct from state centre operational notifications).',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'pfms-dbt-tracker',
    title: 'Public Financial Management System (PFMS) — DBT Payment Tracking',
    authority: 'Controller General of Accounts (CGA), Ministry of Finance, GoI',
    url: 'https://pfms.nic.in',
    scope: 'Official DBT payment settlement verification and bank/NPCI failure status reference tracking.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'enam-portal',
    title: 'National Agriculture Market (e-NAM)',
    authority: 'Small Farmers Agribusiness Consortium (SFAC), Ministry of Agriculture & Farmers Welfare, GoI',
    url: 'https://enam.gov.in',
    scope: 'Integrated APMC mandi assaying, electronic auction, and e-payment reference ecosystem where linked with state mandis.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'kisan-call-centre',
    title: 'Kisan Call Centre (KCC)',
    authority: 'Ministry of Agriculture & Farmers Welfare, GoI (Toll-Free: 1800-180-1551)',
    url: 'https://dackkms.gov.in',
    scope: 'Toll-free guidance on state agriculture/procurement helplines and mandi registration schedules.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-grievance',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Government of India',
    url: 'https://pgportal.gov.in',
    scope: 'Formal escalation channel for unresolved procurement centre refusal, unauthorized deductions, or delayed DBT payment references.',
    lastVerified: '2026-12-17',
  }),
]);

export const NOTIFIED_CROP_PROFILES = Object.freeze([
  Object.freeze({
    cropId: 'paddy',
    cropName: 'Paddy (Common & Grade A)',
    aliases: Object.freeze(['paddy', 'rice', 'dhan']),
    season: 'Kharif',
    mspCovered: true,
    schemeType: 'CENTRAL_POOL_FOODGRAIN',
    centralNodalAgency: 'Food Corporation of India (FCI) & State DCP / Civil Supplies Agencies / PACS',
    officialSourceUrl: 'https://dfpd.gov.in',
    secondaryOfficialUrl: 'https://fci.gov.in',
    keyQualityNorms: 'Moisture max 17% (FAQ norm); strict limits on foreign matter (organic/inorganic), damaged/discoloured/sprouted/weevilled, and immature/shrivelled grains.',
    procurementNote:
      'Procured through notified mandi centres, PACS, LAMPS, or state civil supplies centres in Decentralised Procurement (DCP) and Non-DCP states.',
  }),
  Object.freeze({
    cropId: 'wheat',
    cropName: 'Wheat',
    aliases: Object.freeze(['wheat', 'gehu', 'gehun']),
    season: 'Rabi',
    mspCovered: true,
    schemeType: 'CENTRAL_POOL_FOODGRAIN',
    centralNodalAgency: 'Food Corporation of India (FCI) & State Food / Marketing Agencies',
    officialSourceUrl: 'https://fci.gov.in',
    secondaryOfficialUrl: 'https://dfpd.gov.in',
    keyQualityNorms: 'Moisture max 12% (12%–14% only if DFPD issues temporary relaxation); checks for foreign matter, other foodgrains, damaged, slightly damaged, and shrivelled/broken grains.',
    procurementNote:
      'Requires prior state portal / mandi registration and verified Rabi Girdawari / Khasra entry before token or J-Form/gate-pass issuance.',
  }),
  Object.freeze({
    cropId: 'coarse_grains',
    cropName: 'Coarse Grains / Nutri-Cereals (Jowar, Bajra, Maize, Ragi)',
    aliases: Object.freeze(['jowar', 'bajra', 'maize', 'makka', 'ragi', 'millet', 'coarse grain', 'coarse grains', 'shree anna']),
    season: 'Kharif',
    mspCovered: true,
    schemeType: 'CENTRAL_POOL_COARSE_GRAIN',
    centralNodalAgency: 'State Agencies on behalf of Central Pool (DFPD Guidelines / FCI coordination)',
    officialSourceUrl: 'https://dfpd.gov.in',
    secondaryOfficialUrl: 'https://fci.gov.in',
    keyQualityNorms: 'Moisture typically max 12%–14% (varies by millet/maize under DFPD Uniform Specifications); strict check on fungal/discoloured and weevilled kernels.',
    procurementNote:
      'Procurement happens ONLY in states whose State Government submits and receives DFPD Central Pool procurement approval for that Kharif/Rabi window.',
  }),
  Object.freeze({
    cropId: 'pulses',
    cropName: 'Notified Pulses (Tur/Arhar, Moong, Urad, Gram/Chana, Masur)',
    aliases: Object.freeze(['tur', 'arhar', 'moong', 'urad', 'gram', 'chana', 'masur', 'lentil', 'pulses']),
    season: 'Kharif / Rabi',
    mspCovered: true,
    schemeType: 'PRICE_SUPPORT_SCHEME_PSS',
    centralNodalAgency: 'NAFED & NCCF through State Level Agencies (SLAs) / FPOs / PACS',
    officialSourceUrl: 'https://agricoop.gov.in',
    secondaryOfficialUrl: 'https://farmer.gov.in',
    keyQualityNorms: 'Moisture max 12%; checks on foreign matter, admixture, damaged/touched/weevilled, and shrivelled/immature pulses.',
    procurementNote:
      'PSS procurement requires State Government proposal and DA&FW sanction (often subject to state sanctioned quantity caps and per-farmer daily/acre limits).',
  }),
  Object.freeze({
    cropId: 'oilseeds',
    cropName: 'Notified Oilseeds (Mustard/Rapeseed, Groundnut, Soybean, Sunflower, Sesamum)',
    aliases: Object.freeze(['mustard', 'sarson', 'rapeseed', 'groundnut', 'moongfali', 'soybean', 'soya', 'sunflower', 'sesamum', 'til', 'oilseed', 'oilseeds']),
    season: 'Kharif / Rabi',
    mspCovered: true,
    schemeType: 'PRICE_SUPPORT_SCHEME_PSS',
    centralNodalAgency: 'NAFED & NCCF via State Cooperative Federations (HAFED, RAJFED, MARKFED, etc.)',
    officialSourceUrl: 'https://agricoop.gov.in',
    secondaryOfficialUrl: 'https://farmer.gov.in',
    keyQualityNorms: 'Moisture typically max 8%–9% (oilseed-specific FAQ norms); oil-content/shelling/admixture/damaged-seed limits apply strictly.',
    procurementNote:
      'Procured under PSS (or PDPS where opted by the State) only at notified society/mandi centres during the sanctioned 90-day procurement window.',
  }),
  Object.freeze({
    cropId: 'cotton',
    cropName: 'Cotton (Medium & Long Staple Kapas)',
    aliases: Object.freeze(['cotton', 'kapas']),
    season: 'Kharif',
    mspCovered: true,
    schemeType: 'TEXTILES_STATUTORY_MSP',
    centralNodalAgency: 'Cotton Corporation of India (CCI) under Ministry of Textiles & State Co-op Federations',
    officialSourceUrl: 'https://texmin.nic.in',
    secondaryOfficialUrl: 'https://agricoop.gov.in',
    keyQualityNorms: 'Moisture max 8% (8%–12% subject to moisture cut under CCI FAQ norms; above 12% rejected until dried); staple length, micronaire, and trash checks.',
    procurementNote:
      'Farmer must register on state/mandi/CCI Kapas portal with sown area verification and take allotted APMC mandi slot for Kapas MSP purchase.',
  }),
  Object.freeze({
    cropId: 'jute',
    cropName: 'Raw Jute (TDN-3 / Equivalent Grade)',
    aliases: Object.freeze(['jute', 'raw jute', 'pat', 'patua']),
    season: 'Kharif',
    mspCovered: true,
    schemeType: 'TEXTILES_STATUTORY_MSP',
    centralNodalAgency: 'Jute Corporation of India (JCI) under Ministry of Textiles',
    officialSourceUrl: 'https://texmin.nic.in',
    secondaryOfficialUrl: 'https://cacp.dacnet.nic.in',
    keyQualityNorms: 'Graded under BIS Raw Jute grading standards (strength, fineness, colour, root content, defects, and moisture condition).',
    procurementNote:
      'Purchased by JCI Departmental Purchase Centres (DPCs) and cooperative centres primarily in eastern jute-growing states.',
  }),
  Object.freeze({
    cropId: 'copra',
    cropName: 'Copra (Milling & Ball Copra)',
    aliases: Object.freeze(['copra', 'coconut']),
    season: 'Perennial / Marketing Season',
    mspCovered: true,
    schemeType: 'PRICE_SUPPORT_SCHEME_PSS',
    centralNodalAgency: 'NAFED & NCCF through State Coconut / Cooperative Agencies',
    officialSourceUrl: 'https://agricoop.gov.in',
    secondaryOfficialUrl: 'https://cacp.dacnet.nic.in',
    keyQualityNorms: 'Moisture max 6%; limits on mouldy/black/wrinkled cups and extraneous matter.',
    procurementNote:
      'Triggered under PSS when market prices rule below MSP in major coconut-producing states after DA&FW sanction.',
  }),
  Object.freeze({
    cropId: 'sugarcane',
    cropName: 'Sugarcane (FRP / SAP — Not MSP Centre Token Flow)',
    aliases: Object.freeze(['sugarcane', 'ganna']),
    season: 'Annual',
    mspCovered: false,
    schemeType: 'FAIR_AND_REMUNERATIVE_PRICE_FRP',
    centralNodalAgency: 'Sugar Mills & State Cane Commissioners under Sugarcane (Control) Order (DFPD)',
    officialSourceUrl: 'https://dfpd.gov.in',
    secondaryOfficialUrl: 'https://cacp.dacnet.nic.in',
    keyQualityNorms: 'Linked to basic sugar recovery rate under FRP (plus State Advised Price where applicable), not FCI/PSS mandi FAQ token centres.',
    procurementNote:
      'Sugarcane is governed by FRP (and State Cane Slip / Mill Supply Calendar), not regular MSP procurement centres.',
  }),
  Object.freeze({
    cropId: 'non_notified_horticulture',
    cropName: 'Non-MSP / Horticultural Produce (Vegetables, Fruits, Spices)',
    aliases: Object.freeze(['potato', 'onion', 'tomato', 'vegetables', 'fruits', 'horticulture']),
    season: 'Seasonal',
    mspCovered: false,
    schemeType: 'NOT_COVERED_UNDER_REGULAR_MSP',
    centralNodalAgency: 'State Horticulture / Market Intervention Scheme (MIS) only if specially notified',
    officialSourceUrl: 'https://agricoop.gov.in',
    secondaryOfficialUrl: 'https://enam.gov.in',
    keyQualityNorms: 'No standing MSP or regular MSP procurement centre token pipeline; check State MIS notifications or APMC e-NAM auction rules.',
    procurementNote:
      'Do not expect regular MSP procurement centre slots for crops outside the 22 mandated MSP crops.',
  }),
]);

export const STATE_PROCUREMENT_PORTALS = Object.freeze([
  Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    nodalDepartment: 'Department of Food, Civil Supplies & Consumer Affairs, Government of Punjab',
    procurementPortalUrl: 'https://foodsuppb.gov.in',
    mandiPortalUrl: 'https://mandiboard.punjab.gov.in',
    procurementModel: 'Non-DCP / Central Pool via State Agencies (PUNGRAIN, MARKFED, PUNSUP, PSWC) & FCI through APMC Mandis / Arhatiyas with online J-Form & DBT.',
    landRecordTerm: 'Jamabandi & Khasra Girdawari (linked via Land Records / Anaaj Kharid portal)',
    saleReceiptTerm: 'Electronic J-Form (mandi sale voucher) & I-Form',
    paymentFollowupChannel: 'State Procurement Portal / Bank PFMS DBT tracker / District Food & Supplies Controller (DFSC)',
    helpline: '1800-180-1551 (KCC) / State Food & Supplies Helpline',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'HR',
    stateName: 'Haryana',
    nodalDepartment: 'Food, Civil Supplies & Consumer Affairs Department / Agriculture Dept (Meri Fasal Mera Byora)',
    procurementPortalUrl: 'https://fasal.haryana.gov.in',
    mandiPortalUrl: 'https://haryanafood.gov.in',
    procurementModel: 'Mandatory Meri Fasal Mera Byora (MFMB) registration + e-Kharid gate pass / token allotment via State Agencies (HAFED, HSWC, Food Dept) & FCI.',
    landRecordTerm: 'Meri Fasal Mera Byora (MFMB) verified Jamabandi & Khasra Girdawari',
    saleReceiptTerm: 'e-Kharid Gate Pass & J-Form',
    paymentFollowupChannel: 'MFMB / e-Kharid Farmer Login + PFMS DBT & District DFSC / HAFED Office',
    helpline: '1800-180-2117 (MFMB) / 1967',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    nodalDepartment: 'Department of Food & Civil Supplies, Government of Uttar Pradesh',
    procurementPortalUrl: 'https://fcs.up.gov.in',
    mandiPortalUrl: 'https://upmandiparishad.upsdc.gov.in',
    procurementModel: 'DCP Procurement via e-Kharid / fcs.up.gov.in online farmer registration, Tehsil/SDM Khatauni verification, online token booking, and e-POP biometric/receipt authentication.',
    landRecordTerm: 'Bhulekh Khatauni & e-Khatauni crop verification by Lekhpal / Tehsil',
    saleReceiptTerm: 'e-POP Purchase Receipt / Krishi Utpadan Kriya Parchee',
    paymentFollowupChannel: 'fcs.up.gov.in Farmer Payment Status + PFMS (https://pfms.nic.in) + District Marketing Officer (DMO)',
    helpline: '1967 / 1800-180-0150 (UP FCS)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    nodalDepartment: 'Department of Food, Civil Supplies & Consumer Protection, Government of Madhya Pradesh',
    procurementPortalUrl: 'https://mpeuparjan.nic.in',
    mandiPortalUrl: 'https://food.mp.gov.in',
    procurementModel: 'DCP State via e-Uparjan portal registration, Patwari Girdawari verification, farmer-chosen slot booking, PACS/LAMPS/Warehouse centre procurement, and JIT/PFMS DBT.',
    landRecordTerm: 'Bhu-Abhilekh Khasra / B1 & e-Girdawari verification',
    saleReceiptTerm: 'e-Uparjan Tulaai / Procurement Receipt (Sweekriti Patrak)',
    paymentFollowupChannel: 'mpeuparjan.nic.in Payment Status + PFMS + District Supply Officer (DSO) / MPCSC',
    helpline: '1967 / 181 (CM Helpline MP)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    nodalDepartment: 'Food, Civil Supplies & Consumer Protection Dept / Marketing Federation & Tribal Development Corp',
    procurementPortalUrl: 'https://mahafood.gov.in',
    mandiPortalUrl: 'https://krishi.maharashtra.gov.in',
    procurementModel: 'DCP Paddy via Maharashtra State Co-op Marketing Federation (MSCMF) & TDC; PSS Pulses/Oilseeds via NAFED/State Agencies with online Beam/NEML/State portal registration.',
    landRecordTerm: 'Mahabhulekh 7/12 (Satbara) with Pik Pahani (crop entry) & 8A extract',
    saleReceiptTerm: 'Procurement Centre Weight & Quality Acknowledgement Slip',
    paymentFollowupChannel: 'District Marketing Officer (MSCMF) / District Supply Officer (DSO) / PFMS',
    helpline: '1967 / 1800-22-4950',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    nodalDepartment: 'Food & Civil Supplies Department / Rajasthan State Co-operative Marketing Federation (RAJFED)',
    procurementPortalUrl: 'https://food.rajasthan.gov.in',
    mandiPortalUrl: 'https://rajfed.rajasthan.gov.in',
    procurementModel: 'Wheat by FCI/State Agencies; Pulses/Oilseeds under PSS by RAJFED/NAFED via Jan Aadhaar-linked e-Mitra registration, Girdawari verification, and SMS date tokens.',
    landRecordTerm: 'Apna Khata Jamabandi & Patwari Girdawari report',
    saleReceiptTerm: 'RAJFED / FCI Electronic Weighment & Purchase Slip',
    paymentFollowupChannel: 'RAJFED / FCI Procurement Portal + PFMS + District Registrar Co-op / DSO',
    helpline: '1967 / 1800-180-6001 (RAJFED)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    nodalDepartment: 'Food, Civil Supplies & Consumer Affairs Dept / Gujarat State Civil Supplies Corp (GSCSC)',
    procurementPortalUrl: 'https://fcsca.gujarat.gov.in',
    mandiPortalUrl: 'https://ikhedut.gujarat.gov.in',
    procurementModel: 'Online registration at APMC/Gram Panchayat/e-Gram or iKhedut for Paddy/Groundnut/Tur/Mustard under State & PSS agencies, with SMS token date and RTGS/DBT payout.',
    landRecordTerm: 'AnyROR 7/12 & 8A land record + Talati Pani Patrak / VCE sowing entry',
    saleReceiptTerm: 'GSCSC / GUJCOMASOL Procurement Weighment & Quality Slip',
    paymentFollowupChannel: 'GSCSC / NAFED State Agency Portal + PFMS + District Supply Officer',
    helpline: '1967 / 1800-233-5500',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    nodalDepartment: 'Department of Co-operatives & Food and Consumer Protection Dept, Government of Bihar',
    procurementPortalUrl: 'https://epacs.bih.nic.in',
    mandiPortalUrl: 'https://state.bihar.gov.in/cooperative',
    procurementModel: 'DCP Procurement primarily through PACS & Vyapar Mandals based on DBT Agriculture Farmer Registration (`dbtagriculture.bihar.gov.in`) & online Land Possession Certificate (LPC) / Malguzari.',
    landRecordTerm: 'Bihar Bhumi Jamabandi / Land Possession Certificate (LPC) or Non-Raiyat Declaration (up to state cap)',
    saleReceiptTerm: 'PACS / Vyapar Mandal Digital Procurement Receipt',
    paymentFollowupChannel: 'ePACS Bihar / DBT Agriculture Bihar + PFMS + District Co-operative Officer (DCO)',
    helpline: '1800-180-0110 (Bihar Cooperative)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'OD',
    stateName: 'Odisha',
    nodalDepartment: 'Food Supplies & Consumer Welfare Department, Government of Odisha (OSCSC)',
    procurementPortalUrl: 'https://fscw.odisha.gov.in',
    mandiPortalUrl: 'https://pdsodisha.gov.in',
    procurementModel: 'DCP Paddy via PACS / LAMPCS / WSHGs on P-PAS (Paddy Procurement Automation System), satellite/field crop verification, advance SMS token, and DBT within 24–48 hours.',
    landRecordTerm: 'Bhulekh RoR (Patta) & Satellite/Field Verification under P-PAS',
    saleReceiptTerm: 'P-PAS Vendor Receipt (TP / Token & Mandi Purchase Slip)',
    paymentFollowupChannel: 'fscw.odisha.gov.in / pdsodisha.gov.in + PFMS + Civil Supplies Officer (CSO)',
    helpline: '1967 / 1800-345-6724',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'CG',
    stateName: 'Chhattisgarh',
    nodalDepartment: 'Department of Food, Civil Supplies & Consumer Protection, Government of Chhattisgarh',
    procurementPortalUrl: 'https://khadya.cg.nic.in',
    mandiPortalUrl: 'https://khadya.cg.nic.in',
    procurementModel: 'DCP Paddy & Maize via Cooperative Societies (Samitis) & MARKFED with Integrated Farmer Portal registration, Giridawari verification, Tuhar Hath App / Society token, and DBT.',
    landRecordTerm: 'Bhuiyan Khasra / B1 & Giridawari crop verification',
    saleReceiptTerm: 'Samiti Dhan Kharidi Purchase Receipt (Kharidi Patrak)',
    paymentFollowupChannel: 'khadya.cg.nic.in Farmer Status + Apex Bank / PFMS + District Marketing / Food Officer',
    helpline: '1967 / 1800-233-3663',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    nodalDepartment: 'Civil Supplies Department / AP State Civil Supplies Corporation (APSCSCL)',
    procurementPortalUrl: 'https://civilsupplies.ap.gov.in',
    mandiPortalUrl: 'https://karshak.ap.gov.in',
    procurementModel: 'DCP Paddy via Village Secretariat / Rythu Seva Kendra (RSK) tied to mandatory e-Crop booking, moisture testing at RSK, truck chit generation, and DBT.',
    landRecordTerm: 'Webland Adangal / 1B & mandatory e-Crop (e-Panta) booking',
    saleReceiptTerm: 'RSK Truck Chit & Farmers Acknowledgement Receipt (FAR)',
    paymentFollowupChannel: 'APSCSCL / Civil Supplies Portal + PFMS + Joint Collector (Civil Supplies)',
    helpline: '1967 / 1902',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TG',
    stateName: 'Telangana',
    nodalDepartment: 'Consumer Affairs, Food & Civil Supplies Department, Government of Telangana',
    procurementPortalUrl: 'https://civilsupplies.telangana.gov.in',
    mandiPortalUrl: 'https://agri.telangana.gov.in',
    procurementModel: 'DCP Paddy via IKP / PACS / Cooperative centres using OPMS (Online Procurement Management System), Agriculture Officer crop booking verification, token/paddy cleaning, and DBT.',
    landRecordTerm: 'Pattadar Passbook / Dharani (Bhu Bharati) & AEO Crop Booking record',
    saleReceiptTerm: 'OPMS Truck Sheet / Paddy Procurement Acknowledgement Slip',
    paymentFollowupChannel: 'OPMS Telangana Civil Supplies + PFMS + District Civil Supplies Officer (DCSO)',
    helpline: '1967 / 1800-425-00333',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    nodalDepartment: 'Tamil Nadu Civil Supplies Corporation (TNCSC) & Co-operation, Food Dept',
    procurementPortalUrl: 'https://www.tncsc.tn.gov.in',
    mandiPortalUrl: 'https://www.tnagrisnet.tn.gov.in',
    procurementModel: 'DCP Paddy via Direct Purchase Centres (DPCs) operated by TNCSC with VAO Adangal / Chitta verification, online e-DPC token booking, and ECS/DBT bank transfer.',
    landRecordTerm: 'Patta / Chitta & VAO Adangal (crop cultivation certificate)',
    saleReceiptTerm: 'TNCSC Direct Purchase Centre (DPC) Purchase Bill',
    paymentFollowupChannel: 'TNCSC Regional Manager / DPC Portal + PFMS',
    helpline: '1967 / 1800-599-3540 (TNCSC)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    nodalDepartment: 'Department of Food, Civil Supplies & Consumer Affairs / Karnataka Food & Civil Supplies Corp',
    procurementPortalUrl: 'https://ahara.kar.nic.in',
    mandiPortalUrl: 'https://fruits.karnataka.gov.in',
    procurementModel: 'Registration via FRUITS ID (`fruits.karnataka.gov.in`) + Bhoomi RTC / Crop Survey match, token allotment at Taluk/APMC procurement centres, and DBT via Khajane/PFMS.',
    landRecordTerm: 'FRUITS Farmer ID, Bhoomi RTC (Pahani) & Parihara/Crop Survey record',
    saleReceiptTerm: 'Procurement Centre Sample & Weighment Receipt',
    paymentFollowupChannel: 'ahara.kar.nic.in / FRUITS DBT Status + PFMS + Deputy Director Food & Civil Supplies',
    helpline: '1967 / 1800-425-9339',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    nodalDepartment: 'Department of Food & Supplies, Government of West Bengal',
    procurementPortalUrl: 'https://food.wb.gov.in',
    mandiPortalUrl: 'https://wb.gov.in',
    procurementModel: 'DCP Paddy via Centralized Procurement Centres (CPCs), Mobile CPCs, and Cooperative Societies / SHGs with mandatory online Paddy Procurement Farmer Registration & date scheduling.',
    landRecordTerm: 'Banglarbhumi Khatian / Parcha / Krishak Bandhu ID & Self-declaration (for Bargadar/sharecropper)',
    saleReceiptTerm: 'e-Procurement Muster Roll / Paddy Purchase Certificate & Cheque/NEFT Advice',
    paymentFollowupChannel: 'food.wb.gov.in Farmer Status + PFMS + District Controller of Food & Supplies (DCF&S)',
    helpline: '1967 / 1800-345-5505',
    lastVerified: '2026-12-17',
  }),
]);

export const PROCUREMENT_WORKFLOW_STAGES = Object.freeze([
  Object.freeze({
    stageOrder: 1,
    id: 'PRE_SEASON_REGISTRATION',
    title: '1. Pre-Season Farmer & Crop Registration',
    summary:
      'Register before the state cutoff date on the notified State Procurement Portal, PACS, CSC, or Village Secretariat with land and sown-crop details.',
    keyActions: Object.freeze([
      'Confirm the crop is notified for MSP procurement in your state and current marketing season.',
      'Register/renew farmer profile and link active bank account (NPCI/Aadhaar-seeded where required by DBT rules).',
      'Ensure sown crop area matches revenue/agriculture records (Khasra Girdawari, e-Crop, Pik Pahani, or Patwari/VAO verification).',
    ]),
    commonPitfall:
      'Missing the pre-season registration window or having land recorded under a different crop than what was actually sown.',
  }),
  Object.freeze({
    stageOrder: 2,
    id: 'VERIFICATION_AND_QUANTITY_CAP',
    title: '2. Land, Sowing Verification & Eligible Quantity Assessment',
    summary:
      'Revenue or Agriculture officials verify sown area and apply state yield-per-acre caps to calculate maximum eligible quintals.',
    keyActions: Object.freeze([
      'Track verification status on the state portal so pending Patwari/Lekhpal/AEO/VAO approvals are cleared before centres open.',
      'Check if tenant/sharecropper consent or joint-khata co-owner NOC is required in your state.',
      'Note your maximum sanctioned quintal quota so you do not transport excess unverified grain.',
    ]),
    commonPitfall:
      'Assuming total harvest is automatically eligible when state per-acre norms or PSS state quantity caps limit eligible tonnage.',
  }),
  Object.freeze({
    stageOrder: 3,
    id: 'TOKEN_OR_SLOT_ALLOTMENT',
    title: '3. Token, Slot & Centre Allotment',
    summary:
      'Book or receive an assigned procurement centre, arrival date, and quantity token/gate pass before bringing produce to the mandi or PACS.',
    keyActions: Object.freeze([
      'Select or confirm your allotted procurement centre and arrival slot via portal, mobile app, SMS, or society counter.',
      'Carry the printed token / SMS reference / gate pass along with original land/registration copies.',
      'If a slot expires due to weather or centre congestion, apply for slot re-scheduling on the state portal/centre register immediately.',
    ]),
    commonPitfall:
      'Bringing loaded tractor-trolleys to a centre without a valid active token/slot or outside operational hours.',
  }),
  Object.freeze({
    stageOrder: 4,
    id: 'ARRIVAL_AND_FAQ_QUALITY_CHECK',
    title: '4. Arrival Assaying & Fair Average Quality (FAQ) Inspection',
    summary:
      'Centre quality inspectors test produce for moisture, foreign matter, and grain defects against DFPD/NAFED Uniform FAQ Specifications.',
    keyActions: Object.freeze([
      'Ensure produce is cleaned, winnowed, and sun-dried to prescribed FAQ moisture limits before arrival.',
      'Witness the calibrated moisture-meter reading and sample sieving in person.',
      'If moisture or foreign matter exceeds limits, exercise your right to clean/dry and re-present, or demand a written rejection memo stating exact parameter readings.',
    ]),
    commonPitfall:
      'Accepting verbal rejection or illegal cash/weight deductions ("katoti") instead of cleaning/drying or receiving an official written FAQ rejection slip.',
  }),
  Object.freeze({
    stageOrder: 5,
    id: 'WEIGHMENT_AND_RECEIPT_ISSUANCE',
    title: '5. Electronic Weighment, Bagging & Official Sale Receipt',
    summary:
      'Approved FAQ produce is weighed on a verified electronic scale, bagged in official bardana, and recorded with a printed procurement receipt.',
    keyActions: Object.freeze([
      'Verify tare weight and net weight on the electronic weighbridge display.',
      'Collect the signed/printed official receipt (J-Form, T-Slip, e-Uparjan Slip, P-PAS Vendor Receipt, or Truck Chit) BEFORE leaving the centre.',
      'Verify that the receipt correctly prints your name, farmer registration ID, crop, net quintals, MSP rate, and unique procurement/voucher reference number.',
    ]),
    commonPitfall:
      'Leaving the procurement centre with only a handwritten kachcha slip instead of a portal-generated official procurement receipt.',
  }),
  Object.freeze({
    stageOrder: 6,
    id: 'DBT_PAYMENT_AND_REFERENCE_FOLLOWUP',
    title: '6. DBT Settlement & Payment Reference Follow-Up',
    summary:
      'Procurement vouchers feed into State/Central DBT payment batches (PFMS/Treasury) for direct credit to your verified bank account.',
    keyActions: Object.freeze([
      'Track your Procurement Receipt / Voucher ID on the State Procurement Portal and PFMS (https://pfms.nic.in) using official reference lookup.',
      'Confirm with your bank branch that your account is active, KYC-compliant, within credit limits, and NPCI Aadhaar-mapped if DBT requires NPCI mapping.',
      'Escalate any payment stuck beyond state SLA (commonly 48–72 hours after lifting/billing acceptance) with your sale receipt reference.',
    ]),
    commonPitfall:
      'Silent payment failure caused by dormant accounts, post-merger IFSC mismatches, inactive NPCI mapper status, or un-uploaded centre billing vouchers.',
  }),
]);

export const QUALITY_CHECK_FAQ_NORMS = Object.freeze([
  Object.freeze({
    parameterId: 'moisture_content',
    parameterName: 'Moisture Content (%)',
    standardGuidance:
      'Common FAQ thresholds: Paddy <= 17%, Wheat <= 12%, Pulses <= 12%, Oilseeds <= 8%–9%, Cotton <= 8% (8%–12% with moisture adjustment).',
    farmerAction:
      'Sun-dry produce on clean tarpaulin before transport; insist on seeing the calibrated digital moisture meter reading on a representative sample.',
  }),
  Object.freeze({
    parameterId: 'foreign_matter',
    parameterName: 'Foreign Matter (Organic & Inorganic)',
    standardGuidance:
      'Covers dust, stones, chaff, straw, and weed seeds. High foreign matter fails FAQ or triggers cleaning requirement.',
    farmerAction:
      'Winnow/sieve produce at the farm or mandi cleaning unit before assaying rather than accepting arbitrary weight cuts.',
  }),
  Object.freeze({
    parameterId: 'damaged_discoloured',
    parameterName: 'Damaged, Discoloured & Sprouted Grains',
    standardGuidance:
      'Rain-soaked, heat-damaged, or discoloured kernels are capped strictly under DFPD/NAFED Uniform Specifications unless government issues temporary relaxation.',
    farmerAction:
      'Keep rain-affected lots separate from healthy dry lots; check state circulars for any seasonal FAQ relaxation notifications.',
  }),
  Object.freeze({
    parameterId: 'shrivelled_broken_weevilled',
    parameterName: 'Shrivelled, Immature, Broken & Weevilled Grains',
    standardGuidance:
      'Excessive shrivelled/immature grains or insect-weevilled stock can fail FAQ grade standards.',
    farmerAction:
      'Grade out shrivelled/broken screenings via proper mesh sieving prior to sampling.',
  }),
]);

export const QUALITY_REJECTION_SAFEGUARDS = Object.freeze([
  'Demand a printed/written FAQ Rejection Memo recording exact moisture % and defect percentages if your lot is turned down.',
  'Unauthorized cash cuts or extra grain deductions ("katoti" / "karda") above notified tare/cleaning rules are illegal — report immediately to the Mandi Secretary or District Food Officer.',
  'If excess moisture or dust is the only reason, you have the right to dry/clean the produce and re-submit under a re-scheduled slot.',
  'If you dispute an inspector grade decision, request sample re-testing by the Quality Control Supervisor / District Marketing Officer before removing your lot.',
]);

export const PAYMENT_DELAY_CAUSES_AND_REMEDIES = Object.freeze([
  Object.freeze({
    issueId: 'CENTRE_VOUCHER_NOT_UPLOADED',
    label: 'Sale Receipt Issued Physically, Not Reflected in Online Payment Queue',
    explanation:
      'Centre operator/PACS weighed the grain but has not finalized the billing/truck-chit entry on the state procurement portal.',
    nextStep:
      'Carry your physical J-Form / Purchase Receipt / Weighment Slip to the Centre In-Charge and Mandi/PACS Secretary to verify portal voucher sync and lot acceptance.',
  }),
  Object.freeze({
    issueId: 'NPCI_OR_AADHAAR_MAPPER_INACTIVE',
    label: 'NPCI Mapper Inactive or Bank Account De-seeded',
    explanation:
      'Many MSP DBT workflows route funds via Aadhaar Payment Bridge (APB) / NPCI mapper; inactive seeding causes PFMS rejection.',
    nextStep:
      'Visit your bank branch with passbook to check NPCI Aadhaar-mapping status (do not share account numbers/OTPs on unofficial apps) and request portal re-push once active.',
  }),
  Object.freeze({
    issueId: 'BANK_IFSC_OR_ACCOUNT_MISMATCH',
    label: 'Bank Merger IFSC Change, Dormant Account, or Name Mismatch',
    explanation:
      'Merged bank IFSC codes, frozen/KYC-pending accounts, or spelling differences between farmer registration and bank passbook reject NEFT/PFMS credits.',
    nextStep:
      'Complete bank KYC, obtain updated IFSC confirmation, and submit a bank-detail correction request at your Tehsil/Block Procurement Office or State Portal.',
  }),
  Object.freeze({
    issueId: 'BANK_TRANSACTION_CAP_OR_HOLD',
    label: 'Jan Dhan / Basic Account Credit Limit Exceeded',
    explanation:
      'Basic savings accounts with annual/monthly balance caps can bounce large MSP sale proceeds.',
    nextStep:
      'Ask your bank to upgrade the account with full KYC or update your active standard savings account on the official procurement portal.',
  }),
  Object.freeze({
    issueId: 'STATE_FUND_OR_MILLER_LIFTING_PENDING',
    label: 'Portal Shows Bill Approved / Awaiting Treasury or Agency Fund Release',
    explanation:
      'Bill is approved after weighment, but treasury/state agency tranche or FCI/DCP lifting reconciliation is in progress.',
    nextStep:
      'Note your Bill/Voucher Reference Number, monitor PFMS (https://pfms.nic.in) and State Portal payment tab, and escalate to District Food/Procurement Officer if delayed beyond state SLA.',
  }),
]);

export const PAYMENT_ESCALATION_LADDER = Object.freeze([
  Object.freeze({
    level: 1,
    authority: 'Procurement Centre In-Charge / PACS Secretary / Mandi Secretary',
    whenToApproach: 'Immediately if official sale receipt is missing, weight/FAQ entry is wrong, or voucher is not synced online.',
  }),
  Object.freeze({
    level: 2,
    authority: 'Block / Tehsil Marketing Inspector or District Procurement Agency (FCI / State Civil Supplies / Cooperative) Office',
    whenToApproach: 'If token re-allotment, FAQ dispute, or online bill generation remains stuck beyond 48 hours.',
  }),
  Object.freeze({
    level: 3,
    authority: 'District Food & Civil Supplies Officer (DFSO/DSO/CSO) or District Collector / Magistrate Grievance Cell',
    whenToApproach: 'If DBT/PFMS payment remains pending past state SLA or unauthorized deductions ("katoti") occurred.',
  }),
  Object.freeze({
    level: 4,
    authority: 'State Food & Procurement Helpline (1967 / State Toll-Free) & CPGRAMS (https://pgportal.gov.in)',
    whenToApproach: 'For formal written escalation with your Registration ID, Token Number, and Sale Receipt Reference.',
  }),
]);

export const FARMER_RECORD_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'land_ror_extract',
    category: 'LAND_AND_TENANCY',
    label: 'Latest Certified Land Record Extract (RoR / Jamabandi / Khatauni / 7/12 / RTC / Patta)',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Verify survey/khasra number, cultivated area, and owner name match your procurement registration.',
  }),
  Object.freeze({
    id: 'crop_sowing_verification',
    category: 'CROP_SOWING',
    label: 'Verified Crop Sowing Entry (Girdawari / e-Crop / Pik Pahani / Fasal Entry)',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Must show the notified MSP crop actually sown in the current Kharif/Rabi season.',
  }),
  Object.freeze({
    id: 'tenant_or_coowner_consent',
    category: 'LAND_AND_TENANCY',
    label: 'Registered Lease / Sharecropper Declaration or Joint-Khata Co-owner Consent (if applicable)',
    requiredFor: Object.freeze(['TENANT_OR_SHARECROPPER', 'JOINT_KHATA_FARMER']),
    mandatory: true,
    detail: 'Required wherever the cultivator is a tenant, sharecropper (Bargadar/Bataidar), or joint holder (subject to state rules).',
  }),
  Object.freeze({
    id: 'farmer_registration_acknowledgement',
    category: 'REGISTRATION_AND_TOKEN',
    label: 'Official Farmer Procurement Registration Slip / Farmer ID Printout',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Contains your state Farmer Registration ID and eligible maximum quintal quota.',
  }),
  Object.freeze({
    id: 'token_or_slot_pass',
    category: 'REGISTRATION_AND_TOKEN',
    label: 'Active Token / Slot Allotment Printout, App Pass, or Official SMS Reference',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Verify centre name, allotted arrival date, and permitted quantity before loading transport.',
  }),
  Object.freeze({
    id: 'bank_dbt_readiness_check',
    category: 'PAYMENT_READINESS',
    label: 'Bank Passbook Front Page & Bank-Confirmed Active KYC / NPCI Mapper Readiness',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Confirm active status and NPCI seeding at your bank branch; never enter account/IFSC/Aadhaar numbers into untrusted forms.',
  }),
  Object.freeze({
    id: 'weighment_and_faq_slip',
    category: 'SALE_RECEIPTS',
    label: 'Electronic Weighment Slip & FAQ Quality Check / Rejection Memo (at Centre)',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Collect at the mandi/PACS gate and assaying counter to verify net weight and moisture/quality readings.',
  }),
  Object.freeze({
    id: 'official_sale_receipt_jform',
    category: 'SALE_RECEIPTS',
    label: 'Official Procurement Sale Receipt (J-Form / Procurement Acknowledgement / Truck Chit) & Payment Reference ID',
    requiredFor: Object.freeze(['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER']),
    mandatory: true,
    detail: 'Essential legal proof of sale quantity, MSP rate, and voucher/UTR reference for PFMS or grievance follow-up.',
  }),
]);

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Strips prohibited PII fields and redacts inline sensitive identifiers.
 */
export function sanitizeFarmerProcurementInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Farmer procurement input must be a non-null object.');
  }

  const sanitized = {};
  const redactedFields = [];

  for (const [key, value] of Object.entries(input)) {
    const normalizedKey = key.toLowerCase();
    const isProhibited = PROHIBITED_PII_FIELDS.some((field) =>
      normalizedKey.includes(field.toLowerCase())
    );

    if (isProhibited) {
      redactedFields.push(key);
      continue;
    }

    if (typeof value === 'string') {
      let cleaned = value.trim();
      for (const pattern of INLINE_PII_PATTERNS) {
        cleaned = cleaned.replace(pattern.regex, '[REDACTED_PII]');
      }
      sanitized[key] = cleaned;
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
 * Evaluates verification freshness for official portal records (90-day freshness window).
 */
export function evaluatePortalVerificationFreshness(lastVerified, referenceDate = new Date()) {
  const verifiedMs = Date.parse(lastVerified);
  if (Number.isNaN(verifiedMs)) {
    return {
      fresh: false,
      ageDays: null,
      status: 'UNKNOWN',
    };
  }
  const ageDays = Math.max(
    0,
    Math.floor((referenceDate.getTime() - verifiedMs) / (1000 * 60 * 60 * 24))
  );
  return {
    fresh: ageDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS,
    ageDays,
    status: ageDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS ? 'FRESH' : 'STALE',
  };
}

function findStateProcurementRoute(stateCodeOrName = '') {
  const query = String(stateCodeOrName || '').trim().toLowerCase();
  if (!query) return null;

  return (
    STATE_PROCUREMENT_PORTALS.find(
      (entry) =>
        entry.stateCode.toLowerCase() === query ||
        entry.stateName.toLowerCase() === query ||
        entry.stateName.toLowerCase().includes(query)
    ) || null
  );
}

function findCropProfile(cropIdOrName = '') {
  const query = String(cropIdOrName || '').trim().toLowerCase();
  if (!query) return null;

  return (
    NOTIFIED_CROP_PROFILES.find(
      (crop) =>
        crop.cropId.toLowerCase() === query ||
        crop.cropName.toLowerCase() === query ||
        crop.aliases.some((alias) => alias.toLowerCase() === query || query.includes(alias.toLowerCase()))
    ) || null
  );
}

/**
 * Routes a farmer to state and crop-specific official MSP procurement sources.
 */
export function routeStateAndCropProcurement({
  stateCodeOrName = '',
  cropIdOrName = '',
  districtName = '',
  asOfDate = new Date(),
} = {}) {
  const stateRoute = findStateProcurementRoute(stateCodeOrName);
  const cropProfile = findCropProfile(cropIdOrName);
  const cleanDistrict = String(districtName || '').trim();

  return {
    stateMatched: Boolean(stateRoute),
    cropMatched: Boolean(cropProfile),
    districtName: cleanDistrict || null,
    stateRoute: stateRoute
      ? {
          ...stateRoute,
          verificationFreshness: evaluatePortalVerificationFreshness(
            stateRoute.lastVerified,
            asOfDate
          ),
        }
      : {
          fallbackMessage:
            'State-specific procurement portal not matched; verify active procurement notifications via DFPD, DA&FW, FCI, or Kisan Call Centre (1800-180-1551).',
          nationalPortals: OFFICIAL_NATIONAL_PROCUREMENT_SOURCES,
        },
    cropProfile: cropProfile || {
      cropId: 'unspecified',
      cropName: cropIdOrName ? String(cropIdOrName).trim() : 'General Notified MSP Crop',
      mspCovered: null,
      schemeType: 'VERIFY_NOTIFICATION',
      centralNodalAgency: 'Verify whether DFPD (Central Pool) or DA&FW (PSS / NAFED / NCCF) has notified this crop in your state.',
      officialSourceUrl: 'https://agricoop.gov.in',
      secondaryOfficialUrl: 'https://dfpd.gov.in',
      keyQualityNorms: 'Refer to DFPD / NAFED Uniform FAQ specifications for the specific notified crop.',
      procurementNote: 'Only the 22 mandated MSP crops are eligible for regular MSP procurement when notified.',
    },
    nationalSources: OFFICIAL_NATIONAL_PROCUREMENT_SOURCES,
  };
}

/**
 * Distinguishes MSP announcement from actual procurement eligibility and active centre operations.
 */
export function distinguishMspFromProcurementEligibility({
  cropIdOrName = 'paddy',
  stateCodeOrName = '',
  registrationCompleted = false,
  landAndCropVerified = false,
  centreNotifiedAndOperational = false,
  withinSanctionedWindowAndCap = false,
  faqQualityPassed = false,
} = {}) {
  const cropProfile = findCropProfile(cropIdOrName);
  const stateRoute = findStateProcurementRoute(stateCodeOrName);

  if (cropProfile && cropProfile.mspCovered === false) {
    return {
      cropName: cropProfile.cropName,
      mspCovered: false,
      mspAnnouncementStatus:
        cropProfile.cropId === 'sugarcane'
          ? 'GOVERNED_BY_FRP_NOT_MSP'
          : 'NOT_COVERED_UNDER_REGULAR_MSP',
      actualProcurementEligible: false,
      distinctionSummary: MSP_VS_PROCUREMENT_DISTINCTION,
      blockingReasons: [cropProfile.procurementNote],
      nextAction:
        cropProfile.cropId === 'sugarcane'
          ? 'Check State Cane Commissioner / Sugar Mill supply calendar and FRP/SAP payment rules.'
          : 'Check State Market Intervention Scheme (MIS) orders or APMC / e-NAM market auction channels.',
    };
  }

  const checks = [
    {
      id: 'registrationCompleted',
      label: 'Pre-season farmer registration on official State Procurement Portal / PACS',
      met: Boolean(registrationCompleted),
    },
    {
      id: 'landAndCropVerified',
      label: 'Land record & current-season crop sowing verification (Girdawari / e-Crop / Satbara)',
      met: Boolean(landAndCropVerified),
    },
    {
      id: 'centreNotifiedAndOperational',
      label: 'State notification of open procurement centre, dates, bardana & weighbridge operations',
      met: Boolean(centreNotifiedAndOperational),
    },
    {
      id: 'withinSanctionedWindowAndCap',
      label: 'Within active marketing window, allotted token/slot, and per-acre/PSS quantity cap',
      met: Boolean(withinSanctionedWindowAndCap),
    },
    {
      id: 'faqQualityPassed',
      label: 'Produce passes Fair Average Quality (FAQ) moisture & grain-defect norms at centre',
      met: Boolean(faqQualityPassed),
    },
  ];

  const unmetChecks = checks.filter((c) => !c.met);

  return {
    cropName: cropProfile ? cropProfile.cropName : String(cropIdOrName || 'Notified MSP Crop'),
    stateName: stateRoute ? stateRoute.stateName : stateCodeOrName || 'State notification required',
    mspCovered: true,
    mspAnnouncementStatus: 'CCEA_MSP_ANNOUNCED_BENCHMARK_ONLY',
    actualProcurementEligible: unmetChecks.length === 0,
    eligibilityReadiness:
      unmetChecks.length === 0
        ? 'ELIGIBLE_FOR_CENTRE_PROCUREMENT'
        : 'NOT_YET_ELIGIBLE_COMPLETE_OPERATIONAL_PREREQUISITES',
    distinctionSummary: MSP_VS_PROCUREMENT_DISTINCTION,
    checks,
    blockingReasons: unmetChecks.map((c) => c.label),
    nextAction:
      unmetChecks.length === 0
        ? 'Proceed on your allotted token date with original land/registration records and collect an official J-Form / procurement receipt after weighment.'
        : 'MSP announcement alone does not permit sale at MSP. Complete the unmet registration, land/sowing verification, centre slot, or FAQ drying/cleaning prerequisites first.',
  };
}

/**
 * Returns end-to-end official procurement process guidance across registration,
 * token/slot, quality checks, weighment receipts, and payment reference follow-up.
 */
export function getProcurementProcessGuide({
  stateCodeOrName = '',
  cropIdOrName = '',
  currentStageId = null,
} = {}) {
  const routing = routeStateAndCropProcurement({ stateCodeOrName, cropIdOrName });
  const activeStage = currentStageId
    ? PROCUREMENT_WORKFLOW_STAGES.find((stage) => stage.id === currentStageId) || null
    : null;

  return {
    routing,
    stages: PROCUREMENT_WORKFLOW_STAGES,
    activeStage,
    qualityCheckNorms: QUALITY_CHECK_FAQ_NORMS,
    qualityRejectionSafeguards: QUALITY_REJECTION_SAFEGUARDS,
    paymentDelayRemedies: PAYMENT_DELAY_CAUSES_AND_REMEDIES,
    paymentEscalationLadder: PAYMENT_ESCALATION_LADDER,
  };
}

/**
 * Explains Fair Average Quality (FAQ) checks and farmer safeguards for a crop or delay/rejection scenario.
 */
export function explainQualityCheckAndPaymentFollowup({
  cropIdOrName = 'paddy',
  paymentIssueId = null,
  stateCodeOrName = '',
} = {}) {
  const cropProfile = findCropProfile(cropIdOrName);
  const stateRoute = findStateProcurementRoute(stateCodeOrName);
  const matchedPaymentIssue = paymentIssueId
    ? PAYMENT_DELAY_CAUSES_AND_REMEDIES.find((item) => item.issueId === paymentIssueId) || null
    : null;

  return {
    cropName: cropProfile ? cropProfile.cropName : String(cropIdOrName || 'Notified Crop'),
    cropSpecificFaqSummary: cropProfile
      ? cropProfile.keyQualityNorms
      : 'Check DFPD / NAFED Uniform FAQ specifications for moisture, foreign matter, and grain-defect limits.',
    faqParameters: QUALITY_CHECK_FAQ_NORMS,
    farmerQualitySafeguards: QUALITY_REJECTION_SAFEGUARDS,
    matchedPaymentIssue,
    allPaymentDelayRemedies: PAYMENT_DELAY_CAUSES_AND_REMEDIES,
    escalationLadder: PAYMENT_ESCALATION_LADDER,
    stateFollowupPortal: stateRoute ? stateRoute.procurementPortalUrl : 'https://pfms.nic.in',
    statePaymentFollowupChannel: stateRoute
      ? stateRoute.paymentFollowupChannel
      : 'State Procurement Portal + PFMS (https://pfms.nic.in) + District Food & Civil Supplies Officer',
  };
}

/**
 * Builds an actionable farmer checklist for land/crop records and sale receipts.
 */
export function buildFarmerProcurementChecklist({
  stateCodeOrName = '',
  cropIdOrName = 'paddy',
  farmerCategory = 'OWNER_CULTIVATOR',
  availableItemIds = [],
} = {}) {
  const validCategories = ['OWNER_CULTIVATOR', 'JOINT_KHATA_FARMER', 'TENANT_OR_SHARECROPPER'];
  const normalizedCategory = validCategories.includes(farmerCategory)
    ? farmerCategory
    : 'OWNER_CULTIVATOR';

  const stateRoute = findStateProcurementRoute(stateCodeOrName);
  const cropProfile = findCropProfile(cropIdOrName);
  const availableSet = new Set(Array.isArray(availableItemIds) ? availableItemIds : []);

  const applicableItems = FARMER_RECORD_CHECKLIST_ITEMS.filter((item) =>
    item.requiredFor.includes(normalizedCategory)
  ).map((item) => ({
    ...item,
    status: availableSet.has(item.id) ? 'READY' : 'MISSING',
  }));

  const readyItems = applicableItems.filter((item) => item.status === 'READY');
  const missingItems = applicableItems.filter((item) => item.status === 'MISSING');
  const missingPreSaleItems = missingItems.filter((item) => item.category !== 'SALE_RECEIPTS');
  const missingSaleReceiptItems = missingItems.filter((item) => item.category === 'SALE_RECEIPTS');

  let readinessStatus = 'ALL_RECORDS_AND_RECEIPTS_TRACKED';
  if (missingPreSaleItems.length > 0) {
    readinessStatus = 'GATHER_PRE_SALE_LAND_CROP_OR_TOKEN_RECORDS';
  } else if (missingSaleReceiptItems.length > 0) {
    readinessStatus = 'PRE_SALE_READY_COLLECT_SALE_RECEIPTS_AT_CENTRE';
  }

  return {
    farmerCategory: normalizedCategory,
    stateName: stateRoute ? stateRoute.stateName : stateCodeOrName || 'All India (Check State Portal)',
    stateLandRecordTerm: stateRoute
      ? stateRoute.landRecordTerm
      : 'State RoR / Jamabandi / Khatauni / 7/12 & verified crop sowing entry',
    stateSaleReceiptTerm: stateRoute
      ? stateRoute.saleReceiptTerm
      : 'Official Procurement Receipt (J-Form / Purchase Slip / Acknowledgement Receipt)',
    cropName: cropProfile ? cropProfile.cropName : String(cropIdOrName || 'Notified MSP Crop'),
    readinessStatus,
    applicableItems,
    readyItemIds: readyItems.map((item) => item.id),
    missingItems,
    missingPreSaleItems,
    missingSaleReceiptItems,
    privacyRule: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Evaluates whether an authoritative live procurement feed is connected.
 * By default (or if feed metadata is unverified / non-government), live token
 * and payment data are explicitly marked UNAVAILABLE.
 */
export function getLiveStatusDisclaimer({
  stateCodeOrName = '',
  cropIdOrName = '',
  feedConnection = null,
} = {}) {
  const stateRoute = findStateProcurementRoute(stateCodeOrName);
  const cropProfile = findCropProfile(cropIdOrName);
  const officialCheckUrls = [
    ...(stateRoute ? [stateRoute.procurementPortalUrl] : []),
    'https://pfms.nic.in',
    ...(cropProfile ? [cropProfile.officialSourceUrl] : ['https://dfpd.gov.in']),
  ];

  const hasFeedObject =
    feedConnection && typeof feedConnection === 'object' && !Array.isArray(feedConnection);
  const hasValidGovSource =
    hasFeedObject &&
    typeof feedConnection.sourceUrl === 'string' &&
    /^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in/i.test(feedConnection.sourceUrl.trim());
  const hasValidTimestamp =
    hasFeedObject &&
    typeof feedConnection.fetchedAt === 'string' &&
    !Number.isNaN(Date.parse(feedConnection.fetchedAt));

  if (hasFeedObject && feedConnection.connected === true && hasValidGovSource && hasValidTimestamp) {
    return {
      liveDataAvailable: true,
      statusLabel: 'AUTHORITATIVE GOVERNMENT FEED CONNECTED',
      liveTokenStatus: feedConnection.tokenDataPresent ? 'CONNECTED_AUTHORITATIVE_FEED' : 'FEED_CONNECTED_NO_TOKEN_PAYLOAD',
      livePaymentStatus: feedConnection.paymentDataPresent ? 'CONNECTED_AUTHORITATIVE_FEED' : 'FEED_CONNECTED_NO_PAYMENT_PAYLOAD',
      authoritativeFeedUrl: feedConnection.sourceUrl.trim(),
      fetchedAt: feedConnection.fetchedAt,
      disclaimer:
        'Live data shown strictly from the connected authoritative government feed as of the stated timestamp.',
      officialCheckUrls,
    };
  }

  return {
    liveDataAvailable: false,
    statusLabel: LIVE_FEED_DISCLAIMER_LABEL,
    liveTokenStatus: 'UNAVAILABLE',
    livePaymentStatus: 'UNAVAILABLE',
    authoritativeFeedUrl: null,
    fetchedAt: null,
    disclaimer: LIVE_DATA_AVAILABILITY_POLICY,
    officialCheckUrls,
    rejectionReason:
      hasFeedObject && feedConnection.connected === true
        ? 'Provided feed connection failed authoritative *.gov.in / *.nic.in URL or ISO-8601 timestamp validation.'
        : 'No authoritative government token or payment feed is connected.',
  };
}

/**
 * Generates an XSS-escaped offline HTML preparation sheet for farmers visiting
 * an MSP procurement centre, PACS, Mandi office, or bank/PFMS helpdesk.
 */
export function buildMspProcurementPrepSheetHtml({
  stateCodeOrName = '',
  districtName = '',
  cropIdOrName = 'paddy',
  farmerCategory = 'OWNER_CULTIVATOR',
  availableItemIds = [],
  feedConnection = null,
} = {}) {
  const sanitized = sanitizeFarmerProcurementInput({
    stateCodeOrName,
    districtName,
    cropIdOrName,
  });

  const routing = routeStateAndCropProcurement({
    stateCodeOrName: sanitized.sanitized.stateCodeOrName,
    districtName: sanitized.sanitized.districtName,
    cropIdOrName: sanitized.sanitized.cropIdOrName,
  });
  const liveStatus = getLiveStatusDisclaimer({
    stateCodeOrName: sanitized.sanitized.stateCodeOrName,
    cropIdOrName: sanitized.sanitized.cropIdOrName,
    feedConnection,
  });
  const checklist = buildFarmerProcurementChecklist({
    stateCodeOrName: sanitized.sanitized.stateCodeOrName,
    cropIdOrName: sanitized.sanitized.cropIdOrName,
    farmerCategory,
    availableItemIds,
  });

  const locationLabel = routing.stateMatched
    ? `${routing.stateRoute.stateName}${routing.districtName ? ` (${routing.districtName})` : ''}`
    : `India${routing.districtName ? ` (${routing.districtName})` : ''} — Check State Procurement Portal`;

  const stageItemsHtml = PROCUREMENT_WORKFLOW_STAGES.map(
    (stage) => `<li><strong>${escapeHtml(stage.title)}:</strong> ${escapeHtml(stage.summary)}</li>`
  ).join('');

  const checklistHtml = checklist.applicableItems
    .map(
      (item) =>
        `<li>[${escapeHtml(item.status)}] <strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(
          item.detail
        )}</li>`
    )
    .join('');

  const portalHtml = routing.stateMatched
    ? `<p><strong>Nodal Department:</strong> ${escapeHtml(routing.stateRoute.nodalDepartment)}</p>
       <p><strong>State Procurement Portal:</strong> ${escapeHtml(routing.stateRoute.procurementPortalUrl)}</p>
       <p><strong>Land Record Term:</strong> ${escapeHtml(routing.stateRoute.landRecordTerm)}</p>
       <p><strong>Sale Receipt Term:</strong> ${escapeHtml(routing.stateRoute.saleReceiptTerm)}</p>
       <p><strong>Helpline:</strong> ${escapeHtml(routing.stateRoute.helpline)}</p>`
    : `<p><strong>DFPD Portal:</strong> https://dfpd.gov.in | <strong>FCI:</strong> https://fci.gov.in | <strong>DA&amp;FW (PSS):</strong> https://agricoop.gov.in</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>MSP Procurement Centre Token &amp; Payment Guide (#3352)</title>
</head>
<body>
  <main>
    <h1>MSP Procurement Centre Token &amp; Payment Preparation Sheet</h1>
    <p><strong>Live Feed Status:</strong> ${escapeHtml(liveStatus.statusLabel)}</p>
    <p><strong>Live Data Notice:</strong> ${escapeHtml(liveStatus.disclaimer)}</p>
    <p><strong>Location:</strong> ${escapeHtml(locationLabel)}</p>
    <p><strong>Crop:</strong> ${escapeHtml(routing.cropProfile.cropName)} (${escapeHtml(routing.cropProfile.schemeType)})</p>
    <p><strong>MSP vs. Procurement Rule:</strong> ${escapeHtml(MSP_VS_PROCUREMENT_DISTINCTION.headline)}</p>
    <p><strong>Privacy Rule:</strong> ${escapeHtml(NO_CREDENTIALS_POLICY)}</p>
    <section>
      <h2>State &amp; Crop Official Procurement Sources</h2>
      ${portalHtml}
      <p><strong>Crop Agency:</strong> ${escapeHtml(routing.cropProfile.centralNodalAgency)}</p>
      <p><strong>Official Crop Portal:</strong> ${escapeHtml(routing.cropProfile.officialSourceUrl)}</p>
      <p><strong>PFMS DBT Reference Portal:</strong> https://pfms.nic.in</p>
    </section>
    <section>
      <h2>Official 6-Stage Procurement Process</h2>
      <ol>${stageItemsHtml}</ol>
    </section>
    <section>
      <h2>Farmer Land, Crop Record &amp; Sale Receipt Checklist</h2>
      <ul>${checklistHtml}</ul>
    </section>
  </main>
</body>
</html>`;
}

/**
 * Convenience aggregator returning the complete Issue #3352 MSP Procurement Guide payload.
 */
export function getMspProcurementGuide({
  stateCodeOrName = '',
  districtName = '',
  cropIdOrName = 'paddy',
  farmerCategory = 'OWNER_CULTIVATOR',
  availableItemIds = [],
  currentStageId = null,
  paymentIssueId = null,
  eligibilityInputs = {},
  feedConnection = null,
  asOfDate = new Date(),
} = {}) {
  const sanitizedInput = sanitizeFarmerProcurementInput({
    stateCodeOrName,
    districtName,
    cropIdOrName,
  });

  const cleanState = sanitizedInput.sanitized.stateCodeOrName;
  const cleanDistrict = sanitizedInput.sanitized.districtName;
  const cleanCrop = sanitizedInput.sanitized.cropIdOrName;

  const liveStatus = getLiveStatusDisclaimer({
    stateCodeOrName: cleanState,
    cropIdOrName: cleanCrop,
    feedConnection,
  });

  const stateAndCropRouting = routeStateAndCropProcurement({
    stateCodeOrName: cleanState,
    districtName: cleanDistrict,
    cropIdOrName: cleanCrop,
    asOfDate,
  });

  const mspVsProcurementDistinction = distinguishMspFromProcurementEligibility({
    cropIdOrName: cleanCrop,
    stateCodeOrName: cleanState,
    ...eligibilityInputs,
  });

  const processGuide = getProcurementProcessGuide({
    stateCodeOrName: cleanState,
    cropIdOrName: cleanCrop,
    currentStageId,
  });

  const qualityAndPaymentFollowup = explainQualityCheckAndPaymentFollowup({
    cropIdOrName: cleanCrop,
    paymentIssueId,
    stateCodeOrName: cleanState,
  });

  const farmerChecklist = buildFarmerProcurementChecklist({
    stateCodeOrName: cleanState,
    cropIdOrName: cleanCrop,
    farmerCategory,
    availableItemIds,
  });

  return {
    metadata: ISSUE_3352_METADATA,
    liveStatus,
    liveDataPolicy: LIVE_DATA_AVAILABILITY_POLICY,
    privacyPolicy: NO_CREDENTIALS_POLICY,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
    redactedCount: sanitizedInput.redactedCount,
    stateAndCropRouting,
    mspVsProcurementDistinction,
    processGuide,
    qualityAndPaymentFollowup,
    farmerChecklist,
  };
}
