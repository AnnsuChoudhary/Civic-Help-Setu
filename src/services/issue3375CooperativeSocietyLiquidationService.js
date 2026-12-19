/**
 * issue3375CooperativeSocietyLiquidationService.js
 *
 * Issue #3375: Cooperative Society Liquidation and Depositor Claim Process Navigator.
 *
 * Explains official notices, competent Registrar/Liquidator routing, claim
 * submission steps, record preservation standards, claimant checklist, and
 * local-only status-note tracking when a cooperative society enters winding-up
 * or liquidation.
 *
 * Important guardrails:
 * - Never promises deposit recovery, dividend percentages, or guaranteed payout
 *   timelines; distributions depend on verified society books, statutory priority
 *   under cooperative law, and actual asset realization by the Liquidator.
 * - Never confuses non-bank cooperative society liquidation with RBI-licensed
 *   bank failure or DICGC deposit insurance (INR 5,00,000 cap). Primary credit
 *   societies, multi-state credit societies, PACS, and housing societies are NOT
 *   insured by DICGC.
 * - Never collects or persists sensitive PII (Aadhaar, PAN, full bank/deposit
 *   account numbers, IFSC, phone numbers, emails, OTPs, or passwords).
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3375_METADATA = Object.freeze({
  issueNumber: 3375,
  title: 'Cooperative Society Liquidation and Depositor Claim Process Navigator',
  domain: 'cooperative-society-liquidation-claims',
  regulators:
    'Central Registrar of Cooperative Societies (CRCS) / State Registrars of Cooperative Societies (RCS) / Ministry of Cooperation',
  lastVerified: '2026-12-17',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  guaranteesRecovery: false,
  confusedWithBankDepositInsurance: false,
  dicgcAppliesToNonBankSocieties: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const MAX_NOTES_LENGTH = 1500;
export const MAX_STATUS_NOTES = 50;
export const LOCAL_TRACKER_STORAGE_KEY = 'civic_coop_society_liquidation_tracker_v1';

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter Aadhaar, PAN, full deposit or bank account numbers, IFSC codes, mobile numbers, email addresses, passwords, or OTPs. Keep personal identifiers offline in [FILL OFFLINE] paper fields only.';

export const NON_GUARANTEE_DISCLAIMER =
  'Non-guarantee notice: This navigator provides procedural information based on cooperative society statutes and official portals. It does NOT guarantee deposit recovery, claim admissibility, dividend percentage, or payout timelines. Actual recovery depends on verified society ledgers, statutory priority of claims, winding-up orders, and asset realization by the appointed Liquidator.';

export const BANK_INSURANCE_DISTINCTION_NOTICE =
  'Bank vs. Society distinction notice: Winding-up of a cooperative society (such as a Multi-State Credit Society, State Thrift/Credit Society, PACS, or Housing Society) is NOT bank failure and is NOT covered by DICGC deposit insurance (INR 5,00,000 cap). Claims must be filed with the Liquidator appointed by the CRCS or State RCS under cooperative law—not with DICGC or the RBI Integrated Ombudsman—unless the entity is verified as an RBI-licensed Cooperative Bank on dicgc.org.in.';

export const SOCIETY_TYPES = Object.freeze({
  MULTI_STATE_CREDIT_SOCIETY: 'multi_state_credit_society',
  MULTI_STATE_NON_CREDIT_SOCIETY: 'multi_state_non_credit_society',
  STATE_CREDIT_OR_THRIFT_SOCIETY: 'state_credit_or_thrift_society',
  PACS_PRIMARY_AGRICULTURAL: 'pacs_primary_agricultural',
  HOUSING_COOPERATIVE_SOCIETY: 'housing_cooperative_society',
  COOPERATIVE_BANK_DICGC_DISTINCT: 'cooperative_bank_dicgc_distinct',
  UNKNOWN: 'unknown',
});

export const CLAIM_CATEGORIES = Object.freeze({
  DEPOSITOR_PRINCIPAL_AND_INTEREST: 'depositor_principal_and_interest',
  MEMBER_SHARE_CAPITAL: 'member_share_capital',
  HOUSING_ALLOTTEE_OR_MEMBER_DUES: 'housing_allottee_or_member_dues',
  OPERATIONAL_OR_EMPLOYEE_DUES: 'operational_or_employee_dues',
});

export const CLAIM_TRACKER_STATUSES = Object.freeze({
  PREPARING_RECORDS: 'PREPARING_RECORDS',
  NOTICE_VERIFIED: 'NOTICE_VERIFIED',
  CLAIM_SUBMITTED: 'CLAIM_SUBMITTED',
  DEFICIENCY_QUERY_RECEIVED: 'DEFICIENCY_QUERY_RECEIVED',
  CLAIM_ADMITTED_IN_LIST: 'CLAIM_ADMITTED_IN_LIST',
  PARTIALLY_ADMITTED_OR_DISPUTED: 'PARTIALLY_ADMITTED_OR_DISPUTED',
  ASSET_REALIZATION_AWAITING_DISTRIBUTION: 'ASSET_REALIZATION_AWAITING_DISTRIBUTION',
  CLOSED_OR_SETTLED: 'CLOSED_OR_SETTLED',
});

export const RULE_VERSIONS = Object.freeze({
  MSCS_ACT_2002: Object.freeze({
    ruleVersion: 'Multi-State Co-operative Societies Act, 2002 (Sections 86–93)',
    effectiveDate: '2002-08-19',
    officialUrl: 'https://www.indiacode.nic.in',
    summary:
      'Governs winding-up orders by the Central Registrar (CRCS), appointment and powers of the Liquidator, claim determination, priority of debts, and bar of civil suits without leave during liquidation.',
  }),
  MSCS_AMENDMENT_ACT_2023: Object.freeze({
    ruleVersion: 'Multi-State Co-operative Societies (Amendment) Act, 2023',
    effectiveDate: '2023-08-03',
    officialUrl: 'https://cooperation.gov.in',
    summary:
      'Strengthens governance, cooperative ombudsman, and CRCS regulatory oversight across multi-state cooperative societies.',
  }),
  STATE_COOPERATIVE_ACTS_FRAMEWORK: Object.freeze({
    ruleVersion: 'State Cooperative Societies Acts & Rules (Registrar-Appointed Liquidation)',
    effectiveDate: '1960-01-01',
    officialUrl: 'https://services.india.gov.in',
    summary:
      'Governs state-registered credit societies, PACS, and housing cooperatives: Registrar winding-up order, Liquidator public notice inviting claims, scrutiny, and statutory appeal/revision to Cooperative Tribunal or State Government.',
  }),
  DICGC_ACT_1961_DISTINCTION: Object.freeze({
    ruleVersion: 'DICGC Act, 1961 (Insured Cooperative Banks Only — Distinction Boundary)',
    effectiveDate: '1962-01-01',
    officialUrl: 'https://www.dicgc.org.in',
    summary:
      'Deposit insurance up to INR 5,00,000 applies strictly to RBI-licensed insured banks listed on dicgc.org.in and excludes non-bank cooperative credit societies, PACS, and housing societies.',
  }),
});

export const OFFICIAL_SOURCES = Object.freeze([
  Object.freeze({
    id: 'crcs-portal',
    name: 'Office of Central Registrar of Cooperative Societies (CRCS)',
    authority: 'Ministry of Cooperation, Government of India',
    officialUrl: 'https://crcs.gov.in',
    purpose:
      'Verify Multi-State Cooperative Society registration, winding-up/liquidation orders, appointed Liquidator notices, and public circulars.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'ministry-of-cooperation',
    name: 'Ministry of Cooperation — Statutory & Policy Portal',
    authority: 'Government of India',
    officialUrl: 'https://cooperation.gov.in',
    purpose:
      'Access MSCS Act/Rules notifications, cooperative policy circulars, and official updates on multi-state society regulation.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'india-code-mscs',
    name: 'India Code — Multi-State Co-operative Societies Act, 2002',
    authority: 'Legislative Department, Ministry of Law and Justice',
    officialUrl: 'https://www.indiacode.nic.in',
    purpose:
      'Read authoritative statutory sections on winding-up (Sections 86–93), Liquidator powers, priority of claims, and statutory appeals.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state-rcs-directory',
    name: 'National Portal of India — State Cooperative Departments / RCS Directory',
    authority: 'Government of India / State Cooperative Departments',
    officialUrl: 'https://services.india.gov.in',
    purpose:
      'Locate the competent State Registrar of Cooperative Societies (RCS) portal and State Gazette notices for state-registered societies.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'dicgc-distinction',
    name: 'DICGC Official List of Insured Banks (Bank vs. Society Boundary Check)',
    authority: 'Deposit Insurance and Credit Guarantee Corporation',
    officialUrl: 'https://www.dicgc.org.in',
    purpose:
      'Confirm that non-bank cooperative societies are NOT DICGC-insured and verify whether an entity is instead a licensed cooperative bank.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'rbi-distinction',
    name: 'RBI Press Releases & Advisories on Unlicensed Entities',
    authority: 'Reserve Bank of India (RBI)',
    officialUrl: 'https://www.rbi.org.in',
    purpose:
      'Verify RBI banking licence status and distinguish licensed cooperative banks under RBI directions from cooperative societies outside RBI/DICGC.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-portal',
    name: 'CPGRAMS — Centralised Public Grievance Redress and Monitoring System',
    authority: 'DARPG, Government of India',
    officialUrl: 'https://pgportal.gov.in',
    purpose:
      'Raise administrative/process delay grievances regarding Central Registrar office responses (does not replace formal claim filing with the Liquidator).',
    lastVerified: '2026-12-17',
  }),
]);

export const COMPETENT_AUTHORITY_PROFILES = Object.freeze([
  Object.freeze({
    societyType: SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
    label: 'Multi-State Cooperative Credit / Thrift Society',
    governingStatute: 'Multi-State Co-operative Societies Act, 2002 (amended 2023)',
    competentRegistrar: 'Central Registrar of Cooperative Societies (CRCS), Ministry of Cooperation',
    liquidatorAuthority: 'Liquidator appointed by the Central Registrar under Section 89 of the MSCS Act, 2002',
    appealForum: 'Central Government / Competent Appellate Authority under MSCS Act (note bar of civil suits without Registrar leave under Section 92)',
    dicgcInsured: false,
    officialPortalUrl: 'https://crcs.gov.in',
    routingNote:
      'Multi-State credit societies are NOT banks and are NOT insured by DICGC. Verify the CRCS winding-up order and submit claims strictly to the CRCS-appointed Liquidator.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY,
    label: 'Multi-State Non-Credit Cooperative Society (Agro, Consumer, Dairy, Housing)',
    governingStatute: 'Multi-State Co-operative Societies Act, 2002 (amended 2023)',
    competentRegistrar: 'Central Registrar of Cooperative Societies (CRCS), Ministry of Cooperation',
    liquidatorAuthority: 'Liquidator appointed by CRCS under Section 89 of the MSCS Act, 2002',
    appealForum: 'Appellate authority / Central Government under the MSCS Act, 2002',
    dicgcInsured: false,
    officialPortalUrl: 'https://crcs.gov.in',
    routingNote:
      'Not covered by DICGC. Creditor, member, and supplier claims are adjudicated by the CRCS-appointed Liquidator as per public notice.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
    label: 'State Cooperative Credit / Thrift / Salary-Earners Society',
    governingStatute: 'Applicable State Cooperative Societies Act & Rules',
    competentRegistrar: 'State Registrar of Cooperative Societies (RCS) / District Deputy or Assistant Registrar',
    liquidatorAuthority: 'Official Liquidator appointed by the State RCS under state cooperative law',
    appealForum: 'State Cooperative Tribunal / Appellate Authority designated under the State Cooperative Societies Act',
    dicgcInsured: false,
    officialPortalUrl: 'https://services.india.gov.in',
    routingNote:
      'State-registered credit societies do NOT carry DICGC deposit insurance. Check your State Cooperative Department portal and State Gazette for the Liquidator appointment order.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.PACS_PRIMARY_AGRICULTURAL,
    label: 'Primary Agricultural Credit Society (PACS) / Village Credit Society',
    governingStatute: 'Applicable State Cooperative Societies Act & Rules',
    competentRegistrar: 'State Registrar of Cooperative Societies (RCS) / District Cooperative Officer',
    liquidatorAuthority: 'Liquidator appointed by the State RCS / jurisdictional Assistant Registrar',
    appealForum: 'Joint/Additional Registrar or State Cooperative Tribunal under the State Act',
    dicgcInsured: false,
    officialPortalUrl: 'https://services.india.gov.in',
    routingNote:
      'PACS are explicitly excluded from DICGC deposit insurance. File claims with the RCS-appointed Liquidator and preserve member passbooks and cash/receipt vouchers.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.HOUSING_COOPERATIVE_SOCIETY,
    label: 'Cooperative Housing Society',
    governingStatute: 'Applicable State Cooperative Societies Act & Rules (or MSCS Act if Multi-State)',
    competentRegistrar: 'State Registrar of Cooperative Societies (RCS) — Housing Wing (or CRCS if Multi-State)',
    liquidatorAuthority: 'Liquidator appointed by the competent RCS (or CRCS)',
    appealForum: 'State Cooperative Tribunal / Competent Appellate Authority',
    dicgcInsured: false,
    officialPortalUrl: 'https://services.india.gov.in',
    routingNote:
      'Housing society winding-up covers member contributions, allotment/maintenance dues, and share certificates under cooperative liquidation—not banking deposit insurance.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT,
    label: 'RBI-Licensed Cooperative Bank (UCB / StCB / DCCB — Distinct Banking Regime)',
    governingStatute: 'Banking Regulation Act, 1949 (Part V) + DICGC Act, 1961 + Cooperative Societies Act',
    competentRegistrar: 'RBI (Banking Regulator) + State RCS / CRCS (appoints Liquidator on RBI directive)',
    liquidatorAuthority: 'Liquidator appointed by RCS/CRCS on RBI licence cancellation, coordinating with DICGC',
    appealForum: 'DICGC Claims / Liquidator Verification / RBI statutory orders',
    dicgcInsured: true,
    officialPortalUrl: 'https://www.dicgc.org.in',
    routingNote:
      'DISTINCT REGIME ALERT: If the institution is genuinely an RBI-licensed cooperative bank listed on dicgc.org.in, DICGC deposit insurance (up to INR 5,00,000 in same right and capacity) applies—unlike non-bank cooperative societies.',
  }),
  Object.freeze({
    societyType: SOCIETY_TYPES.UNKNOWN,
    label: 'Unverified Cooperative Entity (Jurisdiction Verification Required)',
    governingStatute: 'Pending Verification (MSCS Act, 2002 vs. State Cooperative Societies Act vs. Banking Regulation Act)',
    competentRegistrar: 'Verify registration certificate against CRCS (crcs.gov.in) and State RCS directory',
    liquidatorAuthority: 'Do not submit originals or fees until Liquidator appointment order is verified on an official portal',
    appealForum: 'Determined after confirming Central vs. State registration',
    dicgcInsured: false,
    officialPortalUrl: 'https://crcs.gov.in',
    routingNote:
      'Check registration prefix/certificate, society bye-laws, and DICGC list before filing any claim so you approach the correct Liquidator.',
  }),
]);

export const PUBLIC_NOTICE_VERIFICATION_CHECKS = Object.freeze([
  Object.freeze({
    id: 'notice-order-number',
    step: 1,
    title: 'Verify Winding-Up Order Number, Date, and Issuing Registrar',
    detail:
      'Confirm the statutory order number, date, and whether it was issued by CRCS (for Multi-State societies on crcs.gov.in) or the State RCS (in the State Gazette / Cooperative Department portal).',
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    id: 'notice-liquidator-identity',
    step: 2,
    title: 'Confirm Appointed Liquidator Name, Designation, and Official Office Address',
    detail:
      'Cross-check the Liquidator’s official appointment order and office address/email on the Registrar notice. Beware of unverified middlemen or private recovery agents claiming guaranteed payouts.',
    officialUrl: 'https://services.india.gov.in',
  }),
  Object.freeze({
    id: 'notice-cutoff-window',
    step: 3,
    title: 'Record Claim Cut-Off Date, Newspaper Publication Date, and Mode of Submission',
    detail:
      'Note the exact claim submission deadline, permissible delivery modes (in-person counter, Registered Post AD / Speed Post, or official portal if notified), and required enclosure format.',
    officialUrl: 'https://www.indiacode.nic.in',
  }),
  Object.freeze({
    id: 'notice-bank-boundary',
    step: 4,
    title: 'Confirm Non-Bank Status vs. DICGC Coverage Boundary',
    detail:
      'Verify on dicgc.org.in and rbi.org.in that the entity is not an insured cooperative bank. Non-bank cooperative societies do NOT receive DICGC INR 5,00,000 payouts.',
    officialUrl: 'https://www.dicgc.org.in',
  }),
]);

export const CLAIM_SUBMISSION_PHASES = Object.freeze([
  Object.freeze({
    phase: 1,
    title: 'Confirm Society Type, Registration & Official Winding-Up Order',
    actor: 'Depositor / Member',
    action:
      'Verify registration under CRCS (Multi-State) or State RCS, obtain a copy/screenshot of the official winding-up order and public notice, and rule out confusion with RBI/DICGC bank insurance.',
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    phase: 2,
    title: 'Preserve Original Records & Prepare Self-Attested Copies',
    actor: 'Depositor / Member',
    action:
      'Compile passbooks, FD/RD receipts, payment counterfoils/UTR proofs, and share certificates. Retain originals securely unless the Liquidator requires inspection against a stamped receipt.',
    officialUrl: 'https://services.india.gov.in',
  }),
  Object.freeze({
    phase: 3,
    title: 'Separate Deposit Claims from Member Share Capital & Loan Set-Offs',
    actor: 'Depositor / Member',
    action:
      'List principal deposit and accrued interest up to the winding-up cut-off date separately from member share capital (equity) and note any outstanding loans taken from the society.',
    officialUrl: 'https://www.indiacode.nic.in',
  }),
  Object.freeze({
    phase: 4,
    title: 'Submit Formal Claim Before Deadline & Preserve Acknowledgement',
    actor: 'Claimant -> Appointed Liquidator',
    action:
      'File the claim in the Liquidator’s notified format with self-attested KYC and offline payout account proof via Registered Post AD / Speed Post / official counter, and retain the dated acknowledgement slip.',
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    phase: 5,
    title: 'Track Scrutiny, Admitted Creditor List & Statutory Remedies',
    actor: 'Liquidator <-> Claimant',
    action:
      'Respond promptly to any deficiency memo, check the Liquidator’s admitted claims list, and note statutory appeal/objection deadlines if a claim is disallowed or reduced. Do not assume full or fast recovery.',
    officialUrl: 'https://www.indiacode.nic.in',
  }),
]);

export const RECORD_PRESERVATION_GUIDELINES = Object.freeze([
  Object.freeze({
    id: 'rec-deposit-instruments',
    documentType: 'Original FD / RD / Term Deposit Receipts & Passbooks',
    preservationRule:
      'Keep physical originals in protective sleeves; submit self-attested photocopies with claims unless physical verification is ordered—and obtain a signed, stamped Liquidator inspection/custody receipt if originals are ever tendered.',
    priority: 'mandatory',
  }),
  Object.freeze({
    id: 'rec-payment-trail',
    documentType: 'Cheque Counterfoils, Bank Statement Debit Entries, or UTR / Cash Receipts',
    preservationRule:
      'Preserve proof that money actually entered the society’s account (critical when society ledgers are incomplete or disputed during liquidation audit).',
    priority: 'mandatory',
  }),
  Object.freeze({
    id: 'rec-share-vs-deposit',
    documentType: 'Membership Application, Share Certificate & Ledger Extracts',
    preservationRule:
      'Preserve share certificates separately from deposit certificates; equity share capital is distinct from creditor deposits in liquidation priority.',
    priority: 'recommended',
  }),
  Object.freeze({
    id: 'rec-notices-and-dispatch',
    documentType: 'Public Notice Clippings, Winding-Up Order Copy & Registered Post AD / Counter Receipt',
    preservationRule:
      'Archive the dated newspaper/portal notice, postal tracking/AD card, and stamped Liquidator acknowledgement slip to establish timely claim filing.',
    priority: 'mandatory',
  }),
  Object.freeze({
    id: 'rec-offline-pii',
    documentType: 'KYC Copies & Alternate Active Bank Account Proof',
    preservationRule:
      'Store Aadhaar, PAN, and bank account/IFSC details strictly offline in [FILL OFFLINE] folders or sealed submission packets—never upload raw PII into local notes or public trackers.',
    priority: 'mandatory',
  }),
]);

export const CLAIM_CATEGORY_GUIDANCE = Object.freeze([
  Object.freeze({
    category: CLAIM_CATEGORIES.DEPOSITOR_PRINCIPAL_AND_INTEREST,
    label: 'Member / Non-Member Deposit Claim (FD, RD, Savings, Thrift)',
    statutoryTreatment:
      'Evaluated against verified society books up to the winding-up date; subject to loan set-offs and statutory priority of liquidation expenses/secured creditors.',
    dicgcCovered: false,
    recoveryCaveat:
      'No INR 5,00,000 DICGC insurance applies to non-bank societies; payout depends strictly on asset realization and pro-rata distribution approved by the Liquidator/Registrar.',
  }),
  Object.freeze({
    category: CLAIM_CATEGORIES.MEMBER_SHARE_CAPITAL,
    label: 'Cooperative Society Member Share Capital / Equity',
    statutoryTreatment:
      'Represents ownership equity in the society, NOT a deposit. Share capital typically ranks after outside creditors and depositors during winding-up.',
    dicgcCovered: false,
    recoveryCaveat:
      'Share capital is at residual equity risk and is frequently eroded if society liabilities exceed realized assets.',
  }),
  Object.freeze({
    category: CLAIM_CATEGORIES.HOUSING_ALLOTTEE_OR_MEMBER_DUES,
    label: 'Housing Cooperative Member Contributions / Allotment Claims',
    statutoryTreatment:
      'Assessed from society allotment registers, payment receipts, and audited member ledgers under the applicable State/MSCS Cooperative Act.',
    dicgcCovered: false,
    recoveryCaveat:
      'Property/land encumbrances and statutory dues affect final settlement; check Liquidator property inventory notices.',
  }),
  Object.freeze({
    category: CLAIM_CATEGORIES.OPERATIONAL_OR_EMPLOYEE_DUES,
    label: 'Employee Wages / Statutory Dues / Operational Creditor Claims',
    statutoryTreatment:
      'Processed in the statutory order of priority set out under the governing Cooperative Societies Act and Liquidator rules.',
    dicgcCovered: false,
    recoveryCaveat:
      'Requires documented appointment/invoice records and timely proof of debt before the Liquidator.',
  }),
]);

export const BANK_VS_SOCIETY_COMPARISON_MATRIX = Object.freeze([
  Object.freeze({
    dimension: 'Governing Statutory Framework',
    cooperativeSocietyLiquidation:
      'Multi-State Co-operative Societies Act, 2002 (amended 2023) or State Cooperative Societies Act',
    bankFailureDicgc:
      'Banking Regulation Act, 1949 (Part V) + DICGC Act, 1961 + Cooperative Societies Act',
  }),
  Object.freeze({
    dimension: 'Primary Regulator & Liquidator Appointing Authority',
    cooperativeSocietyLiquidation:
      'Central Registrar (CRCS) or State Registrar of Cooperative Societies (RCS) appoints the Liquidator',
    bankFailureDicgc:
      'RBI cancels banking licence / issues Section 35A AID; RCS/CRCS appoints Liquidator who coordinates with DICGC',
  }),
  Object.freeze({
    dimension: 'Deposit Insurance (INR 5,00,000 Cap)',
    cooperativeSocietyLiquidation:
      'NOT APPLICABLE — Non-bank cooperative societies (credit societies, PACS, housing societies) have zero DICGC coverage',
    bankFailureDicgc:
      'APPLICABLE — Eligible deposits at insured UCBs/StCBs/DCCBs are covered up to INR 5,00,000 per depositor in same right & capacity',
  }),
  Object.freeze({
    dimension: 'Source of Payouts & Recovery Expectation',
    cooperativeSocietyLiquidation:
      'Strictly from realizing the society’s own assets/recoveries after liquidation expenses and statutory priority; NO guaranteed recovery',
    bankFailureDicgc:
      'Insured portion up to INR 5L paid by DICGC upon verified claim list (balances above INR 5L depend on uninsured liquidation realization)',
  }),
  Object.freeze({
    dimension: 'Where to Verify Official Notices',
    cooperativeSocietyLiquidation:
      'CRCS Portal (crcs.gov.in), State Cooperative Department / RCS portal, State Gazette, and Liquidator public notice',
    bankFailureDicgc:
      'DICGC List of Insured Banks (dicgc.org.in), RBI Press Releases (rbi.org.in), and appointed Liquidator/Administrator notice',
  }),
]);

export const CLAIMANT_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'chk-identify-society-type',
    stage: 'jurisdiction',
    label:
      'Identify society type (Multi-State vs. State Credit/PACS/Housing) and confirm competent Registrar (CRCS vs. State RCS)',
    mandatory: true,
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    id: 'chk-rule-out-bank-dicgc',
    stage: 'jurisdiction',
    label:
      'Verify on dicgc.org.in / rbi.org.in whether entity is a non-bank society (no DICGC cover) or a licensed cooperative bank',
    mandatory: true,
    officialUrl: 'https://www.dicgc.org.in',
  }),
  Object.freeze({
    id: 'chk-verify-winding-up-notice',
    stage: 'notice',
    label:
      'Verify official winding-up order number, Liquidator appointment, office address, and claim cut-off date on official portal/Gazette',
    mandatory: true,
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    id: 'chk-preserve-originals-and-trail',
    stage: 'records',
    label:
      'Preserve original FD/RD receipts, passbooks, and bank/UTR payment proofs; never hand over sole originals without a stamped receipt',
    mandatory: true,
    officialUrl: 'https://services.india.gov.in',
  }),
  Object.freeze({
    id: 'chk-separate-deposit-vs-share',
    stage: 'records',
    label:
      'Separate deposit principal/accrued interest from member share capital (equity) and note any outstanding society loan set-offs',
    mandatory: true,
    officialUrl: 'https://www.indiacode.nic.in',
  }),
  Object.freeze({
    id: 'chk-submit-claim-and-keep-ad',
    stage: 'submission',
    label:
      'Submit claim to the appointed Liquidator before the notice deadline and retain dated acknowledgement / Registered Post AD receipt',
    mandatory: true,
    officialUrl: 'https://crcs.gov.in',
  }),
  Object.freeze({
    id: 'chk-keep-identifiers-offline',
    stage: 'privacy',
    label:
      'Keep Aadhaar, PAN, and payout bank account/IFSC details offline in [FILL OFFLINE] paper fields only',
    mandatory: true,
    officialUrl: 'https://cooperation.gov.in',
  }),
  Object.freeze({
    id: 'chk-track-admitted-list-and-appeals',
    stage: 'tracking',
    label:
      'Log Liquidator scrutiny queries, admitted/disallowed status, and statutory appeal deadlines in local status-note tracker',
    mandatory: false,
    officialUrl: 'https://www.indiacode.nic.in',
  }),
]);

export const ESCALATION_AND_VERIFICATION_CONTACTS = Object.freeze([
  Object.freeze({
    id: 'appointed-liquidator',
    level: 1,
    authority: 'Official Liquidator Appointed by CRCS / State RCS',
    applicableTypes: [
      SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
      SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY,
      SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
      SOCIETY_TYPES.PACS_PRIMARY_AGRICULTURAL,
      SOCIETY_TYPES.HOUSING_COOPERATIVE_SOCIETY,
    ],
    contactDetails: 'Official office address & email published in the Registrar winding-up order / newspaper public notice.',
    officialUrl: 'https://crcs.gov.in',
    role: 'Primary statutory authority receiving depositor/creditor claims, verifying ledgers, publishing admitted claim lists, and distributing realized assets.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'crcs-office',
    level: 2,
    authority: 'Office of Central Registrar of Cooperative Societies (CRCS)',
    applicableTypes: [
      SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
      SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY,
      SOCIETY_TYPES.UNKNOWN,
    ],
    contactDetails: 'Ministry of Cooperation, Atal Akshay Urja Bhawan, Lodhi Road, New Delhi | Portal: https://crcs.gov.in',
    officialUrl: 'https://crcs.gov.in',
    role: 'Issues winding-up orders and appoints Liquidators for Multi-State cooperative societies under the MSCS Act, 2002.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'state-rcs-office',
    level: 2,
    authority: 'State Registrar of Cooperative Societies (RCS) / Cooperative Tribunal',
    applicableTypes: [
      SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
      SOCIETY_TYPES.PACS_PRIMARY_AGRICULTURAL,
      SOCIETY_TYPES.HOUSING_COOPERATIVE_SOCIETY,
      SOCIETY_TYPES.UNKNOWN,
    ],
    contactDetails: 'Respective State Cooperative Department / District Assistant or Deputy Registrar directory via https://services.india.gov.in',
    officialUrl: 'https://services.india.gov.in',
    role: 'Supervises Liquidators of state-registered societies and hears statutory appeals/revisions as prescribed under State Cooperative Acts.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'dicgc-rbi-boundary',
    level: 2,
    authority: 'DICGC / RBI (ONLY for Verified Insured Cooperative Banks — Not Non-Bank Societies)',
    applicableTypes: [SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT],
    contactDetails: 'DICGC: https://www.dicgc.org.in (022-2302 8230 / 8225) | RBI Press Releases: https://www.rbi.org.in',
    officialUrl: 'https://www.dicgc.org.in',
    role: 'Applicable ONLY when the institution is confirmed as an RBI-licensed, DICGC-insured cooperative bank.',
    lastVerified: '2026-12-17',
  }),
  Object.freeze({
    id: 'cpgrams-grievance',
    level: 3,
    authority: 'CPGRAMS (Administrative Delay Escalation for Central Ministries / CRCS)',
    applicableTypes: [
      SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
      SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY,
    ],
    contactDetails: 'Portal: https://pgportal.gov.in',
    officialUrl: 'https://pgportal.gov.in',
    role: 'Tracks administrative processing grievances with Central offices; does not substitute for formal claim submission or statutory appeals.',
    lastVerified: '2026-12-17',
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
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return;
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
  const refMs =
    referenceDate instanceof Date ? referenceDate.getTime() : Date.parse(String(referenceDate || ''));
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

const SOCIETY_KEYWORD_RULES = Object.freeze([
  {
    societyType: SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT,
    keywords: ['urban cooperative bank', 'ucb', 'state cooperative bank', 'dccb', 'district central cooperative bank', 'dicgc'],
  },
  {
    societyType: SOCIETY_TYPES.PACS_PRIMARY_AGRICULTURAL,
    keywords: ['pacs', 'primary agricultural credit', 'agricultural credit society', 'lamPs', 'fss'],
  },
  {
    societyType: SOCIETY_TYPES.HOUSING_COOPERATIVE_SOCIETY,
    keywords: ['housing society', 'chs', 'cooperative housing', 'apartment owners cooperative'],
  },
  {
    societyType: SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
    keywords: ['multi-state credit', 'multi state credit', 'mscs', 'crcs', 'multi-state thrift'],
  },
  {
    societyType: SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY,
    keywords: ['multi-state', 'multi state', 'national cooperative'],
  },
  {
    societyType: SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY,
    keywords: ['credit society', 'thrift society', 'urban credit', 'salary earners', 'employees credit', 'souharda'],
  },
]);

/**
 * Acceptance Criterion 1:
 * Identifies society type, competent Registrar (CRCS vs. State RCS), and Liquidator
 * appointing authority while keeping society liquidation distinct from bank failure / DICGC.
 */
