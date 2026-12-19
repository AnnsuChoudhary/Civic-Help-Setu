/**
 * issue3278EducationLoanClosureService.js
 *
 * Issue #3278: Education-Loan Closure, No-Dues Certificate and Collateral Release Planner.
 *
 * Helps borrowers prepare for education-loan closure and obtain no-dues
 * confirmation, original documents, and collateral/charge release after repayment.
 *
 * Core Boundaries & Privacy Safeguards:
 * 1. Provides a lender-neutral closure checklist paired with a validated
 *    bank-specific official source-link slot (never invents unverified bank URLs).
 * 2. Explains how to request a zero-balance account statement, No-Dues Certificate
 *    (NOC/NDC), and return of original pledged documents / security release.
 * 3. Generates local-only follow-up letter templates with [FILL OFFLINE]
 *    placeholders and deterministic reminder milestones anchored to repayment date.
 * 4. Explicitly distinguishes post-repayment education-loan closure from loan
 *    eligibility assessment and interest-subsidy discovery.
 * 5. Never collects, transmits, or stores Aadhaar, PAN, full loan/bank account
 *    numbers, phone numbers, emails, OTPs, passwords, or property deed numbers.
 */

export const ISSUE_3278_METADATA = Object.freeze({
  issueNumber: 3278,
  title: 'Education-Loan Closure, No-Dues Certificate and Collateral Release Planner',
  domain: 'banking-education-loan-closure',
  lastVerified: '2026-12-16',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  coversLoanEligibilityDiscovery: false,
  coversSubsidyDiscovery: false,
});

export const MAX_SOURCE_AGE_DAYS = 90;
export const RBI_COLLATERAL_RELEASE_TAT_DAYS = 30;
export const RBI_PROPERTY_DOC_DELAY_PENALTY_INR_PER_DAY = 5000;

export const PRIVACY_AND_OFFLINE_NOTICE =
  'Local-only preparation tool. Never enter Aadhaar, PAN, full loan or bank account numbers, IFSC-account pairs, netbanking passwords, OTPs, phone numbers, email addresses, or property deed numbers here. Keep sensitive identifiers in the [FILL OFFLINE] placeholders on your personal device or paper copy.';

export const SCOPE_BOUNDARY_NOTICE =
  'This planner covers post-repayment education-loan closure, zero-balance statements, No-Dues Certificates (NOC/NDC), NACH/ECS mandate cancellation, and return of pledged original documents/collateral. It does NOT assess fresh loan eligibility, sanction criteria, or government interest-subsidy discovery (such as CSIS or PM-Vidyalaxmi onboarding).';

export const TOPIC_CATEGORIES = Object.freeze({
  EDUCATION_LOAN_CLOSURE: 'education_loan_closure',
  LOAN_ELIGIBILITY_DISCOVERY: 'loan_eligibility_discovery',
  SUBSIDY_DISCOVERY: 'subsidy_discovery',
  MIXED_CLOSURE_AND_SUBSIDY: 'mixed_closure_and_subsidy',
  UNKNOWN: 'unknown',
});

export const SECURITY_TYPES = Object.freeze({
  UNSECURED: 'unsecured',
  IMMOVABLE_PROPERTY: 'immovable_property',
  MOVABLE_FINANCIAL_SECURITY: 'movable_financial_security',
});

export const REQUEST_DOCUMENT_TYPES = Object.freeze({
  FINAL_ACCOUNT_STATEMENT: 'final_account_statement',
  NO_DUES_CERTIFICATE: 'no_dues_certificate',
  PLEDGED_DOCUMENTS_AND_COLLATERAL: 'pledged_documents_and_collateral',
});

export const CHECKLIST_STAGES = Object.freeze({
  PRE_CLOSURE_RECONCILIATION: 'pre_closure_reconciliation',
  CLOSURE_SUBMISSION: 'closure_submission',
  NOC_AND_STATEMENT: 'noc_and_statement',
  COLLATERAL_AND_CHARGE_RELEASE: 'collateral_and_charge_release',
  POST_CLOSURE_VERIFICATION: 'post_closure_verification',
});

export const LETTER_TEMPLATE_TYPES = Object.freeze({
  INITIAL_CLOSURE_NOC_AND_DOCS: 'initial_closure_noc_and_docs',
  DAY_15_REMINDER: 'day_15_reminder',
  DAY_30_STATUTORY_NOTICE: 'day_30_statutory_notice',
  PNO_OMBUDSMAN_ESCALATION: 'pno_ombudsman_escalation',
});

export const OFFICIAL_CLOSURE_REGULATORY_SOURCES = Object.freeze([
  {
    id: 'rbi-property-docs-release-2023',
    title:
      'RBI Directions on Responsible Lending Conduct – Release of Movable / Immovable Property Documents on Repayment / Settlement',
    authority: 'Reserve Bank of India (RBI)',
    url: 'https://www.rbi.org.in',
    circularRef: 'RBI/2023-24/60 DoR.MCS.REC.38/01.01.001/2023-24',
    publishedDate: '2023-09-13',
    effectiveDate: '2023-12-01',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Requires Regulated Entities to release all original movable/immovable property documents and remove registry charges within 30 days after full repayment/settlement, with Rs. 5,000/day compensation for lender-attributable delay.',
  },
  {
    id: 'rbi-integrated-ombudsman-cms',
    title: 'Reserve Bank – Integrated Ombudsman Scheme, 2021 (RB-IOS) & CMS Portal',
    authority: 'Reserve Bank of India (RBI)',
    url: 'https://cms.rbi.org.in',
    helpline: '14448',
    circularRef: 'RB-IOS 2021 (30-day bank complaint prerequisite)',
    publishedDate: '2021-11-12',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Official escalation portal if the lending bank fails to issue NOC/statement, release pledged documents, or pay statutory delay compensation within 30 days of a written complaint.',
  },
  {
    id: 'iba-model-education-loan',
    title: 'Indian Banks’ Association (IBA) Model Education Loan Scheme',
    authority: 'Indian Banks’ Association (IBA)',
    url: 'https://www.iba.org.in',
    circularRef: 'IBA Model Education Loan Scheme Framework',
    publishedDate: '2021-04-01',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Baseline lender-neutral framework across Indian public/private banks for collateral thresholds, security, and repayment servicing.',
  },
  {
    id: 'cersai-security-interest-registry',
    title: 'CERSAI – Central Registry of Securitisation Asset Reconstruction and Security Interest of India',
    authority: 'CERSAI (Govt. of India / Ministry of Finance)',
    url: 'https://www.cersai.org.in',
    circularRef: 'SARFAESI / CERSAI Security Interest Satisfaction Verification',
    publishedDate: '2011-03-31',
    lastVerified: '2026-12-16',
    isOfficial: true,
    scope:
      'Official registry where banks register and must file satisfaction/removal of equitable mortgage or security interest charges after full loan closure.',
  },
]);

