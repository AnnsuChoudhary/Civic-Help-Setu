/**
 * issue3273BankLockerAccessRightsService.js
 *
 * Issue #3273: Bank Locker Nomination, Death-Claim and Access Rights Explainer.
 *
 * Explains safe deposit locker nomination (Section 45ZE / 45ZC), survivorship
 * clauses ("Either or Survivor", "Former or Survivor", "Anyone or Survivor",
 * and "Jointly"), deceased hirer claim procedures, mandatory vault inventory
 * and safe access safeguards, the strict distinction between locker contents
 * custody/release and legal ownership, a bank-visit checklist, and the official
 * grievance/ombudsman complaint route under current effective-dated RBI
 * directions and statutory rules.
 *
 * Important guardrails:
 * - Never implies that locker nomination or a survivorship mandate resolves
 *   underlying inheritance or title disputes among legal heirs.
 * - Never implies that DICGC deposit insurance covers safe deposit locker contents.
 * - Never collects, stores, or transmits sensitive PII (account numbers,
 *   locker numbers, Aadhaar, PAN, IFSC, phone numbers, emails, OTPs, or passwords).
 */

import { escapeHtml } from '../utils/printHtml.js';

export const ISSUE_3273_METADATA = Object.freeze({
  issueNumber: 3273,
  title: 'Bank Locker Nomination, Death-Claim and Access Rights Explainer',
  domain: 'banking-safe-deposit-locker-access-rights',
  regulator: 'Reserve Bank of India (RBI)',
  governingStatute: 'Banking Regulation Act, 1949 (Sections 45ZC, 45ZD, 45ZE, 45ZF)',
  lastVerified: '2026-12-16',
  localOnlyStorage: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  nominationResolvesTitleDisputes: false,
  dicgcInsuresLockerContents: false,
});

export const MAX_LOCKER_NOMINEES_SUCCESSIVE = 4;
export const LOCKER_CLAIM_TAT_CALENDAR_DAYS = 15;
export const LOCKER_DELAY_COMPENSATION_PER_DAY_INR = 5000;
export const LOCKER_BANK_LIABILITY_RENT_MULTIPLIER = 100;
export const MANDATORY_INDEPENDENT_WITNESSES = 2;
export const RBI_OMBUDSMAN_WAIT_DAYS = 30;
export const MAX_SOURCE_AGE_DAYS = 90;
export const LOCAL_CHECKLIST_STORAGE_KEY = 'civic_bank_locker_access_checklist_v1';
export const MAX_NOTES_LENGTH = 1500;

export const PRIVACY_NOTICE =
  'Privacy notice: Do not enter locker numbers, bank account numbers, Aadhaar, PAN, IFSC, mobile numbers, email addresses, passwords, or OTPs. Keep personal identifiers offline in [FILL OFFLINE] paper fields only.';

export const TITLE_DISPUTE_DISCLAIMER =
  'Legal ownership disclaimer: Neither locker nomination under Section 45ZE/45ZC nor a joint survivorship clause decides ultimate legal ownership or resolves title disputes. A valid release gives the bank statutory discharge of liability, while the nominee or survivor holds contents as a trustee/custodian subject to succession laws, a valid Will, or competent Civil Court orders.';

export const NON_INSURANCE_AND_LIABILITY_NOTICE =
  'Contents & liability notice: Safe deposit locker contents are NOT covered by DICGC deposit insurance. Under RBI/2021-22/86 (effective 2022-01-01), bank liability for loss or damage due to fire, theft, burglary, dacoity, robbery, building collapse, or bank employee fraud is capped at 100 times the prevailing annual locker rent; banks are not liable for natural calamities or sole customer negligence.';

export const LOCKER_HOLDING_MODES = Object.freeze({
  SOLE_WITH_NOMINEE: 'sole_with_nominee',
  SOLE_WITHOUT_NOMINEE: 'sole_without_nominee',
  JOINT_WITH_SURVIVORSHIP: 'joint_with_survivorship',
  JOINT_WITHOUT_SURVIVORSHIP: 'joint_without_survivorship',
  ALL_JOINT_DECEASED_WITH_NOMINEE: 'all_joint_deceased_with_nominee',
  ALL_JOINT_DECEASED_NO_NOMINEE: 'all_joint_deceased_no_nominee',
  DISPUTED_OR_COURT_RESTRAINED: 'disputed_or_court_restrained',
});

export const SURVIVORSHIP_CLAUSE_TYPES = Object.freeze({
  NONE_SOLE: 'none_sole',
  EITHER_OR_SURVIVOR: 'either_or_survivor',
  ANYONE_OR_SURVIVOR: 'anyone_or_survivor',
  FORMER_OR_SURVIVOR: 'former_or_survivor',
  JOINTLY_WITHOUT_SURVIVORSHIP: 'jointly_without_survivorship',
});

export const SCENARIO_TYPES = Object.freeze({
  DECEASED_CLAIM_WITH_NOMINEE: 'deceased_claim_with_nominee',
  DECEASED_CLAIM_SURVIVORSHIP: 'deceased_claim_survivorship',
  DECEASED_CLAIM_NO_NOMINATION: 'deceased_claim_no_nomination',
  DELAYED_CLAIM_OR_REFUSAL: 'delayed_claim_or_refusal',
  LOCKER_LOSS_OR_DAMAGE_CLAIM: 'locker_loss_or_damage_claim',
  TITLE_OR_HEIR_DISPUTE: 'title_or_heir_dispute',
});

export const CHECKLIST_STAGES = Object.freeze({
  PRE_VISIT_VERIFICATION: 'pre_visit_verification',
  CLAIM_SUBMISSION: 'claim_submission',
  VAULT_INVENTORY_DAY: 'vault_inventory_day',
  POST_RELEASE_OR_ESCALATION: 'post_release_or_escalation',
});

