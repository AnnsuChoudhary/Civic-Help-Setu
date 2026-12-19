/**
 * Official Fixtures, Jurisdiction Rules, Anti-Scam Checks, Checklists, and
 * Contextual Glossary for Abandoned & Unclaimed Property Public Notice Verification (#3822).
 *
 * Strict Grounding Rules:
 * - Every rule/notice carries an official URL, publicationDate, verificationDate, and supersession history where applicable.
 * - Realistic fixtures explicitly include amended notices, duplicate records, conflicting notices, stale records,
 *   incomplete records, and state/district coverage gaps.
 * - Never invents fees, deadlines, legal conclusions, or entitlements when official records are incomplete.
 */

import {
  AUTHORITY_TYPES,
  GEOGRAPHY_LEVELS,
  PROPERTY_CATEGORIES,
  createAuthorityModel,
  createPropertyCategory,
  createPublicNoticeRecord,
} from '../services/unclaimedPropertyModels.js';

export const UNCLAIMED_PROPERTY_DATA_VERSION = '2026.12.19-unclaimed-property-v1';

export const OFFICIAL_AUTHORITIES = Object.freeze({
  rbi: createAuthorityModel({
    id: 'rbi',
    name: 'Reserve Bank of India (RBI) — DEA Fund & UDGAM',
    shortName: 'RBI / UDGAM',
    authorityType: AUTHORITY_TYPES.CENTRAL_BANKING_REGULATOR,
    jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    officialPortalUrl: 'https://udgam.rbi.org.in',
    grievancePortalUrl: 'https://cms.rbi.org.in',
    helpline: '14440 (RBI Contact Centre) / 14448',
    allowedDomains: ['rbi.org.in', 'udgam.rbi.org.in', 'cms.rbi.org.in', 'sachet.rbi.org.in'],
  }),
  iepfa: createAuthorityModel({
    id: 'iepfa',
    name: 'Investor Education and Protection Fund Authority (IEPFA), Ministry of Corporate Affairs',
    shortName: 'IEPFA (MCA)',
    authorityType: AUTHORITY_TYPES.SECURITIES_INVESTOR_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    officialPortalUrl: 'https://www.iepf.gov.in',
    grievancePortalUrl: 'https://www.mca.gov.in',
    helpline: '1800-11-4667 / IEPFA Helpdesk',
    allowedDomains: ['iepf.gov.in', 'mca.gov.in', 'sebi.gov.in', 'scores.sebi.gov.in'],
  }),
  irdai: createAuthorityModel({
    id: 'irdai',
    name: 'Insurance Regulatory and Development Authority of India (IRDAI)',
    shortName: 'IRDAI / Bima Bharosa',
    authorityType: AUTHORITY_TYPES.INSURANCE_REGULATOR,
    jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    officialPortalUrl: 'https://irdai.gov.in',
    grievancePortalUrl: 'https://bimabharosa.irdai.gov.in',
    helpline: '155255 / 1800-4254-732',
    allowedDomains: ['irdai.gov.in', 'bimabharosa.irdai.gov.in'],
  }),
  epfo: createAuthorityModel({
    id: 'epfo',
    name: 'Employees’ Provident Fund Organisation (EPFO)',
    shortName: 'EPFO',
    authorityType: AUTHORITY_TYPES.PROVIDENT_FUND_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    officialPortalUrl: 'https://www.epfindia.gov.in',
    grievancePortalUrl: 'https://epfigms.gov.in',
    helpline: '1800-118-005',
    allowedDomains: ['epfindia.gov.in', 'epfigms.gov.in'],
  }),
  mhRevenue: createAuthorityModel({
    id: 'mh-revenue',
    name: 'Maharashtra Revenue & Forest Department / IGR Maharashtra',
    shortName: 'Maharashtra Revenue & IGR',
    authorityType: AUTHORITY_TYPES.STATE_REVENUE_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.STATE,
    officialPortalUrl: 'https://bhulekh.mahabhumi.gov.in',
    grievancePortalUrl: 'https://igrmaharashtra.gov.in',
    helpline: '1800-233-4676 (IGR Maharashtra)',
    allowedDomains: ['mahabhumi.gov.in', 'igrmaharashtra.gov.in', 'maharashtra.gov.in'],
  }),
  tnRevenue: createAuthorityModel({
    id: 'tn-revenue',
    name: 'Tamil Nadu Revenue & Disaster Management / Registration Department',
    shortName: 'TN Revenue & TNREGINET',
    authorityType: AUTHORITY_TYPES.STATE_REVENUE_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.STATE,
    officialPortalUrl: 'https://eservices.tn.gov.in',
    grievancePortalUrl: 'https://tnreginet.gov.in',
    helpline: '1800-102-5174 (TNREGINET)',
    allowedDomains: ['tn.gov.in', 'eservices.tn.gov.in', 'tnreginet.gov.in'],
  }),
  kaRevenue: createAuthorityModel({
    id: 'ka-revenue',
    name: 'Karnataka Revenue Department (Bhoomi / Kaveri)',
    shortName: 'Karnataka Revenue',
    authorityType: AUTHORITY_TYPES.STATE_REVENUE_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.STATE,
    officialPortalUrl: 'https://landrecords.karnataka.gov.in',
    grievancePortalUrl: 'https://kaveri.karnataka.gov.in',
    helpline: '080-22113255 (Bhoomi Monitoring Cell)',
    allowedDomains: ['karnataka.gov.in', 'landrecords.karnataka.gov.in', 'kaveri.karnataka.gov.in'],
  }),
  dlRevenue: createAuthorityModel({
    id: 'dl-revenue',
    name: 'Revenue Department, Government of NCT of Delhi (DORIS / e-District)',
    shortName: 'Delhi Revenue',
    authorityType: AUTHORITY_TYPES.STATE_REVENUE_AUTHORITY,
    jurisdictionLevel: GEOGRAPHY_LEVELS.STATE,
    officialPortalUrl: 'https://revenue.delhi.gov.in',
    grievancePortalUrl: 'https://doris.delhigovt.nic.in',
    helpline: '1031 (Delhi e-District / Citizen Helpline)',
    allowedDomains: ['delhi.gov.in', 'revenue.delhi.gov.in', 'doris.delhigovt.nic.in'],
  }),
  cyberHelpline: createAuthorityModel({
    id: 'i4c-1930',
    name: 'Indian Cyber Crime Coordination Centre (I4C) & RBI Sachet',
    shortName: 'Cyber Crime 1930 / Sachet',
    authorityType: AUTHORITY_TYPES.CYBER_FRAUD_HELPLINE,
    jurisdictionLevel: GEOGRAPHY_LEVELS.NATIONAL,
    officialPortalUrl: 'https://cybercrime.gov.in',
    grievancePortalUrl: 'https://sachet.rbi.org.in',
    helpline: '1930 (National Cyber Crime Helpline)',
    allowedDomains: ['cybercrime.gov.in', 'sachet.rbi.org.in'],
  }),
});

