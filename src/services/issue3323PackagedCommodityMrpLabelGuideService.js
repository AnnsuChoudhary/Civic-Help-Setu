/**
 * issue3323PackagedCommodityMrpLabelGuideService.js
 *
 * Issue #3323: Packaged Commodity MRP, Net-Quantity and Label-Declaration Complaint Guide.
 *
 * Helps consumers understand mandatory pre-packaged commodity declarations under
 * the Legal Metrology Act, 2009 and Legal Metrology (Packaged Commodities) Rules,
 * 2011 (as amended), prepare a photo/receipt evidence checklist, look up State/UT
 * Legal Metrology Controller directories, distinguish a consumer-observed suspected
 * discrepancy from an officially verified violation, and route complaints to
 * official government channels while displaying the active source version.
 *
 * Privacy & Legal Boundaries:
 * - Local-only report preparation; never uploads personal or payment records.
 * - Redacts personal identifiers (phone, email, Aadhaar, PAN, reference IDs, secrets).
 * - Never declares a verified Legal Metrology violation from consumer inputs alone.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3323_METADATA = Object.freeze({
  issueNumber: 3323,
  title: 'Packaged Commodity MRP, Net-Quantity and Label-Declaration Complaint Guide',
  domain: 'consumer-protection-legal-metrology',
  sourceVersion: '2026.12.18-lm-pc-rules-2011',
  lastVerified: '2026-12-18',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  distinguishesSuspectedFromVerified: true,
  displaysSourceVersion: true,
});

export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 500;

export const SOURCE_VERSION_INFO = Object.freeze({
  versionId: '2026.12.18-lm-pc-rules-2011',
  primaryStatute: 'Legal Metrology Act, 2009 (Act 1 of 2010)',
  primaryRules:
    'Legal Metrology (Packaged Commodities) Rules, 2011 (as amended, including Rule 6(10) e-commerce declarations and Rule 6(11) unit sale price rules)',
  issuingAuthority:
    'Department of Consumer Affairs (Legal Metrology Division), Ministry of Consumer Affairs, Food & Public Distribution, Govt. of India',
  officialReferenceUrl: 'https://consumeraffairs.gov.in',
  publicationDate: null,
  lastVerified: '2026-12-18',
  includedRuleMilestones: Object.freeze([
    'Rule 6(1): Mandatory Principal Display Panel declarations (manufacturer/packer/importer, generic name, net quantity, mfg/pack/import date, MRP inclusive of all taxes, consumer care, country of origin)',
    'Rule 6(10): Digital pre-purchase declarations on e-commerce platforms (month/year of manufacture exempted on webpage, mandatory on delivered pack)',
    'Rule 6(11): Unit Sale Price (USP) rounded to 2 decimal places with statutory exemptions',
    'Rule 18(2): Prohibition on retail sale above MRP inclusive of all taxes and prohibition on altering/obliterating MRP',
    'Rule 22 & First/Third Schedules: Maximum Permissible Error (MPE) and "when packed" moisture-loss allowances',
    'Rule 26: Exemptions (<=10g/10ml packs, fast food packed for immediate consumption, DPCO 2013 medicines, Rule 3 >50kg farm produce)',
  ]),
});

export const SUSPECTED_VS_VERIFIED_NOTICE =
  'A consumer price, weight, or label observation is a SUSPECTED DISCREPANCY—not a verified Legal Metrology violation. Only an empowered Legal Metrology Officer (under the Legal Metrology Act, 2009 and Rules) or a competent Consumer Commission can establish a verified violation after checking statutory exemptions, packaging tare weight, Maximum Permissible Error (MPE), and lot sampling rules.';

export const PRIVACY_AND_EVIDENCE_NOTICE =
  'Keep preparation notes local and redact personal identifiers (name, phone, email, Aadhaar, PAN, UPI/card numbers) before saving or sharing drafts. Retain unredacted invoices and intact/sealed sample packs strictly for official submission to Legal Metrology authorities or Consumer Commissions.';

export const COMMODITY_SALE_CHANNELS = Object.freeze({
  RETAIL_PHYSICAL: 'retail_physical',
  ECOMMERCE_LISTING: 'ecommerce_listing',
  IMPORTED_RETAIL: 'imported_retail',
  WHOLESALE_PACKAGE: 'wholesale_package',
});

export const OBSERVATION_CLASSIFICATIONS = Object.freeze({
  SUSPECTED_MRP_OVERCHARGE: 'suspected_mrp_overcharge',
  SUSPECTED_MRP_TAMPERING_OR_DUAL: 'suspected_mrp_tampering_or_dual',
  SUSPECTED_NET_QUANTITY_SHORTFALL: 'suspected_net_quantity_shortfall',
  SUSPECTED_LABEL_DECLARATION_OMISSION: 'suspected_label_declaration_omission',
  SUSPECTED_ECOMMERCE_LISTING_GAP: 'suspected_ecommerce_listing_gap',
  POSSIBLE_MPE_OR_TARE_REVIEW_NEEDED: 'possible_mpe_or_tare_review_needed',
  LIKELY_EXEMPT_OR_OUTSIDE_PC_RULES: 'likely_exempt_or_outside_pc_rules',
  INSUFFICIENT_OBSERVATION_DETAILS: 'insufficient_observation_details',
});

export const MANDATORY_DECLARATIONS = Object.freeze([
  Object.freeze({
    id: 'manufacturer_packer_importer',
    ruleRef: 'Rule 6(1)(a)',
    title: 'Name and Complete Address of Manufacturer / Packer / Importer',
    summary:
      'Every retail pre-packaged commodity must carry the complete name and address of the manufacturer, or the packer (where different from the manufacturer), and the importer for imported goods.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Must also be displayed on e-commerce product listings under Rule 6(10).',
  }),
  Object.freeze({
    id: 'country_of_origin',
    ruleRef: 'Rule 6(1)(aa) & Rule 6(10)',
    title: 'Country of Origin / Manufacture / Assembly',
    summary:
      'Imported pre-packaged goods must declare the country of origin, manufacture, or assembly on the package and on e-commerce listings.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
    ]),
    ecommerceRuleNote: 'Mandatory pre-purchase declaration on e-commerce listings for imported products.',
  }),
  Object.freeze({
    id: 'generic_name',
    ruleRef: 'Rule 6(1)(b)',
    title: 'Common or Generic Name of the Commodity',
    summary:
      'The common or generic name of the commodity must be clearly declared; where a package contains more than one product, the name and number/quantity of each must be declared.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Must be visible on e-commerce product pages.',
  }),
  Object.freeze({
    id: 'net_quantity',
    ruleRef: 'Rule 6(1)(c) & Rule 12',
    title: 'Net Quantity in Standard Units',
    summary:
      'Net quantity must be expressed in standard SI/metric units of weight (g, kg), volume (ml, L), length (cm, m), area, or count/number—excluding wrapper/packaging tare weight and without vague qualifiers like "approx".',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Must match the physical package net quantity declared on the product listing.',
  }),
  Object.freeze({
    id: 'month_year_mfg_pack_import',
    ruleRef: 'Rule 6(1)(d) & Rule 6(10) Proviso',
    title: 'Month and Year of Manufacture / Pre-Packing / Import',
    summary:
      'Physical retail packages must declare the month and year in which the commodity is manufactured, pre-packed, or imported.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote:
      'Under Rule 6(10), the e-commerce webpage is exempted from displaying month/year of manufacture/packing, but the delivered physical package MUST still bear it.',
  }),
  Object.freeze({
    id: 'best_before_or_use_by',
    ruleRef: 'Rule 6(1)(da)',
    title: 'Best Before or Use By Date (Where Applicable)',
    summary:
      'Commodities that may become unfit for human consumption after a period must declare the "Best Before" or "Use By" date, month, and year on the label.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Must be disclosed on e-commerce listings where applicable to the commodity.',
  }),
  Object.freeze({
    id: 'retail_sale_price_mrp',
    ruleRef: 'Rule 6(1)(e) & Rule 18(2)',
    title: 'Maximum Retail Price (MRP) Inclusive of All Taxes',
    summary:
      'Must be declared as "MRP Rs. ... / ₹ ... (inclusive of all taxes)". No retail dealer or seller may charge more than the printed MRP, add extra GST on top of MRP, or obliterate/alter/over-sticker MRP unless permitted by an official statutory notification.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'E-commerce listings must display the exact tax-inclusive MRP.',
  }),
  Object.freeze({
    id: 'unit_sale_price',
    ruleRef: 'Rule 6(11)',
    title: 'Unit Sale Price (USP)',
    summary:
      'Must display price per standard unit rounded to the nearest two decimal places: per g (<1 kg) or per kg (>=1 kg); per ml (<1 L) or per L (>=1 L); per cm (<1 m) or per m (>=1 m); or per number/unit. Exempt where MRP equals USP, wholesale packages, combination/gift packages, or spirituous liquors.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Must be clearly displayed on e-commerce listings alongside MRP and net quantity.',
  }),
  Object.freeze({
    id: 'consumer_care_details',
    ruleRef: 'Rule 6(2)',
    title: 'Consumer Care Name, Address, Telephone & Email',
    summary:
      'Every retail package must list the name, address, telephone number, and email address of the person or office to contact for consumer complaints.',
    appliesToChannels: Object.freeze([
      COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
      COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING,
      COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL,
    ]),
    ecommerceRuleNote: 'Consumer care details must be accessible on e-commerce listings under Rule 6(10).',
  }),
]);

export const RULE_EXEMPTIONS_AND_SPECIAL_CASES = Object.freeze([
  Object.freeze({
    id: 'small_pack_10g_10ml',
    ruleRef: 'Rule 26(a)',
    title: 'Packages of 10 g or 10 ml or Less',
    explanation:
      'Packages where the net weight or measure is 10 grams or 10 millilitres or less (if sold by weight or measure) are generally exempt from Packaged Commodities Rules retail label requirements.',
  }),
  Object.freeze({
    id: 'fast_food_immediate_consumption',
    ruleRef: 'Rule 26(b)',
    title: 'Fast Food Packed for Immediate Consumption',
    explanation:
      'Fast food items packed by a restaurant, hotel, or similar establishment for immediate consumption are exempt under Rule 26.',
  }),
  Object.freeze({
    id: 'dpco_medicines',
    ruleRef: 'Rule 26(c) & DPCO 2013',
    title: 'Drugs / Formulations Covered Under DPCO 2013',
    explanation:
      'Scheduled and non-scheduled drug formulations governed by the Drugs (Prices Control) Order, 2013 fall outside the Packaged Commodities Rules and are regulated by NPPA / CDSCO.',
  }),
  Object.freeze({
    id: 'wholesale_and_bulk_exemptions',
    ruleRef: 'Rule 3 & Rule 24',
    title: 'Wholesale Packages & Agricultural Produce > 50 kg',
    explanation:
      'Wholesale packages (sold to intermediaries/institutional buyers) carry wholesale declarations rather than retail MRP/USP; agricultural farm produce in packages above 50 kg is excluded under Rule 3.',
  }),
  Object.freeze({
    id: 'when_packed_and_mpe',
    ruleRef: 'Rule 22, First Schedule & Third Schedule',
    title: 'Maximum Permissible Error (MPE) & "When Packed" Moisture Loss',
    explanation:
      'Legal Metrology allows narrow statutory tolerances (MPE) during good packaging practices and allows "when packed" declarations for moisture-losing commodities (e.g., soaps/creams listed in the Third Schedule).',
  }),
]);

export const SUSPECTED_VS_VERIFIED_COMPARISON = Object.freeze([
  Object.freeze({
    dimension: 'Who makes the finding?',
    suspectedDiscrepancy:
      'Consumer, purchaser, or local civic reviewer comparing a receipt, printed label, e-commerce page, or uncalibrated household scale.',
    verifiedViolation:
      'Empowered Legal Metrology Officer (Inspector / Assistant Controller / Controller) after statutory inspection, or a competent Consumer Commission order.',
  }),
  Object.freeze({
    dimension: 'How is net quantity assessed?',
    suspectedDiscrepancy:
      'Observed apparent shortfall on a personal scale or visible fill-level gap without removing calibrated tare weight or checking batch samples.',
    verifiedViolation:
      'Tested under Fifth/Sixth/Seventh Schedules with calibrated reference weights, separating packaging tare weight, checking lot statistical average, and applying First Schedule MPE & Third Schedule "when packed" allowances.',
  }),
  Object.freeze({
    dimension: 'How are exemptions checked?',
    suspectedDiscrepancy:
      'Apparent missing declaration or price mismatch before verifying whether Rule 26 (<=10g/10ml, fast food, DPCO drugs), Rule 3 (bulk/industrial), or Rule 6(10) webpage provisos apply.',
    verifiedViolation:
      'Authority confirms the package is a covered retail pre-packaged commodity and no statutory exemption or valid revision circular applies.',
  }),
  Object.freeze({
    dimension: 'Legal consequence & workflow',
    suspectedDiscrepancy:
      'Supports filing a factual complaint or inspection request with NCH (1915), State Legal Metrology Controller, or e-Jagriti; never assert fraud/crime prematurely.',
    verifiedViolation:
      'Documented via official seizure memo / panchnama, compounding notice, or adjudication order under the Legal Metrology Act, 2009.',
  }),
]);

export const OFFICIAL_COMPLAINT_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'nch-1915',
    name: 'National Consumer Helpline (NCH / INGRAM)',
    authority: 'Department of Consumer Affairs, Govt. of India',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    covers: 'Primary national portal & toll-free intake for MRP overcharging, defective labels, short quantity, and e-commerce declaration gaps.',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
  Object.freeze({
    id: 'doca-legal-metrology',
    name: 'Department of Consumer Affairs — Legal Metrology Division & State Controller Directory',
    authority: 'Ministry of Consumer Affairs, Food & Public Distribution, Govt. of India',
    officialUrl: 'https://consumeraffairs.gov.in',
    covers: 'Central Legal Metrology Act 2009, Packaged Commodities Rules 2011 notifications, and official State/UT Controller contact directory.',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
  Object.freeze({
    id: 'emaap-portal',
    name: 'e-Maap — National Unified Legal Metrology Portal',
    authority: 'Department of Consumer Affairs, Govt. of India',
    officialUrl: 'https://emaap.gov.in',
    covers: 'National Legal Metrology portal linking central and state Legal Metrology workflows and circulars.',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ejagriti-edaakhil',
    name: 'e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)',
    authority: 'National / State / District Consumer Disputes Redressal Commissions',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    covers: 'Formal statutory consumer complaint filing for refund, compensation, or unfair trade practice when helpline conciliation fails.',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams-pgportal',
    name: 'CPGRAMS (Centralised Public Grievance Redress and Monitoring System)',
    authority: 'Department of Administrative Reforms & Public Grievances (DARPG), Govt. of India',
    officialUrl: 'https://pgportal.gov.in',
    covers: 'Administrative grievance escalation if a State or Central Legal Metrology complaint receives no action.',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
  Object.freeze({
    id: 'nppa-jan-samadhan',
    name: 'NPPA Pharma Jan Samadhan (For DPCO 2013 Medicines Only)',
    authority: 'National Pharmaceutical Pricing Authority, Govt. of India',
    officialUrl: 'https://nppaipdms.gov.in',
    helpline: '1800-111-255',
    covers: 'Use instead of Legal Metrology for DPCO 2013 medicine overcharging (Rule 26 exemption).',
    lastVerified: '2026-12-18',
    publicationDate: null,
    isOfficial: true,
  }),
]);

export const STATE_LEGAL_METROLOGY_DIRECTORY = Object.freeze([
  Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    authorityTitle: 'Controller of Legal Metrology, Government of Andhra Pradesh',
    department: 'Legal Metrology Department (Consumer Affairs, Food & Civil Supplies)',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'clm-ap@nic.in',
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Verify district Assistant Controller / Inspector contact via the DoCA State Legal Metrology directory.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    authorityTitle: 'Controller of Legal Metrology, Government of Bihar',
    department: 'Agriculture / Weights & Measures Directorate, Bihar',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active Bihar Legal Metrology district office details via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    authorityTitle: 'Controller of Legal Metrology (Department of Weights & Measures), Govt. of NCT of Delhi',
    department: 'Department of Weights & Measures, GNCTD',
    verifiedPortalUrl: 'https://weightnmeasures.delhi.gov.in',
    stateGrievancePortalUrl: 'https://pgms.delhi.gov.in',
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'verified_state_portal',
    localContactNote: 'Check zonal Weights & Measures office contacts on weightnmeasures.delhi.gov.in or file via PGMS Delhi / NCH 1915.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    authorityTitle: 'Controller of Legal Metrology, Government of Gujarat',
    department: 'Food, Civil Supplies & Consumer Affairs Department, Gujarat',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'tolmap-ahd@gujarat.gov.in',
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm district Legal Metrology office contacts via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'HR',
    stateName: 'Haryana',
    authorityTitle: 'Controller of Legal Metrology, Government of Haryana',
    department: 'Food, Civil Supplies & Consumer Affairs Department, Haryana',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm district Legal Metrology Inspector details via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    authorityTitle: 'Controller of Legal Metrology, Government of Karnataka',
    department: 'Department of Legal Metrology, Food, Civil Supplies & Consumer Affairs, Karnataka',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'clm-lm-ka@nic.in',
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active Karnataka Legal Metrology district office via Karnataka State portal or DoCA directory.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'KL',
    stateName: 'Kerala',
    authorityTitle: 'Controller of Legal Metrology, Government of Kerala',
    department: 'Legal Metrology Department, Government of Kerala',
    verifiedPortalUrl: 'https://lmd.kerala.gov.in',
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'clm.lmd@kerala.gov.in',
    verificationStatus: 'verified_state_portal',
    localContactNote: 'District Assistant Controller contacts and consumer complaint procedures are published on lmd.kerala.gov.in.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    authorityTitle: 'Controller of Legal Metrology (Vaidhmapan), Government of Maharashtra',
    department: 'Legal Metrology Organization (Food, Civil Supplies & Consumer Protection Dept.)',
    verifiedPortalUrl: 'https://www.vaidhmapan.maharashtra.gov.in',
    stateGrievancePortalUrl: 'https://grievances.maharashtra.gov.in',
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'verified_state_portal',
    localContactNote: 'Submit packaged-commodity inspection requests via Aaple Sarkar Grievance Portal or regional Legal Metrology offices.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    authorityTitle: 'Controller of Legal Metrology (Weights & Measures), Government of Madhya Pradesh',
    department: 'Department of Food, Civil Supplies & Consumer Protection, MP',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active district Legal Metrology office contacts via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'OR',
    stateName: 'Odisha',
    authorityTitle: 'Controller of Legal Metrology, Government of Odisha',
    department: 'Food Supplies & Consumer Welfare Department, Odisha',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active Odisha district Legal Metrology office contacts via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    authorityTitle: 'Controller of Legal Metrology, Government of Punjab',
    department: 'Department of Food, Civil Supplies & Consumer Affairs, Punjab',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active Punjab Legal Metrology wing office contacts via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    authorityTitle: 'Controller of Legal Metrology, Government of Rajasthan',
    department: 'Consumer Affairs Department (Legal Metrology Cell), Rajasthan',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: 'https://sampark.rajasthan.gov.in',
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'verified_state_grievance_portal',
    localContactNote: 'File state grievances via Rajasthan Sampark (sampark.rajasthan.gov.in) and verify district Legal Metrology contact via DoCA directory.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    authorityTitle: 'Controller of Legal Metrology, Government of Tamil Nadu',
    department: 'Labour Department (Legal Metrology Wing), Govt. of Tamil Nadu',
    verifiedPortalUrl: 'https://labour.tn.gov.in',
    stateGrievancePortalUrl: 'https://cmcell.tn.gov.in',
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'dci.tnlabour@nic.in',
    verificationStatus: 'verified_state_portal',
    localContactNote: 'Refer to Labour Department (labour.tn.gov.in) or CM Cell (cmcell.tn.gov.in) for district Legal Metrology Inspectors.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'TS',
    stateName: 'Telangana',
    authorityTitle: 'Controller of Legal Metrology, Government of Telangana',
    department: 'Legal Metrology Department, Government of Telangana',
    verifiedPortalUrl: 'https://tglm.cgg.gov.in',
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'clm-ts@nic.in',
    verificationStatus: 'verified_state_portal',
    localContactNote: 'Check regional/district Legal Metrology officer contacts directly on tglm.cgg.gov.in.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    authorityTitle: 'Controller of Legal Metrology (Weights & Measures), Government of Uttar Pradesh',
    department: 'Weights & Measures / Food & Civil Supplies Dept., UP',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: 'https://jansunwai.up.nic.in',
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'verified_state_grievance_portal',
    localContactNote: 'Log state administrative complaints on Jansunwai UP (jansunwai.up.nic.in) and confirm district Legal Metrology office via DoCA directory.',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    authorityTitle: 'Director / Controller of Legal Metrology, Government of West Bengal',
    department: 'Directorate of Legal Metrology, Department of Consumer Affairs, West Bengal',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: 'clm.cad-wb@nic.in',
    verificationStatus: 'central_directory_verified',
    localContactNote: 'Confirm active West Bengal Directorate of Legal Metrology office contacts via DoCA State Controller directory or NCH (1915).',
    lastVerified: '2026-12-18',
  }),
  Object.freeze({
    stateCode: 'OTHER',
    stateName: 'Other State / Union Territory',
    authorityTitle: 'State / UT Controller of Legal Metrology',
    department: 'State / UT Weights & Measures / Consumer Affairs Department',
    verifiedPortalUrl: null,
    stateGrievancePortalUrl: null,
    centralDirectoryUrl: 'https://consumeraffairs.gov.in',
    officialContactEmail: null,
    verificationStatus: 'central_directory_fallback',
    localContactNote: 'Use the official DoCA State Legal Metrology Controller Directory (consumeraffairs.gov.in) or National Consumer Helpline (1915) to obtain your State/UT Controller contact.',
    lastVerified: '2026-12-18',
  }),
]);

export const PHOTO_RECEIPT_CHECKLIST = Object.freeze([
  Object.freeze({
    id: 'photo_pdp_front',
    category: 'package_photos',
    mandatory: true,
    title: 'Clear photo of the Principal Display Panel (front face of package)',
    guidance:
      'Capture the full front label in sharp focus showing brand/product name, generic name, and net quantity.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'photo_mrp_panel',
    category: 'package_photos',
    mandatory: true,
    title: 'Close-up photo of printed MRP ("inclusive of all taxes") and any stickers',
    guidance:
      'Photograph the MRP block cleanly; if a price sticker is pasted over an older MRP, take angled/clear photos without peeling or damaging the sticker.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'photo_net_qty_and_usp',
    category: 'package_photos',
    mandatory: true,
    title: 'Close-up photo of Net Quantity and Unit Sale Price (USP)',
    guidance:
      'Capture the exact declared weight/volume/count (e.g., "500 g", "1 L") and the per-unit sale price declaration under Rule 6(11).',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'photo_mfg_importer_origin',
    category: 'package_photos',
    mandatory: true,
    title: 'Photo of Manufacturer / Packer / Importer address & Country of Origin',
    guidance:
      'Photograph the full address block (and Country of Origin for imported commodities), plus any missing or smudged sections.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'photo_dates_batch_consumer_care',
    category: 'package_photos',
    mandatory: true,
    title: 'Photo of Mfg/Packing date, Best Before/Use By, Batch No. & Consumer Care',
    guidance:
      'Capture month/year of manufacture/packing/import, Best Before/Use By date (where applicable), batch/lot code, and consumer care email/phone.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'receipt_itemized_bill',
    category: 'receipt_and_payment',
    mandatory: true,
    title: 'Itemized tax invoice, cash memo, or POS receipt',
    guidance:
      'Retain the bill showing store name/GSTIN, date, item line, quantity, unit price billed, and any separate GST, service, or packing surcharge added over MRP.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'receipt_payment_proof',
    category: 'receipt_and_payment',
    mandatory: false,
    title: 'Digital payment acknowledgement (UPI / card slip) — redacted in local notes',
    guidance:
      'Keep your payment timestamp/reference if a paper receipt was refused, and redact account/card/phone numbers from local drafts.',
    applicableFocus: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'ecommerce_listing_screenshot',
    category: 'channel_and_quantity_specific',
    mandatory: false,
    title: 'E-commerce product listing screenshot showing Rule 6(10) declarations',
    guidance:
      'Capture full product page URL (stripped of tracking queries in drafts), seller name, listed MRP, net quantity, USP, country of origin, and consumer care section.',
    applicableFocus: Object.freeze(['ecommerce']),
  }),
  Object.freeze({
    id: 'sealed_pack_preserved',
    category: 'channel_and_quantity_specific',
    mandatory: false,
    title: 'Preserve an unopened/intact package for official Legal Metrology testing',
    guidance:
      'For suspected net-quantity shortfall, an opened pack or uncalibrated kitchen scale is NOT statutory proof. Keep an intact sealed unit from the same batch if requesting official inspection.',
    applicableFocus: Object.freeze(['net_quantity']),
  }),
  Object.freeze({
    id: 'privacy_redaction_check',
    category: 'privacy_and_safety',
    mandatory: true,
    title: 'Redact personal identifiers and keep wording factual (no fraud accusations)',
    guidance:
      'Ensure local notes omit phone numbers, Aadhaar, PAN, emails, and bystanders’ faces, and describe observations factually without accusing the seller of criminal intent.',
    applicableFocus: Object.freeze(['all']),
  }),
]);

const EXTRA_PII_PATTERNS = Object.freeze([
  { id: 'email', label: 'email address', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/i },
  { id: 'phone', label: 'phone number', regex: /(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/ },
  { id: 'aadhaar', label: 'Aadhaar-like 12-digit number', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/ },
  { id: 'pan', label: 'PAN number', regex: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/i },
  { id: 'bank_or_card', label: 'long bank/card number', regex: /\b(?![6-9]\d{9}\b)\d{9,18}\b/ },
  { id: 'upi_id', label: 'UPI handle', regex: /\b[a-z0-9._-]{2,}@(?:okicici|okaxis|oksbi|okhdfcbank|ybl|ibl|paytm|upi)\b/i },
]);

const ACCUSATORY_TERMS = Object.freeze([
  { term: 'fraud', regex: /\bfraud(?:ulent)?\b/gi, replacement: 'suspected discrepancy' },
  { term: 'scam', regex: /\bscam(?:mer|ming|s)?\b/gi, replacement: 'suspected non-compliance concern' },
  { term: 'cheat', regex: /\bcheat(?:ing|ed|s)?\b/gi, replacement: 'suspected discrepancy' },
  { term: 'illegal / criminal', regex: /\b(?:criminal|thief|stealing|stole)\b/gi, replacement: 'alleged discrepancy' },
]);

const OFFICIAL_GOV_HOST_RE = /^([a-z0-9-]+\.)*(?:gov|nic)\.in$/i;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates that a URL is an HTTPS `.gov.in` or `.nic.in` official Indian government URL.
 */