export function identifySocietyAndCompetentAuthority(options = {}) {
  assertNoProhibitedPiiKeys(options);

  const {
    societyName = '',
    societyType = null,
    multiStateOperation = null,
    stateCode = '',
    hasRbiBankingLicence = false,
    listedOnDicgc = false,
    queryText = '',
  } = options;

  const safeSocietyName =
    redactSensitiveText(String(societyName || '').trim()).slice(0, 140) || '[COOPERATIVE SOCIETY NAME]';
  const safeStateCode = redactSensitiveText(String(stateCode || '').trim().toUpperCase()).slice(0, 24) || null;
  const combinedText = `${safeSocietyName} ${String(queryText || '')}`.toLowerCase();

  if (societyType && !Object.values(SOCIETY_TYPES).includes(societyType)) {
    throw new Error(`Unsupported societyType: ${societyType}`);
  }

  let resolvedType = societyType || null;
  if (!resolvedType) {
    if (hasRbiBankingLicence && listedOnDicgc) {
      resolvedType = SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT;
    } else if (multiStateOperation === true) {
      resolvedType = combinedText.includes('housing') || combinedText.includes('agro') || combinedText.includes('dairy')
        ? SOCIETY_TYPES.MULTI_STATE_NON_CREDIT_SOCIETY
        : SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY;
    } else {
      for (const rule of SOCIETY_KEYWORD_RULES) {
        if (rule.keywords.some((kw) => combinedText.includes(kw.toLowerCase()))) {
          resolvedType = rule.societyType;
          break;
        }
      }
      if (!resolvedType && multiStateOperation === false) {
        resolvedType = SOCIETY_TYPES.STATE_CREDIT_OR_THRIFT_SOCIETY;
      }
    }
  }

  if (!resolvedType) {
    resolvedType = SOCIETY_TYPES.UNKNOWN;
  }

  const authorityProfile =
    COMPETENT_AUTHORITY_PROFILES.find((p) => p.societyType === resolvedType) ||
    COMPETENT_AUTHORITY_PROFILES[COMPETENT_AUTHORITY_PROFILES.length - 1];

  const isBankFailureRegime = resolvedType === SOCIETY_TYPES.COOPERATIVE_BANK_DICGC_DISTINCT;
  const applicableContacts = ESCALATION_AND_VERIFICATION_CONTACTS.filter((c) =>
    c.applicableTypes.includes(resolvedType)
  );

  return {
    societyName: safeSocietyName,
    stateCode: safeStateCode,
    societyType: resolvedType,
    authorityProfile,
    isBankFailureRegime,
    dicgcDepositInsuranceApplicable: isBankFailureRegime,
    distinctionAlert: isBankFailureRegime
      ? 'This profile indicates an RBI-licensed cooperative bank, which follows the separate Banking Regulation + DICGC deposit insurance path (not ordinary non-bank society liquidation).'
      : BANK_INSURANCE_DISTINCTION_NOTICE,
    verificationSteps: [
      {
        step: 1,
        action: 'Check the society registration certificate & bye-laws for CRCS (Multi-State) vs. State RCS registration.',
        officialUrl: authorityProfile.officialPortalUrl,
      },
      {
        step: 2,
        action: 'Confirm the winding-up order number and appointed Liquidator on the competent Registrar portal or State Gazette.',
        officialUrl: authorityProfile.officialPortalUrl,
      },
      {
        step: 3,
        action: 'Cross-check dicgc.org.in and rbi.org.in to ensure non-bank society claims are not misdirected to DICGC/RBI.',
        officialUrl: 'https://www.dicgc.org.in',
      },
    ],
    applicableContacts,
    disclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Acceptance Criterion 2:
 * Explains claim submission phases, official public notice verification, record
 * preservation guidelines, and distinction from bank deposit insurance.
 */
export function buildClaimAndNoticeGuidance({
  societyType = SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY,
  claimCategory = CLAIM_CATEGORIES.DEPOSITOR_PRINCIPAL_AND_INTEREST,
  hasOfficialNoticeCopy = false,
  withinClaimCutoff = true,
} = {}) {
  if (!Object.values(SOCIETY_TYPES).includes(societyType)) {
    throw new Error(`Unsupported societyType: ${societyType}`);
  }
  if (!Object.values(CLAIM_CATEGORIES).includes(claimCategory)) {
    throw new Error(`Unsupported claimCategory: ${claimCategory}`);
  }

  const authorityProfile =
    COMPETENT_AUTHORITY_PROFILES.find((p) => p.societyType === societyType) ||
    COMPETENT_AUTHORITY_PROFILES[COMPETENT_AUTHORITY_PROFILES.length - 1];
  const categoryGuidance =
    CLAIM_CATEGORY_GUIDANCE.find((c) => c.category === claimCategory) || CLAIM_CATEGORY_GUIDANCE[0];

  const timingWarnings = [];
  if (!hasOfficialNoticeCopy) {
    timingWarnings.push(
      'Obtain and verify the official Registrar winding-up order / public notice copy before sending any personal records or deposits.'
    );
  }
  if (!withinClaimCutoff) {
    timingWarnings.push(
      'If the public notice claim cut-off date has passed, verify whether the Liquidator or Registrar permits belated claim applications with delay-condonation reasons under the governing Act—recovery remains subject to realized undistributed assets.'
    );
  }
  if (claimCategory === CLAIM_CATEGORIES.MEMBER_SHARE_CAPITAL) {
    timingWarnings.push(
      'Member share capital is equity rather than a deposit liability; separate it clearly from FD/RD/savings deposit claims.'
    );
  }

  return {
    societyType,
    authorityProfile,
    claimCategory,
    categoryGuidance,
    publicNoticeVerificationChecks: PUBLIC_NOTICE_VERIFICATION_CHECKS,
    claimSubmissionPhases: CLAIM_SUBMISSION_PHASES,
    recordPreservationGuidelines: RECORD_PRESERVATION_GUIDELINES,
    bankVsSocietyComparison: BANK_VS_SOCIETY_COMPARISON_MATRIX,
    timingWarnings,
    officialSources: OFFICIAL_SOURCES,
    bankInsuranceDistinctionNotice: BANK_INSURANCE_DISTINCTION_NOTICE,
    nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
  };
}

/**
 * Returns the claimant checklist items, optionally filtered by stage.
 */
export function getClaimantChecklist(stage = null) {
  const items = stage
    ? CLAIMANT_CHECKLIST_ITEMS.filter((item) => item.stage === stage)
    : CLAIMANT_CHECKLIST_ITEMS;
  return items.map((item) => ({ ...item, completed: false }));
}

function summarizeChecklistProgress(items = []) {
  const totalCount = items.length;
  const completedCount = items.filter((item) => Boolean(item.completed)).length;
  const mandatoryRemaining = items.filter((item) => item.mandatory && !item.completed).length;
  return {
    totalCount,
    completedCount,
    mandatoryRemaining,
  };
}

function validateSafeTextField(value, fieldName, maxLength = MAX_NOTES_LENGTH) {
  const trimmed = String(value ?? '').trim().slice(0, maxLength);
  if (containsSensitivePII(trimmed)) {
    throw new Error(
      `${fieldName} appears to contain Aadhaar, PAN, IFSC, phone, email, or account numbers. Keep personal identifiers offline.`
    );
  }
  return redactSensitiveText(trimmed);
}

/**
 * Acceptance Criterion 3:
 * Creates and persists a local-only claimant checklist and status-note tracker.
 * Rejects prohibited PII keys and blocks/redacts sensitive identifiers in notes.
 */
export function createLocalClaimantTracker(options = {}, customStorage = null) {
  assertNoProhibitedPiiKeys(options);

  const societyType = options.societyType || SOCIETY_TYPES.MULTI_STATE_CREDIT_SOCIETY;
  if (!Object.values(SOCIETY_TYPES).includes(societyType)) {
    throw new Error(`Unsupported societyType: ${societyType}`);
  }

  const currentStatus = options.currentStatus || CLAIM_TRACKER_STATUSES.PREPARING_RECORDS;
  if (!Object.values(CLAIM_TRACKER_STATUSES).includes(currentStatus)) {
    throw new Error(`Unsupported currentStatus: ${currentStatus}`);
  }

  const societyLabel = validateSafeTextField(options.societyLabel || '', 'societyLabel', 140) || '[SOCIETY NAME]';
  const initialNote = validateSafeTextField(options.initialNote || '', 'initialNote', MAX_NOTES_LENGTH);
  const officialRefNumber = validateSafeTextField(options.officialRefNumber || '', 'officialRefNumber', 80);

  const nowIso = new Date().toISOString();
  const items = getClaimantChecklist(options.stage || null);
  const statusNotes = [];

  if (initialNote || officialRefNumber) {
    statusNotes.push({
      id: `note-1`,
      status: currentStatus,
      noteText: initialNote || 'Tracker initialized.',
      officialRefNumber: officialRefNumber || null,
      noticeDate: options.noticeDate ? String(options.noticeDate).slice(0, 20) : null,
      followUpDate: options.followUpDate ? String(options.followUpDate).slice(0, 20) : null,
      createdAt: nowIso,
    });
  }

  const tracker = {
    issueNumber: ISSUE_3375_METADATA.issueNumber,
    societyType,
    societyLabel,
    currentStatus,
    localOnly: true,
    items,
    progress: summarizeChecklistProgress(items),
    statusNotes,
    updatedAt: nowIso,
  };

  const storage = getStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(tracker));
  }
  return tracker;
}

