/**
 * issue3358AgriElectricityPumpTariffService.js
 *
 * Issue #3358: Agricultural Electricity Connection and Pump-Set Tariff Rights Explainer.
 *
 * Helps Indian farmers understand:
 *   1. State DISCOM & SERC agricultural tariff order routing with effective dates.
 *   2. Agricultural electricity connection application stages, statuses & timelines.
 *   3. Pump-set tariff categories and category-specific land/water/pump documents.
 *   4. Agricultural meter issues (burnt, stolen, stopped, unmetered-to-metered, DT/feeder).
 *   5. Official disconnection, subsidy-delay, Section 126/135 inspection, and DT safeguards,
 *      with direct links to the State Electricity Regulatory Commission (SERC), Consumer
 *      Grievance Redressal Forum (CGRF), and Electricity Ombudsman.
 *
 * Scope Boundary (Non-Duplication Guarantee):
 *   - Does NOT duplicate generic kWh bill spike / bill anomaly detection or generic urban/domestic
 *     Rule 11 SoP & Section 56(1) calculators (handled in electricityConsumerService.js).
 *   - Does NOT duplicate general property-sale/inheritance consumer-name transfer workflows
 *     (handled in electricityConnectionTransferService.js).
 *   - Never requests, accepts, or stores Aadhaar, PAN, bank/UPI credentials, OTPs, or DISCOM
 *     portal passwords.
 */

export const ISSUE_3358_METADATA = Object.freeze({
  issueNumber: 3358,
  title: 'Agricultural Electricity Connection and Pump-Set Tariff Rights Explainer',
  jurisdiction: 'India (State DISCOMs & SERCs under Electricity Act, 2003)',
  governingFramework:
    'Electricity Act, 2003 (Sections 42(5), 42(6), 43, 56(1), 126, 127, 135, 142), Electricity (Rights of Consumers) Rules, 2020, CEA Metering Regulations & State SERC Tariff Orders / Supply Codes',
  lastVerified: '2026-12-17',
  doesNotDuplicateBillAnomalyDetection: true,
  doesNotDuplicateGeneralConsumerRights: true,
  requestsLoginCredentials: false,
  asksForAadhaarOrPan: false,
  asksForBankCredentials: false,
  storesCredentials: false,
});

export const MAX_TARIFF_ORDER_AGE_DAYS = 365;
export const MAX_SOURCE_VERIFICATION_AGE_DAYS = 90;

export const SCOPE_BOUNDARY_NOTE = Object.freeze({
  summary:
    'This module covers agricultural electricity connections, pump-set tariff orders, farm/water-source documentation, agricultural pump-shed meter issues, and farmer-specific disconnection/inspection safeguards.',
  excludedWithoutDuplication: Object.freeze([
    Object.freeze({
      topic: 'General kWh Bill Spike / Anomaly Detection',
      handledIn: 'electricityConsumerService.js (diagnoseDefectiveMeterAndBilling)',
      reason: 'Avoids duplicating domestic/commercial unit-spike anomaly calculators.',
    }),
    Object.freeze({
      topic: 'General Consumer Rule 11 Outage SoP & Generic Disconnection Calculator',
      handledIn: 'electricityConsumerService.js (ElectricityConsumerWorkspace)',
      reason: 'Avoids duplicating general electricity consumer rights calculators.',
    }),
    Object.freeze({
      topic: 'General Consumer Name Transfer / Load Change Workflow',
      handledIn: 'electricityConnectionTransferService.js',
      reason: 'Avoids duplicating standard property-purchase/inheritance connection transfer guides.',
    }),
  ]),
});

export const NO_CREDENTIALS_POLICY =
  'ZERO-CREDENTIAL PRIVACY RULE: Never share or enter full Aadhaar numbers, PAN, bank account numbers, IFSC codes, UPI PINs, OTPs, or DISCOM portal passwords here. Submit applications and payments only on your official state DISCOM portal or sub-divisional counter.';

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

export const OFFICIAL_NATIONAL_AGRI_POWER_SOURCES = Object.freeze([
  Object.freeze({
    id: 'ministry-of-power',
    title: 'Ministry of Power — Electricity (Rights of Consumers) Rules & National Portal',
    authority: 'Ministry of Power, Government of India',
    url: 'https://powermin.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cea-metering-standards',
    title: 'Central Electricity Authority (CEA) — Metering & Safety Regulations',
    authority: 'Central Electricity Authority, Government of India',
    url: 'https://cea.nic.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'forum-of-regulators',
    title: 'Forum of Regulators (SERC / CGRF / Ombudsman Directory)',
    authority: 'Forum of Regulators (CERC & SERCs)',
    url: 'https://forumofregulators.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'pm-kusum-mnre',
    title: 'PM-KUSUM Portal (Solar Agricultural Pumps & Feeder Solarization)',
    authority: 'Ministry of New and Renewable Energy (MNRE), Government of India',
    url: 'https://pmkusum.mnre.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-grievance',
    title: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Government of India',
    url: 'https://pgportal.gov.in',
    lastVerified: '2026-12-17',
  }),
]);

