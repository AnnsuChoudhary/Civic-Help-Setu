/**
 * Multi-Signal Contributor Ranking Engine
 *
 * Implements a transparent, deterministic scoring system for open-source contributors:
 * - Balances multiple weighted contribution dimensions:
 *   * Merged Pull Requests (core logic, features, bug fixes)
 *   * Rigorous Code Reviews & constructive inline comments
 *   * Documentation Stewarding & Guides
 *   * Test Coverage & Verification suites added
 *   * Issue Triage & Bug Reproduction reports
 * - Strict Anti-Gaming & Quality Checks:
 *   * Filters out automated bots (dependabot, github-actions, renovate)
 *   * Enforces diminishing marginal returns on high-frequency small edits
 *   * Subtracts spam or rejected pull requests
 * - Emits transparent explainability breakdown for every scored contributor
 * - (#6559) Configurable 9-category contribution model, exclusion/exception rules,
 *   deterministic tie-handling, attribution error reporting, permission-controlled
 *   maintainer governance with immutable audit trail, and privacy-safe periodic recaps.
 */

import {
  DEFAULT_RANKING_CONFIG,
  CONTRIBUTION_TYPES,
  CONTRIBUTION_STATUSES,
  MAINTAINER_ROLES,
  resolveRankingConfig,
  getSortedTiers
} from '../data/contributorRankingConfig.js';
import {
  deduplicateEvents,
  isLowSignalReviewComment,
  reconcileActivitySnapshot,
  sanitizePublicEvent,
  sanitizePublicUrl,
  redactPrivateText
} from './contributorActivityService.js';

export const KNOWN_BOT_PATTERNS = [
  /\[bot\]$/i,
  /^dependabot/i,
  /^renovate/i,
  /^github-actions/i,
  /^allcontributors/i
];

export const SCORING_WEIGHTS = Object.freeze({
  MERGED_FEATURE_PR: 25,
  MERGED_BUGFIX_PR: 18,
  MERGED_DOC_PR: 10,
  CONSTRUCTIVE_CODE_REVIEW: 8,
  TEST_SUITE_CONTRIBUTION: 15,
  VALID_ISSUE_TRIAGE: 5,
  SPAM_OR_MALICIOUS_PR_PENALTY: -30
});

export const CONTRIBUTOR_TIERS = Object.freeze({
  INITIATE: 'INITIATE',       // 0 - 29 pts
  APPRENTICE: 'APPRENTICE',   // 30 - 74 pts
  BUILDER: 'BUILDER',         // 75 - 149 pts
  CORE_STEWARD: 'CORE_STEWARD', // 150 - 299 pts
  FELLOW: 'FELLOW'            // 300+ pts
});

/**
 * Determines whether a given username corresponds to an automated bot
 * @param {string} username GitHub handle
 * @returns {boolean} True if identified as a bot
 */
export function isBotAccount(username = '') {
  if (typeof username !== 'string' || !username.trim()) return true;
  return KNOWN_BOT_PATTERNS.some(pattern => pattern.test(username.trim()));
}

/**
 * Calculates contributor tier based on total aggregated score
 * @param {number} totalScore
 * @returns {string} Contributor tier identifier
 */
export function resolveContributorTier(totalScore = 0) {
  if (totalScore >= 300) return CONTRIBUTOR_TIERS.FELLOW;
  if (totalScore >= 150) return CONTRIBUTOR_TIERS.CORE_STEWARD;
  if (totalScore >= 75) return CONTRIBUTOR_TIERS.BUILDER;
  if (totalScore >= 30) return CONTRIBUTOR_TIERS.APPRENTICE;
  return CONTRIBUTOR_TIERS.INITIATE;
}

/**
 * Computes deterministic score and explainability breakdown for a contributor
 * @param {Object} signals Contributor activity counters
 * @returns {Object} Scored profile with itemized rationale
 */
export function calculateContributorScore(signals = {}) {
  const {
    username = 'unknown',
    mergedFeaturePRs = 0,
    mergedBugfixPRs = 0,
    mergedDocPRs = 0,
    reviewsConducted = 0,
    testsAdded = 0,
    issuesTriaged = 0,
    spamOrInvalidPRs = 0
  } = signals;

  if (isBotAccount(username)) {
    return {
      username,
      totalScore: 0,
      tier: CONTRIBUTOR_TIERS.INITIATE,
      isBot: true,
      breakdown: {},
      rationale: 'Automated service accounts and bots are excluded from rankings'
    };
  }

  // Calculate points with diminishing return bounds
  const featureScore = Math.max(0, mergedFeaturePRs) * SCORING_WEIGHTS.MERGED_FEATURE_PR;
  const bugfixScore = Math.max(0, mergedBugfixPRs) * SCORING_WEIGHTS.MERGED_BUGFIX_PR;
  const docScore = Math.min(50, Math.max(0, mergedDocPRs) * SCORING_WEIGHTS.MERGED_DOC_PR); // capped at 50 to prevent micro-doc spam
  const reviewScore = Math.min(80, Math.max(0, reviewsConducted) * SCORING_WEIGHTS.CONSTRUCTIVE_CODE_REVIEW);
  const testScore = Math.max(0, testsAdded) * SCORING_WEIGHTS.TEST_SUITE_CONTRIBUTION;
  const triageScore = Math.min(30, Math.max(0, issuesTriaged) * SCORING_WEIGHTS.VALID_ISSUE_TRIAGE);
  const penalty = Math.max(0, spamOrInvalidPRs) * SCORING_WEIGHTS.SPAM_OR_MALICIOUS_PR_PENALTY;

  const rawSum = featureScore + bugfixScore + docScore + reviewScore + testScore + triageScore + penalty;
  const totalScore = Math.max(0, rawSum); // Total cannot fall below zero

  return {
    username,
    totalScore,
    tier: resolveContributorTier(totalScore),
    isBot: false,
    breakdown: {
      featurePRs: { count: mergedFeaturePRs, points: featureScore },
      bugfixPRs: { count: mergedBugfixPRs, points: bugfixScore },
      docPRs: { count: mergedDocPRs, points: docScore },
      reviews: { count: reviewsConducted, points: reviewScore },
      tests: { count: testsAdded, points: testScore },
      triage: { count: issuesTriaged, points: triageScore },
      penalties: { count: spamOrInvalidPRs, points: penalty }
    },
    rationale: `Scored ${totalScore} pts across code, reviews, documentation, and tests.`
  };
}