export const PROPERTY_CATEGORIES_META = Object.freeze([
  createPropertyCategory({
    id: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    label: 'Unclaimed Bank Deposits (RBI DEA Fund / UDGAM)',
    plainLabel: 'Old savings, current, or fixed deposit accounts left unused in banks',
    statutoryBasis: 'Section 26A of the Banking Regulation Act, 1949 & RBI DEA Fund Scheme, 2014',
    generalThresholdNote:
      'Inoperative/unclaimed bank deposits (10+ years without customer-induced transaction) are transferred to RBI’s DEA Fund. General threshold only — check with the bank branch.',
    claimRuleSummary:
      'RBI UDGAM is a centralised search portal only. Actual claim and KYC verification are processed by the respective bank branch, not by RBI directly and never by paid third-party agents.',
    distinguishingMarkers: [
      'Passbook, term-deposit receipt, cheque book, or bank customer ID',
      '10-year inoperative deposit rule under RBI DEA Fund',
      'Claim is filed at the holding bank branch (not via UPI or agents)',
    ],
  }),
  createPropertyCategory({
    id: PROPERTY_CATEGORIES.FINANCIAL_ASSETS,
    label: 'Unclaimed Financial Assets (Shares, Dividends, Insurance, EPF)',
    plainLabel: 'Unclaimed shares, mutual funds, dividends, insurance payouts, or PF balances',
    statutoryBasis:
      'Companies Act, 2013 (Sections 124–125) & IEPFA Rules; IRDAI Master Circular on Unclaimed Amounts; EPF & MP Act, 1952',
    generalThresholdNote:
      'Unclaimed dividends/shares for 7 consecutive years transfer to IEPFA; unclaimed insurance amounts >10 years transfer to Senior Citizens’ Welfare Fund (with claim rights preserved under law).',
    claimRuleSummary:
      'Each asset class uses its own official statutory route: IEPF-5 (with company Nodal Officer) for shares/dividends, insurer/Bima Bharosa for policies, EPFO UAN portal for PF.',
    distinguishingMarkers: [
      'Share certificates, folio/DP ID, dividend warrants, policy bond, or EPF UAN',
      'Different regulators: IEPFA/SEBI vs IRDAI vs EPFO vs India Post',
      'Company Nodal Officer verification required for IEPF-5 claims',
    ],
  }),
  createPropertyCategory({
    id: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    label: 'Abandoned / Unclaimed Immovable Property & Revenue Public Notices',
    plainLabel: 'Land, flats, or buildings listed in state revenue, collectorate, or municipal notices',
    statutoryBasis:
      'Article 296 of the Constitution (Escheat / Bona Vacantia) & respective State Land Revenue Codes / Municipal Acts',
    generalThresholdNote:
      'Rules, objection windows, mutation records, and escheat/auction notices differ strictly by State/UT and District Collectorate. National financial portals do NOT cover immovable property.',
    claimRuleSummary:
      'Verify any claimed notice directly against the State Revenue portal (e.g., Mahabhulekh, TNREGINET, Bhoomi), State Gazette, or District Collectorate notice board — never rely on forwarded PDFs alone.',
    distinguishingMarkers: [
      'Survey/Khasra/Gat number, Municipal ward/assessment ID, or Sub-Registrar deed index',
      'State/District jurisdiction controls notice timelines and objection procedures',
      'Must verify in State Gazette, Revenue Record (RoR), or Collectorate registry',
    ],
  }),
]);

