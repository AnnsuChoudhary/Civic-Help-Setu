/**
 * Reusable, versioned schemas, validators, freshness checks, and progress migration
 * for Digital Public Service Reliability Quest (#3558).
 *
 * Designed so contributors can add levels as pure data modules without hard-coding UI screens.
 */

export const SCHEMA_VERSIONS = Object.freeze({
  scenario: '1.0.0',
  level: '1.0.0',
  hint: '1.0.0',
  scoring: '1.0.0',
  progress: '1.0.0',
});

export const STALE_SOURCE_DAYS = 180;

export const FAILURE_CATEGORY_IDS = Object.freeze([
  'browser',
  'network',
  'portal_outage',
  'missing_field',
  'backend_status',
]);

export const CLUE_CHANNEL_IDS = Object.freeze([
  'browser',
  'network',
  'form',
  'portal_status',
  'backend',
]);

export const HINT_TIERS = Object.freeze([
  'nudge',
  'evidence_pointer',
  'elimination',
]);

export const STAGE_KEYS = Object.freeze([
  'inspect',
  'diagnose',
  'action',
  'support',
  'debrief',
]);

export const FAILURE_CATEGORIES = Object.freeze({
  browser: {
    id: 'browser',
    label: 'Browser / Device Issue',
    plainLabel: 'Problem in your browser or device',
    shortDescription: 'Stale cache, blocked cookies/storage, popup blocker, outdated session token, or browser extension interfering with the page.',
    plainDescription: 'The website itself is up, but something stored or blocked inside your browser is stopping the form from working.',
    typicalSignals: ['Session loop or stale cache error', 'Works in a fresh/private window', 'Blocked storage or script error'],
    defaultSafeRetry: [
      'Save or note any visible draft text before reloading.',
      'Try an updated browser or private window with extensions paused.',
      'Clear site cookies/cache only for that portal, then sign in once.',
    ],
    defaultNeverDo: [
      'Never install unknown browser extensions promising faster submissions.',
      'Never share your password or OTP with a helper or cafe operator.',
    ],
    defaultSupportPath: 'Portal browser-compatibility FAQ or official helpdesk using error code only (no passwords or OTPs).',
  },
  network: {
    id: 'network',
    label: 'Local Network / Connectivity',
    plainLabel: 'Problem with your internet connection',
    shortDescription: 'Offline device, weak mobile signal, DNS lookup failure, captive Wi-Fi portal, or request timeout on the local link.',
    plainDescription: 'Your phone or computer could not reach the portal smoothly because the internet connection dropped or slowed down.',
    typicalSignals: ['Request timed out before server reply', 'DNS or offline error across other sites', 'Weak signal or captive Wi-Fi login'],
    defaultSafeRetry: [
      'Check if another safe informational page loads first.',
      'Switch to a stable network (avoid untrusted public Wi-Fi for sensitive services).',
      'Wait 30-60 seconds before retrying so uploads do not duplicate.',
    ],
    defaultNeverDo: [
      'Never keep tapping Submit repeatedly while offline or timing out.',
      'Never share sensitive details over unknown public hotspots.',
    ],
    defaultSupportPath: 'Check offline draft status; if the deadline is near, contact the official helpdesk or local service desk with the timestamp only.',
  },
  portal_outage: {
    id: 'portal_outage',
    label: 'Portal Outage / Maintenance',
    plainLabel: 'The government portal is down or under maintenance',
    shortDescription: 'Scheduled maintenance window, HTTP 502/503/504 service unavailable, gateway overload, or confirmed portal downtime.',
    plainDescription: 'Your device and internet are fine, but the portal itself is closed for repair or overloaded for many users at once.',
    typicalSignals: ['HTTP 502 / 503 / 504 server error', 'Official maintenance or downtime banner', 'Other websites load normally'],
    defaultSafeRetry: [
      'Check the portal notice or official status page for the stated reopening window.',
      'Wait until after the maintenance window and retry once calmly.',
      'Keep a non-personal screenshot of the error banner and timestamp for deadline proof.',
    ],
    defaultNeverDo: [
      'Never trust unofficial social posts asking for fees to bypass maintenance.',
      'Never submit duplicate applications on unofficial lookalike websites.',
    ],
    defaultSupportPath: 'Official portal status/helpdesk notice or designated public service centre (ask whether deadline extensions are officially announced).',
  },
  missing_field: {
    id: 'missing_field',
    label: 'Missing / Invalid Form Field',
    plainLabel: 'A required box or file is missing or in the wrong format',
    shortDescription: 'Unfilled required input, hidden validation message, date/format mismatch, unchecked consent box, or wrong sample file type/size.',
    plainDescription: 'The page is working, but one required box, tick-mark, or sample file needs fixing before the form will send.',
    typicalSignals: ['HTTP 400 / 422 validation feedback', 'Submit button disabled or focuses a field', 'Collapsed section holds a required error'],
    defaultSafeRetry: [
      'Scroll through collapsed sections and check every required indicator (*).',
      'Confirm file type/size limits and date/code formatting requirements.',
      'Fix the single flagged field and submit once.',
    ],
    defaultNeverDo: [
      'Never upload unrequested sensitive IDs or extra personal documents.',
      'Never enter fake values in real official forms just to bypass validation.',
    ],
    defaultSupportPath: 'Official form instructions, field glossary, or helpline guidance on accepted document formats.',
  },
  backend_status: {
    id: 'backend_status',
    label: 'Backend Status / Sync Delay',
    plainLabel: 'The system received it and is still updating the status',
    shortDescription: 'Processing queue backlog, asynchronous acknowledgement sync lag, reconciliation delay, or duplicate-submission lock after a request was already accepted.',
    plainDescription: 'Your request likely reached the system already, but the background check has not finished updating the status screen yet.',
    typicalSignals: ['PENDING_SYNC or processing token shown', 'Reference number exists with delayed receipt', 'Duplicate lock warns not to re-apply'],
    defaultSafeRetry: [
      'Record your non-personal reference/acknowledgement number and timestamp.',
      'Wait for the stated sync window and use "Check Status" instead of submitting again.',
      'Keep only redacted/non-sensitive proof if follow-up is needed.',
    ],
    defaultNeverDo: [
      'Never submit a second identical application or repeat a fee step while status says Pending.',
      'Never send bank details, OTPs, or full IDs in email or chat follow-ups.',
    ],
    defaultSupportPath: 'Official status-check desk or grievance portal citing only the acknowledgement/reference number and date.',
  },
});