export class ContributorRankingEngine {
  constructor() {
    this.profiles = new Map();
  }

  ingestContributor(activityData) {
    const scored = calculateContributorScore(activityData);
    this.profiles.set(scored.username, scored);
    return scored;
  }

  getRankedLeaderboard() {
    const valid = Array.from(this.profiles.values()).filter(p => !p.isBot);
    return valid.sort((a, b) => b.totalScore - a.totalScore);
  }
}

/* ============================================================================
 * #6559 Transparent, Explainable Contribution Ranking, Governance & Recaps
 * ============================================================================ */

export class GovernanceError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'GovernanceError';
    this.code = code;
  }
}

/**
 * Checks if an actor holds maintainer or admin privileges.
 * @param {Object|null|undefined} actor
 * @returns {boolean}
 */
export function isMaintainerActor(actor) {
  if (!actor || typeof actor !== 'object') return false;
  const role = String(actor.role || '').trim().toLowerCase();
  return Boolean(actor.username || actor.id) && MAINTAINER_ROLES.includes(role);
}

function assertMaintainer(actor, actionName) {
  if (!isMaintainerActor(actor)) {
    throw new GovernanceError(
      'FORBIDDEN',
      `Maintainer or admin permission is required to ${actionName}.`
    );
  }
}

function assertReason(reason) {
  const trimmed = typeof reason === 'string' ? reason.trim() : '';
  if (trimmed.length < 5) {
    throw new GovernanceError(
      'VALIDATION_ERROR',
      'A clear reason (at least 5 characters) is required for audit traceability.'
    );
  }
  return redactPrivateText(trimmed);
}

function deepFreezeClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function computeCalculationDigest(payload) {
  const serialized = JSON.stringify(payload);
  let hash = 2166136261;
  for (let i = 0; i < serialized.length; i += 1) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `calc_${(hash >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Resolves tier progress, next milestone, and percentage from configured tiers.
 * @param {number} totalScore
 * @param {Object} [config]
 * @returns {Object}
 */
export function resolveTierDetails(totalScore = 0, config = DEFAULT_RANKING_CONFIG) {
  const resolved = resolveRankingConfig(config);
  const tiers = getSortedTiers(resolved);
  const safeScore = Math.max(resolved.scoreFloor ?? 0, Number(totalScore) || 0);

  let currentIndex = 0;
  for (let i = 0; i < tiers.length; i += 1) {
    if (safeScore >= tiers[i].minScore) {
      currentIndex = i;
    }
  }

  const current = tiers[currentIndex];
  const next = tiers[currentIndex + 1] || null;
  if (!next) {
    return {
      current,
      next: null,
      pointsToNext: 0,
      progressPercent: 100
    };
  }

  const span = Math.max(1, next.minScore - current.minScore);
  const earnedInTier = Math.max(0, safeScore - current.minScore);
  return {
    current,
    next,
    pointsToNext: Math.max(0, next.minScore - safeScore),
    progressPercent: Math.min(100, Math.round((earnedInTier / span) * 100))
  };
}

/**
 * Evaluates whether a documented maintainer exception is valid per config rules.
 * @param {Object|null|undefined} exception
 * @param {Object} [config]
 * @returns {boolean}
 */
export function hasValidDocumentedException(exception, config = DEFAULT_RANKING_CONFIG) {
  if (!exception || typeof exception !== 'object') return false;
  const rules = resolveRankingConfig(config).exceptionRules;
  if (rules.requiresApprovedBy && !String(exception.approvedBy || '').trim()) return false;
  if (rules.requiresReason && !String(exception.reason || '').trim()) return false;
  if (rules.requiresDocumentedUrl && !sanitizePublicUrl(exception.documentedUrl)) return false;
  return true;
}

/**
 * Evaluates whether an activity event qualifies under configured ranking rules.
 * Strictly excludes bots, spam, duplicates, abandoned PRs, unmerged changes,
 * removed GitHub records, and low-signal reviews unless a documented exception applies.
 *
 * @param {Object} event
 * @param {Object} [config]
 * @returns {{
 *   qualified: boolean,
 *   category: string | null,
 *   points: number,
 *   exclusionReason: string | null,
 *   exceptionApplied: boolean
 * }}
 */
export function qualifyActivityEvent(event = {}, config = DEFAULT_RANKING_CONFIG) {
  const resolved = resolveRankingConfig(config);
  const username = String(event.username || '').trim();
  const isBot = isBotAccount(username) || event.status === CONTRIBUTION_STATUSES.BOT;

  if (isBot) {
    return {
      qualified: false,
      category: event.category || null,
      points: 0,
      exclusionReason: 'Automated bot account excluded from contributor ranking.',
      exceptionApplied: false
    };
  }

  const categoryDef = resolved.categories[event.category];
  if (!categoryDef) {
    return {
      qualified: false,
      category: event.category || null,
      points: 0,
      exclusionReason: `Unrecognized contribution category: ${event.category || 'unknown'}.`,
      exceptionApplied: false
    };
  }

  const basePoints =
    event.subType && categoryDef.subTypeWeights && Number.isFinite(categoryDef.subTypeWeights[event.subType])
      ? categoryDef.subTypeWeights[event.subType]
      : categoryDef.weight;

  const exceptionApplied = hasValidDocumentedException(event.exception, resolved);
  const status = String(event.status || '').toLowerCase();

  // Strictly block raw commit-only events from ranking alone.
  if (String(event.sourceType || '').toLowerCase() === 'commit' && !exceptionApplied) {
    return {
      qualified: false,
      category: categoryDef.id,
      points: 0,
      exclusionReason: 'Raw commit counts alone are excluded; link to merged PRs, reviews, docs, or other verified contributions.',
      exceptionApplied: false
    };
  }

  if (resolved.excludedStatuses.includes(status)) {
    if (!exceptionApplied) {
      const reasonMap = {
        [CONTRIBUTION_STATUSES.SPAM]: 'Marked as spam or invalid; excluded from qualifying totals.',
        [CONTRIBUTION_STATUSES.DUPLICATE]: 'Duplicate of existing work; excluded from qualifying totals.',
        [CONTRIBUTION_STATUSES.ABANDONED]: 'Abandoned pull request or issue; excluded unless a documented exception applies.',
        [CONTRIBUTION_STATUSES.UNMERGED]: 'Unmerged or reverted change; excluded unless a documented exception applies.',
        [CONTRIBUTION_STATUSES.REMOVED]: 'Upstream GitHub item was removed or deleted; excluded unless a documented exception applies.',
        [CONTRIBUTION_STATUSES.BOT]: 'Automated bot activity excluded.'
      };
      return {
        qualified: false,
        category: categoryDef.id,
        points: 0,
        exclusionReason: reasonMap[status] || `Status "${status}" is excluded from qualifying totals.`,
        exceptionApplied: false
      };
    }
  }

  // Filter low-signal review comments unless a maintainer recorded an exception.
  if (
    categoryDef.id === CONTRIBUTION_TYPES.REVIEWS &&
    typeof event.commentBody === 'string' &&
    isLowSignalReviewComment(event.commentBody, resolved.reviewRules) &&
    !exceptionApplied
  ) {
    return {
      qualified: false,
      category: categoryDef.id,
      points: 0,
      exclusionReason: 'Review comment did not meet substantive feedback guidelines (e.g., generic "LGTM" or "+1").',
      exceptionApplied: false
    };
  }

  return {
    qualified: true,
    category: categoryDef.id,
    points: basePoints,
    exclusionReason: null,
    exceptionApplied
  };
}

/**
 * Deterministic, explainable rank calculation for a single contributor across
 * all 9 recognized contribution types.
 *
 * @param {string} username
 * @param {Array<Object>} events All canonical events (filtered to username inside)
 * @param {Object} [options]
 * @param {Array<Object>} [options.adjustments] Manual maintainer adjustments
 * @param {Object} [options.config] Custom ranking policy override
 * @param {string|null} [options.periodStart] ISO date filter (inclusive)
 * @param {string|null} [options.periodEnd] ISO date filter (inclusive)
 * @returns {Object}
 */
export function calculateExplainableRank(username, events = [], options = {}) {
  const resolved = resolveRankingConfig(options.config);
  const normalizedHandle = String(username || '').trim();
  const handleKey = normalizedHandle.toLowerCase();

  if (isBotAccount(normalizedHandle)) {
    return {
      username: normalizedHandle,
      isBot: true,
      configVersion: resolved.version,
      totalScore: 0,
      tier: resolveTierDetails(0, resolved).current.id,
      tierDetails: resolveTierDetails(0, resolved),
      diversityCount: 0,
      qualifyingEventCount: 0,
      excludedEventCount: 0,
      breakdown: {},
      qualifyingEvents: [],
      excludedEvents: [],
      manualAdjustments: [],
      tierReachedAt: null,
      rationale: 'Automated bot accounts are excluded from contributor rankings.',
      disclaimer: resolved.statements.notPersonalWorth,
      dataLimitations: resolved.statements.dataLimitations,
      calculationDigest: computeCalculationDigest({ username: handleKey, isBot: true, version: resolved.version })
    };
  }

  const startMs = options.periodStart ? Date.parse(options.periodStart) : null;
  const endMs = options.periodEnd ? Date.parse(options.periodEnd) : null;

  const { events: deduped } = deduplicateEvents(events);
  const userEvents = deduped
    .filter((event) => String(event.username || '').trim().toLowerCase() === handleKey)
    .filter((event) => {
      if (!startMs && !endMs) return true;
      if (!event.timestamp) return true;
      const t = Date.parse(event.timestamp);
      if (!Number.isFinite(t)) return true;
      if (startMs && t < startMs) return false;
      if (endMs && t > endMs) return false;
      return true;
    })
    .sort((a, b) => {
      const ta = a.timestamp ? Date.parse(a.timestamp) : 0;
      const tb = b.timestamp ? Date.parse(b.timestamp) : 0;
      return ta - tb || String(a.id).localeCompare(String(b.id));
    });

  const breakdown = {};
  for (const catId of Object.keys(resolved.categories)) {
    const def = resolved.categories[catId];
    breakdown[catId] = {
      id: catId,
      label: def.label,
      shortLabel: def.shortLabel,
      count: 0,
      rawPoints: 0,
      cap: def.cycleCap,
      capApplied: false,
      points: 0,
      adjustmentPoints: 0,
      isCode: Boolean(def.isCode)
    };
  }

  const qualifyingEvents = [];
  const excludedEvents = [];

  for (const event of userEvents) {
    const verdict = qualifyActivityEvent(event, resolved);
    const publicCopy = sanitizePublicEvent(event);

    if (!verdict.qualified) {
      excludedEvents.push({
        ...publicCopy,
        awardedPoints: 0,
        exclusionReason: verdict.exclusionReason
      });
      continue;
    }

    const bucket = breakdown[verdict.category];
    bucket.count += 1;
    bucket.rawPoints += verdict.points;
    qualifyingEvents.push({
      ...publicCopy,
      awardedPoints: verdict.points,
      exceptionApplied: verdict.exceptionApplied
    });
  }

  // Apply per-cycle category caps (diminishing returns).
  let categoryTotal = 0;
  let diversityCount = 0;
  for (const bucket of Object.values(breakdown)) {
    if (bucket.cap !== null && bucket.cap !== undefined && bucket.rawPoints > bucket.cap) {
      bucket.points = bucket.cap;
      bucket.capApplied = true;
    } else {
      bucket.points = bucket.rawPoints;
    }
    if (bucket.count > 0) {
      diversityCount += 1;
    }
    categoryTotal += bucket.points;
  }

  // Apply documented maintainer manual adjustments.
  const userAdjustments = (Array.isArray(options.adjustments) ? options.adjustments : [])
    .filter((adj) => String(adj.username || '').trim().toLowerCase() === handleKey)
    .filter((adj) => {
      if (!startMs && !endMs) return true;
      if (!adj.timestamp) return true;
      const t = Date.parse(adj.timestamp);
      if (!Number.isFinite(t)) return true;
      if (startMs && t < startMs) return false;
      if (endMs && t > endMs) return false;
      return true;
    })
    .map((adj) => ({
      id: adj.id,
      category: adj.category || null,
      pointsDelta: Number(adj.pointsDelta) || 0,
      reason: redactPrivateText(adj.reason || ''),
      actor: adj.actor || null,
      documentedUrl: sanitizePublicUrl(adj.documentedUrl),
      timestamp: adj.timestamp || null
    }));

  let adjustmentTotal = 0;
  for (const adj of userAdjustments) {
    adjustmentTotal += adj.pointsDelta;
    if (adj.category && breakdown[adj.category]) {
      breakdown[adj.category].adjustmentPoints += adj.pointsDelta;
    }
  }

  const totalScore = Math.max(resolved.scoreFloor ?? 0, categoryTotal + adjustmentTotal);
  const tierDetails = resolveTierDetails(totalScore, resolved);

  // Determine earliest timestamp where the contributor reached their current tier minScore.
  let running = 0;
  let tierReachedAt = null;
  const targetMin = tierDetails.current.minScore;
  if (targetMin === 0) {
    tierReachedAt = qualifyingEvents[0]?.timestamp || null;
  } else {
    const runningByCategory = {};
    for (const evt of qualifyingEvents) {
      const cat = evt.category;
      const def = resolved.categories[cat];
      const prevRaw = runningByCategory[cat] || 0;
      const prevCapped = def.cycleCap != null ? Math.min(prevRaw, def.cycleCap) : prevRaw;
      const nextRaw = prevRaw + evt.awardedPoints;
      const nextCapped = def.cycleCap != null ? Math.min(nextRaw, def.cycleCap) : nextRaw;
      runningByCategory[cat] = nextRaw;
      running += (nextCapped - prevCapped);
      if (running >= targetMin && !tierReachedAt) {
        tierReachedAt = evt.timestamp || null;
      }
    }
    if (!tierReachedAt && userAdjustments.length > 0) {
      tierReachedAt = userAdjustments[userAdjustments.length - 1].timestamp || null;
    }
  }

  const activeCategoryNames = Object.values(breakdown)
    .filter((b) => b.count > 0)
    .map((b) => b.shortLabel);

  const rationale = qualifyingEvents.length === 0 && userAdjustments.length === 0
    ? `No qualifying activity yet under policy v${resolved.version}. Excluded items do not count unless a documented exception applies.`
    : `Earned ${totalScore} qualifying pts (${tierDetails.current.label}) across ${diversityCount} ${diversityCount === 1 ? 'category' : 'categories'}${activeCategoryNames.length ? `: ${activeCategoryNames.join(', ')}` : ''}.`;

  // Suggest diverse ways to reach next milestone.
  const nextMilestoneSuggestions = tierDetails.next
    ? Object.values(breakdown)
        .filter((b) => b.cap === null || b.points < b.cap)
        .sort((a, b) => a.count - b.count || b.points - a.points)
        .slice(0, 3)
        .map((b) => ({
          categoryId: b.id,
          label: b.label,
          weight: resolved.categories[b.id].weight,
          reviewRule: resolved.categories[b.id].reviewRule
        }))
    : [];

  const calculationDigest = computeCalculationDigest({
    version: resolved.version,
    username: handleKey,
    totalScore,
    qualifyingIds: qualifyingEvents.map((e) => e.id),
    excludedIds: excludedEvents.map((e) => e.id),
    adjustmentIds: userAdjustments.map((a) => `${a.id}:${a.pointsDelta}`)
  });

  return {
    username: normalizedHandle,
    isBot: false,
    configVersion: resolved.version,
    totalScore,
    categoryTotal,
    adjustmentTotal,
    tier: tierDetails.current.id,
    tierLabel: tierDetails.current.label,
    tierDetails: {
      ...tierDetails,
      suggestions: nextMilestoneSuggestions
    },
    diversityCount,
    qualifyingEventCount: qualifyingEvents.length,
    excludedEventCount: excludedEvents.length,
    breakdown,
    qualifyingEvents,
    excludedEvents,
    manualAdjustments: userAdjustments,
    tierReachedAt,
    rationale,
    disclaimer: resolved.statements.notPersonalWorth,
    dataLimitations: resolved.statements.dataLimitations,
    calculationDigest
  };
}

/**
 * Deterministically ranks contributor profiles using the documented tie-break rules.
 * Marks true score ties with `isTied: true` and documents which rule resolved order.
 *
 * @param {Array<Object>} profiles
 * @param {Object} [options]
 * @returns {Array<Object>}
 */
export function rankContributors(profiles = [], options = {}) {
  const resolved = resolveRankingConfig(options.config);
  const eligible = profiles.filter((p) => p && !p.isBot);

  const compare = (a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if ((b.diversityCount || 0) !== (a.diversityCount || 0)) {
      return (b.diversityCount || 0) - (a.diversityCount || 0);
    }
    if ((b.qualifyingEventCount || 0) !== (a.qualifyingEventCount || 0)) {
      return (b.qualifyingEventCount || 0) - (a.qualifyingEventCount || 0);
    }
    const ta = a.tierReachedAt ? Date.parse(a.tierReachedAt) : Number.POSITIVE_INFINITY;
    const tb = b.tierReachedAt ? Date.parse(b.tierReachedAt) : Number.POSITIVE_INFINITY;
    if (ta !== tb) return ta - tb;
    return String(a.username || '').toLowerCase().localeCompare(String(b.username || '').toLowerCase());
  };

  const sorted = [...eligible].sort(compare);
  const scoreCounts = new Map();
  for (const p of sorted) {
    scoreCounts.set(p.totalScore, (scoreCounts.get(p.totalScore) || 0) + 1);
  }

  const ruleLabelByKey = new Map(resolved.tieBreakRules.map((r) => [r.key, r.label]));

  return sorted.map((profile, idx) => {
    const isTied = (scoreCounts.get(profile.totalScore) || 0) > 1;
    let tieBreakStep = null;
    let tieBreakLabel = null;

    if (isTied) {
      const peer = sorted.find(
        (other, otherIdx) => otherIdx !== idx && other.totalScore === profile.totalScore
      );
      if (peer) {
        if ((profile.diversityCount || 0) !== (peer.diversityCount || 0)) {
          tieBreakStep = 2;
          tieBreakLabel = ruleLabelByKey.get('diversityCount') || 'Broader contribution diversity';
        } else if ((profile.qualifyingEventCount || 0) !== (peer.qualifyingEventCount || 0)) {
          tieBreakStep = 3;
          tieBreakLabel = ruleLabelByKey.get('qualifyingEventCount') || 'More verified qualifying events';
        } else {
          const ta = profile.tierReachedAt ? Date.parse(profile.tierReachedAt) : Number.POSITIVE_INFINITY;
          const tb = peer.tierReachedAt ? Date.parse(peer.tierReachedAt) : Number.POSITIVE_INFINITY;
          if (ta !== tb) {
            tieBreakStep = 4;
            tieBreakLabel = ruleLabelByKey.get('tierReachedAt') || 'Earlier milestone completion';
          } else {
            tieBreakStep = 5;
            tieBreakLabel = ruleLabelByKey.get('username') || 'Alphabetical handle (deterministic fallback)';
          }
        }
      }
    }

    return {
      ...profile,
      rank: idx + 1,
      isTied,
      tieBreakStep,
      tieBreakLabel
    };
  });
}

/**
 * Recalculates all contributor rankings from canonical events + adjustments
 * and reports diffs versus any previous snapshot.
 *
 * @param {Array<Object>} events
 * @param {Object} [options]
 * @param {Array<Object>} [options.adjustments]
 * @param {Array<Object>} [options.previousRankings]
 * @param {Object} [options.config]
 * @param {string|null} [options.periodStart]
 * @param {string|null} [options.periodEnd]
 * @returns {{
 *   rankings: Array<Object>,
 *   configVersion: string,
 *   rankChanges: Array<Object>,
 *   unchangedCount: number,
 *   botAccountsExcluded: Array<string>
 * }}
 */
export function recalculateAllRanks(events = [], options = {}) {
  const resolved = resolveRankingConfig(options.config);
  const { events: deduped } = deduplicateEvents(events);
  const adjustments = Array.isArray(options.adjustments) ? options.adjustments : [];

  const handleSet = new Set();
  const botAccountsExcluded = [];
  for (const event of deduped) {
    const handle = String(event.username || '').trim();
    if (!handle) continue;
    if (isBotAccount(handle) || event.status === CONTRIBUTION_STATUSES.BOT) {
      if (!botAccountsExcluded.includes(handle)) botAccountsExcluded.push(handle);
      continue;
    }
    handleSet.add(handle);
  }
  for (const adj of adjustments) {
    const handle = String(adj.username || '').trim();
    if (handle && !isBotAccount(handle)) {
      handleSet.add(handle);
    }
  }

  const profiles = Array.from(handleSet).map((handle) =>
    calculateExplainableRank(handle, deduped, {
      adjustments,
      config: resolved,
      periodStart: options.periodStart,
      periodEnd: options.periodEnd
    })
  );

  const rankings = rankContributors(profiles, { config: resolved });
  const prevByUser = new Map(
    (Array.isArray(options.previousRankings) ? options.previousRankings : []).map((p) => [
      String(p.username || '').toLowerCase(),
      p
    ])
  );

  const rankChanges = [];
  let unchangedCount = 0;

  for (const current of rankings) {
    const prev = prevByUser.get(current.username.toLowerCase());
    if (!prev) {
      rankChanges.push({
        username: current.username,
        previousRank: null,
        newRank: current.rank,
        previousScore: 0,
        newScore: current.totalScore,
        previousTier: null,
        newTier: current.tier
      });
      continue;
    }
    if (prev.rank === current.rank && prev.totalScore === current.totalScore && prev.tier === current.tier) {
      unchangedCount += 1;
    } else {
      rankChanges.push({
        username: current.username,
        previousRank: prev.rank,
        newRank: current.rank,
        previousScore: prev.totalScore,
        newScore: current.totalScore,
        previousTier: prev.tier,
        newTier: current.tier
      });
    }
  }

  return {
    rankings,
    configVersion: resolved.version,
    rankChanges,
    unchangedCount,
    botAccountsExcluded
  };
}

/**
 * Generates a privacy-safe, positive, inclusive periodic recap (annual/quarterly/monthly).
 * - Celebrates diverse contribution categories (never raw commits alone)
 * - Links directly to public work
 * - Excludes private emails/notes/tokens, penalties, and public demotions/shaming
 *
 * @param {Object} params
 * @returns {Object}
 */
export function generatePeriodicRecap({
  events = [],
  rankings = [],
  badgeAwards = [],
  certificates = [],
  periodLabel = 'Annual Recap',
  startDate = null,
  endDate = null,
  config = DEFAULT_RANKING_CONFIG
} = {}) {
  const resolved = resolveRankingConfig(config);
  const startMs = startDate ? Date.parse(startDate) : null;
  const endMs = endDate ? Date.parse(endDate) : null;

  const { events: deduped } = deduplicateEvents(events);
  const qualifyingInPeriod = [];

  for (const raw of deduped) {
    if (startMs || endMs) {
      if (!raw.timestamp) continue;
      const t = Date.parse(raw.timestamp);
      if (!Number.isFinite(t)) continue;
      if (startMs && t < startMs) continue;
      if (endMs && t > endMs) continue;
    }
    const verdict = qualifyActivityEvent(raw, resolved);
    if (!verdict.qualified) continue;
    const clean = sanitizePublicEvent(raw);
    qualifyingInPeriod.push({
      id: clean.id,
      username: clean.username,
      category: verdict.category,
      title: clean.title,
      htmlUrl: clean.htmlUrl,
      timestamp: clean.timestamp
    });
  }

  const categorySpotlights = [];
  const activeContributors = new Set();

  for (const [categoryId, categoryDef] of Object.entries(resolved.categories)) {
    const items = qualifyingInPeriod.filter((e) => e.category === categoryId);
    if (items.length === 0) continue;

    const contributorCounts = new Map();
    for (const item of items) {
      activeContributors.add(item.username);
      contributorCounts.set(item.username, (contributorCounts.get(item.username) || 0) + 1);
    }

    const highlights = items.slice(0, 5).map((item) => ({
      username: item.username,
      title: item.title,
      htmlUrl: item.htmlUrl,
      timestamp: item.timestamp
    }));

    categorySpotlights.push({
      categoryId,
      label: categoryDef.label,
      isCode: Boolean(categoryDef.isCode),
      totalContributions: items.length,
      contributorCount: contributorCounts.size,
      celebratedContributors: Array.from(contributorCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 5)
        .map(([username, count]) => ({ username, count })),
      publicWorkLinks: highlights
    });
  }

  // Only include active, non-revoked recognition awards — never revocations or demotions.
  const activeBadges = (Array.isArray(badgeAwards) ? badgeAwards : [])
    .filter((b) => b && b.status !== 'revoked')
    .map((b) => ({
      username: b.username,
      badgeName: b.badgeName || b.badgeId,
      category: b.category || 'RECOGNITION'
    }));

  const activeCertificates = (Array.isArray(certificates) ? certificates : [])
    .filter((c) => c && c.status !== 'revoked')
    .map((c) => ({
      username: c.username,
      title: c.title,
      tierId: c.tierId
    }));

  const nonCodeCount = qualifyingInPeriod.filter(
    (e) => resolved.categories[e.category] && !resolved.categories[e.category].isCode
  ).length;

  const humanRankings = (Array.isArray(rankings) ? rankings : []).filter((r) => r && !r.isBot);
  const milestoneCelebrations = humanRankings
    .filter((r) => r.tier && r.tier !== 'INITIATE')
    .slice(0, 10)
    .map((r) => ({
      username: r.username,
      tierLabel: r.tierLabel || r.tier,
      diversityCount: r.diversityCount || 0
    }));

  return {
    periodLabel,
    startDate,
    endDate,
    configVersion: resolved.version,
    summary: {
      totalQualifyingContributions: qualifyingInPeriod.length,
      nonCodeContributions: nonCodeCount,
      nonCodeSharePercent: qualifyingInPeriod.length
        ? Math.round((nonCodeCount / qualifyingInPeriod.length) * 100)
        : 0,
      contributorsCelebrated: activeContributors.size,
      categoriesRepresented: categorySpotlights.length,
      badgesEarned: activeBadges.length,
      certificatesIssued: activeCertificates.length
    },
    categorySpotlights,
    milestoneCelebrations,
    badgesCelebrated: activeBadges,
    certificatesCelebrated: activeCertificates,
    privacyNotice: resolved.statements.recapPrivacyGuarantee,
    disclaimer: resolved.statements.notPersonalWorth,
    dataLimitations: resolved.statements.dataLimitations
  };
}

/**
 * Formats a generated periodic recap as clean, shareable Markdown.
 * @param {Object} recap
 * @returns {string}
 */
export function formatRecapMarkdown(recap) {
  if (!recap) return '';
  const lines = [
    `# Civic Help Setu — ${recap.periodLabel}`,
    '',
    `> ${recap.disclaimer}`,
    '',
    `- **Qualifying contributions celebrated:** ${recap.summary.totalQualifyingContributions}`,
    `- **Non-code contributions:** ${recap.summary.nonCodeContributions} (${recap.summary.nonCodeSharePercent}%)`,
    `- **Contributors recognized:** ${recap.summary.contributorsCelebrated}`,
    `- **Categories represented:** ${recap.summary.categoriesRepresented}`,
    `- **Active badges celebrated:** ${recap.summary.badgesEarned}`,
    `- **Active certificates celebrated:** ${recap.summary.certificatesIssued}`,
    ''
  ];

  for (const spot of recap.categorySpotlights || []) {
    lines.push(`## ${spot.label} (${spot.totalContributions})`);
    lines.push(
      `Contributors: ${spot.celebratedContributors.map((c) => `@${c.username}`).join(', ')}`
    );
    for (const work of spot.publicWorkLinks) {
      lines.push(
        work.htmlUrl
          ? `- [${work.title}](${work.htmlUrl}) by @${work.username}`
          : `- ${work.title} by @${work.username}`
      );
    }
    lines.push('');
  }

  lines.push('---');
  lines.push(`*Privacy & Data Notice:* ${recap.privacyNotice}`);
  return lines.join('\n');
}

