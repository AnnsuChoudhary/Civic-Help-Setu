/**
 * Agricultural Produce Market Yard Weighment and Assaying Dispute Guide (#3350)
 *
 * Civic guidance service helping farmers understand official market-yard weighment,
 * grading/assaying records, and complaint routes when sale quantity or quality
 * assessment is disputed:
 *   1. Explain weighment slip, lot/auction record, and assaying terminology.
 *   2. Link to state APMC / market committee rules and official complaint contacts.
 *   3. Provide a private, zero-credential evidence checklist for receipts, sample slips,
 *      and critical dispute dates.
 *   4. Distinguish regulated APMC market-yard procedures from private procurement contracts.
 *
 * Scope Boundary (No Duplication):
 *   - Does NOT duplicate MSP procurement centre token/payment status guidance
 *     (issue3352MspProcurementGuideService.js),
 *     PMFBY crop insurance claim appeals (issue3351CropInsuranceRejectionAppealService.js),
 *     Soil Health Card retrieval (issue3354SoilHealthCardService.js),
 *     agricultural pump-set electricity tariffs (issue3358AgriElectricityPumpTariffService.js),
 *     or land consolidation / chak road objections (issue3359LandConsolidationChakRoadService.js).
 *   - Never requests, accepts, or stores Aadhaar numbers, PAN, bank account numbers,
 *     IFSC codes, UPI IDs, mobile numbers, OTPs, or portal passwords.
 */

export const ISSUE_3350_METADATA = Object.freeze({
  issueNumber: 3350,
  title: 'Agricultural Produce Market Yard Weighment and Assaying Dispute Guide',
  jurisdiction:
    'India (State Agricultural Produce Market Committees / Marketing Boards, e-NAM, DMI / AGMARK, and State Legal Metrology Departments)',
  governingFramework:
    'State APMC / Agricultural Marketing Acts & Bye-Laws, Legal Metrology Act 2009 & Packaged/Weighing Rules, e-NAM Assaying & Trade Guidelines, and AGMARK Grading Standards (DMI)',
  lastVerified: '2026-12-17',
  requestsLoginCredentials: false,
  asksForAadhaarOrPan: false,
  asksForBankCredentials: false,
  storesPrivateEvidenceOnServer: false,
});

export const MAX_SOURCE_VERIFICATION_AGE_DAYS = 90;

export const PRIVATE_EVIDENCE_PRIVACY_POLICY =
  'PRIVATE CHECKLIST & ZERO-CREDENTIAL RULE: Keep your evidence checklist, receipt numbers, and sample slip records private on your own device or paper folder. Never enter or share full Aadhaar numbers, PAN, bank account numbers, IFSC codes, UPI IDs, mobile numbers, OTPs, or portal passwords here.';

export const DISPUTE_TIMING_CRITICAL_RULE =
  'SPOT OBJECTION BEFORE LOT LIFTING (UTHAAN): Weighment and quality/assaying disputes in a regulated market yard are strongest when raised IMMEDIATELY before the buyer lifts or mixes the produce from the auction platform or weighbridge. Demand a written objection acknowledgement from the Mandi Secretary / Auction Supervisor before signing final delivery.';