export const SCORING_RUBRIC_V1 = Object.freeze({
  id: 'srq-rubric-v1',
  version: SCHEMA_VERSIONS.scoring,
  mode: 'untimed_practice',
  nonCompetitive: true,
  maxTotal: 100,
  hintPenaltyPerHint: 0,
  weights: Object.freeze({
    diagnosis: 40,
    evidence: 20,
    branchAction: 25,
    supportReadiness: 15,
  }),
  nonDeterminationNotice:
    'Learning scores are for untimed practice only. They never measure or infer eligibility, credibility, legal outcomes, or personal risk.',
});

export const SYNTHETIC_CONTENT_NOTICE =
  'Synthetic practice scenario: all portals, logs, statuses, and reference codes are fictional. Never enter real Aadhaar numbers, bank details, passwords, OTPs, or sensitive documents.';

export const NON_COMPETITIVE_NOTICE =
  'Untimed practice mode: take as long as you need. Hints never reduce your learning feedback, and there are no timers, rankings, or pass/fail gates.';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SEMVER_RE = /^\d+\.\d+\.\d+$/;
const PROHIBITED_SCENARIO_PATTERNS = [
  { name: 'AADHAAR_LIKE_DIGITS', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { name: 'PAN_LIKE', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/ },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*/ },
  { name: 'PRIVATE_KEY', regex: /-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i },
];

function isNonEmptyString(val) {
  return typeof val === 'string' && val.trim().length > 0;
}