export const OUT_OF_SCOPE_PORTAL_BOUNDARIES = Object.freeze([
  {
    id: 'pm-vidyalaxmi-origination',
    name: 'PM-Vidyalaxmi Portal',
    url: 'https://pmvidyalaxmi.education.gov.in',
    purpose: 'Loan application, credit-guarantee onboarding, and interest subvention',
    validForClosure: false,
    distinctionNote:
      'Used for applying for a new education loan or interest subvention—NOT for post-repayment NOC, zero-balance closure statements, or collateral release.',
  },
  {
    id: 'vidya-lakshmi-origination',
    name: 'Vidya Lakshmi Portal',
    url: 'https://www.vidyalakshmi.co.in',
    purpose: 'Common education loan application & scholarship discovery',
    validForClosure: false,
    distinctionNote:
      'Used for loan discovery and application tracking. Final closure, NOC, and pledged document release must be processed directly with your lending bank branch/servicing centre.',
  },
]);

export const CLOSURE_VS_ELIGIBILITY_SUBSIDY_DISTINCTIONS = Object.freeze([
  {
    topic: TOPIC_CATEGORIES.EDUCATION_LOAN_CLOSURE,
    inScope: true,
    title: 'Education-Loan Closure, No-Dues & Collateral Release',
    lifecycleStage: 'Post-repayment / Final payoff',
    primaryAuthority: 'Lending Bank Branch / Loan Servicing Centre (with RBI CMS escalation if delayed)',
    keyArtifacts: [
      'Final Zero-Balance Loan Closure Statement',
      'No-Dues Certificate (NDC) / No-Objection Certificate (NOC)',
      'NACH / ECS / Standing Instruction cancellation confirmation',
      'Original pledged title deeds / FD / LIC / NSC release & CERSAI / Sub-Registrar charge satisfaction',
    ],
    summary:
      'Begins once principal, accrued interest, and valid charges are settled in full (or final payoff is scheduled) so the borrower receives formal proof of zero liability and release of all pledged security.',
  },
  {
    topic: TOPIC_CATEGORIES.LOAN_ELIGIBILITY_DISCOVERY,
    inScope: false,
    title: 'Education-Loan Eligibility & Sanction Discovery',
    lifecycleStage: 'Pre-sanction / Admission stage',
    primaryAuthority: 'PM-Vidyalaxmi / Bank Credit Appraisal Team',
    keyArtifacts: [
      'Institution admission letter & fee schedule',
      'Co-borrower income & KYC appraisal',
      'Sanction letter & CGFSEL guarantee check',
    ],
    summary:
      'Evaluates whether an applicant qualifies for an education loan, maximum loan quantum, margin money, or collateral-free thresholds before borrowing—distinct from closing a repaid loan.',
  },
  {
    topic: TOPIC_CATEGORIES.SUBSIDY_DISCOVERY,
    inScope: false,
    title: 'Interest Subsidy Discovery & Moratorium Support (e.g., CSIS / State Schemes)',
    lifecycleStage: 'Active study / Moratorium / Subsidy claim window',
    primaryAuthority: 'Ministry of Education / Canara Bank Nodal Portal / State Nodal Agencies',
    keyArtifacts: [
      'Parental income certificate for EWS eligibility',
      'CSIS / Padho Pardesh / state subsidy claim tracking',
    ],
    summary:
      'Focuses on discovering or applying for government interest-subsidy schemes. During loan closure, only verify whether an already-sanctioned subsidy tranche has been credited into the loan ledger before final payoff.',
  },
]);