export const STATE_DISCOM_AGRICULTURAL_ROUTES = Object.freeze([
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    discoms: Object.freeze([
      Object.freeze({
        id: 'MSEDCL',
        name: 'Maharashtra State Electricity Distribution Co. Ltd. (MSEDCL / Mahavitaran)',
        portalUrl: 'https://www.mahadiscom.in',
        agriPortalNote: 'Mahavitaran Krishi Pump / New Connection & Consumer Portal',
        helpline: '1912 / 19120 / 1800-212-3435',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'MERC',
      fullName: 'Maharashtra Electricity Regulatory Commission',
      url: 'https://www.merc.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'MERC Multi-Year Tariff (MYT) Order — MSEDCL Agricultural Categories (LT-IV / HT-V)',
      orderReference: 'MERC Case No. 226 of 2022 (True-Up & MYT Schedule)',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LT-IV(A) Agriculture — Unmetered Pump Sets (HP-slab)',
        'LT-IV(B) Agriculture — Metered Pump Sets',
        'LT-IV(C) Agriculture — Others (Nursery, Polyhouse, Poultry, Aquaculture)',
        'HT-V(A)/(B) Agriculture — High-Tension Lift Irrigation & Societies',
        'Solarized Agricultural Feeder (MSKVY 2.0 / PM-KUSUM Component C)',
      ]),
      subsidyMechanism:
        'State agricultural tariff subsidy & Mukhyamantri Baliraja Mofat Vij Yojana (eligible pumps up to 7.5 HP) routed via DISCOM billing credit.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'MSEDCL Zone-wise Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Electricity Ombudsman, Mumbai / Nagpur (MERC)',
      portalUrl: 'https://www.merc.gov.in',
      escalationTimeline: 'DISCOM IGRC (30 days) -> CGRF (60 days) -> Electricity Ombudsman (30 days from CGRF order).',
    }),
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    discoms: Object.freeze([
      Object.freeze({
        id: 'MVVNL',
        name: 'Madhyanchal Vidyut Vitaran Nigam Ltd. (UPPCL)',
        portalUrl: 'https://www.uppcl.org',
        agriPortalNote: 'UPPCL Jhatpat / Nivesh Mitra Private Tube Well (PTW) Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'PVVNL',
        name: 'Pashchimanchal Vidyut Vitaran Nigam Ltd. (UPPCL)',
        portalUrl: 'https://pvvnl.org',
        agriPortalNote: 'PVVNL PTW & Kisan Samman Billing Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'PUVVNL',
        name: 'Purvanchal Vidyut Vitaran Nigam Ltd. (UPPCL)',
        portalUrl: 'https://www.puvvnl.up.gov.in',
        agriPortalNote: 'PuVVNL Agricultural PTW Connection Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'DVVNL',
        name: 'Dakshinanchal Vidyut Vitaran Nigam Ltd. (UPPCL)',
        portalUrl: 'https://www.dvvnl.org',
        agriPortalNote: 'DVVNL Agricultural PTW Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'UPERC',
      fullName: 'Uttar Pradesh Electricity Regulatory Commission',
      url: 'https://www.uperc.org',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'UPERC Retail Tariff Order — LMV-5 (Private Tube Wells / Pumping Sets) & HV-1/HV-2',
      orderReference: 'UPERC Tariff Order FY 2024-25 (Petition No. 2075/2024)',
      effectiveFrom: '2024-10-16',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LMV-5(a) Rural Schedule — Private Tube Wells / Pumping Sets (Metered & Unmetered)',
        'LMV-5(b) Urban Schedule — Private Tube Wells / Pumping Sets (Metered)',
        'HV-2 State Tube Wells & World Bank / Lift Irrigation Canals',
      ]),
      subsidyMechanism:
        'UP Farmers Free Electricity Scheme for metered Private Tube Wells (subject to UPPCL registration & KYC/meter compliance) credited by State Govt.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'Vidyut Upbhokta Shikayat Nivaran Forum (CGRF — DISCOM HQ / District Circle)',
      ombudsmanName: 'Electricity Ombudsman, Lucknow (UPERC)',
      portalUrl: 'https://www.uperc.org',
      escalationTimeline: 'JE/SDO -> EE (EDD) -> CGRF (Section 42(5)) -> Electricity Ombudsman, UPERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    discoms: Object.freeze([
      Object.freeze({
        id: 'PSPCL',
        name: 'Punjab State Power Corporation Limited (PSPCL)',
        portalUrl: 'https://www.pspcl.in',
        agriPortalNote: 'PSPCL AP (Agricultural Pumping) New Connection & Load Enhancement',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'PSERC',
      fullName: 'Punjab State Electricity Regulatory Commission',
      url: 'https://pserc.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'PSERC Tariff Order — Schedule AP (Agricultural Pumping Supply)',
      orderReference: 'PSERC Tariff Order FY 2024-25 (Petition No. 67 of 2023)',
      effectiveFrom: '2024-06-16',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'AP — Agricultural Pumping Supply (Tube Wells / Borewells)',
        'AP High-Tech / Protected Cultivation (Polyhouse / Greenhouses)',
        'AP Solar / KUSUM Grid-Connected Pump Sets',
      ]),
      subsidyMechanism:
        '100% State Government tariff subsidy paid directly to PSPCL for eligible AP consumers as per PSERC determined AP tariff.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'PSPCL Consumer Grievances Redressal Forum (Patiala / Zonal)',
      ombudsmanName: 'Ombudsman Electricity, Punjab (PSERC, Mohali)',
      portalUrl: 'https://pserc.gov.in',
      escalationTimeline: 'SDO (DS) -> Sr. XEN -> CGRF PSPCL -> Ombudsman Electricity Punjab.',
    }),
  }),
  Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    discoms: Object.freeze([
      Object.freeze({
        id: 'MPMKVVCL',
        name: 'MP Madhya Kshetra Vidyut Vitaran Co. Ltd. (Bhopal / Gwalior)',
        portalUrl: 'https://portal.mpcz.in',
        agriPortalNote: 'MPMKVVCL Saral Sanyojan & Krishi Pump Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'MPPKVVCL',
        name: 'MP Paschim Kshetra Vidyut Vitaran Co. Ltd. (Indore / Ujjain)',
        portalUrl: 'https://www.mpwz.co.in',
        agriPortalNote: 'MPWZ Urjas Agricultural Connection Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'MPPoKVVCL',
        name: 'MP Poorv Kshetra Vidyut Vitaran Co. Ltd. (Jabalpur / Rewa / Sagar)',
        portalUrl: 'https://www.mpez.co.in',
        agriPortalNote: 'MPEZ Agricultural Pump & Temporary Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'MPERC',
      fullName: 'Madhya Pradesh Electricity Regulatory Commission',
      url: 'https://mperc.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'MPERC Retail Supply Tariff Order — LV-5 (Agriculture & Allied) & HV-5 (Irrigation)',
      orderReference: 'MPERC Retail Supply Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LV-5.1 Permanent Agricultural Pump (Metered)',
        'LV-5.2 Flat-Rate Agricultural Pump (Subsidized up to 10 HP)',
        'LV-5.3 Seasonal / Temporary Agricultural Pump Connection',
        'LV-5.4 Allied Agricultural Activities (Dairy / Hatchery / Fisheries)',
        'HV-5 Public / Group Lift Irrigation & Water Works',
      ]),
      subsidyMechanism:
        'Atal Krishi Jyoti Yojana state subsidy caps annual flat/metered farmer share up to 10 HP permanent pumps; separate seasonal rates apply for temporary pumps.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'DISCOM-level Electricity Consumer Grievance Redressal Forum (Bhopal / Indore / Jabalpur)',
      ombudsmanName: 'Electricity Ombudsman, MPERC (Bhopal)',
      portalUrl: 'https://mperc.in',
      escalationTimeline: 'OIC/JE -> DGM -> CGRF (45 days) -> Electricity Ombudsman MPERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    discoms: Object.freeze([
      Object.freeze({
        id: 'TNPDCL',
        name: 'Tamil Nadu Power Distribution Corporation Ltd. (TNPDCL, formerly TANGEDCO)',
        portalUrl: 'https://www.tangedco.org',
        agriPortalNote: 'TNPDCL Agricultural Service Connection (Normal / Tatkal / Self-Financing)',
        helpline: '1912 / 94987 94987',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'TNERC',
      fullName: 'Tamil Nadu Electricity Regulatory Commission',
      url: 'https://www.tnerc.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'TNERC Tariff Order — LT Tariff IV (Agriculture) & HT Lift Irrigation',
      orderReference: 'TNERC Tariff Revision Order (Effective July 2024)',
      effectiveFrom: '2024-07-01',
      effectiveTo: '2025-06-30',
      tariffCategories: Object.freeze([
        'LT Tariff IV — Normal / Free Agricultural Supply (Priority Seniority Queue)',
        'LT Tariff IV — Tatkal / Fast-Track Agricultural Connection Scheme',
        'LT Tariff IV — Self-Financing Scheme (SFS) Agricultural Pump',
        'HT Tariff I-B — Lift Irrigation Societies',
      ]),
      subsidyMechanism:
        'State Government provides 100% tariff subsidy for eligible LT-IV agricultural consumers; capacitor and earth-leakage compliance remain mandatory.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'Circle-level Consumer Grievance Redressal Forum (CGRF — TNPDCL)',
      ombudsmanName: 'Tamil Nadu Electricity Ombudsman (TNERC, Chennai)',
      portalUrl: 'https://www.tnerc.gov.in',
      escalationTimeline: 'AE/AEE -> Executive Engineer (O&M) -> Circle CGRF -> Electricity Ombudsman TNERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    discoms: Object.freeze([
      Object.freeze({
        id: 'BESCOM',
        name: 'Bangalore Electricity Supply Company Ltd. (BESCOM)',
        portalUrl: 'https://bescom.karnataka.gov.in',
        agriPortalNote: 'BESCOM IP Set (Irrigation Pump) Online Registration',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'HESCOM',
        name: 'Hubli Electricity Supply Company Ltd. (HESCOM)',
        portalUrl: 'https://hescom.karnataka.gov.in',
        agriPortalNote: 'HESCOM IP Set & Feeder Segregation Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'MESCOM',
        name: 'Mangalore Electricity Supply Company Ltd. (MESCOM)',
        portalUrl: 'https://mescom.karnataka.gov.in',
        agriPortalNote: 'MESCOM Irrigation Pump Set Services',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'GESCOM',
        name: 'Gulbarga Electricity Supply Company Ltd. (GESCOM)',
        portalUrl: 'https://gescom.karnataka.gov.in',
        agriPortalNote: 'GESCOM IP Set Registration',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'CESCOM',
        name: 'Chamundeshwari Electricity Supply Corporation Ltd. (CESC Mysuru)',
        portalUrl: 'https://cescmysore.karnataka.gov.in',
        agriPortalNote: 'CESC IP Set Registration',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'KERC',
      fullName: 'Karnataka Electricity Regulatory Commission',
      url: 'https://kerc.karnataka.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'KERC Tariff Order — LT-4(a)/(b) Irrigation Pump Sets & HT-3 Lift Irrigation',
      orderReference: 'KERC Retail Supply Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LT-4(a) Irrigation Pump Sets up to & inclusive of 10 HP',
        'LT-4(b) Irrigation Pump Sets above 10 HP',
        'LT-4(c) Private Horticultural Nurseries, Coffee/Tea/Rubber Estates',
        'HT-3(a)/(b) Lift Irrigation & Government Agricultural Schemes',
      ]),
      subsidyMechanism:
        'State Government subsidizes LT-4(a) IP sets up to 10 HP; infrastructure/transformer regularization governed by KERC Akrama-Sakrama / Tatkal IP guidelines.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'ESCOM Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Electricity Ombudsman, Karnataka (KERC, Bengaluru)',
      portalUrl: 'https://kerc.karnataka.gov.in',
      escalationTimeline: 'AEE (O&M) -> EE -> ESCOM CGRF -> Electricity Ombudsman KERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    discoms: Object.freeze([
      Object.freeze({
        id: 'PGVCL',
        name: 'Paschim Gujarat Vij Company Ltd. (PGVCL)',
        portalUrl: 'https://www.pgvcl.com',
        agriPortalNote: 'PGVCL Kisan / Agricultural Connection Portal',
        helpline: '19122',
      }),
      Object.freeze({
        id: 'DGVCL',
        name: 'Dakshin Gujarat Vij Company Ltd. (DGVCL)',
        portalUrl: 'https://www.dgvcl.com',
        agriPortalNote: 'DGVCL Agricultural Service Portal',
        helpline: '19123',
      }),
      Object.freeze({
        id: 'MGVCL',
        name: 'Madhya Gujarat Vij Company Ltd. (MGVCL)',
        portalUrl: 'https://www.mgvcl.com',
        agriPortalNote: 'MGVCL Agricultural Service Portal',
        helpline: '19124',
      }),
      Object.freeze({
        id: 'UGVCL',
        name: 'Uttar Gujarat Vij Company Ltd. (UGVCL)',
        portalUrl: 'https://www.ugvcl.com',
        agriPortalNote: 'UGVCL Agricultural Service Portal',
        helpline: '19121',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'GERC',
      fullName: 'Gujarat Electricity Regulatory Commission',
      url: 'https://www.gercin.org',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'GERC Tariff Order — Rate AGP (Agricultural) & HTP Lift Irrigation',
      orderReference: 'GERC Multi-Year Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'AGP — Metered Agricultural Pump Set (Fixed HP + Energy Charge)',
        'AGP — HP-Based / Tatkal / Dark-Zone Micro-Irrigation Linked',
        'SKY (Suryashakti Kisan Yojana) — Solarized Agricultural Feeder Category',
        'HTP — Lift Irrigation & Cooperative Water Users',
      ]),
      subsidyMechanism:
        'State agricultural subsidy + Kisan Suryodaya Yojana daytime 3-phase agricultural feeder schedule; solar surplus feed-in under SKY / PM-KUSUM.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'DISCOM Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Electricity Ombudsman, Gujarat (GERC, Ahmedabad)',
      portalUrl: 'https://www.gercin.org',
      escalationTimeline: 'DE (Sub-Division) -> EE (Division) -> DISCOM CGRF -> Electricity Ombudsman Gujarat.',
    }),
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    discoms: Object.freeze([
      Object.freeze({
        id: 'JVVNL',
        name: 'Jaipur Vidyut Vitran Nigam Ltd. (JVVNL)',
        portalUrl: 'https://energy.rajasthan.gov.in/jvvnl',
        agriPortalNote: 'JVVNL Krishi Vidyut Connection & Priority Queue',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'AVVNL',
        name: 'Ajmer Vidyut Vitran Nigam Ltd. (AVVNL)',
        portalUrl: 'https://energy.rajasthan.gov.in/avvnl',
        agriPortalNote: 'AVVNL Agricultural Connection Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'JdVVNL',
        name: 'Jodhpur Vidyut Vitran Nigam Ltd. (JdVVNL)',
        portalUrl: 'https://energy.rajasthan.gov.in/jdvvnl',
        agriPortalNote: 'JdVVNL Agricultural Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'RERC',
      fullName: 'Rajasthan Electricity Regulatory Commission',
      url: 'https://rerc.rajasthan.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'RERC Tariff Order — Agriculture Metered (AG-Metered) & Flat Rate',
      orderReference: 'RERC Retail Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'Agriculture Metered — General / Drip-Sprinkler Priority',
        'Agriculture Flat Rate (Legacy Unmetered HP Category)',
        'PM-KUSUM Component-A/C Solarized Agricultural Pump Feeder',
      ]),
      subsidyMechanism:
        'Mukhyamantri Kisan Mitra Urja Yojana / free agricultural units up to notified monthly threshold credited directly on metered agricultural bills.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'DISCOM Circle / Corporate CGRF',
      ombudsmanName: 'Electricity Ombudsman, Rajasthan (RERC, Jaipur)',
      portalUrl: 'https://rerc.rajasthan.gov.in',
      escalationTimeline: 'AEN -> XEN -> Circle CGRF -> Corporate CGRF -> Electricity Ombudsman RERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    discoms: Object.freeze([
      Object.freeze({
        id: 'APSPDCL',
        name: 'Southern Power Distribution Company of A.P. Ltd. (APSPDCL)',
        portalUrl: 'https://www.apspdcl.in',
        agriPortalNote: 'APSPDCL Free Agricultural Service & Smart Metering Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'APEPDCL',
        name: 'Eastern Power Distribution Company of A.P. Ltd. (APEPDCL)',
        portalUrl: 'https://www.apeasternpower.com',
        agriPortalNote: 'APEPDCL Agricultural Pump Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'APERC',
      fullName: 'Andhra Pradesh Electricity Regulatory Commission',
      url: 'https://aperc.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'APERC Retail Supply Tariff Order — LT Category V(A)/(B) Agriculture & HT Category V',
      orderReference: 'APERC Retail Supply Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LT Category V(A) — Agriculture (Subsidized / Free Power with Mandatory Smart Meter)',
        'LT Category V(B) — Corporate / Commercial Farmers & Allied Units',
        'HT Category V — Lift Irrigation & Cooperative Societies',
      ]),
      subsidyMechanism:
        '9-hour daytime free agricultural power subsidy settled through farmer DBT / DISCOM subsidy accounting per APERC order.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'APSPDCL / APEPDCL Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Vidyut Ombudsman, Andhra Pradesh (APERC, Vijayawada)',
      portalUrl: 'https://aperc.gov.in',
      escalationTimeline: 'ADE -> DE -> DISCOM CGRF -> Vidyut Ombudsman APERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'TG',
    stateName: 'Telangana',
    discoms: Object.freeze([
      Object.freeze({
        id: 'TGSPDCL',
        name: 'Telangana State Southern Power Distribution Company Ltd. (TGSPDCL)',
        portalUrl: 'https://www.tssouthernpower.com',
        agriPortalNote: 'TGSPDCL Agricultural Connection & Meeseva Service Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'TGNPDCL',
        name: 'Telangana State Northern Power Distribution Company Ltd. (TGNPDCL)',
        portalUrl: 'https://www.tsnpdcl.in',
        agriPortalNote: 'TGNPDCL Agricultural Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'TGERC',
      fullName: 'Telangana Electricity Regulatory Commission',
      url: 'https://tgerc.telangana.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'TGERC Retail Supply Tariff Order — LT-V(A)/(B) Agriculture & HT-IV Lift Irrigation',
      orderReference: 'TGERC Retail Supply Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'LT-V(A) — Agriculture (Free Power to Eligible Farm Pump Sets)',
        'LT-V(B) — Horticulture / Nurseries / Pisciculture / Allied',
        'HT-IV(A) — Lift Irrigation Schemes',
      ]),
      subsidyMechanism:
        'State Government pays full cross-subsidy / agricultural tariff subsidy to TGSPDCL/TGNPDCL for LT-V(A) connections.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'TGSPDCL / TGNPDCL Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Vidyut Ombudsman, Telangana (TGERC, Hyderabad)',
      portalUrl: 'https://tgerc.telangana.gov.in',
      escalationTimeline: 'ADE -> DE -> CGRF -> Vidyut Ombudsman TGERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'HR',
    stateName: 'Haryana',
    discoms: Object.freeze([
      Object.freeze({
        id: 'UHBVN',
        name: 'Uttar Haryana Bijli Vitran Nigam (UHBVN)',
        portalUrl: 'https://www.uhbvn.org.in',
        agriPortalNote: 'UHBVN AP Tube Well Connection & Solar Scheme Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'DHBVN',
        name: 'Dakshin Haryana Bijli Vitran Nigam (DHBVN)',
        portalUrl: 'https://www.dhbvn.org.in',
        agriPortalNote: 'DHBVN AP Tube Well Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'HERC',
      fullName: 'Haryana Electricity Regulatory Commission',
      url: 'https://herc.gov.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'HERC Tariff Order — Agriculture Power (AP) Supply (Metered & Flat BHP)',
      orderReference: 'HERC ARR & Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'AP — Metered Agricultural Tube Well Supply',
        'AP — Flat-Rate BHP Agricultural Supply',
        'AP — Micro-Irrigation / Solar Pump Linked Category',
      ]),
      subsidyMechanism:
        'Heavily subsidized per-unit / per-BHP AP rate under State subsidy; mandatory 3-star/BEE energy-efficient pump & capacitor compliance for new release.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'UHBVN / DHBVN Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Electricity Ombudsman, Haryana (HERC, Panchkula)',
      portalUrl: 'https://herc.gov.in',
      escalationTimeline: 'SDO (OP) -> XEN (OP) -> CGRF -> Electricity Ombudsman HERC.',
    }),
  }),
  Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    discoms: Object.freeze([
      Object.freeze({
        id: 'NBPDCL',
        name: 'North Bihar Power Distribution Company Ltd. (NBPDCL)',
        portalUrl: 'https://www.nbpdcl.co.in',
        agriPortalNote: 'NBPDCL Mukhyamantri Krishi Vidyut Sambandh Yojana Portal',
        helpline: '1912',
      }),
      Object.freeze({
        id: 'SBPDCL',
        name: 'South Bihar Power Distribution Company Ltd. (SBPDCL)',
        portalUrl: 'https://www.sbpdcl.co.in',
        agriPortalNote: 'SBPDCL Suvidha App & Krishi Connection Portal',
        helpline: '1912',
      }),
    ]),
    regulator: Object.freeze({
      shortName: 'BERC',
      fullName: 'Bihar Electricity Regulatory Commission',
      url: 'https://berc.co.in',
    }),
    tariffOrder: Object.freeze({
      orderTitle: 'BERC Tariff Order — Irrigation & Agriculture Service (IAS-I & IAS-II)',
      orderReference: 'BERC Tariff Order FY 2024-25',
      effectiveFrom: '2024-04-01',
      effectiveTo: '2025-03-31',
      tariffCategories: Object.freeze([
        'IAS-I — Private Agricultural Pump Set / Dedicated Krishi Feeder',
        'IAS-II — State Tube Wells & Public Lift Irrigation',
      ]),
      subsidyMechanism:
        'Mukhyamantri Krishi Vidyut Sambandh Yojana subsidizes agricultural connection infrastructure & per-unit energy rate.',
      lastVerified: '2026-12-17',
    }),
    cgrfAndOmbudsman: Object.freeze({
      cgrfName: 'NBPDCL / SBPDCL Consumer Grievance Redressal Forum (CGRF)',
      ombudsmanName: 'Electricity Ombudsman, Bihar (BERC, Patna)',
      portalUrl: 'https://berc.co.in',
      escalationTimeline: 'JEE -> AEE -> EEE -> DISCOM CGRF -> Electricity Ombudsman BERC.',
    }),
  }),
]);

