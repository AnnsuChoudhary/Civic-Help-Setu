/**
 * Civic Evidence Redaction Puzzle Engine (#3562)
 *
 * Reusable, deterministic civic-record redaction, PII/quasi-identifier detection,
 * irreversible export validation, human-review gating, branching decision, and
 * schema/data versioning engine.
 *
 * Educational simulation only:
 * - Uses fictional, synthetic civic records by default.
 * - Never requires Aadhaar, bank details, passwords, OTPs, or real personal documents.
 * - Scores measure redaction and evidence-preservation reasoning only; never infer
 *   any real person's legal eligibility, credibility, legal outcome, or risk.
 */

export const SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = ['1.0.0'];
export const LEGACY_UPCAST_VERSIONS = ['0.9.0'];
export const STALE_REFERENCE_DAYS = 365;
export const DEFAULT_AS_OF_DATE = '2026-12-18';

export const GAME_MODES = {
  PRACTICE: 'practice',
  GUIDED: 'guided',
};

export const REDACTION_ACTIONS = ['preserve', 'mask', 'redact'];
export const SEGMENT_CATEGORIES = ['public_interest', 'direct_pii', 'quasi_identifier'];
export const VERIFICATION_STATUSES = ['verified', 'stale', 'unverified'];

export const NOT_LIVE_NOTICE =
  'Fictional civic redaction practice. All names, IDs, offices, and records are synthetic training examples. Never enter real Aadhaar, bank details, passwords, OTPs, or private documents.';

export const EDUCATIONAL_DISCLAIMER =
  'Educational practice only: scores reflect redaction and record-preservation reasoning. Never infer legal eligibility, credibility, legal outcomes, or institutional risk from a game score.';

const OFFICIAL_HOST = /(^|\.)(gov\.in|nic\.in|india\.gov\.in|rti\.gov\.in)$/i;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