const SENSITIVE_PII_PATTERNS = Object.freeze([
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /\b(?:\+91[\s-]?)?[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  {
    name: 'email',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi,
    replacement: '[REDACTED-EMAIL]',
  },
  { name: 'bankOrLoanAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'ifsc', regex: /\b[A-Z]{4}0[A-Z0-9]{6}\b/gi, replacement: '[REDACTED-IFSC]' },
  {
    name: 'credentialOrOtp',
    regex: /\b(?:otp|pin|password|mpin|cvv)\s*[:=#-]?\s*[A-Za-z0-9@#$%*!-]{3,}\b/gi,
    replacement: '[REDACTED-SECRET]',
  },
]);

const PROHIBITED_INPUT_KEYS = Object.freeze([
  'aadhaar',
  'pan',
  'accountnumber',
  'loanaccountnumber',
  'bankaccount',
  'ifsc',
  'password',
  'mpin',
  'otp',
  'pin',
  'phone',
  'mobile',
  'email',
  'deednumber',
]);

function parseIsoDateUtc(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const dt = new Date(ms);
  if (
    Number.isNaN(ms) ||
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return dt;
}

function toIsoDateUtc(date) {
  return date.toISOString().slice(0, 10);
}

function addDaysUtc(date, days) {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}

function isPrivateOrLocalHostname(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (!lower) return true;
  if (lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  if (/^127\./.test(lower) || /^10\./.test(lower) || /^192\.168\./.test(lower)) {
    return true;
  }
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(lower)) {
    return true;
  }
  if (lower === '::1' || lower === '[::1]') {
    return true;
  }
  return false;
}

export function containsSensitivePII(input) {
  if (typeof input !== 'string' || !input.trim()) return false;
  return SENSITIVE_PII_PATTERNS.some((pattern) => {
    pattern.regex.lastIndex = 0;
    return pattern.regex.test(input);
  });
}

export function redactSensitiveText(input) {
  if (typeof input !== 'string') return '';
  let output = input;
  for (const pattern of SENSITIVE_PII_PATTERNS) {
    pattern.regex.lastIndex = 0;
    output = output.replace(pattern.regex, pattern.replacement);
  }
  return output.trim();
}

export function assertNoProhibitedPiiKeys(payload = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Payload must be a non-null object.');
  }
  const flaggedKeys = Object.keys(payload).filter((key) => {
    const normalized = key.toLowerCase().replace(/[^a-z0-9]/g, '');
    return PROHIBITED_INPUT_KEYS.some((blocked) => normalized.includes(blocked));
  });
  return {
    hasProhibitedKeys: flaggedKeys.length > 0,
    flaggedKeys,
  };
}

export function evaluateSourceFreshness(lastVerifiedDate, referenceDate = new Date()) {
  const parsed = parseIsoDateUtc(lastVerifiedDate);
  if (!parsed) {
    return { status: 'unknown', ageDays: null, needsReview: true };
  }
  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const ageDays = Math.floor((refUtc - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, needsReview: true };
  }
  if (ageDays <= 30) {
    return { status: 'fresh', ageDays, needsReview: false };
  }
  if (ageDays <= MAX_SOURCE_AGE_DAYS) {
    return { status: 'aging', ageDays, needsReview: false };
  }
  return { status: 'stale', ageDays, needsReview: true };
}

/**
 * Classifies whether a user query is about post-repayment education-loan closure
 * vs. out-of-scope loan eligibility or interest-subsidy discovery.
 */
export function classifyLoanWorkflowTopic(queryText = '') {
  if (typeof queryText !== 'string' || !queryText.trim()) {
    return {
      topic: TOPIC_CATEGORIES.UNKNOWN,
      inScope: false,
      scopeLabel: 'UNSPECIFIED',
      boundaryMessage: SCOPE_BOUNDARY_NOTICE,
      recommendedAction:
        'Describe whether you are closing a repaid education loan (NOC, final statement, collateral release) or checking new loan eligibility / subsidy schemes.',
    };
  }

  const text = redactSensitiveText(queryText).toLowerCase();

  const hasClosureSignals =
    /\b(clos(?:e|ure|ing)|no[- ]?dues|ndc|noc|collateral\s+release|release\s+(?:of\s+)?(?:collateral|property|deeds?|documents?|security)|pledged|title\s*deed|mortgage\s+(?:release|reconveyance|discharge)|reconveyance|cersai|lien\s+(?:removal|release|lift)|(?:nach|ecs)\s+(?:cancel|stop)|repaid|payoff|foreclos|original\s+(?:property\s+)?documents?|security\s+release|cibil\s+update)\b/.test(
      text
    );
  const hasEligibilitySignals =
    /\b(eligib(?:le|ility)|apply\s+for\s+(?:a\s+)?(?:new\s+)?(?:education\s+)?loan|without\s+collateral|collateral[- ]free|sanction|admission\s+letter|co-?borrower\s+income|margin\s+money|cgfsel|maximum\s+loan\s+amount|interest\s+rate\s+compare|vidyalaxmi\s+apply)\b/.test(
      text
    );
  const hasSubsidySignals =
    /\b(subsidy\s+eligib|discover\s+subsid|csis|padho\s+pardesh|interest\s+subsidy\s+scheme|income\s+ceiling|ews\s+subsidy|scholarship\s+portal)\b/.test(
      text
    );

  if (hasClosureSignals && hasSubsidySignals) {
    return {
      topic: TOPIC_CATEGORIES.MIXED_CLOSURE_AND_SUBSIDY,
      inScope: true,
      scopeLabel: 'CLOSURE_WITH_SUBSIDY_LEDGER_CHECK',
      boundaryMessage:
        'This planner handles loan closure, NOC, and collateral release. For interest-subsidy discovery or fresh scheme claims, use a dedicated CSIS/scholarship guide—only verify that any already-sanctioned subsidy tranche is posted in your loan ledger before final closure.',
      recommendedAction:
        'Reconcile any sanctioned moratorium subsidy credit in the payoff statement first, then proceed with closure, NOC, and collateral release.',
      outOfScopeRedirects: ['csis-interest-subsidy-guide'],
    };
  }

  if (hasClosureSignals && !hasEligibilitySignals) {
    return {
      topic: TOPIC_CATEGORIES.EDUCATION_LOAN_CLOSURE,
      inScope: true,
      scopeLabel: 'IN_SCOPE_LOAN_CLOSURE',
      boundaryMessage:
        'In scope: post-repayment education-loan closure, zero-balance statement, NOC/NDC, and original pledged document / collateral release.',
      recommendedAction:
        'Use the lender-neutral closure checklist, attach your lending bank’s official source link, and track T+0 to T+60 milestones.',
    };
  }

  if (hasSubsidySignals && !hasClosureSignals) {
    return {
      topic: TOPIC_CATEGORIES.SUBSIDY_DISCOVERY,
      inScope: false,
      scopeLabel: 'OUT_OF_SCOPE_SUBSIDY_DISCOVERY',
      boundaryMessage:
        'Out of scope: This query relates to education-loan interest subsidy discovery or scheme eligibility rather than loan closure, NOC, or collateral release.',
      recommendedAction:
        'Consult the CSIS / state interest-subsidy discovery guide instead of the loan closure planner.',
      outOfScopeRedirects: ['csis-interest-subsidy-guide'],
    };
  }

  if (hasEligibilitySignals && !hasClosureSignals) {
    return {
      topic: TOPIC_CATEGORIES.LOAN_ELIGIBILITY_DISCOVERY,
      inScope: false,
      scopeLabel: 'OUT_OF_SCOPE_LOAN_ELIGIBILITY',
      boundaryMessage:
        'Out of scope: This query relates to new education-loan eligibility, sanction criteria, or application portals rather than post-repayment loan closure.',
      recommendedAction:
        'Consult the PM-Vidyalaxmi / education-loan eligibility guide instead of the loan closure planner.',
      outOfScopeRedirects: ['pm-vidyalaxmi-loan-eligibility-explainer'],
    };
  }

  if (hasClosureSignals && hasEligibilitySignals) {
    return {
      topic: TOPIC_CATEGORIES.EDUCATION_LOAN_CLOSURE,
      inScope: true,
      scopeLabel: 'CLOSURE_PRIORITIZED_BOUNDARY_APPLIED',
      boundaryMessage: SCOPE_BOUNDARY_NOTICE,
      recommendedAction:
        'Proceed only with the post-repayment closure, NOC, and collateral release steps here; use a separate loan-eligibility guide for fresh borrowing questions.',
    };
  }

  return {
    topic: TOPIC_CATEGORIES.UNKNOWN,
    inScope: false,
    scopeLabel: 'NEEDS_CLARIFICATION',
    boundaryMessage: SCOPE_BOUNDARY_NOTICE,
    recommendedAction:
      'Specify whether you need post-repayment closure (NOC, statement, collateral release) or pre-sanction loan eligibility / subsidy information.',
  };
}

const VALID_PORTAL_TYPES = Object.freeze([
  'loan_closure_portal',
  'grievance_pno_directory',
  'branch_locator',
  'schedule_of_charges',
  'general_official_page',
]);

/**
 * Creates and validates a bank-specific official source-link slot.
 * Never fabricates unverified bank URLs; supports a clean unconfigured slot
 * or validates a user/operator-supplied official HTTPS bank URL.
 */
export function createBankSourceLinkSlot(input = {}, referenceDate = new Date()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Bank source-link slot input must be an object.');
  }

  const piiCheck = assertNoProhibitedPiiKeys(input);
  const bankName = redactSensitiveText(String(input.bankName || '')).slice(0, 100);
  const branchOrZoneLabel = redactSensitiveText(String(input.branchOrZoneLabel || '')).slice(0, 100);
  const portalType = VALID_PORTAL_TYPES.includes(input.portalType)
    ? input.portalType
    : 'loan_closure_portal';
  const rawUrl = typeof input.sourceUrl === 'string' ? input.sourceUrl.trim() : '';
  const lastVerified = typeof input.lastVerified === 'string' ? input.lastVerified.trim() : '';
  const notes = redactSensitiveText(String(input.notes || '')).slice(0, 240);

  const validationErrors = [];
  if (piiCheck.hasProhibitedKeys) {
    validationErrors.push(
      `Prohibited PII field(s) rejected in source slot: ${piiCheck.flaggedKeys.join(', ')}.`
    );
  }
  if (containsSensitivePII(input.bankName || '') || containsSensitivePII(input.sourceUrl || '')) {
    validationErrors.push('Bank source slot must not contain personal phone, email, Aadhaar, PAN, or account numbers.');
  }

  if (!rawUrl) {
    return {
      slotId: 'bank-specific-source-slot',
      bankName: bankName || '[LENDING BANK NAME - FILL OFFLINE]',
      branchOrZoneLabel: branchOrZoneLabel || '[HOME BRANCH / RACPC / SERVICING CENTRE - FILL OFFLINE]',
      portalType,
      sourceUrl: null,
      isConfigured: false,
      isValid: validationErrors.length === 0,
      linkStatus: validationErrors.length === 0 ? 'awaiting_bank_link' : 'invalid_input',
      lastVerified: lastVerified || null,
      freshness: lastVerified ? evaluateSourceFreshness(lastVerified, referenceDate) : null,
      notes,
      validationErrors,
      placeholderGuidance:
        'Attach your lending bank’s official HTTPS loan-closure, NOC request, or Principal Nodal Officer (PNO) URL here. Verify the domain matches your bank before relying on it.',
    };
  }

  let parsed = null;
  try {
    parsed = new URL(rawUrl);
  } catch {
    validationErrors.push('Bank source URL must be a valid absolute URL starting with https://.');
  }

  if (parsed) {
    if (parsed.protocol !== 'https:') {
      validationErrors.push('Bank source URL must use https:// (insecure or non-web schemes are rejected).');
    }
    if (parsed.username || parsed.password) {
      validationErrors.push('Bank source URL must not contain embedded credentials.');
    }
    if (isPrivateOrLocalHostname(parsed.hostname)) {
      validationErrors.push('Bank source URL cannot point to localhost or a private network address.');
    }
  }

  const freshness = lastVerified ? evaluateSourceFreshness(lastVerified, referenceDate) : null;
  const isValid = validationErrors.length === 0;

  return {
    slotId: 'bank-specific-source-slot',
    bankName: bankName || (parsed ? parsed.hostname : '[LENDING BANK NAME - FILL OFFLINE]'),
    branchOrZoneLabel: branchOrZoneLabel || '[HOME BRANCH / RACPC / SERVICING CENTRE - FILL OFFLINE]',
    portalType,
    sourceUrl: isValid ? parsed.toString() : null,
    hostname: isValid && parsed ? parsed.hostname : null,
    isConfigured: isValid,
    isValid,
    linkStatus: isValid ? 'configured_valid' : 'invalid_url',
    lastVerified: lastVerified || null,
    freshness,
    notes,
    validationErrors,
    placeholderGuidance: isValid
      ? 'Confirm this HTTPS domain matches your official lending bank portal before submitting any closure request.'
      : 'Fix the validation error(s) and supply an official HTTPS bank URL.',
  };
}

export const LENDER_NEUTRAL_CLOSURE_CHECKLIST = Object.freeze([
  {
    id: 'chk-payoff-quote-and-interest',
    stage: CHECKLIST_STAGES.PRE_CLOSURE_RECONCILIATION,
    order: 1,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Confirm exact payoff figure including accrued daily interest',
    detail:
      'Request the exact closure/settlement amount for your target payoff date (interest accrues daily until closure, so paying only the last EMI can leave residual rupees/paise and keep the loan open).',
  },
  {
    id: 'chk-sanctioned-subsidy-and-charges-audit',
    stage: CHECKLIST_STAGES.PRE_CLOSURE_RECONCILIATION,
    order: 2,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Audit ledger for any already-sanctioned subsidy or residual charges',
    detail:
      'Verify that any previously sanctioned moratorium interest subsidy (if applicable), bounce/penal fee reversals, or insurance/margin adjustments are already posted before final payoff.',
  },
  {
    id: 'chk-final-payoff-and-ack',
    stage: CHECKLIST_STAGES.CLOSURE_SUBMISSION,
    order: 3,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Pay full settlement amount and obtain dated closure acknowledgement',
    detail:
      'Submit the written/online loan closure request referencing your masked loan account `[FILL OFFLINE]` and save the transaction receipt plus dated bank acknowledgement / service-request ID.',
  },
  {
    id: 'chk-nach-ecs-cancellation',
    stage: CHECKLIST_STAGES.CLOSURE_SUBMISSION,
    order: 4,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Cancel active NACH / ECS / auto-debit standing instructions',
    detail:
      'Ensure the lender cancels all recurring NACH/ECS/SI mandates linked to the education loan and verify no post-closure auto-debit is scheduled for the next billing cycle.',
  },
  {
    id: 'chk-zero-balance-statement',
    stage: CHECKLIST_STAGES.NOC_AND_STATEMENT,
    order: 5,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Obtain final Zero-Balance / Closed-Status Account Statement',
    detail:
      'Collect the stamped or digitally signed final repayment ledger showing ₹0.00 principal, ₹0.00 accrued interest, ₹0.00 charges, and account status `CLOSED`.',
  },
  {
    id: 'chk-no-dues-certificate',
    stage: CHECKLIST_STAGES.NOC_AND_STATEMENT,
    order: 6,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Collect formal No-Dues Certificate (NDC) / NOC',
    detail:
      'Verify the NDC/NOC lists borrower & co-borrower names `[FILL OFFLINE]`, masked loan reference, closure date, and unequivocal confirmation that no further dues remain.',
  },
  {
    id: 'chk-original-property-title-deeds',
    stage: CHECKLIST_STAGES.COLLATERAL_AND_CHARGE_RELEASE,
    order: 7,
    mandatory: true,
    applicableSecurities: [SECURITY_TYPES.IMMOVABLE_PROPERTY],
    title: 'Inspect and collect all original pledged property title deeds within 30 days',
    detail:
      'Cross-check every original document listed on the initial Document Deposit / List of Title Deeds (LOD) receipt (sale deed, mother deeds, tax/EC originals) and sign handover acknowledgement only after verifying completeness.',
  },
  {
    id: 'chk-mortgage-and-cersai-release',
    stage: CHECKLIST_STAGES.COLLATERAL_AND_CHARGE_RELEASE,
    order: 8,
    mandatory: true,
    applicableSecurities: [SECURITY_TYPES.IMMOVABLE_PROPERTY],
    title: 'Obtain registered mortgage reconveyance / release & CERSAI satisfaction',
    detail:
      'For registered mortgages, execute the Release/Reconveyance Deed with the bank representative at the Sub-Registrar office; for equitable/all mortgages, obtain confirmation that the bank filed CERSAI security-interest satisfaction.',
  },
  {
    id: 'chk-movable-security-lien-removal',
    stage: CHECKLIST_STAGES.COLLATERAL_AND_CHARGE_RELEASE,
    order: 9,
    mandatory: true,
    applicableSecurities: [SECURITY_TYPES.MOVABLE_FINANCIAL_SECURITY],
    title: 'Remove bank lien / re-assign pledged FD, LIC policy, NSC/KVP, or shares',
    detail:
      'Collect original FD receipts/NSCs/LIC policy bond, bank lien-removal letter, and insurer/post-office re-assignment endorsement within the RBI 30-day release window.',
  },
  {
    id: 'chk-guarantor-and-academic-doc-check',
    stage: CHECKLIST_STAGES.COLLATERAL_AND_CHARGE_RELEASE,
    order: 10,
    mandatory: false,
    applicableSecurities: [SECURITY_TYPES.UNSECURED],
    title: 'Confirm guarantor discharge and return of any retained original certificates',
    detail:
      'Even for unsecured / CGFSEL-covered education loans, confirm third-party guarantor liability stands discharged in the NOC and retrieve any original documents if retained at sanction.',
  },
  {
    id: 'chk-credit-bureau-closure-audit',
    stage: CHECKLIST_STAGES.POST_CLOSURE_VERIFICATION,
    order: 11,
    mandatory: true,
    applicableSecurities: ['all'],
    title: 'Verify loan reports as Closed (₹0 balance) on credit bureaus',
    detail:
      'Within 30–45 days of closure, check your credit report (CIBIL/Experian/Equifax/CRIF) to confirm the education loan status is `Closed` and not `Settled` or `Active`, raising a dispute with your NOC if mismatched.',
  },
]);

/**
 * Builds a lender-neutral closure checklist filtered for the borrower's security type
 * and paired with the bank-specific source-link slot.
 */
export function buildLenderNeutralClosureChecklist({
  securityType = SECURITY_TYPES.UNSECURED,
  completedIds = [],
  customNotes = '',
  bankSourceSlot = null,
} = {}) {
  const validSecurity = Object.values(SECURITY_TYPES).includes(securityType)
    ? securityType
    : SECURITY_TYPES.UNSECURED;
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);

  const items = LENDER_NEUTRAL_CLOSURE_CHECKLIST.filter(
    (item) =>
      item.applicableSecurities.includes('all') ||
      item.applicableSecurities.includes(validSecurity)
  ).map((item) => ({
    ...item,
    completed: completedSet.has(item.id),
  }));

  const totalItems = items.length;
  const completedCount = items.filter((i) => i.completed).length;
  const mandatoryItems = items.filter((i) => i.mandatory);
  const mandatoryTotal = mandatoryItems.length;
  const mandatoryCompleted = mandatoryItems.filter((i) => i.completed).length;
  const completionPercent = totalItems === 0 ? 0 : Math.round((completedCount / totalItems) * 100);

  const sanitizedNotes = redactSensitiveText(String(customNotes || '')).slice(0, 300);
  const resolvedSlot =
    bankSourceSlot && bankSourceSlot.slotId === 'bank-specific-source-slot'
      ? bankSourceSlot
      : createBankSourceLinkSlot(bankSourceSlot || {});

  return {
    securityType: validSecurity,
    lenderNeutral: true,
    bankSourceSlot: resolvedSlot,
    items,
    summary: {
      totalItems,
      completedCount,
      mandatoryTotal,
      mandatoryCompleted,
      completionPercent,
      allMandatoryComplete: mandatoryCompleted === mandatoryTotal,
    },
    localNotes: sanitizedNotes,
    notesRedacted: containsSensitivePII(customNotes || ''),
  };
}

export const DOCUMENT_REQUEST_GUIDES = Object.freeze([
  {
    documentType: REQUEST_DOCUMENT_TYPES.FINAL_ACCOUNT_STATEMENT,
    title: 'How to Request the Final Zero-Balance Account Statement',
    criticalRule:
      'An EMI payment receipt proves only a single remittance; always obtain the full closure ledger showing ₹0.00 balance and `CLOSED` status.',
    whereToRequest: [
      'Home branch / Retail Asset Centralised Processing Centre (RACPC / Education Loan Cell)',
      'Lending bank’s official netbanking/mobile loan-servicing portal or official customer-care email',
    ],
    whatToAskFor: [
      'Exact payoff calculation up to the payment value date (preventing residual accrued interest from keeping the account open)',
      'Complete repayment & interest-ledger statement from first disbursement to closure',
      'Stamped or digitally authenticated statement explicitly showing ₹0.00 outstanding principal, interest, and charges, plus account status `CLOSED`',
    ],
    preparationSteps: [
      'Check if any sanctioned moratorium subsidy or fee refund is still pending posting before paying the final rupee.',
      'Pay the exact closure quote on the same day it is generated.',
      'Request the closed-status statement at the counter or download it once the closure batch runs (typically T+1 to T+7 days).',
    ],
  },
  {
    documentType: REQUEST_DOCUMENT_TYPES.NO_DUES_CERTIFICATE,
    title: 'How to Request a No-Dues Certificate (NDC / NOC)',
    criticalRule:
      'Never skip the formal NOC/NDC—it is your primary proof against future recovery errors, NACH debits, or credit-bureau mismatches.',
    whereToRequest: [
      'Home branch manager / Loan servicing desk (with written application and dated acknowledgement)',
      'Lending bank’s official online service-request / document-dispatch portal (use the bank-specific source-link slot)',
    ],
    whatToAskFor: [
      'Formal No-Dues Certificate (NDC) / Loan Closure Letter on bank letterhead or digitally signed PDF',
      'Explicit mention of borrower & co-borrower names `[FILL OFFLINE]`, masked loan reference, full repayment date, and zero remaining liability',
      'Written confirmation that NACH / ECS / standing instructions stand cancelled and guarantor obligations (if any) are discharged',
    ],
    preparationSteps: [
      'Submit a written or portal request referencing your final payment UTR/receipt and masked loan reference.',
      'Insist on a dated acknowledgement slip or ticket/service-request number.',
      'Follow up at T+15 days if not issued digitally or by post, and retain copies indefinitely with your final statement.',
    ],
  },
  {
    documentType: REQUEST_DOCUMENT_TYPES.PLEDGED_DOCUMENTS_AND_COLLATERAL,
    title: 'How to Request Return of Original Pledged Documents & Collateral Release',
    criticalRule:
      'Under RBI Directions (RBI/2023-24/60, effective Dec 1, 2023), banks must release all original movable/immovable property documents and remove registry charges within 30 days of full repayment/settlement.',
    whereToRequest: [
      'Originating/servicing branch or designated central collateral-custody branch notified by the bank',
      'Sub-Registrar Office (only where a registered mortgage requires a bank-executed Release / Reconveyance Deed)',
    ],
    whatToAskFor: [
      'All original documents recorded on your initial List of Title Deeds (LOD) / collateral pledge receipt',
      'Signed discharge/lien-removal letter for pledged FD, NSC/KVP, LIC policy, or other movable security',
      'Filing of CERSAI security-interest satisfaction and execution of mortgage reconveyance/release deed (for immovable property)',
    ],
    preparationSteps: [
      'Verify before visiting whether your bank delivers original deeds at the home branch or a designated custody hub, and whether all co-mortgagors/legal heirs need to sign or provide authorization.',
      'Carry valid government photo ID (keep sensitive ID numbers offline) and your original LOD/deposit acknowledgement.',
      'Inspect every original page and signature before signing the handover receipt; if any document is missing or damaged, record a written objection immediately.',
      'If release exceeds 30 days from full repayment without valid cause, cite RBI/2023-24/60 (₹5,000/day compensation rule for property documents; note an extra 30-day window applies if the bank must assist in obtaining duplicate copies for lost/damaged deeds).',
    ],
  },
]);

export function getDocumentRequestGuides(documentType = null) {
  if (!documentType) return DOCUMENT_REQUEST_GUIDES;
  return DOCUMENT_REQUEST_GUIDES.filter((g) => g.documentType === documentType);
}

export const CLOSURE_MILESTONE_DEFINITIONS = Object.freeze([
  {
    id: 'milestone-t0-payoff',
    dayOffset: 0,
    label: 'T+0: Full Repayment Settled & Closure Acknowledgement Obtained',
    statutory: false,
    applicableSecurities: ['all'],
    action:
      'Pay exact closure quote, submit NOC & collateral-release request, and save dated acknowledgement/ticket reference.',
  },
  {
    id: 'milestone-t7-statement-nach',
    dayOffset: 7,
    label: 'T+7 Days: Verify Zero-Balance Closed Statement & NACH/ECS Cancellation',
    statutory: false,
    applicableSecurities: ['all'],
    action:
      'Confirm loan status shows `CLOSED` with ₹0.00 balance and verify auto-debit/NACH/ECS mandates are cancelled before the next EMI date.',
  },
  {
    id: 'milestone-t15-noc-collateral-followup',
    dayOffset: 15,
    label: 'T+15 Days: Follow Up on NOC/NDC & Collateral Dispatch Status',
    statutory: false,
    applicableSecurities: ['all'],
    action:
      'If NOC or pledged documents have not arrived, send the Day-15 written follow-up referencing your T+0 acknowledgement.',
  },
  {
    id: 'milestone-t30-rbi-statutory-deadline',
    dayOffset: 30,
    label: 'T+30 Days: RBI Mandatory Deadline for Pledged Document & Charge Release',
    statutory: true,
    applicableSecurities: ['all'],
    action:
      'Under RBI/2023-24/60, original property documents must be returned and registry charges removed within 30 days of full settlement. Send the Day-30 statutory notice immediately if unreleased.',
  },
  {
    id: 'milestone-t45-registry-credit-check',
    dayOffset: 45,
    label: 'T+45 Days: Verify CERSAI / Mortgage Release & Credit Bureau Closure Update',
    statutory: false,
    applicableSecurities: ['all'],
    action:
      'Confirm CERSAI/Sub-Registrar charge satisfaction (if secured) and verify credit bureau reports show `Closed` with ₹0 balance.',
  },
  {
    id: 'milestone-t60-pno-rbi-ombudsman',
    dayOffset: 60,
    label: 'T+60 Days: Escalate to Bank Principal Nodal Officer (PNO) & RBI Ombudsman',
    statutory: true,
    applicableSecurities: ['all'],
    action:
      'If unresolved 30 days after lodging a written bank complaint (or if RBI ₹5,000/day property-document delay compensation is unpaid), escalate on https://cms.rbi.org.in.',
  },
]);

/**
 * Generates deterministic reminder milestones anchored to a repayment date (YYYY-MM-DD).
 */
export function buildClosureReminderMilestones({
  repaymentDate,
  securityType = SECURITY_TYPES.UNSECURED,
  completedMilestoneIds = [],
  referenceDate = new Date(),
} = {}) {
  const parsedRepayment = parseIsoDateUtc(repaymentDate);
  if (!parsedRepayment) {
    throw new Error('repaymentDate must be a valid YYYY-MM-DD date.');
  }
  const validSecurity = Object.values(SECURITY_TYPES).includes(securityType)
    ? securityType
    : SECURITY_TYPES.UNSECURED;
  const completedSet = new Set(Array.isArray(completedMilestoneIds) ? completedMilestoneIds : []);

  const refUtcMs = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const daysSinceRepayment = Math.floor(
    (refUtcMs - parsedRepayment.getTime()) / (1000 * 60 * 60 * 24)
  );

  const milestones = CLOSURE_MILESTONE_DEFINITIONS.filter(
    (m) =>
      m.applicableSecurities.includes('all') || m.applicableSecurities.includes(validSecurity)
  ).map((def) => {
    const dueDateObj = addDaysUtc(parsedRepayment, def.dayOffset);
    const dueMs = dueDateObj.getTime();
    const diffDays = Math.floor((dueMs - refUtcMs) / (1000 * 60 * 60 * 24));
    const completed = completedSet.has(def.id);

    let status;
    if (completed) {
      status = 'completed';
    } else if (diffDays < 0) {
      status = 'overdue';
    } else if (diffDays === 0) {
      status = 'due_today';
    } else {
      status = 'upcoming';
    }

    return {
      ...def,
      dueDate: toIsoDateUtc(dueDateObj),
      completed,
      status,
      daysRemaining: diffDays > 0 ? diffDays : 0,
      daysOverdue: diffDays < 0 && !completed ? Math.abs(diffDays) : 0,
    };
  });

  const rbiDeadlineMilestone = milestones.find(
    (m) => m.id === 'milestone-t30-rbi-statutory-deadline'
  );
  const hasCollateralDocs =
    validSecurity === SECURITY_TYPES.IMMOVABLE_PROPERTY ||
    validSecurity === SECURITY_TYPES.MOVABLE_FINANCIAL_SECURITY;
  const rbi30DayDeadlineBreached =
    Boolean(rbiDeadlineMilestone && !rbiDeadlineMilestone.completed) &&
    daysSinceRepayment > RBI_COLLATERAL_RELEASE_TAT_DAYS;
  const estimatedDelayDaysBeyond30 =
    rbi30DayDeadlineBreached
      ? daysSinceRepayment - RBI_COLLATERAL_RELEASE_TAT_DAYS
      : 0;

  return {
    repaymentDate: toIsoDateUtc(parsedRepayment),
    referenceDate: toIsoDateUtc(new Date(refUtcMs)),
    securityType: validSecurity,
    daysSinceRepayment,
    rbiStatutoryTatDays: RBI_COLLATERAL_RELEASE_TAT_DAYS,
    rbi30DayDeadlineBreached,
    estimatedDelayDaysBeyond30,
    potentialPropertyDocCompensationInr:
      validSecurity === SECURITY_TYPES.IMMOVABLE_PROPERTY && rbi30DayDeadlineBreached
        ? estimatedDelayDaysBeyond30 * RBI_PROPERTY_DOC_DELAY_PENALTY_INR_PER_DAY
        : 0,
    collateralReleaseApplicable: hasCollateralDocs,
    milestones,
  };
}

/**
 * Generates a local-only, lender-neutral follow-up letter template with [FILL OFFLINE]
 * placeholders and automatic PII redaction on user-supplied notes.
 */
export function generateClosureFollowUpLetter({
  templateType = LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS,
  bankName = '',
  branchName = '',
  securityType = SECURITY_TYPES.UNSECURED,
  repaymentDate = '',
  acknowledgementRef = '',
  bankSourceSlot = null,
  additionalNotes = '',
} = {}) {
  const validTemplate = Object.values(LETTER_TEMPLATE_TYPES).includes(templateType)
    ? templateType
    : LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS;
  const validSecurity = Object.values(SECURITY_TYPES).includes(securityType)
    ? securityType
    : SECURITY_TYPES.UNSECURED;

  const safeBank = redactSensitiveText(String(bankName || '')).slice(0, 100) || '[LENDING BANK NAME - FILL OFFLINE]';
  const safeBranch = redactSensitiveText(String(branchName || '')).slice(0, 100) || '[BRANCH / LOAN SERVICING CENTRE - FILL OFFLINE]';
  const safeRepaymentDate = parseIsoDateUtc(repaymentDate)
    ? repaymentDate.trim()
    : '[FULL REPAYMENT DATE - FILL OFFLINE]';
  const safeAckRef =
    redactSensitiveText(String(acknowledgementRef || '')).slice(0, 60) ||
    '[PREVIOUS REQUEST / ACKNOWLEDGEMENT REF - FILL OFFLINE]';
  const safeNotes = redactSensitiveText(String(additionalNotes || '')).slice(0, 300);

  const collateralClauseBySecurity = {
    [SECURITY_TYPES.IMMOVABLE_PROPERTY]:
      '3. Return of all original pledged immovable property title deeds/documents per the List of Title Deeds (LOD) receipt, plus CERSAI charge satisfaction and registered mortgage release/reconveyance (as applicable).',
    [SECURITY_TYPES.MOVABLE_FINANCIAL_SECURITY]:
      '3. Release of pledged movable/financial securities ([FD / LIC POLICY / NSC / KVP DETAILS - FILL OFFLINE]) with bank lien-removal and re-assignment endorsement.',
    [SECURITY_TYPES.UNSECURED]:
      '3. Confirmation of guarantor discharge (if any) and return of any original academic/supporting records retained at sanction.',
  };

  const resolvedSlot =
    bankSourceSlot && bankSourceSlot.slotId === 'bank-specific-source-slot'
      ? bankSourceSlot
      : createBankSourceLinkSlot(bankSourceSlot || {});

  const subjectMap = {
    [LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS]:
      `Request for Education Loan Closure Statement, No-Dues Certificate (NOC) & Collateral Release – [LOAN REF - FILL OFFLINE]`,
    [LETTER_TEMPLATE_TYPES.DAY_15_REMINDER]:
      `Follow-Up Reminder (Day 15): Pending Education Loan NOC & Pledged Document Release – Ref ${safeAckRef}`,
    [LETTER_TEMPLATE_TYPES.DAY_30_STATUTORY_NOTICE]:
      `Urgent Statutory Reminder (30+ Days Elapsed): Release of Original Documents & NOC under RBI/2023-24/60 – Ref ${safeAckRef}`,
    [LETTER_TEMPLATE_TYPES.PNO_OMBUDSMAN_ESCALATION]:
      `Escalation to Principal Nodal Officer (PNO): Unresolved Education Loan Closure / Document Release – Ref ${safeAckRef}`,
  };

  const openingParagraphMap = {
    [LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS]: `I/We confirm that the education loan account [LOAN_ACCOUNT_NUMBER - FILL OFFLINE] with ${safeBank} (${safeBranch}) has been repaid in full on ${safeRepaymentDate} (Payment Reference: [PAYMENT_UTR_REF - FILL OFFLINE]).`,
    [LETTER_TEMPLATE_TYPES.DAY_15_REMINDER]: `Further to full repayment on ${safeRepaymentDate} and our closure request (${safeAckRef}), 15 days have elapsed and we await issuance of the closed-loan statement, No-Dues Certificate, and collateral release confirmation.`,
    [LETTER_TEMPLATE_TYPES.DAY_30_STATUTORY_NOTICE]: `Despite full repayment/settlement of the education loan on ${safeRepaymentDate} and our earlier request (${safeAckRef}), more than 30 days have elapsed without completion of document release / closure confirmation. Under RBI Directions RBI/2023-24/60 (DoR.MCS.REC.38/01.01.001/2023-24), Regulated Entities must release all original movable/immovable property documents and remove registry charges within 30 days of full repayment, failing which delay compensation (₹5,000/day for delayed property documents) applies.`,
    [LETTER_TEMPLATE_TYPES.PNO_OMBUDSMAN_ESCALATION]: `This is a formal escalation to the Grievance Redressal Officer / Principal Nodal Officer of ${safeBank}. Our education loan was repaid in full on ${safeRepaymentDate} (earlier reference: ${safeAckRef}), yet the NOC, zero-balance statement, and/or original pledged documents remain pending beyond statutory timelines. Kindly resolve this within the RBI Integrated Ombudsman Scheme (RB-IOS 2021) 30-day window and confirm applicable delay compensation, failing which we will escalate the matter to the RBI Ombudsman (https://cms.rbi.org.in).`,
  };

  const addressee =
    validTemplate === LETTER_TEMPLATE_TYPES.PNO_OMBUDSMAN_ESCALATION
      ? `To,\nThe Principal Nodal Officer / Grievance Redressal Officer,\n${safeBank}\n(${safeBranch})`
      : `To,\nThe Branch Manager / Education Loan Servicing Desk,\n${safeBank}\n${safeBranch}`;

  const lines = [
    addressee,
    '',
    `Date: [DATE - FILL OFFLINE]`,
    `Subject: ${subjectMap[validTemplate]}`,
    '',
    'Dear Sir/Madam,',
    '',
    openingParagraphMap[validTemplate],
    '',
    'Kindly issue and complete the following closure deliverables at the earliest:',
    '1. Final Zero-Balance Account Statement showing ₹0.00 outstanding principal, interest, and charges, and account status as CLOSED.',
    '2. Formal No-Dues Certificate (NDC) / No-Objection Certificate (NOC) confirming full satisfaction of dues and cancellation of all active NACH / ECS / auto-debit mandates.',
    collateralClauseBySecurity[validSecurity],
    '4. Timely closure reporting to credit information bureaus (CIBIL/Experian/Equifax/CRIF) reflecting status `Closed`.',
  ];

  if (safeNotes) {
    lines.push('', `Additional Context (Redacted Local Note): ${safeNotes}`);
  }

  if (resolvedSlot.isConfigured && resolvedSlot.sourceUrl) {
    lines.push('', `Bank Official Reference URL Recorded: ${resolvedSlot.sourceUrl}`);
  }

  lines.push(
    '',
    'Please provide a dated written acknowledgement / ticket number for this communication.',
    '',
    'Yours faithfully,',
    '[BORROWER_FULL_NAME - FILL OFFLINE]',
    'Co-Borrower / Mortgagor (if applicable): [CO_BORROWER_NAME - FILL OFFLINE]',
    'Masked Loan Reference: [MASKED_LOAN_REF - FILL OFFLINE]',
    'Contact Details: [PHONE / EMAIL - FILL OFFLINE]'
  );

  return {
    templateType: validTemplate,
    securityType: validSecurity,
    localOnly: true,
    containsOfflinePlaceholders: true,
    subject: subjectMap[validTemplate],
    body: lines.join('\n'),
    redactedNotesApplied: containsSensitivePII(additionalNotes || ''),
    bankSourceSlot: resolvedSlot,
    officialReferences: OFFICIAL_CLOSURE_REGULATORY_SOURCES.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url,
      circularRef: s.circularRef,
    })),
  };
}