export const CONNECTION_APPLICATION_STAGES = Object.freeze([
  Object.freeze({
    stageOrder: 1,
    stageId: 'APPLICATION_REGISTERED',
    title: 'Application Submission & Registration Number',
    typicalTimelineDays: 1,
    whatHappens:
      'Farmer submits agricultural pump connection request on official DISCOM portal or sub-division counter and receives a dated Registration / Application Number.',
    farmerCheckpoints: Object.freeze([
      'Save dated application receipt / SMS reference ID.',
      'Ensure applied motor HP rating and water-source type match field setup.',
    ]),
  }),
  Object.freeze({
    stageOrder: 2,
    stageId: 'LAND_AND_WATER_VERIFICATION',
    title: 'Land Record & Water-Source Eligibility Check',
    typicalTimelineDays: 7,
    whatHappens:
      'DISCOM verifies ownership/tenancy documents, co-sharer NOC (if joint land), and groundwater/canal clearance if in a notified dark zone.',
    farmerCheckpoints: Object.freeze([
      'Keep updated RoR / 7-12 / Jamabandi / Khatauni or lease NOC ready.',
      'Check if block is notified Over-Exploited / Dark Zone requiring CGWA/State Groundwater NOC.',
    ]),
  }),
  Object.freeze({
    stageOrder: 3,
    stageId: 'TECHNICAL_FEASIBILITY_SURVEY',
    title: 'Field Inspection & Technical Feasibility Survey',
    typicalTimelineDays: 15,
    whatHappens:
      'Junior Engineer / Assistant Engineer surveys borewell/pump location, distance from existing 11kV/LT pole, transformer capacity, and feeder load.',
    farmerCheckpoints: Object.freeze([
      'Be present during site inspection and note pole/DT distance in meters.',
      'Verify whether existing DT has spare capacity or line/DT augmentation is needed.',
    ]),
  }),
  Object.freeze({
    stageOrder: 4,
    stageId: 'DEMAND_NOTE_ISSUED',
    title: 'Demand Note / Estimate Issuance',
    typicalTimelineDays: 15,
    whatHappens:
      'DISCOM issues itemized Demand Note covering security deposit, service line charge, pole/DT contribution (or subsidized Krishi scheme slab), and payment validity window.',
    farmerCheckpoints: Object.freeze([
      'Verify itemized heads match SERC Schedule of Charges (no unreceipted cash demands).',
      'Check demand note expiry date (usually 30–90 days; request extension in writing if needed).',
    ]),
  }),
  Object.freeze({
    stageOrder: 5,
    stageId: 'PAYMENT_AND_WORK_ORDER',
    title: 'Official Deposit Payment & Work Order Release',
    typicalTimelineDays: 30,
    whatHappens:
      'Farmer pays demand note strictly via official portal or counter receipt; DISCOM issues material indent and line-extension work order.',
    farmerCheckpoints: Object.freeze([
      'Pay only against official DISCOM challan/online receipt.',
      'Track seniority queue number if waiting for pole/DT material under normal priority.',
    ]),
  }),
  Object.freeze({
    stageOrder: 6,
    stageId: 'PUMP_WIRING_AND_TEST_REPORT',
    title: 'Pump-Set Installation, Capacitor & Test Report',
    typicalTimelineDays: 7,
    whatHappens:
      'Farmer installs ISI/BEE star-rated motor, matching shunt capacitor, MCB/ELCB, and earthing in a weather-protected pump shed and submits Licensed Electrical Contractor (LEC) Test Report.',
    farmerCheckpoints: Object.freeze([
      'Install recommended kVAR shunt capacitor to avoid low power-factor penalty and motor burnout.',
      'Ensure weatherproof shed / lockable meter board before meter installation.',
    ]),
  }),
  Object.freeze({
    stageOrder: 7,
    stageId: 'METER_INSTALLATION_AND_ENERGISATION',
    title: 'Meter Sealing, Connection Number & Energisation',
    typicalTimelineDays: 7,
    whatHappens:
      'DISCOM installs & seals agricultural meter (or assigns feeder-metered account), issues permanent Consumer/Service Number, and energises the pump-set.',
    farmerCheckpoints: Object.freeze([
      'Obtain Meter Sealing Memo showing meter serial number, CT ratio (if any), and initial reading (0 or noted).',
      'Verify tariff category on first bill matches sanctioned Agricultural Pump category and HP.',
    ]),
  }),
]);