export function isOfficialGovUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' && OFFICIAL_GOV_HOST_RE.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * Checks whether a string is a valid calendar YYYY-MM-DD ISO date.
 */
export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const [y, m, d] = value.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Evaluates source freshness relative to referenceDate.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, message: 'Missing or invalid verification date.' };
  }
  const refIso =
    referenceDate instanceof Date
      ? referenceDate.toISOString().slice(0, 10)
      : isValidIsoDate(referenceDate)
        ? referenceDate.trim()
        : new Date().toISOString().slice(0, 10);

  const ageMs = Date.parse(`${refIso}T00:00:00Z`) - Date.parse(`${lastVerified.trim()}T00:00:00Z`);
  const ageDays = Math.floor(ageMs / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, message: 'Verification date is ahead of reference date.' };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, message: `Verified ${ageDays} day(s) ago.` };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, message: `Verified ${ageDays} day(s) ago; re-check official portal.` };
  }
  return { status: 'stale', ageDays, message: `Verified ${ageDays} day(s) ago; treat as stale and re-verify.` };
}

/**
 * Returns source version metadata and freshness for UI/report display.
 */
export function getSourceVersionDisplay({ referenceDate = new Date() } = {}) {
  return {
    ...SOURCE_VERSION_INFO,
    freshness: evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate),
    displayLabel: `${SOURCE_VERSION_INFO.versionId} (${SOURCE_VERSION_INFO.primaryRules})`,
  };
}