/**
 * Orchestrates the complete Education-Loan Closure, No-Dues Certificate, and
 * Collateral Release Planner output.
 */
export function buildEducationLoanClosurePlan({
  query = '',
  securityType = SECURITY_TYPES.UNSECURED,
  repaymentDate = '',
  completedChecklistIds = [],
  completedMilestoneIds = [],
  bankSourceInput = {},
  templateType = LETTER_TEMPLATE_TYPES.INITIAL_CLOSURE_NOC_AND_DOCS,
  acknowledgementRef = '',
  customNotes = '',
  referenceDate = new Date(),
} = {}) {
  const topicClassification = query ? classifyLoanWorkflowTopic(query) : null;
  const bankSourceSlot = createBankSourceLinkSlot(bankSourceInput, referenceDate);
  const checklist = buildLenderNeutralClosureChecklist({
    securityType,
    completedIds: completedChecklistIds,
    customNotes,
    bankSourceSlot,
  });
  const milestones = repaymentDate
    ? buildClosureReminderMilestones({
        repaymentDate,
        securityType,
        completedMilestoneIds,
        referenceDate,
      })
    : null;
  const followUpLetter = generateClosureFollowUpLetter({
    templateType,
    bankName: bankSourceSlot.isConfigured ? bankSourceSlot.bankName : bankSourceInput.bankName,
    branchName: bankSourceInput.branchOrZoneLabel,
    securityType,
    repaymentDate,
    acknowledgementRef,
    bankSourceSlot,
    additionalNotes: customNotes,
  });

  const officialSources = OFFICIAL_CLOSURE_REGULATORY_SOURCES.map((source) => ({
    ...source,
    freshness: evaluateSourceFreshness(source.lastVerified, referenceDate),
  }));

  return {
    metadata: ISSUE_3278_METADATA,
    privacyNotice: PRIVACY_AND_OFFLINE_NOTICE,
    scopeBoundaryNotice: SCOPE_BOUNDARY_NOTICE,
    topicClassification,
    distinctions: CLOSURE_VS_ELIGIBILITY_SUBSIDY_DISTINCTIONS,
    outOfScopePortals: OUT_OF_SCOPE_PORTAL_BOUNDARIES,
    bankSourceSlot,
    checklist,
    documentRequestGuides: DOCUMENT_REQUEST_GUIDES,
    milestones,
    milestoneDefinitions: CLOSURE_MILESTONE_DEFINITIONS,
    followUpLetter,
    officialSources,
  };
}
