/**
 * issue3275CooperativeBankDicgcService.js
 *
 * Issue #3275: Cooperative-Bank Depositor Protection and DICGC Coverage Explainer.
 *
 * Helps depositors check whether a cooperative bank is insured by the Deposit
 * Insurance and Credit Guarantee Corporation (DICGC), understand the broad scope
 * and limits of deposit insurance (INR 5,00,000 cap per depositor per insured
 * bank in the same right and same capacity), distinguish RBI All-Inclusive
 * Directions (AID) / bank closure / liquidation claim processes from ordinary
 * banking service complaints, and access an official-source checklist and
 * escalation contacts.
 *
 * Important guardrails:
 * - Never guarantees recovery or payout timelines where bank/liquidator records
 *   are unverified, disputed, or exceed the INR 5,00,000 statutory limit.
 * - Never presents DICGC insurance as covering every deposit product or every
 *   cooperative entity (e.g., PACS, cooperative credit societies, NBFCs,
 *   cooperative bank share capital, inter-bank/government deposits, and safe-deposit
 *   lockers are excluded).
 * - Never collects or persists sensitive PII (account numbers, Aadhaar, PAN,
 *   IFSC, phone numbers, emails, OTPs, or passwords).
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3275_METADATA = Object.freeze({
  issueNumber: 3275,
  title: 'Cooperative-Bank Depositor Protection and DICGC Coverage Explainer',
  domain: 'cooperative-banking-depositor-protection',
  regulator: 'Deposit Insurance and Credit Guarantee Corporation (DICGC) / Reserve Bank of India (RBI)',
  lastVerified: '2026-12-16',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  guaranteesRecovery: false,
  coversAllDepositProducts: false,
});

export const DICGC_COVERAGE_CAP_INR = 500000;
export const SECTION_18A_BANK_SUBMISSION_DAYS = 45;
export const SECTION_18A_DICGC_PROCESSING_DAYS = 45;
export const SECTION_18A_MAX_TIMELINE_DAYS = 90;
export const RBI_OMBUDSMAN_MANDATORY_WAIT_DAYS = 30;
export const RBI_OMBUDSMAN_NON_SCHEDULED_UCB_DEPOSIT_THRESHOLD_INR = 500000000; // INR 50 crore
export const MAX_SOURCE_AGE_DAYS = 90;
export const LOCAL_CHECKLIST_STORAGE_KEY = 'civic_dicgc_coop_depositor_checklist_v1';
export const MAX_NOTES_LENGTH = 1500;

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter full bank account numbers, Aadhaar, PAN, IFSC, mobile numbers, email addresses, passwords, or OTPs. Keep personal identifiers offline in [FILL OFFLINE] paper fields only.';

export const NON_GUARANTEE_DISCLAIMER =
  'Non-guarantee notice: This explainer provides educational guidance based on DICGC and RBI frameworks and does not guarantee deposit recovery, claim admissibility, or payout timing. Actual DICGC settlement is subject to bank/liquidator record verification, loan set-offs, same-right/same-capacity aggregation, and the INR 5,00,000 statutory ceiling; balances above INR 5,00,000 are uninsured.';

export const PRODUCT_LIMITATIONS_NOTICE =
  'Coverage limitation notice: DICGC does not cover every deposit product or cooperative institution. Share capital in a cooperative bank, deposits with Primary Agricultural Credit Societies (PACS) or cooperative credit societies, NBFC deposits, safe-deposit locker contents, inter-bank deposits, government deposits, and deposits received outside India are NOT insured by DICGC.';

export const COOPERATIVE_ENTITY_TYPES = Object.freeze({
  URBAN_COOPERATIVE_BANK: 'urban_cooperative_bank',
  STATE_COOPERATIVE_BANK: 'state_cooperative_bank',
  DISTRICT_CENTRAL_COOPERATIVE_BANK: 'district_central_cooperative_bank',
  PRIMARY_CREDIT_SOCIETY_PACS: 'primary_credit_society_pacs',
  NBFC_OR_CHIT_FUND: 'nbfc_or_chit_fund',
  UNKNOWN: 'unknown',
});

export const SCENARIO_TYPES = Object.freeze({
  AID_MORATORIUM_INTERIM_CLAIM: 'aid_moratorium_interim_claim',
  LIQUIDATION_OR_LICENCE_CANCELLATION: 'liquidation_or_licence_cancellation',
  ORDINARY_SERVICE_COMPLAINT: 'ordinary_service_complaint',
  UNINSURED_SOCIETY_OR_NBFC: 'uninsured_society_or_nbfc',
  COOPERATIVE_GOVERNANCE_OR_SHARE_DISPUTE: 'cooperative_governance_or_share_dispute',
});

export const CAPACITY_TYPES = Object.freeze({
  SOLE_INDIVIDUAL: 'sole_individual',
  JOINT_DISTINCT_ORDER: 'joint_distinct_order',
  MINOR_GUARDIAN: 'minor_guardian',
  PARTNERSHIP_FIRM: 'partnership_firm',
  COMPANY_OR_CORPORATE: 'company_or_corporate',
  TRUSTEE_CAPACITY: 'trustee_capacity',
  HUF_KARTA: 'huf_karta',
});

export const DEPOSIT_PRODUCT_TYPES = Object.freeze({
  SAVINGS: 'savings',
  FIXED_DEPOSIT: 'fixed_deposit',
  RECURRING_DEPOSIT: 'recurring_deposit',
  CURRENT_ACCOUNT: 'current_account',
  COOPERATIVE_SHARE_CAPITAL: 'cooperative_share_capital',
  INTER_BANK_DEPOSIT: 'inter_bank_deposit',
  GOVERNMENT_DEPOSIT: 'government_deposit',
  FOREIGN_GOVERNMENT_DEPOSIT: 'foreign_government_deposit',
  OUTSIDE_INDIA_DEPOSIT: 'outside_india_deposit',
  LAND_DEV_BANK_WITH_STCB: 'land_dev_bank_with_stcb',
  SAFE_DEPOSIT_LOCKER: 'safe_deposit_locker',
  NBFC_OR_SOCIETY_DEPOSIT: 'nbfc_or_society_deposit',
  MUTUAL_FUND_OR_INSURANCE: 'mutual_fund_or_insurance',
});

export const RULE_VERSIONS = Object.freeze({
  DICGC_ACT_1961: Object.freeze({
    ruleVersion: 'DICGC Act, 1961 (Sections 2, 16, 17, 18, 21)',
    effectiveDate: '1962-01-01',
    officialUrl: 'https://www.dicgc.org.in',
    summary: 'Establishes deposit insurance scope, exclusions, same-right/same-capacity aggregation, and liquidator payout/priority rules.',
  }),
  DICGC_LIMIT_ENHANCEMENT_2020: Object.freeze({
    ruleVersion: 'DICGC Deposit Insurance Limit Enhancement (INR 5 Lakh)',
    effectiveDate: '2020-02-04',
    officialUrl: 'https://www.dicgc.org.in',
    summary: 'Increased deposit insurance coverage ceiling from INR 1,00,000 to INR 5,00,000 per depositor per insured bank (principal + interest).',
  }),
  DICGC_AMENDMENT_ACT_2021: Object.freeze({
    ruleVersion: 'DICGC (Amendment) Act, 2021 (Section 18A)',
    effectiveDate: '2021-09-01',
    officialUrl: 'https://www.dicgc.org.in',
    summary: 'Introduced Section 18A 90-day interim payment timeline (45 days bank list submission + 45 days DICGC verification and payout) when RBI imposes AID restrictions.',
  }),
  RBI_IOS_2021: Object.freeze({
    ruleVersion: 'Reserve Bank - Integrated Ombudsman Scheme, 2021 (RB-IOS)',
    effectiveDate: '2021-11-12',
    officialUrl: 'https://cms.rbi.org.in',
    summary: 'Covers ordinary service-deficiency complaints against Scheduled UCBs, Non-Scheduled UCBs with deposits >= INR 50 crore, StCBs, and DCCBs.',
  }),
});

export const OFFICIAL_DICGC_SOURCES = Object.freeze([
  Object.freeze({
    id: 'dicgc-portal',
    name: 'DICGC Official Portal & List of Insured Banks',
    authority: 'Deposit Insurance and Credit Guarantee Corporation (RBI Subsidiary)',
    officialUrl: 'https://www.dicgc.org.in',
    purpose: 'Verify whether a cooperative bank is currently registered/insured, view deregistered banks, and read FAQs & Section 18A circulars.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'rbi-press-releases',
    name: 'RBI Official Portal & All-Inclusive Directions (AID) Press Releases',
    authority: 'Reserve Bank of India (RBI)',
    officialUrl: 'https://www.rbi.org.in',
    purpose: 'Confirm whether a cooperative bank is licensed, placed under Section 35A/56 AID withdrawal restrictions, or had its banking licence cancelled.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'rbi-cms-ombudsman',
    name: 'RBI Complaint Management System (CMS) / Integrated Ombudsman',
    authority: 'Reserve Bank of India — CEPD / CRPC',
    officialUrl: 'https://cms.rbi.org.in',
    purpose: 'Escalate ordinary banking service deficiencies at live covered cooperative banks after 30 days of bank-level complaint.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'crcs-portal',
    name: 'Office of Central Registrar of Cooperative Societies (CRCS)',
    authority: 'Ministry of Cooperation, Government of India',
    officialUrl: 'https://crcs.gov.in',
    purpose: 'Verify Multi-State cooperative societies/credit societies, liquidation notices, and governance complaints outside RBI banking insurance.',
    lastVerified: '2026-12-16',
  }),
]);

export const COOPERATIVE_BANK_ELIGIBILITY_GUIDE = Object.freeze([
  Object.freeze({
    entityType: COOPERATIVE_ENTITY_TYPES.URBAN_COOPERATIVE_BANK,
    label: 'Primary (Urban) Cooperative Bank (UCB — Scheduled or Non-Scheduled)',
    dicgcEligible: true,
    verificationRule: 'Insured if licensed by RBI under the Banking Regulation Act and currently registered in the DICGC List of Insured Banks.',
    ombudsmanScope: 'Scheduled UCBs and Non-Scheduled UCBs with deposit size >= INR 50 crore fall under RB-IOS 2021; smaller Non-Scheduled UCBs escalate via RBI Regional Office CEPD.',
  }),
  Object.freeze({
    entityType: COOPERATIVE_ENTITY_TYPES.STATE_COOPERATIVE_BANK,
    label: 'State Cooperative Bank (StCB)',
    dicgcEligible: true,
    verificationRule: 'Eligible for DICGC deposit insurance when registered with DICGC under the state cooperative statutory framework.',
    ombudsmanScope: 'Covered under Reserve Bank - Integrated Ombudsman Scheme, 2021 for service complaints.',
  }),
  Object.freeze({
    entityType: COOPERATIVE_ENTITY_TYPES.DISTRICT_CENTRAL_COOPERATIVE_BANK,
    label: 'District Central Cooperative Bank (DCCB)',
    dicgcEligible: true,
    verificationRule: 'Eligible for DICGC deposit insurance when registered with DICGC; verify exact bank name on dicgc.org.in.',
    ombudsmanScope: 'Covered under Reserve Bank - Integrated Ombudsman Scheme, 2021 for service complaints.',
  }),
  Object.freeze({
    entityType: COOPERATIVE_ENTITY_TYPES.PRIMARY_CREDIT_SOCIETY_PACS,
    label: 'Primary Agricultural Credit Society (PACS) / Cooperative Credit / Thrift Society',
    dicgcEligible: false,
    verificationRule: 'NOT insured by DICGC. Primary cooperative societies are not licensed banks under DICGC coverage even if they accept member deposits.',
    ombudsmanScope: 'Not under RBI Ombudsman. Escalate to State Registrar of Cooperative Societies (RCS) or Central Registrar (CRCS).',
  }),
  Object.freeze({
    entityType: COOPERATIVE_ENTITY_TYPES.NBFC_OR_CHIT_FUND,
    label: 'NBFC / Nidhi Company / Chit Fund',
    dicgcEligible: false,
    verificationRule: 'NOT insured by DICGC. DICGC deposit insurance applies only to insured commercial, RRB, LAB, and cooperative banks.',
    ombudsmanScope: 'Registered NBFCs fall under RB-IOS 2021 for service complaints, but deposits are NOT DICGC-insured.',
  }),
]);

export const INSURED_BANK_VERIFICATION_STEPS = Object.freeze([
  Object.freeze({
    step: 1,
    title: 'Confirm exact legal name and whether entity is a licensed Cooperative Bank',
    detail: 'Check your passbook, FD receipt, or branch board for the exact registered name. Distinguish a licensed UCB/StCB/DCCB from a cooperative credit society or PACS.',
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    step: 2,
    title: 'Search the official DICGC List of Insured Banks',
    detail: 'Verify on dicgc.org.in under Insured Banks (Cooperative Banks) that the bank is actively registered and has not been deregistered.',
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    step: 3,
    title: 'Check RBI Press Releases for AID, Moratorium, or Licence Cancellation',
    detail: 'Search rbi.org.in Press Releases for the bank name to confirm whether RBI has imposed All-Inclusive Directions (Section 35A/56) or cancelled the banking licence.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    step: 4,
    title: 'Review branch DICGC notice and deposit product eligibility',
    detail: 'Ensure your holding is an eligible bank deposit (Savings, FD, RD, Current) and not share capital, locker contents, or an excluded institutional/inter-bank deposit.',
    officialUrl: 'https://www.dicgc.org.in',
  }),
]);

export const DEPOSIT_PRODUCT_COVERAGE_MATRIX = Object.freeze([
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.SAVINGS,
    label: 'Savings Bank Deposit',
    insured: true,
    maxLimitInr: DICGC_COVERAGE_CAP_INR,
    notes: 'Insured up to INR 5,00,000 combined (principal + accrued interest) with all other eligible deposits held in the same bank in the same right and capacity.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.FIXED_DEPOSIT,
    label: 'Fixed / Term Deposit (FD)',
    insured: true,
    maxLimitInr: DICGC_COVERAGE_CAP_INR,
    notes: 'Insured up to INR 5,00,000 combined (principal + accrued interest up to cut-off date) in the same right and capacity.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.RECURRING_DEPOSIT,
    label: 'Recurring Deposit (RD)',
    insured: true,
    maxLimitInr: DICGC_COVERAGE_CAP_INR,
    notes: 'Insured up to INR 5,00,000 combined with other deposits held in the same right and capacity.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.CURRENT_ACCOUNT,
    label: 'Current Account Deposit',
    insured: true,
    maxLimitInr: DICGC_COVERAGE_CAP_INR,
    notes: 'Insured up to INR 5,00,000 combined in the same right and capacity (e.g., sole proprietor vs. separate legal entity capacity).',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.COOPERATIVE_SHARE_CAPITAL,
    label: 'Cooperative Bank Member Share Capital / Membership Equity',
    insured: false,
    maxLimitInr: 0,
    notes: 'NOT insured by DICGC. Share money represents member equity in the cooperative society, not a covered bank deposit.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.NBFC_OR_SOCIETY_DEPOSIT,
    label: 'PACS / Cooperative Credit Society / NBFC Deposit',
    insured: false,
    maxLimitInr: 0,
    notes: 'NOT insured by DICGC. Primary credit societies and NBFCs are outside the DICGC insurance scheme.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.SAFE_DEPOSIT_LOCKER,
    label: 'Safe-Deposit Locker Contents',
    insured: false,
    maxLimitInr: 0,
    notes: 'NOT covered by DICGC deposit insurance (lockers are custodial arrangements, not deposits).',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.MUTUAL_FUND_OR_INSURANCE,
    label: 'Third-Party Mutual Funds / Insurance / Bonds Sold Through Bank',
    insured: false,
    maxLimitInr: 0,
    notes: 'NOT insured by DICGC. Market/investment products are not bank deposits.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.INTER_BANK_DEPOSIT,
    label: 'Inter-Bank Deposits',
    insured: false,
    maxLimitInr: 0,
    notes: 'Excluded under Section 2(g) of the DICGC Act, 1961.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.GOVERNMENT_DEPOSIT,
    label: 'Deposits of Central or State Governments',
    insured: false,
    maxLimitInr: 0,
    notes: 'Excluded under Section 2(g) of the DICGC Act, 1961.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.FOREIGN_GOVERNMENT_DEPOSIT,
    label: 'Deposits of Foreign Governments',
    insured: false,
    maxLimitInr: 0,
    notes: 'Excluded under Section 2(g) of the DICGC Act, 1961.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.LAND_DEV_BANK_WITH_STCB,
    label: 'Deposits of State Land Development Banks with State Cooperative Banks',
    insured: false,
    maxLimitInr: 0,
    notes: 'Excluded under the DICGC Act, 1961.',
  }),
  Object.freeze({
    productType: DEPOSIT_PRODUCT_TYPES.OUTSIDE_INDIA_DEPOSIT,
    label: 'Deposits Received Outside India',
    insured: false,
    maxLimitInr: 0,
    notes: 'Excluded under Section 2(g) of the DICGC Act, 1961.',
  }),
]);

export const CAPACITY_HOLDING_RULES = Object.freeze([
  Object.freeze({
    capacity: CAPACITY_TYPES.SOLE_INDIVIDUAL,
    label: 'Individual Sole Account(s)',
    combinedWithSoleAccount: true,
    rule: 'All deposits (Savings, FD, RD, Current) held solely in your name across all branches of the same insured bank are clubbed together for one INR 5,00,000 cap.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.JOINT_DISTINCT_ORDER,
    label: 'Joint Account (Distinct Combination or Distinct Primary Holder Order)',
    combinedWithSoleAccount: false,
    rule: 'Joint accounts with different holder combinations or a different first/primary name order (e.g., A+B vs. B+A vs. A+C) are evaluated in separate capacities, subject to bank records and DICGC verification.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.MINOR_GUARDIAN,
    label: 'Guardian on Behalf of a Minor',
    combinedWithSoleAccount: false,
    rule: 'Held in fiduciary/guardian capacity for the minor and treated separately from the guardian’s own sole deposits.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.PARTNERSHIP_FIRM,
    label: 'Partner on Behalf of a Partnership Firm',
    combinedWithSoleAccount: false,
    rule: 'Evaluated in the partnership firm’s capacity separately from the partner’s personal accounts.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.COMPANY_OR_CORPORATE,
    label: 'Company / Society / Registered Association',
    combinedWithSoleAccount: false,
    rule: 'Evaluated in the corporate/entity capacity separately from directors’ or office-bearers’ personal accounts.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.TRUSTEE_CAPACITY,
    label: 'Trustee on Behalf of a Trust',
    combinedWithSoleAccount: false,
    rule: 'Evaluated in trustee capacity separately from personal deposits.',
  }),
  Object.freeze({
    capacity: CAPACITY_TYPES.HUF_KARTA,
    label: 'Hindu Undivided Family (HUF) Account',
    combinedWithSoleAccount: false,
    rule: 'Evaluated in HUF capacity separately from the Karta’s personal individual accounts.',
  }),
]);

export const SCENARIO_COMPARISON_MATRIX = Object.freeze([
  Object.freeze({
    scenario: SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
    title: 'Bank Under RBI All-Inclusive Directions (AID) / Withdrawal Cap',
    isClosureOrDistress: true,
    dicgcTriggered: true,
    primaryAuthority: 'Bank CEO/Administrator + DICGC (Section 18A)',
    statutoryTimeline: 'Up to 90 days total (45 days bank verified list + 45 days DICGC processing/payout)',
    keyMechanism: 'Submit signed Claim Willingness Form + OVD KYC to the bank CEO/Administrator so your claim is included in the Section 18A certified list.',
    recoveryNote: 'Capped at INR 5,00,000 per depositor in same right & capacity after loan set-off; timeline depends on timely bank submission and verification.',
  }),
  Object.freeze({
    scenario: SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
    title: 'Bank Closure / RBI Licence Cancellation / Liquidation',
    isClosureOrDistress: true,
    dicgcTriggered: true,
    primaryAuthority: 'Appointed Liquidator (RCS/CRCS) + DICGC (Sections 17–21)',
    statutoryTimeline: 'Depends on Liquidator claim compilation & DICGC verification',
    keyMechanism: 'File depositor claim and KYC with the appointed Liquidator. Liquidator submits verified claim list to DICGC for insured payout up to INR 5,00,000.',
    recoveryNote: 'Any uninsured deposit amount above INR 5,00,000 ranks as a creditor claim in liquidation and has NO guaranteed recovery.',
  }),
  Object.freeze({
    scenario: SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT,
    title: 'Ordinary Service Deficiency at a Functioning Cooperative Bank',
    isClosureOrDistress: false,
    dicgcTriggered: false,
    primaryAuthority: 'Bank Grievance Desk / PNO -> RBI Integrated Ombudsman (RB-IOS) or RBI CEPD',
    statutoryTimeline: '30-day mandatory bank wait before escalating to RBI Ombudsman',
    keyMechanism: 'DICGC does NOT handle live-bank service complaints (failed UPI/ATM, unauthorized debit, FD interest/closure dispute, delayed NOC). Lodge written complaint with bank first, then escalate to cms.rbi.org.in.',
    recoveryNote: 'Non-Scheduled UCBs with deposits below INR 50 crore escalate to RBI Regional Office CEPD rather than RB-IOS Ombudsman.',
  }),
  Object.freeze({
    scenario: SCENARIO_TYPES.UNINSURED_SOCIETY_OR_NBFC,
    title: 'Deposit Freeze / Default at Uninsured Credit Society, PACS, or NBFC',
    isClosureOrDistress: true,
    dicgcTriggered: false,
    primaryAuthority: 'RCS / CRCS / Competent Court / Consumer Commission (or RBI for NBFCs)',
    statutoryTimeline: 'Governed by Cooperative Societies Act / Consumer Protection Act',
    keyMechanism: 'DICGC coverage does NOT apply. Verify registration with RCS/CRCS (or RBI NBFC list) and pursue statutory Registrar/Consumer/Legal remedies.',
    recoveryNote: 'No DICGC INR 5,00,000 protection applies.',
  }),
  Object.freeze({
    scenario: SCENARIO_TYPES.COOPERATIVE_GOVERNANCE_OR_SHARE_DISPUTE,
    title: 'Cooperative Share Capital Refund / Membership / AGM Governance Dispute',
    isClosureOrDistress: false,
    dicgcTriggered: false,
    primaryAuthority: 'Registrar of Cooperative Societies (RCS) / Central Registrar (CRCS)',
    statutoryTimeline: 'Governed by State Cooperative Societies Act / MSCS Act',
    keyMechanism: 'Member share capital and cooperative society governance disputes are outside DICGC deposit insurance and typically outside RBI banking service ombudsman scope.',
    recoveryNote: 'Share capital is equity, not an insured deposit.',
  }),
]);

export const CLAIM_PROCESS_PHASES = Object.freeze({
  SECTION_18A_AID: Object.freeze([
    Object.freeze({
      phase: 1,
      dayWindow: 'Day 0 (Cut-off Date)',
      actor: 'RBI & Bank',
      action: 'RBI places the insured cooperative bank under All-Inclusive Directions (AID) restricting withdrawals. Deposit balances, interest, capacity clubbing, and loan set-offs are frozen as of this date.',
    }),
    Object.freeze({
      phase: 2,
      dayWindow: 'Within First 45 Days',
      actor: 'Depositor -> Bank CEO / Administrator',
      action: 'Submit signed DICGC Claim Willingness Form, self-attested OVD KYC, passbook/FD proof, and offline alternate active bank account details to the bank.',
    }),
    Object.freeze({
      phase: 3,
      dayWindow: 'By Day 45',
      actor: 'Bank CEO / Administrator -> DICGC',
      action: 'Bank compiles and certifies depositor-wise claim list (after clubbing same-capacity accounts and setting off loans) and submits it to DICGC.',
    }),
    Object.freeze({
      phase: 4,
      dayWindow: 'Days 46 to 90',
      actor: 'DICGC -> Verified Depositor',
      action: 'DICGC verifies the bank-submitted list and disburses eligible interim insured amounts up to INR 5,00,000 within the 90-day statutory window (subject to valid bank submission and verification).',
    }),
  ]),
  LIQUIDATION: Object.freeze([
    Object.freeze({
      phase: 1,
      dayWindow: 'Licence Cancellation / Winding-Up Order',
      actor: 'RBI & RCS / CRCS',
      action: 'RBI cancels banking licence and Registrar of Cooperative Societies (or CRCS) appoints an official Liquidator.',
    }),
    Object.freeze({
      phase: 2,
      dayWindow: 'Liquidator Claim Window',
      actor: 'Depositor -> Liquidator',
      action: 'Submit formal claim statement, passbook/FD receipts, KYC, and alternate active bank account proof to the Liquidator and keep a dated acknowledgement.',
    }),
    Object.freeze({
      phase: 3,
      dayWindow: 'Verification & DICGC Disbursement',
      actor: 'Liquidator <-> DICGC',
      action: 'Liquidator submits verified claim list to DICGC; DICGC settles eligible insured claims up to INR 5,00,000 per depositor in same right and capacity.',
    }),
    Object.freeze({
      phase: 4,
      dayWindow: 'Post-Payout Asset Realization (No Guarantee)',
      actor: 'Liquidator',
      action: 'Under Section 21 of the DICGC Act, DICGC has statutory repayment priority from liquidation recoveries; any uninsured balance above INR 5,00,000 depends on asset realization and is not guaranteed.',
    }),
  ]),
});

export const OFFICIAL_SOURCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'chk-verify-dicgc-list',
    stage: 'verification',
    label: 'Confirm bank appears on the official DICGC List of Insured Banks (dicgc.org.in)',
    mandatory: true,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-distinguish-entity',
    stage: 'verification',
    label: 'Confirm entity is a licensed UCB/StCB/DCCB (not an uninsured PACS, credit society, or NBFC)',
    mandatory: true,
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'chk-check-rbi-aid-status',
    stage: 'verification',
    label: 'Check RBI Press Releases (rbi.org.in) for AID moratorium, withdrawal limits, or licence cancellation',
    mandatory: true,
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'chk-separate-product-and-share',
    stage: 'coverage',
    label: 'Separate eligible deposits (Savings/FD/RD/Current) from excluded cooperative share capital or locker items',
    mandatory: true,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-club-capacity-and-loans',
    stage: 'coverage',
    label: 'Aggregate balances across all branches in the same right & capacity and note any outstanding bank loans for set-off',
    mandatory: true,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-willingness-or-liquidator-form',
    stage: 'claim_or_complaint',
    label: 'If AID/Liquidation: prepare signed Claim Willingness Form (Section 18A) or Liquidator claim + OVD KYC + passbook/FD receipts',
    mandatory: false,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-offline-alternate-bank',
    stage: 'claim_or_complaint',
    label: 'Keep alternate active bank account/IFSC details in [FILL OFFLINE] paper copy only for payout credit',
    mandatory: false,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-service-complaint-30-days',
    stage: 'claim_or_complaint',
    label: 'If live-bank service complaint: lodge written bank complaint first and retain 30-day ticket/acknowledgement before RBI CMS escalation',
    mandatory: false,
    officialUrl: 'https://cms.rbi.org.in',
  }),
]);

export const ESCALATION_CONTACTS = Object.freeze([
  Object.freeze({
    id: 'bank-ceo-liquidator',
    level: 1,
    authority: 'Concerned Cooperative Bank CEO / Administrator / Appointed Liquidator (or PNO for live banks)',
    applicableScenarios: [
      SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
      SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
      SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT,
    ],
    contactDetails: 'Branch / Registered Head Office published in RBI AID notice, Liquidator public notice, or bank Grievance Officer directory.',
    officialUrl: 'https://www.rbi.org.in',
    role: 'First point for Section 18A Claim Willingness Form submission, Liquidator claim filing, or mandatory 30-day bank service complaint.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'dicgc-claims-dept',
    level: 2,
    authority: 'DICGC — Claims Department (Insured Cooperative Bank Claims)',
    applicableScenarios: [
      SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
      SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
    ],
    contactDetails: 'Phone: 022-2302 8230 / 022-2302 8225 | Email: dicgc@rbi.org.in | Address: Reserve Bank of India, 2nd Floor, Opp. Mumbai Central Railway Station, Byculla, Mumbai - 400 008',
    officialUrl: 'https://www.dicgc.org.in',
    role: 'Processes certified depositor claim lists submitted by the bank CEO/Administrator (Section 18A) or Liquidator.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'dicgc-complaint-cell',
    level: 3,
    authority: 'DICGC — Complaint Redressal Cell',
    applicableScenarios: [
      SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
      SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
    ],
    contactDetails: 'Phone: 022-2302 8236 | Email: dicgc.complaints@rbi.org.in | Address: DICGC, RBI 2nd Floor, Byculla, Mumbai - 400 008',
    officialUrl: 'https://www.dicgc.org.in',
    role: 'Handles public grievances against DICGC regarding claim processing or corporation-level responses.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'rbi-integrated-ombudsman',
    level: 2,
    authority: 'RBI Integrated Ombudsman (RB-IOS, 2021) / CRPC Chandigarh',
    applicableScenarios: [SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT],
    contactDetails: 'Portal: https://cms.rbi.org.in | Toll-Free Helpline: 14448 | CRPC: RBI, 4th Floor, Sector 17, Chandigarh - 160017',
    officialUrl: 'https://cms.rbi.org.in',
    role: 'Handles unresolved service complaints (after 30 days) against Scheduled UCBs, Non-Scheduled UCBs (deposits >= INR 50 crore), StCBs, and DCCBs. Not for DICGC closure claims.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'rbi-regional-cepd',
    level: 2,
    authority: 'RBI Regional Office — Consumer Education and Protection Cell (CEPD)',
    applicableScenarios: [SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT],
    contactDetails: 'Jurisdictional RBI Regional Office directory via https://www.rbi.org.in | Helpline: 14448',
    officialUrl: 'https://www.rbi.org.in',
    role: 'Handles service complaints for Non-Scheduled Urban Cooperative Banks below the INR 50 crore deposit threshold or matters outside RB-IOS.',
    lastVerified: '2026-12-16',
  }),
  Object.freeze({
    id: 'rcs-crcs-registrar',
    level: 2,
    authority: 'State Registrar of Cooperative Societies (RCS) / Central Registrar (CRCS)',
    applicableScenarios: [
      SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
      SCENARIO_TYPES.UNINSURED_SOCIETY_OR_NBFC,
      SCENARIO_TYPES.COOPERATIVE_GOVERNANCE_OR_SHARE_DISPUTE,
    ],
    contactDetails: 'Multi-State Cooperatives: https://crcs.gov.in | State Societies: respective State Cooperative Department / RCS portal',
    officialUrl: 'https://crcs.gov.in',
    role: 'Appoints Liquidators for cooperative banks under cooperative law and handles uninsured PACS/credit-society/share-capital/governance disputes.',
    lastVerified: '2026-12-16',
  }),
]);

const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-AADHAAR]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'ifsc', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, replacement: '[REDACTED-IFSC]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

const PROHIBITED_PAYLOAD_KEYS = new Set([
  'aadhaar',
  'pan',
  'bankAccount',
  'accountNumber',
  'ifsc',
  'phone',
  'mobile',
  'email',
  'password',
  'otp',
  'pin',
]);

function getStorage(customStorage = null) {
  if (customStorage && typeof customStorage.getItem === 'function' && typeof customStorage.setItem === 'function') {
    return customStorage;
  }
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

/**
 * Checks whether free-form text appears to contain sensitive personal or banking identifiers.
 */