/**
 * Detects personal identifiers in free text.
 */
export function detectSensitivePII(text) {
  if (typeof text !== 'string' || !text.trim()) return [];
  return EXTRA_PII_PATTERNS.filter((p) => p.regex.test(text)).map((p) => p.label);
}

/**
 * Redacts personal data, secrets, and extra bank/UPI patterns from text.
 */
export function sanitizeReportText(text, maxLength = MAX_NOTE_LENGTH) {
  if (typeof text !== 'string') return '';
  let out = minimizeForExternal(text);
  out = out
    .replace(/\b[a-z0-9._-]{2,}@(?:okicici|okaxis|oksbi|okhdfcbank|ybl|ibl|paytm|upi)\b/gi, '[REDACTED_UPI]')
    .replace(/\b(?![6-9]\d{9}\b)\d{9,18}\b/g, '[REDACTED_ACCOUNT]');
  out = out.trim();
  if (maxLength > 0 && out.length > maxLength) {
    return `${out.slice(0, maxLength - 3)}...`;
  }
  return out;
}

/**
 * Neutralizes accusatory terms so consumer reports stay factual and objective.
 */
export function neutralizeAccusatoryLanguage(text) {
  const sanitized = sanitizeReportText(text);
  if (!sanitized) return { text: '', reframedTerms: [] };
  const reframedTerms = [];
  let out = sanitized;
  for (const item of ACCUSATORY_TERMS) {
    if (item.regex.test(out)) {
      reframedTerms.push(item.term);
      out = out.replace(new RegExp(item.regex.source, 'gi'), item.replacement);
    }
  }
  return { text: out.trim(), reframedTerms };
}