/**
 * Permission-controlled Governance Store managing:
 * - Canonical event ledger with snapshot reconciliation (changed/removed data)
 * - Contributor attribution error reporting
 * - Maintainer-only edge-case review, attribution fixes, exceptions, and manual adjustments
 * - Immutable append-only audit trail
 * - Serializable snapshot export/import
 */
export class ContributionGovernanceStore {
  constructor(options = {}) {
    this.config = resolveRankingConfig(options.config);
    this.events = [];
    this.adjustments = [];
    this.attributionReports = [];
    this.auditTrail = [];
    this.previousRankings = [];
    this._seq = 0;

    if (Array.isArray(options.initialEvents) && options.initialEvents.length > 0) {
      this.ingestEvents(options.initialEvents, { authoritativeSnapshot: false });
    }
    if (Array.isArray(options.initialAdjustments)) {
      this.adjustments = options.initialAdjustments.map((a) => deepFreezeClone(a));
    }
  }

  _nextId(prefix) {
    this._seq += 1;
    return `${prefix}_${this._seq}`;
  }

  _appendAudit({ actor, action, targetType, targetId, targetUsername = null, reason, before = null, after = null, timestamp = null }) {
    const entry = {
      id: this._nextId('audit'),
      timestamp: timestamp || new Date().toISOString(),
      actor: actor?.username || actor?.id || 'system',
      actorRole: actor?.role || 'system',
      action,
      targetType,
      targetId,
      targetUsername,
      reason: redactPrivateText(reason || ''),
      before: before ? deepFreezeClone(before) : null,
      after: after ? deepFreezeClone(after) : null
    };
    this.auditTrail.push(Object.freeze(entry));
    return entry;
  }