export const CONNECTION_STATUS_CODES = Object.freeze({
  SUBMITTED_PENDING_VERIFICATION: Object.freeze({
    code: 'SUBMITTED_PENDING_VERIFICATION',
    stageId: 'APPLICATION_REGISTERED',
    label: 'Submitted — Pending Document Verification',
    maxExpectedDays: 7,
    meaning: 'Application is registered in the DISCOM queue and awaiting clerk/SDO verification of land & identity documents.',
    nextAction: 'Track application number on the official DISCOM portal; check SMS/portal remarks for any document mismatch.',
  }),
  PENDING_TECHNICAL_FEASIBILITY: Object.freeze({
    code: 'PENDING_TECHNICAL_FEASIBILITY',
    stageId: 'TECHNICAL_FEASIBILITY_SURVEY',
    label: 'Pending Field Survey / Technical Feasibility',
    maxExpectedDays: 15,
    meaning: 'Documents cleared initial check; JE/AE must inspect pole distance and Distribution Transformer capacity.',
    nextAction: 'Request scheduled survey date from Sub-Division (SDO/AE). If delayed beyond 15 days, escalate to Executive Engineer / CGRF.',
  }),
  WAITING_LIST_INFRASTRUCTURE_SHORTAGE: Object.freeze({
    code: 'WAITING_LIST_INFRASTRUCTURE_SHORTAGE',
    stageId: 'PAYMENT_AND_WORK_ORDER',
    label: 'Waitlisted — Line / Transformer Augmentation Pending',
    maxExpectedDays: 90,
    meaning: 'Feasibility requires new 11kV poles, dedicated agricultural feeder, or DT capacity upgrade; placed in state seniority queue.',
    nextAction: 'Verify your seniority queue number on the DISCOM website; check state Tatkal / Self-Financing / PM-KUSUM solar pump options.',
  }),
  DEMAND_NOTE_ISSUED_UNPAID: Object.freeze({
    code: 'DEMAND_NOTE_ISSUED_UNPAID',
    stageId: 'DEMAND_NOTE_ISSUED',
    label: 'Demand Note Issued — Payment Pending',
    maxExpectedDays: 30,
    meaning: 'Estimate has been approved and issued. Connection work starts only after official payment before due date.',
    nextAction: 'Review itemized SERC charges and pay only via official DISCOM online gateway or cash counter receipt before validity expires.',
  }),
  PAID_PENDING_WORK_EXECUTION: Object.freeze({
    code: 'PAID_PENDING_WORK_EXECUTION',
    stageId: 'PAYMENT_AND_WORK_ORDER',
    label: 'Deposit Paid — Awaiting Line / Meter Execution',
    maxExpectedDays: 30,
    meaning: 'Farmer has paid the demand note and submitted test report; DISCOM contractor/staff must erect line/meter.',
    nextAction: 'Note work order number. Under Electricity (Rights of Consumers) Rules & SERC SoP, unexplained post-payment delays attract SoP accountability.',
  }),
  DEFICIENCY_OR_HOLD: Object.freeze({
    code: 'DEFICIENCY_OR_HOLD',
    stageId: 'LAND_AND_WATER_VERIFICATION',
    label: 'On Hold — Document or Safety Deficiency',
    maxExpectedDays: 15,
    meaning: 'DISCOM raised a specific query (e.g., missing co-sharer NOC, dark-zone clearance, earthing, or shunt capacitor).',
    nextAction: 'Demand written deficiency memo listing exact missing requirement; upload/submit only the requested item.',
  }),
  REJECTED: Object.freeze({
    code: 'REJECTED',
    stageId: 'APPLICATION_REGISTERED',
    label: 'Application Rejected / Cancelled',
    maxExpectedDays: 0,
    meaning: 'Application was closed due to non-payment of demand note, ineligible land/commercial misuse, or unaddressed deficiency.',
    nextAction: 'Obtain written speaking rejection order. If rejection is arbitrary or contrary to SERC Supply Code, file CGRF complaint under Section 42(5).',
  }),
  ENERGISED_ACTIVE: Object.freeze({
    code: 'ENERGISED_ACTIVE',
    stageId: 'METER_INSTALLATION_AND_ENERGISATION',
    label: 'Energised — Active Agricultural Connection',
    maxExpectedDays: 0,
    meaning: 'Meter installed/assigned, service released, and supply energised.',
    nextAction: 'Retain meter sealing memo and verify first bill shows correct Agricultural tariff category, sanctioned HP, and state subsidy credit.',
  }),
});