export function containsSensitivePII(input = '') {
  const text = String(input ?? '');
  if (!text) return false;
  return SENSITIVE_FIELD_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

/**
 * Redacts sensitive personal or banking identifiers from text before storage or rendering.
 */
export function redactSensitiveText(input = '') {
  let result = String(input ?? '');
  for (const { regex, replacement } of SENSITIVE_FIELD_PATTERNS) {
    regex.lastIndex = 0;
    result = result.replace(regex, replacement);
  }
  return result;
}

/**
 * Rejects payloads containing prohibited sensitive identifier keys.
 */
export function assertNoProhibitedPiiKeys(payload = {}) {
  if (!payload || typeof payload !== 'object') return;
  for (const key of Object.keys(payload)) {
    if (PROHIBITED_PAYLOAD_KEYS.has(key)) {
      throw new Error(`Prohibited sensitive field "${key}" is not accepted. Keep identifiers offline.`);
    }
  }
}

/**
 * Evaluates whether an official source verification date is fresh or stale (> MAX_SOURCE_AGE_DAYS).
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const verifiedMs = Date.parse(String(lastVerifiedDate || ''));
  const refMs = referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate || ''));
  if (Number.isNaN(verifiedMs) || Number.isNaN(refMs)) {
    return { valid: false, stale: true, ageDays: null, maxAgeDays: MAX_SOURCE_AGE_DAYS };
  }
  const ageDays = Math.max(0, Math.floor((refMs - verifiedMs) / (1000 * 60 * 60 * 24)));
  return {
    valid: true,
    stale: ageDays > MAX_SOURCE_AGE_DAYS,
    ageDays,
    maxAgeDays: MAX_SOURCE_AGE_DAYS,
  };
}

function normalizeNonNegativeNumber(value, fieldName) {
  if (value === null || value === undefined) return 0;
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value) || value < 0) {
    throw new Error(`${fieldName} must be a non-negative finite number.`);
  }
  return value;
}

/**
 * Explains how to verify whether a cooperative entity is insured by DICGC.
 * Never fabricates live bank registration status; directs users to official DICGC/RBI registries.
 */
export function buildInsuredBankVerificationGuide({
  bankName = '',
  entityType = COOPERATIVE_ENTITY_TYPES.UNKNOWN,
  listedOnDicgc = null,
  underRbiAid = false,
  licenceCancelled = false,
} = {}) {
  const safeBankName = redactSensitiveText(String(bankName || '').trim()).slice(0, 120) || '[BANK NAME]';
  const eligibilityProfile =
    COOPERATIVE_BANK_ELIGIBILITY_GUIDE.find((item) => item.entityType === entityType) || null;

  let verificationStatus = 'OFFICIAL_VERIFICATION_REQUIRED';
  let statusSummary =
    'Confirm the bank’s exact legal name on the official DICGC List of Insured Banks (https://www.dicgc.org.in) and RBI Press Releases (https://www.rbi.org.in).';

  if (
    entityType === COOPERATIVE_ENTITY_TYPES.PRIMARY_CREDIT_SOCIETY_PACS ||
    entityType === COOPERATIVE_ENTITY_TYPES.NBFC_OR_CHIT_FUND
  ) {
    verificationStatus = 'NOT_ELIGIBLE_FOR_DICGC';
    statusSummary =
      'Primary cooperative credit societies (PACS), thrift societies, NBFCs, and chit funds are NOT insured by DICGC regardless of institution name.';
  } else if (listedOnDicgc === false) {
    verificationStatus = 'NOT_LISTED_AS_INSURED';
    statusSummary =
      'If the entity does not appear on the current DICGC List of Insured Banks (or has been deregistered), new/uninsured holdings lack active DICGC bank coverage; verify deregistration date and RBI orders.';
  } else if (listedOnDicgc === true && licenceCancelled) {
    verificationStatus = 'INSURED_BANK_UNDER_LICENCE_CANCELLATION';
    statusSummary =
      'An insured cooperative bank whose licence was cancelled enters liquidation; eligible deposits up to the cut-off date are processed through the appointed Liquidator and DICGC.';
  } else if (listedOnDicgc === true && underRbiAid) {
    verificationStatus = 'INSURED_BANK_UNDER_RBI_AID';
    statusSummary =
      'An insured cooperative bank placed under RBI All-Inclusive Directions (AID) falls under DICGC Section 18A 90-day interim payment rules (subject to verified bank submission).';
  } else if (listedOnDicgc === true) {
    verificationStatus = 'CONFIRMED_BY_USER_CHECK_ON_DICGC_LIST';
    statusSummary =
      'Reported as present on the DICGC Insured Banks list. Coverage still applies only to eligible deposit products up to INR 5,00,000 per depositor in the same right and capacity.';
  }

  return {
    bankName: safeBankName,
    entityType,
    eligibilityProfile,
    verificationStatus,
    statusSummary,
    verificationSteps: INSURED_BANK_VERIFICATION_STEPS,
    officialLookupUrls: Object.freeze({
      dicgcInsuredBanks: 'https://www.dicgc.org.in',
      rbiPressReleases: 'https://www.rbi.org.in',
      crcsMultiStateSocieties: 'https://crcs.gov.in',
    }),
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Evaluates broad DICGC deposit insurance scope and indicative ceiling across
 * deposit items held in an insured cooperative bank, accounting for:
 * - Eligible vs. excluded deposit products (share capital, lockers, PACS, etc.)
 * - Same right & same capacity clubbing across branches
 * - Loan / advance set-off in the same capacity
 * - INR 5,00,000 ceiling (principal + accrued interest)
 *
 * Explicitly avoids guaranteeing recovery or presenting all products as insured.
 */
export function evaluateDicgcCoverage({
  isInsuredCooperativeBank = true,
  deposits = [],
  outstandingLoansInSameCapacityInr = 0,
} = {}) {
  if (!Array.isArray(deposits)) {
    throw new Error('deposits must be an array of deposit entries.');
  }

  const loanSetOff = normalizeNonNegativeNumber(
    outstandingLoansInSameCapacityInr,
    'outstandingLoansInSameCapacityInr'
  );

  const productMap = new Map(DEPOSIT_PRODUCT_COVERAGE_MATRIX.map((p) => [p.productType, p]));
  const capacityBuckets = new Map();
  const excludedItems = [];
  let totalGrossSubmittedInr = 0;

  for (const entry of deposits) {
    const productType = entry?.productType || DEPOSIT_PRODUCT_TYPES.SAVINGS;
    const productMeta = productMap.get(productType);
    if (!productMeta) {
      throw new Error(`Unsupported deposit productType: ${productType}`);
    }

    const principalInr = normalizeNonNegativeNumber(entry?.principalInr ?? 0, 'principalInr');
    const accruedInterestInr = normalizeNonNegativeNumber(entry?.accruedInterestInr ?? 0, 'accruedInterestInr');
    const grossInr = principalInr + accruedInterestInr;
    totalGrossSubmittedInr += grossInr;

    if (!isInsuredCooperativeBank || !productMeta.insured) {
      excludedItems.push({
        productType,
        label: productMeta.label,
        grossAmountInr: grossInr,
        reason: !isInsuredCooperativeBank
          ? 'Entity is not confirmed as a DICGC-insured bank.'
          : productMeta.notes,
      });
      continue;
    }

    const capacity = entry?.capacity || CAPACITY_TYPES.SOLE_INDIVIDUAL;
    const capacityKey = entry?.capacityGroupId ? `${capacity}:${String(entry.capacityGroupId)}` : capacity;
    if (!capacityBuckets.has(capacityKey)) {
      capacityBuckets.set(capacityKey, {
        capacity,
        capacityKey,
        grossEligibleDepositInr: 0,
        items: [],
      });
    }
    const bucket = capacityBuckets.get(capacityKey);
    bucket.grossEligibleDepositInr += grossInr;
    bucket.items.push({
      productType,
      label: productMeta.label,
      principalInr,
      accruedInterestInr,
      grossAmountInr: grossInr,
    });
  }

  // Apply loan set-off to sole individual bucket first (or first eligible bucket if sole absent)
  const bucketList = Array.from(capacityBuckets.values());
  let remainingLoanSetOff = loanSetOff;

  const soleBucket = bucketList.find((b) => b.capacity === CAPACITY_TYPES.SOLE_INDIVIDUAL) || bucketList[0] || null;
  const capacityEvaluations = bucketList.map((bucket) => {
    let appliedSetOff = 0;
    if (soleBucket && bucket === soleBucket && remainingLoanSetOff > 0) {
      appliedSetOff = Math.min(bucket.grossEligibleDepositInr, remainingLoanSetOff);
      remainingLoanSetOff -= appliedSetOff;
    }
    const netEligibleDepositInr = Math.max(0, bucket.grossEligibleDepositInr - appliedSetOff);
    const indicativeInsuredCapInr = Math.min(netEligibleDepositInr, DICGC_COVERAGE_CAP_INR);
    const uninsuredExcessInr = Math.max(0, netEligibleDepositInr - DICGC_COVERAGE_CAP_INR);

    return {
      capacity: bucket.capacity,
      capacityKey: bucket.capacityKey,
      grossEligibleDepositInr: bucket.grossEligibleDepositInr,
      loanSetOffAppliedInr: appliedSetOff,
      netEligibleDepositInr,
      indicativeInsuredCapInr,
      uninsuredExcessInr,
      items: bucket.items,
    };
  });

  const totalIndicativeInsuredCapInr = capacityEvaluations.reduce(
    (sum, b) => sum + b.indicativeInsuredCapInr,
    0
  );
  const totalUninsuredExcessInr = capacityEvaluations.reduce(
    (sum, b) => sum + b.uninsuredExcessInr,
    0
  );
  const totalExcludedAmountInr = excludedItems.reduce((sum, e) => sum + e.grossAmountInr, 0);

  return {
    isInsuredCooperativeBank: Boolean(isInsuredCooperativeBank),
    statutoryCapPerCapacityInr: DICGC_COVERAGE_CAP_INR,
    ruleVersion: RULE_VERSIONS.DICGC_LIMIT_ENHANCEMENT_2020.ruleVersion,
    effectiveDate: RULE_VERSIONS.DICGC_LIMIT_ENHANCEMENT_2020.effectiveDate,
    totalGrossSubmittedInr,
    totalIndicativeInsuredCapInr,
    totalUninsuredExcessInr,
    totalExcludedAmountInr,
    capacityEvaluations,
    excludedItems,
    productLimitationsNotice: PRODUCT_LIMITATIONS_NOTICE,
    nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

const KEYWORD_RULES = Object.freeze([
  {
    scenario: SCENARIO_TYPES.UNINSURED_SOCIETY_OR_NBFC,
    keywords: ['pacs', 'credit society', 'thrift society', 'multi-state credit', 'nbfc', 'chit fund', 'nidhi'],
  },
  {
    scenario: SCENARIO_TYPES.COOPERATIVE_GOVERNANCE_OR_SHARE_DISPUTE,
    keywords: ['share capital', 'share money', 'dividend', 'agm', 'managing committee', 'election', 'membership'],
  },
  {
    scenario: SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION,
    keywords: ['liquidation', 'liquidator', 'licence cancelled', 'license cancelled', 'bank closed', 'wound up', 'winding up'],
  },
  {
    scenario: SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
    keywords: ['aid', 'all-inclusive directions', 'all inclusive', 'moratorium', 'withdrawal limit', 'withdrawal cap', '18a', 'willingness form', '90 days'],
  },
  {
    scenario: SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT,
    keywords: ['atm', 'upi', 'neft', 'rtgs', 'unauthorized debit', 'wrongful charge', 'sms charge', 'minimum balance', 'noc', 'passbook', 'kyc', 'cheque', 'ombudsman', 'service complaint'],
  },
]);

/**
 * Distinguishes bank closure / liquidation / AID scenarios from ordinary service
 * complaints and uninsured society/governance disputes.
 */
export function classifyDepositorScenario({
  queryText = '',
  entityType = COOPERATIVE_ENTITY_TYPES.UNKNOWN,
  underRbiAid = false,
  licenceCancelledOrLiquidating = false,
  isShareOrGovernanceDispute = false,
  isServiceDeficiencyAtLiveBank = false,
  nonScheduledUcbDepositSizeInr = null,
} = {}) {
  const normalized = String(queryText || '').toLowerCase();

  let scenario = null;
  if (
    entityType === COOPERATIVE_ENTITY_TYPES.PRIMARY_CREDIT_SOCIETY_PACS ||
    entityType === COOPERATIVE_ENTITY_TYPES.NBFC_OR_CHIT_FUND
  ) {
    scenario = SCENARIO_TYPES.UNINSURED_SOCIETY_OR_NBFC;
  } else if (licenceCancelledOrLiquidating) {
    scenario = SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION;
  } else if (underRbiAid) {
    scenario = SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM;
  } else if (isShareOrGovernanceDispute) {
    scenario = SCENARIO_TYPES.COOPERATIVE_GOVERNANCE_OR_SHARE_DISPUTE;
  } else if (isServiceDeficiencyAtLiveBank) {
    scenario = SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT;
  } else {
    for (const rule of KEYWORD_RULES) {
      if (rule.keywords.some((kw) => normalized.includes(kw))) {
        scenario = rule.scenario;
        break;
      }
    }
  }

  if (!scenario) {
    scenario = SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT;
  }

  const comparison =
    SCENARIO_COMPARISON_MATRIX.find((row) => row.scenario === scenario) || SCENARIO_COMPARISON_MATRIX[2];

  const contacts = getEscalationContactsForScenario(scenario, {
    entityType,
    nonScheduledUcbDepositSizeInr,
  });

  let claimTimelinePhases = [];
  if (scenario === SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM) {
    claimTimelinePhases = CLAIM_PROCESS_PHASES.SECTION_18A_AID;
  } else if (scenario === SCENARIO_TYPES.LIQUIDATION_OR_LICENCE_CANCELLATION) {
    claimTimelinePhases = CLAIM_PROCESS_PHASES.LIQUIDATION;
  }

  return {
    scenario,
    comparison,
    isBankClosureOrDistressScenario: comparison.isClosureOrDistress,
    dicgcClaimApplicable: comparison.dicgcTriggered,
    distinctionSummary: comparison.dicgcTriggered
      ? 'This is a bank distress/closure scenario where DICGC claim procedures apply (not an ordinary live-bank service complaint).'
      : 'DICGC deposit insurance claims do NOT apply to this scenario; use the indicated banking ombudsman, CEPD, or cooperative registrar channel.',
    claimTimelinePhases,
    escalationContacts: contacts,
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Returns relevant official escalation contacts filtered by scenario and bank type.
 */
export function getEscalationContactsForScenario(
  scenario = SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM,
  { entityType = COOPERATIVE_ENTITY_TYPES.UNKNOWN, nonScheduledUcbDepositSizeInr = null } = {}
) {
  let contacts = ESCALATION_CONTACTS.filter((c) => c.applicableScenarios.includes(scenario));

  if (
    scenario === SCENARIO_TYPES.ORDINARY_SERVICE_COMPLAINT &&
    entityType === COOPERATIVE_ENTITY_TYPES.URBAN_COOPERATIVE_BANK &&
    typeof nonScheduledUcbDepositSizeInr === 'number' &&
    nonScheduledUcbDepositSizeInr < RBI_OMBUDSMAN_NON_SCHEDULED_UCB_DEPOSIT_THRESHOLD_INR
  ) {
    contacts = contacts.filter((c) => c.id !== 'rbi-integrated-ombudsman');
  }

  return contacts;
}

/**
 * Returns the official-source checklist items, optionally filtered by stage.
 */
export function getOfficialSourceChecklist(stage = null) {
  const items = stage
    ? OFFICIAL_SOURCE_CHECKLIST_ITEMS.filter((item) => item.stage === stage)
    : OFFICIAL_SOURCE_CHECKLIST_ITEMS;
  return items.map((item) => ({ ...item, completed: false }));
}

/**
 * Creates and stores a privacy-safe local-only depositor checklist in browser storage.
 * Rejects prohibited sensitive keys and blocks/redacts PII in notes.
 */
export function createLocalDepositorChecklist(options = {}, customStorage = null) {
  assertNoProhibitedPiiKeys(options);

  const scenario = options.scenario || SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM;
  if (!Object.values(SCENARIO_TYPES).includes(scenario)) {
    throw new Error(`Unsupported scenario: ${scenario}`);
  }

  const rawNotes = String(options.notes || '').slice(0, MAX_NOTES_LENGTH);
  if (containsSensitivePII(rawNotes)) {
    throw new Error(
      'Notes appear to contain Aadhaar, PAN, IFSC, phone, email, or bank account numbers. Keep personal identifiers offline.'
    );
  }

  const checklist = {
    issueNumber: ISSUE_3275_METADATA.issueNumber,
    scenario,
    localOnly: true,
    items: getOfficialSourceChecklist(options.stage || null),
    notes: redactSensitiveText(rawNotes),
    updatedAt: new Date().toISOString(),
  };

  const storage = getStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_CHECKLIST_STORAGE_KEY, JSON.stringify(checklist));
  }
  return checklist;
}

/**
 * Reads a saved local-only depositor checklist from browser storage.
 */
export function readSavedDepositorChecklist(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage) return null;
  const raw = storage.getItem(LOCAL_CHECKLIST_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Clears any saved local-only depositor checklist from browser storage.
 */
export function clearSavedDepositorChecklist(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage || typeof storage.removeItem !== 'function') return false;
  storage.removeItem(LOCAL_CHECKLIST_STORAGE_KEY);
  return true;
}

/**
 * Builds an XSS-safe printable HTML summary of the depositor verification checklist,
 * coverage disclaimers, and official escalation contacts.
 */
export function buildPrintableDicgcReadinessHtml(checklist = {}) {
  const safeScenario = escapeHtml(checklist?.scenario || SCENARIO_TYPES.AID_MORATORIUM_INTERIM_CLAIM);
  const safeNotes = escapeHtml(redactSensitiveText(checklist?.notes || 'None'));
  const items = Array.isArray(checklist?.items) && checklist.items.length > 0
    ? checklist.items
    : getOfficialSourceChecklist();

  const itemsHtml = items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong>${item.mandatory ? ' (Mandatory)' : ''} — ${escapeHtml(item.officialUrl || 'https://www.dicgc.org.in')}</li>`
    )
    .join('\n');

  const contactsHtml = ESCALATION_CONTACTS.map(
    (c) =>
      `<li><strong>${escapeHtml(c.authority)}</strong>: ${escapeHtml(c.contactDetails)} (${escapeHtml(c.officialUrl)})</li>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Cooperative Bank &amp; DICGC Depositor Protection Checklist</title>
</head>
<body>
  <h1>Cooperative-Bank Depositor Protection &amp; DICGC Checklist</h1>
  <p><strong>Scenario:</strong> ${safeScenario} | <strong>Bank Account / FD Ref:</strong> [FILL OFFLINE]</p>
  <p>${escapeHtml(PRIVACY_NOTICE)}</p>
  <p>${escapeHtml(NON_GUARANTEE_DISCLAIMER)}</p>
  <p>${escapeHtml(PRODUCT_LIMITATIONS_NOTICE)}</p>
  <h2>Official-Source Verification &amp; Claim Checklist</h2>
  <ul>${itemsHtml}</ul>
  <h2>Escalation Contacts</h2>
  <ul>${contactsHtml}</ul>
  <h2>Offline Notes</h2>
  <p>${safeNotes}</p>
</body>
</html>`;
}

/**
 * Returns the complete Issue #3275 overview including official sources, freshness status,
 * coverage matrix, scenario distinction matrix, claim timelines, and escalation contacts.
 */
export function getDicgcExplainerOverview({ referenceDate = new Date() } = {}) {
  const sourceFreshness = OFFICIAL_DICGC_SOURCES.map((source) => ({
    id: source.id,
    name: source.name,
    officialUrl: source.officialUrl,
    lastVerified: source.lastVerified,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3275_METADATA,
    privacyNotice: PRIVACY_NOTICE,
    nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
    productLimitationsNotice: PRODUCT_LIMITATIONS_NOTICE,
    statutoryCoverageCapInr: DICGC_COVERAGE_CAP_INR,
    section18aMaxTimelineDays: SECTION_18A_MAX_TIMELINE_DAYS,
    ruleVersions: RULE_VERSIONS,
    officialSources: OFFICIAL_DICGC_SOURCES,
    sourceFreshness,
    cooperativeEntityEligibility: COOPERATIVE_BANK_ELIGIBILITY_GUIDE,
    verificationSteps: INSURED_BANK_VERIFICATION_STEPS,
    productCoverageMatrix: DEPOSIT_PRODUCT_COVERAGE_MATRIX,
    capacityHoldingRules: CAPACITY_HOLDING_RULES,
    scenarioComparisonMatrix: SCENARIO_COMPARISON_MATRIX,
    claimProcessPhases: CLAIM_PROCESS_PHASES,
    officialChecklist: getOfficialSourceChecklist(),
    escalationContacts: ESCALATION_CONTACTS,
  };
}