  /**
   * Reconciles incoming events into the canonical ledger and recalculates ranks.
   */
  ingestEvents(nextEvents = [], options = {}) {
    const reconciled = reconcileActivitySnapshot(this.events, nextEvents, options);
    this.events = reconciled.events;
    const recalc = recalculateAllRanks(this.events, {
      adjustments: this.adjustments,
      previousRankings: this.previousRankings,
      config: this.config
    });
    this.previousRankings = recalc.rankings;
    return {
      reconciled,
      recalculation: recalc
    };
  }

  /**
   * Allows any contributor to report an attribution error or missing credit.
   */
  reportAttributionError({
    reporter,
    targetEventId = null,
    claimedContributor,
    category = null,
    summary,
    publicEvidenceUrl = null,
    timestamp = null
  } = {}) {
    const reporterHandle = String(reporter?.username || reporter || '').trim();
    if (!reporterHandle) {
      throw new GovernanceError('VALIDATION_ERROR', 'Reporter handle is required.');
    }
    const cleanSummary = redactPrivateText(String(summary || '').trim());
    if (cleanSummary.length < 10) {
      throw new GovernanceError(
        'VALIDATION_ERROR',
        'Please describe the attribution issue in at least 10 characters.'
      );
    }

    const report = {
      id: this._nextId('report'),
      reporter: reporterHandle,
      targetEventId: targetEventId || null,
      claimedContributor: String(claimedContributor || reporterHandle).trim(),
      category: category && this.config.categories[category] ? category : null,
      summary: cleanSummary,
      publicEvidenceUrl: sanitizePublicUrl(publicEvidenceUrl),
      status: 'pending',
      createdAt: timestamp || new Date().toISOString(),
      resolvedAt: null,
      resolvedBy: null,
      resolutionNote: null
    };

    this.attributionReports.push(report);
    return deepFreezeClone(report);
  }

