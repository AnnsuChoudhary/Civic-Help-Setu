/**
 * Reusable, versioned schemas, validators, freshness checks, and progress migration
 * for Public Meeting Minutes Reconstruction Game: Recover Decisions from Records (#3555).
 *
 * Designed so contributors can add new synthetic meeting levels as pure data modules
 * without modifying UI components or game engine logic.
 */

export const SCHEMA_VERSIONS = Object.freeze({
  scenario: '1.0.0',
  level: '1.0.0',
  hint: '1.0.0',
  scoring: '1.0.0',
  progress: '1.0.0',
});

export const STALE_SOURCE_DAYS = 180;

export const RECORD_TYPE_IDS = Object.freeze([
  'agenda',
  'attendance',
  'resolution',
  'action_taken',
]);

export const RECORD_TYPES = Object.freeze({
  agenda: {
    id: 'agenda',
    label: 'Meeting Agenda',
    plainLabel: 'Meeting Plan (Agenda)',
    shortDescription: 'Lists proposed discussion items, order of business, and whether an item was tabled for a vote or information only.',
  },
  attendance: {
    id: 'attendance',
    label: 'Attendance & Quorum Register',
    plainLabel: 'Who Attended (Quorum Sheet)',
    shortDescription: 'Records members present, chairing authority, and whether minimum quorum was met for binding decisions.',
  },
  resolution: {
    id: 'resolution',
    label: 'Minutes & Resolution Register',
    plainLabel: 'Official Decisions (Resolutions)',
    shortDescription: 'Formal signed outcomes showing what was approved, amended, deferred, or left undecided.',
  },
  action_taken: {
    id: 'action_taken',
    label: 'Action-Taken Report (ATR)',
    plainLabel: 'Follow-Up Work Report (ATR)',
    shortDescription: 'Post-meeting implementation log tracking work started, completed, or still awaiting sanction or survey.',
  },
});

export const OUTCOME_STATUS_IDS = Object.freeze([
  'decided',
  'pending',
  'not_adopted',
]);

export const OUTCOME_STATUSES = Object.freeze({
  decided: {
    id: 'decided',
    label: 'Decided / Adopted',
    plainLabel: 'Officially Decided',
    shortDescription: 'A valid resolution was passed with quorum and recorded as approved (or approved with amendment).',
  },
  pending: {
    id: 'pending',
    label: 'Pending / Deferred',
    plainLabel: 'Still Pending',
    shortDescription: 'No final approval yet — deferred due to missing quorum, awaiting budget/survey, or Phase 2 follow-up.',
  },
  not_adopted: {
    id: 'not_adopted',
    label: 'Not Adopted / Unverified Claim',
    plainLabel: 'Not Passed / Informal Only',
    shortDescription: 'Rejected, dropped, or raised only as an informal/unverified remark outside adopted minutes.',
  },
});

export const HINT_TIERS = Object.freeze([
  'nudge',
  'evidence_pointer',
  'elimination',
]);

export const STAGE_KEYS = Object.freeze([
  'records',
  'reconstruct',
  'branch',
  'verify',
  'debrief',
]);

export const SCORING_RUBRIC_V1 = Object.freeze({
  id: 'mmr-rubric-v1',
  version: SCHEMA_VERSIONS.scoring,
  mode: 'untimed_practice',
  nonCompetitive: true,
  maxTotal: 100,
  hintPenaltyPerHint: 0,
  weights: Object.freeze({
    statusClassification: 35,
    recordCitation: 25,
    branchAction: 25,
    verificationReadiness: 15,
  }),
  nonDeterminationNotice:
    'Learning scores are for untimed practice only. They never measure or infer eligibility, credibility, legal outcomes, or personal risk.',
});

export const SYNTHETIC_CONTENT_NOTICE =
  'Synthetic practice scenario: all councils, ward committees, meeting registers, reference codes (DEMO-MIN-*), and participant titles are fictional. Never enter real Aadhaar numbers, bank details, passwords, OTPs, or sensitive documents.';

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
 * Evaluates source provenance freshness and verification status.
 * Flags unverified sources, missing/invalid dates, or sources verified more than STALE_SOURCE_DAYS ago.
 */