export const RULE_VERSIONS = Object.freeze({
  BANKING_REGULATION_ACT_NOMINATION_1985: Object.freeze({
    ruleVersion: 'Banking Regulation Act, 1949 (Sections 45ZC–45ZF) & Banking Companies (Nomination) Rules, 1985',
    circularRef: 'G.S.R. 298(E) / Sections 45ZC, 45ZD, 45ZE, 45ZF',
    issuedDate: '1985-03-29',
    effectiveDate: '1985-03-29',
    officialUrl: 'https://www.rbi.org.in',
    summary:
      'Establishes statutory nomination for safe custody articles (45ZC) and safety lockers (45ZE), and confirms valid discharge to the bank on delivery to a nominee while protecting third-party civil claims under 45ZF/45ZD.',
  }),
  RBI_LOCKER_REVISED_INSTRUCTIONS_2021: Object.freeze({
    ruleVersion: 'RBI Safe Deposit Locker / Safe Custody Article Facility — Revised Instructions',
    circularRef: 'RBI/2021-22/86 (DOR.LEG.REC/40/09.07.005/2021-22)',
    issuedDate: '2021-08-18',
    effectiveDate: '2022-01-01',
    officialUrl: 'https://www.rbi.org.in',
    summary:
      'Mandates transparent locker agreements, deceased-hirer access/inventory norms (including sealed-packet protection for nominee/survivor), break-open safeguards, and 100x annual rent bank liability cap for specified failures.',
  }),
  RBI_INTEGRATED_OMBUDSMAN_2021: Object.freeze({
    ruleVersion: 'Reserve Bank - Integrated Ombudsman Scheme, 2021 (RB-IOS 2021)',
    circularRef: 'CEP.PD.No.S1205/13.01.001/2021-22',
    issuedDate: '2021-11-12',
    effectiveDate: '2021-11-12',
    officialUrl: 'https://cms.rbi.org.in',
    summary:
      'Provides cost-free escalation via RBI CMS (cms.rbi.org.in / 14448) for bank service deficiencies (e.g., unreasonable delay or refusal of locker access) if unresolved within 30 days of bank complaint.',
  }),
  RBI_LOCKER_AGREEMENT_EXTENSION_2023: Object.freeze({
    ruleVersion: 'RBI Extension of Timeline for Execution of Revised Locker Agreements',
    circularRef: 'RBI/2022-23/168 (DOR.LEG.REC/99/09.07.005/2022-23)',
    issuedDate: '2023-01-23',
    effectiveDate: '2023-01-23',
    complianceDeadline: '2023-12-31',
    officialUrl: 'https://www.rbi.org.in',
    summary:
      'Extended the deadline for banks to execute revised locker agreements with existing customers in phases to December 31, 2023 (50% by June 30, 2023; 75% by September 30, 2023).',
  }),
  RBI_DECEASED_CLAIMS_DIRECTIONS_2025: Object.freeze({
    ruleVersion: 'Reserve Bank of India (Settlement of Claims in respect of Deceased Customers of Banks) Directions, 2025',
    circularRef: 'RBI/2025-26/82 (DoR.MCS.REC.50/01.01.003/2025-26)',
    issuedDate: '2025-09-26',
    effectiveDate: '2025-09-26',
    complianceDeadline: '2026-03-31',
    officialUrl: 'https://www.rbi.org.in',
    summary:
      'Standardises deceased customer claims across deposits, lockers, and safe custody; mandates 15-calendar-day TAT, INR 5,000/day compensation for bank-caused locker settlement delays, and Annex I-F inventory with two non-employee independent witnesses.',
  }),
  BANKING_LAWS_AMENDMENT_NOMINATION_2025: Object.freeze({
    ruleVersion: 'Banking Laws (Amendment) Act, 2025 & Banking Companies (Nomination) Rules, 2025',
    circularRef: 'Sections 45ZC & 45ZE (Amended)',
    issuedDate: '2025-10-24',
    effectiveDate: '2025-11-01',
    officialUrl: 'https://www.rbi.org.in',
    summary:
      'Allows locker and safe custody holders to nominate up to four persons strictly on a successive basis (the next nominee becomes operative only upon the death of the preceding nominee).',
  }),
});

export const OFFICIAL_LOCKER_SOURCES = Object.freeze([
  Object.freeze({
    id: 'rbi-locker-2021',
    name: 'RBI Safe Deposit Locker Revised Instructions (RBI/2021-22/86)',
    officialUrl: 'https://www.rbi.org.in',
    lastVerified: '2026-12-16',
    scope: 'Vault security, 100x annual rent liability cap, deceased-claim release, inventory, and sealed-packet safeguards.',
  }),
  Object.freeze({
    id: 'rbi-deceased-claims-2025',
    name: 'RBI Deceased Customer Claim Settlement Directions, 2025 (RBI/2025-26/82)',
    officialUrl: 'https://www.rbi.org.in',
    lastVerified: '2026-12-16',
    scope: '15-calendar-day settlement TAT, INR 5,000/day locker delay compensation, standardised claim forms, and Annex I-F witness protocol.',
  }),
  Object.freeze({
    id: 'rbi-nomination-amendment-2025',
    name: 'Banking Laws (Amendment) Act, 2025 — Multiple Successive Locker Nominations',
    officialUrl: 'https://www.rbi.org.in',
    lastVerified: '2026-12-16',
    scope: 'Up to 4 successive nominees for safety lockers (Section 45ZE) and safe custody articles (Section 45ZC), effective 2025-11-01.',
  }),
  Object.freeze({
    id: 'rbi-cms-ombudsman',
    name: 'RBI Complaint Management System (CMS) / Integrated Ombudsman Scheme, 2021',
    officialUrl: 'https://cms.rbi.org.in',
    lastVerified: '2026-12-16',
    scope: 'Official grievance portal and toll-free helpline (14448) for unresolved bank locker access/claim delays.',
  }),
]);

export const CONTENTS_VS_OWNERSHIP_PRINCIPLES = Object.freeze([
  Object.freeze({
    id: 'custody-vs-title',
    dimension: 'Bank Relationship vs. Asset Ownership',
    plainLanguageRule:
      'Hiring a bank locker creates a custodian/license relationship for secure vault space, not bank ownership of items inside and not an insured deposit.',
    legalBasis: 'RBI/2021-22/86 (effective 2022-01-01); DICGC Act, 1961 (excludes lockers)',
    implication:
      'The bank tracks who is authorised to open the locker and keeps an entry/exit log, but does not verify or guarantee legal ownership of jewellery, deeds, or valuables stored inside.',
  }),
  Object.freeze({
    id: 'discharge-vs-beneficial-title',
    dimension: 'Bank Discharge vs. Beneficial Title',
    plainLanguageRule:
      'Releasing locker contents to a registered nominee or surviving joint hirer legally discharges the bank from liability, but does NOT make the nominee the absolute legal owner.',
    legalBasis: 'Banking Regulation Act, 1949 (Sections 45ZE, 45ZF, 45ZC, 45ZD)',
    implication:
      'A nominee receives the contents in a fiduciary/trustee capacity on behalf of lawful heirs. Legal heirs can still assert inheritance rights under a Will or succession law.',
  }),
  Object.freeze({
    id: 'nomination-does-not-settle-disputes',
    dimension: 'Title Disputes Among Legal Heirs',
    plainLanguageRule:
      'Nomination and survivorship clauses do NOT adjudicate or resolve rival ownership claims, Will challenges, or family inheritance disputes.',
    legalBasis: 'Banking Regulation Act, 1949 (Section 45ZF) & Indian Succession Laws',
    implication:
      'If a Civil Court issues a restraint order/injunction or heirs seek binding title determination, the dispute must be resolved in a Civil Court (Succession Certificate, Probate, or Letters of Administration), not by the bank or RBI Ombudsman.',
  }),
  Object.freeze({
    id: 'inventory-evidence-role',
    dimension: 'Role of the Mandatory Locker Inventory',
    plainLanguageRule:
      'The signed vault inventory records what was found in the locker at opening so both the bank and family heirs have an objective record.',
    legalBasis: 'RBI/2021-22/86 & RBI/2025-26/82 (Annex I-F)',
    implication:
      'An inventory protects grieving families and nominees against allegations of missing items, while leaving ultimate ownership distribution to the Will or succession rules.',
  }),
]);