/**
 * Reads a saved local-only claimant checklist and status-note tracker from storage.
 */
export function readSavedClaimantTracker(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage) return null;
  const raw = storage.getItem(LOCAL_TRACKER_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Updates completion state of a checklist item in the saved local tracker.
 */
export function toggleClaimantChecklistItem(itemId, completed = true, customStorage = null) {
  const tracker = readSavedClaimantTracker(customStorage);
  if (!tracker || !Array.isArray(tracker.items)) {
    throw new Error('No saved claimant tracker found. Initialize a tracker first.');
  }

  const idx = tracker.items.findIndex((item) => item.id === itemId);
  if (idx === -1) {
    throw new Error(`Unknown checklist item id: ${itemId}`);
  }

  const updatedItems = tracker.items.map((item, i) =>
    i === idx ? { ...item, completed: Boolean(completed) } : item
  );

  const updatedTracker = {
    ...tracker,
    items: updatedItems,
    progress: summarizeChecklistProgress(updatedItems),
    updatedAt: new Date().toISOString(),
  };

  const storage = getStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updatedTracker));
  }
  return updatedTracker;
}

/**
 * Appends a privacy-checked status-note entry to the saved local claimant tracker.
 */
export function addClaimantStatusNote(entry = {}, customStorage = null) {
  assertNoProhibitedPiiKeys(entry);

  const tracker = readSavedClaimantTracker(customStorage);
  if (!tracker) {
    throw new Error('No saved claimant tracker found. Initialize a tracker first.');
  }

  const status = entry.status || tracker.currentStatus || CLAIM_TRACKER_STATUSES.PREPARING_RECORDS;
  if (!Object.values(CLAIM_TRACKER_STATUSES).includes(status)) {
    throw new Error(`Unsupported status: ${status}`);
  }

  const noteText = validateSafeTextField(entry.noteText || '', 'noteText', MAX_NOTES_LENGTH);
  if (!noteText) {
    throw new Error('noteText is required when adding a status note.');
  }
  const officialRefNumber = validateSafeTextField(entry.officialRefNumber || '', 'officialRefNumber', 80);

  const existingNotes = Array.isArray(tracker.statusNotes) ? tracker.statusNotes : [];
  if (existingNotes.length >= MAX_STATUS_NOTES) {
    throw new Error(`Maximum of ${MAX_STATUS_NOTES} status notes reached.`);
  }

  const nowIso = new Date().toISOString();
  const nextNote = {
    id: `note-${existingNotes.length + 1}`,
    status,
    noteText,
    officialRefNumber: officialRefNumber || null,
    noticeDate: entry.noticeDate ? String(entry.noticeDate).slice(0, 20) : null,
    followUpDate: entry.followUpDate ? String(entry.followUpDate).slice(0, 20) : null,
    createdAt: nowIso,
  };

  const updatedTracker = {
    ...tracker,
    currentStatus: status,
    statusNotes: [...existingNotes, nextNote],
    updatedAt: nowIso,
  };

  const storage = getStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_TRACKER_STORAGE_KEY, JSON.stringify(updatedTracker));
  }
  return updatedTracker;
}