function roundToTwo(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

const UNIT_SCALE_GROUPS = Object.freeze({
  g: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: false },
  gram: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: false },
  grams: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: false },
  kg: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: true },
  kilogram: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: true },
  kilograms: { smallUnit: 'g', smallLabel: 'per g', largeUnit: 'kg', largeLabel: 'per kg', factor: 1000, isLarge: true },
  ml: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: false },
  millilitre: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: false },
  milliliter: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: false },
  l: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: true },
  litre: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: true },
  liter: { smallUnit: 'ml', smallLabel: 'per ml', largeUnit: 'l', largeLabel: 'per L', factor: 1000, isLarge: true },
  cm: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: false },
  centimeter: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: false },
  centimetre: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: false },
  m: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: true },
  meter: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: true },
  metre: { smallUnit: 'cm', smallLabel: 'per cm', largeUnit: 'm', largeLabel: 'per m', factor: 100, isLarge: true },
  unit: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
  units: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
  no: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
  nos: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
  piece: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
  pieces: { smallUnit: 'unit', smallLabel: 'per unit', largeUnit: 'unit', largeLabel: 'per unit', factor: 1, isLarge: false },
});

function resolveUnitScale(qty, unit) {
  const cfg = UNIT_SCALE_GROUPS[unit];
  if (!cfg) return null;
  if (cfg.factor === 1) {
    return { baseValue: qty, uspUnit: cfg.smallUnit, uspDenominatorLabel: cfg.smallLabel };
  }
  const normalizedSmallQty = cfg.isLarge ? qty * cfg.factor : qty;
  if (normalizedSmallQty < cfg.factor) {
    return { baseValue: normalizedSmallQty, uspUnit: cfg.smallUnit, uspDenominatorLabel: cfg.smallLabel };
  }
  return {
    baseValue: normalizedSmallQty / cfg.factor,
    uspUnit: cfg.largeUnit,
    uspDenominatorLabel: cfg.largeLabel,
  };
}