export const NOMINATION_SURVIVORSHIP_LIMITS = Object.freeze([
  Object.freeze({
    id: 'successive-only-limit',
    topic: 'Up to 4 Successive Nominees Only (No Simultaneous Split)',
    ruleRef: 'Banking Laws (Amendment) Act, 2025 (effective 2025-11-01), Section 45ZE & 45ZC',
    plainLanguageLimit:
      'Unlike bank deposit accounts (which allow simultaneous percentage nominations), safety lockers allow up to 4 nominees strictly on a successive (priority) basis: Nominee 2 acts only if Nominee 1 has died, and so on.',
  }),
  Object.freeze({
    id: 'survivorship-precedence',
    topic: 'Survivorship Overrides Nominee While a Co-Hirer Lives',
    ruleRef: 'RBI/2021-22/86 (effective 2022-01-01) & RBI/2025-26/82',
    plainLanguageLimit:
      'In a joint locker with "Either or Survivor" or "Anyone or Survivor", the surviving hirer has immediate access after one hirer dies. The nominee cannot claim contents until ALL joint hirers have passed away.',
  }),
  Object.freeze({
    id: 'former-or-survivor-limit',
    topic: '"Former or Survivor" Operational Boundary',
    ruleRef: 'Standard Bank Locker Operational Mandate & RBI/2021-22/86',
    plainLanguageLimit:
      'Under "Former or Survivor", only the first-named hirer operates the locker during their lifetime; the second hirer gets access only after the first-named hirer dies (upon submitting death proof and KYC).',
  }),
  Object.freeze({
    id: 'jointly-without-survivorship-limit',
    topic: '"Jointly" Without Survivorship Clause',
    ruleRef: 'RBI/2021-22/86 & RBI/2025-26/82',
    plainLanguageLimit:
      'If a joint locker has NO survivorship clause (operated "Jointly"), the surviving hirer CANNOT empty or operate the locker alone after one hirer dies; legal heirs of the deceased (or nominee if applicable per policy) must join.',
  }),
  Object.freeze({
    id: 'minor-nominee-limit',
    topic: 'Minor Nominee Requires Appointed Adult Representative',
    ruleRef: 'Banking Companies (Nomination) Rules, 1985 / 2025 (Section 45ZE)',
    plainLanguageLimit:
      'If a minor is nominated, the hirer must name an adult representative to receive locker contents on the minor’s behalf if the claim arises while the nominee is still under 18.',
  }),
  Object.freeze({
    id: 'no-title-determination-limit',
    topic: 'No Protection Against Civil Inheritance Claims',
    ruleRef: 'Section 45ZE / 45ZF & Settled Succession Law',
    plainLanguageLimit:
      'Nomination protects the bank when releasing contents, not the nominee from civil accounting to legal heirs. Always align locker nomination with a clear Will where appropriate.',
  }),
]);

export const SURVIVORSHIP_CLAUSE_MATRIX = Object.freeze({
  [SURVIVORSHIP_CLAUSE_TYPES.NONE_SOLE]: Object.freeze({
    label: 'Sole Hirer (No Joint Co-Hirer)',
    duringLifetimeAccess: 'Only the sole hirer (or valid mandate/POA if bank policy permits) operates the locker.',
    onOneDeathAccess: 'Not applicable (single holder).',
    onAllDeathsAccess: 'Active operative nominee (up to 4 successive) claims contents; if no nominee, legal heirs claim via simplified or legal-representation route.',
    survivorshipApplies: false,
  }),
  [SURVIVORSHIP_CLAUSE_TYPES.EITHER_OR_SURVIVOR]: Object.freeze({
    label: 'Joint — Either or Survivor (E or S)',
    duringLifetimeAccess: 'Either co-hirer may independently access and operate the locker.',
    onOneDeathAccess: 'Surviving co-hirer accesses/removes contents upon submitting death certificate and KYC; bank must not demand probate/succession certificate.',
    onAllDeathsAccess: 'Registered nominee(s) (successive order) become entitled to claim; if no nominee, legal heirs of the last surviving/all hirers claim.',
    survivorshipApplies: true,
  }),
  [SURVIVORSHIP_CLAUSE_TYPES.ANYONE_OR_SURVIVOR]: Object.freeze({
    label: 'Joint — Anyone or Survivor (3+ Hirers)',
    duringLifetimeAccess: 'Any one of the joint hirers may operate the locker independently.',
    onOneDeathAccess: 'Surviving hirer(s) continue access upon recording the deceased hirer’s death certificate and completing inventory where required.',
    onAllDeathsAccess: 'Registered nominee(s) claim only after all joint hirers have passed away.',
    survivorshipApplies: true,
  }),
  [SURVIVORSHIP_CLAUSE_TYPES.FORMER_OR_SURVIVOR]: Object.freeze({
    label: 'Joint — Former or Survivor (F or S)',
    duringLifetimeAccess: 'Only the first-named ("Former") hirer can operate the locker while alive.',
    onOneDeathAccess: 'If Former dies, Survivor gets access with death certificate & KYC. If Survivor dies first, Former continues uninterrupted.',
    onAllDeathsAccess: 'Registered nominee(s) claim only after both Former and Survivor have passed away.',
    survivorshipApplies: true,
  }),
  [SURVIVORSHIP_CLAUSE_TYPES.JOINTLY_WITHOUT_SURVIVORSHIP]: Object.freeze({
    label: 'Joint — Jointly (No Survivorship Clause)',
    duringLifetimeAccess: 'All joint hirers must be present/sign together for every locker operation.',
    onOneDeathAccess: 'Surviving hirer CANNOT operate alone. Access/removal requires joint participation of the deceased hirer’s legal heirs (or nominee/legal representation per policy).',
    onAllDeathsAccess: 'Legal heirs of all deceased hirers (or valid nominee if registered by all hirers under applicable rules) must claim jointly.',
    survivorshipApplies: false,
  }),
});