/**
 * Clears any saved local-only claimant tracker from browser storage.
 */
export function clearSavedClaimantTracker(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage || typeof storage.removeItem !== 'function') return false;
  storage.removeItem(LOCAL_TRACKER_STORAGE_KEY);
  return true;
}

/**
 * Builds an XSS-safe printable HTML summary of the claimant checklist,
 * status-note timeline, official sources, and statutory disclaimers.
 */
export function buildPrintableClaimantSummaryHtml(tracker = {}) {
  const safeSocietyLabel = escapeHtml(redactSensitiveText(tracker?.societyLabel || '[SOCIETY NAME]'));
  const safeSocietyType = escapeHtml(tracker?.societyType || SOCIETY_TYPES.UNKNOWN);
  const safeStatus = escapeHtml(tracker?.currentStatus || CLAIM_TRACKER_STATUSES.PREPARING_RECORDS);

  const items =
    Array.isArray(tracker?.items) && tracker.items.length > 0 ? tracker.items : getClaimantChecklist();
  const itemsHtml = items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong>${item.mandatory ? ' (Mandatory)' : ''} — ${escapeHtml(item.officialUrl || 'https://crcs.gov.in')}</li>`
    )
    .join('\n');

  const notes = Array.isArray(tracker?.statusNotes) ? tracker.statusNotes : [];
  const notesHtml =
    notes.length > 0
      ? notes
          .map(
            (n) =>
              `<li><strong>${escapeHtml(n.status)}</strong> (${escapeHtml(n.createdAt || '')})${n.officialRefNumber ? ` [Ref: ${escapeHtml(redactSensitiveText(n.officialRefNumber))}]` : ''}: ${escapeHtml(redactSensitiveText(n.noteText))}</li>`
          )
          .join('\n')
      : '<li>No status notes logged yet.</li>';

  const sourcesHtml = OFFICIAL_SOURCES.map(
    (s) => `<li><strong>${escapeHtml(s.name)}</strong>: ${escapeHtml(s.officialUrl)}</li>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Cooperative Society Liquidation &amp; Depositor Claim Checklist</title>
</head>
<body>
  <h1>Cooperative Society Liquidation &amp; Depositor Claim Navigator</h1>
  <p><strong>Society:</strong> ${safeSocietyLabel} | <strong>Type:</strong> ${safeSocietyType} | <strong>Status:</strong> ${safeStatus}</p>
  <p><strong>Member / Deposit Folio Ref:</strong> [FILL OFFLINE] | <strong>Alternate Payout Bank/IFSC:</strong> [FILL OFFLINE]</p>
  <p>${escapeHtml(PRIVACY_NOTICE)}</p>
  <p>${escapeHtml(BANK_INSURANCE_DISTINCTION_NOTICE)}</p>
  <p>${escapeHtml(NON_GUARANTEE_DISCLAIMER)}</p>
  <h2>Claimant Preparation &amp; Verification Checklist</h2>
  <ul>${itemsHtml}</ul>
  <h2>Status-Note Tracker</h2>
  <ul>${notesHtml}</ul>
  <h2>Official Sources</h2>
  <ul>${sourcesHtml}</ul>
</body>
</html>`;
}

/**
 * Returns the complete Issue #3375 overview including official sources,
 * freshness checks, society routing profiles, notice & claim guidance,
 * bank-insurance distinction matrix, and default claimant checklist.
 */
export function getLiquidationNavigatorOverview({ referenceDate = new Date() } = {}) {
  const sourceFreshness = OFFICIAL_SOURCES.map((source) => ({
    id: source.id,
    name: source.name,
    officialUrl: source.officialUrl,
    lastVerified: source.lastVerified,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3375_METADATA,
    privacyNotice: PRIVACY_NOTICE,
    nonGuaranteeDisclaimer: NON_GUARANTEE_DISCLAIMER,
    bankInsuranceDistinctionNotice: BANK_INSURANCE_DISTINCTION_NOTICE,
    ruleVersions: RULE_VERSIONS,
    officialSources: OFFICIAL_SOURCES,
    sourceFreshness,
    competentAuthorityProfiles: COMPETENT_AUTHORITY_PROFILES,
    publicNoticeVerificationChecks: PUBLIC_NOTICE_VERIFICATION_CHECKS,
    claimSubmissionPhases: CLAIM_SUBMISSION_PHASES,
    recordPreservationGuidelines: RECORD_PRESERVATION_GUIDELINES,
    claimCategoryGuidance: CLAIM_CATEGORY_GUIDANCE,
    bankVsSocietyComparisonMatrix: BANK_VS_SOCIETY_COMPARISON_MATRIX,
    claimTrackerStatuses: CLAIM_TRACKER_STATUSES,
    claimantChecklist: getClaimantChecklist(),
    escalationContacts: ESCALATION_AND_VERIFICATION_CONTACTS,
  };
}
