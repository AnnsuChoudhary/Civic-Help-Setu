/**
 * Civic Data Forensics Lab Engine (#3529)
 *
 * Reusable, deterministic evidence-literacy simulation engine.
 * Supports multi-stage investigation, deterministic branching, conflicting record
 * provenance, staleness/unverified reference detection, tiered hints, confidence
 * calibration, practice mode (no timers or score pressure), and schema/data
 * version migration.
 *
 * Educational only: scores never infer a real person's legal eligibility, risk,
 * credibility, or scheme entitlement.
 */

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = ['1.0.0'];
export const LEGACY_UPCAST_VERSIONS = ['0.9.0'];
export const STALE_REFERENCE_DAYS = 180;

export const LAB_MODES = {
  PRACTICE: 'practice',
  INVESTIGATION: 'investigation',
};

export const CONFIDENCE_LEVELS = ['low', 'medium', 'high'];
export const RECORD_TYPES = ['gazette', 'budget', 'minutes', 'dataset', 'secondary_claim'];
export const PROVENANCE_STATUSES = [
  'primary_verified',
  'superseded',
  'draft_unverified',
  'stale',
  'secondary_unverified',
];
export const STAGE_TYPES = ['triage_select', 'version_compare', 'cross_check', 'verdict_synthesis'];
export const VERIFICATION_STATUSES = ['verified', 'stale', 'unverified'];

export const NOT_LIVE_NOTICE =
  'Fictional evidence-literacy simulation. All cases, municipalities, and document codes are synthetic. Never enter Aadhaar, bank details, passwords, or OTPs.';

export const EDUCATIONAL_DISCLAIMER =
  'Scores are purely educational and measure evidence-tracing practice. They never evaluate or infer any person’s legal eligibility, risk, credibility, or entitlement.';

const OFFICIAL_HOST = /(^|\.)(gov\.in|nic\.in|india\.gov\.in|eci\.gov\.in)$/i;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const OVERCLAIMS = [
  /universally accepted/i,
  /accepted everywhere/i,
  /accepted in every state/i,
  /always accepted/i,
  /always required/i,
  /never required/i,
  /guaranteed eligibility/i,
  /100% legally binding everywhere/i,
];

const SENSITIVE_PROMPTS = [
  /\b(?:enter|type|provide|upload|submit)\s+(?:your\s+)?(?:real\s+)?(?:aadhaar|pan\s+card|bank\s+account|password|otp|pin)\b/i,
];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function plainText(value) {
  const s = text(value);
  return s.length > 0 && !/[<>]/.test(s);
}

function isIsoDay(value) {
  const s = text(value);
  return ISO_DAY.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export function isOfficialHttpsUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && OFFICIAL_HOST.test(parsed.hostname);
  } catch {
    return false;
  }
}

