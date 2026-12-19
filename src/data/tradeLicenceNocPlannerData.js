/**
 * Municipal Trade Licence Renewal and Multi-Department NOC Dependency Planner Dataset (#3829)
 *
 * Reusable, jurisdiction-aware data structures for municipal authorities,
 * trade licence categories, service workflows (renewal & amendments),
 * conditional multi-department NOC dependencies, dated fee schedules,
 * document checklists, contextual terminology, changed notices, conflicting rules,
 * stale links, and automated test fixtures.
 *
 * Integrity & Privacy Rules:
 * - Every rule, fee, status, and procedure links to an official source & verification timestamp.
 * - Unverified, unlisted, or unpublished entries explicitly declare missing/unavailable status.
 * - Never fabricates eligibility, payment, legal, or approval guarantees.
 * - Never requests OTPs, passwords, Aadhaar, PAN, or document uploads.
 */

export const STALE_SOURCE_MAX_AGE_DAYS = 180;

export const SUPPORTED_FINANCIAL_YEARS = Object.freeze([
  '2026-27',
  '2025-26',
  '2024-25',
]);

export const NON_GUARANTEE_STATEMENT = Object.freeze({
  summary:
    'Planning & procedural guidance only. Completing this checklist does NOT guarantee trade licence issuance, renewal approval, NOC clearance, fee waiver, or legal immunity.',
  legalCaveat:
    'A Municipal Trade Licence regulates commercial trade hygiene and safety; it does NOT establish property title, regularize unauthorized construction, or waive zoning/Master Plan enforcement.',
  paymentCaveat:
    'Do not pay unofficial intermediaries. Pay statutory fees strictly via official Urban Local Body (ULB) or departmental portals after verifying the generated challan.',
});

export const PRIVACY_BY_DEFAULT_NOTICE =
  'Privacy by default: Never enter OTPs, portal passwords, Aadhaar, PAN, GSTIN, bank details, phone numbers, or upload identity documents. Checklist progress stays only on your device when you opt in.';

/**
 * Reusable jurisdiction-aware authority registry.
 */