export function evaluateSourceFreshness(source, referenceDate = new Date()) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'unverified',
      isStale: true,
      isUnverified: true,
      isFlagged: true,
      daysSinceVerified: null,
      reason: 'Source metadata is missing.',
    };
  }

  const effectiveDt = parseIsoDateUtc(source.effectiveDate);
  const verifiedDt = parseIsoDateUtc(source.lastVerifiedOn);
  const refTime =
    referenceDate instanceof Date
      ? referenceDate.getTime()
      : parseIsoDateUtc(String(referenceDate))?.getTime() ?? Date.now();

  if (!effectiveDt || !verifiedDt) {
    return {
      status: 'missing_date',
      isStale: true,
      isUnverified: source.verified !== true,
      isFlagged: true,
      daysSinceVerified: null,
      reason: 'Effective date or last verification date is missing or invalid.',
    };
  }

  const diffDays = Math.floor((refTime - verifiedDt.getTime()) / (1000 * 60 * 60 * 24));
  const isStale = diffDays > STALE_SOURCE_DAYS;
  const isUnverified = source.verified !== true;

  let status = 'verified';
  let reason = 'Verified reference within the 180-day review window.';

  if (isUnverified) {
    status = 'unverified';
    reason =
      source.verificationNote ||
      'Unverified or synthetic practice record; confirm against official published minutes before citing in real life.';
  } else if (isStale) {
    status = 'stale';
    reason =
      source.staleNote ||
      `Last verified ${diffDays} days ago (exceeds ${STALE_SOURCE_DAYS}-day review window). Confirm whether newer amendments apply.`;
  }

  return {
    status,
    isStale,
    isUnverified,
    isFlagged: isStale || isUnverified,
    daysSinceVerified: diffDays,
    reason,
  };
}

/**
 * Validates one source provenance record.
 */