/**
 * Computes expected Unit Sale Price (USP) per Rule 6(11) of the Legal Metrology
 * (Packaged Commodities) Rules, 2011.
 */
export function calculateExpectedUnitSalePrice({
  printedMrp,
  netQuantityValue,
  netQuantityUnit,
  printedUnitSalePrice = null,
} = {}) {
  const mrp = Number(printedMrp);
  const qty = Number(netQuantityValue);
  const unit = typeof netQuantityUnit === 'string' ? netQuantityUnit.trim().toLowerCase() : '';

  if (!Number.isFinite(mrp) || mrp <= 0 || !Number.isFinite(qty) || qty <= 0 || !unit) {
    return {
      valid: false,
      reason: 'Provide positive printedMrp, netQuantityValue, and standard netQuantityUnit (g, kg, ml, l, cm, m, unit).',
    };
  }

  const scaled = resolveUnitScale(qty, unit);
  if (!scaled) {
    return {
      valid: false,
      reason: `Unsupported netQuantityUnit "${netQuantityUnit}". Use g, kg, ml, l, cm, m, or unit.`,
    };
  }
  const { baseValue, uspUnit, uspDenominatorLabel } = scaled;

  const expectedUsp = roundToTwo(mrp / baseValue);
  const exemptBecauseMrpEqualsUsp = baseValue === 1;

  let uspDiscrepancyDetected = false;
  let uspDifference = null;
  if (printedUnitSalePrice !== null && printedUnitSalePrice !== undefined && printedUnitSalePrice !== '') {
    const printedUspNum = Number(printedUnitSalePrice);
    if (Number.isFinite(printedUspNum) && printedUspNum >= 0) {
      uspDifference = roundToTwo(printedUspNum - expectedUsp);
      uspDiscrepancyDetected = Math.abs(uspDifference) > 0.02;
    }
  }

  return {
    valid: true,
    ruleRef: 'Rule 6(11)',
    expectedUnitSalePrice: expectedUsp,
    uspUnit,
    uspDenominatorLabel,
    exemptBecauseMrpEqualsUsp,
    printedUnitSalePrice:
      printedUnitSalePrice !== null && printedUnitSalePrice !== undefined && printedUnitSalePrice !== ''
        ? Number(printedUnitSalePrice)
        : null,
    uspDifference,
    uspDiscrepancyDetected,
  };
}

/**
 * Compares the retail amount billed against the printed tax-inclusive MRP.
 */
export function compareChargedPriceVsMrp({
  printedMrp,
  quantityPurchased = 1,
  billedAmount,
  extraTaxOrFeeAdded = 0,
} = {}) {
  const mrp = Number(printedMrp);
  const qty = Number(quantityPurchased);
  const billed = Number(billedAmount);
  const extraFee = Number(extraTaxOrFeeAdded) || 0;

  if (!Number.isFinite(mrp) || mrp <= 0 || !Number.isFinite(qty) || qty <= 0 || !Number.isFinite(billed) || billed < 0) {
    return {
      valid: false,
      reason: 'Provide positive printedMrp, quantityPurchased, and non-negative billedAmount.',
    };
  }

  const expectedMaxTotal = roundToTwo(mrp * qty);
  const effectiveCharged = roundToTwo(billed + Math.max(0, extraFee));
  const overchargeAmount = roundToTwo(effectiveCharged - expectedMaxTotal);
  const isOvercharged = overchargeAmount > 0;

  return {
    valid: true,
    ruleRef: 'Rule 6(1)(e) & Rule 18(2)',
    expectedMaxTotal,
    billedAmount: roundToTwo(billed),
    extraTaxOrFeeAdded: roundToTwo(Math.max(0, extraFee)),
    effectiveCharged,
    overchargeAmount: isOvercharged ? overchargeAmount : 0,
    isSuspectedMrpOvercharge: isOvercharged,
    note: isOvercharged
      ? `Billed total (₹${effectiveCharged}) exceeds printed tax-inclusive MRP total (₹${expectedMaxTotal}) by ₹${overchargeAmount}. Confirm that no separate unbundled service/delivery fee accounts for the difference.`
      : `Billed amount (₹${effectiveCharged}) does not exceed printed tax-inclusive MRP total (₹${expectedMaxTotal}).`,
  };
}

/**
 * Explains applicable mandatory packaged-commodity declarations and Rule 26 exemptions
 * under current Legal Metrology (Packaged Commodities) Rules, 2011.
 */
export function explainMandatoryDeclarations({
  channel = COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
  isImported = false,
  isFoodOrPerishable = false,
  netQuantityValue = null,
  netQuantityUnit = '',
  isDpcoMedicine = false,
  isFastFoodForImmediateConsumption = false,
} = {}) {
  const normalizedChannel = Object.values(COMMODITY_SALE_CHANNELS).includes(channel)
    ? channel
    : COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL;

  const qty = Number(netQuantityValue);
  const unit = typeof netQuantityUnit === 'string' ? netQuantityUnit.trim().toLowerCase() : '';
  const isSmallPackExempt =
    Number.isFinite(qty) &&
    qty > 0 &&
    qty <= 10 &&
    (unit === 'g' || unit === 'gram' || unit === 'grams' || unit === 'ml' || unit === 'millilitre' || unit === 'milliliter');
  const isBulkAgriOver50Kg =
    Number.isFinite(qty) && qty > 50 && (unit === 'kg' || unit === 'kilogram' || unit === 'kilograms');

  const potentialExemptions = [];
  if (isSmallPackExempt) potentialExemptions.push(RULE_EXEMPTIONS_AND_SPECIAL_CASES[0]);
  if (isFastFoodForImmediateConsumption) potentialExemptions.push(RULE_EXEMPTIONS_AND_SPECIAL_CASES[1]);
  if (isDpcoMedicine) potentialExemptions.push(RULE_EXEMPTIONS_AND_SPECIAL_CASES[2]);
  if (normalizedChannel === COMMODITY_SALE_CHANNELS.WHOLESALE_PACKAGE || isBulkAgriOver50Kg) {
    potentialExemptions.push(RULE_EXEMPTIONS_AND_SPECIAL_CASES[3]);
  }

  const applicableDeclarations = MANDATORY_DECLARATIONS.filter((decl) => {
    if (normalizedChannel === COMMODITY_SALE_CHANNELS.WHOLESALE_PACKAGE) return false;
    if (decl.id === 'country_of_origin') {
      return isImported || normalizedChannel === COMMODITY_SALE_CHANNELS.IMPORTED_RETAIL || normalizedChannel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING;
    }
    if (decl.id === 'best_before_or_use_by') {
      return Boolean(isFoodOrPerishable);
    }
    if (decl.id === 'month_year_mfg_pack_import' && normalizedChannel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING) {
      return false;
    }
    return true;
  });

  return {
    sourceVersion: SOURCE_VERSION_INFO.versionId,
    channel: normalizedChannel,
    coveredUnderRetailRules: potentialExemptions.length === 0 && normalizedChannel !== COMMODITY_SALE_CHANNELS.WHOLESALE_PACKAGE,
    applicableDeclarations,
    potentialExemptions,
    ecommerceMonthYearProviso:
      normalizedChannel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING
        ? 'Month & year of manufacture/packing is exempted on the e-commerce webpage under Rule 6(10), but MUST appear on the physical package delivered.'
        : null,
  };
}