export const INVENTORY_AND_SAFE_ACCESS_STEPS = Object.freeze([
  Object.freeze({
    stepNumber: 1,
    phase: 'Verification & Appointment Scheduling',
    ruleRef: 'RBI/2025-26/82 (15-Calendar-Day TAT) & RBI/2021-22/86',
    action:
      'Bank verifies death certificate(s), claimant KYC, nomination/survivorship mandate, and pending locker rent/agreement status, and schedules a mutually agreed date and time for locker opening within 15 calendar days of complete documentation.',
    safetyRule:
      'When a valid nomination or active survivorship clause applies, bank must NOT demand Succession Certificate, Probate, or Letters of Administration.',
  }),
  Object.freeze({
    stepNumber: 2,
    phase: 'Mandatory Vault Attendance Setup',
    ruleRef: 'RBI/2025-26/82 (Annex I-F)',
    action:
      'Locker opening takes place only in the physical presence of: (1) claimant(s) or duly authorised representative, (2) two independent witnesses who are NOT current or former bank employees, (3) the Safe Deposit Vault Custodian, and (4) another bank employee unassociated with locker operations.',
    safetyRule:
      'Confirm neither witness is a current or retired bank staff member; bring independent family/acquaintance witnesses or verify witness independence.',
  }),
  Object.freeze({
    stepNumber: 3,
    phase: 'Dual-Key / Break-Open & Video Safeguard',
    ruleRef: 'RBI/2021-22/86',
    action:
      'Vault custodian uses the bank master key alongside the hirer key. If the locker key is lost or break-open is required after due notice, break-open occurs only in presence of the authorised claimant/witnesses/officials and is video-recorded per RBI/bank policy.',
    safetyRule:
      'Unpaid rent or key-replacement/break-open charges are settled transparently against receipts; banks cannot arbitrarily freeze lockers solely over legacy agreement transitions once revised agreements are executed.',
  }),
  Object.freeze({
    stepNumber: 4,
    phase: 'Inventory Preparation & Sealed Packet Rule',
    ruleRef: 'RBI/2021-22/86 & RBI/2025-26/82 (Annex I-F)',
    action:
      'Bank officials record every item found inside the locker on the formal Inventory of Contents (Annex I-F). Sealed or closed packets/envelopes handed over to a nominee or surviving joint hirer must NOT be opened by bank staff.',
    safetyRule:
      'Sealed packets are recorded as "sealed packet/envelope" without breaking seals for nominee/survivor claims. (Note: For non-nominee legal-heir claims or court-ordered break-open, detailed itemised inventory/valuation may apply per bank policy.)',
  }),
  Object.freeze({
    stepNumber: 5,
    phase: 'Sign-Off, Delivery & Locker Surrender/Transfer',
    ruleRef: 'RBI/2025-26/82 & Section 45ZE',
    action:
      'Claimant(s), both independent witnesses, the Vault Custodian, and the second bank employee sign the inventory. Claimant receives a countersigned copy, takes delivery of contents, and either surrenders keys or executes a fresh locker agreement if permitted.',
    safetyRule:
      'Retain the signed inventory copy and acknowledgement; delivery discharges the bank, while claimant holds contents subject to legal-heir rights.',
  }),
]);

export const BANK_VISIT_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'verify-holding-and-nomination',
    stage: CHECKLIST_STAGES.PRE_VISIT_VERIFICATION,
    mandatory: true,
    label: 'Confirm locker holding pattern (Sole vs. Joint E/S, F/S, Anyone/Survivor, or Jointly) and registered successive nominee(s) (Section 45ZE)',
    documentHint: 'Locker allotment letter / revised locker agreement copy / passbook or nomination acknowledgement slip (keep locker number offline).',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'gather-death-certificate-and-kyc',
    stage: CHECKLIST_STAGES.PRE_VISIT_VERIFICATION,
    mandatory: true,
    label: 'Obtain certified Death Certificate(s) and valid official KYC (ID + address proof) of claimant(s) and witnesses',
    documentHint: 'Municipal death certificate + government-issued photo ID of claimant; keep Aadhaar/PAN numbers out of digital notes.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'check-will-or-legal-heir-consensus',
    stage: CHECKLIST_STAGES.PRE_VISIT_VERIFICATION,
    mandatory: false,
    label: 'Check whether a Will exists or whether legal heirs agree (if no nominee/survivor exists, prepare indemnity + co-heir NOC/disclaimer)',
    documentHint: 'Only needed where nomination/survivorship is absent or heirs wish to align distribution; nomination does not settle title disputes.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'locate-locker-key-and-rent-receipts',
    stage: CHECKLIST_STAGES.CLAIM_SUBMISSION,
    mandatory: true,
    label: 'Locate the physical locker key (or request break-open procedure) and check locker rent dues / linked FD status',
    documentHint: 'If key is missing, ask branch for break-open charges and video-recording protocol under RBI/2021-22/86.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'submit-claim-and-get-dated-ack',
    stage: CHECKLIST_STAGES.CLAIM_SUBMISSION,
    mandatory: true,
    label: 'Submit standardised deceased-claim form and insist on a dated written acknowledgement (starts the 15-calendar-day clock)',
    documentHint: 'Cite RBI/2025-26/82 (DoR.MCS.REC.50/01.01.003/2025-26) for 15-day TAT and INR 5,000/day bank delay compensation.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'arrange-two-independent-witnesses',
    stage: CHECKLIST_STAGES.VAULT_INVENTORY_DAY,
    mandatory: true,
    label: 'Arrange 2 independent witnesses (NOT current or former bank employees) with valid photo IDs for locker opening day',
    documentHint: 'Required under RBI/2025-26/82 Annex I-F alongside Vault Custodian and a second non-locker bank employee.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'verify-sealed-packets-and-sign-inventory',
    stage: CHECKLIST_STAGES.VAULT_INVENTORY_DAY,
    mandatory: true,
    label: 'Ensure bank prepares formal Inventory (Annex I-F), does NOT open sealed packets (for nominee/survivor), and gives you a signed copy',
    documentHint: 'Verify every item/sealed packet description before signing; retain countersigned inventory copy.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    id: 'escalate-or-seek-civil-remedy',
    stage: CHECKLIST_STAGES.POST_RELEASE_OR_ESCALATION,
    mandatory: false,
    label: 'Escalate bank delay/refusal to PNO -> RBI CMS (after 30 days); approach Civil Court only for heir title/ownership disputes',
    documentHint: 'Use https://cms.rbi.org.in or toll-free 14448 for bank service deficiencies; RBI Ombudsman does not adjudicate inheritance title.',
    officialUrl: 'https://cms.rbi.org.in',
  }),
]);

