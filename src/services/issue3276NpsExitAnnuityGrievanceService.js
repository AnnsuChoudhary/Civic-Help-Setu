/**
 * issue3276NpsExitAnnuityGrievanceService.js
 *
 * Issue #3276: National Pension System (NPS) Exit, Annuity and Grievance Route Guide.
 *
 * Guided reference for NPS Tier-I / Tier-II subscribers approaching:
 * 1. Normal Exit (superannuation / age 60 and deferment up to age 85)
 * 2. Premature Exit (voluntary exit before age 60 / superannuation)
 * 3. Partial Withdrawal (active Tier-I milestone liquidity up to 25% of own contributions)
 * 4. Death Claim (nominee / legal-heir settlement on subscriber demise)
 * 5. Annuity Purchase & Rejected Transaction Grievance Escalation
 *
 * Explicitly separated from EPF/EPS (EPFO) and general/state social-security
 * pensions (e.g., UP SSPY Old-Age/Widow/Divyangjan, OPS/Civil Pension).
 * Every threshold and condition includes its governing ruleVersion and effectiveDate.
 * Never collects or stores PRAN, Aadhaar, PAN, bank account numbers, IFSC,
 * phone numbers, emails, OTPs, or passwords.
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3276_METADATA = Object.freeze({
  issueNumber: 3276,
  title: 'National Pension System Exit, Annuity and Grievance Route Guide',
  domain: 'national-pension-system',
  regulator: 'Pension Fund Regulatory and Development Authority (PFRDA)',
  lastVerified: '2026-12-16',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  coversEpfOrGeneralPension: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const LOCAL_READINESS_STORAGE_KEY = 'civic_nps_exit_readiness_checklist_v1';
export const MAX_NOTES_LENGTH = 1500;

export const PRIVACY_AND_SCOPE_NOTICE =
  'Privacy & scope notice: Never enter your 12-digit PRAN, Aadhaar, PAN, bank account/IFSC, phone number, email, password, or OTP. Keep personal identifiers in [FILL OFFLINE] paper fields only. This guide covers PFRDA-regulated NPS only — not EPF/EPS (EPFO) or general/state social-security pensions.';

export const NPS_SECTORS = Object.freeze({
  NON_GOVERNMENT: 'non_government',
  GOVERNMENT: 'government',
});

export const NPS_ROUTE_TYPES = Object.freeze({
  NORMAL_EXIT: 'normal_exit',
  PREMATURE_EXIT: 'premature_exit',
  PARTIAL_WITHDRAWAL: 'partial_withdrawal',
  DEATH_CLAIM: 'death_claim',
});

export const QUERY_SCOPE_CATEGORIES = Object.freeze({
  NPS_ELIGIBLE: 'nps_eligible',
  EPF_EPFO_OUT_OF_SCOPE: 'epf_epfo_out_of_scope',
  GENERAL_PENSION_OUT_OF_SCOPE: 'general_pension_out_of_scope',
  MIXED_PENSION_QUERY: 'mixed_pension_query',
  UNKNOWN: 'unknown',
});

/**
 * Rule versions governing NPS thresholds and conditions.
 */
export const RULE_VERSIONS = Object.freeze({
  PFRDA_EXITS_2015: Object.freeze({
    ruleVersion: 'PFRDA Exits & Withdrawals Regulations, 2015 (Principal)',
    effectiveDate: '2015-05-11',
    regulationRef: 'Gazette G.S.R. 394(E) — PFRDA (Exits and Withdrawals under the NPS) Regulations, 2015',
    officialUrl: 'https://www.pfrda.org.in',
  }),
  PFRDA_GRIEVANCE_2015: Object.freeze({
    ruleVersion: 'PFRDA Redressal of Subscriber Grievance Regulations, 2015',
    effectiveDate: '2015-01-29',
    regulationRef: 'PFRDA (Redressal of Subscriber Grievance) Regulations, 2015',
    officialUrl: 'https://www.pfrda.org.in',
  }),
  PFRDA_PARTIAL_MC_2024: Object.freeze({
    ruleVersion: 'PFRDA Partial Withdrawal Master Circular, 2024',
    effectiveDate: '2024-02-01',
    regulationRef: 'PFRDA/2024/03/SUP-CRA/01 (issued 2024-01-12, effective 2024-02-01)',
    officialUrl: 'https://npstrust.org.in',
  }),
  PFRDA_EXITS_AMENDMENT_2025: Object.freeze({
    ruleVersion: 'PFRDA Exits & Withdrawals (Amendment) Regulations, 2025',
    effectiveDate: '2025-12-16',
    regulationRef: 'F. No. PFRDA/16/14/06/0009/2018-REG-EXIT (Gazette 2025-12-16; PIB 2025-12-19)',
    officialUrl: 'https://www.pfrda.org.in',
  }),
});

/**
 * Thresholds and conditions with explicit rule version and effective date.
 */