  /**
   * Permission-controlled maintainer review of a pending attribution report.
   */
  reviewAttributionReport({
    actor,
    reportId,
    decision,
    resolutionNote,
    correctedAttribution = null,
    correctedCategory = null,
    timestamp = null
  } = {}) {
    assertMaintainer(actor, 'review attribution reports');
    const cleanNote = assertReason(resolutionNote);
    if (!['approved', 'rejected'].includes(decision)) {
      throw new GovernanceError('VALIDATION_ERROR', 'Decision must be "approved" or "rejected".');
    }

    const report = this.attributionReports.find((r) => r.id === reportId);
    if (!report) {
      throw new GovernanceError('NOT_FOUND', `Attribution report "${reportId}" not found.`);
    }

    const beforeReport = deepFreezeClone(report);
    report.status = decision;
    report.resolvedAt = timestamp || new Date().toISOString();
    report.resolvedBy = actor.username || actor.id;
    report.resolutionNote = cleanNote;

    if (decision === 'approved' && report.targetEventId) {
      const event = this.events.find((e) => e.id === report.targetEventId);
      if (event) {
        const beforeEvent = deepFreezeClone(event);
        if (correctedAttribution) {
          event.username = String(correctedAttribution).trim();
          event.attributionLocked = true;
        }
        if (correctedCategory && this.config.categories[correctedCategory]) {
          event.category = correctedCategory;
        }
        event.needsReview = false;
        this._appendAudit({
          actor,
          action: 'ATTRIBUTION_CORRECTED',
          targetType: 'event',
          targetId: event.id,
          targetUsername: event.username,
          reason: cleanNote,
          before: { username: beforeEvent.username, category: beforeEvent.category },
          after: { username: event.username, category: event.category },
          timestamp: report.resolvedAt
        });
      }
    }

    const audit = this._appendAudit({
      actor,
      action: decision === 'approved' ? 'ATTRIBUTION_REPORT_APPROVED' : 'ATTRIBUTION_REPORT_REJECTED',
      targetType: 'attribution_report',
      targetId: report.id,
      targetUsername: report.claimedContributor,
      reason: cleanNote,
      before: { status: beforeReport.status },
      after: { status: report.status, correctedAttribution: correctedAttribution || null },
      timestamp: report.resolvedAt
    });

    const recalculation = this.recalculate();
    return { report: deepFreezeClone(report), audit, recalculation };
  }