export const VERIFIED_STATE_CHANNELS = Object.freeze([
  Object.freeze({
    state: 'Maharashtra',
    jurisdictionCode: 'IN-MH',
    authorityId: 'mhRevenue',
    coverageStatus: 'verified',
    revenuePortalName: 'Mahabhulekh (7/12 Extract) & IGR Maharashtra e-Search',
    officialUrl: 'https://bhulekh.mahabhumi.gov.in',
    gazetteUrl: 'https://igrmaharashtra.gov.in',
    lastVerified: '2026-12-05',
    notes: 'Verify Record of Rights (7/12), Index-II, and Collectorate escheat/public notices directly on state portals.',
  }),
  Object.freeze({
    state: 'Tamil Nadu',
    jurisdictionCode: 'IN-TN',
    authorityId: 'tnRevenue',
    coverageStatus: 'verified',
    revenuePortalName: 'Tamil Nadu e-Services Land Records & TNREGINET',
    officialUrl: 'https://eservices.tn.gov.in',
    gazetteUrl: 'https://tnreginet.gov.in',
    lastVerified: '2026-12-01',
    notes: 'Verify Patta/Chitta, Encumbrance Certificate (EC), and Revenue Gazette notices on official .tn.gov.in domains.',
  }),
  Object.freeze({
    state: 'Karnataka',
    jurisdictionCode: 'IN-KA',
    authorityId: 'kaRevenue',
    coverageStatus: 'partial',
    revenuePortalName: 'Bhoomi RTC & Kaveri 2.0 Registration',
    officialUrl: 'https://landrecords.karnataka.gov.in',
    gazetteUrl: 'https://kaveri.karnataka.gov.in',
    lastVerified: '2025-01-15',
    notes: 'Record verification is older than 180 days (stale). Confirm current District Collectorate procedure on karnataka.gov.in.',
  }),
  Object.freeze({
    state: 'Delhi',
    jurisdictionCode: 'IN-DL',
    authorityId: 'dlRevenue',
    coverageStatus: 'partial',
    revenuePortalName: 'Delhi Revenue Department & DORIS',
    officialUrl: 'https://revenue.delhi.gov.in',
    gazetteUrl: 'https://doris.delhigovt.nic.in',
    lastVerified: '2026-11-20',
    notes: 'Municipal vs Revenue Collectorate notice fee/deadline rules are incomplete in bundled fixture — verify at SDM/MCD office.',
  }),
]);