export const OFFICIAL_COMPLAINT_ROUTE = Object.freeze([
  Object.freeze({
    tier: 1,
    authority: 'Home Branch Manager & Bank Grievance Redressal / Nodal Officer',
    whenToUse:
      'Bank refuses valid nomination/survivorship access, demands unnecessary succession certificate despite valid nominee/survivor, or delays scheduling locker opening beyond 15 calendar days.',
    slaOrWaitPeriod: '15 calendar days to process complete claim (RBI/2025-26/82); up to 30 calendar days total bank grievance window before RBI Ombudsman escalation.',
    remedyAvailable:
      'Expedited locker opening/inventory scheduling and INR 5,000/day compensation for bank-attributable settlement delay beyond 15 calendar days (effective per RBI/2025-26/82).',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    tier: 2,
    authority: 'Bank Principal Nodal Officer (PNO)',
    whenToUse:
      'Branch fails to respond within 7–15 days, improperly freezes locker, or disputes 100x annual rent compensation for qualifying vault loss/damage.',
    slaOrWaitPeriod: 'Escalate within the 30-day internal bank redressal period and preserve written complaint reference numbers.',
    remedyAvailable:
      'Internal escalation override, fee/compensation review, and formal written final response required before RBI Ombudsman filing.',
    officialUrl: 'https://www.rbi.org.in',
  }),
  Object.freeze({
    tier: 3,
    authority: 'RBI Integrated Ombudsman Scheme, 2021 (RB-IOS 2021 — CMS / CRPC)',
    whenToUse:
      'Complaint remains unresolved after 30 calendar days, bank rejects the claim unreasonably, or bank fails to pay mandated delay/loss compensation.',
    slaOrWaitPeriod: 'File after 30 calendar days from bank complaint (or immediately upon final rejection from bank), within 1 year of cause/rejection.',
    remedyAvailable:
      'Binding/adjudicated Ombudsman resolution for deficiency in banking service via https://cms.rbi.org.in or Toll-Free 14448.',
    officialUrl: 'https://cms.rbi.org.in',
  }),
  Object.freeze({
    tier: 4,
    authority: 'Competent Civil Court (Title & Succession Disputes Only)',
    whenToUse:
      'Rival legal heirs dispute ownership of locker contents, challenge a Will, or seek an injunction/stay against release to a nominee or survivor.',
    slaOrWaitPeriod: 'Subject to Civil Court timelines; neither the bank nor RBI Ombudsman can decide civil title disputes.',
    remedyAvailable:
      'Succession Certificate, Probate of Will, Letters of Administration, or Civil Court injunction/decree determining beneficial ownership.',
    officialUrl: 'https://ecourts.gov.in',
  }),
]);

export const ESCALATION_CONTACTS = Object.freeze([
  Object.freeze({
    id: 'bank-branch-pno',
    authority: 'Bank Branch Manager & Principal Nodal Officer (PNO)',
    contactDetails: 'Official bank Grievance Redressal / PNO page on your bank’s .bank.in / verified website',
    officialUrl: 'https://www.rbi.org.in',
    applicableScenarios: [
      SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE,
      SCENARIO_TYPES.DECEASED_CLAIM_SURVIVORSHIP,
      SCENARIO_TYPES.DECEASED_CLAIM_NO_NOMINATION,
      SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL,
      SCENARIO_TYPES.LOCKER_LOSS_OR_DAMAGE_CLAIM,
    ],
  }),
  Object.freeze({
    id: 'rbi-integrated-ombudsman',
    authority: 'RBI Integrated Ombudsman (CMS / Centralised Receipt and Processing Centre)',
    contactDetails: 'Portal: https://cms.rbi.org.in | Toll-Free: 14448 | CRPC, RBI Sector 17, Chandigarh - 160017',
    officialUrl: 'https://cms.rbi.org.in',
    applicableScenarios: [
      SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL,
      SCENARIO_TYPES.LOCKER_LOSS_OR_DAMAGE_CLAIM,
      SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE,
      SCENARIO_TYPES.DECEASED_CLAIM_SURVIVORSHIP,
      SCENARIO_TYPES.DECEASED_CLAIM_NO_NOMINATION,
    ],
  }),
  Object.freeze({
    id: 'civil-court-succession',
    authority: 'Competent Civil Court (Succession / Probate / Injunction)',
    contactDetails: 'District / High Court registry via https://ecourts.gov.in (for disputed heir title or missing-nomination legal representation)',
    officialUrl: 'https://ecourts.gov.in',
    applicableScenarios: [
      SCENARIO_TYPES.TITLE_OR_HEIR_DISPUTE,
      SCENARIO_TYPES.DECEASED_CLAIM_NO_NOMINATION,
    ],
  }),
]);

const PROHIBITED_PII_KEYS = new Set([
  'aadhaar',
  'aadhaarNumber',
  'pan',
  'panNumber',
  'lockerNumber',
  'accountNumber',
  'ifsc',
  'phone',
  'mobile',
  'email',
  'otp',
  'password',
  'passcode',
  'kycNumber',
]);