export const SCOPE_BOUNDARY_NOTE = Object.freeze({
  summary:
    'Covers regulated market-yard (APMC / Mandi / e-NAM) weighment slips, lot/auction records, assaying terminology, state APMC rules and complaint contacts, a private evidence checklist (receipts, sample slips, dates), and regulated vs. private procurement contract distinctions.',
  excludedWithoutDuplication: Object.freeze([
    Object.freeze({
      topic: 'MSP Procurement Centre Token & DBT Payment Status',
      handledIn: 'issue3352MspProcurementGuideService.js',
      reason: 'Avoids duplicating Central Pool/PSS MSP registration, token allotment, and PFMS DBT tracking.',
    }),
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
  'aadhar',
  'pan',
  'password',
  'passcode',
  'pin',
  'otp',
  'bankaccount',
  'accountnumber',
  'ifsc',
  'upi',
  'mobile',
  'phone',
  'biometric',
]);

export const TERMINOLOGY_CATEGORIES = Object.freeze({
  WEIGHMENT_SLIP: 'WEIGHMENT_SLIP',
  LOT_AND_AUCTION_RECORD: 'LOT_AND_AUCTION_RECORD',
  ASSAYING_AND_GRADING: 'ASSAYING_AND_GRADING',
  DEDUCTIONS_AND_SAFEGUARDS: 'DEDUCTIONS_AND_SAFEGUARDS',
});

/**
 * Glossary explaining weighment slips, lot/auction records, and assaying terminology.
 */
export const MARKET_YARD_TERMINOLOGY = Object.freeze([
  Object.freeze({
    termId: 'weighment_slip',
    term: 'Weighment Slip (Tulaai Parchi / Kata Parchi / Dharmakanta Slip)',
    category: TERMINOLOGY_CATEGORIES.WEIGHMENT_SLIP,
    aliases: Object.freeze(['tulaai parchi', 'kata parchi', 'dharmakanta slip', 'weight slip', 'weighbridge slip']),
    plainMeaning:
      'The official weight receipt generated at an APMC-authorized electronic weighbridge or licensed scale (Tula) showing the exact quantity of produce weighed.',
    mandatoryFields: Object.freeze([
      'Lot ID / Gate Entry Number and date-time stamp',
      'Gross Weight (loaded vehicle/bags), Tare Weight (empty vehicle or verified bag weight), and Net Weight',
      'Total number of bags/crates (Bori/Katta count) and commodity name',
      'Weighbridge / Scale ID, Legal Metrology verification seal reference, and licensed Weighman (Tula) signature/ID',
    ]),
    disputeRelevance:
      'Proves exact net quantity delivered. Discrepancies usually stem from inflated tare weight, uncalibrated scales, wrong bag-weight assumptions, or unauthorized manual deductions.',
  }),
  Object.freeze({
    termId: 'gross_tare_net_weight',
    term: 'Gross Weight, Tare Weight & Net Weight',
    category: TERMINOLOGY_CATEGORIES.WEIGHMENT_SLIP,
    aliases: Object.freeze(['gross weight', 'tare weight', 'net weight', 'empty trolley weight']),
    plainMeaning:
      'Gross Weight is loaded vehicle/bag weight; Tare Weight is the empty vehicle/trolley or standard empty gunny-bag weight; Net Weight = Gross Weight minus Tare Weight.',
    mandatoryFields: Object.freeze([
      'Actual empty-vehicle re-weighment (Zero/Tare check) after unloading',
      'Standardized bag weight (Bardana tare) as fixed by State APMC Bye-Laws—not arbitrary 1–2 kg extra cuts per bag',
    ]),
    disputeRelevance:
      'If a buyer or weighman deducts extra tare per bag without weighing empty bags or uses a stale tare figure, the farmer loses payable net weight.',
  }),
  Object.freeze({
    termId: 'legal_metrology_stamp',
    term: 'Legal Metrology Verification Seal & Calibration Certificate',
    category: TERMINOLOGY_CATEGORIES.WEIGHMENT_SLIP,
    aliases: Object.freeze(['calibration', 'weighbridge seal', 'weights and measures', 'legal metrology']),
    plainMeaning:
      'Statutory verification stamp and certificate issued by the State Legal Metrology (Weights & Measures) Inspector confirming the scale or weighbridge measures accurately.',
    mandatoryFields: Object.freeze([
      'Valid annual/periodic verification certificate displayed at the weighbridge cabin',
      'Intact government lead/wire seal on load-cell/junction box and zero-reading check before loading',
    ]),
    disputeRelevance:
      'If the seal is broken, verification is expired, or readings jump inconsistently, the District Legal Metrology Officer has statutory power to seize/inspect the scale and penalize tampering.',
  }),
  Object.freeze({
    termId: 'gate_entry_and_lot_id',
    term: 'Gate Entry Pass & Lot ID (Entry Slip / Tak-Patti Entry)',
    category: TERMINOLOGY_CATEGORIES.LOT_AND_AUCTION_RECORD,
    aliases: Object.freeze(['gate pass', 'lot id', 'entry slip', 'lot number', 'arrival slip']),
    plainMeaning:
      'The unique lot tracking number generated when your produce enters the regulated market yard gate, linking your bags/heap to every subsequent auction, assaying, and weighment step.',
    mandatoryFields: Object.freeze([
      'Market Yard name & APMC code, arrival date & time',
      'Unique Lot ID, commodity name, approximate bag/crate count, and vehicle/trolley number',
    ]),
    disputeRelevance:
      'Prevents lot-swapping or denial of yard arrival. Every assaying report, bid sheet, and weighment slip must carry the exact same Lot ID.',
  }),
  Object.freeze({
    termId: 'lot_auction_record',
    term: 'Lot / Auction Record (Bid Sheet / Neelam Register / Tak-Patti)',
    category: TERMINOLOGY_CATEGORIES.LOT_AND_AUCTION_RECORD,
    aliases: Object.freeze(['auction record', 'bid sheet', 'neelam register', 'tak patti', 'e-auction log']),
    plainMeaning:
      'The official mandi record (paper register or e-NAM electronic bid log) capturing the open or e-auction price discovery for your Lot ID, winning buyer licence, and bid acceptance.',
    mandatoryFields: Object.freeze([
      'Lot ID, auction date/time, and auctioneer/supervisor ID',
      'Highest accepted bid price per quintal/kg, winning licensed trader/buyer name & licence number',
      'Farmer consent / bid acceptance status (farmer has the right to decline an unacceptably low bid before finalization)',
    ]),
    disputeRelevance:
      'Bars buyers or commission agents from unilaterally lowering the auctioned rate after bidding closes ("post-auction rate cutting") without a recorded quality-dispute procedure.',
  }),
  Object.freeze({
    termId: 'sale_bill_j_form',
    term: 'Statutory Sale Bill / Agreement Slip (J-Form / 6R / 9R / Mandi Patti)',
    category: TERMINOLOGY_CATEGORIES.LOT_AND_AUCTION_RECORD,
    aliases: Object.freeze(['j-form', 'j form', '6r', '9r', 'mandi patti', 'vikray patra', 'sale slip']),
    plainMeaning:
      'The final legal sale & payment settlement voucher issued in the mandi recording agreed rate, weighed net quantity, permitted statutory charges, and net amount payable to the farmer.',
    mandatoryFields: Object.freeze([
      'Linked Lot ID, Weighment Slip reference, Net Weight, and Accepted Auction Rate',
      'Itemized statutory deductions (only those permitted by State APMC Bye-Laws, e.g., unloading/cleaning if performed)',
      'Licensed Commission Agent (Arhatiya) / Buyer signature and Market Committee serial number',
    ]),
    disputeRelevance:
      'Primary legal proof for short-payment, unauthorized deductions, or delayed settlement complaints before the Mandi Secretary.',
  }),
  Object.freeze({
    termId: 'assaying',
    term: 'Assaying (Gunvatta Parikshan / Lab Quality Testing)',
    category: TERMINOLOGY_CATEGORIES.ASSAYING_AND_GRADING,
    aliases: Object.freeze(['assaying', 'quality testing', 'grading', 'gunvatta parikshan']),
    plainMeaning:
      'Scientific physical and/or chemical testing of a representative produce sample in an accredited mandi or e-NAM assaying lab against objective tradable parameters.',
    mandatoryFields: Object.freeze([
      'Lot ID, sampling method, lab analyst ID, and testing date/time',
      'Measured percentage values for each parameter (moisture, foreign matter, damaged/broken/immature grains, etc.)',
    ]),
    disputeRelevance:
      'Replaces arbitrary visual guesswork ("eye-balling") by traders with measurable parameters. Farmers have the right to see printed parameter readings.',
  }),
  Object.freeze({
    termId: 'composite_and_counter_sample',
    term: 'Composite Representative Sample & Sealed Counter-Sample (Pratinidhi Namoona)',
    category: TERMINOLOGY_CATEGORIES.ASSAYING_AND_GRADING,
    aliases: Object.freeze(['counter sample', 'sealed sample', 'composite sample', 'referee sample', 'namoona']),
    plainMeaning:
      'A mixed sample drawn from multiple bags/parts of the heap in the farmer’s presence and divided into sealed packets: one for immediate assaying, one retained by the farmer, and a referee/APMC reserve sample for re-testing.',
    mandatoryFields: Object.freeze([
      'Lot ID, date of draw, tamper-evident seal, and signatures/initials of sampler and farmer',
      'Matching sample slip / tag reference number',
    ]),
    disputeRelevance:
      'Without a sealed counter-sample or referee reserve sample, it is very hard to prove after delivery that the tested sample did not match the farmer’s actual lot.',
  }),
  Object.freeze({
    termId: 'assaying_certificate',
    term: 'Assaying Certificate / Quality Parameter Report',
    category: TERMINOLOGY_CATEGORIES.ASSAYING_AND_GRADING,
    aliases: Object.freeze(['assaying certificate', 'quality report', 'lab report', 'e-nam quality certificate']),
    plainMeaning:
      'The formal grading report (digital on e-NAM or printed at the mandi lab) certifying the lot’s measured quality parameters and resulting Grade / Fair Average Quality (FAQ) band.',
    mandatoryFields: Object.freeze([
      'Moisture % (measured via calibrated moisture meter)',
      'Foreign Matter % (organic/inorganic dirt, chaff, stones)',
      'Damaged, Discoloured, Broken, Shrivelled, Immature, or Weevilled grain %',
      'Commodity-specific metrics (e.g., oil content, admixture, staple length, or count/size)',
    ]),
    disputeRelevance:
      'Allows checking whether a quality cut corresponds to published e-NAM/AGMARK parameter slabs or was invented arbitrarily.',
  }),
  Object.freeze({
    termId: 're_assaying_arbitration',
    term: 'Re-Assaying & Quality Arbitration (Referee Sample Testing)',
    category: TERMINOLOGY_CATEGORIES.ASSAYING_AND_GRADING,
    aliases: Object.freeze(['re-assaying', 'retesting', 'referee sample', 'quality dispute']),
    plainMeaning:
      'The formal challenge mechanism where a farmer (or buyer) disputes an initial assaying report before delivery and requests supervised re-testing using the sealed referee sample or fresh joint sampling.',
    mandatoryFields: Object.freeze([
      'Written re-assaying request submitted before lot lifting',
      'Intact sealed referee sample and original Assaying Certificate number',
    ]),
    disputeRelevance:
      'Protects farmers when a buyer refuses an auctioned lot at weighbridge claiming sudden quality defects after prices fall.',
  }),
  Object.freeze({
    termId: 'illegal_katoti_karda',
    term: 'Unlawful Weight/Price Deductions (Katoti / Karda / Dhalta / Namuna Cut)',
    category: TERMINOLOGY_CATEGORIES.DEDUCTIONS_AND_SAFEGUARDS,
    aliases: Object.freeze(['katoti', 'karda', 'dhalta', 'extra weight cut', 'illegal deduction']),
    plainMeaning:
      'Informal or coercive deductions of extra kilograms per bag or arbitrary percentage cuts on the pretext of moisture, dust, or "sample allowance" after the auction price has been fixed.',
    mandatoryFields: Object.freeze([
      'State APMC Bye-Laws schedule of permissible fees/charges',
      'Comparison between Weighment Slip Net Weight and Sale Bill billed weight',
    ]),
    disputeRelevance:
      'In regulated market yards, unauthorized katoti/karda is illegal under State APMC Rules and Legal Metrology laws and is actionable by the Mandi Secretary.',
  }),
]);

export const NATIONAL_MARKET_AND_DISPUTE_SOURCES = Object.freeze([
  Object.freeze({
    id: 'enam',
    name: 'e-NAM (National Agriculture Market — SFAC / DA&FW)',
    url: 'https://enam.gov.in',
    role: 'Unified electronic mandi platform covering digital Gate Entry, Assaying Lab Certificates, e-Auction Bid Logs, e-Weighment Slips, and e-Payment.',
    helpline: '1800-270-0224 (e-NAM Toll-Free)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'dmi_agmark',
    name: 'Directorate of Marketing & Inspection (DMI / AGMARK)',
    url: 'https://dmi.gov.in',
    role: 'Sets AGMARK grade standards, sampling norms, and technical assaying specifications for agricultural commodities.',
    helpline: 'Check DMI Regional Offices on https://dmi.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'agmarknet',
    name: 'AGMARKNET (Agricultural Marketing Information Network)',
    url: 'https://agmarknet.gov.in',
    role: 'Official daily mandi arrivals and modal/min/max commodity price benchmarks to detect anomalous price cuts.',
    helpline: 'https://agmarknet.gov.in',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'legal_metrology',
    name: 'Department of Consumer Affairs — Legal Metrology Division',
    url: 'https://consumeraffairs.gov.in',
    role: 'National legal framework for weighbridge calibration, stamping, and penalties for short-weighment under the Legal Metrology Act, 2009.',
    helpline: '1915 / 1800-11-4000 (National Consumer Helpline)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'nch',
    name: 'National Consumer Helpline (NCH) — Weights, Measures & Unfair Trade',
    url: 'https://consumerhelpline.gov.in',
    role: 'Central grievance intake for weighment fraud, defective weighing machines, and private commercial buyer contract breaches.',
    helpline: '1915 / 1800-11-4000',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'da_fw',
    name: 'Department of Agriculture & Farmers Welfare (DA&FW — Marketing Division)',
    url: 'https://agricoop.gov.in',
    role: 'Model Agricultural Produce and Livestock Marketing (APLM) Act & Contract Farming guidance and state market reform frameworks.',
    helpline: '1800-180-1551 (Kisan Call Centre)',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams',
    name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    url: 'https://pgportal.gov.in',
    role: 'Formal escalation portal if State Marketing Board / District Officers fail to act on written market-yard complaints.',
    helpline: 'https://pgportal.gov.in',
    lastVerified: '2026-12-17',
  }),
]);

/**
 * State APMC / Agricultural Marketing Board rules, documents, and official complaint contacts.
 * All portal URLs strictly use https://*.gov.in or https://*.nic.in.
 */
export const STATE_APMC_DISPUTE_DIRECTORY = Object.freeze([
  Object.freeze({
    stateCode: 'PB',
    stateName: 'Punjab',
    apmcActAndRules:
      'Punjab Agricultural Produce Markets Act, 1961 & Punjab Market Committee Bye-Laws (mandates electronic weighment, J-Form issuance, and Market Committee dispute adjudication).',
    regulatoryAuthority: 'Punjab Mandi Board (Punjab State Agricultural Marketing Board)',
    officialPortalUrl: 'https://mandiboard.punjab.gov.in',
    secondaryPortalUrl: 'https://agri.punjab.gov.in',
    stateReceiptTerms: 'J-Form (statutory farmer sale & weighment bill) and I-Form (buyer bill)',
    spotDisputeAuthority: 'Secretary, Concerned Market Committee (Mandi Yard Office)',
    districtAndWeightAuthority:
      'District Mandi Officer (DMO, Punjab Mandi Board) & Assistant Controller Legal Metrology (Weights & Measures)',
    stateEscalationOffice: 'Secretary / Grievance Cell, Punjab Mandi Board (Mohali) & State Consumer Helpline',
    officialHelpline: '1800-180-2060 / 1100 (Punjab Connect)',
    specialNote: 'Licensed Arhatiya must issue signed J-Form immediately upon weighment; unauthorized katoti is punishable.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'HR',
    stateName: 'Haryana',
    apmcActAndRules:
      'Punjab Agricultural Produce Markets Act, 1961 (as applicable to Haryana) & HSAMB Mandi Rules (mandates H-Register auction log, electronic weighbridge slip, and J-Form).',
    regulatoryAuthority: 'Haryana State Agricultural Marketing Board (HSAMB)',
    officialPortalUrl: 'https://ekharid.haryana.gov.in',
    secondaryPortalUrl: 'https://agriharyana.gov.in',
    stateReceiptTerms: 'Gate Pass, Auction H-Register entry, Weighment Slip & J-Form',
    spotDisputeAuthority: 'Secretary-cum-EO, Market Committee (Anaj/Sabzi Mandi Office)',
    districtAndWeightAuthority:
      'District Marketing Enforcement Officer (DMEO, HSAMB) & District Legal Metrology Inspector',
    stateEscalationOffice: 'Chief Administrator Grievance Cell, HSAMB (Panchkula) & CM Window Haryana',
    officialHelpline: '1800-180-2060 / 1800-180-2117',
    specialNote: 'Wait-verified moisture readings on mandi meters govern FAQ acceptance; buyers cannot force informal weight cuts after H-Register bid.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'UP',
    stateName: 'Uttar Pradesh',
    apmcActAndRules:
      'Uttar Pradesh Krishi Utpadan Mandi Adhiniyam, 1964 & Mandi Rules (governs Krishi Utpadan Mandi Samiti auctions, 6R/9R receipts, and weighment disputes).',
    regulatoryAuthority: 'Rajya Krishi Utpadan Mandi Parishad, Uttar Pradesh',
    officialPortalUrl: 'https://upmandiparishad.upsdc.gov.in',
    secondaryPortalUrl: 'https://upagripardarshi.gov.in',
    stateReceiptTerms: 'Gate Pass, Neelam Register, 6R (Farmer Sale Receipt) & Weighment Slip',
    spotDisputeAuthority: 'Mandi Secretary (Sachiv), Krishi Utpadan Mandi Samiti',
    districtAndWeightAuthority:
      'Deputy Director (Administration / Marketing), Mandi Parishad & District Senior Inspector Legal Metrology',
    stateEscalationOffice: 'Director, Rajya Krishi Utpadan Mandi Parishad (Lucknow) & UP Jan-Sunwai (IGRS)',
    officialHelpline: '1076 (UP CM Jan-Sunwai) / 1800-180-1551',
    specialNote: 'Always obtain Form 6R from the licensed trader/commission agent; spot weighment challenges must be logged with the Mandi Sachiv before gate exit.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'MP',
    stateName: 'Madhya Pradesh',
    apmcActAndRules:
      'Madhya Pradesh Krishi Upaj Mandi Adhiniyam, 1972 & Mandi Rules (governs Anugya Patra, Neelam Parchee, Electronic Tulaai Parchi, and same-day payment/dispute orders).',
    regulatoryAuthority: 'Madhya Pradesh State Agricultural Marketing Board (Mandi Board)',
    officialPortalUrl: 'https://mpmandiboard.gov.in',
    secondaryPortalUrl: 'https://mpkrishi.mp.gov.in',
    stateReceiptTerms: 'Pravesh Parchee (Gate Entry), Neelam Parchee (Auction Slip), Tulaai Parchi & Anugya/Bhugtan Patrak',
    spotDisputeAuthority: 'Mandi Secretary, Krishi Upaj Mandi Samiti',
    districtAndWeightAuthority:
      'Joint/Deputy Director, MP Mandi Board (Divisional Office) & District Weights and Measures Inspector',
    stateEscalationOffice: 'Managing Director Grievance Cell, MP State Agricultural Marketing Board (Bhopal) & CM Helpline 181',
    officialHelpline: '181 (MP CM Helpline) / 1800-270-0224 (e-NAM)',
    specialNote: 'MP Mandi Adhiniyam mandates electronic weighment and immediate written payment/sale slip; Secretary can inspect or freeze disputed trader lots.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'MH',
    stateName: 'Maharashtra',
    apmcActAndRules:
      'Maharashtra Agricultural Produce Marketing (Development & Regulation) Act, 1963 & Rules, 1967 (covers APMC yard auctions, grading, weighman licensing, and Dispute Sub-Committee).',
    regulatoryAuthority: 'Maharashtra State Agricultural Marketing Board (MSAMB) & Directorate of Marketing',
    officialPortalUrl: 'https://krishi.maharashtra.gov.in',
    secondaryPortalUrl: 'https://grievances.maharashtra.gov.in',
    stateReceiptTerms: 'APMC Gate Pass, Auction Patti, Electronic Weighment Slip & Farmer Sale Bill (Patti)',
    spotDisputeAuthority: 'Secretary / Dispute Sub-Committee, Concerned APMC (Bazar Samiti)',
    districtAndWeightAuthority:
      'District Deputy Registrar (DDR) of Cooperative Societies & Legal Metrology Inspector (Vajan Map)',
    stateEscalationOffice: 'Director of Marketing (Pune) & Maharashtra State Agricultural Marketing Board / Aaple Sarkar Grievance',
    officialHelpline: '1800-22-4950 / https://grievances.maharashtra.gov.in',
    specialNote: 'Directorate of Marketing / Aaple Sarkar Grievance handles official state escalations; APMC Bye-Laws prohibit unauthorized dhalta/karda deductions.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'RJ',
    stateName: 'Rajasthan',
    apmcActAndRules:
      'Rajasthan Agricultural Produce Markets Act, 1961 & Rules, 1963 (governs KUMS yard weighment, auction registers, assaying, and Secretary dispute settlement).',
    regulatoryAuthority: 'Directorate of Agricultural Marketing / Rajasthan State Agricultural Marketing Board (RSAMB)',
    officialPortalUrl: 'https://agriculture.rajasthan.gov.in',
    secondaryPortalUrl: 'https://rsamb.rajasthan.gov.in',
    stateReceiptTerms: 'Gate Pass, Auction Bid Slip, Tulaai Parchi & Vikray Parchee',
    spotDisputeAuthority: 'Mandi Secretary, Krishi Upaj Mandi Samiti (KUMS)',
    districtAndWeightAuthority:
      'Regional Joint Director (Agricultural Marketing) & District Legal Metrology Officer',
    stateEscalationOffice: 'Director of Agricultural Marketing (Pant Krishi Bhawan, Jaipur) & Rajasthan Sampark (181)',
    officialHelpline: '181 (Rajasthan Sampark) / 1800-180-6001',
    specialNote: 'Spot quality or weight disputes must be entered in the KUMS Complaint Register before lifting the heap.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'GJ',
    stateName: 'Gujarat',
    apmcActAndRules:
      'Gujarat Agricultural Produce and Marketing (Promotion & Facilitation) Act, 1963 (amended) & APMC Rules (governs e-NAM/APMC auction, weighbridge slips, and market committee dispute resolution).',
    regulatoryAuthority: 'Gujarat State Agricultural Marketing Board (GSAMB) & Registrar of Cooperative Societies / Director of Agricultural Marketing',
    officialPortalUrl: 'https://gsamb.gujarat.gov.in',
    secondaryPortalUrl: 'https://agri.gujarat.gov.in',
    stateReceiptTerms: 'APMC Gate Pass, Auction Patti, Electronic Tolat Slip & Sale Bill',
    spotDisputeAuthority: 'Secretary, Concerned APMC (Kheti Utpanna Bazar Samiti)',
    districtAndWeightAuthority:
      'District Registrar / Deputy Director (Agricultural Marketing & Rural Finance) & Legal Metrology Officer',
    stateEscalationOffice: 'Director of Agricultural Marketing & Rural Finance (Gandhinagar) & SWAGAT Gujarat',
    officialHelpline: '1800-233-5500 / 1800-270-0224 (e-NAM)',
    specialNote: 'Farmers can insist on e-NAM assaying lab check where available and challenge arbitrary weight cuts before weighbridge exit.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'BR',
    stateName: 'Bihar',
    apmcActAndRules:
      'REPEALED APMC REGIME: Bihar repealed the Bihar Agricultural Produce Markets Act in 2006. There are NO statutory APMC Market Committees; regulated trade runs via PACS/Vyapar Mandals (for MSP), e-NAM/PACS hubs, and general Legal Metrology / District Administration rules.',
    regulatoryAuthority: 'Department of Agriculture & Department of Co-operatives, Government of Bihar / Legal Metrology Directorate',
    officialPortalUrl: 'https://state.bihar.gov.in/agriculture',
    secondaryPortalUrl: 'https://epacs.bih.nic.in',
    stateReceiptTerms: 'PACS Procurement Receipt, Private Weighbridge Slip (Dharmakanta), or Written Buyer Purchase Slip',
    spotDisputeAuthority: 'PACS Chairman / Block Co-operative Extension Officer (for PACS) or Local Sub-Divisional Officer (SDO) for market-place fraud',
    districtAndWeightAuthority:
      'District Agriculture Officer (DAO), District Co-operative Officer (DCO) & District Inspector of Legal Metrology (Weights & Measures)',
    stateEscalationOffice: 'Bihar Lok Shikayat Nivaran Adhiniyam (Public Grievance Redressal Officer) & National Consumer Helpline (1915)',
    officialHelpline: '1800-180-0110 (Cooperative) / 1915 (Weights & Measures)',
    specialNote: 'IMPORTANT BIHAR EXCEPTION: Because APMC Committees do not exist in Bihar, weighment cheating falls directly under Legal Metrology (Weights & Measures) and Bihar Public Grievance Redressal / SDO.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'OD',
    stateName: 'Odisha',
    apmcActAndRules:
      'Odisha Agricultural Produce Markets Act, 1956 & Rules (governs Regulated Market Committees (RMCs), Mandi yard weighment, FAQ/grading checks, and RMC arbitration).',
    regulatoryAuthority: 'Odisha State Agricultural Marketing Board (OSAMB)',
    officialPortalUrl: 'https://osamb.odisha.gov.in',
    secondaryPortalUrl: 'https://agri.odisha.gov.in',
    stateReceiptTerms: 'RMC Gate Entry Slip, Auction Bid Sheet, Electronic Weighment Slip & Sale Voucher',
    spotDisputeAuthority: 'Secretary, Regulated Market Committee (RMC)',
    districtAndWeightAuthority:
      'Sub-Collector (RMC Chairperson) / District Civil Supplies & Marketing Officer & Legal Metrology Inspector',
    stateEscalationOffice: 'Member Secretary, OSAMB (Bhubaneswar) & Jana Sunani Odisha Portal',
    officialHelpline: '1967 / 155335 (Odisha Farmer Helpline)',
    specialNote: 'RMCs supervise paddy mandis and e-NAM yards; Sub-Collector often chairs the RMC Dispute Authority.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'CG',
    stateName: 'Chhattisgarh',
    apmcActAndRules:
      'Chhattisgarh Krishi Upaj Mandi Adhiniyam, 1972 (adapted) & Mandi Rules (governs Mandi yard auctions, Tulaai slips, and Mandi Secretary dispute orders).',
    regulatoryAuthority: 'Chhattisgarh State Agricultural Marketing (Mandi) Board',
    officialPortalUrl: 'https://agriportal.cg.nic.in',
    secondaryPortalUrl: 'https://khadya.cg.nic.in',
    stateReceiptTerms: 'Mandi Pravesh Parchi, Neelam Parchi, Electronic Tulaai Parchi & Vikray/Bhugtan Slip',
    spotDisputeAuthority: 'Mandi Secretary, Krishi Upaj Mandi Samiti',
    districtAndWeightAuthority:
      'Joint/Deputy Director, CG Mandi Board & District Legal Metrology Officer',
    stateEscalationOffice: 'Managing Director, CG State Agricultural Marketing Board (Raipur) & CG Jan Shikayat',
    officialHelpline: '1800-233-3663 / 1100',
    specialNote: 'Demand stamped electronic Tulaai Parchi and preserve sealed moisture/sample slip if FAQ cut is disputed.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'AP',
    stateName: 'Andhra Pradesh',
    apmcActAndRules:
      'Andhra Pradesh (Agricultural Produce and Livestock) Markets Act, 1966 & Rules, 1969 (governs Agricultural Market Committees (AMCs), e-NAM assaying, and Tak-Patti).',
    regulatoryAuthority: 'Department of Agricultural Marketing, Government of Andhra Pradesh',
    officialPortalUrl: 'https://market.ap.gov.in',
    secondaryPortalUrl: 'https://apagrisnet.gov.in',
    stateReceiptTerms: 'AMC Gate Entry, Lot/e-NAM Bid Slip, Weighment Slip & Tak-Patti (Sale Bill)',
    spotDisputeAuthority: 'Secretary, Agricultural Market Committee (AMC Yard Office)',
    districtAndWeightAuthority:
      'Assistant Director of Marketing (ADM) at District Level & Inspector of Legal Metrology',
    stateEscalationOffice: 'Commissioner & Director of Agricultural Marketing (Guntur/AP) & Spandana / PGRS 1902',
    officialHelpline: '1902 (AP Grievance) / 155251 (Rythu Bharosa Kendra / Agri)',
    specialNote: 'AMCs operate RBK-linked procurement and e-NAM assaying labs; Tak-Patti is mandatory for every completed yard sale.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TG',
    stateName: 'Telangana',
    apmcActAndRules:
      'Telangana (Agricultural Produce and Livestock) Markets Act, 1966 & Rules (governs AMCs, e-NAM electronic auction & assaying, and Tak-Patti).',
    regulatoryAuthority: 'Department of Agricultural Marketing, Government of Telangana',
    officialPortalUrl: 'https://agri.telangana.gov.in',
    secondaryPortalUrl: 'https://agriculture.telangana.gov.in',
    stateReceiptTerms: 'AMC Gate Pass, Lot Assaying Report, Electronic Weighment Slip & Tak-Patti',
    spotDisputeAuthority: 'Selection Grade / Market Secretary, Agricultural Market Committee (AMC)',
    districtAndWeightAuthority:
      'District Marketing Officer (DMO) & District Legal Metrology Inspector',
    stateEscalationOffice: 'Director of Agricultural Marketing (Hyderabad) & Prajavani Grievance Cell',
    officialHelpline: '1800-270-0224 (e-NAM) / https://agriculture.telangana.gov.in',
    specialNote: 'Use https://agri.telangana.gov.in or https://enam.gov.in for official grievance routing.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'TN',
    stateName: 'Tamil Nadu',
    apmcActAndRules:
      'Tamil Nadu Agricultural Produce Marketing (Regulation) Act, 1987 & Rules, 1991 (governs Regulated Markets under Market Committees, grading, weighment, and closed-tender/e-NAM bids).',
    regulatoryAuthority: 'Department of Agricultural Marketing and Agri Business, Government of Tamil Nadu',
    officialPortalUrl: 'https://agrimark.tn.gov.in',
    secondaryPortalUrl: 'https://tnagrisnet.tn.gov.in',
    stateReceiptTerms: 'Regulated Market Entry Slip, Lot Grading/Moisture Slip, Weighment Slip & Sale Settlement Slip',
    spotDisputeAuthority: 'Superintendent / Secretary, Concerned Regulated Market Committee',
    districtAndWeightAuthority:
      'Deputy Director of Agricultural Marketing / Secretary Market Committee & Inspector of Labour (Legal Metrology)',
    stateEscalationOffice: 'Commissioner of Agricultural Marketing & Agri Business (Chennai) & CM Helpline 1100',
    officialHelpline: '1100 (TN CM Helpline) / 1800-425-1551',
    specialNote: 'Tamil Nadu Regulated Markets do not charge commission to farmers; grading and moisture checks are conducted by Regulated Market staff.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'KA',
    stateName: 'Karnataka',
    apmcActAndRules:
      'Karnataka Agricultural Produce Marketing (Regulation and Development) Act, 1966 & Rules (governs APMC yards, ReMS Unified Market Platform (UMP) e-auction, assaying, and Patti).',
    regulatoryAuthority: 'Department of Agricultural Marketing & Karnataka State Agricultural Marketing Board',
    officialPortalUrl: 'https://krishimaratavahini.karnataka.gov.in',
    secondaryPortalUrl: 'https://raitamitra.karnataka.gov.in',
    stateReceiptTerms: 'UMP/APMC Entry Slip, Assaying Certificate, Weighment Slip & Farmer Sale Bill (Patti)',
    spotDisputeAuthority: 'Secretary, APMC Yard / ReMS Yard Helpdesk',
    districtAndWeightAuthority:
      'Deputy Director / Joint Director of Agricultural Marketing & District Controller of Legal Metrology',
    stateEscalationOffice: 'Director of Agricultural Marketing (Bengaluru) & Karnataka Janaspandana (1902)',
    officialHelpline: '1902 (Janaspandana) / 1800-425-1552',
    specialNote: 'Unified Market Platform (UMP) links lot assaying and weighment digitally; verify your Lot ID on the yard display screen before bid acceptance.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    stateCode: 'WB',
    stateName: 'West Bengal',
    apmcActAndRules:
      'West Bengal Agricultural Produce Marketing (Regulation) Act, 1972 & Rules (governs Regulated Market Committees / Krishak Bazars, weighment slips, and Market Secretary dispute orders).',
    regulatoryAuthority: 'West Bengal State Agricultural Marketing Board (WBSAMB)',
    officialPortalUrl: 'https://wbagrimarketingboard.gov.in',
    secondaryPortalUrl: 'https://wb.gov.in',
    stateReceiptTerms: 'Krishak Bazar / RMC Gate Entry, Weighment Slip & Sale Voucher',
    spotDisputeAuthority: 'Secretary, Regulated Market Committee (RMC) / Krishak Bazar Officer',
    districtAndWeightAuthority:
      'District Agricultural Marketing Officer (DAMO) & Assistant Controller of Legal Metrology',
    stateEscalationOffice: 'Chief Executive Officer, WBSAMB & Directorate of Agricultural Marketing (Kolkata)',
    officialHelpline: '1800-103-1967 / https://wbagrimarketingboard.gov.in',
    specialNote: 'Krishak Bazars and RMC yards operate under WBSAMB oversight; log weighment/grading complaints with the RMC Secretary before exit.',
    lastVerified: '2026-12-17',
  }),
]);

export const DISPUTE_TYPES = Object.freeze([
  Object.freeze({
    disputeTypeId: 'WEIGHT_SHORTAGE',
    title: 'Short Weighment or Uncalibrated Scale Dispute',
    summary:
      'Scale/weighbridge reading appears lower than actual load, weighman refuses zero-tare check, or electronic slip weight does not match bag count.',
    primaryStatutoryHook: 'State APMC Bye-Laws + Legal Metrology Act, 2009 (Scale Stamping & Accuracy)',
    immediateAction:
      'Stop unloading/lifting immediately; demand live zero-tare verification or re-weighment on an alternate stamped APMC weighbridge in presence of the Mandi Secretary.',
  }),
  Object.freeze({
    disputeTypeId: 'TARE_OR_BAG_DEDUCTION',
    title: 'Excess Tare Weight or Illegal Katoti / Karda Cut',
    summary:
      'Buyer or Arhatiya deducts extra kg per bag (bardana/dust/sample cut) beyond statutory APMC tare norms.',
    primaryStatutoryHook: 'State APMC Rules Prohibiting Unauthorized Trade Allowances (Katoti/Dhalta)',
    immediateAction:
      'Insist on actual weighing of empty bags (actual tare) and ask the Mandi Secretary to strike down any non-statutory deduction on the Sale Bill / J-Form.',
  }),
  Object.freeze({
    disputeTypeId: 'QUALITY_OR_MOISTURE_DOWNGRADE',
    title: 'Contested Assaying Report or Moisture / Grade Downgrade',
    summary:
      'Assaying lab report or buyer inspection shows much higher moisture, foreign matter, or damaged grain than expected, triggering steep quality cuts or rejection.',
    primaryStatutoryHook: 'State APMC Assaying Rules / e-NAM Quality Arbitration Protocol',
    immediateAction:
      'Do NOT surrender the lot. Present your sealed counter-sample / demand referee sample re-assaying and check moisture meter calibration certificate.',
  }),
  Object.freeze({
    disputeTypeId: 'POST_AUCTION_PRICE_CUT',
    title: 'Post-Auction Rate Reduction or Unilateral Cancellation',
    summary:
      'After winning the auction bid, buyer attempts to reduce the per-quintal rate at weighment citing alleged hidden quality defects.',
    primaryStatutoryHook: 'State APMC Auction Finality & Buyer Licence Conditions',
    immediateAction:
      'Show the Auction Bid Sheet / e-NAM Lot ID; file a spot complaint with the Auction Supervisor / Mandi Secretary holding the buyer to the auctioned bid or ordering supervised re-auction at buyer default risk.',
  }),
  Object.freeze({
    disputeTypeId: 'PRIVATE_CONTRACT_BREACH',
    title: 'Private Procurement / Farm-Gate Contract Weight or Quality Dispute',
    summary:
      'Dispute occurred outside a notified APMC yard under a private buyer, aggregator, warehouse, or corporate procurement agreement.',
    primaryStatutoryHook: 'Written Contract Terms, Indian Contract Act 1872, Legal Metrology Act 2009 & State Direct Purchase Licence Conditions',
    immediateAction:
      'Check if the buyer holds a State Direct Marketing / Private Market Licence; preserve private weighbridge slip, signed delivery note, sealed sample, and escalate via Legal Metrology / NCH / Civil-Consumer or State Dispute Authority.',
  }),
]);

/**
 * Private evidence checklist items (receipts, sample slips, and dates) stored/managed privately by the farmer.
 */
export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    itemId: 'gate_entry_lot_slip',
    category: 'RECEIPTS_AND_LOT_RECORDS',
    label: 'Gate Entry Pass & Lot ID Number',
    detail: 'Original or SMS/printed Gate Pass showing Market Yard name, Lot ID, bag count, and entry date/time.',
    criticalFor: Object.freeze(['WEIGHT_SHORTAGE', 'TARE_OR_BAG_DEDUCTION', 'QUALITY_OR_MOISTURE_DOWNGRADE', 'POST_AUCTION_PRICE_CUT']),
    requiresDateTracking: true,
    dateFieldLabel: 'Arrival / Gate Entry Date & Time',
  }),
  Object.freeze({
    itemId: 'weighment_slip_original',
    category: 'RECEIPTS_AND_LOT_RECORDS',
    label: 'Original Weighment Slip (Tulaai / Kata Parchi)',
    detail: 'Printed or carbon weighbridge slip showing Gross Weight, Tare Weight, Net Weight, bag count, scale ID, and weighman ID.',
    criticalFor: Object.freeze(['WEIGHT_SHORTAGE', 'TARE_OR_BAG_DEDUCTION', 'PRIVATE_CONTRACT_BREACH']),
    requiresDateTracking: true,
    dateFieldLabel: 'Weighment Date & Time',
  }),
  Object.freeze({
    itemId: 'scale_seal_and_tare_photo',
    category: 'WEIGHTS_AND_WITNESS_PROOF',
    label: 'Scale Zero-Reading, Calibration Certificate & Empty-Tare Photo',
    detail: 'Photo/note of weighbridge calibration validity date, zero-balance display before loading, and empty trolley/bag weight check.',
    criticalFor: Object.freeze(['WEIGHT_SHORTAGE', 'TARE_OR_BAG_DEDUCTION', 'PRIVATE_CONTRACT_BREACH']),
    requiresDateTracking: false,
    dateFieldLabel: null,
  }),
  Object.freeze({
    itemId: 'assaying_lab_sample_slip',
    category: 'SAMPLE_SLIPS_AND_ASSAYING',
    label: 'Assaying Lab Sample Slip & Moisture / Quality Report',
    detail: 'Printed/digital Assaying Certificate or moisture meter slip showing Lot ID, analyst ID, moisture %, foreign matter %, damaged %, and grade.',
    criticalFor: Object.freeze(['QUALITY_OR_MOISTURE_DOWNGRADE', 'POST_AUCTION_PRICE_CUT', 'PRIVATE_CONTRACT_BREACH']),
    requiresDateTracking: true,
    dateFieldLabel: 'Sampling & Assaying Test Date/Time',
  }),
  Object.freeze({
    itemId: 'sealed_counter_sample',
    category: 'SAMPLE_SLIPS_AND_ASSAYING',
    label: 'Sealed Farmer Counter-Sample / Referee Sample Packet',
    detail: 'Tamper-evident sealed sample packet drawn jointly from the lot with matching Lot ID tag, date, and sampler signature.',
    criticalFor: Object.freeze(['QUALITY_OR_MOISTURE_DOWNGRADE', 'POST_AUCTION_PRICE_CUT', 'PRIVATE_CONTRACT_BREACH']),
    requiresDateTracking: true,
    dateFieldLabel: 'Sample Sealing Date',
  }),
  Object.freeze({
    itemId: 'auction_bid_or_contract_record',
    category: 'RECEIPTS_AND_LOT_RECORDS',
    label: 'Auction Bid Slip (Neelam / Tak-Patti) or Signed Private Contract',
    detail: 'APMC/e-NAM Bid Sheet showing winning price & buyer licence, OR written private procurement contract / rate sheet with quality tolerance slabs.',
    criticalFor: Object.freeze(['POST_AUCTION_PRICE_CUT', 'TARE_OR_BAG_DEDUCTION', 'PRIVATE_CONTRACT_BREACH']),
    requiresDateTracking: true,
    dateFieldLabel: 'Auction / Contract Signing Date',
  }),
  Object.freeze({
    itemId: 'sale_bill_deduction_voucher',
    category: 'RECEIPTS_AND_LOT_RECORDS',
    label: 'Sale Bill / J-Form / 6R Showing Itemized Deductions',
    detail: 'Final settlement voucher showing billed net weight, rate, and any alleged quality/bardana/katoti deductions.',
    criticalFor: Object.freeze(['TARE_OR_BAG_DEDUCTION', 'POST_AUCTION_PRICE_CUT', 'WEIGHT_SHORTAGE']),
    requiresDateTracking: true,
    dateFieldLabel: 'Sale Bill / Settlement Date',
  }),
  Object.freeze({
    itemId: 'spot_written_dispute_ack',
    category: 'DATES_AND_COMPLAINT_FILING',
    label: 'Dated Spot Objection Memo & Mandi Secretary Receipt',
    detail: 'Signed & dated written objection logged BEFORE lot lifting (with Complaint Register serial number or buyer acknowledgement).',
    criticalFor: Object.freeze(['WEIGHT_SHORTAGE', 'TARE_OR_BAG_DEDUCTION', 'QUALITY_OR_MOISTURE_DOWNGRADE', 'POST_AUCTION_PRICE_CUT']),
    requiresDateTracking: true,
    dateFieldLabel: 'Dispute Filing Date & Time',
  }),
]);