/**
 * Classifies a consumer's packaged-commodity observation while strictly enforcing the
 * distinction between a consumer-reported SUSPECTED DISCREPANCY and an official VERIFIED VIOLATION.
 */
export function classifyPackagedCommodityObservation(input = {}) {
  const {
    channel = COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
    isDpcoMedicine = false,
    isFastFoodForImmediateConsumption = false,
    netQuantityValue = null,
    netQuantityUnit = '',
    printedMrp = null,
    billedAmount = null,
    quantityPurchased = 1,
    extraTaxOrFeeAdded = 0,
    mrpTamperedOrDualSticker = false,
    observedNetQuantity = null,
    hasWhenPackedLegend = false,
    missingDeclarations = [],
    ecommerceListingMissingFields = [],
  } = input;

  const declarationContext = explainMandatoryDeclarations({
    channel,
    netQuantityValue,
    netQuantityUnit,
    isDpcoMedicine,
    isFastFoodForImmediateConsumption,
  });

  if (declarationContext.potentialExemptions.length > 0 || channel === COMMODITY_SALE_CHANNELS.WHOLESALE_PACKAGE) {
    return {
      classification: OBSERVATION_CLASSIFICATIONS.LIKELY_EXEMPT_OR_OUTSIDE_PC_RULES,
      legalStatus: 'outside_pc_rules_scope',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer (or NPPA for DPCO 2013 medicines)',
      summary:
        'This item may fall under a statutory exemption or separate framework (Rule 26 small <=10g/10ml pack, fast food for immediate consumption, DPCO 2013 drug order, or Rule 3/24 wholesale/bulk).',
      potentialExemptions: declarationContext.potentialExemptions,
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: isDpcoMedicine ? 'nppa-jan-samadhan' : 'nch-1915',
    };
  }

  const priceCheck =
    printedMrp !== null && billedAmount !== null
      ? compareChargedPriceVsMrp({ printedMrp, quantityPurchased, billedAmount, extraTaxOrFeeAdded })
      : null;

  const missingList = Array.isArray(missingDeclarations) ? missingDeclarations.filter(Boolean) : [];
  const ecomMissing = Array.isArray(ecommerceListingMissingFields) ? ecommerceListingMissingFields.filter(Boolean) : [];

  if (mrpTamperedOrDualSticker) {
    return {
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_MRP_TAMPERING_OR_DUAL,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer under Rule 18(2) / Legal Metrology Act, 2009',
      summary:
        'Suspected altered, obliterated, or dual/over-stickered MRP label observed. Do not peel stickers; preserve pack and bill for official inspection.',
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: 'nch-1915',
    };
  }

  if (priceCheck && priceCheck.valid && priceCheck.isSuspectedMrpOvercharge) {
    return {
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_MRP_OVERCHARGE,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer / Consumer Commission under Rule 18(2)',
      summary: priceCheck.note,
      priceCheck,
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: 'nch-1915',
    };
  }

  if (
    observedNetQuantity !== null &&
    observedNetQuantity !== undefined &&
    Number.isFinite(Number(observedNetQuantity)) &&
    Number.isFinite(Number(netQuantityValue)) &&
    Number(netQuantityValue) > 0 &&
    Number(observedNetQuantity) < Number(netQuantityValue)
  ) {
    const shortfall = roundToTwo(Number(netQuantityValue) - Number(observedNetQuantity));
    const percentDiff = roundToTwo((shortfall / Number(netQuantityValue)) * 100);
    return {
      classification:
        hasWhenPackedLegend || percentDiff <= 3
          ? OBSERVATION_CLASSIFICATIONS.POSSIBLE_MPE_OR_TARE_REVIEW_NEEDED
          : OBSERVATION_CLASSIFICATIONS.SUSPECTED_NET_QUANTITY_SHORTFALL,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer (Fifth/Sixth Schedule lab/lot testing)',
      summary: `Consumer-observed shortfall of ${shortfall} ${netQuantityUnit || 'units'} (${percentDiff}%). ${
        hasWhenPackedLegend
          ? 'Package carries "when packed" legend (Third Schedule moisture-loss rules may apply).'
          : 'Statutory MPE (First Schedule), tare weight exclusion, and batch sampling must be checked by a Legal Metrology Officer.'
      }`,
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: 'doca-legal-metrology',
    };
  }

  if (channel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING && ecomMissing.length > 0) {
    const nonExemptMissing = ecomMissing.filter((id) => id !== 'month_year_mfg_pack_import');
    if (nonExemptMissing.length === 0) {
      return {
        classification: OBSERVATION_CLASSIFICATIONS.LIKELY_EXEMPT_OR_OUTSIDE_PC_RULES,
        legalStatus: 'outside_pc_rules_scope',
        isVerifiedViolation: false,
        determinationAuthority: 'Rule 6(10) Proviso — Legal Metrology (Packaged Commodities) Rules, 2011',
        summary:
          'Month/year of manufacture or packing is exempted on the e-commerce webpage under Rule 6(10); verify that it is printed on the physical package once delivered.',
        whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
        recommendedChannelId: 'nch-1915',
      };
    }
    return {
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_ECOMMERCE_LISTING_GAP,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer / Central Consumer Protection Authority',
      summary: `Suspected omission of mandatory Rule 6(10) e-commerce declarations: ${nonExemptMissing.join(', ')}.`,
      missingFields: nonExemptMissing,
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: 'nch-1915',
    };
  }

  if (missingList.length > 0) {
    return {
      classification: OBSERVATION_CLASSIFICATIONS.SUSPECTED_LABEL_DECLARATION_OMISSION,
      legalStatus: 'suspected_discrepancy',
      isVerifiedViolation: false,
      determinationAuthority: 'Empowered Legal Metrology Officer under Rule 6',
      summary: `Suspected omission or illegibility of mandatory Rule 6 declaration(s): ${missingList.join(', ')}.`,
      missingFields: missingList,
      whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      recommendedChannelId: 'doca-legal-metrology',
    };
  }

  return {
    classification: OBSERVATION_CLASSIFICATIONS.INSUFFICIENT_OBSERVATION_DETAILS,
    legalStatus: 'needs_more_details',
    isVerifiedViolation: false,
    determinationAuthority: 'Consumer intake incomplete',
    summary:
      'No specific MRP overcharge, dual-MRP, net-quantity shortfall, or missing Rule 6 declaration was flagged in the inputs.',
    whyNotYetVerified: SUSPECTED_VS_VERIFIED_NOTICE,
    recommendedChannelId: 'nch-1915',
  };
}