  /**
   * Permission-controlled manual score adjustment requiring a documented reason.
   */
  applyManualAdjustment({
    actor,
    username,
    category = null,
    pointsDelta,
    reason,
    eventId = null,
    documentedUrl = null,
    timestamp = null
  } = {}) {
    assertMaintainer(actor, 'apply manual rank adjustments');
    const cleanUser = String(username || '').trim();
    if (!cleanUser || isBotAccount(cleanUser)) {
      throw new GovernanceError('VALIDATION_ERROR', 'A valid non-bot contributor handle is required.');
    }
    const delta = Number(pointsDelta);
    if (!Number.isFinite(delta) || delta === 0) {
      throw new GovernanceError('VALIDATION_ERROR', 'pointsDelta must be a non-zero number.');
    }
    const cleanReason = assertReason(reason);

    const beforeProfile = calculateExplainableRank(cleanUser, this.events, {
      adjustments: this.adjustments,
      config: this.config
    });

    const adjustment = {
      id: this._nextId('adj'),
      username: cleanUser,
      category: category && this.config.categories[category] ? category : null,
      pointsDelta: delta,
      reason: cleanReason,
      actor: actor.username || actor.id,
      eventId: eventId || null,
      documentedUrl: sanitizePublicUrl(documentedUrl),
      timestamp: timestamp || new Date().toISOString()
    };

    this.adjustments.push(adjustment);

    const afterProfile = calculateExplainableRank(cleanUser, this.events, {
      adjustments: this.adjustments,
      config: this.config
    });

    const audit = this._appendAudit({
      actor,
      action: 'MANUAL_ADJUSTMENT',
      targetType: 'contributor',
      targetId: adjustment.id,
      targetUsername: cleanUser,
      reason: cleanReason,
      before: { totalScore: beforeProfile.totalScore, tier: beforeProfile.tier },
      after: { totalScore: afterProfile.totalScore, tier: afterProfile.tier, pointsDelta: delta },
      timestamp: adjustment.timestamp
    });

    const recalculation = this.recalculate();
    return { adjustment: deepFreezeClone(adjustment), audit, recalculation };
  }