export const MUNICIPAL_AUTHORITIES = Object.freeze([
  {
    jurisdictionId: 'IN-DL-MCD',
    state: 'Delhi (NCT)',
    city: 'Delhi',
    authorityName: 'Municipal Corporation of Delhi (MCD)',
    department: 'Factory & General Trade Licensing / Health Department',
    statutoryAct: 'Delhi Municipal Corporation Act, 1957 (Sections 417, 421, 422)',
    portalName: 'MCD Unified Citizen Portal',
    portalUrl: 'https://mcdonline.nic.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '03-31',
      label: '1 January to 31 March each financial year',
    },
    lateFeeRule:
      'Statutory penal surcharge applies from 1 April onwards; inspection may be triggered if lapsed beyond 12 months.',
    processingEstimateDays: '7 to 15 working days (same-day provisional under self-certification for eligible non-polluting trades)',
    sourceProvenance: {
      sourceId: 'src-mcd-dmc-1957',
      sourceTitle: 'MCD General & Health Trade Licensing Citizen Charter',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'MCD/TL/EODB/2026-27/04',
      verificationTimestamp: '2026-11-15T10:00:00Z',
      lastCheckedTimestamp: '2026-11-15T10:00:00Z',
      officialDomain: 'mcdonline.nic.in',
    },
  },
  {
    jurisdictionId: 'IN-MH-BMC',
    state: 'Maharashtra',
    city: 'Mumbai',
    authorityName: 'Brihanmumbai Municipal Corporation (BMC / MCGM)',
    department: 'Public Health Department / Shops & Licence Division',
    statutoryAct: 'Mumbai Municipal Corporation Act, 1888 (Section 394 & Schedule M)',
    portalName: 'BMC Citizen Facilitation Portal',
    portalUrl: 'https://portal.mcgm.gov.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '03-31',
      label: '1 January to 31 March (or 30 days prior to multi-year validity expiry)',
    },
    lateFeeRule:
      'Compounding late surcharge per month of delay levied under Section 394 of the MMC Act, 1888.',
    processingEstimateDays: '15 to 30 working days under Maharashtra Right to Public Services Act',
    sourceProvenance: {
      sourceId: 'src-bmc-sec394',
      sourceTitle: 'BMC Section 394 Trade Licence & Fire Compliance Portal',
      sourceUrl: 'https://portal.mcgm.gov.in',
      circularRef: 'BMC/PH/394/2026/12',
      verificationTimestamp: '2026-11-12T09:30:00Z',
      lastCheckedTimestamp: '2026-11-12T09:30:00Z',
      officialDomain: 'portal.mcgm.gov.in',
    },
  },
  {
    jurisdictionId: 'IN-KA-BBMP',
    state: 'Karnataka',
    city: 'Bengaluru',
    authorityName: 'Bruhat Bengaluru Mahanagara Palike (BBMP)',
    department: 'Health Department / Trade Licence Wing',
    statutoryAct: 'BBMP Act, 2020 & Karnataka Municipal Corporations Act, 1976 (Section 343 / Schedule X)',
    portalName: 'BBMP Trade Licence & Sakala Portal',
    portalUrl: 'https://bbmptax.karnataka.gov.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '02-28',
      label: '1 January to 28 February (29 February in leap years) without penalty; 1–31 March with late surcharge',
    },
    lateFeeRule:
      '25% penalty on renewals filed in March; 50% to 100% penal fee from 1 April under BBMP Schedule X.',
    processingEstimateDays: '14 to 21 working days (Sakala SLA)',
    sourceProvenance: {
      sourceId: 'src-bbmp-sakala',
      sourceTitle: 'BBMP Health Wing Trade Licence Schedule X Notification',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      circularRef: 'BBMP/HLTH/TL/2026-27/09',
      verificationTimestamp: '2026-11-10T11:15:00Z',
      lastCheckedTimestamp: '2026-11-10T11:15:00Z',
      officialDomain: 'bbmptax.karnataka.gov.in',
    },
  },
  {
    jurisdictionId: 'IN-TN-GCC',
    state: 'Tamil Nadu',
    city: 'Chennai',
    authorityName: 'Greater Chennai Corporation (GCC)',
    department: 'Revenue & Public Health Department',
    statutoryAct: 'Tamil Nadu Urban Local Bodies Act, 1998 & Rules, 2023 (Section 114)',
    portalName: 'GCC Online Trade Licence Portal',
    portalUrl: 'https://chennaicorporation.gov.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2023-06-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '03-31',
      label: '1 January to 31 March annually under TNULB Rules 2023',
    },
    lateFeeRule:
      '25% to 50% statutory late fee applied after 31 March under Tamil Nadu Urban Local Bodies Rules, 2023.',
    processingEstimateDays: '15 to 30 working days',
    sourceProvenance: {
      sourceId: 'src-gcc-tnulb-2023',
      sourceTitle: 'Greater Chennai Corporation Trade Licence Rules 2023',
      sourceUrl: 'https://chennaicorporation.gov.in',
      circularRef: 'GCC/REV/TL/2026/02',
      verificationTimestamp: '2026-11-08T08:45:00Z',
      lastCheckedTimestamp: '2026-11-08T08:45:00Z',
      officialDomain: 'chennaicorporation.gov.in',
    },
  },
  {
    jurisdictionId: 'IN-TG-GHMC',
    state: 'Telangana',
    city: 'Hyderabad',
    authorityName: 'Greater Hyderabad Municipal Corporation (GHMC)',
    department: 'Health & Sanitation / TS-bPASS Trade Wing',
    statutoryAct: 'GHMC Act, 1955 & TS-bPASS Act, 2020',
    portalName: 'GHMC Online Trade Licence Services',
    portalUrl: 'https://www.ghmc.gov.in',
    linkStatus: 'stale',
    serviceStatus: 'partial',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '03-31',
      label: '1 January to 31 March annually',
    },
    lateFeeRule:
      '25% penalty after 31 March; 50% penalty beyond 31 May per GHMC Trade Licence schedule.',
    processingEstimateDays: '7 to 21 working days (provisional online renewal; surrender module under portal migration)',
    sourceProvenance: {
      sourceId: 'src-ghmc-tsbpass',
      sourceTitle: 'GHMC Trade Licence & TS-bPASS Portal Notice',
      sourceUrl: 'https://www.ghmc.gov.in',
      circularRef: 'GHMC/TL/2026/18',
      verificationTimestamp: '2026-10-28T12:00:00Z',
      lastCheckedTimestamp: '2026-11-18T14:00:00Z',
      officialDomain: 'ghmc.gov.in',
      staleLinkReason:
        'Legacy direct sub-portal URL redirected during TS-bPASS migration; verify current link from main ghmc.gov.in menu.',
    },
  },
  {
    jurisdictionId: 'IN-WB-KMC',
    state: 'West Bengal',
    city: 'Kolkata',
    authorityName: 'Kolkata Municipal Corporation (KMC)',
    department: 'Licence Department (Certificate of Enlistment)',
    statutoryAct: 'Kolkata Municipal Corporation Act, 1980 (Section 199)',
    portalName: 'KMC Certificate of Enlistment e-Services',
    portalUrl: 'https://www.kmcgov.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: '04-01',
      endMonthDay: '07-31',
      label: '1 April to 31 July for Certificate of Enlistment renewal (1-year or 3-year cycle)',
    },
    lateFeeRule:
      'Statutory interest and fine levied on Certificate of Enlistment renewals submitted after the notified cutoff.',
    processingEstimateDays: 'Instant provisional C.E. for non-offensive retail; 15 to 30 days where NOC inspection applies',
    sourceProvenance: {
      sourceId: 'src-kmc-ce-199',
      sourceTitle: 'KMC Licence Department Certificate of Enlistment Guidelines',
      sourceUrl: 'https://www.kmcgov.in',
      circularRef: 'KMC/LIC/199/2026-27',
      verificationTimestamp: '2026-11-05T10:30:00Z',
      lastCheckedTimestamp: '2026-11-05T10:30:00Z',
      officialDomain: 'kmcgov.in',
    },
  },
  {
    jurisdictionId: 'IN-UNLISTED-ULB',
    state: 'Other / Unlisted State',
    city: 'Unlisted Municipality / Nagar Palika',
    authorityName: 'Local Municipal Corporation / Council / Nagar Panchayat (Unlisted)',
    department: 'Not specified by the linked official source.',
    statutoryAct: 'Applicable State Municipal Corporation / Municipalities Act',
    portalName: 'State Urban Development Portal (Unverified)',
    portalUrl: null,
    linkStatus: 'unavailable',
    serviceStatus: 'unavailable',
    effectiveFrom: '2024-01-01',
    effectiveTo: null,
    financialYear: '2026-27',
    renewalWindow: {
      startMonthDay: null,
      endMonthDay: null,
      label: 'Not specified by the linked official source.',
    },
    lateFeeRule: 'Not specified by the linked official source.',
    processingEstimateDays: 'Not specified by the linked official source.',
    sourceProvenance: {
      sourceId: 'src-unlisted-ulb',
      sourceTitle: 'Unlisted Urban Local Body Fallback Notice',
      sourceUrl: null,
      circularRef: null,
      verificationTimestamp: null,
      lastCheckedTimestamp: null,
      officialDomain: null,
    },
  },
]);

/**
 * Reusable trade service workflows (renewal, amendments, closure, fresh planning).
 */