/**
 * Evaluates whether a separate authority-issued inspection record qualifies as a
 * verified violation (contrasted with consumer suspected-discrepancy reports).
 */
export function evaluateOfficialInspectionOutcome(inspectionRecord = {}) {
  const hasOfficer = Boolean(inspectionRecord.issuedByLegalMetrologyOfficer);
  const hasOrderRef = typeof inspectionRecord.officialOrderOrPanchnamaRef === 'string' && inspectionRecord.officialOrderOrPanchnamaRef.trim().length >= 4;
  const outcomeType = inspectionRecord.outcomeType || '';
  const validOutcomes = ['seizure_or_panchnama', 'compounding_notice', 'adjudication_order', 'consumer_commission_order'];

  if (hasOfficer && hasOrderRef && validOutcomes.includes(outcomeType)) {
    return {
      legalStatus: 'verified_violation',
      isVerifiedViolation: true,
      outcomeType,
      officialOrderOrPanchnamaRef: sanitizeReportText(inspectionRecord.officialOrderOrPanchnamaRef, 80),
      note: 'Officially verified by an empowered Legal Metrology Officer or competent Consumer Commission.',
    };
  }

  return {
    legalStatus: 'suspected_discrepancy',
    isVerifiedViolation: false,
    outcomeType: null,
    officialOrderOrPanchnamaRef: null,
    note: SUSPECTED_VS_VERIFIED_NOTICE,
  };
}

/**
 * Looks up a State/UT Legal Metrology Controller entry by state code or name.
 */
export function lookupStateMetrologyController(stateQuery = '') {
  const q = typeof stateQuery === 'string' ? stateQuery.trim().toLowerCase() : '';
  if (!q) {
    return STATE_LEGAL_METROLOGY_DIRECTORY[STATE_LEGAL_METROLOGY_DIRECTORY.length - 1];
  }
  return (
    STATE_LEGAL_METROLOGY_DIRECTORY.find(
      (entry) => entry.stateCode.toLowerCase() === q || entry.stateName.toLowerCase() === q
    ) || STATE_LEGAL_METROLOGY_DIRECTORY[STATE_LEGAL_METROLOGY_DIRECTORY.length - 1]
  );
}

/**
 * Filters State/UT Legal Metrology Controller entries by search text.
 */
export function filterStateMetrologyDirectory(query = '') {
  const q = typeof query === 'string' ? query.trim().toLowerCase() : '';
  if (!q) return [...STATE_LEGAL_METROLOGY_DIRECTORY];
  return STATE_LEGAL_METROLOGY_DIRECTORY.filter(
    (entry) =>
      entry.stateCode.toLowerCase().includes(q) ||
      entry.stateName.toLowerCase().includes(q) ||
      entry.authorityTitle.toLowerCase().includes(q) ||
      entry.department.toLowerCase().includes(q)
  );
}

/**
 * Builds the photo and receipt evidence checklist tailored to the observation type.
 */
export function buildPhotoReceiptChecklist({
  issueType = 'all',
  channel = COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL,
  completedIds = [],
} = {}) {
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);
  const isEcom = channel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING || issueType === 'ecommerce';
  const isNetQty = issueType === 'net_quantity' || issueType === OBSERVATION_CLASSIFICATIONS.SUSPECTED_NET_QUANTITY_SHORTFALL;

  const items = PHOTO_RECEIPT_CHECKLIST.map((item) => {
    const applicableNow =
      item.applicableFocus.includes('all') ||
      (isEcom && item.applicableFocus.includes('ecommerce')) ||
      (isNetQty && item.applicableFocus.includes('net_quantity'));

    return {
      ...item,
      applicableNow,
      completed: completedSet.has(item.id),
    };
  });

  const activeItems = items.filter((item) => item.applicableNow);
  const mandatoryItems = activeItems.filter((item) => item.mandatory);
  const mandatoryCompleted = mandatoryItems.filter((item) => item.completed).length;

  return {
    items,
    total: activeItems.length,
    completed: activeItems.filter((item) => item.completed).length,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompleted,
    readyForSubmission: mandatoryCompleted === mandatoryItems.length,
  };
}

/**
 * Builds ordered official complaint escalation routes for a given State/UT.
 */
export function buildComplaintEscalationRoutes({ stateCode = '', isDpcoMedicine = false } = {}) {
  const stateController = lookupStateMetrologyController(stateCode);

  if (isDpcoMedicine) {
    return [
      {
        level: 1,
        authority: 'NPPA Pharma Jan Samadhan (DPCO 2013 Medicines)',
        officialUrl: 'https://nppaipdms.gov.in',
        helpline: '1800-111-255',
        scope: 'Drugs covered under DPCO 2013 are exempt from Packaged Commodities Rules under Rule 26(c).',
        lastVerified: '2026-12-18',
      },
      {
        level: 2,
        authority: 'National Consumer Helpline (NCH)',
        officialUrl: 'https://consumerhelpline.gov.in',
        helpline: '1915 / 1800-11-4000',
        scope: 'Retail pharmacy billing above printed MRP.',
        lastVerified: '2026-12-18',
      },
    ];
  }

  return [
    {
      level: 1,
      authority: 'National Consumer Helpline (NCH / INGRAM)',
      officialUrl: 'https://consumerhelpline.gov.in',
      helpline: '1915 / 1800-11-4000',
      scope: 'Immediate consumer complaint intake for MRP overcharging, defective labels, or e-commerce Rule 6(10) omissions.',
      lastVerified: '2026-12-18',
    },
    {
      level: 2,
      authority: stateController.authorityTitle,
      officialUrl: stateController.verifiedPortalUrl || stateController.stateGrievancePortalUrl || stateController.centralDirectoryUrl,
      officialContactEmail: stateController.officialContactEmail,
      scope: `${stateController.stateName} Legal Metrology enforcement. ${stateController.localContactNote}`,
      lastVerified: stateController.lastVerified,
    },
    {
      level: 3,
      authority: 'Department of Consumer Affairs (Legal Metrology Division) & e-Maap',
      officialUrl: 'https://consumeraffairs.gov.in',
      alternateOfficialUrl: 'https://emaap.gov.in',
      scope: 'Central Legal Metrology policy clarifications and official State Controller directory.',
      lastVerified: '2026-12-18',
    },
    {
      level: 4,
      authority: 'e-Jagriti / e-Daakhil (Consumer Disputes Redressal Commission)',
      officialUrl: 'https://e-jagriti.gov.in',
      alternateOfficialUrl: 'https://edaakhil.nic.in',
      scope: 'Formal consumer complaint for refund/compensation if retail overcharge or unfair trade practice remains unresolved.',
      lastVerified: '2026-12-18',
    },
    {
      level: 5,
      authority: 'CPGRAMS',
      officialUrl: 'https://pgportal.gov.in',
      scope: 'Administrative escalation if a statutory Legal Metrology complaint receives no official response.',
      lastVerified: '2026-12-18',
    },
  ];
}

/**
 * Generates a local-only, privacy-minimized packaged-commodity suspected-discrepancy report.
 */