function daysBetween(olderIso, newerIso) {
  const a = Date.parse(`${olderIso}T00:00:00Z`);
  const b = Date.parse(`${newerIso}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.floor((b - a) / (1000 * 60 * 60 * 24));
}

export function isReferenceStale(ref, asOfDate = '2026-12-17', staleDays = STALE_REFERENCE_DAYS) {
  if (!ref) return true;
  if (ref.verificationStatus === 'stale') return true;
  if (!isIsoDay(ref.checkedOn) || !isIsoDay(asOfDate)) return true;
  return daysBetween(ref.checkedOn, asOfDate) > staleDays;
}

export function summarizeSourceHealth(scenario, asOfDate = '2026-12-17') {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;
  const flaggedRefs = [];

  refs.forEach((ref) => {
    if (ref.verificationStatus === 'unverified') {
      unverifiedCount += 1;
      flaggedRefs.push({ ...ref, flagReason: ref.staleNote || 'Unverified source' });
      return;
    }
    if (isReferenceStale(ref, asOfDate)) {
      staleCount += 1;
      flaggedRefs.push({
        ...ref,
        flagReason: ref.staleNote || `Checked ${ref.checkedOn} (> ${STALE_REFERENCE_DAYS} days before ${asOfDate})`,
      });
      return;
    }
    verifiedCount += 1;
  });

  return {
    total: refs.length,
    verifiedCount,
    staleCount,
    unverifiedCount,
    hasFlaggedSources: staleCount > 0 || unverifiedCount > 0,
    flaggedRefs,
  };
}

function detectBranchingCycles(stages) {
  const problems = [];
  if (!Array.isArray(stages) || stages.length === 0) return problems;
  const byId = new Map(stages.map((s) => [s.id, s]));

  // DFS from start stage following every option edge (or sequential fallback)
  const visiting = new Set();
  const visited = new Set();

  function getNextIds(stage, index) {
    const out = [];
    (stage.options || []).forEach((opt) => {
      if (opt.nextStageId === null) return;
      if (opt.nextStageId) {
        out.push(opt.nextStageId);
      } else if (stages[index + 1]) {
        out.push(stages[index + 1].id);
      }
    });
    return out;
  }

  function dfs(stageId) {
    if (visiting.has(stageId)) {
      problems.push(`branching cycle detected involving stage "${stageId}"`);
      return;
    }
    if (visited.has(stageId)) return;
    const idx = stages.findIndex((s) => s.id === stageId);
    if (idx === -1) return;
    visiting.add(stageId);
    const nextIds = getNextIds(byId.get(stageId), idx);
    nextIds.forEach((nextId) => dfs(nextId));
    visiting.delete(stageId);
    visited.add(stageId);
  }

  dfs(stages[0].id);
  return problems;
}

export function validateScenario(scenario) {
  const problems = [];
  if (!scenario || typeof scenario !== 'object') return ['scenario is missing'];

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(text(scenario.slug))) {
    problems.push('slug must be lowercase words joined by hyphens');
  }
  if (!Number.isInteger(scenario.issue) || scenario.issue <= 0) {
    problems.push('issue must be a positive integer');
  }
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(text(scenario.schemaVersion))) {
    problems.push(`schemaVersion must be one of ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}`);
  }
  if (!plainText(scenario.dataVersion)) {
    problems.push('needs a dataVersion string');
  }

  ['title', 'summary', 'jurisdiction', 'fictionalNotice', 'educationalDisclaimer'].forEach((k) => {
    if (!plainText(scenario[k])) problems.push(`needs ${k}`);
  });

  if (!isIsoDay(scenario.effectiveDate)) problems.push('effectiveDate must be YYYY-MM-DD');
  if (!isIsoDay(scenario.lastVerified)) problems.push('lastVerified must be YYYY-MM-DD');

  const claim = scenario.claim;
  if (!claim || typeof claim !== 'object') {
    problems.push('needs a claim object');
  } else {
    ['headline', 'quotedText', 'claimedSource', 'channel'].forEach((k) => {
      if (!plainText(claim[k])) problems.push(`claim needs ${k}`);
    });
    if (!isIsoDay(claim.circulatedDate)) problems.push('claim.circulatedDate must be YYYY-MM-DD');
  }

  const records = Array.isArray(scenario.records) ? scenario.records : [];
  if (records.length < 3) problems.push('needs at least 3 evidence records');
  const recordIds = new Set();
  records.forEach((rec, i) => {
    const where = `record ${i + 1}`;
    if (!text(rec?.id) || recordIds.has(rec.id)) problems.push(`${where} needs a unique id`);
    recordIds.add(rec?.id);
    if (!RECORD_TYPES.includes(rec?.recordType)) problems.push(`${where} has invalid recordType`);
    if (!PROVENANCE_STATUSES.includes(rec?.provenanceStatus)) problems.push(`${where} has invalid provenanceStatus`);
    ['title', 'documentCode', 'issuedBy', 'jurisdiction', 'summary', 'plainLanguageSummary', 'excerpt'].forEach((k) => {
      if (!plainText(rec?.[k])) problems.push(`${where} needs ${k}`);
    });
    if (!isIsoDay(rec?.issuedDate)) problems.push(`${where} issuedDate must be YYYY-MM-DD`);
    if (!isIsoDay(rec?.effectiveDate)) problems.push(`${where} effectiveDate must be YYYY-MM-DD`);
    if (rec?.officialRefUrl !== null && rec?.officialRefUrl !== undefined && !isOfficialHttpsUrl(rec.officialRefUrl)) {
      problems.push(`${where} officialRefUrl must be null or an https gov.in/nic.in URL`);
    }
  });

  const stages = Array.isArray(scenario.stages) ? scenario.stages : [];
  if (stages.length < 3) problems.push('needs at least 3 stages');
  const stageIds = new Set(stages.map((s) => s?.id));
  if (stageIds.size !== stages.length) problems.push('stage ids must be unique');

  stages.forEach((stage, i) => {
    const where = `stage ${i + 1} (${stage?.id || 'unnamed'})`;
    if (!text(stage?.id)) problems.push(`${where} needs an id`);
    if (!STAGE_TYPES.includes(stage?.stageType)) problems.push(`${where} has invalid stageType`);
    ['objective', 'prompt', 'plainLanguagePrompt'].forEach((k) => {
      if (!plainText(stage?.[k])) problems.push(`${where} needs ${k}`);
    });
    const inspectable = Array.isArray(stage?.inspectableRecordIds) ? stage.inspectableRecordIds : [];
    if (inspectable.length === 0) problems.push(`${where} needs inspectableRecordIds`);
    inspectable.forEach((rid) => {
      if (!recordIds.has(rid)) problems.push(`${where} references unknown record "${rid}"`);
    });

    const options = Array.isArray(stage?.options) ? stage.options : [];
    if (options.length < 2) problems.push(`${where} needs at least 2 options`);
    const optIds = new Set();
    let hasPreferred = false;
    options.forEach((opt, j) => {
      const ow = `${where} option ${j + 1}`;
      if (!text(opt?.id) || optIds.has(opt.id)) problems.push(`${ow} needs a unique id`);
      optIds.add(opt?.id);
      ['label', 'plainLanguageLabel', 'feedback', 'plainLanguageFeedback', 'evidenceCitation'].forEach((k) => {
        if (!plainText(opt?.[k])) problems.push(`${ow} needs ${k}`);
      });
      if (typeof opt?.points !== 'number' || opt.points < 0) problems.push(`${ow} points must be >= 0`);
      if (typeof opt?.confidenceDelta !== 'number') problems.push(`${ow} needs numeric confidenceDelta`);
      if (opt?.isPreferred) hasPreferred = true;
      if (opt?.nextStageId !== undefined && opt?.nextStageId !== null && !stageIds.has(opt.nextStageId)) {
        problems.push(`${ow} nextStageId "${opt.nextStageId}" does not exist`);
      }
      const sup = Array.isArray(opt?.supportingRecordIds) ? opt.supportingRecordIds : [];
      if (sup.length === 0) problems.push(`${ow} needs supportingRecordIds`);
      sup.forEach((rid) => {
        if (!recordIds.has(rid)) problems.push(`${ow} references unknown supporting record "${rid}"`);
      });
    });
    if (!hasPreferred) problems.push(`${where} must have at least one preferred option`);

    const hints = Array.isArray(stage?.hints) ? stage.hints : [];
    hints.forEach((h, j) => {
      if (!text(h?.id)) problems.push(`${where} hint ${j + 1} needs id`);
      if (!plainText(h?.text) || !plainText(h?.plainLanguageText)) {
        problems.push(`${where} hint ${j + 1} needs text and plainLanguageText`);
      }
      if (typeof h?.pointCost !== 'number' || h.pointCost < 0) {
        problems.push(`${where} hint ${j + 1} pointCost must be >= 0`);
      }
    });
  });

  problems.push(...detectBranchingCycles(stages));

  const refs = Array.isArray(scenario.officialReferences) ? scenario.officialReferences : [];
  if (refs.length === 0) problems.push('needs at least one officialReference');
  refs.forEach((ref, i) => {
    const rw = `officialReference ${i + 1}`;
    ['label', 'authority', 'jurisdiction'].forEach((k) => {
      if (!plainText(ref?.[k])) problems.push(`${rw} needs ${k}`);
    });
    if (!isIsoDay(ref?.effectiveDate)) problems.push(`${rw} effectiveDate must be YYYY-MM-DD`);
    if (!isIsoDay(ref?.checkedOn)) problems.push(`${rw} checkedOn must be YYYY-MM-DD`);
    if (!VERIFICATION_STATUSES.includes(ref?.verificationStatus)) {
      problems.push(`${rw} verificationStatus must be one of ${VERIFICATION_STATUSES.join(', ')}`);
    }
    if (ref?.verificationStatus === 'verified' && !isOfficialHttpsUrl(ref?.url)) {
      problems.push(`${rw} verified reference must use an https gov.in or nic.in URL`);
    }
  });

  const debrief = scenario.debrief;
  if (!debrief || typeof debrief !== 'object') {
    problems.push('needs a debrief object');
  } else {
    if (!plainText(debrief.summary)) problems.push('debrief needs summary');
    ['whyPrimarySourcesMatter', 'keyTakeaways', 'provenanceChecklist'].forEach((k) => {
      const list = Array.isArray(debrief[k]) ? debrief[k] : [];
      if (list.length === 0 || !list.every(plainText)) problems.push(`debrief needs ${k}`);
    });
  }

  const serialized = JSON.stringify(scenario);
  OVERCLAIMS.forEach((re) => {
    if (re.test(serialized)) problems.push(`contains over-claim matching ${re}`);
  });
  SENSITIVE_PROMPTS.forEach((re) => {
    if (re.test(serialized)) problems.push(`contains sensitive input request matching ${re}`);
  });

  return problems;
}

export function loadScenarios() {
  const modules = import.meta.glob('../data/civicForensics/*.js', { eager: true });
  return Object.values(modules)
    .map((m) => m.default)
    .filter((s) => s && s.status !== 'archived')
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function findScenario(slug, scenarios = loadScenarios()) {
  if (!slug) return null;
  return scenarios.find((s) => s.slug === slug) || null;
}

export function latestVerified(scenario) {
  const dates = [
    scenario?.lastVerified,
    ...((scenario?.officialReferences || []).filter((r) => r.verificationStatus === 'verified').map((r) => r.checkedOn)),
  ].filter(Boolean);
  return dates.sort().pop() || null;
}

export function createSessionState(scenario, { mode = LAB_MODES.PRACTICE } = {}) {
  const normalizedMode = mode === LAB_MODES.INVESTIGATION ? LAB_MODES.INVESTIGATION : LAB_MODES.PRACTICE;
  const firstStageId = scenario?.stages?.[0]?.id || null;
  return {
    scenarioSlug: scenario.slug,
    schemaVersion: scenario.schemaVersion || SCHEMA_VERSION,
    dataVersion: scenario.dataVersion || '2026.12.1',
    mode: normalizedMode,
    currentStageId: firstStageId,
    visitedStageIds: firstStageId ? [firstStageId] : [],
    decisions: [],
    revealedHints: {},
    inspectedRecords: [],
    flaggedRecords: [],
    score: 0,
    confidenceScore: 50,
    completed: !firstStageId,
  };
}

export function getStageById(scenario, stageId) {
  return (scenario?.stages || []).find((s) => s.id === stageId) || null;
}

export function getNextStageId(scenario, currentStage, selectedOption, visitedStageIds = []) {
  if (!currentStage || !selectedOption) return null;
  if (selectedOption.nextStageId === null) return null;
  if (selectedOption.nextStageId) {
    if (visitedStageIds.includes(selectedOption.nextStageId)) return null;
    return getStageById(scenario, selectedOption.nextStageId) ? selectedOption.nextStageId : null;
  }
  const idx = scenario.stages.findIndex((s) => s.id === currentStage.id);
  for (let i = idx + 1; i < scenario.stages.length; i += 1) {
    const candidate = scenario.stages[i];
    if (!candidate.isRemedialBranch && !visitedStageIds.includes(candidate.id)) {
      return candidate.id;
    }
  }
  return null;
}

export function inspectRecord(session, recordId) {
  if (!recordId || session.inspectedRecords.includes(recordId)) return session;
  return {
    ...session,
    inspectedRecords: [...session.inspectedRecords, recordId],
  };
}

export function toggleFlagRecord(session, recordId) {
  if (!recordId) return session;
  const exists = session.flaggedRecords.includes(recordId);
  return {
    ...session,
    flaggedRecords: exists
      ? session.flaggedRecords.filter((id) => id !== recordId)
      : [...session.flaggedRecords, recordId],
  };
}

export function revealHint(scenario, session, stageId, hintId) {
  const stage = getStageById(scenario, stageId);
  const hint = stage?.hints?.find((h) => h.id === hintId);
  if (!stage || !hint) return { nextSession: session, hint: null, alreadyRevealed: false };

  const currentForStage = session.revealedHints[stageId] || [];
  if (currentForStage.includes(hintId)) {
    return { nextSession: session, hint, alreadyRevealed: true };
  }

  const penalty = session.mode === LAB_MODES.INVESTIGATION ? hint.pointCost : 0;
  const nextSession = {
    ...session,
    score: Math.max(0, session.score - penalty),
    revealedHints: {
      ...session.revealedHints,
      [stageId]: [...currentForStage, hintId],
    },
  };
  return { nextSession, hint, alreadyRevealed: false };
}

export function applyStageDecision(scenario, session, { optionId, confidence = 'medium' }) {
  if (session.completed) {
    throw new Error('Scenario session is already completed.');
  }
  const stage = getStageById(scenario, session.currentStageId);
  if (!stage) {
    throw new Error(`Unknown stage "${session.currentStageId}".`);
  }
  const option = stage.options.find((o) => o.id === optionId);
  if (!option) {
    throw new Error(`Unknown option "${optionId}" for stage "${stage.id}".`);
  }
  const safeConfidence = CONFIDENCE_LEVELS.includes(confidence) ? confidence : 'medium';

  const existingDecision = session.decisions.find((d) => d.stageId === stage.id);
  if (existingDecision) {
    return { nextSession: session, feedback: existingDecision };
  }

  let confidenceBonus = 0;
  if (session.mode === LAB_MODES.INVESTIGATION) {
    if (option.isPreferred && safeConfidence === 'high') confidenceBonus = 5;
    else if (!option.isPreferred && safeConfidence === 'high') confidenceBonus = -5;
    else if (!option.isPreferred && safeConfidence === 'low') confidenceBonus = 2;
  }

  const pointsAwarded = Math.max(0, option.points + confidenceBonus);
  const nextScore = Math.max(0, session.score + pointsAwarded);
  const nextConfidence = Math.min(100, Math.max(0, session.confidenceScore + option.confidenceDelta));
  const nextStageId = getNextStageId(scenario, stage, option, session.visitedStageIds);
  const preferredOption = stage.options.find((o) => o.isPreferred) || option;

  const decisionRecord = {
    stageId: stage.id,
    stageObjective: stage.objective,
    optionId: option.id,
    optionLabel: option.label,
    plainLanguageOptionLabel: option.plainLanguageLabel,
    confidence: safeConfidence,
    isPreferred: Boolean(option.isPreferred),
    preferredOptionLabel: preferredOption.label,
    pointsAwarded,
    confidenceBonus,
    confidenceDelta: option.confidenceDelta,
    reasoning: option.feedback,
    plainLanguageReasoning: option.plainLanguageFeedback,
    supportingRecordIds: option.supportingRecordIds,
    evidenceCitation: option.evidenceCitation,
    nextStageId,
  };

  const nextSession = {
    ...session,
    decisions: [...session.decisions, decisionRecord],
    score: nextScore,
    confidenceScore: nextConfidence,
  };

  return { nextSession, feedback: decisionRecord };
}

export function advanceStage(session, nextStageId) {
  if (!nextStageId) {
    return {
      ...session,
      currentStageId: null,
      completed: true,
    };
  }
  return {
    ...session,
    currentStageId: nextStageId,
    visitedStageIds: session.visitedStageIds.includes(nextStageId)
      ? session.visitedStageIds
      : [...session.visitedStageIds, nextStageId],
    completed: false,
  };
}

export function computeMaxPreferredScore(scenario) {
  const mainStages = (scenario?.stages || []).filter((s) => !s.isRemedialBranch);
  return mainStages.reduce((total, stage) => {
    const best = Math.max(...stage.options.map((o) => (o.isPreferred ? o.points + 5 : o.points)));
    return total + best;
  }, 0);
}

export function computeDebrief(scenario, session, asOfDate = '2026-12-17') {
  const totalDecisions = session.decisions.length;
  const preferredDecisions = session.decisions.filter((d) => d.isPreferred).length;
  const accuracyPercent = totalDecisions > 0 ? Math.round((preferredDecisions / totalDecisions) * 100) : 0;
  const maxScore = computeMaxPreferredScore(scenario);

  const highConfWrong = session.decisions.filter((d) => !d.isPreferred && d.confidence === 'high').length;
  const highConfRight = session.decisions.filter((d) => d.isPreferred && d.confidence === 'high').length;

  let calibrationLabel = 'Developing Calibration';
  if (totalDecisions > 0 && highConfWrong === 0 && preferredDecisions === totalDecisions && highConfRight >= 1) {
    calibrationLabel = 'Well-Calibrated';
  } else if (highConfWrong > 0) {
    calibrationLabel = 'Overconfident on Weak Evidence';
  } else if (preferredDecisions === totalDecisions) {
    calibrationLabel = 'Cautious & Accurate';
  }

  const hintsUsed = Object.values(session.revealedHints || {}).reduce((n, arr) => n + arr.length, 0);
  const nonPrimaryFlagged = session.flaggedRecords.filter((id) => {
    const rec = scenario.records.find((r) => r.id === id);
    return rec && rec.provenanceStatus !== 'primary_verified';
  }).length;

  return {
    mode: session.mode,
    score: session.score,
    maxScore,
    accuracyPercent,
    preferredDecisions,
    totalDecisions,
    confidenceScore: session.confidenceScore,
    calibrationLabel,
    hintsUsed,
    inspectedCount: session.inspectedRecords.length,
    totalRecords: scenario.records.length,
    flaggedCount: session.flaggedRecords.length,
    accurateFlagCount: nonPrimaryFlagged,
    branchPathTaken: session.visitedStageIds,
    tookRemedialBranch: session.visitedStageIds.some((id) => getStageById(scenario, id)?.isRemedialBranch),
    sourceHealth: summarizeSourceHealth(scenario, asOfDate),
    educationalDisclaimer: scenario.educationalDisclaimer || EDUCATIONAL_DISCLAIMER,
  };
}

/**
 * Handles schemaVersion and dataVersion transitions safely without crashing.
 */
export function migrateProgressPayload(rawPayload, scenario) {
  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return { status: 'empty', session: null, reason: 'No valid progress snapshot found.' };
  }
  if (!scenario) {
    return { status: 'incompatible_version', session: null, reason: 'Scenario definition is unavailable.' };
  }

  const version = text(rawPayload.schemaVersion);

  // Upcast legacy v0.9.0 snapshots (e.g., numeric stageIndex + legacy mode)
  if (LEGACY_UPCAST_VERSIONS.includes(version)) {
    const idx = Number.isInteger(rawPayload.stageIndex) ? rawPayload.stageIndex : 0;
    const mappedStage = scenario.stages[idx] || scenario.stages[0];
    const base = createSessionState(scenario, {
      mode: rawPayload.mode === 'timed' ? LAB_MODES.INVESTIGATION : rawPayload.mode || LAB_MODES.PRACTICE,
    });
    const upcasted = {
      ...base,
      currentStageId: rawPayload.completed ? null : mappedStage?.id || null,
      visitedStageIds: mappedStage ? [mappedStage.id] : [],
      inspectedRecords: Array.isArray(rawPayload.inspectedRecords)
        ? rawPayload.inspectedRecords.filter((id) => scenario.records.some((r) => r.id === id))
        : [],
      flaggedRecords: Array.isArray(rawPayload.flaggedRecords)
        ? rawPayload.flaggedRecords.filter((id) => scenario.records.some((r) => r.id === id))
        : [],
      score: typeof rawPayload.score === 'number' && rawPayload.score >= 0 ? rawPayload.score : 0,
      confidenceScore:
        typeof rawPayload.confidenceScore === 'number'
          ? Math.min(100, Math.max(0, rawPayload.confidenceScore))
          : 50,
      completed: Boolean(rawPayload.completed),
    };
    return {
      status: 'upcasted',
      session: upcasted,
      reason: `Upcasted saved progress from schema v${version} to v${SCHEMA_VERSION}.`,
    };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(version)) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: `Saved progress schema v${version || 'unknown'} is not compatible with v${SCHEMA_VERSION}.`,
    };
  }

  const validStageIds = new Set(scenario.stages.map((s) => s.id));
  const validRecordIds = new Set(scenario.records.map((r) => r.id));

  if (rawPayload.currentStageId && !validStageIds.has(rawPayload.currentStageId)) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: `Saved stage "${rawPayload.currentStageId}" is no longer present in data version ${scenario.dataVersion}.`,
    };
  }

  const decisions = Array.isArray(rawPayload.decisions) ? rawPayload.decisions : [];
  const decisionsStillValid = decisions.every(
    (d) =>
      validStageIds.has(d?.stageId) &&
      getStageById(scenario, d.stageId)?.options?.some((o) => o.id === d.optionId)
  );
  if (!decisionsStillValid) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: `Saved decisions do not match scenario data version ${scenario.dataVersion}.`,
    };
  }

  const normalized = {
    scenarioSlug: scenario.slug,
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario.dataVersion,
    mode: rawPayload.mode === LAB_MODES.INVESTIGATION ? LAB_MODES.INVESTIGATION : LAB_MODES.PRACTICE,
    currentStageId: rawPayload.completed ? null : rawPayload.currentStageId || scenario.stages[0]?.id || null,
    visitedStageIds: (Array.isArray(rawPayload.visitedStageIds) ? rawPayload.visitedStageIds : []).filter((id) =>
      validStageIds.has(id)
    ),
    decisions,
    revealedHints: rawPayload.revealedHints && typeof rawPayload.revealedHints === 'object' ? rawPayload.revealedHints : {},
    inspectedRecords: (Array.isArray(rawPayload.inspectedRecords) ? rawPayload.inspectedRecords : []).filter((id) =>
      validRecordIds.has(id)
    ),
    flaggedRecords: (Array.isArray(rawPayload.flaggedRecords) ? rawPayload.flaggedRecords : []).filter((id) =>
      validRecordIds.has(id)
    ),
    score: typeof rawPayload.score === 'number' && rawPayload.score >= 0 ? rawPayload.score : 0,
    confidenceScore:
      typeof rawPayload.confidenceScore === 'number'
        ? Math.min(100, Math.max(0, rawPayload.confidenceScore))
        : 50,
    completed: Boolean(rawPayload.completed),
  };

  if (normalized.visitedStageIds.length === 0 && normalized.currentStageId) {
    normalized.visitedStageIds = [normalized.currentStageId];
  }

  const status = rawPayload.dataVersion !== scenario.dataVersion ? 'migrated_data_version' : 'current';
  return {
    status,
    session: normalized,
    reason:
      status === 'migrated_data_version'
        ? `Migrated saved progress from data v${rawPayload.dataVersion || 'unknown'} to v${scenario.dataVersion}.`
        : null,
  };
}