  /**
   * Permission-controlled documented exception for an otherwise excluded event.
   */
  recordException({ actor, eventId, reason, documentedUrl = null, timestamp = null } = {}) {
    assertMaintainer(actor, 'record documented exceptions');
    const cleanReason = assertReason(reason);
    const event = this.events.find((e) => e.id === eventId);
    if (!event) {
      throw new GovernanceError('NOT_FOUND', `Event "${eventId}" not found.`);
    }

    const nowIso = timestamp || new Date().toISOString();
    const before = deepFreezeClone(event);
    event.exception = {
      approvedBy: actor.username || actor.id,
      reason: cleanReason,
      documentedUrl: sanitizePublicUrl(documentedUrl),
      approvedAt: nowIso
    };
    event.needsReview = false;

    const audit = this._appendAudit({
      actor,
      action: 'EXCEPTION_RECORDED',
      targetType: 'event',
      targetId: event.id,
      targetUsername: event.username,
      reason: cleanReason,
      before: { status: before.status, exception: before.exception || null },
      after: { status: event.status, exception: event.exception },
      timestamp: nowIso
    });

    const recalculation = this.recalculate();
    return { event: deepFreezeClone(event), audit, recalculation };
  }

  /**
   * Permission-controlled edge-case status/category update with mandatory audit trail.
   */
  resolveEdgeCase({ actor, eventId, newStatus = null, category = null, reason, timestamp = null } = {}) {
    assertMaintainer(actor, 'resolve edge-case events');
    const cleanReason = assertReason(reason);
    const event = this.events.find((e) => e.id === eventId);
    if (!event) {
      throw new GovernanceError('NOT_FOUND', `Event "${eventId}" not found.`);
    }

    const before = deepFreezeClone(event);
    if (newStatus) event.status = newStatus;
    if (category && this.config.categories[category]) event.category = category;
    event.needsReview = false;

    const audit = this._appendAudit({
      actor,
      action: 'EDGE_CASE_RESOLVED',
      targetType: 'event',
      targetId: event.id,
      targetUsername: event.username,
      reason: cleanReason,
      before: { status: before.status, category: before.category },
      after: { status: event.status, category: event.category },
      timestamp: timestamp || new Date().toISOString()
    });

    const recalculation = this.recalculate();
    return { event: deepFreezeClone(event), audit, recalculation };
  }

  recalculate() {
    const result = recalculateAllRanks(this.events, {
      adjustments: this.adjustments,
      previousRankings: this.previousRankings,
      config: this.config
    });
    this.previousRankings = result.rankings;
    return result;
  }

  getRankings() {
    return this.recalculate().rankings;
  }

  getPendingReviews() {
    return {
      attributionReports: this.attributionReports
        .filter((r) => r.status === 'pending')
        .map((r) => deepFreezeClone(r)),
      flaggedEvents: this.events
        .filter((e) => e.needsReview)
        .map((e) => sanitizePublicEvent(e))
    };
  }

  getAuditTrail({ actor, limit = 100, targetUsername = null } = {}) {
    assertMaintainer(actor, 'view the maintainer audit trail');
    let entries = this.auditTrail;
    if (targetUsername) {
      const key = String(targetUsername).trim().toLowerCase();
      entries = entries.filter((e) => String(e.targetUsername || '').toLowerCase() === key);
    }
    return entries.slice(-limit).reverse().map((e) => deepFreezeClone(e));
  }

  getContributorProgress(username) {
    const key = String(username || '').trim().toLowerCase();
    const rankings = this.getRankings();
    const profile = rankings.find((p) => p.username.toLowerCase() === key)
      || calculateExplainableRank(username, this.events, {
        adjustments: this.adjustments,
        config: this.config
      });

    const reports = this.attributionReports
      .filter((r) => r.reporter.toLowerCase() === key || r.claimedContributor.toLowerCase() === key)
      .map((r) => deepFreezeClone(r));

    return {
      ...profile,
      attributionReports: reports
    };
  }

  exportSnapshot() {
    return deepFreezeClone({
      configVersion: this.config.version,
      events: this.events,
      adjustments: this.adjustments,
      attributionReports: this.attributionReports,
      auditTrail: this.auditTrail,
      previousRankings: this.previousRankings
    });
  }

  importSnapshot(snapshot = {}) {
    this.events = Array.isArray(snapshot.events) ? deepFreezeClone(snapshot.events) : [];
    this.adjustments = Array.isArray(snapshot.adjustments) ? deepFreezeClone(snapshot.adjustments) : [];
    this.attributionReports = Array.isArray(snapshot.attributionReports) ? deepFreezeClone(snapshot.attributionReports) : [];
    this.auditTrail = Array.isArray(snapshot.auditTrail)
      ? snapshot.auditTrail.map((entry) => Object.freeze(deepFreezeClone(entry)))
      : [];
    this.previousRankings = Array.isArray(snapshot.previousRankings) ? deepFreezeClone(snapshot.previousRankings) : [];
  }
}