const PII_PATTERNS = Object.freeze([
  { label: 'AADHAAR', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g },
  { label: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi },
  { label: 'IFSC', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi },
  { label: 'EMAIL', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
  { label: 'PHONE', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g },
  { label: 'ACCOUNT', regex: /\b\d{9,18}\b/g },
]);

let inMemoryFallbackStorage = new Map();

function getStorage(customStorage = null) {
  if (customStorage) return customStorage;
  if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return {
    getItem: (k) => (inMemoryFallbackStorage.has(k) ? inMemoryFallbackStorage.get(k) : null),
    setItem: (k, v) => inMemoryFallbackStorage.set(k, String(v)),
    removeItem: (k) => inMemoryFallbackStorage.delete(k),
  };
}

/**
 * Checks whether text appears to contain sensitive PII such as Aadhaar, PAN,
 * IFSC, email, phone, or long numeric account/locker references.
 */
export function containsSensitivePII(text) {
  if (typeof text !== 'string' || !text.trim()) return false;
  return PII_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

/**
 * Redacts sensitive PII tokens from free-form text before display or local storage.
 */
export function redactSensitiveText(text) {
  let out = String(text ?? '');
  for (const { label, regex } of PII_PATTERNS) {
    regex.lastIndex = 0;
    out = out.replace(regex, `[REDACTED-${label}]`);
  }
  return out;
}

/**
 * Rejects payloads containing prohibited PII field names.
 */
export function assertNoProhibitedPiiKeys(payload) {
  if (!payload || typeof payload !== 'object') return;
  for (const key of Object.keys(payload)) {
    if (PROHIBITED_PII_KEYS.has(key)) {
      throw new Error(`Prohibited PII field "${key}" cannot be collected or persisted.`);
    }
  }
}

/**
 * Evaluates whether a source verification date (YYYY-MM-DD) is valid and within MAX_SOURCE_AGE_DAYS.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (typeof lastVerified !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(lastVerified)) {
    return { valid: false, stale: true, ageDays: null };
  }
  const parsed = new Date(`${lastVerified}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, stale: true, ageDays: null };
  }
  const ref = referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
  if (Number.isNaN(ref.getTime())) {
    return { valid: false, stale: true, ageDays: null };
  }
  const ageDays = Math.floor((ref.getTime() - parsed.getTime()) / (1000 * 60 * 60 * 24));
  return {
    valid: true,
    stale: ageDays > MAX_SOURCE_AGE_DAYS,
    ageDays,
  };
}

/**
 * Computes maximum bank liability under RBI/2021-22/86 (100x annual rent)
 * and potential delay compensation under RBI/2025-26/82 (INR 5,000/day after 15 days).
 */
export function calculateLockerLiabilityAndDelayBounds({
  annualLockerRentInr = 0,
  lossCause = 'theft_or_fire_or_staff_fraud',
  claimDaysElapsed = 0,
  bankCausedDelay = false,
} = {}) {
  const safeRent = Number.isFinite(Number(annualLockerRentInr)) && Number(annualLockerRentInr) >= 0
    ? Number(annualLockerRentInr)
    : 0;
  const safeDays = Number.isFinite(Number(claimDaysElapsed)) && Number(claimDaysElapsed) >= 0
    ? Math.floor(Number(claimDaysElapsed))
    : 0;

  const eligibleCauses = new Set([
    'fire',
    'theft',
    'burglary',
    'dacoity',
    'robbery',
    'building_collapse',
    'bank_employee_fraud',
    'theft_or_fire_or_staff_fraud',
  ]);
  const bankLiabilityEligible = eligibleCauses.has(lossCause);
  const maxLossCompensationInr = bankLiabilityEligible
    ? safeRent * LOCKER_BANK_LIABILITY_RENT_MULTIPLIER
    : 0;

  const overdueDays = bankCausedDelay
    ? Math.max(0, safeDays - LOCKER_CLAIM_TAT_CALENDAR_DAYS)
    : 0;
  const estimatedDelayCompensationInr = overdueDays * LOCKER_DELAY_COMPENSATION_PER_DAY_INR;

  return {
    annualLockerRentInr: safeRent,
    lossCause,
    bankLiabilityEligible,
    liabilityCapMultiplier: LOCKER_BANK_LIABILITY_RENT_MULTIPLIER,
    maxLossCompensationInr,
    claimTatCalendarDays: LOCKER_CLAIM_TAT_CALENDAR_DAYS,
    claimDaysElapsed: safeDays,
    overdueDays,
    delayCompensationPerDayInr: LOCKER_DELAY_COMPENSATION_PER_DAY_INR,
    estimatedDelayCompensationInr,
    dicgcCovered: false,
    ruleRefs: [
      RULE_VERSIONS.RBI_LOCKER_REVISED_INSTRUCTIONS_2021.circularRef,
      RULE_VERSIONS.RBI_DECEASED_CLAIMS_DIRECTIONS_2025.circularRef,
    ],
  };
}

/**
 * Evaluates a locker access or deceased-claim scenario and returns plain-language
 * rights, limits, required documents, inventory rules, and escalation paths.
 */
export function evaluateLockerAccessScenario({
  holdingMode = LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE,
  survivorshipClause = SURVIVORSHIP_CLAUSE_TYPES.NONE_SOLE,
  nomineeCount = 1,
  allJointHirersDeceased = false,
  hasCourtStayOrHeirDispute = false,
  claimDaysElapsed = 0,
  bankRefusingValidClaim = false,
  lostOrDamagedContents = false,
  annualLockerRentInr = 0,
} = {}) {
  if (!Object.values(LOCKER_HOLDING_MODES).includes(holdingMode)) {
    throw new Error(`Unsupported holdingMode: ${holdingMode}`);
  }
  if (!Object.values(SURVIVORSHIP_CLAUSE_TYPES).includes(survivorshipClause)) {
    throw new Error(`Unsupported survivorshipClause: ${survivorshipClause}`);
  }

  const safeNomineeCount = Math.max(0, Math.min(MAX_LOCKER_NOMINEES_SUCCESSIVE, Math.floor(Number(nomineeCount) || 0)));
  const clauseMeta = SURVIVORSHIP_CLAUSE_MATRIX[survivorshipClause];

  if (hasCourtStayOrHeirDispute || holdingMode === LOCKER_HOLDING_MODES.DISPUTED_OR_COURT_RESTRAINED) {
    return buildScenarioResult({
      scenarioType: SCENARIO_TYPES.TITLE_OR_HEIR_DISPUTE,
      holdingMode,
      survivorshipClause,
      clauseMeta,
      safeNomineeCount,
      authorizedClaimant: 'Paused pending Civil Court order / Probate / Letters of Administration / Succession Certificate',
      successionCertificateRequired: true,
      nomineeCanActNow: false,
      survivorCanActAlone: false,
      sealedPacketsProtected: false,
      plainLanguageSummary:
        'A nomination or survivorship clause does NOT settle inheritance or ownership disputes. When a court injunction/stay is served or heirs contest title, bank release pauses until a competent Civil Court issues orders.',
      requiredDocuments: [
        'Certified Death Certificate(s) and claimant KYC',
        'Civil Court Order / Succession Certificate / Probate / Letters of Administration',
        'Written acknowledgement from bank regarding hold/restraint status',
      ],
      claimDaysElapsed,
      annualLockerRentInr,
      lostOrDamagedContents,
    });
  }

  if (lostOrDamagedContents) {
    return buildScenarioResult({
      scenarioType: SCENARIO_TYPES.LOCKER_LOSS_OR_DAMAGE_CLAIM,
      holdingMode,
      survivorshipClause,
      clauseMeta,
      safeNomineeCount,
      authorizedClaimant: 'Locker hirer(s), surviving joint hirer, or valid nominee/legal heirs',
      successionCertificateRequired: false,
      nomineeCanActNow: holdingMode === LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE || allJointHirersDeceased,
      survivorCanActAlone: clauseMeta.survivorshipApplies && !allJointHirersDeceased,
      sealedPacketsProtected: true,
      plainLanguageSummary:
        'Under RBI/2021-22/86 (effective 2022-01-01), banks are liable up to 100 times prevailing annual locker rent for loss/damage from fire, theft, burglary, dacoity, robbery, building collapse, or bank employee fraud—not for natural calamities or sole customer negligence.',
      requiredDocuments: [
        'Locker agreement copy and latest rent receipt',
        'Written loss/damage claim with incident report/FIR details (if applicable)',
        'Written bank acknowledgement and PNO/RBI CMS escalation record if unresolved in 30 days',
      ],
      claimDaysElapsed,
      annualLockerRentInr,
      lostOrDamagedContents: true,
    });
  }

  const isJointWithLiveSurvivor =
    (holdingMode === LOCKER_HOLDING_MODES.JOINT_WITH_SURVIVORSHIP || clauseMeta.survivorshipApplies) &&
    !allJointHirersDeceased &&
    holdingMode !== LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE &&
    holdingMode !== LOCKER_HOLDING_MODES.SOLE_WITHOUT_NOMINEE;

  if (isJointWithLiveSurvivor) {
    return buildScenarioResult({
      scenarioType: bankRefusingValidClaim
        ? SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL
        : SCENARIO_TYPES.DECEASED_CLAIM_SURVIVORSHIP,
      holdingMode,
      survivorshipClause,
      clauseMeta,
      safeNomineeCount,
      authorizedClaimant: 'Surviving joint locker hirer(s) under survivorship mandate (takes precedence over nominee while alive)',
      successionCertificateRequired: false,
      nomineeCanActNow: false,
      survivorCanActAlone: true,
      sealedPacketsProtected: true,
      plainLanguageSummary:
        'While a surviving joint hirer with an active survivorship clause ("Either/Anyone/Former or Survivor") is alive, the survivor gets operational access upon death proof and KYC. Any registered nominee takes effect ONLY after all joint hirers have passed away.',
      requiredDocuments: [
        'Certified Death Certificate of deceased joint hirer(s)',
        'KYC (ID + address proof) of surviving joint hirer(s)',
        'Standard locker claim/survivorship request form and locker key',
      ],
      claimDaysElapsed,
      annualLockerRentInr,
      bankRefusingValidClaim,
    });
  }

  if (holdingMode === LOCKER_HOLDING_MODES.JOINT_WITHOUT_SURVIVORSHIP && !allJointHirersDeceased) {
    return buildScenarioResult({
      scenarioType: bankRefusingValidClaim
        ? SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL
        : SCENARIO_TYPES.DECEASED_CLAIM_NO_NOMINATION,
      holdingMode,
      survivorshipClause,
      clauseMeta,
      safeNomineeCount,
      authorizedClaimant: 'Surviving joint hirer TOGETHER WITH legal heirs of deceased co-hirer',
      successionCertificateRequired: false,
      nomineeCanActNow: false,
      survivorCanActAlone: false,
      sealedPacketsProtected: false,
      plainLanguageSummary:
        'Because the locker was operated "Jointly" without a survivorship clause, the surviving co-hirer cannot operate the locker alone. Legal heirs of the deceased co-hirer must join the claim and formal inventory.',
      requiredDocuments: [
        'Certified Death Certificate of deceased joint hirer',
        'KYC of surviving hirer and legal heirs of deceased hirer',
        'Legal-heir claim form, indemnity bond, and co-heir disclaimer/NOC (or legal representation if disputed/policy requires)',
      ],
      claimDaysElapsed,
      annualLockerRentInr,
      bankRefusingValidClaim,
    });
  }

  const validNomineeApplies =
    safeNomineeCount > 0 &&
    (holdingMode === LOCKER_HOLDING_MODES.SOLE_WITH_NOMINEE ||
      holdingMode === LOCKER_HOLDING_MODES.ALL_JOINT_DECEASED_WITH_NOMINEE ||
      allJointHirersDeceased);

  if (validNomineeApplies) {
    return buildScenarioResult({
      scenarioType: bankRefusingValidClaim
        ? SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL
        : SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE,
      holdingMode,
      survivorshipClause,
      clauseMeta,
      safeNomineeCount,
      authorizedClaimant:
        'First surviving operative nominee in successive order (up to 4 successive nominees under Section 45ZE effective 2025-11-01)',
      successionCertificateRequired: false,
      nomineeCanActNow: true,
      survivorCanActAlone: false,
      sealedPacketsProtected: true,
      plainLanguageSummary:
        'With a valid Section 45ZE nomination (and all joint hirers deceased, if joint), the operative nominee is entitled to locker access and contents within 15 calendar days without a Succession Certificate or Probate. The nominee holds contents as trustee for legal heirs; nomination discharges the bank but does not confer absolute ownership.',
      requiredDocuments: [
        'Certified Death Certificate(s) of sole hirer (or all joint hirers) and any predeceased higher-priority nominee',
        'KYC (ID + address proof) of the operative nominee',
        'Standardised deceased-claim form, locker key, and 2 independent non-bank-employee witnesses on inventory day',
      ],
      claimDaysElapsed,
      annualLockerRentInr,
      bankRefusingValidClaim,
    });
  }

  return buildScenarioResult({
    scenarioType: bankRefusingValidClaim
      ? SCENARIO_TYPES.DELAYED_CLAIM_OR_REFUSAL
      : SCENARIO_TYPES.DECEASED_CLAIM_NO_NOMINATION,
    holdingMode,
    survivorshipClause,
    clauseMeta,
    safeNomineeCount: 0,
    authorizedClaimant: 'Legal heirs of the deceased hirer(s) via simplified indemnity/NOC or legal representation',
    successionCertificateRequired: false,
    nomineeCanActNow: false,
    survivorCanActAlone: false,
    sealedPacketsProtected: false,
    plainLanguageSummary:
      'Without a registered nominee or active survivorship clause, legal heirs must claim jointly using RBI-standardised simplified documents (death certificate, claim form, indemnity, co-heir NOC/disclaimer) or legal representation (Succession Certificate / Probate / Letters of Administration) where heirs disagree or bank threshold rules apply.',
    requiredDocuments: [
      'Certified Death Certificate(s) of deceased hirer(s)',
      'KYC of all claiming legal heirs and proof of relationship / legal-heir certificate (as applicable)',
      'Claim form, Indemnity Bond, and Letter of Disclaimer/NOC from non-claiming legal heirs (or Succession Certificate/Probate if contested)',
    ],
    claimDaysElapsed,
    annualLockerRentInr,
    bankRefusingValidClaim,
  });
}

function buildScenarioResult({
  scenarioType,
  holdingMode,
  survivorshipClause,
  clauseMeta,
  safeNomineeCount,
  authorizedClaimant,
  successionCertificateRequired,
  nomineeCanActNow,
  survivorCanActAlone,
  sealedPacketsProtected,
  plainLanguageSummary,
  requiredDocuments,
  claimDaysElapsed,
  annualLockerRentInr,
  bankRefusingValidClaim = false,
  lostOrDamagedContents = false,
}) {
  const liabilityAndDelay = calculateLockerLiabilityAndDelayBounds({
    annualLockerRentInr,
    lossCause: lostOrDamagedContents ? 'theft_or_fire_or_staff_fraud' : 'none',
    claimDaysElapsed,
    bankCausedDelay: bankRefusingValidClaim || Number(claimDaysElapsed) > LOCKER_CLAIM_TAT_CALENDAR_DAYS,
  });

  return {
    scenarioType,
    holdingMode,
    survivorshipClause,
    survivorshipLabel: clauseMeta.label,
    registeredSuccessiveNominees: safeNomineeCount,
    authorizedClaimant,
    successionCertificateRequired,
    nomineeCanActNow,
    survivorCanActAlone,
    nominationResolvesTitleDisputes: false,
    dicgcInsuresLockerContents: false,
    inventoryRequirement: Object.freeze({
      mandatory: true,
      independentNonEmployeeWitnesses: MANDATORY_INDEPENDENT_WITNESSES,
      bankOfficialsRequired: ['Safe Deposit Vault Custodian', 'Second bank employee unassociated with locker operations'],
      sealedPacketsProtected,
      sealedPacketRule: sealedPacketsProtected
        ? 'Bank must NOT open sealed or closed packets when handing over to nominee or surviving joint hirer.'
        : 'For non-nominee legal-heir or court-directed openings, itemised inventory/valuation applies per RBI/2025-26/82 and bank policy.',
    }),
    plainLanguageSummary,
    requiredDocuments,
    liabilityAndDelay,
    escalationContacts: getEscalationContactsForScenario(scenarioType),
    titleDisputeDisclaimer: TITLE_DISPUTE_DISCLAIMER,
    nonInsuranceAndLiabilityNotice: NON_INSURANCE_AND_LIABILITY_NOTICE,
  };
}

/**
 * Returns official escalation contacts relevant to the given scenario type.
 */
export function getEscalationContactsForScenario(scenario = SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE) {
  return ESCALATION_CONTACTS.filter((contact) => contact.applicableScenarios.includes(scenario));
}

/**
 * Returns the bank-visit checklist items, optionally filtered by stage.
 */
export function getBankVisitChecklist(stage = null) {
  const items = stage
    ? BANK_VISIT_CHECKLIST_ITEMS.filter((item) => item.stage === stage)
    : BANK_VISIT_CHECKLIST_ITEMS;
  return items.map((item) => ({ ...item, completed: false }));
}

/**
 * Creates and persists a local-only privacy-safe bank-visit checklist in browser storage.
 */
export function createLocalLockerChecklist(options = {}, customStorage = null) {
  assertNoProhibitedPiiKeys(options);

  const scenario = options.scenario || SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE;
  if (!Object.values(SCENARIO_TYPES).includes(scenario)) {
    throw new Error(`Unsupported scenario: ${scenario}`);
  }

  const rawNotes = String(options.notes || '').slice(0, MAX_NOTES_LENGTH);
  if (containsSensitivePII(rawNotes)) {
    throw new Error(
      'Notes appear to contain Aadhaar, PAN, IFSC, phone, email, or locker/account numbers. Keep personal identifiers offline.'
    );
  }

  const checklist = {
    issueNumber: ISSUE_3273_METADATA.issueNumber,
    scenario,
    localOnly: true,
    items: getBankVisitChecklist(options.stage || null),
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
 * Reads a saved local-only bank-visit checklist from browser storage.
 */
export function readSavedLockerChecklist(customStorage = null) {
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
 * Clears any saved local-only bank-visit checklist from browser storage.
 */
export function clearSavedLockerChecklist(customStorage = null) {
  const storage = getStorage(customStorage);
  if (!storage || typeof storage.removeItem !== 'function') return false;
  storage.removeItem(LOCAL_CHECKLIST_STORAGE_KEY);
  return true;
}

/**
 * Builds an XSS-safe printable HTML bank-visit checklist and grievance guide.
 */
export function buildPrintableLockerVisitChecklistHtml(checklist = {}) {
  const safeScenario = escapeHtml(checklist?.scenario || SCENARIO_TYPES.DECEASED_CLAIM_WITH_NOMINEE);
  const safeNotes = escapeHtml(redactSensitiveText(checklist?.notes || 'None'));
  const items = Array.isArray(checklist?.items) && checklist.items.length > 0
    ? checklist.items
    : getBankVisitChecklist();

  const itemsHtml = items
    .map(
      (item) =>
        `<li>[${item.completed ? 'x' : ' '}] <strong>${escapeHtml(item.label)}</strong>${item.mandatory ? ' (Mandatory)' : ''} — ${escapeHtml(item.documentHint || '')}</li>`
    )
    .join('\n');

  const routeHtml = OFFICIAL_COMPLAINT_ROUTE.map(
    (step) =>
      `<li><strong>Tier ${escapeHtml(step.tier)} — ${escapeHtml(step.authority)}</strong> (${escapeHtml(step.slaOrWaitPeriod)}): ${escapeHtml(step.remedyAvailable)} [${escapeHtml(step.officialUrl)}]</li>`
  ).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Bank Locker Claim &amp; Access Rights Visit Checklist</title>
</head>
<body>
  <h1>Bank Locker Nomination, Death-Claim &amp; Access Rights Checklist</h1>
  <p><strong>Scenario:</strong> ${safeScenario} | <strong>Branch / Locker Ref:</strong> [FILL OFFLINE]</p>
  <p>${escapeHtml(PRIVACY_NOTICE)}</p>
  <p>${escapeHtml(TITLE_DISPUTE_DISCLAIMER)}</p>
  <p>${escapeHtml(NON_INSURANCE_AND_LIABILITY_NOTICE)}</p>
  <h2>Bank-Visit Checklist</h2>
  <ul>${itemsHtml}</ul>
  <h2>Official Complaint &amp; Legal Route</h2>
  <ol>${routeHtml}</ol>
  <h2>Offline Notes</h2>
  <p>${safeNotes}</p>
</body>
</html>`;
}

/**
 * Returns the complete Issue #3273 explainer overview including effective-dated
 * RBI directions, source freshness, contents vs. ownership rules, nomination/
 * survivorship limits, inventory safeguards, bank-visit checklist, and complaint route.
 */
export function getBankLockerAccessExplainerOverview({ referenceDate = new Date() } = {}) {
  const sourceFreshness = OFFICIAL_LOCKER_SOURCES.map((source) => ({
    id: source.id,
    name: source.name,
    officialUrl: source.officialUrl,
    lastVerified: source.lastVerified,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3273_METADATA,
    privacyNotice: PRIVACY_NOTICE,
    titleDisputeDisclaimer: TITLE_DISPUTE_DISCLAIMER,
    nonInsuranceAndLiabilityNotice: NON_INSURANCE_AND_LIABILITY_NOTICE,
    maxSuccessiveNominees: MAX_LOCKER_NOMINEES_SUCCESSIVE,
    claimTatCalendarDays: LOCKER_CLAIM_TAT_CALENDAR_DAYS,
    delayCompensationPerDayInr: LOCKER_DELAY_COMPENSATION_PER_DAY_INR,
    bankLiabilityRentMultiplier: LOCKER_BANK_LIABILITY_RENT_MULTIPLIER,
    mandatoryIndependentWitnesses: MANDATORY_INDEPENDENT_WITNESSES,
    rbiOmbudsmanWaitDays: RBI_OMBUDSMAN_WAIT_DAYS,
    ruleVersions: RULE_VERSIONS,
    officialSources: OFFICIAL_LOCKER_SOURCES,
    sourceFreshness,
    contentsVsOwnershipPrinciples: CONTENTS_VS_OWNERSHIP_PRINCIPLES,
    nominationSurvivorshipLimits: NOMINATION_SURVIVORSHIP_LIMITS,
    survivorshipClauseMatrix: SURVIVORSHIP_CLAUSE_MATRIX,
    inventoryAndSafeAccessSteps: INVENTORY_AND_SAFE_ACCESS_STEPS,
    bankVisitChecklist: getBankVisitChecklist(),
    officialComplaintRoute: OFFICIAL_COMPLAINT_ROUTE,
    escalationContacts: ESCALATION_CONTACTS,
  };
}