export const UNCLAIMED_PROPERTY_NOTICES = Object.freeze([
  // 1. RBI DEA Fund v1 (Superseded historical circular)
  createPublicNoticeRecord({
    id: 'rbi-deaf-2014-v1',
    topicKey: 'rbi_unclaimed_deposit_claim',
    noticeNumber: 'RBI/2013-14/527',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    title: 'Depositor Education and Awareness Fund (DEAF) Scheme, 2014 — Initial Bank Claim Circular',
    plainSummary:
      'Original RBI circular establishing transfer of 10-year inoperative bank deposits to DEA Fund and branch-level refund process (superseded by UDGAM centralised search and 2024 operational circular).',
    authority: OFFICIAL_AUTHORITIES.rbi,
    geography: {
      level: GEOGRAPHY_LEVELS.NATIONAL,
      jurisdictionCode: 'IN',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2014-05-24',
    effectiveTo: '2024-03-31',
    publicationDate: '2014-05-24',
    verificationDate: '2026-11-15',
    verifiedBy: 'Civic Verification Desk',
    sourceUrl: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=8898',
    sourceTitle: 'RBI Master Notification — DEA Fund Scheme, 2014',
    supersededById: 'rbi-udgam-2024-v2',
    amendmentNote: 'Superseded by RBI UDGAM portal & Revised Inoperative Accounts Circular (effective 2024-04-01).',
    claimChannel: 'Respective Bank Branch (with KYC & deposit proof)',
    officialFeeStatement: 'Zero government or RBI search fee.',
    officialDeadlineStatement: 'No forfeiture cutoff; depositors/heirs may claim from the bank at any time.',
    declaredStatusLabel: 'Superseded Historical Circular',
  }),

  // 2. RBI UDGAM v2 (Active amended notice with full supersession history)
  createPublicNoticeRecord({
    id: 'rbi-udgam-2024-v2',
    topicKey: 'rbi_unclaimed_deposit_claim',
    noticeNumber: 'RBI/2023-24/105',
    version: 2,
    categoryId: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    title: 'RBI UDGAM Centralised Portal & Revised Inoperative Accounts / Unclaimed Deposits Instructions',
    plainSummary:
      'Allows citizens to search unclaimed deposits across participating banks on udgam.rbi.org.in for free. Claims still must be submitted directly at the respective bank branch; banks cannot charge a search/activation fee for inoperative accounts.',
    authority: OFFICIAL_AUTHORITIES.rbi,
    geography: {
      level: GEOGRAPHY_LEVELS.NATIONAL,
      jurisdictionCode: 'IN',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2024-04-01',
    effectiveTo: null,
    publicationDate: '2024-01-01',
    verificationDate: '2026-12-10',
    verifiedBy: 'Civic Verification Desk',
    sourceUrl: 'https://udgam.rbi.org.in',
    sourceTitle: 'RBI UDGAM Official Portal & Revised Circular',
    supersedesId: 'rbi-deaf-2014-v1',
    amendmentNote: 'Integrates UDGAM multi-bank search and prohibits penal charges on inoperative accounts.',
    supersessionHistory: [
      {
        noticeId: 'rbi-deaf-2014-v1',
        version: 1,
        title: 'DEA Fund Scheme, 2014 — Initial Bank Claim Circular',
        publicationDate: '2014-05-24',
        effectiveFrom: '2014-05-24',
        effectiveTo: '2024-03-31',
        changeSummary: 'Established 10-year inoperative transfer to DEA Fund and branch claim.',
        sourceUrl: 'https://www.rbi.org.in/Scripts/NotificationUser.aspx?Id=8898',
      },
      {
        noticeId: 'rbi-udgam-2024-v2',
        version: 2,
        title: 'RBI UDGAM Centralised Portal & Revised Inoperative Accounts Instructions',
        publicationDate: '2024-01-01',
        effectiveFrom: '2024-04-01',
        effectiveTo: null,
        changeSummary: 'Added UDGAM search portal and clarified zero activation charges for inoperative accounts.',
        sourceUrl: 'https://udgam.rbi.org.in',
      },
    ],
    claimChannel: 'Search on https://udgam.rbi.org.in; submit claim & KYC directly at holding bank branch.',
    officialFeeStatement: 'No fee on RBI UDGAM; RBI prohibits minimum-balance penalties on inoperative accounts.',
    officialDeadlineStatement: 'No deadline expires a depositor/legal heir’s right to claim DEA Fund deposits.',
    declaredStatusLabel: 'Active Official Rule (Amended)',
  }),

  // 3. IEPFA Financial Assets Notice
  createPublicNoticeRecord({
    id: 'iepfa-form5-2024',
    topicKey: 'iepfa_shares_dividend_claim',
    noticeNumber: 'IEPFA/2024/FORM-5',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.FINANCIAL_ASSETS,
    title: 'IEPFA Refund Procedure (Form IEPF-5) for Unclaimed Shares & Dividends',
    plainSummary:
      'Shares and dividends unclaimed for 7 consecutive years transfer to IEPFA. Claimants file Form IEPF-5 on the MCA/IEPFA portal and send physical verification documents to the company’s Nodal Officer.',
    authority: OFFICIAL_AUTHORITIES.iepfa,
    geography: {
      level: GEOGRAPHY_LEVELS.NATIONAL,
      jurisdictionCode: 'IN',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2024-07-16',
    effectiveTo: null,
    publicationDate: '2024-07-16',
    verificationDate: '2026-12-08',
    verifiedBy: 'Civic Verification Desk',
    sourceUrl: 'https://www.iepf.gov.in',
    sourceTitle: 'IEPFA Official Claim Portal & Rules',
    claimChannel: 'Online Form IEPF-5 via https://www.iepf.gov.in + Company Nodal Officer verification.',
    officialFeeStatement: 'Zero statutory filing fee on IEPFA portal (do not pay middlemen claiming expedited release).',
    officialDeadlineStatement: 'Physical documents must reach the Company Nodal Officer within the portal-printed timeline; verify current window on iepf.gov.in.',
    declaredStatusLabel: 'Active Official Procedure',
  }),

  // 4. IRDAI Insurance Unclaimed Amounts
  createPublicNoticeRecord({
    id: 'irdai-unclaimed-2024',
    topicKey: 'irdai_unclaimed_insurance',
    noticeNumber: 'IRDAI/MASTER/2024/UNCLAIMED',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.FINANCIAL_ASSETS,
    title: 'IRDAI Master Circular — Disclosure & Claim of Unclaimed Policyholder Amounts',
    plainSummary:
      'Insurers must host a public search box on their website for unclaimed amounts (>₹1,000) and process claims upon policy/KYC verification. Amounts unclaimed >10 years transfer to SCWF, with claim rights intact.',
    authority: OFFICIAL_AUTHORITIES.irdai,
    geography: {
      level: GEOGRAPHY_LEVELS.NATIONAL,
      jurisdictionCode: 'IN',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2024-05-01',
    effectiveTo: null,
    publicationDate: '2024-05-01',
    verificationDate: '2026-11-28',
    verifiedBy: 'Civic Verification Desk',
    sourceUrl: 'https://irdai.gov.in',
    sourceTitle: 'IRDAI Policyholder Protection Master Circular',
    claimChannel: 'Respective Insurer Official Portal; escalate unresolved grievances on https://bimabharosa.irdai.gov.in.',
    officialFeeStatement: 'No fee charged by IRDAI or insurers to search or claim unclaimed policy amounts.',
    officialDeadlineStatement: 'Policyholder/nominee claim rights continue even after 10-year SCWF transfer (confirm insurer KYC timeline).',
    declaredStatusLabel: 'Active Official Procedure',
  }),

  // 5. Maharashtra Immovable Property — v1 Superseded
  createPublicNoticeRecord({
    id: 'mh-rev-escheat-2023-v1',
    topicKey: 'mh_immovable_escheat_notice',
    noticeNumber: 'MH/REV/2023/BV-14',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Maharashtra Collectorate Bona Vacantia & Unclaimed Land Public Notice SOP (2023)',
    plainSummary:
      '2023 state revenue circular for District Collectorate publication of unclaimed/intestate land notices in local newspapers and Talathi chawdi.',
    authority: OFFICIAL_AUTHORITIES.mhRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2023-03-10',
    effectiveTo: '2025-05-31',
    publicationDate: '2023-03-10',
    verificationDate: '2026-11-10',
    verifiedBy: 'Maharashtra Desk',
    sourceUrl: 'https://maharashtra.gov.in',
    sourceTitle: 'Maharashtra Revenue Department Circular 2023',
    supersededById: 'mh-rev-escheat-2025-v2',
    amendmentNote: 'Superseded by 2025 Digital Mahabhulekh & Gazette Cross-Check Circular.',
    claimChannel: 'District Collector / Tahsildar Office',
    officialFeeStatement: 'Standard copying fee per Maharashtra Land Revenue Code.',
    officialDeadlineStatement: 'Objection period as stated in individual District Gazette notice.',
    declaredStatusLabel: 'Superseded State Circular',
  }),

  // 6. Maharashtra Immovable Property — v2 Active Amended
  createPublicNoticeRecord({
    id: 'mh-rev-escheat-2025-v2',
    topicKey: 'mh_immovable_escheat_notice',
    noticeNumber: 'MH/REV/2025/BV-42',
    version: 2,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Maharashtra Amended Public Notice Verification — Mahabhulekh 7/12 & IGR Cross-Check',
    plainSummary:
      'Requires verifying any unclaimed/escheat land or flat public notice against Digitally Signed 7/12 Extract on Mahabhulekh, IGR Index-II, and the official Maharashtra Government Gazette before filing objections at the Tahsildar/Collectorate.',
    authority: OFFICIAL_AUTHORITIES.mhRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-MH',
      state: 'Maharashtra',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2025-06-01',
    effectiveTo: null,
    publicationDate: '2025-05-20',
    verificationDate: '2026-12-05',
    verifiedBy: 'Maharashtra Desk',
    sourceUrl: 'https://bhulekh.mahabhumi.gov.in',
    sourceTitle: 'Mahabhulekh & Revenue Department Amended Circular 2025',
    supersedesId: 'mh-rev-escheat-2023-v1',
    amendmentNote: 'Mandates digital 7/12 & IGR Index-II cross-check alongside Gazette publication.',
    supersessionHistory: [
      {
        noticeId: 'mh-rev-escheat-2023-v1',
        version: 1,
        title: 'Maharashtra Collectorate Bona Vacantia Public Notice SOP (2023)',
        publicationDate: '2023-03-10',
        effectiveFrom: '2023-03-10',
        effectiveTo: '2025-05-31',
        changeSummary: 'Physical chawdi & print notice verification.',
        sourceUrl: 'https://maharashtra.gov.in',
      },
      {
        noticeId: 'mh-rev-escheat-2025-v2',
        version: 2,
        title: 'Maharashtra Amended Public Notice Verification — Mahabhulekh 7/12 & IGR Cross-Check',
        publicationDate: '2025-05-20',
        effectiveFrom: '2025-06-01',
        effectiveTo: null,
        changeSummary: 'Added mandatory Mahabhulekh digital 7/12 & IGR Index-II verification.',
        sourceUrl: 'https://bhulekh.mahabhumi.gov.in',
      },
    ],
    claimChannel: 'Verify on https://bhulekh.mahabhumi.gov.in & https://igrmaharashtra.gov.in; file claim/objection with jurisdictional Tahsildar / Collector.',
    officialFeeStatement: 'Only official portal e-search / certified copy fee applies (verify exact fee schedule on igrmaharashtra.gov.in).',
    officialDeadlineStatement: 'Strict objection window depends on the individual Gazette/Collectorate notice date — read the dated notice directly.',
    declaredStatusLabel: 'Active State Rule (Amended)',
  }),

  // 7. Tamil Nadu — Duplicate + Conflicting Fixture Pair (Notice A)
  createPublicNoticeRecord({
    id: 'tn-rev-notice-2025-a',
    topicKey: 'tn_unclaimed_urban_land_notice',
    noticeNumber: 'TN/REV/2025/UP-104',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Tamil Nadu Revenue Gazette Notice — Unclaimed Urban Survey Parcel Objection Procedure',
    plainSummary:
      'State Revenue notice outlining Patta/Chitta and TNREGINET Encumbrance Certificate cross-verification for unclaimed urban parcels.',
    authority: OFFICIAL_AUTHORITIES.tnRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2025-08-01',
    effectiveTo: null,
    publicationDate: '2025-08-01',
    verificationDate: '2026-12-01',
    verifiedBy: 'Tamil Nadu Desk',
    sourceUrl: 'https://eservices.tn.gov.in',
    sourceTitle: 'TN Revenue e-Services Gazette Notice',
    claimChannel: 'Jurisdictional Tahsildar / Revenue Divisional Officer + TNREGINET EC check.',
    officialFeeStatement: 'Statutory EC / Patta certified extract fee only via TNREGINET/e-Sevai.',
    officialDeadlineStatement: '90 days from Gazette publication date (stated in Revenue notice TN/REV/2025/UP-104).',
    declaredStatusLabel: 'Active — Conflicting Window Flagged',
    conflictGroupId: 'tn-urban-claim-window',
    conflictNote: 'Revenue circular cites 90-day objection window while Municipal notice TN/MUN/2026/UP-104B cites 60 days; human review pending.',
  }),

  // 8. Tamil Nadu — Exact Duplicate Record Fixture (Mirror ingest with same noticeNumber)
  createPublicNoticeRecord({
    id: 'tn-rev-notice-2025-a-dup',
    topicKey: 'tn_unclaimed_urban_land_notice',
    noticeNumber: 'TN/REV/2025/UP-104',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Tamil Nadu Revenue Gazette Notice — Unclaimed Urban Survey Parcel Objection Procedure (Mirror Copy)',
    plainSummary:
      'Duplicate feed entry carrying the same official notice number TN/REV/2025/UP-104. Kept visible as a duplicate flag for human reconciliation.',
    authority: OFFICIAL_AUTHORITIES.tnRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2025-08-01',
    effectiveTo: null,
    publicationDate: '2025-08-01',
    verificationDate: '2026-12-01',
    verifiedBy: 'Automated Feed Mirror',
    sourceUrl: 'https://tnreginet.gov.in',
    sourceTitle: 'TNREGINET Mirror Notice Entry',
    claimChannel: 'Jurisdictional Tahsildar / Revenue Divisional Officer + TNREGINET EC check.',
    officialFeeStatement: 'Statutory EC / Patta certified extract fee only via TNREGINET/e-Sevai.',
    officialDeadlineStatement: '90 days from Gazette publication date (stated in Revenue notice TN/REV/2025/UP-104).',
    declaredStatusLabel: 'Duplicate Candidate — Needs Reconciliation',
    conflictGroupId: 'tn-urban-claim-window',
  }),

  // 9. Tamil Nadu — Conflicting Municipal Notice (60-day vs 90-day)
  createPublicNoticeRecord({
    id: 'tn-mun-notice-2026-b',
    topicKey: 'tn_unclaimed_urban_land_notice',
    noticeNumber: 'TN/MUN/2026/UP-104B',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Tamil Nadu Municipal Property Tax & Unclaimed Parcel Attachment Notice Addendum',
    plainSummary:
      'Municipal assessment notice stating a 60-day objection window for unclaimed municipal-assessed urban plots, conflicting with the 90-day Revenue Gazette notice without a formal supersession link.',
    authority: OFFICIAL_AUTHORITIES.tnRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-TN',
      state: 'Tamil Nadu',
      coverageStatus: 'verified',
    },
    effectiveFrom: '2026-02-01',
    effectiveTo: null,
    publicationDate: '2026-02-01',
    verificationDate: '2026-11-25',
    verifiedBy: 'Tamil Nadu Desk',
    sourceUrl: 'https://eservices.tn.gov.in',
    sourceTitle: 'TN Municipal / Revenue Unlinked Addendum',
    claimChannel: 'Confirm between Municipal Commissioner & Revenue Tahsildar office.',
    officialFeeStatement: 'No online middleman fee; confirm statutory copy fee at e-Sevai.',
    officialDeadlineStatement: '60 days from municipal notice posting (CONFLICTS with 90-day Revenue notice).',
    declaredStatusLabel: 'Conflicting Deadline — Human Review Needed',
    conflictGroupId: 'tn-urban-claim-window',
    conflictNote: '60-day municipal objection window conflicts with 90-day Revenue Gazette circular; do not assume which deadline controls.',
  }),

  // 10. Karnataka — Stale Record Fixture (>180 days since verificationDate)
  createPublicNoticeRecord({
    id: 'ka-rev-bhoomi-2024',
    topicKey: 'ka_immovable_mutation_notice',
    noticeNumber: 'KA/REV/2024/BH-88',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Karnataka Bhoomi RTC & Unclaimed Khata Objection Verification Guide',
    plainSummary:
      'Covers cross-checking RTC/Pahani and Kaveri encumbrance records when verifying an unclaimed or escheat land public notice in Karnataka.',
    authority: OFFICIAL_AUTHORITIES.kaRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-KA',
      state: 'Karnataka',
      coverageStatus: 'partial',
      coverageNote: 'Last verified in Jan 2025 (>180 days old) — re-verify directly on landrecords.karnataka.gov.in.',
    },
    effectiveFrom: '2024-09-01',
    effectiveTo: null,
    publicationDate: '2024-09-01',
    verificationDate: '2025-01-15',
    verifiedBy: 'Karnataka Desk',
    sourceUrl: 'https://landrecords.karnataka.gov.in',
    sourceTitle: 'Karnataka Bhoomi Portal Guide',
    claimChannel: 'Nadakacheri / Taluk Tahsildar Office + Kaveri 2.0 portal.',
    officialFeeStatement: 'Verify official RTC/EC fee on landrecords.karnataka.gov.in.',
    officialDeadlineStatement: 'Depends on Taluk notice publication date — verify in person/portal.',
    declaredStatusLabel: 'Stale Record — Re-verification Due',
  }),

  // 11. Delhi — Incomplete Record Fixture (missing fee, deadline, status -> never inferred)
  createPublicNoticeRecord({
    id: 'dl-rev-incomplete-2026',
    topicKey: 'dl_immovable_notice',
    noticeNumber: 'DL/REV/2026/UNVERIFIED-19',
    version: 1,
    categoryId: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    title: 'Delhi Revenue / DORIS Unclaimed Property Public Notice Verification Entry (Incomplete)',
    plainSummary:
      'Reference entry for verifying Delhi immovable property public notices via DORIS and jurisdictional SDM offices. Fee, deadline, and individual status fields are intentionally blank until verified from the specific SDM gazette notice.',
    authority: OFFICIAL_AUTHORITIES.dlRevenue,
    geography: {
      level: GEOGRAPHY_LEVELS.STATE,
      jurisdictionCode: 'IN-DL',
      state: 'Delhi',
      coverageStatus: 'partial',
      coverageNote: 'Individual notice fee, deadline, and claim status vary by SDM order and are not stated in this summary record.',
    },
    effectiveFrom: '2026-01-10',
    effectiveTo: null,
    publicationDate: '2026-01-10',
    verificationDate: '2026-11-20',
    verifiedBy: 'Delhi Desk',
    sourceUrl: 'https://revenue.delhi.gov.in',
    sourceTitle: 'Delhi Revenue Department Portal',
    claimChannel: 'Jurisdictional Sub-Divisional Magistrate (SDM) / DORIS Sub-Registrar Office',
    officialFeeStatement: null,
    officialDeadlineStatement: null,
    declaredStatusLabel: null,
  }),
]);

export const ANTI_SCAM_RED_FLAGS = Object.freeze([
  Object.freeze({
    id: 'upfront_release_fee',
    severity: 'high',
    title: 'Upfront "Release Fee", "Tax Clearance", or "Processing Charge" to Personal UPI / Wallet',
    explanation:
      'RBI UDGAM, IEPFA, IRDAI, and bank branch claims do NOT require paying a release fee or tax to an agent, WhatsApp number, or personal UPI ID before verifying a claim.',
    keywords: ['upi', 'release fee', 'processing fee', 'tax deposit', 'pay first', 'agent fee', 'commission', 'wallet', 'paytm', 'gpay', 'phonepe'],
  }),
  Object.freeze({
    id: 'credential_or_otp_request',
    severity: 'critical',
    title: 'Request for OTP, Net-Banking Password, PIN, CVV, or Remote-Access App',
    explanation:
      'Official regulators and banks NEVER ask for your banking password, PIN, CVV, OTP, or AnyDesk/TeamViewer screen sharing to search or verify an unclaimed deposit or notice.',
    keywords: ['otp', 'password', 'pin', 'cvv', 'netbanking', 'net banking', 'anydesk', 'teamviewer', 'screen share', 'aadhaar otp', 'login credentials'],
  }),
  Object.freeze({
    id: 'non_official_domain',
    severity: 'high',
    title: 'Lookalike or Unofficial Website URL (Non-.gov.in / .nic.in / .rbi.org.in)',
    explanation:
      'Verify that links belong to official government or statutory regulator domains (.gov.in, .nic.in, rbi.org.in, iepf.gov.in, irdai.gov.in, epfindia.gov.in). Scam sites often use .com, .co, .org, or hyphenated lookalikes.',
    keywords: ['.xyz', '.top', '.club', 'bit.ly', 'tinyurl', 'udgam-claim', 'iepf-refund-fast', 'rbi-unclaimed'],
  }),
  Object.freeze({
    id: 'urgent_forfeiture_threat',
    severity: 'medium',
    title: 'Countdown Threat ("Forfeited in 24 Hours Unless You Click / Pay Now")',
    explanation:
      'RBI DEA Fund deposits and IEPFA/insurance statutory claims do not expire overnight via SMS/WhatsApp threats. Real immovable property notices specify formal Gazette or Collectorate hearing dates.',
    keywords: ['24 hours', 'today only', 'urgent forfeiture', 'account seized', 'click immediately', 'qr code to claim'],
  }),
]);

export const JOURNEY_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    id: 'distinguish',
    title: 'Identify Asset or Property Category',
    plainTitle: 'Step 1: What kind of unclaimed money or property is this?',
    description:
      'Distinguish bank deposits (RBI UDGAM), financial assets (IEPFA/IRDAI/EPFO), and immovable property/land notices (State Revenue/Collectorate). Different laws and portals apply to each.',
  }),
  Object.freeze({
    stepNumber: 2,
    id: 'jurisdiction',
    title: 'Select Jurisdiction & Check Coverage',
    plainTitle: 'Step 2: Which State or District applies?',
    description:
      'Deposits and securities follow national regulators; immovable property and municipal/revenue public notices depend strictly on State and District jurisdiction.',
  }),
  Object.freeze({
    stepNumber: 3,
    id: 'verify_notice',
    title: 'Verify Official Channels, Dates & Notice Integrity',
    plainTitle: 'Step 3: Check official records, amendments, duplicates & conflicts',
    description:
      'Inspect dated official sources, supersession history (v1 -> v2), duplicate flags, stale warnings, and conflicting notices without assuming missing deadlines or fees.',
  }),
  Object.freeze({
    stepNumber: 4,
    id: 'anti_scam',
    title: 'Run Anti-Scam & Domain Check',
    plainTitle: 'Step 4: Check whether a notice, link, or caller is a scam',
    description:
      'Test suspicious URLs, fee demands, or credential requests locally against official regulator domains and red-flag patterns.',
  }),
  Object.freeze({
    stepNumber: 5,
    id: 'checklist_notes',
    title: 'Checklist, Private Evidence Notes & Case Summary',
    plainTitle: 'Step 5: Prepare checklist, device-only notes & printable summary',
    description:
      'Save non-identifying preparation notes locally on your device, keep official facts separate from personal observations, and print/export a clean case summary.',
  }),
]);