export function generatePackagedCommodityReport(input = {}) {
  const referenceDate = input.referenceDate || new Date();
  const sourceVersion = getSourceVersionDisplay({ referenceDate });
  const channel = Object.values(COMMODITY_SALE_CHANNELS).includes(input.channel)
    ? input.channel
    : COMMODITY_SALE_CHANNELS.RETAIL_PHYSICAL;

  const declarationGuide = explainMandatoryDeclarations({
    channel,
    isImported: Boolean(input.isImported),
    isFoodOrPerishable: Boolean(input.isFoodOrPerishable),
    netQuantityValue: input.netQuantityValue,
    netQuantityUnit: input.netQuantityUnit,
    isDpcoMedicine: Boolean(input.isDpcoMedicine),
    isFastFoodForImmediateConsumption: Boolean(input.isFastFoodForImmediateConsumption),
  });

  const classificationResult = classifyPackagedCommodityObservation(input);
  const unitSalePriceCheck =
    input.printedMrp && input.netQuantityValue && input.netQuantityUnit
      ? calculateExpectedUnitSalePrice({
          printedMrp: input.printedMrp,
          netQuantityValue: input.netQuantityValue,
          netQuantityUnit: input.netQuantityUnit,
          printedUnitSalePrice: input.printedUnitSalePrice,
        })
      : null;

  const checklist = buildPhotoReceiptChecklist({
    issueType:
      channel === COMMODITY_SALE_CHANNELS.ECOMMERCE_LISTING
        ? 'ecommerce'
        : classificationResult.classification,
    channel,
    completedIds: input.checklistCompletedIds,
  });

  const stateController = lookupStateMetrologyController(input.stateCode);
  const escalationRoutes = buildComplaintEscalationRoutes({
    stateCode: input.stateCode,
    isDpcoMedicine: Boolean(input.isDpcoMedicine),
  });

  const rawNotes = typeof input.notes === 'string' ? input.notes : '';
  const piiDetected = [
    ...detectSensitivePII(rawNotes),
    ...detectSensitivePII(input.sellerName || ''),
    ...detectSensitivePII(input.productName || ''),
  ];
  const { text: neutralNotes, reframedTerms } = neutralizeAccusatoryLanguage(rawNotes);

  const purchaseDate = isValidIsoDate(input.purchaseDate)
    ? input.purchaseDate.trim()
    : '[FILL OFFLINE: YYYY-MM-DD]';

  const report = {
    reportVersion: '1.0.0',
    issueNumber: 3323,
    localOnlyPreparation: true,
    sourceVersion,
    legalStatus: classificationResult.legalStatus,
    isVerifiedViolation: false,
    suspectedVsVerifiedNotice: SUSPECTED_VS_VERIFIED_NOTICE,
    privacyNotice: PRIVACY_AND_EVIDENCE_NOTICE,
    piiDetectedAndRedacted: [...new Set(piiDetected)],
    reframedAccusatoryTerms: reframedTerms,
    commodityAndPurchaseDetails: {
      productName: sanitizeReportText(input.productName || '', 120) || '[FILL OFFLINE: Product & Brand Name]',
      sellerOrPlatformName: sanitizeReportText(input.sellerName || '', 120) || '[FILL OFFLINE: Store / E-Commerce Seller]',
      channel,
      purchaseDate,
      stateCode: stateController.stateCode,
      stateName: stateController.stateName,
      printedMrp: input.printedMrp ?? null,
      billedAmount: input.billedAmount ?? null,
      declaredNetQuantity:
        input.netQuantityValue && input.netQuantityUnit
          ? `${input.netQuantityValue} ${input.netQuantityUnit}`
          : '[FILL OFFLINE: Net Quantity]',
    },
    declarationGuide,
    unitSalePriceCheck,
    classificationResult,
    photoReceiptChecklist: checklist,
    stateMetrologyController: stateController,
    escalationRoutes,
    notes: neutralNotes,
    consumerOfflinePlaceholders: {
      complainantName: '[FILL OFFLINE]',
      contactPhoneOrEmail: '[FILL OFFLINE]',
      invoiceOrOrderId: '[FILL OFFLINE]',
    },
  };

  return {
    status: 'ready_for_local_review',
    report,
  };
}

/**
 * Exports a generated report as plain text for offline complaint preparation.
 */
export function exportPackagedCommodityReportText(result = {}) {
  const report = result?.report || result;
  if (!report || !report.commodityAndPurchaseDetails) {
    return 'PACKAGED COMMODITY REPORT NOT GENERATED — missing report payload.';
  }

  const d = report.commodityAndPurchaseDetails;
  const c = report.classificationResult;
  const sv = report.sourceVersion;

  const lines = [
    'PACKAGED COMMODITY MRP / NET-QUANTITY / LABEL REPORT (LOCAL PREPARATION)',
    '========================================================================',
    `Source Version: ${sv.versionId} | Rules: ${sv.primaryRules} | Verified: ${sv.lastVerified}`,
    `Legal Distinction Notice: ${report.suspectedVsVerifiedNotice}`,
    `Privacy Notice: ${report.privacyNotice}`,
    '',
    '1. PURCHASE & PACKAGE SUMMARY',
    `- Product: ${d.productName}`,
    `- Seller / Platform: ${d.sellerOrPlatformName} (${d.channel})`,
    `- State / UT: ${d.stateName} (${d.stateCode})`,
    `- Purchase Date: ${d.purchaseDate}`,
    `- Declared Net Quantity: ${d.declaredNetQuantity}`,
    `- Printed MRP: ${d.printedMrp !== null ? `Rs. ${d.printedMrp}` : '[Not provided]'}`,
    `- Billed Amount: ${d.billedAmount !== null ? `Rs. ${d.billedAmount}` : '[Not provided]'}`,
    '',
    '2. PRELIMINARY OBSERVATION CLASSIFICATION (NOT A VERIFIED VIOLATION)',
    `- Classification: ${c.classification}`,
    `- Legal Status: ${c.legalStatus} (Verified Violation: ${c.isVerifiedViolation ? 'Yes' : 'No'})`,
    `- Assessment: ${c.summary}`,
    `- Determination Authority: ${c.determinationAuthority}`,
    '',
    '3. PHOTO & RECEIPT CHECKLIST',
    `- Mandatory Items Ready: ${report.photoReceiptChecklist.mandatoryCompleted}/${report.photoReceiptChecklist.mandatoryTotal}`,
    `- Total Applicable Items Completed: ${report.photoReceiptChecklist.completed}/${report.photoReceiptChecklist.total}`,
    '',
    '4. STATE LEGAL METROLOGY CONTROLLER & OFFICIAL CHANNELS',
    `- State Controller: ${report.stateMetrologyController.authorityTitle}`,
    ...report.escalationRoutes.map(
      (r) =>
        `- Level ${r.level}: ${r.authority}${r.officialUrl ? ` (${r.officialUrl})` : ''}${r.helpline ? ` | Helpline: ${r.helpline}` : ''}`
    ),
  ];

  if (report.notes) {
    lines.push('', `Notes (Sanitized): ${report.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns a complete overview of the Legal Metrology guide, source version,
 * official channels, and State Controller directory.
 */
export function getPackagedCommodityGuideOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3323_METADATA,
    sourceVersion: getSourceVersionDisplay({ referenceDate }),
    notices: {
      suspectedVsVerified: SUSPECTED_VS_VERIFIED_NOTICE,
      privacyAndEvidence: PRIVACY_AND_EVIDENCE_NOTICE,
    },
    mandatoryDeclarationCount: MANDATORY_DECLARATIONS.length,
    exemptionCount: RULE_EXEMPTIONS_AND_SPECIAL_CASES.length,
    checklistItemCount: PHOTO_RECEIPT_CHECKLIST.length,
    stateDirectoryCount: STATE_LEGAL_METROLOGY_DIRECTORY.length,
    officialComplaintChannels: OFFICIAL_COMPLAINT_CHANNELS.map((ch) => ({
      ...ch,
      freshness: evaluateSourceFreshness(ch.lastVerified, referenceDate),
    })),
    suspectedVsVerifiedComparison: SUSPECTED_VS_VERIFIED_COMPARISON,
  };
}