export const TRADE_SERVICE_TYPES = Object.freeze([
  {
    serviceId: 'renewal',
    label: 'Annual / Multi-Year Trade Licence Renewal',
    plainLabel: 'Renew an existing trade licence before expiry',
    description:
      'Periodic renewal for an unchanged trade activity, premises, and ownership structure within the municipal renewal window.',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    unavailableInJurisdictions: ['IN-UNLISTED-ULB'],
    sourceProvenance: {
      sourceId: 'src-svc-renewal',
      sourceTitle: 'ULB Standard Trade Licence Renewal Procedure',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    serviceId: 'amendment_address',
    label: 'Premises Relocation / Address Amendment',
    plainLabel: 'Move your shop or establishment to a new address',
    description:
      'Updates licensed premises address or zone. Often requires fresh zoning check, new lease/property tax proof, and re-issued site NOCs.',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    unavailableInJurisdictions: ['IN-UNLISTED-ULB'],
    sourceProvenance: {
      sourceId: 'src-svc-addr-amend',
      sourceTitle: 'ULB Premises Modification & Address Amendment Rules',
      sourceUrl: 'https://portal.mcgm.gov.in',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    serviceId: 'amendment_constitution',
    label: 'Ownership / Partner / Director Constitution Amendment',
    plainLabel: 'Change proprietor, partner, or authorized company director',
    description:
      'Amends licensee entity details after partnership reconstitution, succession, or board resolution without altering premises.',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    unavailableInJurisdictions: ['IN-UNLISTED-ULB'],
    sourceProvenance: {
      sourceId: 'src-svc-const-amend',
      sourceTitle: 'ULB Licensee Constitution Modification Checklist',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    serviceId: 'amendment_expansion',
    label: 'Trade Category / Area / Motor HP Expansion Amendment',
    plainLabel: 'Add a trade activity, expand floor area, or increase motor power (HP)',
    description:
      'Modifies trade schedule class, covered carpet area, or installed horsepower; frequently triggers new Fire, SPCB, or Electrical NOCs.',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    unavailableInJurisdictions: ['IN-UNLISTED-ULB'],
    sourceProvenance: {
      sourceId: 'src-svc-exp-amend',
      sourceTitle: 'ULB Trade Schedule & Power Capacity Expansion Rules',
      sourceUrl: 'https://chennaicorporation.gov.in',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    serviceId: 'surrender_closure',
    label: 'Trade Closure & Licence Surrender Acknowledgement',
    plainLabel: 'Close business and obtain official surrender receipt',
    description:
      'Formally surrenders an active licence with zero-dues clearance so trailing renewal fees and penalties stop accruing.',
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    unavailableInJurisdictions: ['IN-UNLISTED-ULB', 'IN-TG-GHMC'],
    unavailableReasonByJurisdiction: {
      'IN-TG-GHMC':
        'Online trade licence surrender module is currently unavailable during GHMC portal transition; file physical surrender application with Ward Circle Office and obtain stamped acknowledgement.',
    },
    sourceProvenance: {
      sourceId: 'src-svc-closure',
      sourceTitle: 'ULB Licence Surrender & Trailing Demand Prevention Guide',
      sourceUrl: 'https://www.ghmc.gov.in',
      verificationTimestamp: '2026-10-28T12:00:00Z',
    },
  },
]);

/**
 * City-specific trade licence categories.
 */
export const TRADE_LICENCE_CATEGORIES = Object.freeze([
  {
    categoryId: 'retail_general',
    label: 'Retail Store & General Merchandising',
    plainLabel: 'Grocery, apparel, pharmacy retail, stationery, or hardware store',
    riskTier: 'low',
    cityScheduleMap: {
      'IN-DL-MCD': 'General Trade Schedule — Retail Shop (Non-Polluting)',
      'IN-MH-BMC': 'Section 394 Non-Hazardous Retail Trade',
      'IN-KA-BBMP': 'Schedule X — General Commercial Retail',
      'IN-TN-GCC': 'TNULB Rules 2023 — Category A Retail',
      'IN-TG-GHMC': 'GHMC General Commercial Store',
      'IN-WB-KMC': 'Section 199 Certificate of Enlistment (Retail)',
    },
    sourceProvenance: {
      sourceId: 'src-cat-retail',
      sourceTitle: 'Municipal General Trade Classification Matrix',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    categoryId: 'eating_house',
    label: 'Eating House, Restaurant, Bakery & Cloud Kitchen',
    plainLabel: 'Food preparation, restaurant dining, bakery, sweet shop, or delivery kitchen',
    riskTier: 'moderate_high',
    cityScheduleMap: {
      'IN-DL-MCD': 'Health Trade Licence — Eating House / Catering Establishment',
      'IN-MH-BMC': 'Section 394 Eating House & Grade-I/II Health Licence',
      'IN-KA-BBMP': 'Schedule X — Hotel, Restaurant & Bakery Trade',
      'IN-TN-GCC': 'TNULB Rules 2023 — Food & Hospitality Trade',
      'IN-TG-GHMC': 'GHMC Food Establishment & Eating House Licence',
      'IN-WB-KMC': 'Section 199 C.E. (Food & Eatery — Health Clearance)',
    },
    sourceProvenance: {
      sourceId: 'src-cat-eating',
      sourceTitle: 'ULB Health Trade & Eating House Classification Rules',
      sourceUrl: 'https://portal.mcgm.gov.in',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    categoryId: 'light_manufacturing',
    label: 'Light Manufacturing, Fabrication & Motor-Driven Workshop',
    plainLabel: 'Small workshop, printing press, packaging, carpentry, or motor-driven unit',
    riskTier: 'high',
    cityScheduleMap: {
      'IN-DL-MCD': 'Factory / Household Industrial Trade Licence (HP-linked)',
      'IN-MH-BMC': 'Section 394 Manufacturing & Motive Power Trade',
      'IN-KA-BBMP': 'Schedule X — Industrial Workshop / Motive Power Trade',
      'IN-TN-GCC': 'TNULB Rules 2023 — Mechanical & Fabrication Workshop',
      'IN-TG-GHMC': 'GHMC Industrial & Motor-Driven Establishment',
      'IN-WB-KMC': 'Section 199 C.E. (Workshop / Manufacturing Unit)',
    },
    sourceProvenance: {
      sourceId: 'src-cat-mfg',
      sourceTitle: 'ULB Factory & Motive-Power Trade Classification',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    categoryId: 'wellness_clinic',
    label: 'Salon, Spa, Fitness Centre & Outpatient Clinic',
    plainLabel: 'Barber shop, beauty parlour, gym, dental or diagnostic clinic',
    riskTier: 'moderate',
    cityScheduleMap: {
      'IN-DL-MCD': 'Health Trade Licence — Salon / Clinic / Wellness',
      'IN-MH-BMC': 'Section 394 Lodging / Wellness / Health Trade',
      'IN-KA-BBMP': 'Schedule X — Personal Care & Health Clinic',
      'IN-TN-GCC': 'TNULB Rules 2023 — Wellness & Personal Care',
      'IN-TG-GHMC': 'GHMC Salon / Clinic Trade Category',
      'IN-WB-KMC': 'Section 199 C.E. (Personal Care / Clinic)',
    },
    sourceProvenance: {
      sourceId: 'src-cat-wellness',
      sourceTitle: 'ULB Health & Personal Care Trade Schedule',
      sourceUrl: 'https://chennaicorporation.gov.in',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    categoryId: 'hazardous_storage',
    label: 'Hazardous, Chemical, LPG & Cold Storage Warehouse',
    plainLabel: 'Storing fuels, solvents, paints, LPG cylinders, or large cold-storage plant',
    riskTier: 'high',
    cityScheduleMap: {
      'IN-DL-MCD': 'Dangerous & Offensive Trade Schedule (Section 417)',
      'IN-MH-BMC': 'Section 394 Schedule M — Combustible & Hazardous Storage',
      'IN-KA-BBMP': 'Schedule X — Dangerous Goods & Cold Storage',
      'IN-TN-GCC': 'TNULB Rules 2023 — Hazardous Materials Trade',
      'IN-TG-GHMC': 'GHMC Dangerous & Offensive Goods Storage',
      'IN-WB-KMC': 'Section 199 C.E. (Hazardous / Godown Trade)',
    },
    sourceProvenance: {
      sourceId: 'src-cat-hazardous',
      sourceTitle: 'Municipal Dangerous & Offensive Trades Schedule',
      sourceUrl: 'https://portal.mcgm.gov.in',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
]);

/**
 * Multi-department conditional NOC dependency rules (DAG).
 */
export const NOC_DEPARTMENT_RULES = Object.freeze([
  {
    nocId: 'zoning_property_tax_clearance',
    departmentName: 'Municipal Town Planning & Property Tax Wing',
    clearanceName: 'Land-Use Permissibility & Property Tax Zero-Dues Clearance',
    plainExplanation:
      'Confirms the shop road/zone allows commercial activity (or mixed-use conversion is paid) and municipal property tax dues are up to date.',
    dependencyStage: 'prerequisite',
    dependsOn: [],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      alwaysRequiredForActiveServices: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application', 'surrender_closure'],
    },
    jurisdictionOverrides: {
      'IN-DL-MCD': 'Includes MCD Mixed-Use / Conversion & Parking Charge receipt on notified streets.',
      'IN-KA-BBMP': 'Requires current-year BBMP Property Tax SAS receipt & PID/Khata reference.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-zoning',
      sourceTitle: 'ULB Master Plan Land-Use & Property Tax Clearance Requirement',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'UD/MPD-2041/MIXED-USE',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    nocId: 'fire_noc',
    departmentName: 'State Fire & Emergency Services',
    clearanceName: 'Fire Safety Certificate / Provisional or Final Fire NOC',
    plainExplanation:
      'Verifies exits, extinguishers, sprinklers, and fire clearance before municipal trade renewal or expansion is granted.',
    dependencyStage: 'external_clearance',
    dependsOn: ['zoning_property_tax_clearance'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['eating_house', 'hazardous_storage'],
      minAreaSqFt: 500,
      hasCookingOrFlame: true,
      hasHazardousMaterials: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-DL-MCD': 'Delhi Fire Service (DFS) NOC mandatory for eating houses >= 50 seats or premises > 90 sq. m / hazardous storage.',
      'IN-MH-BMC': 'Mumbai Fire Brigade (MFB) NOC mandatory under MMC Act Section 394 & Maharashtra Fire Prevention Act.',
      'IN-KA-BBMP': 'Karnataka State Fire & Emergency Services clearance required for high-rise/assembly/hazardous units.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-fire',
      sourceTitle: 'National Building Code (NBC) Part 4 & State Fire NOC Mandate',
      sourceUrl: 'https://portal.mcgm.gov.in',
      circularRef: 'MFB/NOC/394/2026',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    nocId: 'fssai_licence',
    departmentName: 'Food Safety and Standards Authority of India (FSSAI / FoSCoS)',
    clearanceName: 'FSSAI Registration / State or Central Food Licence',
    plainExplanation:
      'Mandatory central food-safety clearance for any premises cooking, baking, storing, or selling edible items.',
    dependencyStage: 'external_clearance',
    dependsOn: ['zoning_property_tax_clearance'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['eating_house'],
      hasFoodHandling: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_constitution', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-DL-MCD': 'MCD Health Trade portal cross-checks active 14-digit FoSCoS number before eating-house renewal.',
      'IN-TN-GCC': 'GCC verifies active FSSAI certificate alongside Sanitary Inspector inspection.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-fssai',
      sourceTitle: 'Food Safety and Standards Act, 2006 — FoSCoS Licensing Rules',
      sourceUrl: 'https://foscos.fssai.gov.in',
      circularRef: 'FSSAI/REG/2026-01',
      verificationTimestamp: '2026-11-05T10:00:00Z',
    },
  },
  {
    nocId: 'spcb_consent',
    departmentName: 'State Pollution Control Board (SPCB / DPCC / MPCB / KSPCB)',
    clearanceName: 'Consent to Establish (CTE) / Consent to Operate (CTO)',
    plainExplanation:
      'Environmental clearance checking effluent discharge, noise, fumes, and Red/Orange/Green industrial category compliance.',
    dependencyStage: 'external_clearance',
    dependsOn: ['zoning_property_tax_clearance'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['light_manufacturing', 'hazardous_storage'],
      minMotorHp: 5,
      hasHazardousMaterials: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-DL-MCD': 'DPCC Consent under White/Green/Orange classification required prior to MCD Factory/Trade renewal.',
      'IN-KA-BBMP': 'KSPCB Consent to Operate required for workshops and kitchens exceeding municipal discharge thresholds.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-spcb',
      sourceTitle: 'CPCB / State Pollution Control Board CTE & CTO Categorization',
      sourceUrl: 'https://www.dpcc.delhigovt.nic.in',
      circularRef: 'CPCB/CTO/2025-26',
      verificationTimestamp: '2026-11-06T09:00:00Z',
    },
  },
  {
    nocId: 'police_eating_noc',
    departmentName: 'Jurisdictional Police Licensing / Commissionerate',
    clearanceName: 'Police Eating-House / Late-Night Public Place Clearance',
    plainExplanation:
      'Public-order and CCTV/parking suitability NOC required for restaurants, dine-in eateries, and late-night commercial venues.',
    dependencyStage: 'external_clearance',
    dependsOn: ['fire_noc'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['eating_house'],
      lateNightAfter11Pm: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-DL-MCD': 'Delhi Police Licensing Unit Eating House Registration (linked via MHA single-window portal).',
      'IN-MH-BMC': 'Mumbai Police Eating House / Late-Night Permit where applicable.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-police',
      sourceTitle: 'Municipal & Police Eating-House Coordination Guidelines',
      sourceUrl: 'https://licensing.delhipolice.gov.in',
      circularRef: 'DP/LIC/EH/2026',
      verificationTimestamp: '2026-11-04T11:00:00Z',
    },
  },
  {
    nocId: 'electrical_structural_noc',
    departmentName: 'Chartered Structural Engineer & State Electrical Inspectorate',
    clearanceName: 'Structural Stability & High-Load Motor HP Safety Certificate',
    plainExplanation:
      'Certifies building load safety and electrical protection when heavy machinery, DG sets, or >= 5 HP motors are installed.',
    dependencyStage: 'external_clearance',
    dependsOn: ['zoning_property_tax_clearance'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['light_manufacturing', 'hazardous_storage'],
      minMotorHp: 5,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-TN-GCC': 'GCC requires licensed engineer stability certificate for machinery exceeding 5 HP under TNULB Rules 2023.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-electrical',
      sourceTitle: 'State Electrical Inspectorate & Structural Safety Rules',
      sourceUrl: 'https://chennaicorporation.gov.in',
      circularRef: 'TNULB/MECH/2023',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    nocId: 'biomedical_waste_auth',
    departmentName: 'State Pollution Control Board — Bio-Medical Waste Cell',
    clearanceName: 'Bio-Medical Waste Management Authorization & CBMWTF Tie-Up',
    plainExplanation:
      'Required for clinics, dental practices, or diagnostic centres generating clinical/sharps waste before trade licence renewal.',
    dependencyStage: 'external_clearance',
    dependsOn: ['zoning_property_tax_clearance'],
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    triggerCondition: {
      categories: ['wellness_clinic'],
      generatesBiomedicalWaste: true,
      serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    },
    jurisdictionOverrides: {
      'IN-KA-BBMP': 'BBMP Health Wing checks active KSPCB Bio-Medical Waste authorization for outpatient clinics.',
    },
    sourceProvenance: {
      sourceId: 'src-noc-bmw',
      sourceTitle: 'Bio-Medical Waste Management Rules, 2016 (As Amended)',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      circularRef: 'BMW/2016/SPCB',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
]);

/**
 * Dated fee schedules indexed by jurisdiction, financial year, and category.
 * Missing or unlisted entries are marked explicitly as not_specified.
 */
export const DATED_FEE_SCHEDULES = Object.freeze([
  {
    scheduleId: 'fee-mcd-2026-27-retail',
    jurisdictionId: 'IN-DL-MCD',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'retail_general',
    serviceIds: ['renewal', 'new_application'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Up to 20 sq. m (approx. 215 sq. ft.)', maxAreaSqFt: 215, baseFeeInr: 1200 },
      { label: '21 to 50 sq. m (216–538 sq. ft.)', maxAreaSqFt: 538, baseFeeInr: 2500 },
      { label: 'Above 50 sq. m (>538 sq. ft.)', maxAreaSqFt: null, baseFeeInr: 5000 },
    ],
    amendmentFeeNote: 'Address or constitution amendment fee is 25% of annual schedule fee or Rs. 500 minimum (verify portal challan).',
    latePenaltyRule: '10% per month surcharge after 31 March; verify exact portal assessment before payment.',
    sourceProvenance: {
      sourceId: 'src-fee-mcd-2627',
      sourceTitle: 'MCD Trade Licence Fee Schedule FY 2026-27',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'MCD/FIN/TL/2026-27',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    scheduleId: 'fee-mcd-2025-26-retail',
    jurisdictionId: 'IN-DL-MCD',
    financialYear: '2025-26',
    effectiveFrom: '2025-04-01',
    effectiveTo: '2026-03-31',
    categoryId: 'retail_general',
    serviceIds: ['renewal', 'new_application'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Up to 20 sq. m (approx. 215 sq. ft.)', maxAreaSqFt: 215, baseFeeInr: 1100 },
      { label: '21 to 50 sq. m (216–538 sq. ft.)', maxAreaSqFt: 538, baseFeeInr: 2300 },
      { label: 'Above 50 sq. m (>538 sq. ft.)', maxAreaSqFt: null, baseFeeInr: 4600 },
    ],
    amendmentFeeNote: 'FY 2025-26 schedule — superseded on 2026-04-01.',
    latePenaltyRule: 'Statutory surcharge applicable after 31 March 2026.',
    sourceProvenance: {
      sourceId: 'src-fee-mcd-2526',
      sourceTitle: 'MCD Trade Licence Fee Schedule FY 2025-26',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'MCD/FIN/TL/2025-26',
      verificationTimestamp: '2026-05-01T10:00:00Z',
    },
  },
  {
    scheduleId: 'fee-mcd-2026-27-eating',
    jurisdictionId: 'IN-DL-MCD',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'eating_house',
    serviceIds: ['renewal', 'new_application', 'amendment_expansion'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Small eatery / takeaway up to 500 sq. ft.', maxAreaSqFt: 500, baseFeeInr: 6000 },
      { label: 'Restaurant / bakery 501 to 1,500 sq. ft.', maxAreaSqFt: 1500, baseFeeInr: 12000 },
      { label: 'Large dining / banquet > 1,500 sq. ft.', maxAreaSqFt: null, baseFeeInr: 25000 },
    ],
    amendmentFeeNote: 'Seating or cooking-area expansion assessed pro-rata on upgraded slab.',
    latePenaltyRule: 'Late surcharge applies after 31 March; Health Trade inspection triggered if lapsed > 1 year.',
    sourceProvenance: {
      sourceId: 'src-fee-mcd-eating-2627',
      sourceTitle: 'MCD Health Trade Eating House Fee Schedule FY 2026-27',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'MCD/HLTH/TL/2026-27',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    scheduleId: 'fee-bmc-2026-27-eating',
    jurisdictionId: 'IN-MH-BMC',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'eating_house',
    serviceIds: ['renewal', 'new_application', 'amendment_address', 'amendment_expansion'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Grade-II eatery up to 500 sq. ft.', maxAreaSqFt: 500, baseFeeInr: 5500 },
      { label: 'Grade-I restaurant 501 to 1,500 sq. ft.', maxAreaSqFt: 1500, baseFeeInr: 11500 },
      { label: 'Large hospitality > 1,500 sq. ft.', maxAreaSqFt: null, baseFeeInr: 22000 },
    ],
    amendmentFeeNote: 'Schedule M amendment processing fee assessed separately on BMC portal.',
    latePenaltyRule: 'Monthly compounding fine under MMC Act Section 394.',
    sourceProvenance: {
      sourceId: 'src-fee-bmc-2627',
      sourceTitle: 'BMC Schedule M Eating House Tariff FY 2026-27',
      sourceUrl: 'https://portal.mcgm.gov.in',
      circularRef: 'BMC/LIC/M/2026-27',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    scheduleId: 'fee-bbmp-2026-27-retail',
    jurisdictionId: 'IN-KA-BBMP',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'retail_general',
    serviceIds: ['renewal', 'new_application'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Retail store up to 200 sq. ft.', maxAreaSqFt: 200, baseFeeInr: 1500 },
      { label: 'Retail store 201 to 600 sq. ft.', maxAreaSqFt: 600, baseFeeInr: 3500 },
      { label: 'Retail store > 600 sq. ft.', maxAreaSqFt: null, baseFeeInr: 7500 },
    ],
    amendmentFeeNote: 'Ownership/address amendments assessed per BBMP zonal portal tariff.',
    latePenaltyRule: '25% late penalty in March; 50%+ surcharge from 1 April onwards.',
    sourceProvenance: {
      sourceId: 'src-fee-bbmp-2627',
      sourceTitle: 'BBMP Schedule X Trade Licence Fee Tariff FY 2026-27',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      circularRef: 'BBMP/REV/X/2026-27',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    scheduleId: 'fee-gcc-2026-27-mfg',
    jurisdictionId: 'IN-TN-GCC',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'light_manufacturing',
    serviceIds: ['renewal', 'amendment_expansion', 'new_application'],
    feeStatus: 'verified_schedule',
    currency: 'INR',
    slabs: [
      { label: 'Workshop up to 5 HP & 500 sq. ft.', maxAreaSqFt: 500, baseFeeInr: 3500 },
      { label: 'Workshop > 5 HP or 501–1,500 sq. ft.', maxAreaSqFt: 1500, baseFeeInr: 8500 },
      { label: 'Large unit > 1,500 sq. ft.', maxAreaSqFt: null, baseFeeInr: 16000 },
    ],
    amendmentFeeNote: 'HP expansion requires differential slab payment + stability certificate.',
    latePenaltyRule: '25%–50% late fee after 31 March under TNULB Rules 2023.',
    sourceProvenance: {
      sourceId: 'src-fee-gcc-2627',
      sourceTitle: 'GCC TNULB Rules 2023 Trade & Machinery Fee Table',
      sourceUrl: 'https://chennaicorporation.gov.in',
      circularRef: 'GCC/TNULB/2026-27',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    scheduleId: 'fee-kmc-2026-27-unspecified',
    jurisdictionId: 'IN-WB-KMC',
    financialYear: '2026-27',
    effectiveFrom: '2026-04-01',
    effectiveTo: '2027-03-31',
    categoryId: 'hazardous_storage',
    serviceIds: ['renewal', 'new_application'],
    feeStatus: 'not_specified',
    currency: 'INR',
    slabs: [],
    amendmentFeeNote: 'Not specified by the linked official source.',
    latePenaltyRule: 'Assessed individually against premises annual valuation and West Bengal Fire NOC class; verify on KMC portal.',
    sourceProvenance: {
      sourceId: 'src-fee-kmc-unspec',
      sourceTitle: 'KMC Section 199 Assessment Note',
      sourceUrl: 'https://www.kmcgov.in',
      circularRef: 'KMC/LIC/VAL/2026',
      verificationTimestamp: '2026-11-05T10:30:00Z',
    },
  },
]);

/**
 * Document checklist items linked to services, conditional NOCs, and sources.
 */
export const DOCUMENT_CHECKLIST_ITEMS = Object.freeze([
  {
    docId: 'doc-prev-licence',
    title: 'Previous Municipal Trade Licence & Latest Fee Challan Receipt',
    plainHint: 'Keep the licence number and last paid challan receipt ready (do not upload to CivicBridge).',
    requirementLevel: 'mandatory',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_constitution', 'amendment_expansion', 'surrender_closure'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'ULB Renewal & Amendment Standard Checklist',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    docId: 'doc-property-tax-occupancy',
    title: 'Premises Occupancy Proof & Latest Property Tax Paid Receipt',
    plainHint: 'Registered rent/lease agreement + landlord NOC (if rented) OR ownership/property tax zero-dues receipt (if owned).',
    requirementLevel: 'mandatory',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'zoning_property_tax_clearance',
    sourceProvenance: {
      sourceTitle: 'ULB Premises Occupancy & Tax Zero-Dues Rule',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    docId: 'doc-commercial-utility',
    title: 'Recent Commercial Electricity / Water Bill (Sanctioned Load Match)',
    plainHint: 'Must reflect commercial tariff and connected kW/HP load matching the declared machinery.',
    requirementLevel: 'mandatory',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application', 'surrender_closure'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'ULB Commercial Utility Verification Rule',
      sourceUrl: 'https://chennaicorporation.gov.in',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    docId: 'doc-key-plan',
    title: 'Dimensioned Premises Key Plan & Floor Layout Sketch',
    plainHint: 'Shows carpet area (sq. ft./sq. m.), entrance, kitchen/storage partition, and emergency exit widths.',
    requirementLevel: 'mandatory',
    serviceTypes: ['amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'ULB Premises Layout Specification',
      sourceUrl: 'https://portal.mcgm.gov.in',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    docId: 'doc-constitution-deed',
    title: 'Amended Partnership Deed / Board Resolution / Succession Certificate',
    plainHint: 'Required when adding/removing partners, changing directors, or transferring proprietorship after succession.',
    requirementLevel: 'conditional',
    serviceTypes: ['amendment_constitution'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'ULB Entity Constitution Amendment Evidence List',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    docId: 'doc-surrender-application',
    title: 'Signed Surrender Application & Final Utility Zero-Dues Affidavit',
    plainHint: 'Submit formally and archive the dated/stamped Surrender Acknowledgement Receipt to halt future tax/fee demands.',
    requirementLevel: 'conditional',
    serviceTypes: ['surrender_closure'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'ULB Closure & Surrender Acknowledgement Procedure',
      sourceUrl: 'https://www.ghmc.gov.in',
      verificationTimestamp: '2026-10-28T12:00:00Z',
    },
  },
  {
    docId: 'doc-fire-noc-cert',
    title: 'Valid Fire Safety Certificate / Fire NOC Copy',
    plainHint: 'Issued by the State Fire Service after inspection of extinguishers, hydrants, and egress width.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'fire_noc',
    sourceProvenance: {
      sourceTitle: 'State Fire NOC Mandate',
      sourceUrl: 'https://portal.mcgm.gov.in',
      verificationTimestamp: '2026-11-12T09:30:00Z',
    },
  },
  {
    docId: 'doc-fssai-cert',
    title: 'Active FSSAI Food Safety Registration / Licence Copy',
    plainHint: 'Ensure FSSAI premises address and validity match the municipal renewal year.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_constitution', 'amendment_expansion', 'new_application'],
    linkedNocId: 'fssai_licence',
    sourceProvenance: {
      sourceTitle: 'FoSCoS FSSAI Licensing Linkage',
      sourceUrl: 'https://foscos.fssai.gov.in',
      verificationTimestamp: '2026-11-05T10:00:00Z',
    },
  },
  {
    docId: 'doc-spcb-consent',
    title: 'SPCB / DPCC Consent to Establish (CTE) & Consent to Operate (CTO)',
    plainHint: 'Ensure consent capacity and pollutant category match current workshop/kitchen equipment.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'spcb_consent',
    sourceProvenance: {
      sourceTitle: 'SPCB Consent Requirements for Municipal Trades',
      sourceUrl: 'https://www.dpcc.delhigovt.nic.in',
      verificationTimestamp: '2026-11-06T09:00:00Z',
    },
  },
  {
    docId: 'doc-police-noc',
    title: 'Jurisdictional Police Eating-House / Late-Night NOC',
    plainHint: 'Keep valid police clearance and CCTV compliance declaration for dine-in / late-night venues.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'police_eating_noc',
    sourceProvenance: {
      sourceTitle: 'Police Eating-House Clearance Rules',
      sourceUrl: 'https://licensing.delhipolice.gov.in',
      verificationTimestamp: '2026-11-04T11:00:00Z',
    },
  },
  {
    docId: 'doc-electrical-stability',
    title: 'Chartered Engineer Structural Stability & Motor HP Certificate',
    plainHint: 'Verifies building load safety for machinery >= 5 HP or heavy commercial generators.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'electrical_structural_noc',
    sourceProvenance: {
      sourceTitle: 'TNULB / ULB Machinery Stability Certificate Rule',
      sourceUrl: 'https://chennaicorporation.gov.in',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    docId: 'doc-bmw-auth',
    title: 'Bio-Medical Waste (BMW) Authorization & CBMWTF Agreement',
    plainHint: 'Mandatory tie-up with an authorized Common Bio-Medical Waste Treatment Facility for clinics.',
    requirementLevel: 'conditional',
    serviceTypes: ['renewal', 'amendment_address', 'amendment_expansion', 'new_application'],
    linkedNocId: 'biomedical_waste_auth',
    sourceProvenance: {
      sourceTitle: 'Bio-Medical Waste Management Rules, 2016',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    docId: 'doc-udyam-optional',
    title: 'Udyam MSME Certificate (Optional Supporting Record)',
    plainHint: 'Optional unless claiming a state-notified micro-enterprise processing priority or concession.',
    requirementLevel: 'optional',
    serviceTypes: ['renewal', 'amendment_address', 'new_application'],
    linkedNocId: null,
    sourceProvenance: {
      sourceTitle: 'MSME Udyam Portal',
      sourceUrl: 'https://udyamregistration.gov.in',
      verificationTimestamp: '2026-11-01T10:00:00Z',
    },
  },
]);

/**
 * Contextual terminology definitions for plain-language clarity.
 */
export const CONTEXTUAL_TERMINOLOGY = Object.freeze([
  {
    termId: 'term-ce',
    term: 'Certificate of Enlistment (C.E.)',
    jurisdictionContext: 'Kolkata (KMC) & West Bengal ULBs',
    plainLanguage: 'What Kolkata Municipal Corporation calls its annual or 3-year trade licence.',
    legalMeaning: 'Issued under Section 199 of the KMC Act, 1980; grants permission to carry on a specified trade at a listed premises.',
    sourceProvenance: {
      sourceTitle: 'KMC Act Section 199',
      sourceUrl: 'https://www.kmcgov.in',
      verificationTimestamp: '2026-11-05T10:30:00Z',
    },
  },
  {
    termId: 'term-cto',
    term: 'Consent to Establish (CTE) / Consent to Operate (CTO)',
    jurisdictionContext: 'All States (SPCB / DPCC)',
    plainLanguage: 'Two-step pollution clearance: CTE before setting up equipment, CTO before operating and renewing your trade licence.',
    legalMeaning: 'Statutory permission issued under the Water Act, 1974 and Air Act, 1981 based on Red/Orange/Green/White industrial classification.',
    sourceProvenance: {
      sourceTitle: 'DPCC / CPCB Consent Guidelines',
      sourceUrl: 'https://www.dpcc.delhigovt.nic.in',
      verificationTimestamp: '2026-11-06T09:00:00Z',
    },
  },
  {
    termId: 'term-hp',
    term: 'Installed Motive Power (HP — Horsepower)',
    jurisdictionContext: 'MCD, BMC, BBMP, GCC',
    plainLanguage: 'Total electric motor power of mixers, compressors, grinders, ovens, or machinery used in your shop.',
    legalMeaning: 'Exceeding sanctioned municipal HP slabs changes your trade licence fee tier and can trigger SPCB/Electrical NOCs.',
    sourceProvenance: {
      sourceTitle: 'TNULB Rules 2023 Machinery Slab',
      sourceUrl: 'https://chennaicorporation.gov.in',
      verificationTimestamp: '2026-11-08T08:45:00Z',
    },
  },
  {
    termId: 'term-mixed-use',
    term: 'Mixed-Use / Conversion Charge',
    jurisdictionContext: 'Delhi (MCD) & Master Plan Notified Streets',
    plainLanguage: 'One-time or annual municipal charge paid when running an allowed shop on a notified residential/mixed-use street.',
    legalMeaning: 'Required under Master Plan land-use regulations; a trade licence without valid land-use permissibility does not block sealing.',
    sourceProvenance: {
      sourceTitle: 'MCD Mixed-Use Street Notification',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    termId: 'term-surrender',
    term: 'Surrender Acknowledgement Receipt',
    jurisdictionContext: 'All Municipal Corporations',
    plainLanguage: 'Official dated proof that you closed your business and returned the licence so renewal penalties stop.',
    legalMeaning: 'Formal municipal closure order preventing retrospective licence fee arrears from accruing after cessation of trade.',
    sourceProvenance: {
      sourceTitle: 'ULB Closure & Surrender Procedure',
      sourceUrl: 'https://www.ghmc.gov.in',
      verificationTimestamp: '2026-10-28T12:00:00Z',
    },
  },
]);

/**
 * Explicit changed notices, conflicting rules, and stale links.
 */
export const POLICY_NOTICES_AND_CONFLICTS = Object.freeze([
  {
    noticeId: 'notice-bbmp-feb-cutoff',
    type: 'changed_notice',
    jurisdictionId: 'IN-KA-BBMP',
    financialYear: '2026-27',
    effectiveFrom: '2026-01-01',
    effectiveTo: '2027-03-31',
    title: 'BBMP Penalty-Free Renewal Cutoff Ends 28 February (29 Feb in Leap Years)',
    previousRule: 'Applicants often assumed 31 March is penalty-free nationwide.',
    currentRule: 'BBMP levies a 25% surcharge during March and escalates penalties from 1 April.',
    resolutionNote: 'Submit BBMP renewals by 28 February to avoid March surcharge.',
    sourceProvenance: {
      sourceTitle: 'BBMP Trade Licence Renewal Window Circular',
      sourceUrl: 'https://bbmptax.karnataka.gov.in',
      circularRef: 'BBMP/HLTH/TL/2026-27/09',
      verificationTimestamp: '2026-11-10T11:15:00Z',
    },
  },
  {
    noticeId: 'conflict-mcd-deemed-vs-fire',
    type: 'conflicting_rule',
    jurisdictionId: 'IN-DL-MCD',
    financialYear: '2026-27',
    effectiveFrom: '2025-04-01',
    effectiveTo: null,
    title: 'Conflicting Guidance: Single-Window "7-Day Deemed Approval" FAQ vs. Mandatory Pre-Fire NOC',
    conflictStatus: 'unresolved_flagged',
    sourceA: {
      label: 'State EODB Portal Summary FAQ',
      claim: 'States non-hazardous renewals receive deemed provisional clearance in 7 working days.',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-04-10T09:00:00Z',
    },
    sourceB: {
      label: 'MCD Health Trade & Delhi Fire Service Circular',
      claim: 'Requires active Delhi Fire Service NOC and DPCC consent upload before eating-house renewal is finalized.',
      sourceUrl: 'https://mcdonline.nic.in',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
    resolutionNote:
      'Do not rely on deemed-approval assumptions for eating houses or >90 sq. m premises; obtain Fire NOC before renewal.',
    sourceProvenance: {
      sourceTitle: 'MCD EODB vs. Health Trade Circular Cross-Check',
      sourceUrl: 'https://mcdonline.nic.in',
      circularRef: 'MCD/HLTH/DFS/CONFLICT-2026',
      verificationTimestamp: '2026-11-15T10:00:00Z',
    },
  },
  {
    noticeId: 'stale-ghmc-subportal',
    type: 'stale_link',
    jurisdictionId: 'IN-TG-GHMC',
    financialYear: '2026-27',
    effectiveFrom: '2026-09-01',
    effectiveTo: null,
    title: 'GHMC Direct Surrender Sub-Link Stale During TS-bPASS Portal Migration',
    previousRule: 'Legacy direct URL handled online surrender filings.',
    currentRule: 'Direct sub-portal link redirects inconsistently; online surrender is marked unavailable and physical ward filing is advised.',
    resolutionNote: 'Navigate from the main GHMC homepage or visit the Ward Circle Office for stamped surrender acknowledgement.',
    sourceProvenance: {
      sourceTitle: 'GHMC Portal Link Health Check',
      sourceUrl: 'https://www.ghmc.gov.in',
      circularRef: 'GHMC/TSBPASS/MIGRATION-2026',
      verificationTimestamp: '2026-10-28T12:00:00Z',
    },
  },
]);

/**
 * Initial auditable correction history (immutable governance log seed).
 */
export const INITIAL_AUDITABLE_CORRECTION_HISTORY = Object.freeze([
  {
    auditId: 'audit-seed-001',
    reportId: 'rpt-seed-bbmp-2026',
    jurisdictionId: 'IN-KA-BBMP',
    financialYear: '2026-27',
    action: 'approved_for_catalog_update',
    previousStatus: 'pending_review',
    nextStatus: 'approved_for_catalog_update',
    reviewerRole: 'moderator',
    reviewerId: 'civic-review-desk',
    reviewNote: 'Confirmed against BBMP FY 2026-27 Schedule X circular; penalty-free cutoff set to Feb 28.',
    officialSourceUrl: 'https://bbmptax.karnataka.gov.in',
    timestamp: '2026-11-10T11:15:00Z',
  },
]);

/**
 * Automated test & edge-case fixtures (expired sources, duplicate records, unavailable services, stale links).
 */
export const TRADE_LICENCE_TEST_FIXTURES = Object.freeze({
  expiredAuthorityFixture: {
    jurisdictionId: 'IN-RJ-JMC-EXPIRED',
    state: 'Rajasthan',
    city: 'Jaipur (Expired Source Fixture)',
    authorityName: 'Jaipur Municipal Corporation Heritage',
    department: 'Trade Licensing Cell',
    statutoryAct: 'Rajasthan Municipalities Act, 2009',
    portalName: 'Rajasthan Single Window Portal',
    portalUrl: 'https://sso.rajasthan.gov.in',
    linkStatus: 'verified',
    serviceStatus: 'active',
    effectiveFrom: '2024-04-01',
    effectiveTo: '2025-03-31',
    financialYear: '2024-25',
    renewalWindow: {
      startMonthDay: '01-01',
      endMonthDay: '03-31',
      label: 'Expired FY 2024-25 window',
    },
    lateFeeRule: 'Expired schedule — re-verification required.',
    processingEstimateDays: '15 working days (unverified after 2025-03-31)',
    sourceProvenance: {
      sourceId: 'src-fixture-expired',
      sourceTitle: 'JMC FY 2024-25 Expired Notification',
      sourceUrl: 'https://sso.rajasthan.gov.in',
      circularRef: 'JMC/2024-25/EXP',
      verificationTimestamp: '2025-01-10T09:00:00Z',
      lastCheckedTimestamp: '2025-01-10T09:00:00Z',
      officialDomain: 'sso.rajasthan.gov.in',
    },
  },
  duplicateAuthorityRecordsFixture: [
    {
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
      authorityName: 'Municipal Corporation of Delhi (MCD)',
      sourceProvenance: { sourceId: 'src-mcd-dmc-1957', verificationTimestamp: '2026-11-15T10:00:00Z' },
    },
    {
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
      authorityName: 'Municipal Corporation of Delhi (MCD) — Duplicate Snapshot',
      sourceProvenance: { sourceId: 'src-mcd-dmc-1957', verificationTimestamp: '2026-11-15T10:00:00Z' },
    },
  ],
  duplicateFeeSchedulesFixture: [
    {
      scheduleId: 'fee-dup-a',
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
      categoryId: 'retail_general',
      serviceIds: ['renewal'],
      feeStatus: 'verified_schedule',
      slabs: [{ label: 'Up to 20 sq. m', maxAreaSqFt: 215, baseFeeInr: 1200 }],
      sourceProvenance: { sourceId: 'src-fee-mcd-2627', verificationTimestamp: '2026-11-15T10:00:00Z' },
    },
    {
      scheduleId: 'fee-dup-b',
      jurisdictionId: 'IN-DL-MCD',
      financialYear: '2026-27',
      categoryId: 'retail_general',
      serviceIds: ['renewal'],
      feeStatus: 'verified_schedule',
      slabs: [{ label: 'Up to 20 sq. m (duplicate entry)', maxAreaSqFt: 215, baseFeeInr: 1200 }],
      sourceProvenance: { sourceId: 'src-fee-mcd-2627', verificationTimestamp: '2026-11-15T10:00:00Z' },
    },
  ],
  unavailableServiceFixture: {
    jurisdictionId: 'IN-UNLISTED-ULB',
    serviceId: 'renewal',
  },
});