/**
 * Structured comparison between Regulated APMC Market Yard procedures and Private Procurement Contracts.
 */
export const REGULATED_MARKET_VS_PRIVATE_CONTRACT = Object.freeze({
  headline:
    'Regulated APMC Market Yard vs. Private Procurement Contract: Your statutory rights, price finality, weighment/assaying guarantees, and complaint forum depend entirely on whether the trade occurred inside a notified APMC/e-NAM yard or under a bilateral private contract.',
  comparisonDimensions: Object.freeze([
    Object.freeze({
      dimensionId: 'governing_law',
      dimension: 'Governing Law & Oversight',
      regulatedMarketYard:
        'State APMC / Agricultural Marketing Act, Market Committee Bye-Laws, e-NAM Trade Guidelines, and Legal Metrology Act, 2009.',
      privateProcurementContract:
        'Bilateral Contract Terms, Indian Contract Act 1872, Sale of Goods Act 1930, Legal Metrology Act 2009 (for weighing), plus State Direct-Purchase / Private Market Licence rules (only if buyer is licensed under state law).',
    }),
    Object.freeze({
      dimensionId: 'price_discovery_finality',
      dimension: 'Price Discovery & Post-Bid Finality',
      regulatedMarketYard:
        'Transparent open auction or e-NAM electronic bidding. Once the farmer accepts the bid, the buyer cannot arbitrarily cut the rate after weighment starts.',
      privateProcurementContract:
        'Negotiated bilateral price or pre-printed company grade-rate schedule. Rate adjustments depend on what the written contract specifies for moisture/quality variances.',
    }),
    Object.freeze({
      dimensionId: 'weighment_control',
      dimension: 'Weighment & Tare Rules',
      regulatedMarketYard:
        'Weighing must occur on APMC-authorized, Legal Metrology-stamped scales operated by licensed weighmen (Tula). Unauthorized katoti/karda/extra bag weight cuts are prohibited.',
      privateProcurementContract:
        'Uses buyer’s or agreed third-party Dharmakanta weighbridge. While Legal Metrology accuracy laws still apply, bag-tare and moisture-shrinkage rules depend heavily on contract clauses.',
    }),
    Object.freeze({
      dimensionId: 'assaying_and_retesting',
      dimension: 'Assaying & Right to Re-Assaying',
      regulatedMarketYard:
        'Supervised mandi/e-NAM assaying lab testing with right to view parameter readings, hold a sealed counter-sample, and demand referee re-assaying before lot lifting.',
      privateProcurementContract:
        'Buyer’s private lab or field surveyor assesses quality; farmer has NO automatic statutory re-assaying right unless written into the contract (so insisting on a sealed joint sample is vital).',
    }),
    Object.freeze({
      dimensionId: 'dispute_forum',
      dimension: 'Official Complaint & Enforcement Forum',
      regulatedMarketYard:
        '1) Mandi Secretary / Market Committee Dispute Sub-Committee (same-day hold/order), 2) District Marketing Officer & Legal Metrology Inspector, 3) State Marketing Board / Director of Agricultural Marketing.',
      privateProcurementContract:
        'APMC Market Committee generally lacks jurisdiction over off-yard bilateral contracts unless covered by a State Direct-Purchase Licence or State Contract Farming Authority. Escalate via Legal Metrology (for scale cheating), National Consumer Helpline (1915), SDO/District Magistrate conciliation, or Civil/Commercial Remedies.',
    }),
  ]),
});