export const CATEGORY_CHECKLISTS = Object.freeze({
  [PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS]: Object.freeze([
    { id: 'udgam_free_search', label: 'Search account holder name on official RBI UDGAM (https://udgam.rbi.org.in) — confirm HTTPS domain', officialRequired: true },
    { id: 'identify_holding_bank', label: 'Note the exact bank and branch holding the deposit (UDGAM search only locates; branch processes claims)', officialRequired: true },
    { id: 'gather_deposit_proof', label: 'Collect physical passbook, FD receipt, or customer ID copy for in-branch KYC (never upload here)', officialRequired: true },
    { id: 'legal_heir_if_deceased', label: 'If depositor is deceased, ask the bank branch for its deceased-claim checklist (nominee vs legal heir)', officialRequired: false },
    { id: 'zero_agent_fee', label: 'Confirm zero upfront fee or OTP was requested by any third party', officialRequired: true },
  ]),
  [PROPERTY_CATEGORIES.FINANCIAL_ASSETS]: Object.freeze([
    { id: 'match_regulator', label: 'Match asset type to exact authority: IEPFA (shares/dividends), Insurer/IRDAI (policies), EPFO (PF), or India Post', officialRequired: true },
    { id: 'check_nodal_officer', label: 'For IEPFA shares/dividends, verify the company’s official Nodal Officer address on company website / iepf.gov.in', officialRequired: true },
    { id: 'check_demat_kyc', label: 'Keep physical share certificate / policy bond / UAN reference ready for official portal submission only', officialRequired: true },
    { id: 'verify_grievance_channel', label: 'Note official grievance portal (SCORES / Bima Bharosa / EPFiGMS) if claim is delayed', officialRequired: false },
  ]),
  [PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY]: Object.freeze([
    { id: 'confirm_state_district', label: 'Confirm the exact State, District, Taluk/Tehsil, and Survey/Gat/Municipal number in the notice', officialRequired: true },
    { id: 'verify_official_gazette', label: 'Cross-check the notice number directly on the State Gazette / State Revenue portal (not just a forwarded PDF)', officialRequired: true },
    { id: 'check_ror_ec', label: 'Inspect latest Record of Rights (7/12, Patta/Chitta, RTC, Khata) and Sub-Registrar Encumbrance Certificate', officialRequired: true },
    { id: 'check_amendment_conflict', label: 'Check whether an amended notice superseded the older circular or whether municipal/revenue deadlines conflict', officialRequired: true },
    { id: 'consult_collectorate', label: 'Confirm exact objection deadline and statutory fee directly with the Collectorate / Tahsildar / legal aid desk', officialRequired: true },
  ]),
});