export const PUMP_TARIFF_CATEGORIES = Object.freeze([
  Object.freeze({
    categoryId: 'METERED_AGRICULTURE_LT',
    title: 'LT Metered Agricultural Pump-Set Tariff',
    voltageLevel: 'Low Tension (3-Phase 415V / 1-Phase where permitted)',
    billingBasis: 'Actual metered kWh consumption + fixed/HP charge (often subsidized by State Govt)',
    suitableFor: 'Individual farm borewells, open wells, and shallow tube wells with installed agricultural meter.',
    keyRights: Object.freeze([
      'Cannot be billed on domestic or commercial slab rates.',
      'Eligible for state agricultural power subsidy / DBT credit if conditions in SERC tariff order are met.',
      'Meter testing right and sealing memo protection.',
    ]),
  }),
  Object.freeze({
    categoryId: 'UNMETERED_FLAT_RATE_LT',
    title: 'LT Unmetered / Flat-Rate HP-Based Tariff',
    voltageLevel: 'Low Tension (3-Phase 415V)',
    billingBasis: 'Fixed INR per HP per month/half-year as notified in state SERC tariff order',
    suitableFor: 'Legacy agricultural connections in states/circles where SERC still permits flat-rate HP billing.',
    keyRights: Object.freeze([
      'DISCOM cannot unilaterally charge excess HP without physical load inspection and written notice.',
      'On migration to metered/smart-meter billing, farmer is entitled to initial reading & meter-sealing record.',
    ]),
  }),
  Object.freeze({
    categoryId: 'LIFT_IRRIGATION_COOPERATIVE_HT',
    title: 'HT / Group Lift Irrigation & Cooperative Society Tariff',
    voltageLevel: 'High Tension (11 kV / 33 kV)',
    billingBasis: 'Contract demand (kVA/HP) + metered kWh/kVAh energy charge under dedicated HT-Ag/Lift Irrigation schedule',
    suitableFor: 'Farmer Producer Organizations (FPOs), Water Users Associations, and canal/river lift-irrigation cooperatives.',
    keyRights: Object.freeze([
      'Distinct agricultural HT tariff — lower than HT industrial/commercial tariff.',
      'Entitlement to dedicated feeder reliability and power-factor rebate where installed with APFC/capacitor bank.',
    ]),
  }),
  Object.freeze({
    categoryId: 'SEASONAL_OR_TEMPORARY_AGRI',
    title: 'Seasonal / Temporary Agricultural Pump Tariff',
    voltageLevel: 'Low Tension (3-Phase)',
    billingBasis: 'Fixed seasonal block (e.g., Rabi/Kharif 3–6 months) or temporary advance billing',
    suitableFor: 'Farmers needing pump supply only for a specific cropping season (e.g., Rabi wheat/mustard) or waiting for permanent line extension.',
    keyRights: Object.freeze([
      'Right to disconnect/close at end of declared season without continuing annual fixed charges.',
      'Refund/adjustment of excess advance security deposit upon final seasonal reading.',
    ]),
  }),
  Object.freeze({
    categoryId: 'SOLAR_PM_KUSUM_FEEDER',
    title: 'Solarized Pump-Set / PM-KUSUM Feeder Category',
    voltageLevel: 'Off-grid DC/AC or Grid-Connected LT/11kV Solar Feeder',
    billingBasis: 'Zero grid tariff (off-grid) or net/gross feed-in credit under SERC PM-KUSUM Component A/C order',
    suitableFor: 'Farmers converting diesel/grid pumps to solar under PM-KUSUM Component B or grid-connected Component C.',
    keyRights: Object.freeze([
      'Daytime reliable irrigation power without nocturnal feeder shifts.',
      'Right to export-energy payment / bill credit as per SERC feed-in tariff if connected under Component C.',
    ]),
  }),
  Object.freeze({
    categoryId: 'ALLIED_AGRI_BOUNDARY',
    title: 'Allied Agricultural & Commercial Misuse Boundary (Section 126 Alert)',
    voltageLevel: 'LT / HT (Separate Sub-Category)',
    billingBasis: 'SERC Allied-Agri or Non-Domestic/Industrial tariff depending on activity',
    suitableFor: 'Dairy chilling units, poultry farms, cold storage, flour/rice mills, brick kilns, or commercial water sale.',
    keyRights: Object.freeze([
      'Crucial boundary: Crop-irrigation pump tariff strictly covers irrigation/chaff-cutting/farm-allied limits specified in the SERC tariff order.',
      'Running commercial cold storage, borewell water tankers for sale, or mills on subsidized crop-pump connections triggers Section 126 unauthorized-use assessment.',
    ]),
  }),
]);

export const APPLICANT_DOCUMENT_PROFILES = Object.freeze({
  owner_individual: Object.freeze({
    profileId: 'owner_individual',
    label: 'Individual Landowning Farmer',
    documents: Object.freeze([
      'Masked/Reference Copy of Identity Proof (Voter ID / Ration Card / masked Aadhaar — never upload unmasked Aadhaar to third-party sites)',
      'Updated Land Ownership Record (7/12 Extract, Khatauni, Jamabandi, Patta, or Bhu-Adhikar Pustika showing survey/khasra number)',
      'Recent Passport-Size Photographs & Self-Declaration of No Existing Unpaid Agricultural Arrears on Same Khasra',
      'Pump-Set Motor Specification (HP rating, ISI / BEE 4- or 5-Star label) & Shunt Capacitor Specification',
      'Licensed Electrical Contractor (LEC) Wiring & Earthing Test Report (submitted prior to energisation)',
    ]),
  }),
  tenant_sharecropper: Object.freeze({
    profileId: 'tenant_sharecropper',
    label: 'Tenant / Lessee / Sharecropper Farmer',
    documents: Object.freeze([
      'Masked/Reference Identity Proof of Applicant Farmer',
      'Registered Land Lease / Tenancy Agreement or Batai / Patta Document',
      'Written No Objection Certificate (NOC) & Land Record Copy from Landowner',
      'Indemnity Bond (if prescribed by State DISCOM Supply Code for tenant agricultural connection)',
      'Pump-Set HP & Shunt Capacitor Rating + LEC Wiring Test Report',
    ]),
  }),
  joint_owners: Object.freeze({
    profileId: 'joint_owners',
    label: 'Joint / Ancestral / Shared-Well Landowners',
    documents: Object.freeze([
      'Masked/Reference Identity Proof of Primary Applicant',
      'Joint Khatauni / Jamabandi / 7-12 Extract listing all co-sharers',
      'Written Consent / No Objection Certificate (NOC) from Co-Sharers / Joint Well Partners',
      'Partition / Mutually Agreed Well-Share Affidavit (where required by DISCOM Supply Code)',
      'Pump-Set HP & Shunt Capacitor Rating + LEC Wiring Test Report',
    ]),
  }),
  cooperative_lift_society: Object.freeze({
    profileId: 'cooperative_lift_society',
    label: 'Cooperative / Group Lift Irrigation Society / FPO',
    documents: Object.freeze([
      'Society / FPO Registration Certificate & Authorized Signatory Board Resolution',
      'List of Beneficiary Member Farmers with Survey/Khasra Schedule',
      'Irrigation / Water Resources Department Permission for Canal / River Lift Intake',
      'Single-Line Electrical Diagram, Transformer/Switchgear Safety Certificate (CEIG where >650V)',
      'APFC / Capacitor Bank Compliance & LEC Test Report',
    ]),
  }),
  solar_pm_kusum: Object.freeze({
    profileId: 'solar_pm_kusum',
    label: 'Solarized Pump-Set (PM-KUSUM Component B / C)',
    documents: Object.freeze([
      'State Nodal Agency (SNA) / MNRE PM-KUSUM Sanction Letter & Beneficiary ID',
      'Land Record (Khasra/Survey) & Existing Agricultural Consumer Number (for Component C solarization)',
      'MNRE-Empanelled Vendor Installation & Commissioning Certificate',
      'Bi-Directional / Net-Meter Technical Feasibility Clearance (for grid-connected Component C)',
    ]),
  }),
  load_enhancement_or_conversion: Object.freeze({
    profileId: 'load_enhancement_or_conversion',
    label: 'Pump HP Load Enhancement / Category Conversion',
    documents: Object.freeze([
      'Existing Agricultural Consumer / Service Number & Latest Paid Electricity Bill (zero undisputed arrears)',
      'Updated Motor Nameplate / HP Rating Proof & Revised Shunt Capacitor Capacity Proof',
      'Revised LEC Wiring & Earthing Test Report for Enhanced Load',
      'Land Record Copy if ownership/partition changed since original release',
    ]),
  }),
});

export const WATER_SOURCE_DOCUMENTS = Object.freeze({
  borewell_tubewell: Object.freeze({
    safe_semi_critical: Object.freeze([
      'Borewell / Tubewell Location Sketch relative to Khasra boundary and nearest electricity pole',
    ]),
    over_exploited_dark_zone: Object.freeze([
      'Mandatory Groundwater NOC / Borewell Registration from State Groundwater Authority / CGWA (for notified Dark / Over-Exploited blocks)',
      'Drip / Sprinkler Micro-Irrigation Installation Proof (required in states like RJ, GJ, HR, PB for dark-zone agricultural priority)',
    ]),
  }),
  open_well: Object.freeze({
    safe_semi_critical: Object.freeze([
      'Well Location Certificate / Gram Panchayat or Patwari Verification showing well sits on applicant survey number',
    ]),
    over_exploited_dark_zone: Object.freeze([
      'State Groundwater / Minor Irrigation Clearance if deepening or new motorized extraction is restricted in block',
    ]),
  }),
  canal_river_lift: Object.freeze({
    safe_semi_critical: Object.freeze([
      'No Objection Certificate (NOC) / Water-Lifting Permit from State Irrigation / Water Resources Department',
    ]),
    over_exploited_dark_zone: Object.freeze([
      'Irrigation Department Lift-Permit & Non-Interference Clearance for notified basin/canal stretch',
    ]),
  }),
});