export function validateSourceRecord(source) {
  const errors = [];
  if (!source || typeof source !== 'object') {
    return { valid: false, errors: ['Source entry must be an object.'] };
  }
  if (!isNonEmptyString(source.id)) errors.push('Source id is required.');
  if (!isNonEmptyString(source.title)) errors.push('Source title is required.');
  if (!isNonEmptyString(source.publisher)) errors.push('Source publisher is required.');
  if (!isNonEmptyString(source.jurisdiction)) errors.push('Source jurisdiction is required.');
  if (!isNonEmptyString(source.sourceVersion)) errors.push('Source version is required.');
  if (!parseIsoDateUtc(source.effectiveDate)) errors.push(`Source "${source.id || 'unknown'}" requires valid YYYY-MM-DD effectiveDate.`);
  if (!parseIsoDateUtc(source.lastVerifiedOn)) errors.push(`Source "${source.id || 'unknown'}" requires valid YYYY-MM-DD lastVerifiedOn.`);
  if (typeof source.verified !== 'boolean') errors.push(`Source "${source.id || 'unknown'}" requires boolean verified flag.`);
  if (source.url !== null && (!isNonEmptyString(source.url) || !source.url.startsWith('https://'))) {
    errors.push(`Source "${source.id || 'unknown'}" url must be an https:// URL or null.`);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates level metadata.
 */
export function validateLevel(level) {
  const errors = [];
  if (!level || typeof level !== 'object') {
    return { valid: false, errors: ['Level metadata is required.'] };
  }
  if (!isNonEmptyString(level.id)) errors.push('level.id is required.');
  if (!Number.isInteger(level.levelNumber) || level.levelNumber < 1) {
    errors.push('level.levelNumber must be a positive integer.');
  }
  if (!isNonEmptyString(level.tier)) errors.push('level.tier is required.');
  if (!isNonEmptyString(level.label)) errors.push('level.label is required.');
  if (!isNonEmptyString(level.plainLabel)) errors.push('level.plainLabel is required.');
  if (typeof level.estimatedMinutes !== 'number' || level.estimatedMinutes <= 0) {
    errors.push('level.estimatedMinutes must be a positive number.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a progressive hint entry.
 */
export function validateHint(hint) {
  const errors = [];
  if (!hint || typeof hint !== 'object') {
    return { valid: false, errors: ['Hint must be an object.'] };
  }
  if (!isNonEmptyString(hint.id)) errors.push('Hint id is required.');
  if (!HINT_TIERS.includes(hint.tier)) {
    errors.push(`Hint "${hint.id || 'unknown'}" tier must be one of: ${HINT_TIERS.join(', ')}.`);
  }
  if (!STAGE_KEYS.includes(hint.stageKey) || hint.stageKey === 'debrief') {
    errors.push(`Hint "${hint.id || 'unknown'}" stageKey must be an interactive stage.`);
  }
  if (!isNonEmptyString(hint.text)) errors.push(`Hint "${hint.id || 'unknown'}" requires text.`);
  if (!isNonEmptyString(hint.plainText)) errors.push(`Hint "${hint.id || 'unknown'}" requires plainText.`);
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a scoring rubric.
 */
export function validateScoringRubric(rubric) {
  const errors = [];
  if (!rubric || typeof rubric !== 'object') {
    return { valid: false, errors: ['Scoring rubric must be an object.'] };
  }
  if (!isNonEmptyString(rubric.id)) errors.push('Scoring rubric id is required.');
  if (!SEMVER_RE.test(String(rubric.version || ''))) errors.push('Scoring rubric version must be semver.');
  if (rubric.nonCompetitive !== true) errors.push('Scoring rubric must set nonCompetitive: true.');
  if (rubric.hintPenaltyPerHint !== 0) errors.push('Scoring rubric hintPenaltyPerHint must be 0.');
  if (!rubric.weights || typeof rubric.weights !== 'object') {
    errors.push('Scoring rubric weights are required.');
  } else {
    const sum = Object.values(rubric.weights).reduce((acc, n) => acc + (Number(n) || 0), 0);
    if (sum !== rubric.maxTotal) {
      errors.push(`Scoring rubric weights (${sum}) must sum to maxTotal (${rubric.maxTotal}).`);
    }
  }
  if (!isNonEmptyString(rubric.nonDeterminationNotice)) {
    errors.push('Scoring rubric requires nonDeterminationNotice.');
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Validates a full meeting-minutes reconstruction scenario against v1.0.0 schema rules.
 */
export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!SEMVER_RE.test(String(scenario.schemaVersion || ''))) {
    errors.push('scenario.schemaVersion must follow semver (e.g. 1.0.0).');
  }
  if (!isNonEmptyString(scenario.id)) errors.push('scenario.id is required.');
  if (!isNonEmptyString(scenario.slug)) errors.push('scenario.slug is required.');
  if (scenario.synthetic !== true) errors.push('scenario.synthetic must be strictly true.');
  if (!isNonEmptyString(scenario.fictionalBody)) errors.push('scenario.fictionalBody is required.');
  if (!isNonEmptyString(scenario.meetingTitle)) errors.push('scenario.meetingTitle is required.');
  if (!isNonEmptyString(scenario.jurisdiction)) errors.push('scenario.jurisdiction is required.');
  if (!parseIsoDateUtc(scenario.scenarioDate)) errors.push('scenario.scenarioDate must be YYYY-MM-DD.');
  if (!isNonEmptyString(scenario.syntheticCaseRef)) errors.push('scenario.syntheticCaseRef is required.');
  if (!isNonEmptyString(scenario.title) || !isNonEmptyString(scenario.plainTitle)) {
    errors.push('scenario.title and scenario.plainTitle are required.');
  }
  if (!isNonEmptyString(scenario.subtitle) || !isNonEmptyString(scenario.plainSubtitle)) {
    errors.push('scenario.subtitle and scenario.plainSubtitle are required.');
  }
  if (!isNonEmptyString(scenario.briefing) || !isNonEmptyString(scenario.plainBriefing)) {
    errors.push('scenario.briefing and scenario.plainBriefing are required.');
  }

  const levelRes = validateLevel(scenario.level);
  if (!levelRes.valid) errors.push(...levelRes.errors);

  const sourceIds = new Set();
  if (!Array.isArray(scenario.officialSources) || scenario.officialSources.length === 0) {
    errors.push('scenario.officialSources must contain at least one source entry.');
  } else {
    scenario.officialSources.forEach((src) => {
      const sRes = validateSourceRecord(src);
      if (!sRes.valid) errors.push(...sRes.errors);
      if (src?.id) sourceIds.add(src.id);
    });
  }

  const recordIds = new Set();
  const seenRecordTypes = new Set();
  if (!Array.isArray(scenario.records) || scenario.records.length < 4) {
    errors.push('scenario.records must contain at least 4 meeting records.');
  } else {
    scenario.records.forEach((rec, idx) => {
      if (!rec || typeof rec !== 'object') {
        errors.push(`Record at index ${idx} must be an object.`);
        return;
      }
      if (!isNonEmptyString(rec.id)) errors.push(`Record at index ${idx} requires id.`);
      else recordIds.add(rec.id);

      if (!RECORD_TYPE_IDS.includes(rec.recordType)) {
        errors.push(`Record "${rec.id || idx}" has invalid recordType "${rec.recordType}".`);
      } else {
        seenRecordTypes.add(rec.recordType);
      }

      if (!isNonEmptyString(rec.recordCode)) errors.push(`Record "${rec.id || idx}" requires recordCode.`);
      if (!isNonEmptyString(rec.title) || !isNonEmptyString(rec.plainTitle)) {
        errors.push(`Record "${rec.id || idx}" requires title and plainTitle.`);
      }
      if (!parseIsoDateUtc(rec.issuedDate)) {
        errors.push(`Record "${rec.id || idx}" requires valid YYYY-MM-DD issuedDate.`);
      }
      if (!isNonEmptyString(rec.authorityRole)) {
        errors.push(`Record "${rec.id || idx}" requires authorityRole.`);
      }
      if (!isNonEmptyString(rec.summary) || !isNonEmptyString(rec.plainSummary)) {
        errors.push(`Record "${rec.id || idx}" requires summary and plainSummary.`);
      }
      if (!Array.isArray(rec.excerptLines) || rec.excerptLines.length === 0) {
        errors.push(`Record "${rec.id || idx}" requires at least one excerpt line.`);
      }
      if (!sourceIds.has(rec.sourceRefId)) {
        errors.push(`Record "${rec.id || idx}" references unknown sourceRefId "${rec.sourceRefId}".`);
      }
    });

    RECORD_TYPE_IDS.forEach((rt) => {
      if (!seenRecordTypes.has(rt)) {
        errors.push(`scenario.records must cover recordType "${rt}".`);
      }
    });
  }

  const itemIds = new Set();
  if (!Array.isArray(scenario.reconstructionItems) || scenario.reconstructionItems.length < 3) {
    errors.push('scenario.reconstructionItems must include at least 3 agenda/claim items.');
  } else {
    scenario.reconstructionItems.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        errors.push(`reconstructionItem at index ${idx} must be an object.`);
        return;
      }
      if (!isNonEmptyString(item.id)) errors.push(`reconstructionItem at index ${idx} requires id.`);
      else itemIds.add(item.id);

      if (!isNonEmptyString(item.prompt) || !isNonEmptyString(item.plainPrompt)) {
        errors.push(`reconstructionItem "${item.id || idx}" requires prompt and plainPrompt.`);
      }
      if (!OUTCOME_STATUS_IDS.includes(item.correctStatus)) {
        errors.push(`reconstructionItem "${item.id || idx}" has invalid correctStatus.`);
      }
      if (!Array.isArray(item.supportingRecordIds) || item.supportingRecordIds.length === 0) {
        errors.push(`reconstructionItem "${item.id || idx}" requires supportingRecordIds.`);
      } else {
        item.supportingRecordIds.forEach((rid) => {
          if (!recordIds.has(rid)) {
            errors.push(`reconstructionItem "${item.id || idx}" cites unknown record "${rid}".`);
          }
        });
      }
      if (!isNonEmptyString(item.explanation) || !isNonEmptyString(item.plainExplanation)) {
        errors.push(`reconstructionItem "${item.id || idx}" requires explanation and plainExplanation.`);
      }
      if (!item.wrongStatusFeedback || typeof item.wrongStatusFeedback !== 'object') {
        errors.push(`reconstructionItem "${item.id || idx}" requires wrongStatusFeedback.`);
      } else {
        OUTCOME_STATUS_IDS.filter((st) => st !== item.correctStatus).forEach((otherSt) => {
          if (!isNonEmptyString(item.wrongStatusFeedback[otherSt])) {
            errors.push(`reconstructionItem "${item.id || idx}" missing wrongStatusFeedback for "${otherSt}".`);
          }
        });
      }
    });
  }

  if (!Array.isArray(scenario.branchRules) || scenario.branchRules.length < 2) {
    errors.push('scenario.branchRules must include at least 2 branching rules.');
  } else {
    const hasExact = scenario.branchRules.some((r) => r.matchType === 'exact_reconstruction');
    const hasDefault = scenario.branchRules.some((r) => r.matchType === 'default');
    if (!hasExact) errors.push('scenario.branchRules must include an exact_reconstruction branch.');
    if (!hasDefault) errors.push('scenario.branchRules must include a default fallback branch.');

    scenario.branchRules.forEach((rule, idx) => {
      if (!isNonEmptyString(rule.id)) errors.push(`branchRule at index ${idx} requires id.`);
      if (!isNonEmptyString(rule.prompt) || !isNonEmptyString(rule.plainPrompt)) {
        errors.push(`branchRule "${rule.id || idx}" requires prompt and plainPrompt.`);
      }
      if (rule.targetItemId && !itemIds.has(rule.targetItemId)) {
        errors.push(`branchRule "${rule.id || idx}" references unknown targetItemId "${rule.targetItemId}".`);
      }
      if (!Array.isArray(rule.options) || rule.options.length < 2) {
        errors.push(`branchRule "${rule.id || idx}" must offer at least 2 options.`);
      } else {
        const recCount = rule.options.filter((o) => o.isRecommended === true).length;
        if (recCount !== 1) {
          errors.push(`branchRule "${rule.id || idx}" must have exactly 1 recommended option.`);
        }
        rule.options.forEach((opt) => {
          if (!isNonEmptyString(opt.id) || !isNonEmptyString(opt.label) || !isNonEmptyString(opt.reasoning)) {
            errors.push(`branchRule "${rule.id || idx}" option "${opt.id || 'unknown'}" is missing required fields.`);
          }
        });
      }
    });
  }

  const vStage = scenario.verificationStage;
  if (!vStage || typeof vStage !== 'object') {
    errors.push('scenario.verificationStage is required.');
  } else {
    if (!isNonEmptyString(vStage.prompt) || !isNonEmptyString(vStage.plainPrompt)) {
      errors.push('verificationStage requires prompt and plainPrompt.');
    }
    if (!Array.isArray(vStage.verificationActions) || vStage.verificationActions.length < 2) {
      errors.push('verificationStage.verificationActions must have at least 2 options.');
    } else if (vStage.verificationActions.filter((a) => a.isRecommended === true).length !== 1) {
      errors.push('verificationStage.verificationActions must have exactly 1 recommended action.');
    }
    if (!Array.isArray(vStage.checklist) || vStage.checklist.length < 2) {
      errors.push('verificationStage.checklist must have at least 2 items.');
    }
  }

  if (!Array.isArray(scenario.hints) || scenario.hints.length < 4) {
    errors.push('scenario.hints must provide hints for all interactive stages.');
  } else {
    const stagesCovered = new Set();
    scenario.hints.forEach((h) => {
      const hRes = validateHint(h);
      if (!hRes.valid) errors.push(...hRes.errors);
      if (h?.stageKey) stagesCovered.add(h.stageKey);
      if (Array.isArray(h?.relatedRecordIds)) {
        h.relatedRecordIds.forEach((rid) => {
          if (!recordIds.has(rid)) {
            errors.push(`Hint "${h.id}" references unknown record "${rid}".`);
          }
        });
      }
    });
    ['records', 'reconstruct', 'branch', 'verify'].forEach((sk) => {
      if (!stagesCovered.has(sk)) errors.push(`scenario.hints must include a hint for stage "${sk}".`);
    });
  }

  const rubric = scenario.scoringRubric || SCORING_RUBRIC_V1;
  const rubricRes = validateScoringRubric(rubric);
  if (!rubricRes.valid) errors.push(...rubricRes.errors);

  const serialized = JSON.stringify(scenario);
  PROHIBITED_SCENARIO_PATTERNS.forEach((p) => {
    if (p.regex.test(serialized)) {
      errors.push(`Scenario "${scenario.id || 'unknown'}" matched prohibited sensitive pattern (${p.name}).`);
    }
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Validates an entire scenario collection including cross-level uniqueness.
 */
export function validateAllScenarios(scenarios) {
  const errors = [];
  if (!Array.isArray(scenarios) || scenarios.length === 0) {
    return { valid: false, errors: ['At least one scenario is required.'] };
  }

  const seenIds = new Set();
  const seenSlugs = new Set();
  const seenLevelNumbers = new Set();
  const seenCaseRefs = new Set();

  scenarios.forEach((sc, idx) => {
    const res = validateScenario(sc);
    if (!res.valid) errors.push(...res.errors);

    if (sc?.id) {
      if (seenIds.has(sc.id)) errors.push(`Duplicate scenario id "${sc.id}" at index ${idx}.`);
      seenIds.add(sc.id);
    }
    if (sc?.slug) {
      if (seenSlugs.has(sc.slug)) errors.push(`Duplicate scenario slug "${sc.slug}" at index ${idx}.`);
      seenSlugs.add(sc.slug);
    }
    if (sc?.level?.levelNumber) {
      if (seenLevelNumbers.has(sc.level.levelNumber)) {
        errors.push(`Duplicate levelNumber "${sc.level.levelNumber}" at index ${idx}.`);
      }
      seenLevelNumbers.add(sc.level.levelNumber);
    }
    if (sc?.syntheticCaseRef) {
      if (seenCaseRefs.has(sc.syntheticCaseRef)) {
        errors.push(`Duplicate syntheticCaseRef "${sc.syntheticCaseRef}" at index ${idx}.`);
      }
      seenCaseRefs.add(sc.syntheticCaseRef);
    }
  });

  return { valid: errors.length === 0, errors };
}

/**
 * Creates a clean v1.0.0 progress envelope.
 */
export function createEmptyProgressEnvelope(consent = false) {
  return {
    schemaVersion: SCHEMA_VERSIONS.progress,
    consent: Boolean(consent),
    updatedAt: null,
    levels: {},
  };
}

/**
 * Migrates stored progress payloads from legacy versions ('0.9.0' or numeric 1) to '1.0.0'.
 * Unsupported future major versions or corrupt payloads safely degrade to a clean envelope.
 */
export function migrateProgressEnvelope(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {
      ok: false,
      migrated: false,
      migratedFrom: null,
      reason: 'INVALID_PAYLOAD',
      envelope: createEmptyProgressEnvelope(false),
    };
  }

  const version = raw.schemaVersion ?? raw.version;

  if (version === SCHEMA_VERSIONS.progress) {
    return {
      ok: true,
      migrated: false,
      migratedFrom: null,
      envelope: {
        schemaVersion: SCHEMA_VERSIONS.progress,
        consent: raw.consent === true,
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : null,
        levels: raw.levels && typeof raw.levels === 'object' && !Array.isArray(raw.levels) ? raw.levels : {},
      },
    };
  }

  if (version === '0.9.0' || version === 1 || version === '1') {
    const legacyLevels = raw.levels || raw.scenarios || {};
    const migratedLevels = {};
    if (legacyLevels && typeof legacyLevels === 'object' && !Array.isArray(legacyLevels)) {
      Object.entries(legacyLevels).forEach(([k, val]) => {
        if (val && typeof val === 'object') {
          migratedLevels[k] = {
            stageIndex: Number.isInteger(val.stageIndex) ? Math.max(0, Math.min(4, val.stageIndex)) : 0,
            inspectedRecordIds: Array.isArray(val.inspectedRecordIds) ? val.inspectedRecordIds : [],
            itemStatuses: val.itemStatuses && typeof val.itemStatuses === 'object' ? val.itemStatuses : {},
            itemCitations: val.itemCitations && typeof val.itemCitations === 'object' ? val.itemCitations : {},
            reconstructionChecked: Boolean(val.reconstructionChecked),
            branchOptionId: typeof val.branchOptionId === 'string' ? val.branchOptionId : '',
            branchChecked: Boolean(val.branchChecked),
            verificationActionId: typeof val.verificationActionId === 'string' ? val.verificationActionId : '',
            checklistIds: Array.isArray(val.checklistIds) ? val.checklistIds : [],
            verificationChecked: Boolean(val.verificationChecked),
            revealedHintIds: Array.isArray(val.revealedHintIds) ? val.revealedHintIds : [],
            completed: Boolean(val.completed),
            lastScore: typeof val.lastScore === 'number' ? val.lastScore : null,
            learnerNote: typeof val.learnerNote === 'string' ? val.learnerNote : '',
            savedAt: typeof val.savedAt === 'string' ? val.savedAt : null,
          };
        }
      });
    }

    return {
      ok: true,
      migrated: true,
      migratedFrom: String(version),
      envelope: {
        schemaVersion: SCHEMA_VERSIONS.progress,
        consent: raw.consent === true || raw.consentGranted === true,
        updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
        levels: migratedLevels,
      },
    };
  }

  return {
    ok: false,
    migrated: false,
    migratedFrom: version ? String(version) : 'unknown',
    reason: 'UNSUPPORTED_SCHEMA_VERSION',
    envelope: createEmptyProgressEnvelope(false),
  };
}