function parseIsoDateUtc(dateStr) {
  if (!isNonEmptyString(dateStr) || !ISO_DATE_RE.test(dateStr.trim())) return null;
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

/**
 * Evaluates provenance freshness and flags unverified, missing-date, or stale (>180 days) sources.
 */
export function evaluateSourceFreshness(source, referenceDate = new Date()) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'unverified',
      isFlagged: true,
      daysSinceVerified: null,
      reason: 'Source metadata is missing.',
    };
  }

  const refDate =
    referenceDate instanceof Date
      ? new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()))
      : parseIsoDateUtc(String(referenceDate)) || new Date();

  const verifiedDate = parseIsoDateUtc(source.lastVerifiedOn);
  const effectiveDate = parseIsoDateUtc(source.effectiveDate);

  if (source.verified !== true) {
    return {
      status: 'unverified',
      isFlagged: true,
      daysSinceVerified: verifiedDate
        ? Math.floor((refDate.getTime() - verifiedDate.getTime()) / (1000 * 60 * 60 * 24))
        : null,
      reason: source.verificationNote || 'Unverified reference — confirm with the official portal before relying on it.',
    };
  }

  if (!verifiedDate || !effectiveDate) {
    return {
      status: 'missing_date',
      isFlagged: true,
      daysSinceVerified: null,
      reason: 'Missing valid effectiveDate or lastVerifiedOn date (YYYY-MM-DD).',
    };
  }

  const diffDays = Math.floor((refDate.getTime() - verifiedDate.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays > STALE_SOURCE_DAYS) {
    return {
      status: 'stale',
      isFlagged: true,
      daysSinceVerified: diffDays,
      reason: source.staleNote || `Last verified ${diffDays} days ago (exceeds ${STALE_SOURCE_DAYS}-day review window).`,
    };
  }

  return {
    status: 'verified',
    isFlagged: false,
    daysSinceVerified: diffDays,
    reason: `Verified within the last ${STALE_SOURCE_DAYS} days.`,
  };
}

/**
 * Validates a reusable hint object.
 */
export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (!isNonEmptyString(hint.id)) errors.push('Hint requires a non-empty id.');
  if (!HINT_TIERS.includes(hint.tier)) {
    errors.push(`Hint tier "${hint.tier}" must be one of ${HINT_TIERS.join(', ')}.`);
  }
  if (!STAGE_KEYS.includes(hint.stageKey) || hint.stageKey === 'debrief') {
    errors.push(`Hint stageKey "${hint.stageKey}" must be inspect, diagnose, action, or support.`);
  }
  if (!isNonEmptyString(hint.text)) errors.push(`Hint ${hint.id || '(unknown)'} requires text.`);
  if (!isNonEmptyString(hint.plainText)) errors.push(`Hint ${hint.id || '(unknown)'} requires plainText.`);
  if (!Array.isArray(hint.relatedClueIds)) errors.push(`Hint ${hint.id || '(unknown)'} requires relatedClueIds array.`);
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a reusable level metadata object.
 */