export const AGRI_METER_ISSUES = Object.freeze({
  BURNT_OR_WEATHER_DAMAGED_METER: Object.freeze({
    issueId: 'BURNT_OR_WEATHER_DAMAGED_METER',
    title: 'Burnt, Moisture-Damaged, or Surge-Damaged Agricultural Pump Meter',
    farmerRights: Object.freeze([
      'A burnt or weather-damaged field meter is NOT automatic electricity theft under Section 135.',
      'Immediately submit a written complaint (keep dated receipt / online ticket number) to SDO/JE requesting meter replacement.',
      'Do NOT remove, break seals, or discard the burnt meter yourself; let DISCOM staff prepare a site memo / panchnama.',
      'If DISCOM alleges tampering, insist on independent NABL / DISCOM lab testing in your presence before any penalty.',
    ]),
    billingProtection:
      'During the burnt-meter replacement period, provisional billing must strictly follow SERC Supply Code seasonal agricultural HP/average rules—not arbitrary commercial estimates.',
  }),
  STOLEN_OR_MISSING_METER: Object.freeze({
    issueId: 'STOLEN_OR_MISSING_METER',
    title: 'Stolen or Missing Pole-Mounted / Pump-Shed Meter',
    farmerRights: Object.freeze([
      'File a police complaint / e-FIR for theft of the meter immediately and obtain FIR/NCR acknowledgement.',
      'Submit FIR copy with written intimation to DISCOM Sub-Division so non-availability of meter is not treated as unauthorized direct hooking.',
      'Verify replacement meter cost liability per SERC Supply Code (stolen meter replacement charges apply only as notified, without penal theft multiplier once promptly reported).',
    ]),
    billingProtection:
      'Prompt police + DISCOM reporting protects the farmer from Section 135 theft-presumption notices.',
  }),
  STOPPED_OR_UNREADABLE_DISPLAY: Object.freeze({
    issueId: 'STOPPED_OR_UNREADABLE_DISPLAY',
    title: 'Stopped, Stuck, or Blank LCD Display Meter',
    farmerRights: Object.freeze([
      'Farmer has the right to apply for meter testing by paying the SERC-prescribed nominal testing fee.',
      'If the meter is confirmed defective/stopped, DISCOM must refund or adjust the testing fee and replace the meter within statutory timeline.',
      'Provisional bills must reflect cropping season (Kharif/Rabi/Zaid) and sanctioned HP hours, not flat peak-season assumptions.',
    ]),
    billingProtection:
      'Under SERC Supply Codes, past billing adjustment for a stopped/defective agricultural meter is capped to the statutory look-back window (typically 3–6 months).',
  }),
  UNMETERED_TO_METERED_MIGRATION: Object.freeze({
    issueId: 'UNMETERED_TO_METERED_MIGRATION',
    title: 'Unmetered Flat-Rate to Metered / Smart-Meter Migration',
    farmerRights: Object.freeze([
      'Insist on a signed Meter Installation & Sealing Memo showing initial meter reading (0 or exact start reading) and meter serial number.',
      'Verify that state agricultural subsidy / free-unit entitlement continues as per the SERC Tariff Order after metering.',
      'DISCOM cannot back-date metered consumption prior to the actual meter installation date.',
    ]),
    billingProtection:
      'Separates subsidized tariff entitlement from physical metering accountability.',
  }),
  DT_OR_FEEDER_LEVEL_METERING_DISPUTE: Object.freeze({
    issueId: 'DT_OR_FEEDER_LEVEL_METERING_DISPUTE',
    title: 'Distribution Transformer (DT) / Feeder-Level Metering Allocation Dispute',
    farmerRights: Object.freeze([
      'In states using DT/feeder-level agricultural energy accounting, individual farmers cannot be billed for line losses or unbilled theft by others on the shared transformer.',
      'Farmers can demand physical load verification of connected HP against DT ledger before any group assessment.',
    ]),
    billingProtection:
      'Prevents unfair socialization of distribution losses onto compliant metered or flat-rate farmers.',
  }),
});

export const DISCONNECTION_AND_COMPLAINT_SAFEGUARDS = Object.freeze({
  WRITTEN_NOTICE_15_DAYS: Object.freeze({
    safeguardId: 'WRITTEN_NOTICE_15_DAYS',
    legalBasis: 'Section 56(1), Electricity Act, 2003 & SERC Electricity Supply Codes',
    rule: 'DISCOM cannot disconnect an agricultural pump connection without serving at least 15 clear days written notice specifying exact arrears and due date.',
    prohibitions: Object.freeze([
      'Verbal warnings by linemen or field contractors are NOT valid statutory notice.',
      'Disconnection on Fridays, weekends, or public holidays / late afternoon hours depriving payment/remedy window is prohibited under Supply Codes.',
    ]),
  }),
  SUBSIDY_RELEASE_LAG_PROTECTION: Object.freeze({
    safeguardId: 'SUBSIDY_RELEASE_LAG_PROTECTION',
    legalBasis: 'Section 65, Electricity Act, 2003 & State SERC Tariff Orders',
    rule: 'Where the State Government has committed agricultural tariff subsidy under Section 65, DISCOM cannot disconnect or penalize a farmer who has paid the farmer-payable share if the arrears arise solely from delayed State Treasury subsidy release.',
    prohibitions: Object.freeze([
      'Farmers cannot be denied reconnection or charged late-payment surcharge on the state-subsidy portion.',
    ]),
  }),
  SEASONAL_TEMPORARY_DISCONNECTION: Object.freeze({
    safeguardId: 'SEASONAL_TEMPORARY_DISCONNECTION',
    legalBasis: 'SERC Electricity Supply Code (Temporary & Permanent Disconnection)',
    rule: 'Farmers with idle borewells or seasonal cropping may apply in writing for Temporary Disconnection (TD) or Permanent Disconnection (PD) with meter surrender.',
    prohibitions: Object.freeze([
      'Once PD application + final reading + meter surrender receipt are issued, DISCOM cannot continue raising monthly fixed HP charges.',
    ]),
  }),
  SECTION_126_VS_135_INSPECTION: Object.freeze({
    safeguardId: 'SECTION_126_VS_135_INSPECTION',
    legalBasis: 'Sections 126, 127 & 135, Electricity Act, 2003',
    rule: 'Excess HP motor replacement, capacitor failure, or agricultural-allied activity falls under civil Unauthorized Use (Section 126)—requiring a site inspection report, provisional assessment, 7-day objection window, personal hearing, and Section 127 appeal—NOT criminal theft (Section 135) unless dishonest abstraction/tampering is proven.',
    prohibitions: Object.freeze([
      'Inspecting officers cannot coerce on-the-spot cash compounding without serving a written inspection mahazar and provisional assessment order.',
    ]),
  }),
  TRANSFORMER_REPLACEMENT_SAFEGUARD: Object.freeze({
    safeguardId: 'TRANSFORMER_REPLACEMENT_SAFEGUARD',
    legalBasis: 'Electricity (Rights of Consumers) Rules, 2020 & SERC Standard of Performance',
    rule: 'Replacing a burnt or failed agricultural Distribution Transformer (DT) within SERC timelines (typically 48–72 hours in rural areas) is the DISCOM’s statutory obligation.',
    prohibitions: Object.freeze([
      'Linemen or contractors cannot demand illegal private money from farmers for transformer oil, crane, transport, or coil repair.',
    ]),
  }),
});

export const GRIEVANCE_ESCALATION_LADDER = Object.freeze([
  Object.freeze({
    level: 1,
    forum: 'Sub-Divisional Officer (SDO / AE) & DISCOM Nodal Agricultural Helpline (1912)',
    whenToUse: 'Connection feasibility delay, demand note error, burnt meter/DT replacement, or threatened disconnection without notice.',
    expectedTimeline: '24–72 hours (outage/DT/meter) to 7–15 days (billing/feasibility).',
  }),
  Object.freeze({
    level: 2,
    forum: 'Executive Engineer (EE) / Circle Superintending Engineer & Internal Grievance Redressal Cell (IGRC)',
    whenToUse: 'Unresolved SDO complaint, Section 126 provisional assessment objections, or subsidy-credit mismatch.',
    expectedTimeline: '15–30 days; Section 126 objection hearing before final assessment order.',
  }),
  Object.freeze({
    level: 3,
    forum: 'Consumer Grievance Redressal Forum (CGRF) — Section 42(5), Electricity Act, 2003',
    whenToUse: 'DISCOM failure to resolve within 30 days, illegal disconnection, wrongful rejection of connection, or Supply Code violation.',
    expectedTimeline: 'Statutory disposal typically within 45–60 days (free / nominal filing, no lawyer required).',
  }),
  Object.freeze({
    level: 4,
    forum: 'Electricity Ombudsman — Section 42(6), Electricity Act, 2003',
    whenToUse: 'If dissatisfied with CGRF order or CGRF fails to decide within prescribed time (file within 30 days of CGRF order).',
    expectedTimeline: 'Statutory award typically within 60–90 days.',
  }),
  Object.freeze({
    level: 5,
    forum: 'State Electricity Regulatory Commission (SERC) — Section 142 & Section 127 Appellate Authority',
    whenToUse: 'Section 127 appeal (within 30 days of Section 126 final assessment order) or SERC petition for systemic tariff-order non-compliance.',
    expectedTimeline: 'As per SERC Conduct of Business Regulations.',
  }),
]);