export const CONTEXTUAL_GLOSSARY = Object.freeze([
  {
    id: 'dea_fund',
    term: 'DEA Fund (Depositor Education and Awareness Fund)',
    plainMeaning: 'A special Reserve Bank of India fund that holds bank deposits left untouched for 10 years or more.',
    formalDefinition:
      'Statutory fund established under Section 26A of the Banking Regulation Act, 1949 to which banks transfer credit balances of accounts inoperative for 10+ years. Depositors/heirs retain the right to claim back from the bank.',
    category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    sourceUrl: 'https://udgam.rbi.org.in',
  },
  {
    id: 'udgam',
    term: 'UDGAM Portal',
    plainMeaning: 'RBI’s free official website to search if you or a family member have unclaimed money in participating banks.',
    formalDefinition:
      'Unclaimed Deposits – Gateway to Access inforMation, operated by RBI. It helps locate unclaimed deposits across banks; claims must still be filed at the respective bank branch.',
    category: PROPERTY_CATEGORIES.UNCLAIMED_DEPOSITS,
    sourceUrl: 'https://udgam.rbi.org.in',
  },
  {
    id: 'iepfa',
    term: 'IEPFA & Form IEPF-5',
    plainMeaning: 'The government authority and official claim form used to recover company shares or dividends unclaimed for 7+ years.',
    formalDefinition:
      'Investor Education and Protection Fund Authority under the Ministry of Corporate Affairs. Dividends and underlying shares unpaid/unclaimed for 7 consecutive years transfer under Sections 124–125 of the Companies Act, 2013.',
    category: PROPERTY_CATEGORIES.FINANCIAL_ASSETS,
    sourceUrl: 'https://www.iepf.gov.in',
  },
  {
    id: 'escheat_bona_vacantia',
    term: 'Escheat / Bona Vacantia',
    plainMeaning: 'When land or property has no verified living owner or legal heir, the State can take custody after public notice.',
    formalDefinition:
      'Under Article 296 of the Constitution of India and State Land Revenue Codes, property accruing for want of a rightful owner/heir vests in the State after statutory notice and enquiry.',
    category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    sourceUrl: 'https://maharashtra.gov.in',
  },
  {
    id: 'supersession',
    term: 'Superseded / Amended Notice',
    plainMeaning: 'An older official notice that has been replaced or updated by a newer dated notice.',
    formalDefinition:
      'A notice/circular marked supersededBy a later dated instrument. Historical notices remain archived for auditability, while current action should reference the active amended notice.',
    category: 'all',
    sourceUrl: 'https://www.rbi.org.in',
  },
  {
    id: 'encumbrance_certificate',
    term: 'Encumbrance Certificate (EC) & Record of Rights (RoR)',
    plainMeaning: 'Official land registry records showing who owns a property and whether any loans, claims, or court stays exist.',
    formalDefinition:
      'Sub-Registrar registered transaction summary (EC) and Revenue Department ownership extract (e.g., 7/12, Patta/Chitta, RTC) used to verify immovable property notice claims.',
    category: PROPERTY_CATEGORIES.IMMOVABLE_PROPERTY,
    sourceUrl: 'https://bhulekh.mahabhumi.gov.in',
  },
]);