/**
 * Escapes HTML special characters to prevent XSS in offline printable evidence sheets.
 */
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isOfficialGovUrl(url) {
  return typeof url === 'string' && /^https:\/\/[a-z0-9.-]+\.(gov|nic)\.in(\/|$)/i.test(url.trim());
}

/**
 * Sanitizes farmer dispute inputs by stripping prohibited PII/credential fields
 * and trimming normal metadata values.
 */
export function sanitizeDisputeInput(input = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Dispute input must be a non-null object.');
  }

  const sanitized = {};
  const redactedFields = [];

  for (const [key, value] of Object.entries(input)) {
    const normalizedKey = key.toLowerCase();
    const isProhibited = PROHIBITED_PII_FIELDS.some((p) => normalizedKey.includes(p));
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
    privacyPolicy: PRIVATE_EVIDENCE_PRIVACY_POLICY,
  };
}

/**
 * Checks whether an official source verification date is within MAX_SOURCE_VERIFICATION_AGE_DAYS.
 */
export function evaluateSourceVerificationFreshness(lastVerified, referenceDate = new Date()) {
  const verifiedMs = Date.parse(lastVerified);
  if (Number.isNaN(verifiedMs) || !(referenceDate instanceof Date) || Number.isNaN(referenceDate.getTime())) {
    return { fresh: false, ageDays: null, status: 'UNKNOWN' };
  }
  const ageDays = Math.max(0, Math.floor((referenceDate.getTime() - verifiedMs) / (1000 * 60 * 60 * 24)));
  return {
    fresh: ageDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS,
    ageDays,
    status: ageDays <= MAX_SOURCE_VERIFICATION_AGE_DAYS ? 'FRESH' : 'STALE',
  };
}