function normalizeText(value) {
  return String(value ?? '').trim();
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Strips prohibited PII / credentials so local guidance preparation never stores sensitive identifiers.
 */
export function sanitizeFarmerInput(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Input payload must be a non-null object.');
  }

  const sanitized = {};
  const redactedFields = [];

  for (const [key, value] of Object.entries(payload)) {
    const normalizedKey = key.toLowerCase();
    const isProhibited = PROHIBITED_PII_FIELDS.some((p) => normalizedKey.includes(p.toLowerCase()));
    if (isProhibited) {
      redactedFields.push(key);
    } else if (typeof value === 'string') {
      sanitized[key] = value.trim();
    } else {
      sanitized[key] = value;
    }
  }

  return {
    sanitized,
    redactedFields,
    redactedCount: redactedFields.length,
    privacyNotice: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Evaluates whether a tariff order's effective dates cover the requested reference date
 * and checks source verification freshness.
 */
export function evaluateTariffOrderValidity(tariffOrder, referenceDate = new Date()) {
  const refTime = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(referenceDate);
  if (Number.isNaN(refTime)) {
    throw new Error('referenceDate must be a valid Date or ISO-8601 string.');
  }

  const fromMs = Date.parse(tariffOrder.effectiveFrom);
  const toMs = Date.parse(tariffOrder.effectiveTo);
  const verifiedMs = Date.parse(tariffOrder.lastVerified);

  let effectiveStatus = 'UNKNOWN';
  if (!Number.isNaN(fromMs) && !Number.isNaN(toMs)) {
    if (refTime < fromMs) {
      effectiveStatus = 'UPCOMING';
    } else if (refTime > toMs) {
      effectiveStatus = 'EXPIRED_CHECK_LATEST_SERC_ORDER';
    } else {
      effectiveStatus = 'ACTIVE';
    }
  }

  const verificationAgeDays = Number.isNaN(verifiedMs)
    ? null
    : Math.max(0, Math.floor((refTime - verifiedMs) / (1000 * 60 * 60 * 24)));

  return {
    effectiveFrom: tariffOrder.effectiveFrom,
    effectiveTo: tariffOrder.effectiveTo,
    effectiveStatus,
    needsLatestSercCheck: effectiveStatus !== 'ACTIVE',
    lastVerified: tariffOrder.lastVerified,
    verificationAgeDays,
    isSourceFresh:
      verificationAgeDays !== null && verificationAgeDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS,
    advisory:
      effectiveStatus === 'ACTIVE'
        ? `Tariff order is active for the queried date (${tariffOrder.effectiveFrom} to ${tariffOrder.effectiveTo}).`
        : `Tariff cycle ${tariffOrder.effectiveFrom}–${tariffOrder.effectiveTo} is outside the queried date (${effectiveStatus}). Verify latest superseding tariff order on the State SERC portal.`,
  };
}

/**
 * Routes agricultural electricity guidance by state code/name and/or DISCOM ID,
 * returning tariff order details with effective dates, SERC regulator link, and CGRF/Ombudsman links.
 */
export function routeByStateDiscomAndTariffOrder({
  stateCodeOrName = '',
  discomId = '',
  asOfDate = new Date(),
} = {}) {
  const queryState = normalizeText(stateCodeOrName).toLowerCase();
  const queryDiscom = normalizeText(discomId).toLowerCase();

  let matchedState = null;

  if (queryDiscom) {
    matchedState =
      STATE_DISCOM_AGRICULTURAL_ROUTES.find((entry) =>
        entry.discoms.some(
          (d) =>
            d.id.toLowerCase() === queryDiscom || d.name.toLowerCase().includes(queryDiscom)
        )
      ) || null;
  }

  if (!matchedState && queryState) {
    matchedState =
      STATE_DISCOM_AGRICULTURAL_ROUTES.find(
        (entry) =>
          entry.stateCode.toLowerCase() === queryState ||
          entry.stateName.toLowerCase() === queryState ||
          entry.stateName.toLowerCase().includes(queryState)
      ) || null;
  }

  if (!matchedState) {
    return {
      matched: false,
      query: { stateCodeOrName, discomId },
      fallbackGuidance:
        'State DISCOM not in pre-indexed agricultural catalog. Look up your State Electricity Regulatory Commission (SERC) and CGRF/Ombudsman via Forum of Regulators or escalate via CPGRAMS.',
      availableStates: STATE_DISCOM_AGRICULTURAL_ROUTES.map((s) => ({
        stateCode: s.stateCode,
        stateName: s.stateName,
        discomIds: s.discoms.map((d) => d.id),
      })),
      nationalSources: OFFICIAL_NATIONAL_AGRI_POWER_SOURCES,
      scopeBoundary: SCOPE_BOUNDARY_NOTE,
    };
  }

  const matchedDiscom = queryDiscom
    ? matchedState.discoms.find(
        (d) => d.id.toLowerCase() === queryDiscom || d.name.toLowerCase().includes(queryDiscom)
      ) || matchedState.discoms[0]
    : matchedState.discoms[0];

  const tariffValidity = evaluateTariffOrderValidity(matchedState.tariffOrder, asOfDate);

  return {
    matched: true,
    stateCode: matchedState.stateCode,
    stateName: matchedState.stateName,
    selectedDiscom: matchedDiscom,
    allStateDiscoms: matchedState.discoms,
    regulator: matchedState.regulator,
    tariffOrder: {
      ...matchedState.tariffOrder,
      validity: tariffValidity,
    },
    cgrfAndOmbudsman: matchedState.cgrfAndOmbudsman,
    nationalSources: OFFICIAL_NATIONAL_AGRI_POWER_SOURCES,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
  };
}

/**
 * Explains a connection application status, current stage, expected timeline, and overdue escalation.
 */
export function explainConnectionStatus({
  statusCode = 'SUBMITTED_PENDING_VERIFICATION',
  daysInCurrentStage = 0,
  requiresLineOrDtExtension = false,
} = {}) {
  const statusInfo = CONNECTION_STATUS_CODES[statusCode];
  if (!statusInfo) {
    throw new Error(
      `Unknown connection statusCode "${statusCode}". Expected one of: ${Object.keys(
        CONNECTION_STATUS_CODES
      ).join(', ')}`
    );
  }

  const stage =
    CONNECTION_APPLICATION_STAGES.find((s) => s.stageId === statusInfo.stageId) ||
    CONNECTION_APPLICATION_STAGES[0];

  const daysElapsed = Math.max(0, Number(daysInCurrentStage) || 0);
  const effectiveMaxDays =
    requiresLineOrDtExtension && statusInfo.maxExpectedDays > 0 && statusInfo.maxExpectedDays < 60
      ? Math.max(statusInfo.maxExpectedDays, 60)
      : statusInfo.maxExpectedDays;

  const isDelayed = effectiveMaxDays > 0 && daysElapsed > effectiveMaxDays;
  const overdueDays = isDelayed ? daysElapsed - effectiveMaxDays : 0;

  return {
    statusCode: statusInfo.code,
    label: statusInfo.label,
    meaning: statusInfo.meaning,
    nextAction: statusInfo.nextAction,
    currentStage: stage,
    allStages: CONNECTION_APPLICATION_STAGES,
    daysInCurrentStage: daysElapsed,
    expectedStageWindowDays: effectiveMaxDays,
    isDelayed,
    overdueDays,
    escalationAdvice: isDelayed
      ? `Stage has exceeded typical ${effectiveMaxDays}-day benchmark by ${overdueDays} day(s). Seek written reason from SDO/EE and escalate to CGRF under Section 42(5) if unresolved.`
      : 'Within normal processing window; retain application/receipt numbers and follow stage checkpoints.',
  };
}

/**
 * Returns category-specific agricultural connection documents & readiness assessment.
 */
export function getCategoryDocumentsAndReadiness({
  applicantProfile = 'owner_individual',
  tariffCategoryId = 'METERED_AGRICULTURE_LT',
  waterSource = 'borewell_tubewell',
  groundwaterZone = 'safe_semi_critical',
  submittedDocuments = [],
} = {}) {
  const profile = APPLICANT_DOCUMENT_PROFILES[applicantProfile];
  if (!profile) {
    throw new Error(
      `Unknown applicantProfile "${applicantProfile}". Expected one of: ${Object.keys(
        APPLICANT_DOCUMENT_PROFILES
      ).join(', ')}`
    );
  }

  const tariffCategory =
    PUMP_TARIFF_CATEGORIES.find((c) => c.categoryId === tariffCategoryId) ||
    PUMP_TARIFF_CATEGORIES[0];

  const waterConfig = WATER_SOURCE_DOCUMENTS[waterSource];
  if (!waterConfig) {
    throw new Error(
      `Unknown waterSource "${waterSource}". Expected one of: ${Object.keys(
        WATER_SOURCE_DOCUMENTS
      ).join(', ')}`
    );
  }

  const zoneDocs =
    waterConfig[groundwaterZone] || waterConfig.safe_semi_critical;

  const requiredDocuments = [...profile.documents, ...zoneDocs];

  const normalizedSubmitted = Array.isArray(submittedDocuments)
    ? submittedDocuments.map((d) => normalizeText(d).toLowerCase()).filter(Boolean)
    : [];

  const matchedCount = requiredDocuments.filter((doc) => {
    const docLower = doc.toLowerCase();
    return normalizedSubmitted.some((sub) => docLower.includes(sub) || sub.includes(docLower.slice(0, 14)));
  }).length;

  const missingDocuments = requiredDocuments.filter((doc) => {
    const docLower = doc.toLowerCase();
    return !normalizedSubmitted.some((sub) => docLower.includes(sub) || sub.includes(docLower.slice(0, 14)));
  });

  return {
    applicantProfile: profile.profileId,
    applicantProfileLabel: profile.label,
    tariffCategory,
    waterSource,
    groundwaterZone,
    requiredDocuments,
    totalRequired: requiredDocuments.length,
    matchedCount,
    missingDocuments,
    isReadyToApply: missingDocuments.length === 0,
    privacyNotice: NO_CREDENTIALS_POLICY,
  };
}

/**
 * Diagnoses an agricultural pump-set meter issue (distinct from general kWh bill spike detection).
 */
export function diagnoseAgriMeterIssue(issueId = 'BURNT_OR_WEATHER_DAMAGED_METER') {
  const issue = AGRI_METER_ISSUES[issueId];
  if (!issue) {
    throw new Error(
      `Unknown agricultural meter issue "${issueId}". Expected one of: ${Object.keys(
        AGRI_METER_ISSUES
      ).join(', ')}`
    );
  }

  return {
    ...issue,
    scopeNote:
      'Covers agricultural pump-set metering safeguards only; generic household kWh bill spike anomaly detection is handled separately.',
    grievanceLadder: GRIEVANCE_ESCALATION_LADDER,
  };
}

/**
 * Evaluates farmer-specific disconnection, subsidy-lag, inspection, and transformer safeguards
 * and routes the grievance to the matched state regulator & CGRF/Ombudsman.
 */
export function evaluateFarmerSafeguards({
  stateCodeOrName = '',
  discomId = '',
  asOfDate = new Date(),
  written15DayNoticeServed = true,
  disconnectedForStateSubsidyDelay = false,
  requestedSeasonalOrPermanentDisconnection = false,
  chargedFixedAfterSurrender = false,
  section126Or135NoticeIssued = false,
  inspectionMahazarProvided = true,
  isBurntOrStoppedMeterTreatedAsTheft = false,
  failedAgriTransformerPendingDays = 0,
  illegalMoneyDemandedForTransformer = false,
  rawApplicantNotes = {},
} = {}) {
  const sanitization = sanitizeFarmerInput(rawApplicantNotes);
  const stateRoute = routeByStateDiscomAndTariffOrder({
    stateCodeOrName,
    discomId,
    asOfDate,
  });

  const triggeredSafeguards = [];

  if (!written15DayNoticeServed) {
    triggeredSafeguards.push({
      ...DISCONNECTION_AND_COMPLAINT_SAFEGUARDS.WRITTEN_NOTICE_15_DAYS,
      finding:
        'Disconnection or threat without 15 clear days written notice violates Section 56(1) of the Electricity Act, 2003.',
      immediateRemedy:
        'Demand written notice under Section 56(1) and file urgent SDO / CGRF restoration complaint.',
    });
  }

  if (disconnectedForStateSubsidyDelay) {
    triggeredSafeguards.push({
      ...DISCONNECTION_AND_COMPLAINT_SAFEGUARDS.SUBSIDY_RELEASE_LAG_PROTECTION,
      finding:
        'Farmer cannot be disconnected or penalized for State Government subsidy release delays when farmer share is paid or category is 100% subsidized.',
      immediateRemedy:
        'Submit tariff-order subsidy proof to SDO/EE and escalate to CGRF / SERC if subsidy arrears are wrongly billed to farmer.',
    });
  }

  if (requestedSeasonalOrPermanentDisconnection && chargedFixedAfterSurrender) {
    triggeredSafeguards.push({
      ...DISCONNECTION_AND_COMPLAINT_SAFEGUARDS.SEASONAL_TEMPORARY_DISCONNECTION,
      finding:
        'Continuing fixed HP charges after valid Temporary/Permanent Disconnection request and meter surrender violates SERC Supply Code.',
      immediateRemedy:
        'Attach TD/PD acknowledgement & meter surrender memo in CGRF petition for bill withdrawal.',
    });
  }

  if (
    (section126Or135NoticeIssued && !inspectionMahazarProvided) ||
    isBurntOrStoppedMeterTreatedAsTheft
  ) {
    triggeredSafeguards.push({
      ...DISCONNECTION_AND_COMPLAINT_SAFEGUARDS.SECTION_126_VS_135_INSPECTION,
      finding: isBurntOrStoppedMeterTreatedAsTheft
        ? 'Burnt/stopped agricultural meter cannot automatically be treated as criminal theft under Section 135.'
        : 'Inspection/assessment without signed site mahazar and 7-day objection opportunity violates Section 126 procedure.',
      immediateRemedy:
        'File written objections within 7 days of provisional assessment; seek personal hearing before Assessing Officer or appeal under Section 127 within 30 days.',
    });
  }

  const dtDays = Math.max(0, Number(failedAgriTransformerPendingDays) || 0);
  if (dtDays > 3 || illegalMoneyDemandedForTransformer) {
    triggeredSafeguards.push({
      ...DISCONNECTION_AND_COMPLAINT_SAFEGUARDS.TRANSFORMER_REPLACEMENT_SAFEGUARD,
      finding: illegalMoneyDemandedForTransformer
        ? 'Demanding private cash/transport money from farmers for failed agricultural DT replacement is illegal.'
        : `Agricultural Distribution Transformer pending for ${dtDays} days exceeds typical 48–72 hour rural replacement standard.`,
      immediateRemedy:
        'Log 1912 complaint, notify EE/Anti-Corruption vigilance if cash is demanded, and seek CGRF/SoP relief.',
    });
  }

  return {
    issueNumber: ISSUE_3358_METADATA.issueNumber,
    hasActionableSafeguardViolation: triggeredSafeguards.length > 0,
    triggeredSafeguards,
    grievanceEscalationLadder: GRIEVANCE_ESCALATION_LADDER,
    stateRoute,
    sanitization,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
  };
}

/**
 * Generates an XSS-safe printable HTML preparation sheet for a farmer visiting a DISCOM office or CGRF.
 */
export function buildAgriElectricityPrepSheetHtml({
  stateCodeOrName = '',
  discomId = '',
  statusCode = 'SUBMITTED_PENDING_VERIFICATION',
  applicantProfile = 'owner_individual',
  tariffCategoryId = 'METERED_AGRICULTURE_LT',
  waterSource = 'borewell_tubewell',
  groundwaterZone = 'safe_semi_critical',
  meterIssueId = null,
} = {}) {
  const route = routeByStateDiscomAndTariffOrder({ stateCodeOrName, discomId });
  const status = explainConnectionStatus({ statusCode });
  const docs = getCategoryDocumentsAndReadiness({
    applicantProfile,
    tariffCategoryId,
    waterSource,
    groundwaterZone,
  });
  const meter = meterIssueId ? diagnoseAgriMeterIssue(meterIssueId) : null;

  const discomHeading = route.matched
    ? `${route.stateName} — ${route.selectedDiscom.name} (${route.selectedDiscom.id})`
    : 'General Indian State DISCOM / SERC Guidance';

  const regulatorBlock = route.matched
    ? `<p><strong>Regulator:</strong> ${escapeHtml(route.regulator.fullName)} (${escapeHtml(
        route.regulator.shortName
      )}) — ${escapeHtml(route.regulator.url)}</p>
       <p><strong>Tariff Order:</strong> ${escapeHtml(
         route.tariffOrder.orderTitle
       )} (Effective: ${escapeHtml(route.tariffOrder.effectiveFrom)} to ${escapeHtml(
         route.tariffOrder.effectiveTo
       )})</p>
       <p><strong>CGRF &amp; Ombudsman:</strong> ${escapeHtml(
         route.cgrfAndOmbudsman.cgrfName
       )} / ${escapeHtml(route.cgrfAndOmbudsman.ombudsmanName)} — ${escapeHtml(
         route.cgrfAndOmbudsman.portalUrl
       )}</p>`
    : `<p><strong>Regulator Directory:</strong> https://forumofregulators.gov.in</p>`;

  const docsListHtml = docs.requiredDocuments
    .map((item) => `<li>${escapeHtml(item)}</li>`)
    .join('');

  const meterBlock = meter
    ? `<section>
         <h2>Pump-Set Meter Issue Safeguards: ${escapeHtml(meter.title)}</h2>
         <ul>${meter.farmerRights.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
       </section>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Agricultural Electricity &amp; Pump-Set Rights Prep Sheet (#3358)</title>
</head>
<body>
  <main>
    <h1>Agricultural Electricity Connection &amp; Pump-Set Tariff Rights Guide</h1>
    <p><strong>Jurisdiction / DISCOM:</strong> ${escapeHtml(discomHeading)}</p>
    <p><strong>Privacy Rule:</strong> ${escapeHtml(NO_CREDENTIALS_POLICY)}</p>
    <section>
      <h2>Regulator, Tariff Order &amp; Grievance Forum Links</h2>
      ${regulatorBlock}
    </section>
    <section>
      <h2>Connection Stage &amp; Status</h2>
      <p><strong>Status:</strong> ${escapeHtml(status.label)}</p>
      <p>${escapeHtml(status.meaning)}</p>
      <p><strong>Next Action:</strong> ${escapeHtml(status.nextAction)}</p>
    </section>
    <section>
      <h2>Category-Specific Document Checklist (${escapeHtml(docs.applicantProfileLabel)})</h2>
      <p><strong>Tariff Category:</strong> ${escapeHtml(docs.tariffCategory.title)}</p>
      <ul>${docsListHtml}</ul>
    </section>
    ${meterBlock}
  </main>
</body>
</html>`;
}

/**
 * Convenience aggregator returning the complete agricultural electricity & pump-set rights package.
 */
export function getAgriElectricityPumpTariffExplainer({
  stateCodeOrName = '',
  discomId = '',
  asOfDate = new Date(),
  statusCode = 'SUBMITTED_PENDING_VERIFICATION',
  daysInCurrentStage = 0,
  requiresLineOrDtExtension = false,
  applicantProfile = 'owner_individual',
  tariffCategoryId = 'METERED_AGRICULTURE_LT',
  waterSource = 'borewell_tubewell',
  groundwaterZone = 'safe_semi_critical',
  submittedDocuments = [],
  meterIssueId = null,
} = {}) {
  const routing = routeByStateDiscomAndTariffOrder({
    stateCodeOrName,
    discomId,
    asOfDate,
  });

  const connectionStatus = explainConnectionStatus({
    statusCode,
    daysInCurrentStage,
    requiresLineOrDtExtension,
  });

  const documentsAndCategory = getCategoryDocumentsAndReadiness({
    applicantProfile,
    tariffCategoryId,
    waterSource,
    groundwaterZone,
    submittedDocuments,
  });

  const meterIssue = meterIssueId ? diagnoseAgriMeterIssue(meterIssueId) : null;

  return {
    metadata: ISSUE_3358_METADATA,
    privacyPolicy: NO_CREDENTIALS_POLICY,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
    routing,
    connectionStatus,
    tariffCategories: PUMP_TARIFF_CATEGORIES,
    documentsAndCategory,
    meterIssue,
    disconnectionAndComplaintSafeguards: DISCONNECTION_AND_COMPLAINT_SAFEGUARDS,
    grievanceEscalationLadder: GRIEVANCE_ESCALATION_LADDER,
  };
}