const PROHIBITED_INPUT_PATTERNS = [
  { name: 'AADHAAR_NUMBER', regex: /\b\d{4}\s?\d{4}\s?\d{4}\b/ },
  { name: 'PAN_NUMBER', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i },
  { name: 'IFSC_OR_BANK', regex: /\b(?:IFSC|A\/C|Account\s*No\.?)\s*[:#-]?\s*[A-Z0-9]{8,18}\b/i },
  { name: 'PASSWORD_OR_OTP', regex: /\b(?:password|passcode|otp|pin)\s*[:=]\s*\S+/i },
];

const SYNTHETIC_PII_DETECTORS = [
  {
    code: 'SYNTH_PHONE',
    label: 'Phone / Contact Number',
    plainLabel: 'Phone number',
    regex: /(?:\+91[-\s]?)?\b[6-9]\d{4}[-\s]?\d{5}\b/,
  },
  {
    code: 'EMAIL_ADDRESS',
    label: 'Email Address',
    plainLabel: 'Email address',
    regex: /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/i,
  },
  {
    code: 'SYNTH_PERSONAL_ID',
    label: 'Personal Identity Token',
    plainLabel: 'Personal ID number',
    regex: /\bSYNTH-(?:UID|PAN|EPIC|RATION)-[A-Z0-9-]+\b/i,
  },
  {
    code: 'SYNTH_FINANCIAL_TOKEN',
    label: 'Bank / UPI Identifier',
    plainLabel: 'Bank or payment ID',
    regex: /\b(?:SYNTH-(?:ACCT|IFSC|UPI)-[A-Z0-9-]+|[a-z0-9._-]+@synthupi)\b/i,
  },
];

export const EXPORT_TECHNIQUES = [
  {
    id: 'visual_black_highlight',
    label: 'Apply black highlight colour over PDF text without removing underlying characters',
    plainLanguageLabel: 'Put a black colour bar over words without removing the text underneath',
    isIrreversible: false,
    explanation:
      'Visual black highlights or CSS overlays leave the original characters selectable and copyable in the exported file.',
  },
  {
    id: 'flatten_and_scrub',
    label: 'Replace redacted tokens irreversibly, flatten export, and strip revision/metadata layers',
    plainLanguageLabel: 'Permanently delete hidden words, flatten the file, and remove hidden file history',
    isIrreversible: true,
    explanation:
      'True redaction removes underlying characters, flattens layers so hidden text cannot be recovered, and strips author/comment metadata.',
  },
];

export const HUMAN_REVIEW_DECISIONS = [
  {
    id: 'approve_public_release',
    label: 'Sign off & publish synthetic redacted bundle (zero PII, metadata scrubbed, dates/decisions intact)',
    plainLanguageLabel: 'Approve release: personal details removed, file history cleaned, dates and decisions kept',
  },
  {
    id: 'escalate_pio_review',
    label: 'Hold for Public Information Officer / Privacy Reviewer check on borderline quasi-identifiers',
    plainLanguageLabel: 'Send to a human officer to double-check indirect clues before publishing',
  },
  {
    id: 'reject_unsafe_draft',
    label: 'Block release — return draft for PII removal or over-redaction repair',
    plainLanguageLabel: 'Stop release and send the draft back to fix missed personal details or hidden dates',
  },
];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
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

export function isReferenceStale(
  ref,
  asOfDate = DEFAULT_AS_OF_DATE,
  staleDays = STALE_REFERENCE_DAYS
) {
  if (!ref) return true;
  if (ref.verificationStatus === 'stale') return true;
  if (!isIsoDay(ref.checkedOn) || !isIsoDay(asOfDate)) return true;
  return daysBetween(ref.checkedOn, asOfDate) > staleDays;
}

export function latestVerified(scenario) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  const verifiedDates = refs
    .filter((r) => r.verificationStatus !== 'unverified' && isIsoDay(r.checkedOn))
    .map((r) => r.checkedOn)
    .sort();
  return verifiedDates.length ? verifiedDates[verifiedDates.length - 1] : scenario?.effectiveDate || '';
}

export function summarizeSourceHealth(scenario, asOfDate = DEFAULT_AS_OF_DATE) {
  const refs = Array.isArray(scenario?.officialReferences) ? scenario.officialReferences : [];
  let verifiedCount = 0;
  let staleCount = 0;
  let unverifiedCount = 0;
  const flaggedRefs = [];

  refs.forEach((ref) => {
    if (ref.verificationStatus === 'unverified') {
      unverifiedCount += 1;
      flaggedRefs.push({ ...ref, flagReason: ref.staleNote || 'Unverified external reference' });
      return;
    }
    if (isReferenceStale(ref, asOfDate)) {
      staleCount += 1;
      flaggedRefs.push({
        ...ref,
        flagReason:
          ref.staleNote || `Checked on ${ref.checkedOn} (> ${STALE_REFERENCE_DAYS} days before ${asOfDate})`,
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
  const visiting = new Set();
  const visited = new Set();

  function getNextIds(stage, index) {
    const out = [];
    (stage.options || []).forEach((opt) => {
      if (opt.nextStageId === null) return;
      if (opt.nextStageId) out.push(opt.nextStageId);
      else if (stages[index + 1]) out.push(stages[index + 1].id);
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
    getNextIds(byId.get(stageId), idx).forEach((nextId) => dfs(nextId));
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
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(text(scenario.schemaVersion))) {
    problems.push(`unsupported schemaVersion "${scenario.schemaVersion}"`);
  }
  if (!text(scenario.dataVersion)) problems.push('dataVersion is required');
  if (!text(scenario.title)) problems.push('title is required');
  if (!text(scenario.plainLanguageTitle)) problems.push('plainLanguageTitle is required');
  if (!text(scenario.jurisdiction)) problems.push('jurisdiction is required');
  if (!isIsoDay(scenario.effectiveDate)) problems.push('effectiveDate must be YYYY-MM-DD');
  if (!text(scenario.fictionalNotice)) problems.push('fictionalNotice is required');
  if (!Number.isInteger(scenario.levelNumber) || scenario.levelNumber < 1) {
    problems.push('levelNumber must be a positive integer');
  }

  const doc = scenario.document;
  if (!doc || !Array.isArray(doc.segments) || doc.segments.length < 4) {
    problems.push('document.segments must include at least 4 redaction segments');
  } else {
    const segIds = new Set();
    let hasPii = false;
    let hasPublicInterest = false;
    doc.segments.forEach((seg, idx) => {
      if (!text(seg.id)) problems.push(`segment ${idx} missing id`);
      if (segIds.has(seg.id)) problems.push(`duplicate segment id "${seg.id}"`);
      segIds.add(seg.id);
      if (!SEGMENT_CATEGORIES.includes(seg.category)) {
        problems.push(`segment "${seg.id}" invalid category "${seg.category}"`);
      }
      if (!REDACTION_ACTIONS.includes(seg.expectedAction)) {
        problems.push(`segment "${seg.id}" invalid expectedAction "${seg.expectedAction}"`);
      }
      if (seg.category === 'direct_pii') hasPii = true;
      if (seg.category === 'public_interest') hasPublicInterest = true;
      if (!text(seg.rawText) || !text(seg.explanation) || !text(seg.citation)) {
        problems.push(`segment "${seg.id}" must include rawText, explanation, and citation`);
      }
      if (seg.expectedAction === 'mask' && !text(seg.maskedText)) {
        problems.push(`segment "${seg.id}" with expectedAction "mask" requires maskedText`);
      }
      for (const p of PROHIBITED_INPUT_PATTERNS) {
        if (p.regex.test(seg.rawText)) {
          problems.push(`segment "${seg.id}" rawText matches prohibited real-looking pattern ${p.name}`);
        }
      }
    });
    if (!hasPii) problems.push('document must contain at least one direct_pii segment');
    if (!hasPublicInterest) problems.push('document must contain at least one public_interest segment');
  }

  if (!Array.isArray(scenario.stages) || scenario.stages.length < 2) {
    problems.push('at least 2 branching stages are required');
  } else {
    const stageIds = new Set(scenario.stages.map((s) => s.id));
    scenario.stages.forEach((st) => {
      if (!text(st.id) || !text(st.title) || !text(st.prompt)) {
        problems.push(`stage "${st.id}" missing id, title, or prompt`);
      }
      if (!Array.isArray(st.hints) || st.hints.length === 0) {
        problems.push(`stage "${st.id}" requires at least 1 hint`);
      }
      if (!Array.isArray(st.options) || st.options.length < 2) {
        problems.push(`stage "${st.id}" requires at least 2 options`);
      } else {
        st.options.forEach((opt) => {
          if (!text(opt.id) || !text(opt.label) || !text(opt.explanation) || !text(opt.citation)) {
            problems.push(`option "${opt.id}" in stage "${st.id}" missing explanation/citation`);
          }
          if (opt.nextStageId && !stageIds.has(opt.nextStageId)) {
            problems.push(`option "${opt.id}" points to unknown stage "${opt.nextStageId}"`);
          }
        });
      }
    });
    problems.push(...detectBranchingCycles(scenario.stages));
  }

  if (!Array.isArray(scenario.officialReferences) || scenario.officialReferences.length === 0) {
    problems.push('at least 1 officialReference is required');
  } else {
    scenario.officialReferences.forEach((ref, idx) => {
      if (!text(ref.title) || !text(ref.jurisdiction) || !isIsoDay(ref.effectiveDate) || !isIsoDay(ref.checkedOn)) {
        problems.push(`officialReference[${idx}] missing provenance fields`);
      }
      if (!VERIFICATION_STATUSES.includes(ref.verificationStatus)) {
        problems.push(`officialReference[${idx}] invalid verificationStatus`);
      }
      if (ref.verificationStatus !== 'unverified' && !isOfficialHttpsUrl(ref.url)) {
        problems.push(`verified/stale reference "${ref.title}" must use an official https URL`);
      }
    });
  }

  if (!scenario.debrief || !text(scenario.debrief.summary) || !Array.isArray(scenario.debrief.keyPrinciples)) {
    problems.push('debrief summary and keyPrinciples are required');
  }

  return problems;
}

export function loadScenarios(rawList = []) {
  return rawList.filter((sc) => validateScenario(sc).length === 0);
}

export function findScenario(slug, scenarios = []) {
  if (!slug) return null;
  return scenarios.find((s) => s.slug === slug) || null;
}

export function sanitizeReviewerNote(rawNote) {
  const note = typeof rawNote === 'string' ? rawNote.trim().slice(0, 280) : '';
  if (!note) return { safeText: '', blocked: false, reason: null };

  for (const pattern of PROHIBITED_INPUT_PATTERNS) {
    if (pattern.regex.test(note)) {
      return {
        safeText: '',
        blocked: true,
        reason: `Blocked sensitive pattern (${pattern.name}). Never enter Aadhaar, PAN, bank account numbers, passwords, or OTPs.`,
      };
    }
  }
  return { safeText: note, blocked: false, reason: null };
}

export function createSessionState(scenario, mode = GAME_MODES.PRACTICE) {
  const initialSelections = {};
  (scenario?.document?.segments || []).forEach((seg) => {
    initialSelections[seg.id] = 'preserve';
  });

  return {
    schemaVersion: SCHEMA_VERSION,
    dataVersion: scenario?.dataVersion || '2026.12.1',
    scenarioSlug: scenario?.slug || '',
    mode: mode === GAME_MODES.GUIDED ? GAME_MODES.GUIDED : GAME_MODES.PRACTICE,
    segmentActions: initialSelections,
    exportTechniqueId: EXPORT_TECHNIQUES[0].id,
    metadataScrubbed: false,
    humanReviewDecisionId: '',
    humanReviewerNote: '',
    currentStageId: scenario?.stages?.[0]?.id || null,
    hintsRevealed: {},
    decisions: [],
    completed: false,
    startedAt: new Date().toISOString().slice(0, 10),
  };
}

export function setSegmentAction(session, segmentId, action) {
  if (!session || !REDACTION_ACTIONS.includes(action)) return session;
  return {
    ...session,
    segmentActions: {
      ...(session.segmentActions || {}),
      [segmentId]: action,
    },
  };
}

export function setExportHygiene(session, { exportTechniqueId, metadataScrubbed }) {
  if (!session) return session;
  return {
    ...session,
    exportTechniqueId: exportTechniqueId ?? session.exportTechniqueId,
    metadataScrubbed:
      typeof metadataScrubbed === 'boolean' ? metadataScrubbed : session.metadataScrubbed,
  };
}

export function setHumanReviewInput(session, { decisionId, note }) {
  if (!session) return { session, noteCheck: { safeText: '', blocked: false, reason: null } };
  let safeNote = session.humanReviewerNote || '';
  let noteCheck = { safeText: safeNote, blocked: false, reason: null };

  if (typeof note === 'string') {
    noteCheck = sanitizeReviewerNote(note);
    safeNote = noteCheck.blocked ? session.humanReviewerNote || '' : noteCheck.safeText;
  }

  return {
    session: {
      ...session,
      humanReviewDecisionId:
        typeof decisionId === 'string' ? decisionId : session.humanReviewDecisionId,
      humanReviewerNote: safeNote,
    },
    noteCheck,
  };
}

/**
 * Deterministic client-side PII, quasi-identifier linkage, and over-redaction detector.
 */
export function scanRecordForPii(scenario, segmentActions = {}) {
  const segments = scenario?.document?.segments || [];
  const exposedPii = [];
  const overRedactedPublic = [];
  const activeQuasiGroups = new Map();

  segments.forEach((seg) => {
    const action = segmentActions[seg.id] || 'preserve';
    const textValue = action === 'mask' ? seg.maskedText || '[MASKED]' : seg.rawText;

    if (action !== 'redact') {
      const matchedDetectors = [];
      if (action === 'preserve') {
        SYNTHETIC_PII_DETECTORS.forEach((det) => {
          if (det.regex.test(textValue)) matchedDetectors.push(det.label);
        });
      }

      if (seg.category === 'direct_pii') {
        exposedPii.push({
          segmentId: seg.id,
          label: seg.label,
          severity: 'high',
          detectors: matchedDetectors.length ? matchedDetectors : seg.piiTags || ['Direct PII'],
          reason:
            action === 'mask'
              ? 'Direct personal identifier was only masked; direct PII must be fully redacted.'
              : `Direct PII (${(seg.piiTags || ['personal identifier']).join(', ')}) remains exposed in published text.`,
          plainLanguageReason:
            action === 'mask'
              ? 'Masking is not enough for direct personal details—redact this item completely.'
              : 'Personal details are still visible here and must be redacted before publishing.',
        });
      } else if (seg.category === 'quasi_identifier' && action === 'preserve') {
        const group = seg.quasiIdGroup || 'default';
        const list = activeQuasiGroups.get(group) || [];
        list.push(seg);
        activeQuasiGroups.set(group, list);
      }
    }

    if (seg.category === 'public_interest' && action !== 'preserve') {
      overRedactedPublic.push({
        segmentId: seg.id,
        label: seg.label,
        actionTaken: action,
        reason: `Public-interest detail (${seg.label}) was ${action === 'redact' ? 'redacted' : 'masked'}, obscuring dates, official orders, or accountability evidence.`,
        plainLanguageReason: `You hid an important public fact (${seg.label}). Keep dates, official orders, and findings visible.`,
      });
    }
  });

  const quasiLinkageRisks = [];
  for (const [group, groupSegs] of activeQuasiGroups.entries()) {
    if (groupSegs.length >= 2) {
      quasiLinkageRisks.push({
        quasiIdGroup: group,
        segmentIds: groupSegs.map((s) => s.id),
        labels: groupSegs.map((s) => s.label),
        severity: 'medium',
        reason: `Combining unmasked quasi-identifiers (${groupSegs.map((s) => s.label).join(' + ')}) creates a re-identification risk.`,
        plainLanguageReason: `Leaving ${groupSegs.map((s) => s.label).join(' and ')} visible together can reveal who the person is.`,
      });
    } else if (groupSegs.length === 1 && groupSegs[0].expectedAction !== 'preserve') {
      quasiLinkageRisks.push({
        quasiIdGroup: group,
        segmentIds: [groupSegs[0].id],
        labels: [groupSegs[0].label],
        severity: 'low',
        reason: `${groupSegs[0].label} contains specific local context that should be generalized/masked or redacted.`,
        plainLanguageReason: `${groupSegs[0].label} has specific details that should be generalized or hidden.`,
      });
    }
  }

  return {
    exposedPii,
    quasiLinkageRisks,
    overRedactedPublic,
    isSafeToExport: exposedPii.length === 0 && quasiLinkageRisks.length === 0,
    preservesPublicInterest: overRedactedPublic.length === 0,
  };
}

export function evaluateRedactions(scenario, segmentActions = {}) {
  const segments = scenario?.document?.segments || [];
  let earnedPoints = 0;
  let maxPoints = 0;
  let correctCount = 0;

  const items = segments.map((seg) => {
    const chosen = segmentActions[seg.id] || 'preserve';
    const accepted = Array.isArray(seg.acceptedActions) && seg.acceptedActions.length
      ? seg.acceptedActions
      : [seg.expectedAction];
    const isExact = chosen === seg.expectedAction;
    const isAcceptable = accepted.includes(chosen);
    const pts = seg.points || 10;
    maxPoints += pts;

    let awarded = 0;
    if (isExact) {
      awarded = pts;
      correctCount += 1;
    } else if (isAcceptable) {
      awarded = Math.round(pts * 0.7);
      correctCount += 1;
    }
    earnedPoints += awarded;

    return {
      segmentId: seg.id,
      label: seg.label,
      category: seg.category,
      chosenAction: chosen,
      expectedAction: seg.expectedAction,
      acceptedActions: accepted,
      isExact,
      isAcceptable,
      awardedPoints: awarded,
      maxPoints: pts,
      explanation: seg.explanation,
      plainLanguageExplanation: seg.plainLanguageExplanation || seg.explanation,
      citation: seg.citation,
    };
  });

  const scan = scanRecordForPii(scenario, segmentActions);
  return {
    items,
    correctCount,
    totalCount: segments.length,
    earnedPoints,
    maxPoints,
    accuracyPercent: segments.length ? Math.round((correctCount / segments.length) * 100) : 0,
    scan,
  };
}

export function buildRedactedPreview(scenario, segmentActions = {}) {
  const segments = scenario?.document?.segments || [];
  return segments.map((seg) => {
    const action = segmentActions[seg.id] || 'preserve';
    let displayText = seg.rawText;
    if (action === 'redact') {
      displayText = `[REDACTED: ${seg.redactionTag || 'PERSONAL DATA'}]`;
    } else if (action === 'mask') {
      displayText = seg.maskedText || '[GENERALIZED]';
    }
    return {
      id: seg.id,
      label: seg.label,
      action,
      displayText,
      category: seg.category,
    };
  });
}

export function evaluateExportChecks(scenario, session) {
  const redactionEval = evaluateRedactions(scenario, session?.segmentActions);
  const technique = EXPORT_TECHNIQUES.find((t) => t.id === session?.exportTechniqueId) || EXPORT_TECHNIQUES[0];
  const metadataScrubbed = Boolean(session?.metadataScrubbed);
  const humanDecision = session?.humanReviewDecisionId || '';

  const checks = [
    {
      id: 'pii_scan_clear',
      label: 'Zero unredacted direct PII or quasi-identifier linkage risks',
      plainLanguageLabel: 'No personal details or indirect clues left visible',
      passed: redactionEval.scan.isSafeToExport,
      detail: redactionEval.scan.isSafeToExport
        ? 'Automated scan detected zero exposed personal identifiers or re-identification combinations.'
        : `${redactionEval.scan.exposedPii.length} direct PII and ${redactionEval.scan.quasiLinkageRisks.length} quasi-ID risk(s) remain.`,
    },
    {
      id: 'public_interest_intact',
      label: 'Public-interest dates, official orders, and audit findings preserved',
      plainLanguageLabel: 'Important dates, decisions, and public facts kept visible',
      passed: redactionEval.scan.preservesPublicInterest,
      detail: redactionEval.scan.preservesPublicInterest
        ? 'All public-interest dates, decisions, and accountability identifiers remain readable.'
        : `${redactionEval.scan.overRedactedPublic.length} public-interest segment(s) were over-redacted.`,
    },
    {
      id: 'irreversible_export_method',
      label: 'Irreversible export method selected (characters removed & layers flattened)',
      plainLanguageLabel: 'Permanent deletion selected (not just a colour bar over text)',
      passed: Boolean(technique.isIrreversible),
      detail: technique.explanation,
    },
    {
      id: 'metadata_scrubbed',
      label: 'Hidden document metadata, revision logs, comments, and EXIF stripped',
      plainLanguageLabel: 'Hidden file history, author names, and comments cleaned',
      passed: metadataScrubbed,
      detail: metadataScrubbed
        ? 'Document properties, tracked changes, and embedded comments are marked for stripping before export.'
        : 'Metadata scrub is not confirmed—revision history or author tags could leak identities.',
    },
    {
      id: 'human_review_logged',
      label: 'Human-in-the-loop review decision recorded',
      plainLanguageLabel: 'A human reviewer sign-off choice is recorded',
      passed: Boolean(humanDecision),
      detail: humanDecision
        ? `Human review decision recorded: ${humanDecision}.`
        : 'Select a human review release decision before finalizing the export gate.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const expectedHumanDecision =
    redactionEval.scan.isSafeToExport &&
    redactionEval.scan.preservesPublicInterest &&
    technique.isIrreversible &&
    metadataScrubbed
      ? 'approve_public_release'
      : redactionEval.scan.exposedPii.length > 0 || !technique.isIrreversible || !metadataScrubbed
        ? 'reject_unsafe_draft'
        : 'escalate_pio_review';

  const humanDecisionAligned = humanDecision === expectedHumanDecision;

  return {
    checks,
    passedCount,
    totalChecks: checks.length,
    allTechnicalChecksPassed: checks.slice(0, 4).every((c) => c.passed),
    readyForRelease: checks.every((c) => c.passed) && humanDecision === 'approve_public_release',
    expectedHumanDecision,
    humanDecisionAligned,
  };
}

export function getStageById(scenario, stageId) {
  if (!scenario?.stages?.length) return null;
  return scenario.stages.find((s) => s.id === stageId) || scenario.stages[0];
}

export function revealHint(session, stageId) {
  if (!session || !stageId) return session;
  const current = session.hintsRevealed?.[stageId] || 0;
  return {
    ...session,
    hintsRevealed: {
      ...(session.hintsRevealed || {}),
      [stageId]: current + 1,
    },
  };
}

export function applyStageDecision(scenario, session, stageId, optionId) {
  const stage = getStageById(scenario, stageId);
  if (!stage) return session;
  const option = stage.options.find((o) => o.id === optionId);
  if (!option) return session;

  const entry = {
    stageId: stage.id,
    stageTitle: stage.title,
    plainLanguageStageTitle: stage.plainLanguageTitle || stage.title,
    optionId: option.id,
    optionLabel: option.label,
    plainLanguageOptionLabel: option.plainLanguageLabel || option.label,
    isOptimal: Boolean(option.isOptimal),
    points: Number(option.points) || 0,
    outcomeTitle: option.outcomeTitle || (option.isOptimal ? 'Strong redaction choice' : 'Risky redaction path'),
    explanation: option.explanation,
    plainLanguageExplanation: option.plainLanguageExplanation || option.explanation,
    citation: option.citation,
    nextStageId: option.nextStageId === undefined ? undefined : option.nextStageId,
  };

  const filtered = (session.decisions || []).filter((d) => d.stageId !== stage.id);
  return {
    ...session,
    decisions: [...filtered, entry],
  };
}

export function advanceStage(scenario, session, currentStageId) {
  const stages = scenario?.stages || [];
  const idx = stages.findIndex((s) => s.id === currentStageId);
  const decision = (session.decisions || []).find((d) => d.stageId === currentStageId);

  if (decision?.nextStageId === null) {
    return { ...session, completed: true, currentStageId: null };
  }
  if (decision?.nextStageId) {
    return { ...session, currentStageId: decision.nextStageId };
  }

  for (let i = idx + 1; i < stages.length; i += 1) {
    if (!stages[i].isBranchOnly) {
      return { ...session, currentStageId: stages[i].id };
    }
  }

  return { ...session, completed: true, currentStageId: null };
}

export function computeDebrief(scenario, session) {
  const redactionEval = evaluateRedactions(scenario, session?.segmentActions);
  const exportEval = evaluateExportChecks(scenario, session);
  const decisions = session?.decisions || [];
  const branchScore = decisions.reduce((acc, d) => acc + (Number(d.points) || 0), 0);
  const maxBranchScore = (scenario?.stages || [])
    .filter((s) => !s.isBranchOnly || decisions.some((d) => d.stageId === s.id))
    .reduce((acc, s) => acc + Math.max(...s.options.map((o) => Number(o.points) || 0), 0), 0);

  const exportPoints = exportEval.passedCount * 10 + (exportEval.humanDecisionAligned ? 15 : 0);
  const maxExportPoints = exportEval.totalChecks * 10 + 15;

  const totalScore = redactionEval.earnedPoints + branchScore + exportPoints;
  const maxScore = redactionEval.maxPoints + maxBranchScore + maxExportPoints;
  const optimalDecisions = decisions.filter((d) => d.isOptimal).length;
  const tookRemedialBranch = decisions.some((d) => {
    const st = scenario?.stages?.find((s) => s.id === d.stageId);
    return Boolean(st?.isBranchOnly);
  });

  return {
    mode: session?.mode || GAME_MODES.PRACTICE,
    redactionEval,
    exportEval,
    branchScore,
    maxBranchScore,
    exportPoints,
    maxExportPoints,
    score: totalScore,
    maxScore,
    accuracyPercent: maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0,
    optimalDecisions,
    totalDecisions: decisions.length,
    tookRemedialBranch,
    educationalDisclaimer: EDUCATIONAL_DISCLAIMER,
  };
}

/**
 * Migrates saved progress snapshots from 0.9.0 -> 1.0.0 and validates against
 * current scenario ground truth / dataVersion.
 */
export function migrateProgressPayload(rawPayload, scenario) {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { status: 'corrupted', session: null, reason: 'Saved progress payload was invalid.' };
  }

  const version = text(rawPayload.schemaVersion) || '0.9.0';
  if (!SUPPORTED_SCHEMA_VERSIONS.includes(version) && !LEGACY_UPCAST_VERSIONS.includes(version)) {
    return {
      status: 'incompatible_version',
      session: null,
      reason: `Unsupported progress schema version "${version}".`,
    };
  }

  const base = createSessionState(scenario, rawPayload.mode);
  const rawActions = rawPayload.segmentActions || rawPayload.redactions || {};
  const sanitizedActions = { ...base.segmentActions };
  Object.entries(rawActions).forEach(([segId, action]) => {
    if (segId in sanitizedActions && REDACTION_ACTIONS.includes(action)) {
      sanitizedActions[segId] = action;
    }
  });

  const rawDecisions = Array.isArray(rawPayload.decisions)
    ? rawPayload.decisions
    : Array.isArray(rawPayload.stageChoices)
      ? rawPayload.stageChoices
      : [];

  let rebuilt = {
    ...base,
    segmentActions: sanitizedActions,
    exportTechniqueId: EXPORT_TECHNIQUES.some((t) => t.id === rawPayload.exportTechniqueId)
      ? rawPayload.exportTechniqueId
      : base.exportTechniqueId,
    metadataScrubbed: Boolean(rawPayload.metadataScrubbed),
    humanReviewDecisionId: HUMAN_REVIEW_DECISIONS.some((h) => h.id === rawPayload.humanReviewDecisionId)
      ? rawPayload.humanReviewDecisionId
      : '',
    humanReviewerNote: sanitizeReviewerNote(rawPayload.humanReviewerNote).safeText,
    hintsRevealed:
      rawPayload.hintsRevealed && typeof rawPayload.hintsRevealed === 'object'
        ? rawPayload.hintsRevealed
        : {},
    completed: Boolean(rawPayload.completed),
    startedAt: isIsoDay(rawPayload.startedAt) ? rawPayload.startedAt : base.startedAt,
  };

  rawDecisions.forEach((d) => {
    if (d?.stageId && d?.optionId) {
      rebuilt = applyStageDecision(scenario, rebuilt, d.stageId, d.optionId);
    }
  });

  const validStage = scenario?.stages?.some((s) => s.id === rawPayload.currentStageId);
  rebuilt.currentStageId = rebuilt.completed
    ? null
    : validStage
      ? rawPayload.currentStageId
      : base.currentStageId;

  const dataVersionChanged = Boolean(
    rawPayload.dataVersion && scenario?.dataVersion && rawPayload.dataVersion !== scenario.dataVersion
  );

  return {
    status: version === SCHEMA_VERSION ? (dataVersionChanged ? 'data_updated' : 'ok') : 'migrated',
    session: rebuilt,
    dataVersionChanged,
    reason:
      version !== SCHEMA_VERSION
        ? `Upgraded saved progress from schema ${version} to ${SCHEMA_VERSION}.`
        : dataVersionChanged
          ? `Scenario updated to dataVersion ${scenario.dataVersion}; scores recomputed deterministically.`
          : null,
  };
}