export const NPS_THRESHOLDS = Object.freeze({
  NORMAL_EXIT_NON_GOVT_FULL_LUMPSUM: Object.freeze({
    id: 'normal_exit_non_govt_full_lumpsum',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Non-Government Normal Exit — 100% Lump-Sum Small-Corpus Threshold',
    thresholdValue: 'Corpus <= INR 8,00,000',
    maxCorpusInr: 800000,
    lumpSumMaxPercent: 100,
    annuityMinPercent: 0,
    condition:
      'All Citizen & Corporate subscribers exiting at age 60/superannuation with total corpus up to INR 8 lakh may withdraw 100% as lump sum (annuity optional).',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  NORMAL_EXIT_NON_GOVT_GRADED_SLAB: Object.freeze({
    id: 'normal_exit_non_govt_graded_slab',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Non-Government Normal Exit — Graded Mid-Corpus Slab',
    thresholdValue: 'INR 8,00,000 < Corpus <= INR 12,00,000',
    minCorpusInr: 800001,
    maxCorpusInr: 1200000,
    lumpSumCapInr: 600000,
    condition:
      'For corpus above INR 8 lakh and up to INR 12 lakh, up to INR 6 lakh may be taken as lump sum and the balance directed via Systematic Unit Redemption (SUR) or annuity.',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  NORMAL_EXIT_NON_GOVT_80_20: Object.freeze({
    id: 'normal_exit_non_govt_80_20',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Non-Government Normal Exit — 80:20 Lump-Sum / Annuity Split',
    thresholdValue: 'Corpus > INR 12,00,000',
    minCorpusInr: 1200001,
    lumpSumMaxPercent: 80,
    annuityMinPercent: 20,
    condition:
      'For corpus above INR 12 lakh, non-government subscribers may take up to 80% as lump sum (or SLW/SUR) and must allocate at least 20% to an annuity.',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  NORMAL_EXIT_GOVT_FULL_LUMPSUM: Object.freeze({
    id: 'normal_exit_govt_full_lumpsum',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: NPS_SECTORS.GOVERNMENT,
    label: 'Government Sector Normal Exit — 100% Lump-Sum Small-Corpus Threshold',
    thresholdValue: 'Corpus <= INR 5,00,000',
    maxCorpusInr: 500000,
    lumpSumMaxPercent: 100,
    annuityMinPercent: 0,
    condition:
      'Central/State Government subscribers on superannuation with total corpus up to INR 5 lakh may opt for 100% lump-sum withdrawal.',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  NORMAL_EXIT_GOVT_60_40: Object.freeze({
    id: 'normal_exit_govt_60_40',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: NPS_SECTORS.GOVERNMENT,
    label: 'Government Sector Normal Exit — 60:40 Lump-Sum / Annuity Split',
    thresholdValue: 'Corpus > INR 5,00,000',
    minCorpusInr: 500001,
    lumpSumMaxPercent: 60,
    annuityMinPercent: 40,
    condition:
      'Government subscribers with corpus above INR 5 lakh may withdraw up to 60% as lump sum (or SLW) and must purchase an annuity with at least 40%.',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  DEFERMENT_MAX_AGE: Object.freeze({
    id: 'deferment_max_age',
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    sector: 'all',
    label: 'Maximum Deferment Age for Exit / Annuity / SUR',
    thresholdValue: 'Up to Age 85',
    maxAgeYears: 85,
    condition:
      'Subscribers may defer lump-sum withdrawal and/or annuity purchase up to age 85 (expanded from age 75).',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  PREMATURE_EXIT_NON_GOVT_SMALL_CORPUS: Object.freeze({
    id: 'premature_exit_non_govt_small_corpus',
    routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Non-Government Premature Exit — Small-Corpus Full Lump-Sum',
    thresholdValue: 'Corpus <= INR 5,00,000 (5-year All-Citizen lock-in removed)',
    maxCorpusInr: 500000,
    lumpSumMaxPercent: 100,
    annuityMinPercent: 0,
    minTenureYears: 0,
    condition:
      'Non-government subscribers opting for voluntary premature exit with corpus up to INR 5 lakh may withdraw 100% lump sum; the prior 5-year All-Citizen lock-in was removed.',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  PREMATURE_EXIT_NON_GOVT_20_80: Object.freeze({
    id: 'premature_exit_non_govt_20_80',
    routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Non-Government Premature Exit — 20:80 Lump-Sum / Annuity Split',
    thresholdValue: 'Corpus > INR 5,00,000',
    minCorpusInr: 500001,
    lumpSumMaxPercent: 20,
    annuityMinPercent: 80,
    condition:
      'For premature exit before age 60 with corpus above INR 5 lakh, at least 80% must go toward annuity purchase and up to 20% may be withdrawn as lump sum.',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  PREMATURE_EXIT_GOVT_SMALL_CORPUS: Object.freeze({
    id: 'premature_exit_govt_small_corpus',
    routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
    sector: NPS_SECTORS.GOVERNMENT,
    label: 'Government Sector Premature Exit — Small-Corpus Threshold',
    thresholdValue: 'Corpus <= INR 2,50,000',
    maxCorpusInr: 250000,
    lumpSumMaxPercent: 100,
    annuityMinPercent: 0,
    condition:
      'Government subscribers taking voluntary/premature exit with corpus up to INR 2.5 lakh may withdraw 100% lump sum.',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  PREMATURE_EXIT_GOVT_20_80: Object.freeze({
    id: 'premature_exit_govt_20_80',
    routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
    sector: NPS_SECTORS.GOVERNMENT,
    label: 'Government Sector Premature Exit — 20:80 Lump-Sum / Annuity Split',
    thresholdValue: 'Corpus > INR 2,50,000',
    minCorpusInr: 250001,
    lumpSumMaxPercent: 20,
    annuityMinPercent: 80,
    condition:
      'Government subscribers taking premature exit with corpus above INR 2.5 lakh must allocate at least 80% to annuity and up to 20% lump sum.',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  PARTIAL_WITHDRAWAL_MIN_TENURE: Object.freeze({
    id: 'partial_withdrawal_min_tenure',
    routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
    sector: 'all',
    label: 'Partial Withdrawal — Minimum NPS Tenure',
    thresholdValue: '>= 3 years from date of joining',
    minTenureYears: 3,
    condition:
      'Subscriber must have completed at least 3 years in NPS from the date of joining before requesting a Tier-I partial withdrawal.',
    ...RULE_VERSIONS.PFRDA_PARTIAL_MC_2024,
  }),
  PARTIAL_WITHDRAWAL_25_PCT_CAP: Object.freeze({
    id: 'partial_withdrawal_25_pct_cap',
    routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
    sector: 'all',
    label: 'Partial Withdrawal — 25% Own-Contribution Cap',
    thresholdValue: 'Up to 25% of subscriber own contributions (excludes employer share & returns)',
    maxOwnContributionPercent: 25,
    condition:
      'Non-refundable withdrawal capped at 25% of the subscriber’s own contributions only, excluding employer contributions and investment growth.',
    ...RULE_VERSIONS.PFRDA_PARTIAL_MC_2024,
  }),
  PARTIAL_WITHDRAWAL_FREQUENCY_2024: Object.freeze({
    id: 'partial_withdrawal_frequency_2024',
    routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
    sector: 'all',
    label: 'Partial Withdrawal — Earlier Lifetime Limit (2024 Master Circular)',
    thresholdValue: 'Max 3 partial withdrawals (superseded by 2025 amendment for up to 4 pre-60)',
    maxCount: 3,
    condition:
      'Under the Jan 2024 Master Circular, subscribers were capped at 3 lifetime partial withdrawals for specified milestones.',
    ...RULE_VERSIONS.PFRDA_PARTIAL_MC_2024,
  }),
  PARTIAL_WITHDRAWAL_FREQUENCY_2025: Object.freeze({
    id: 'partial_withdrawal_frequency_2025',
    routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
    sector: 'all',
    label: 'Partial Withdrawal — Enhanced Frequency & Gap Rule',
    thresholdValue: 'Up to 4 times before age 60 (4-year gap); 3-year gap post-60',
    maxCountBefore60: 4,
    minGapBefore60Years: 4,
    minGapAfter60Years: 3,
    condition:
      'Subscribers may make up to 4 partial withdrawals before age 60 with a minimum 4-year gap between withdrawals (3-year gap for post-60 withdrawals).',
    ...RULE_VERSIONS.PFRDA_EXITS_AMENDMENT_2025,
  }),
  DEATH_CLAIM_NON_GOVT_FULL_SETTLEMENT: Object.freeze({
    id: 'death_claim_non_govt_full_settlement',
    routeType: NPS_ROUTE_TYPES.DEATH_CLAIM,
    sector: NPS_SECTORS.NON_GOVERNMENT,
    label: 'Death Claim (Non-Government) — 100% Nominee / Legal-Heir Settlement',
    thresholdValue: '100% Lump Sum to Nominee / Legal Heir (Annuity optional)',
    lumpSumMaxPercent: 100,
    annuityMinPercent: 0,
    condition:
      'On demise of a non-government subscriber, 100% of accumulated pension wealth is payable to registered nominee(s) or legal heir(s) (who may also opt for annuity).',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  DEATH_CLAIM_GOVT_SECTOR_RULE: Object.freeze({
    id: 'death_claim_govt_sector_rule',
    routeType: NPS_ROUTE_TYPES.DEATH_CLAIM,
    sector: NPS_SECTORS.GOVERNMENT,
    label: 'Death Claim (Government Sector) — Default Annuity / CCS Family Pension Option',
    thresholdValue: '80% default annuity if no CCS family pension opted (100% if small corpus <= INR 5L)',
    lumpSumMaxPercent: 100,
    condition:
      'If family pension under CCS/State rules is opted, Govt share/corpus adjusts as per service rules; otherwise default annuity applies for spouse/dependents unless corpus is up to INR 5 lakh.',
    ...RULE_VERSIONS.PFRDA_EXITS_2015,
  }),
  GRIEVANCE_LEVEL1_SLA: Object.freeze({
    id: 'grievance_level1_sla',
    routeType: 'grievance',
    sector: 'all',
    label: 'Intermediary / CRA Grievance Resolution Window',
    thresholdValue: '30 calendar days before Level-2 / Ombudsman escalation',
    slaDays: 30,
    condition:
      'Intermediary (POP/CRA/Nodal Office) must register offline/online complaints in CGMS/Pension Sahayak and resolve within 30 days before escalation to NPS Trust / Ombudsman.',
    ...RULE_VERSIONS.PFRDA_GRIEVANCE_2015,
  }),
});

export const PERMITTED_PARTIAL_WITHDRAWAL_PURPOSES = Object.freeze([
  'Higher education of subscriber’s children (including legally adopted children)',
  'Marriage of subscriber’s children (including legally adopted children)',
  'Purchase or construction of residential house/flat (single ownership or joint with spouse; subject to not already owning another house)',
  'Treatment of specified critical illnesses for self, spouse, children, or dependent parents',
  'Medical/incidental expenses arising from disability or incapacitation (>75%) of subscriber',
  'Skill development, re-skilling, or self-development activities (recognized institutions)',
  'Establishment of own venture or start-up by the subscriber',
]);

/**
 * Distinct exit, withdrawal, and death-claim pathways.
 */
export const NPS_PATHWAY_GUIDES = Object.freeze([
  {
    routeType: NPS_ROUTE_TYPES.NORMAL_EXIT,
    title: 'Normal Exit (Superannuation / Age 60 to 85)',
    trigger: 'Attaining age 60, superannuation under employer rules, or completing deferment up to age 85.',
    summary:
      'Separates Non-Government (up to 80% lump sum / minimum 20% annuity above INR 12L; graded INR 8L–12L slab; 100% <= INR 8L) from Government sector (60:40 split above INR 5L; 100% <= INR 5L), plus SLW/SUR and deferment up to age 85.',
    annuityRequiredAboveThreshold: true,
    taxReferenceNote:
      'Tax exemption on enhanced non-government lump-sum shares depends on concurrent Income Tax Act Section 10(12A) alignment; verify latest CRA tax computation sheet.',
    thresholdIds: [
      'normal_exit_non_govt_full_lumpsum',
      'normal_exit_non_govt_graded_slab',
      'normal_exit_non_govt_80_20',
      'normal_exit_govt_full_lumpsum',
      'normal_exit_govt_60_40',
      'deferment_max_age',
    ],
  },
  {
    routeType: NPS_ROUTE_TYPES.PREMATURE_EXIT,
    title: 'Premature Exit (Voluntary Exit Before Age 60)',
    trigger: 'Voluntary exit from Tier-I before reaching age 60 or superannuation.',
    summary:
      'Strict annuity lock unless corpus falls in the small-corpus exemption (<= INR 5L for Non-Govt under Dec 2025 amendment; <= INR 2.5L for Govt). Above small-corpus threshold, at least 80% must purchase an annuity and up to 20% is lump sum.',
    annuityRequiredAboveThreshold: true,
    taxReferenceNote:
      'Prior 5-year lock-in under All-Citizen Model removed per Dec 2025 amendment; check employer/Government service exit rules separately.',
    thresholdIds: [
      'premature_exit_non_govt_small_corpus',
      'premature_exit_non_govt_20_80',
      'premature_exit_govt_small_corpus',
      'premature_exit_govt_20_80',
    ],
  },
  {
    routeType: NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL,
    title: 'Partial Withdrawal (Active Tier-I Liquidity)',
    trigger: 'Specific permitted life milestone while keeping the NPS Tier-I account active.',
    summary:
      'Requires >= 3 years of NPS membership; capped at 25% of subscriber’s own contributions (excluding employer share and market gains); up to 4 withdrawals pre-60 with a 4-year gap (3-year gap post-60) under Dec 2025 rules.',
    annuityRequiredAboveThreshold: false,
    taxReferenceNote:
      'Non-refundable withdrawal; Tier-II NPS accounts remain freely withdrawable without Tier-I partial-withdrawal restrictions.',
    thresholdIds: [
      'partial_withdrawal_min_tenure',
      'partial_withdrawal_25_pct_cap',
      'partial_withdrawal_frequency_2024',
      'partial_withdrawal_frequency_2025',
    ],
  },
  {
    routeType: NPS_ROUTE_TYPES.DEATH_CLAIM,
    title: 'Death Claim (Exit Due to Demise of Subscriber)',
    trigger: 'Demise of the NPS subscriber while active or during deferment.',
    summary:
      'Non-Government nominees/legal heirs can claim 100% lump sum (or choose annuity). Government sector claims check whether CCS/State family pension applies before CRA settles balance or default annuity.',
    annuityRequiredAboveThreshold: false,
    taxReferenceNote:
      'If no valid nominee exists or the registered nominee predeceased the subscriber, legal heirs submit Succession Certificate / Indemnity per CRA exit norms.',
    thresholdIds: [
      'death_claim_non_govt_full_settlement',
      'death_claim_govt_sector_rule',
    ],
  },
]);

/**
 * Institutional roles (CRA, POP, PFRDA, NPS Trust, ASP) with current official links.
 */
export const INSTITUTIONAL_ROLES = Object.freeze([
  {
    id: 'pfrda',
    acronym: 'PFRDA',
    name: 'Pension Fund Regulatory and Development Authority',
    roleCategory: 'Statutory Regulator',
    officialUrl: 'https://www.pfrda.org.in',
    grievancePortalUrl: 'https://pensionsahayak.pfrda.org.in',
    ombudsmanEmail: 'ombudsman@pfrda.org.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    responsibilities: [
      'Notifies Exits & Withdrawals and Grievance Redressal Regulations under the PFRDA Act, 2013.',
      'Regulates CRAs, POPs, Pension Funds, Custodian, NPS Trust, and empaneled Annuity Service Providers (ASPs).',
      'Operates the unified Pension Sahayak grievance portal and appoints the PFRDA Ombudsman for Level-3 appeals.',
    ],
  },
  {
    id: 'cra',
    acronym: 'CRA',
    name: 'Central Recordkeeping Agency (Protean, KFintech, CAMS CRA)',
    roleCategory: 'Recordkeeping & Transaction Processing Infrastructure',
    officialUrl: 'https://www.npscra.proteantech.in',
    alternateOfficialUrls: Object.freeze([
      { name: 'Protean CRA (formerly NSDL)', url: 'https://www.npscra.proteantech.in' },
      { name: 'KFintech CRA', url: 'https://nps.kfintech.com' },
      { name: 'CAMS CRA', url: 'https://www.camsnps.com' },
    ]),
    lastVerified: '2026-12-16',
    isOfficial: true,
    responsibilities: [
      'Maintains PRAN accounts, unit balances, contribution ledger, and nominee records.',
      'Processes online/offline exit, partial withdrawal, SLW/SUR, and death-claim requests and transmits annuity funds to the selected ASP.',
      'Hosts Level-1 CGMS/CRA grievance tickets and tracks transaction rejection reasons (bank penny-drop failure, name mismatch, pending authorization).',
    ],
  },
  {
    id: 'pop',
    acronym: 'POP / Nodal Office',
    name: 'Point of Presence (Banks/Intermediaries) or Govt Nodal Office (PAO/DDO/CHO)',
    roleCategory: 'First-Mile Subscriber Interface & Authorization',
    officialUrl: 'https://npstrust.org.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    responsibilities: [
      'Performs subscriber onboarding, KYC verification, and bank/nominee detail updates.',
      'Verifies and authorizes physical or online exit, partial withdrawal, and death-claim packets (POP-SP for All Citizen/Corporate; PAO/DDO/CHO for Government/Corporate).',
      'Mandatory duty under PFRDA Grievance Regulations to log any physical/offline subscriber complaint into the digital CGMS/Pension Sahayak tracker.',
    ],
  },
  {
    id: 'nps-trust',
    acronym: 'NPS Trust',
    name: 'National Pension System Trust',
    roleCategory: 'Trustee & Level-2 Escalation Authority',
    officialUrl: 'https://npstrust.org.in',
    grievancePortalUrl: 'https://npstrust.org.in/index.php/lodge-a-grievance',
    lastVerified: '2026-12-16',
    isOfficial: true,
    responsibilities: [
      'Acts as legal custodian/trustee of NPS funds on behalf of subscribers.',
      'Publishes exit calculators, ASP lists, circular summaries, and subscriber FAQs.',
      'Handles Level-2 grievance escalation when CRA/POP/Nodal Office fails to resolve a complaint within 30 days.',
    ],
  },
  {
    id: 'asp',
    acronym: 'ASP',
    name: 'Annuity Service Provider (PFRDA-empaneled Life Insurers)',
    roleCategory: 'Annuity Issuance & Periodic Pension Payouts',
    officialUrl: 'https://npstrust.org.in',
    lastVerified: '2026-12-16',
    isOfficial: true,
    responsibilities: [
      'Receives the mandatory or chosen annuity corpus portion from the CRA upon exit.',
      'Issues the chosen annuity plan (Annuity for Life, Life with Return of Purchase Price, Joint Life with Spouse, etc.) and handles post-issuance annuity payouts.',
    ],
  },
]);

/**
 * Common annuity purchase options for subscribers entering Normal or Premature Exit.
 */
export const ANNUITY_PLAN_GUIDE = Object.freeze([
  {
    id: 'annuity_for_life',
    label: 'Annuity for Life (Without Return of Purchase Price)',
    payoutTarget: 'Subscriber only for lifetime; ceases on death.',
    typicalFeature: 'Higher monthly annuity rate compared to ROP plans; zero corpus returned to nominee.',
  },
  {
    id: 'annuity_with_rop',
    label: 'Annuity for Life with Return of Purchase Price (ROP)',
    payoutTarget: 'Subscriber for lifetime; 100% annuity purchase price returned to nominee on death.',
    typicalFeature: 'Lower monthly rate than non-ROP, preserves capital for dependents.',
  },
  {
    id: 'joint_life_spouse',
    label: 'Joint Life Annuity (Subscriber + Spouse, with/without ROP)',
    payoutTarget: 'Subscriber for lifetime, then 50% or 100% continues to surviving spouse.',
    typicalFeature: 'Mandatory default family-protection design in several Government exit cases.',
  },
  {
    id: 'slw_sur_option',
    label: 'Systematic Lump-Sum Withdrawal (SLW) / Systematic Unit Redemption (SUR)',
    payoutTarget: 'Phased payout of the non-annuity lump-sum portion (monthly/quarterly/annual).',
    typicalFeature: 'Allows remaining lump-sum units to stay invested up to age 85 under Dec 2025 rules.',
  },
]);

/**
 * Grievance escalation sequence under PFRDA (Redressal of Subscriber Grievance) Regulations, 2015.
 */
export const GRIEVANCE_ESCALATION_SEQUENCE = Object.freeze([
  {
    level: 0,
    stage: 'Transaction Triage & Evidence Freeze',
    authority: 'Subscriber / CRA Statement & Bank Record Check',
    targetTimeline: 'Before filing formal ticket',
    officialUrl: 'https://npstrust.org.in',
    ruleVersion: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.ruleVersion,
    effectiveDate: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.effectiveDate,
    actions: [
      'Identify whether the failure is contribution non-credit, bank penny-drop rejection, name/DOB mismatch, POP/PAO authorization delay, or ASP annuity issuance hold.',
      'Save masked CRA acknowledgement/transaction ID, rejection message screenshot, and bank passbook/cancelled cheque header (mask full PRAN, Aadhaar, PAN, and account number).',
    ],
  },
  {
    level: 1,
    stage: 'Level 1 — POP / Nodal Office & CRA (CGMS / Pension Sahayak)',
    authority: 'Concerned CRA (Protean / KFintech / CAMS) or POP / PAO',
    targetTimeline: 'Resolution SLA: 30 calendar days',
    officialUrl: 'https://pensionsahayak.pfrda.org.in',
    ruleVersion: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.ruleVersion,
    effectiveDate: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.effectiveDate,
    actions: [
      'Raise a grievance on Pension Sahayak (https://pensionsahayak.pfrda.org.in) or your CRA CGMS portal and record the token/acknowledgement ID.',
      'If submitting offline at a bank/POP, insist that the POP logs the complaint into the digital CGMS tracker as mandated by PFRDA.',
    ],
  },
  {
    level: 2,
    stage: 'Level 2 — National Pension System (NPS) Trust',
    authority: 'NPS Trust Grievance Redressal Cell',
    targetTimeline: 'After 30 days or unsatisfactory Level-1 closure',
    officialUrl: 'https://npstrust.org.in/index.php/lodge-a-grievance',
    ruleVersion: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.ruleVersion,
    effectiveDate: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.effectiveDate,
    actions: [
      'Escalate to NPS Trust quoting your Level-1 CGMS/Pension Sahayak token number and attaching masked proof of the rejected transaction or delay.',
      'Request written reasons if an exit/partial withdrawal/death claim was rejected on technical grounds.',
    ],
  },
  {
    level: 3,
    stage: 'Level 3 — Ombudsman Appointed by PFRDA',
    authority: 'PFRDA Ombudsman (ombudsman@pfrda.org.in)',
    targetTimeline: 'After NPS Trust review or unresolved > 30 days',
    officialUrl: 'https://www.pfrda.org.in',
    ruleVersion: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.ruleVersion,
    effectiveDate: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.effectiveDate,
    actions: [
      'File formal appeal before the PFRDA Ombudsman referencing Level-1 and Level-2 ticket numbers, timeline of events, and specific relief sought.',
      'Ensure the dispute is not already pending before a court/tribunal (sub-judice matters are excluded under Regulation 2).',
    ],
  },
  {
    level: 4,
    stage: 'Auxiliary Public Grievance Channel (Government-Sector Nodal Delays)',
    authority: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    targetTimeline: 'Parallel administrative follow-up for Government PAO/DDO delays',
    officialUrl: 'https://pgportal.gov.in',
    ruleVersion: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.ruleVersion,
    effectiveDate: RULE_VERSIONS.PFRDA_GRIEVANCE_2015.effectiveDate,
    actions: [
      'Use CPGRAMS when a Central/State Government DDO or PAO has failed to forward NPS contributions or verify superannuation exit forms.',
    ],
  },
]);

/**
 * Matrix separating NPS from EPF and general/state pension schemes.
 */
export const NPS_VS_EPF_AND_GENERAL_PENSION_MATRIX = Object.freeze([
  {
    system: 'NPS (National Pension System)',
    regulator: 'PFRDA / NPS Trust',
    identifier: '12-digit PRAN (Permanent Retirement Account Number)',
    portalUrl: 'https://www.pfrda.org.in',
    coveredByThisGuide: true,
    notes: 'Tier-I / Tier-II market-linked pension governed by PFRDA Exits & Withdrawals Regulations.',
  },
  {
    system: 'EPF / EPS-95 (Employees’ Provident Fund)',
    regulator: 'EPFO (Ministry of Labour & Employment)',
    identifier: '12-digit UAN (Universal Account Number)',
    portalUrl: 'https://www.epfindia.gov.in/',
    coveredByThisGuide: false,
    notes: 'Out of scope here (see EPF UAN KYC & Withdrawal module #3261). Uses Form 19/10C/31, not CRA/ASP/PFRDA.',
  },
  {
    system: 'General / State Social-Security & Civil Pensions (SSPY, IGNOAPS, OPS/CCS)',
    regulator: 'State Social Welfare Dept / DoPPW / Treasury',
    identifier: 'PPO Number / State Pension Registration ID',
    portalUrl: 'https://pgportal.gov.in',
    coveredByThisGuide: false,
    notes: 'Out of scope here (e.g., UP Old-Age/Widow/Divyangjan pension or Jeevan Pramaan life-certificate issues).',
  },
]);

export const DOCUMENT_READINESS_ITEMS = Object.freeze({
  core: Object.freeze([
    { id: 'doc-pran-card', label: 'Masked PRAN copy / CRA Statement of Transaction (SoT)', routes: 'all', mandatory: true },
    { id: 'doc-kyc-ovd', label: 'Self-attested OVD / Aadhaar / PAN matching CRA name & DOB', routes: 'all', mandatory: true },
    { id: 'doc-bank-proof', label: 'Cancelled cheque or bank passbook page matching penny-drop verified account', routes: 'all', mandatory: true },
    { id: 'doc-esign-otp', label: 'Aadhaar e-Sign / mobile access ready for CRA OTP (keep OTP strictly private)', routes: 'all', mandatory: true },
  ]),
  normal_exit: Object.freeze([
    { id: 'doc-normal-form', label: 'Normal Exit / Superannuation Withdrawal Form (online CRA e-Sign or physical POP/PAO form)', routes: [NPS_ROUTE_TYPES.NORMAL_EXIT], mandatory: true },
    { id: 'doc-asp-quote', label: 'Chosen Annuity Service Provider (ASP) scheme & frequency quote (if corpus requires or subscriber opts for annuity)', routes: [NPS_ROUTE_TYPES.NORMAL_EXIT], mandatory: false },
    { id: 'doc-slw-defer', label: 'SLW / SUR / Deferment election record (if deferring exit/annuity up to age 85)', routes: [NPS_ROUTE_TYPES.NORMAL_EXIT], mandatory: false },
  ]),
  premature_exit: Object.freeze([
    { id: 'doc-premature-form', label: 'Premature Exit Form via CRA / POP / Nodal Office', routes: [NPS_ROUTE_TYPES.PREMATURE_EXIT], mandatory: true },
    { id: 'doc-premature-asp', label: 'Mandatory 80% ASP annuity proposal (unless eligible for small-corpus 100% lump-sum exemption)', routes: [NPS_ROUTE_TYPES.PREMATURE_EXIT], mandatory: true },
  ]),
  partial_withdrawal: Object.freeze([
    { id: 'doc-partial-form', label: 'Tier-I Partial Withdrawal Request (Form 601-PW / CRA online self-declaration)', routes: [NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL], mandatory: true },
    { id: 'doc-partial-proof', label: 'Supporting proof of permitted purpose (admission letter, medical summary, house agreement, etc., as required)', routes: [NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL], mandatory: true },
  ]),
  death_claim: Object.freeze([
    { id: 'doc-death-cert', label: 'Original / certified Death Certificate of the NPS subscriber', routes: [NPS_ROUTE_TYPES.DEATH_CLAIM], mandatory: true },
    { id: 'doc-claimant-kyc', label: 'Nominee / Claimant KYC (ID, address, bank proof) & Claimant Withdrawal Form', routes: [NPS_ROUTE_TYPES.DEATH_CLAIM], mandatory: true },
    { id: 'doc-legal-heir', label: 'Legal-heir Succession Certificate / Indemnity Bond (only if no valid nominee or nominee predeceased)', routes: [NPS_ROUTE_TYPES.DEATH_CLAIM], mandatory: false },
  ]),
  grievance: Object.freeze([
    { id: 'doc-txn-ref', label: 'Masked CRA acknowledgement / PRAN grievance token & rejection reason screenshot', routes: ['grievance'], mandatory: true },
    { id: 'doc-bank-reject', label: 'Bank branch confirmation or penny-drop error log (if payout bounced due to IFSC/name mismatch)', routes: ['grievance'], mandatory: false },
  ]),
});

const SENSITIVE_FIELD_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-AADHAAR/PRAN]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'ifsc', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, replacement: '[REDACTED-IFSC]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
]);

const PROHIBITED_PAYLOAD_KEYS = new Set([
  'pran',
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
  'ipin',
]);

const EPF_KEYWORDS = [
  'epf',
  'epfo',
  'uan',
  'provident fund',
  'pf withdrawal',
  'form 19',
  'form 10c',
  'form 31',
  'eps 95',
  'eps-95',
];

const GENERAL_PENSION_KEYWORDS = [
  'old age pension',
  'widow pension',
  'divyang pension',
  'sspy',
  'ignoaps',
  'jeevan pramaan',
  'old pension scheme',
  'ppo number',
  'family pension state',
];

const NPS_KEYWORDS = [
  'nps',
  'national pension system',
  'pran',
  'pfrda',
  'cra',
  'protean',
  'kfintech',
  'cams cra',
  'pop',
  'annuity',
  'slw',
  'sur',
  'tier 1',
  'tier-i',
  'tier 2',
  'tier-ii',
  'pension sahayak',
  'cgms',
  'nps trust',
];

function getStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Checks whether free-form text contains Aadhaar/PRAN, PAN, IFSC, phone, email, or bank account patterns.
 */
export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_FIELD_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

/**
 * Redacts sensitive personal identifiers from text before display or local storage.
 */
export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_FIELD_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

/**
 * Evaluates freshness of an official source verification date.
 */
export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const parsed = new Date(lastVerifiedDate);
  if (Number.isNaN(parsed.getTime())) {
    return { state: 'unknown', ageDays: null, needsReview: true };
  }
  const ageDays = Math.floor((referenceDate.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) return { state: 'future-dated', ageDays, needsReview: true };
  if (ageDays <= 30) return { state: 'fresh', ageDays, needsReview: false };
  if (ageDays <= MAX_SOURCE_AGE_DAYS) return { state: 'aging', ageDays, needsReview: false };
  return { state: 'stale', ageDays, needsReview: true };
}

/**
 * Separates NPS queries from EPF (EPFO) and general/state pension queries.
 */
export function classifyPensionQuery(queryText = '') {
  const normalized = String(queryText || '').toLowerCase();
  const hasNps = NPS_KEYWORDS.some((kw) => normalized.includes(kw));
  const hasEpf = EPF_KEYWORDS.some((kw) => normalized.includes(kw));
  const hasGeneral = GENERAL_PENSION_KEYWORDS.some((kw) => normalized.includes(kw));

  if (hasNps && (hasEpf || hasGeneral)) {
    return {
      category: QUERY_SCOPE_CATEGORIES.MIXED_PENSION_QUERY,
      inNpsScope: true,
      redirectTarget: hasEpf ? 'EPFO / UAN Module (#3261)' : 'State/Central Civil Pension Guide',
      guidance:
        'Your query mixes NPS with EPF/general pension terms. Use this PFRDA guide only for your PRAN/NPS corpus; handle UAN/EPF via EPFO and state/civil pensions via SSPY/Treasury/DoPPW.',
    };
  }
  if (hasEpf) {
    return {
      category: QUERY_SCOPE_CATEGORIES.EPF_EPFO_OUT_OF_SCOPE,
      inNpsScope: false,
      redirectTarget: 'https://www.epfindia.gov.in/',
      guidance:
        'Out of NPS scope: EPF/EPS-95 (UAN, Form 19/10C/31) is regulated by EPFO, not PFRDA/CRA.',
    };
  }
  if (hasGeneral) {
    return {
      category: QUERY_SCOPE_CATEGORIES.GENERAL_PENSION_OUT_OF_SCOPE,
      inNpsScope: false,
      redirectTarget: 'https://pgportal.gov.in',
      guidance:
        'Out of NPS scope: State social-security pensions (SSPY/IGNOAPS) and Old Pension / PPO life-certificate workflows are handled by State Social Welfare / Treasury / DoPPW.',
    };
  }
  if (hasNps) {
    return {
      category: QUERY_SCOPE_CATEGORIES.NPS_ELIGIBLE,
      inNpsScope: true,
      redirectTarget: 'https://www.pfrda.org.in',
      guidance: 'Within PFRDA-regulated NPS scope.',
    };
  }
  return {
    category: QUERY_SCOPE_CATEGORIES.UNKNOWN,
    inNpsScope: false,
    redirectTarget: null,
    guidance: 'Clarify whether your account uses an NPS PRAN (PFRDA), EPF UAN (EPFO), or State/Civil PPO.',
  };
}

function resolveNormalExitThresholds(sector, corpusInr, age) {
  const matched = [];
  let lumpSumPercent = null;
  let lumpSumMaxInr = null;
  let annuityMinPercent = null;
  let modeSummary;

  if (sector === NPS_SECTORS.GOVERNMENT) {
    if (typeof corpusInr === 'number' && corpusInr <= 500000) {
      matched.push(NPS_THRESHOLDS.NORMAL_EXIT_GOVT_FULL_LUMPSUM);
      lumpSumPercent = 100;
      annuityMinPercent = 0;
      modeSummary = '100% lump sum permitted (Government small corpus <= INR 5,00,000).';
    } else {
      matched.push(NPS_THRESHOLDS.NORMAL_EXIT_GOVT_60_40);
      lumpSumPercent = 60;
      annuityMinPercent = 40;
      modeSummary = 'Up to 60% lump sum (or SLW) and minimum 40% mandatory annuity.';
    }
  } else if (typeof corpusInr === 'number' && corpusInr <= 800000) {
    matched.push(NPS_THRESHOLDS.NORMAL_EXIT_NON_GOVT_FULL_LUMPSUM);
    lumpSumPercent = 100;
    annuityMinPercent = 0;
    modeSummary = '100% lump sum permitted (Non-Government corpus <= INR 8,00,000).';
  } else if (typeof corpusInr === 'number' && corpusInr <= 1200000) {
    matched.push(NPS_THRESHOLDS.NORMAL_EXIT_NON_GOVT_GRADED_SLAB);
    lumpSumMaxInr = 600000;
    modeSummary = 'Up to INR 6,00,000 lump sum; remaining balance via SUR or annuity.';
  } else {
    matched.push(NPS_THRESHOLDS.NORMAL_EXIT_NON_GOVT_80_20);
    lumpSumPercent = 80;
    annuityMinPercent = 20;
    modeSummary = 'Up to 80% lump sum (or SLW/SUR) and minimum 20% mandatory annuity.';
  }

  matched.push(NPS_THRESHOLDS.DEFERMENT_MAX_AGE);

  return {
    lumpSumPercent,
    lumpSumMaxInr,
    annuityMinPercent,
    defermentEligible: typeof age !== 'number' || age <= 85,
    modeSummary,
    appliedThresholds: matched,
  };
}

function resolvePrematureExitThresholds(sector, corpusInr) {
  const matched = [];
  let lumpSumPercent;
  let annuityMinPercent;
  let modeSummary;

  if (sector === NPS_SECTORS.GOVERNMENT) {
    if (typeof corpusInr === 'number' && corpusInr <= 250000) {
      matched.push(NPS_THRESHOLDS.PREMATURE_EXIT_GOVT_SMALL_CORPUS);
      lumpSumPercent = 100;
      annuityMinPercent = 0;
      modeSummary = '100% lump sum permitted (Government premature exit corpus <= INR 2,50,000).';
    } else {
      matched.push(NPS_THRESHOLDS.PREMATURE_EXIT_GOVT_20_80);
      lumpSumPercent = 20;
      annuityMinPercent = 80;
      modeSummary = 'Up to 20% lump sum and minimum 80% mandatory annuity.';
    }
  } else if (typeof corpusInr === 'number' && corpusInr <= 500000) {
    matched.push(NPS_THRESHOLDS.PREMATURE_EXIT_NON_GOVT_SMALL_CORPUS);
    lumpSumPercent = 100;
    annuityMinPercent = 0;
    modeSummary = '100% lump sum permitted (Non-Government premature exit corpus <= INR 5,00,000).';
  } else {
    matched.push(NPS_THRESHOLDS.PREMATURE_EXIT_NON_GOVT_20_80);
    lumpSumPercent = 20;
    annuityMinPercent = 80;
    modeSummary = 'Up to 20% lump sum and minimum 80% mandatory annuity.';
  }

  return {
    lumpSumPercent,
    lumpSumMaxInr: null,
    annuityMinPercent,
    defermentEligible: false,
    modeSummary,
    appliedThresholds: matched,
  };
}

function resolvePartialWithdrawalThresholds({ tenureYears, priorPartialWithdrawals = 0, yearsSinceLastWithdrawal = null, age = 45 }) {
  const matched = [
    NPS_THRESHOLDS.PARTIAL_WITHDRAWAL_MIN_TENURE,
    NPS_THRESHOLDS.PARTIAL_WITHDRAWAL_25_PCT_CAP,
    NPS_THRESHOLDS.PARTIAL_WITHDRAWAL_FREQUENCY_2025,
  ];
  const blockers = [];

  if (typeof tenureYears === 'number' && tenureYears < 3) {
    blockers.push('Minimum 3 years of NPS membership from joining date not yet completed.');
  }
  if (age < 60 && priorPartialWithdrawals >= 4) {
    blockers.push('Maximum 4 partial withdrawals before age 60 already utilized.');
  }
  const requiredGap = age >= 60 ? 3 : 4;
  if (priorPartialWithdrawals > 0 && typeof yearsSinceLastWithdrawal === 'number' && yearsSinceLastWithdrawal < requiredGap) {
    blockers.push(`Minimum ${requiredGap}-year gap required since the previous partial withdrawal.`);
  }

  return {
    eligible: blockers.length === 0,
    blockers,
    lumpSumPercent: 25,
    lumpSumMaxInr: null,
    annuityMinPercent: 0,
    modeSummary:
      blockers.length === 0
        ? 'Eligible for up to 25% of subscriber’s own Tier-I contributions (non-refundable) for permitted purposes.'
        : 'Partial withdrawal currently blocked by tenure, frequency, or gap rule.',
    appliedThresholds: matched,
  };
}

/**
 * Resolves the applicable NPS exit/withdrawal/death-claim pathway along with
 * exact ruleVersion and effectiveDate metadata for every matched threshold.
 */
export function resolveNpsRouteAndThresholds({
  routeType = NPS_ROUTE_TYPES.NORMAL_EXIT,
  sector = NPS_SECTORS.NON_GOVERNMENT,
  corpusInr = null,
  tenureYears = null,
  priorPartialWithdrawals = 0,
  yearsSinceLastWithdrawal = null,
  age = 60,
  hasValidNominee = true,
} = {}) {
  const normalizedSector = sector === NPS_SECTORS.GOVERNMENT ? NPS_SECTORS.GOVERNMENT : NPS_SECTORS.NON_GOVERNMENT;
  const pathwayGuide = NPS_PATHWAY_GUIDES.find((g) => g.routeType === routeType);
  if (!pathwayGuide) {
    throw new Error(`Unsupported NPS routeType: ${routeType}`);
  }

  let resolution;
  if (routeType === NPS_ROUTE_TYPES.NORMAL_EXIT) {
    resolution = resolveNormalExitThresholds(normalizedSector, corpusInr, age);
  } else if (routeType === NPS_ROUTE_TYPES.PREMATURE_EXIT) {
    resolution = resolvePrematureExitThresholds(normalizedSector, corpusInr);
  } else if (routeType === NPS_ROUTE_TYPES.PARTIAL_WITHDRAWAL) {
    resolution = resolvePartialWithdrawalThresholds({
      tenureYears,
      priorPartialWithdrawals,
      yearsSinceLastWithdrawal,
      age,
    });
  } else {
    const deathThreshold =
      normalizedSector === NPS_SECTORS.GOVERNMENT
        ? NPS_THRESHOLDS.DEATH_CLAIM_GOVT_SECTOR_RULE
        : NPS_THRESHOLDS.DEATH_CLAIM_NON_GOVT_FULL_SETTLEMENT;
    resolution = {
      lumpSumPercent: 100,
      lumpSumMaxInr: null,
      annuityMinPercent: 0,
      defermentEligible: false,
      modeSummary: hasValidNominee
        ? 'Registered nominee submits Death Certificate + KYC to receive 100% settlement (or opt for annuity/CCS rule if Government).'
        : 'No valid living nominee: legal heir(s) must submit Succession Certificate / Indemnity per CRA death-claim checklist.',
      appliedThresholds: [deathThreshold],
    };
  }

  return {
    routeType,
    sector: normalizedSector,
    pathwayTitle: pathwayGuide.title,
    summary: pathwayGuide.summary,
    ...resolution,
    ruleVersionsApplied: resolution.appliedThresholds.map((t) => ({
      thresholdId: t.id,
      thresholdValue: t.thresholdValue,
      ruleVersion: t.ruleVersion,
      effectiveDate: t.effectiveDate,
      regulationRef: t.regulationRef,
    })),
  };
}

/**
 * Returns document-readiness checklist items for a route (plus optional grievance/rejected-txn items).
 */
export function getDocumentChecklistForRoute(routeType = NPS_ROUTE_TYPES.NORMAL_EXIT, includeGrievance = false) {
  const routeItems = DOCUMENT_READINESS_ITEMS[routeType] || [];
  const items = [...DOCUMENT_READINESS_ITEMS.core, ...routeItems];
  if (includeGrievance) {
    items.push(...DOCUMENT_READINESS_ITEMS.grievance);
  }
  return items.map((item) => ({ ...item, completed: false }));
}

/**
 * Creates a privacy-safe, local-only readiness checklist with automatic PII redaction.
 */
export function createDocumentReadinessChecklist(options = {}, customStorage = null) {
  for (const key of Object.keys(options || {})) {
    if (PROHIBITED_PAYLOAD_KEYS.has(key)) {
      throw new Error(`Prohibited sensitive field "${key}" is not accepted. Keep identifiers offline.`);
    }
  }

  const routeType = options.routeType || NPS_ROUTE_TYPES.NORMAL_EXIT;
  const includeGrievance = Boolean(options.includeGrievance);
  const rawNotes = String(options.notes || '').slice(0, MAX_NOTES_LENGTH);
  if (containsSensitivePII(rawNotes)) {
    throw new Error('Notes appear to contain Aadhaar/PRAN, PAN, IFSC, phone, email, or bank account details. Remove sensitive PII.');
  }

  const checklist = {
    issueNumber: ISSUE_3276_METADATA.issueNumber,
    routeType,
    sector: options.sector === NPS_SECTORS.GOVERNMENT ? NPS_SECTORS.GOVERNMENT : NPS_SECTORS.NON_GOVERNMENT,
    includeGrievance,
    localOnly: true,
    items: getDocumentChecklistForRoute(routeType, includeGrievance),
    notes: redactSensitiveText(rawNotes),
    updatedAt: new Date().toISOString(),
  };

  const storage = getStorage(customStorage);
  if (storage) {
    storage.setItem(LOCAL_READINESS_STORAGE_KEY, JSON.stringify(checklist));
  }
  return checklist;
}

/**
 * Reads saved local-only readiness checklist from browser storage.
 */
export function readSavedReadinessChecklist(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage) return null;
  const raw = storage.getItem(LOCAL_READINESS_STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * Builds an XSS-safe printable HTML summary of the NPS readiness checklist and grievance escalation steps.
 */
export function buildPrintableNpsReadinessHtml(checklist) {
  const safeRoute = escapeHtml(checklist?.routeType || NPS_ROUTE_TYPES.NORMAL_EXIT);
  const safeSector = escapeHtml(checklist?.sector || NPS_SECTORS.NON_GOVERNMENT);
  const safeNotes = escapeHtml(redactSensitiveText(checklist?.notes || 'None'));
  const itemsHtml = (checklist?.items || [])
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong>${item.mandatory ? ' (Mandatory)' : ''}</li>`
    )
    .join('\n');

  const grievanceHtml = GRIEVANCE_ESCALATION_SEQUENCE.map(
    (step) =>
      `<li><strong>Level ${escapeHtml(step.level)}: ${escapeHtml(step.stage)}</strong> — ${escapeHtml(step.targetTimeline)} (${escapeHtml(step.officialUrl)})</li>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>NPS Exit &amp; Grievance Readiness Checklist</title>
</head>
<body>
  <h1>NPS Exit, Annuity &amp; Grievance Readiness Checklist</h1>
  <p><strong>Route:</strong> ${safeRoute} | <strong>Sector:</strong> ${safeSector} | <strong>PRAN:</strong> [FILL OFFLINE]</p>
  <p>${escapeHtml(PRIVACY_AND_SCOPE_NOTICE)}</p>
  <h2>Document Readiness</h2>
  <ul>${itemsHtml}</ul>
  <h2>Grievance Escalation Sequence</h2>
  <ol>${grievanceHtml}</ol>
  <h2>Offline Notes</h2>
  <p>${safeNotes}</p>
</body>
</html>`;
}

/**
 * Returns complete Issue #3276 overview including pathways, CRA/POP/PFRDA roles,
 * rule versions, grievance escalation sequence, and source freshness status.
 */
export function getNpsGuideOverview({ referenceDate = new Date() } = {}) {
  const roleFreshness = INSTITUTIONAL_ROLES.map((role) => ({
    id: role.id,
    acronym: role.acronym,
    officialUrl: role.officialUrl,
    lastVerified: role.lastVerified,
    freshness: evaluateSourceFreshness(role.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3276_METADATA,
    privacyAndScopeNotice: PRIVACY_AND_SCOPE_NOTICE,
    ruleVersions: RULE_VERSIONS,
    thresholds: Object.values(NPS_THRESHOLDS),
    pathways: NPS_PATHWAY_GUIDES,
    permittedPartialWithdrawalPurposes: PERMITTED_PARTIAL_WITHDRAWAL_PURPOSES,
    institutionalRoles: INSTITUTIONAL_ROLES,
    annuityPlanGuide: ANNUITY_PLAN_GUIDE,
    grievanceEscalationSequence: GRIEVANCE_ESCALATION_SEQUENCE,
    scopeSeparationMatrix: NPS_VS_EPF_AND_GENERAL_PENSION_MATRIX,
    roleFreshness,
  };
}