/**
 * Explains weighment slip, lot/auction record, and assaying terminology.
 */
export function explainWeighmentAndAssayingTerm({ query = '', category = null } = {}) {
  const normalizedQuery = String(query || '').trim().toLowerCase();
  const normalizedCategory = category ? String(category).trim().toUpperCase() : null;

  const categoryFiltered = normalizedCategory
    ? MARKET_YARD_TERMINOLOGY.filter((entry) => entry.category === normalizedCategory)
    : MARKET_YARD_TERMINOLOGY;

  if (!normalizedQuery) {
    return {
      matched: false,
      query: '',
      category: normalizedCategory,
      primaryExplanation: null,
      entries: categoryFiltered,
    };
  }

  const matchedEntries = categoryFiltered.filter((entry) => {
    const haystack = [
      entry.termId,
      entry.term,
      entry.plainMeaning,
      ...entry.aliases,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  return {
    matched: matchedEntries.length > 0,
    query: normalizedQuery,
    category: normalizedCategory,
    primaryExplanation: matchedEntries[0] || null,
    entries: matchedEntries.length > 0 ? matchedEntries : categoryFiltered,
  };
}

/**
 * Routes a farmer to state APMC / market committee rules and official complaint contacts.
 */
export function routeStateApmcRulesAndContacts({
  stateCodeOrName = '',
  marketYardName = '',
  disputeTypeId = 'WEIGHT_SHORTAGE',
  asOfDate = new Date(),
} = {}) {
  const sanitized = sanitizeDisputeInput({
    stateCodeOrName,
    marketYardName,
    disputeTypeId,
  });

  const cleanStateQuery = String(sanitized.sanitized.stateCodeOrName || '').trim().toLowerCase();
  const cleanYard = String(sanitized.sanitized.marketYardName || '').trim();
  const cleanDisputeId = String(sanitized.sanitized.disputeTypeId || 'WEIGHT_SHORTAGE').trim().toUpperCase();

  const matchedState = STATE_APMC_DISPUTE_DIRECTORY.find(
    (s) =>
      s.stateCode.toLowerCase() === cleanStateQuery ||
      s.stateName.toLowerCase() === cleanStateQuery
  );

  const matchedDispute =
    DISPUTE_TYPES.find((d) => d.disputeTypeId === cleanDisputeId) || DISPUTE_TYPES[0];

  const nationalContacts = NATIONAL_MARKET_AND_DISPUTE_SOURCES.map((src) => ({
    ...src,
    isOfficialGovUrl: isOfficialGovUrl(src.url),
    verificationFreshness: evaluateSourceVerificationFreshness(src.lastVerified, asOfDate),
  }));

  if (!matchedState) {
    return {
      stateMatched: false,
      marketYardName: cleanYard || null,
      disputeType: matchedDispute,
      timingRule: DISPUTE_TIMING_CRITICAL_RULE,
      stateDirectoryEntry: null,
      escalationLadder: [
        {
          level: 1,
          forum: 'Mandi Secretary / Market Committee Office (Inside Market Yard)',
          whenToUse: 'Immediately before lot lifting (Uthaan) for weight, tare, auction, or quality disputes.',
        },
        {
          level: 2,
          forum: 'District Agricultural Marketing Officer (DMO) & District Legal Metrology Inspector',
          whenToUse: 'When scale tampering is suspected or spot complaint is unresolved within 24 hours.',
        },
        {
          level: 3,
          forum: 'State Agricultural Marketing Board / e-NAM Helpline (1800-270-0224)',
          whenToUse: 'For systemic APMC violations, unlicensed deductions, or e-NAM assaying/settlement failures.',
        },
        {
          level: 4,
          forum: 'National Consumer Helpline (1915) / CPGRAMS (https://pgportal.gov.in)',
          whenToUse: 'If state authorities do not respond or for private buyer weights & measures violations.',
        },
      ],
      nationalContacts,
    };
  }

  const stateVerification = evaluateSourceVerificationFreshness(matchedState.lastVerified, asOfDate);

  const escalationLadder = [
    {
      level: 1,
      forum: matchedState.spotDisputeAuthority,
      whenToUse: 'Same-day spot complaint BEFORE lot lifting or gate exit.',
    },
    {
      level: 2,
      forum: matchedState.districtAndWeightAuthority,
      whenToUse: 'For weighbridge/scale re-verification, sealed sample arbitration, or if Level 1 refuses written memo.',
    },
    {
      level: 3,
      forum: matchedState.stateEscalationOffice,
      whenToUse: 'Formal appeal under State APMC Rules / State Grievance Portal.',
    },
    {
      level: 4,
      forum: 'e-NAM Helpline (1800-270-0224) / NCH (1915) / CPGRAMS (https://pgportal.gov.in)',
      whenToUse: 'National escalation if state board or district officer fails to act.',
    },
  ];

  return {
    stateMatched: true,
    marketYardName: cleanYard || null,
    disputeType: matchedDispute,
    timingRule: DISPUTE_TIMING_CRITICAL_RULE,
    stateDirectoryEntry: {
      ...matchedState,
      primaryOfficialGovUrl: isOfficialGovUrl(matchedState.officialPortalUrl)
        ? matchedState.officialPortalUrl
        : matchedState.officialGovUrl || matchedState.secondaryPortalUrl,
      verificationFreshness: stateVerification,
    },
    escalationLadder,
    nationalContacts,
  };
}

/**
 * Builds a private evidence checklist for receipts, sample slips, and dates.
 * Strips any accidental PII keys and keeps all evidence strictly local/private.
 */
export function buildPrivateEvidenceChecklist({
  disputeTypeId = 'WEIGHT_SHORTAGE',
  collectedItemIds = [],
  recordedDates = {},
  lotMetadata = {},
} = {}) {
  const sanitizedDatesResult = sanitizeDisputeInput(recordedDates);
  const sanitizedLotResult = sanitizeDisputeInput(lotMetadata);

  const normalizedDisputeId = String(disputeTypeId || 'WEIGHT_SHORTAGE').trim().toUpperCase();
  const matchedDispute =
    DISPUTE_TYPES.find((d) => d.disputeTypeId === normalizedDisputeId) || DISPUTE_TYPES[0];

  const collectedSet = new Set(
    Array.isArray(collectedItemIds) ? collectedItemIds.map((id) => String(id).trim()) : []
  );

  const evaluatedItems = EVIDENCE_CHECKLIST_ITEMS.map((item) => {
    const isCriticalForDispute = item.criticalFor.includes(matchedDispute.disputeTypeId);
    const isCollected = collectedSet.has(item.itemId);
    const recordedDate = sanitizedDatesResult.sanitized[item.itemId] || null;
    const missingCriticalDate = item.requiresDateTracking && isCollected && !recordedDate;

    return {
      ...item,
      isCriticalForDispute,
      status: isCollected ? 'COLLECTED' : 'MISSING',
      recordedDate,
      dateStatus: !item.requiresDateTracking
        ? 'NOT_REQUIRED'
        : recordedDate
          ? 'DATE_RECORDED'
          : 'DATE_NEEDED',
      missingCriticalDate,
    };
  });

  const criticalItems = evaluatedItems.filter((item) => item.isCriticalForDispute);
  const missingCriticalItems = criticalItems.filter((item) => item.status === 'MISSING');
  const itemsMissingDates = evaluatedItems.filter((item) => item.missingCriticalDate);

  let readinessStatus = 'READY_FOR_DISPUTE_FILING';
  if (missingCriticalItems.length > 0) {
    readinessStatus = 'MISSING_CRITICAL_EVIDENCE';
  } else if (itemsMissingDates.length > 0) {
    readinessStatus = 'COLLECTED_ADD_CRITICAL_DATES';
  }

  return {
    privacyNotice: PRIVATE_EVIDENCE_PRIVACY_POLICY,
    storedOnServer: false,
    redactedPiiCount: sanitizedDatesResult.redactedCount + sanitizedLotResult.redactedCount,
    disputeType: matchedDispute,
    sanitizedLotMetadata: sanitizedLotResult.sanitized,
    readinessStatus,
    totalItemsCount: evaluatedItems.length,
    collectedCount: evaluatedItems.filter((i) => i.status === 'COLLECTED').length,
    criticalMissingCount: missingCriticalItems.length,
    missingCriticalItems,
    itemsMissingDates,
    items: evaluatedItems,
  };
}

/**
 * Distinguishes regulated APMC market-yard procedures from private procurement contracts
 * and returns the applicable legal framework, safeguards, and complaint route.
 */
export function distinguishMarketProcedureVsPrivateContract({
  transactionChannel = 'REGULATED_APMC_YARD',
  hasWrittenContract = false,
  hasPrivateMarketLicence = false,
  occurredInsideNotifiedYard = true,
  stateCodeOrName = '',
} = {}) {
  const normalizedChannel = String(transactionChannel || '').trim().toUpperCase();
  const isRegulatedApmc =
    normalizedChannel === 'REGULATED_APMC_YARD' ||
    normalizedChannel === 'ENAM_MANDI' ||
    (occurredInsideNotifiedYard && normalizedChannel !== 'PRIVATE_CONTRACT');

  const stateRouting = stateCodeOrName
    ? routeStateApmcRulesAndContacts({ stateCodeOrName })
    : null;

  if (isRegulatedApmc) {
    const isBiharRepealed = stateRouting?.stateDirectoryEntry?.stateCode === 'BR';
    return {
      channelClassification: isBiharRepealed
        ? 'STATE_WITHOUT_APMC_USE_PACS_AND_LEGAL_METROLOGY'
        : 'REGULATED_APMC_MARKET_YARD',
      apmcJurisdictionApplies: !isBiharRepealed,
      governingFramework: isBiharRepealed
        ? 'Bihar repealed its APMC Act in 2006; PACS/Vyapar Mandal rules, Legal Metrology Act 2009, and District Administration (SDO) remedies apply.'
        : 'State APMC / Agricultural Marketing Act & Bye-Laws, e-NAM Trade Guidelines, and Legal Metrology Act 2009.',
      farmerProtections: [
        'Mandatory electronic/stamped weighment slip and statutory Sale Bill (J-Form / 6R / Tak-Patti).',
        'Ban on arbitrary post-auction price cuts and illegal katoti / karda weight deductions.',
        'Right to sealed counter-sample and supervised re-assaying before lot lifting.',
        'Immediate administrative recourse through the Mandi Secretary / Market Committee Dispute Sub-Committee.',
      ],
      recommendedComplaintRoute: isBiharRepealed
        ? [
            'District Co-operative Officer / Block Co-operative Officer (for PACS procurement)',
            'District Inspector of Legal Metrology (for weighbridge/scale tampering)',
            'Sub-Divisional Officer (SDO) / Bihar Public Grievance Redressal & NCH (1915)',
          ]
        : [
            'Mandi Secretary / Market Committee Office (file written spot objection before lot lifting)',
            'District Agricultural Marketing Officer & Legal Metrology Inspector',
            'State Agricultural Marketing Board / e-NAM Helpline (1800-270-0224)',
          ],
      comparisonTable: REGULATED_MARKET_VS_PRIVATE_CONTRACT.comparisonDimensions,
    };
  }

  return {
    channelClassification: hasPrivateMarketLicence
      ? 'STATE_LICENSED_PRIVATE_MARKET_OR_DIRECT_PURCHASE'
      : 'PRIVATE_BILATERAL_PROCUREMENT_CONTRACT',
    apmcJurisdictionApplies: false,
    privateLicenceOversightApplies: Boolean(hasPrivateMarketLicence),
    governingFramework: hasPrivateMarketLicence
      ? 'State Direct-Purchase / Private Market Licence Rules (Director of Agricultural Marketing) + Indian Contract Act 1872 + Legal Metrology Act 2009.'
      : 'Private Contract Terms, Indian Contract Act 1872, Sale of Goods Act 1930, Consumer Protection Act, and Legal Metrology Act 2009.',
    farmerProtections: [
      hasWrittenContract
        ? 'Enforce written quality tolerance slabs, payment timeline, and agreed third-party lab arbitration clauses in the signed contract.'
        : 'Without a written contract, proving agreed grade/moisture deductions is difficult—rely immediately on weighbridge slips, delivery challans, messages, and sealed samples.',
      'Legal Metrology Act 2009 still prohibits tampered/unverified commercial weighbridges even in private farm-gate trades.',
      hasPrivateMarketLicence
        ? 'Licensed direct-purchase buyers can be reported to the State Director of Agricultural Marketing for licence-condition violations.'
        : 'APMC Mandi Secretary generally cannot adjudicate pure off-yard private bilateral contracts.',
    ],
    recommendedComplaintRoute: [
      hasPrivateMarketLicence
        ? 'State Director of Agricultural Marketing / Licensing Authority (for private-market licence breach)'
        : 'Preservation of signed contract, delivery receipt, and sealed counter-sample',
      'District Legal Metrology Inspector (for short-weighment or faulty private weighbridge)',
      'National Consumer Helpline (1915 / https://consumerhelpline.gov.in), District Magistrate/SDO conciliation, or Civil/Consumer Forum',
    ],
    comparisonTable: REGULATED_MARKET_VS_PRIVATE_CONTRACT.comparisonDimensions,
  };
}

/**
 * Generates an XSS-escaped offline HTML evidence & dispute preparation sheet for a farmer.
 */
export function buildDisputeEvidencePrepHtml({
  stateCodeOrName = '',
  marketYardName = '',
  disputeTypeId = 'WEIGHT_SHORTAGE',
  transactionChannel = 'REGULATED_APMC_YARD',
  collectedItemIds = [],
  recordedDates = {},
  lotMetadata = {},
} = {}) {
  const sanitizedInput = sanitizeDisputeInput({
    stateCodeOrName,
    marketYardName,
    disputeTypeId,
    transactionChannel,
  });

  const routing = routeStateApmcRulesAndContacts({
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
    marketYardName: sanitizedInput.sanitized.marketYardName,
    disputeTypeId: sanitizedInput.sanitized.disputeTypeId,
  });

  const checklist = buildPrivateEvidenceChecklist({
    disputeTypeId: sanitizedInput.sanitized.disputeTypeId,
    collectedItemIds,
    recordedDates,
    lotMetadata,
  });

  const channelGuide = distinguishMarketProcedureVsPrivateContract({
    transactionChannel: sanitizedInput.sanitized.transactionChannel,
    stateCodeOrName: sanitizedInput.sanitized.stateCodeOrName,
  });

  const stateTitle = routing.stateMatched
    ? routing.stateDirectoryEntry.stateName
    : 'India (Check State APMC / Marketing Board)';

  const checklistHtml = checklist.items
    .map(
      (item) =>
        `<li>[${escapeHtml(item.status)}] <strong>${escapeHtml(item.label)}</strong>` +
        `${item.recordedDate ? ` (Date: ${escapeHtml(item.recordedDate)})` : ''}` +
        `: ${escapeHtml(item.detail)}</li>`
    )
    .join('');

  const contactHtml = routing.stateMatched
    ? `<p><strong>Regulatory Authority:</strong> ${escapeHtml(routing.stateDirectoryEntry.regulatoryAuthority)}</p>
       <p><strong>Applicable Rules:</strong> ${escapeHtml(routing.stateDirectoryEntry.apmcActAndRules)}</p>
       <p><strong>Official Portal:</strong> ${escapeHtml(routing.stateDirectoryEntry.primaryOfficialGovUrl)}</p>
       <p><strong>Spot Dispute Forum:</strong> ${escapeHtml(routing.stateDirectoryEntry.spotDisputeAuthority)}</p>
       <p><strong>District &amp; Weights Authority:</strong> ${escapeHtml(routing.stateDirectoryEntry.districtAndWeightAuthority)}</p>
       <p><strong>Helpline:</strong> ${escapeHtml(routing.stateDirectoryEntry.officialHelpline)}</p>`
    : `<p><strong>e-NAM Portal:</strong> https://enam.gov.in (1800-270-0224) | <strong>Legal Metrology / NCH:</strong> https://consumerhelpline.gov.in (1915)</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>APMC Weighment &amp; Assaying Dispute Preparation Sheet (#3350)</title>
</head>
<body>
  <main>
    <h1>Market Yard Weighment &amp; Assaying Dispute Preparation Sheet</h1>
    <p><strong>Privacy Rule:</strong> ${escapeHtml(PRIVATE_EVIDENCE_PRIVACY_POLICY)}</p>
    <p><strong>Critical Spot Rule:</strong> ${escapeHtml(DISPUTE_TIMING_CRITICAL_RULE)}</p>
    <p><strong>State / Region:</strong> ${escapeHtml(stateTitle)}${
      routing.marketYardName ? ` — Yard: ${escapeHtml(routing.marketYardName)}` : ''
    }</p>
    <p><strong>Dispute Type:</strong> ${escapeHtml(routing.disputeType.title)}</p>
    <p><strong>Channel Classification:</strong> ${escapeHtml(channelGuide.channelClassification)}</p>
    <p><strong>Checklist Readiness:</strong> ${escapeHtml(checklist.readinessStatus)}</p>
    <section>
      <h2>Official Rules &amp; Complaint Contacts</h2>
      ${contactHtml}
    </section>
    <section>
      <h2>Private Evidence Checklist (Receipts, Sample Slips &amp; Dates)</h2>
      <ul>${checklistHtml}</ul>
    </section>
  </main>
</body>
</html>`;
}

/**
 * Convenience aggregator returning the complete Issue #3350 guide payload.
 */
export function getApmcWeighmentAssayingDisputeGuide({
  stateCodeOrName = '',
  marketYardName = '',
  disputeTypeId = 'WEIGHT_SHORTAGE',
  transactionChannel = 'REGULATED_APMC_YARD',
  hasWrittenContract = false,
  hasPrivateMarketLicence = false,
  occurredInsideNotifiedYard = true,
  termQuery = '',
  collectedItemIds = [],
  recordedDates = {},
  lotMetadata = {},
  asOfDate = new Date(),
} = {}) {
  const sanitizedInput = sanitizeDisputeInput({
    stateCodeOrName,
    marketYardName,
    disputeTypeId,
    transactionChannel,
    termQuery,
  });

  const clean = sanitizedInput.sanitized;

  const terminology = explainWeighmentAndAssayingTerm({
    query: clean.termQuery || '',
  });

  const rulesAndContacts = routeStateApmcRulesAndContacts({
    stateCodeOrName: clean.stateCodeOrName,
    marketYardName: clean.marketYardName,
    disputeTypeId: clean.disputeTypeId,
    asOfDate,
  });

  const privateEvidenceChecklist = buildPrivateEvidenceChecklist({
    disputeTypeId: clean.disputeTypeId,
    collectedItemIds,
    recordedDates,
    lotMetadata,
  });

  const regulatedVsPrivate = distinguishMarketProcedureVsPrivateContract({
    transactionChannel: clean.transactionChannel,
    hasWrittenContract,
    hasPrivateMarketLicence,
    occurredInsideNotifiedYard,
    stateCodeOrName: clean.stateCodeOrName,
  });

  return {
    metadata: ISSUE_3350_METADATA,
    privacyPolicy: PRIVATE_EVIDENCE_PRIVACY_POLICY,
    timingRule: DISPUTE_TIMING_CRITICAL_RULE,
    scopeBoundary: SCOPE_BOUNDARY_NOTE,
    redactedCount: sanitizedInput.redactedCount + privateEvidenceChecklist.redactedPiiCount,
    terminology,
    rulesAndContacts,
    privateEvidenceChecklist,
    regulatedVsPrivate,
  };
}