export function validateLevel(level) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level metadata must be an object.'] };
  }
  if (!isNonEmptyString(level.id)) errors.push('Level requires a non-empty id.');
  if (!Number.isInteger(level.levelNumber) || level.levelNumber < 1) {
    errors.push('Level requires a positive integer levelNumber.');
  }
  if (!isNonEmptyString(level.label)) errors.push('Level requires a non-empty label.');
  if (!isNonEmptyString(level.plainLabel)) errors.push('Level requires a non-empty plainLabel.');
  if (!Number.isInteger(level.estimatedMinutes) || level.estimatedMinutes < 1) {
    errors.push('Level requires a positive integer estimatedMinutes.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a reusable scoring rubric object.
 */
export function validateScoringRubric(rubric) {
  const errors = [];
  if (!rubric || typeof rubric !== 'object') {
    return { valid: false, errors: ['Scoring rubric must be an object.'] };
  }
  if (!isNonEmptyString(rubric.id)) errors.push('Scoring rubric requires an id.');
  if (!isNonEmptyString(rubric.version) || !SEMVER_RE.test(rubric.version)) {
    errors.push('Scoring rubric requires a semver version (e.g. 1.0.0).');
  }
  if (rubric.nonCompetitive !== true) {
    errors.push('Scoring rubric must set nonCompetitive: true for practice mode.');
  }
  if (!rubric.weights || typeof rubric.weights !== 'object') {
    errors.push('Scoring rubric requires a weights object.');
    return { valid: false, errors };
  }
  const weightSum =
    (Number(rubric.weights.diagnosis) || 0) +
    (Number(rubric.weights.evidence) || 0) +
    (Number(rubric.weights.branchAction) || 0) +
    (Number(rubric.weights.supportReadiness) || 0);
  if (weightSum !== rubric.maxTotal) {
    errors.push(`Scoring weights sum (${weightSum}) must equal maxTotal (${rubric.maxTotal}).`);
  }
  if (!isNonEmptyString(rubric.nonDeterminationNotice)) {
    errors.push('Scoring rubric requires nonDeterminationNotice.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a legal/scheme/official-source provenance record.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source record must be an object.'] };
  }
  ['id', 'title', 'publisher', 'jurisdiction', 'sourceVersion', 'effectiveDate', 'lastVerifiedOn'].forEach((field) => {
    if (!isNonEmptyString(source[field])) {
      errors.push(`Source ${source.id || '(unknown)'} missing required field "${field}".`);
    }
  });
  if (isNonEmptyString(source.effectiveDate) && !parseIsoDateUtc(source.effectiveDate)) {
    errors.push(`Source ${source.id} has invalid effectiveDate "${source.effectiveDate}".`);
  }
  if (isNonEmptyString(source.lastVerifiedOn) && !parseIsoDateUtc(source.lastVerifiedOn)) {
    errors.push(`Source ${source.id} has invalid lastVerifiedOn "${source.lastVerifiedOn}".`);
  }
  if (typeof source.verified !== 'boolean') {
    errors.push(`Source ${source.id} requires boolean verified flag.`);
  }
  if (source.url !== null && source.url !== undefined) {
    if (typeof source.url !== 'string' || !/^https:\/\//.test(source.url)) {
      errors.push(`Source ${source.id} url must be null or an https:// URL.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Scans serialized scenario data to ensure no accidental real sensitive values are checked in.
 */
function scanScenarioForProhibitedPatterns(scenario) {
  const errors = [];
  let serialized;
  try {
    serialized = JSON.stringify(scenario);
  } catch {
    return ['Scenario cannot be serialized cleanly to JSON.'];
  }
  for (const pattern of PROHIBITED_SCENARIO_PATTERNS) {
    if (pattern.regex.test(serialized)) {
      errors.push(`Scenario ${scenario?.id || '(unknown)'} matched prohibited pattern ${pattern.name}.`);
    }
  }
  return errors;
}

/**
 * Validates a full scenario definition against reusable scenario, level, hint, source, and scoring schemas.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!isNonEmptyString(scenario.schemaVersion) || !SEMVER_RE.test(scenario.schemaVersion)) {
    errors.push('Scenario requires semver schemaVersion.');
  }
  if (scenario.synthetic !== true) {
    errors.push(`Scenario ${scenario.id || '(unknown)'} must set synthetic: true.`);
  }
  [
    'id',
    'slug',
    'fictionalPortal',
    'fictionalService',
    'jurisdiction',
    'scenarioDate',
    'title',
    'plainTitle',
    'subtitle',
    'plainSubtitle',
    'journeySummary',
    'plainJourneySummary',
    'symptomBanner',
    'plainSymptomBanner',
    'syntheticCaseRef',
  ].forEach((field) => {
    if (!isNonEmptyString(scenario[field])) {
      errors.push(`Scenario ${scenario.id || '(unknown)'} missing required field "${field}".`);
    }
  });

  if (isNonEmptyString(scenario.scenarioDate) && !parseIsoDateUtc(scenario.scenarioDate)) {
    errors.push(`Scenario ${scenario.id} has invalid scenarioDate "${scenario.scenarioDate}".`);
  }

  const levelCheck = validateLevel(scenario.level);
  errors.push(...levelCheck.errors);

  const rubricCheck = validateScoringRubric(scenario.scoringRubric || SCORING_RUBRIC_V1);
  errors.push(...rubricCheck.errors);

  // Official sources
  const sourceIds = new Set();
  if (!Array.isArray(scenario.officialSources) || scenario.officialSources.length < 1) {
    errors.push(`Scenario ${scenario.id} requires at least one officialSources entry.`);
  } else {
    scenario.officialSources.forEach((src) => {
      const check = validateSourceRecord(src);
      errors.push(...check.errors);
      if (src?.id) {
        if (sourceIds.has(src.id)) errors.push(`Duplicate source id "${src.id}" in ${scenario.id}.`);
        sourceIds.add(src.id);
      }
    });
  }

  // Evidence clues
  const clueIds = new Set();
  if (!Array.isArray(scenario.evidenceClues) || scenario.evidenceClues.length < 4) {
    errors.push(`Scenario ${scenario.id} requires at least 4 evidenceClues.`);
  } else {
    scenario.evidenceClues.forEach((clue) => {
      if (!isNonEmptyString(clue?.id)) errors.push(`Clue missing id in ${scenario.id}.`);
      else if (clueIds.has(clue.id)) errors.push(`Duplicate clue id "${clue.id}" in ${scenario.id}.`);
      else clueIds.add(clue.id);

      if (!CLUE_CHANNEL_IDS.includes(clue?.channel)) {
        errors.push(`Clue ${clue?.id} has invalid channel "${clue?.channel}".`);
      }
      if (!isNonEmptyString(clue?.title) || !isNonEmptyString(clue?.plainTitle)) {
        errors.push(`Clue ${clue?.id} requires title and plainTitle.`);
      }
      if (!isNonEmptyString(clue?.observedValue) || !isNonEmptyString(clue?.plainSummary)) {
        errors.push(`Clue ${clue?.id} requires observedValue and plainSummary.`);
      }
      if (clue?.indicatesCategory !== null && clue?.indicatesCategory !== undefined) {
        if (!FAILURE_CATEGORY_IDS.includes(clue.indicatesCategory)) {
          errors.push(`Clue ${clue?.id} indicates invalid category "${clue.indicatesCategory}".`);
        }
      }
      if (clue?.sourceRefId && !sourceIds.has(clue.sourceRefId)) {
        errors.push(`Clue ${clue?.id} references unknown sourceRefId "${clue.sourceRefId}".`);
      }
    });
  }

  // Diagnosis spec
  const diag = scenario.diagnosis;
  if (!diag || typeof diag !== 'object') {
    errors.push(`Scenario ${scenario.id} requires a diagnosis object.`);
  } else {
    if (!FAILURE_CATEGORY_IDS.includes(diag.correctCategory)) {
      errors.push(`Scenario ${scenario.id} has invalid diagnosis.correctCategory "${diag.correctCategory}".`);
    }
    if (!Array.isArray(diag.supportingEvidenceIds) || diag.supportingEvidenceIds.length < 1) {
      errors.push(`Scenario ${scenario.id} requires at least 1 supportingEvidenceIds item.`);
    } else {
      diag.supportingEvidenceIds.forEach((cid) => {
        if (!clueIds.has(cid)) {
          errors.push(`Scenario ${scenario.id} supportingEvidenceId "${cid}" not found in evidenceClues.`);
        }
      });
    }
    if (!Number.isInteger(diag.minEvidenceRequired) || diag.minEvidenceRequired < 1) {
      errors.push(`Scenario ${scenario.id} requires positive integer minEvidenceRequired.`);
    } else if (
      Array.isArray(diag.supportingEvidenceIds) &&
      diag.minEvidenceRequired > diag.supportingEvidenceIds.length
    ) {
      errors.push(`Scenario ${scenario.id} minEvidenceRequired exceeds supportingEvidenceIds length.`);
    }
    if (!isNonEmptyString(diag.correctReasoning) || !isNonEmptyString(diag.plainCorrectReasoning)) {
      errors.push(`Scenario ${scenario.id} requires correctReasoning and plainCorrectReasoning.`);
    }
    FAILURE_CATEGORY_IDS.forEach((catId) => {
      if (catId === diag.correctCategory) return;
      const fb = diag.distractorFeedback?.[catId];
      if (!fb || !isNonEmptyString(fb.explanation) || !isNonEmptyString(fb.plainExplanation)) {
        errors.push(`Scenario ${scenario.id} missing distractorFeedback for "${catId}".`);
      }
    });
  }

  // Branching rules
  if (!Array.isArray(scenario.branchRules) || scenario.branchRules.length < 2) {
    errors.push(`Scenario ${scenario.id} requires at least 2 branchRules.`);
  } else {
    const hasDefault = scenario.branchRules.some((r) => r?.condition?.type === 'default');
    const hasCorrect = scenario.branchRules.some((r) => r?.condition?.type === 'correct_diagnosis');
    if (!hasDefault) errors.push(`Scenario ${scenario.id} branchRules must include a default fallback.`);
    if (!hasCorrect) errors.push(`Scenario ${scenario.id} branchRules must include a correct_diagnosis branch.`);

    const branchIds = new Set();
    scenario.branchRules.forEach((rule) => {
      if (!isNonEmptyString(rule?.id)) errors.push(`Branch rule missing id in ${scenario.id}.`);
      else if (branchIds.has(rule.id)) errors.push(`Duplicate branch rule id "${rule.id}" in ${scenario.id}.`);
      else branchIds.add(rule.id);

      if (!isNonEmptyString(rule?.prompt) || !isNonEmptyString(rule?.plainPrompt)) {
        errors.push(`Branch rule ${rule?.id} requires prompt and plainPrompt.`);
      }
      if (!Array.isArray(rule?.options) || rule.options.length < 2) {
        errors.push(`Branch rule ${rule?.id} requires at least 2 options.`);
      } else {
        const optionIds = new Set();
        rule.options.forEach((opt) => {
          if (!isNonEmptyString(opt?.id)) errors.push(`Branch option missing id in ${rule.id}.`);
          else if (optionIds.has(opt.id)) errors.push(`Duplicate branch option id "${opt.id}" in ${rule.id}.`);
          else optionIds.add(opt.id);

          if (!isNonEmptyString(opt?.label) || !isNonEmptyString(opt?.plainLabel)) {
            errors.push(`Branch option ${opt?.id} requires label and plainLabel.`);
          }
          if (!isNonEmptyString(opt?.reasoning) || !isNonEmptyString(opt?.plainReasoning)) {
            errors.push(`Branch option ${opt?.id} requires reasoning and plainReasoning.`);
          }
          if (typeof opt?.isSafe !== 'boolean') {
            errors.push(`Branch option ${opt?.id} requires boolean isSafe.`);
          }
          if (typeof opt?.points !== 'number' || opt.points < 0) {
            errors.push(`Branch option ${opt?.id} requires non-negative numeric points.`);
          }
          if (Array.isArray(opt?.evidenceIds)) {
            opt.evidenceIds.forEach((eid) => {
              if (!clueIds.has(eid)) {
                errors.push(`Branch option ${opt?.id} references unknown evidenceId "${eid}".`);
              }
            });
          }
        });
      }
    });
  }

  // Support stage
  const support = scenario.supportStage;
  if (!support || typeof support !== 'object') {
    errors.push(`Scenario ${scenario.id} requires supportStage.`);
  } else {
    if (!Array.isArray(support.retryOptions) || support.retryOptions.length < 2) {
      errors.push(`Scenario ${scenario.id} supportStage requires at least 2 retryOptions.`);
    }
    if (!Array.isArray(support.supportPaths) || support.supportPaths.length < 2) {
      errors.push(`Scenario ${scenario.id} supportStage requires at least 2 supportPaths.`);
    }
    if (!Array.isArray(support.safetyChecklist) || support.safetyChecklist.length < 2) {
      errors.push(`Scenario ${scenario.id} supportStage requires at least 2 safetyChecklist items.`);
    }
  }

  // Hints
  if (!Array.isArray(scenario.hints) || scenario.hints.length < 4) {
    errors.push(`Scenario ${scenario.id} requires at least 4 hints (covering inspect, diagnose, action, support).`);
  } else {
    const hintIds = new Set();
    const stagesCovered = new Set();
    scenario.hints.forEach((hint) => {
      const check = validateHint(hint);
      errors.push(...check.errors);
      if (hint?.id) {
        if (hintIds.has(hint.id)) errors.push(`Duplicate hint id "${hint.id}" in ${scenario.id}.`);
        hintIds.add(hint.id);
      }
      if (hint?.stageKey) stagesCovered.add(hint.stageKey);
      if (Array.isArray(hint?.relatedClueIds)) {
        hint.relatedClueIds.forEach((cid) => {
          if (!clueIds.has(cid)) {
            errors.push(`Hint ${hint?.id} references unknown clue id "${cid}".`);
          }
        });
      }
    });
    ['inspect', 'diagnose', 'action', 'support'].forEach((stageKey) => {
      if (!stagesCovered.has(stageKey)) {
        errors.push(`Scenario ${scenario.id} is missing a hint for stage "${stageKey}".`);
      }
    });
  }

  errors.push(...scanScenarioForProhibitedPatterns(scenario));

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an entire array of scenarios including uniqueness of ids, slugs, and level numbers.
 */
export function validateAllScenarios(scenarios) {
  if (!Array.isArray(scenarios)) {
    return { valid: false, errors: ['Scenarios collection must be an array.'], byScenario: {} };
  }
  const errors = [];
  const byScenario = {};
  const ids = new Set();
  const slugs = new Set();
  const levelNumbers = new Set();

  scenarios.forEach((scenario) => {
    const check = validateScenario(scenario);
    const key = scenario?.id || 'unknown';
    byScenario[key] = check;
    if (!check.valid) errors.push(...check.errors);

    if (scenario?.id) {
      if (ids.has(scenario.id)) errors.push(`Duplicate scenario id "${scenario.id}".`);
      ids.add(scenario.id);
    }
    if (scenario?.slug) {
      if (slugs.has(scenario.slug)) errors.push(`Duplicate scenario slug "${scenario.slug}".`);
      slugs.add(scenario.slug);
    }
    if (Number.isInteger(scenario?.level?.levelNumber)) {
      if (levelNumbers.has(scenario.level.levelNumber)) {
        errors.push(`Duplicate levelNumber ${scenario.level.levelNumber}.`);
      }
      levelNumbers.add(scenario.level.levelNumber);
    }
  });

  return { valid: errors.length === 0, errors, byScenario };
}

/**
 * Creates an empty consent-gated progress envelope matching SCHEMA_VERSIONS.progress.
 */
export function createEmptyProgressEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSIONS.progress,
    consent: Boolean(consent),
    updatedAt: new Date().toISOString(),
    levels: {},
  };
}

function sanitizeLevelSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') return null;
  return {
    stageIndex: Number.isInteger(snapshot.stageIndex) ? Math.max(0, Math.min(4, snapshot.stageIndex)) : 0,
    inspectedClueIds: Array.isArray(snapshot.inspectedClueIds) ? snapshot.inspectedClueIds.filter((x) => typeof x === 'string') : [],
    selectedCategory: FAILURE_CATEGORY_IDS.includes(snapshot.selectedCategory) ? snapshot.selectedCategory : '',
    citedEvidenceIds: Array.isArray(snapshot.citedEvidenceIds) ? snapshot.citedEvidenceIds.filter((x) => typeof x === 'string') : [],
    diagnosisChecked: Boolean(snapshot.diagnosisChecked),
    branchOptionId: typeof snapshot.branchOptionId === 'string' ? snapshot.branchOptionId : '',
    branchChecked: Boolean(snapshot.branchChecked),
    selectedRetryId: typeof snapshot.selectedRetryId === 'string' ? snapshot.selectedRetryId : '',
    selectedSupportId: typeof snapshot.selectedSupportId === 'string' ? snapshot.selectedSupportId : '',
    safetyChecklistIds: Array.isArray(snapshot.safetyChecklistIds) ? snapshot.safetyChecklistIds.filter((x) => typeof x === 'string') : [],
    supportChecked: Boolean(snapshot.supportChecked),
    revealedHintIds: Array.isArray(snapshot.revealedHintIds) ? snapshot.revealedHintIds.filter((x) => typeof x === 'string') : [],
    completed: Boolean(snapshot.completed),
    lastScore: typeof snapshot.lastScore === 'number' && Number.isFinite(snapshot.lastScore) ? snapshot.lastScore : null,
    learnerNote: typeof snapshot.learnerNote === 'string' ? snapshot.learnerNote : '',
    savedAt: typeof snapshot.savedAt === 'string' ? snapshot.savedAt : new Date().toISOString(),
  };
}

/**
 * Safely migrates and validates persisted progress envelopes across schema versions.
 * Handles:
 * - Current `1.0.0`
 * - Legacy `0.9.0` or numeric `1` (`scenarios` -> `levels`, `consentGranted` -> `consent`)
 * - Rejects corrupt payloads and unknown higher major versions without throwing.
 */
export function migrateProgressEnvelope(rawEnvelope) {
  if (!rawEnvelope || typeof rawEnvelope !== 'object' || Array.isArray(rawEnvelope)) {
    return {
      ok: false,
      migrated: false,
      migratedFrom: null,
      reason: 'INVALID_PAYLOAD',
      envelope: createEmptyProgressEnvelope(false),
    };
  }

  const rawVersion = rawEnvelope.schemaVersion;

  if (rawVersion === SCHEMA_VERSIONS.progress) {
    const consent = rawEnvelope.consent === true;
    const rawLevels = rawEnvelope.levels && typeof rawEnvelope.levels === 'object' ? rawEnvelope.levels : {};
    const levels = {};
    for (const [id, snap] of Object.entries(rawLevels)) {
      const cleaned = sanitizeLevelSnapshot(snap);
      if (cleaned) levels[id] = cleaned;
    }
    return {
      ok: true,
      migrated: false,
      migratedFrom: null,
      reason: 'CURRENT_VERSION',
      envelope: {
        schemaVersion: SCHEMA_VERSIONS.progress,
        consent,
        updatedAt: typeof rawEnvelope.updatedAt === 'string' ? rawEnvelope.updatedAt : new Date().toISOString(),
        levels,
      },
    };
  }

  if (rawVersion === '0.9.0' || rawVersion === 1 || rawVersion === '1') {
    const consent = rawEnvelope.consent === true || rawEnvelope.consentGranted === true;
    const sourceMap =
      (rawEnvelope.levels && typeof rawEnvelope.levels === 'object' && rawEnvelope.levels) ||
      (rawEnvelope.scenarios && typeof rawEnvelope.scenarios === 'object' && rawEnvelope.scenarios) ||
      {};
    const levels = {};
    for (const [id, snap] of Object.entries(sourceMap)) {
      const cleaned = sanitizeLevelSnapshot(snap);
      if (cleaned) levels[id] = cleaned;
    }
    return {
      ok: true,
      migrated: true,
      migratedFrom: String(rawVersion),
      reason: 'MIGRATED_FROM_LEGACY',
      envelope: {
        schemaVersion: SCHEMA_VERSIONS.progress,
        consent,
        updatedAt: typeof rawEnvelope.updatedAt === 'string' ? rawEnvelope.updatedAt : new Date().toISOString(),
        levels,
      },
    };
  }

  return {
    ok: false,
    migrated: false,
    migratedFrom: rawVersion !== undefined ? String(rawVersion) : 'missing',
    reason: 'UNSUPPORTED_SCHEMA_VERSION',
    envelope: createEmptyProgressEnvelope(false),
  };
}
