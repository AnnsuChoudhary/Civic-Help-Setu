/**
 * Configurable Transparent Contribution Ranking Policy (#6559)
 *
 * Single source of truth for:
 * - All 9 recognized contribution categories (code and non-code)
 * - Scoring weights, per-cycle caps, and review rules
 * - Exclusion statuses and documented exception rules
 * - Progressive rank tiers and certificate titles
 * - Deterministic tie-handling policy
 * - Plain-language disclaimers and data limitations
 *
 * UI components, ranking calculations, badge/certificate sync, and periodic
 * recaps all read from this configuration rather than hard-coding thresholds.
 */

export const RANKING_CONFIG_VERSION = '2.0.0';

export const CONTRIBUTION_TYPES = Object.freeze({
  MERGED_CODE: 'merged_code',
  ISSUE_RESOLUTION: 'issue_resolution',
  DOCUMENTATION: 'documentation',
  TESTING: 'testing',
  ACCESSIBILITY: 'accessibility',
  DESIGN: 'design',
  RESEARCH: 'research',
  REVIEWS: 'reviews',
  COMMUNITY_SUPPORT: 'community_support'
});

export const CONTRIBUTION_STATUSES = Object.freeze({
  QUALIFIED: 'qualified',
  MERGED: 'merged',
  RESOLVED: 'resolved',
  APPROVED: 'approved',
  UNMERGED: 'unmerged',
  ABANDONED: 'abandoned',
  DUPLICATE: 'duplicate',
  SPAM: 'spam',
  BOT: 'bot',
  REMOVED: 'removed'
});

export const EXCLUDED_STATUSES = Object.freeze([
  CONTRIBUTION_STATUSES.UNMERGED,
  CONTRIBUTION_STATUSES.ABANDONED,
  CONTRIBUTION_STATUSES.DUPLICATE,
  CONTRIBUTION_STATUSES.SPAM,
  CONTRIBUTION_STATUSES.BOT,
  CONTRIBUTION_STATUSES.REMOVED
]);

export const MAINTAINER_ROLES = Object.freeze(['maintainer', 'admin']);

export const DEFAULT_CATEGORY_DEFINITIONS = Object.freeze({
  [CONTRIBUTION_TYPES.MERGED_CODE]: Object.freeze({
    id: CONTRIBUTION_TYPES.MERGED_CODE,
    label: 'Merged Code',
    shortLabel: 'Code',
    weight: 20,
    subTypeWeights: Object.freeze({
      feature: 25,
      bugfix: 18,
      refactor: 16,
      chore: 10
    }),
    cycleCap: null,
    description: 'Merged pull requests implementing features, bug fixes, performance improvements, or maintainability refactors.',
    reviewRule: 'Must be merged into the default branch after maintainer review. Unmerged, abandoned, duplicate, or spam PRs are excluded unless a documented exception applies.',
    isCode: true
  }),
  [CONTRIBUTION_TYPES.ISSUE_RESOLUTION]: Object.freeze({
    id: CONTRIBUTION_TYPES.ISSUE_RESOLUTION,
    label: 'Issue Resolution',
    shortLabel: 'Issues',
    weight: 10,
    cycleCap: 60,
    description: 'Reproducing bugs, resolving user-reported issues, clarifying acceptance criteria, or closing verified issues with actionable context.',
    reviewRule: 'Requires confirmation from a maintainer or linked merged resolution. Duplicate or invalid issues do not qualify.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.DOCUMENTATION]: Object.freeze({
    id: CONTRIBUTION_TYPES.DOCUMENTATION,
    label: 'Documentation',
    shortLabel: 'Docs',
    weight: 12,
    cycleCap: 60,
    description: 'Guides, README improvements, API specs, plain-language civic service docs, and translations.',
    reviewRule: 'Substantive documentation updates only; capped per cycle to discourage trivial whitespace or micro-typo churn.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.TESTING]: Object.freeze({
    id: CONTRIBUTION_TYPES.TESTING,
    label: 'Testing & QA',
    shortLabel: 'Testing',
    weight: 15,
    cycleCap: null,
    description: 'Unit tests, integration tests, regression checks, accessibility audits, and reproducible QA bug reports.',
    reviewRule: 'Tests must verify real behavior and pass CI. Skipped or tautological tests are excluded during review.',
    isCode: true
  }),
  [CONTRIBUTION_TYPES.ACCESSIBILITY]: Object.freeze({
    id: CONTRIBUTION_TYPES.ACCESSIBILITY,
    label: 'Accessibility',
    shortLabel: 'A11y',
    weight: 18,
    cycleCap: null,
    description: 'WCAG AA improvements, keyboard navigation fixes, screen-reader announcements, semantic HTML, and color-contrast enhancements.',
    reviewRule: 'Verified against accessibility checklist or automated checks and merged or accepted by a maintainer.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.DESIGN]: Object.freeze({
    id: CONTRIBUTION_TYPES.DESIGN,
    label: 'Design & UX',
    shortLabel: 'Design',
    weight: 16,
    cycleCap: 80,
    description: 'UI/UX wireframes, Figma prototypes, visual hierarchy audits, design tokens, and responsive usability improvements.',
    reviewRule: 'Must link to a public design spec, issue comment, or merged UI change approved by maintainers.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.RESEARCH]: Object.freeze({
    id: CONTRIBUTION_TYPES.RESEARCH,
    label: 'Research & Verification',
    shortLabel: 'Research',
    weight: 15,
    cycleCap: 75,
    description: 'Verifying official government portals, fee schedules, statutory rules, policy citations, and civic data accuracy.',
    reviewRule: 'Claims must cite verifiable public/official sources and be reviewed before qualifying.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.REVIEWS]: Object.freeze({
    id: CONTRIBUTION_TYPES.REVIEWS,
    label: 'Reviews & Critique',
    shortLabel: 'Reviews',
    weight: 8,
    cycleCap: 80,
    description: 'Substantive pull request reviews, architecture feedback, accessibility critiques, and constructive inline suggestions.',
    reviewRule: 'Low-signal comments such as "LGTM", "+1", or empty approvals are excluded. Reviews must contain actionable feedback.',
    isCode: false
  }),
  [CONTRIBUTION_TYPES.COMMUNITY_SUPPORT]: Object.freeze({
    id: CONTRIBUTION_TYPES.COMMUNITY_SUPPORT,
    label: 'Community Support',
    shortLabel: 'Community',
    weight: 10,
    cycleCap: 60,
    description: 'Welcoming newcomers, mentoring contributors, answering discussions, facilitating triage, and sharing helpful context.',
    reviewRule: 'Verified via public discussions, issue threads, or maintainer acknowledgement.',
    isCode: false
  })
});

export const DEFAULT_TIERS = Object.freeze([
  Object.freeze({
    id: 'INITIATE',
    label: 'Initiate',
    minScore: 0,
    certificateTitle: null,
    summary: 'Getting started in Civic Help Setu and exploring ways to contribute.'
  }),
  Object.freeze({
    id: 'APPRENTICE',
    label: 'Apprentice',
    minScore: 30,
    certificateTitle: 'Apprentice Contributor Certificate',
    summary: 'Building momentum with verified qualifying contributions.'
  }),
  Object.freeze({
    id: 'BUILDER',
    label: 'Builder',
    minScore: 75,
    certificateTitle: 'Civic Builder Certificate',
    summary: 'Consistently delivering impactful code or non-code improvements.'
  }),
  Object.freeze({
    id: 'CORE_STEWARD',
    label: 'Core Steward',
    minScore: 150,
    certificateTitle: 'Core Steward Certificate',
    summary: 'Sustaining quality through reviews, accessibility, docs, research, or architecture.'
  }),
  Object.freeze({
    id: 'FELLOW',
    label: 'Fellow',
    minScore: 300,
    certificateTitle: 'Civic Help Setu Fellow Certificate',
    summary: 'Long-term community pillar mentoring contributors and stewarding public good work.'
  })
]);

export const DEFAULT_TIE_BREAK_RULES = Object.freeze([
  Object.freeze({
    step: 1,
    key: 'totalScore',
    label: 'Higher qualifying score',
    description: 'Contributors are ordered first by their total qualifying score across all 9 recognized contribution types (never raw commits alone).'
  }),
  Object.freeze({
    step: 2,
    key: 'diversityCount',
    label: 'Broader contribution diversity',
    description: 'If scores are tied, the contributor with qualifying activity in more distinct categories ranks higher to reward well-rounded collaboration.'
  }),
  Object.freeze({
    step: 3,
    key: 'qualifyingEventCount',
    label: 'More verified qualifying events',
    description: 'If still tied, the contributor with more verified non-spam qualifying events ranks higher.'
  }),
  Object.freeze({
    step: 4,
    key: 'tierReachedAt',
    label: 'Earlier milestone completion',
    description: 'If still tied, the contributor who reached their current score first ranks higher.'
  }),
  Object.freeze({
    step: 5,
    key: 'username',
    label: 'Alphabetical handle (deterministic fallback)',
    description: 'For exact ties on all criteria, contributors are displayed in stable alphabetical order and marked as tied.'
  })
]);

export const DEFAULT_EXCEPTION_RULES = Object.freeze({
  requiresApprovedBy: true,
  requiresReason: true,
  requiresDocumentedUrl: false,
  plainLanguage:
    'Excluded items (spam, duplicate work, abandoned PRs, unmerged changes, or removed GitHub records) do not count toward qualifying totals unless a maintainer records a documented exception naming the approver, reason, and (where available) a public reference link.'
});

export const DEFAULT_REVIEW_RULES = Object.freeze({
  minReviewCommentLength: 15,
  lowSignalPatterns: Object.freeze([
    /^\s*lgtm[\s!.]*$/i,
    /^\s*\+1[\s!.]*$/,
    /^\s*looks good( to me)?[\s!.]*$/i,
    /^\s*approved[\s!.]*$/i,
    /^\s*nice[\s!.]*$/i,
    /^\s*thanks?[\s!.]*$/i
  ]),
  plainLanguage:
    'Reviews only qualify when they provide substantive, constructive feedback (at least 15 characters and not a generic "+1" or "LGTM").'
});

export const DEFAULT_TRANSPARENCY_STATEMENTS = Object.freeze({
  notPersonalWorth:
    'Contributor ranks are a lightweight recognition snapshot of verifiable public project activity. They do not measure anyone’s personal worth, expertise, or the full quality and impact of their work.',
  notRawCommits:
    'Rankings are never calculated from raw commit counts alone. Non-code contributions — including documentation, accessibility, design, research, reviews, issue resolution, and community support — count alongside merged code and testing.',
  dataLimitations: Object.freeze([
    'GitHub API rate limits and pagination windows may temporarily delay recent activity from appearing.',
    'Offline mentorship, private security reports, community calls, and external research are not automatically visible to GitHub ingestion and may require maintainer attribution.',
    'Edited, reverted, or deleted GitHub items are reconciled on the next recalculation cycle; previously issued awards preserve immutable history tombstones if reversed.',
    'Automated bot accounts are excluded from rankings and recognition awards.'
  ]),
  recapPrivacyGuarantee:
    'Periodic recaps only reference public GitHub activity and display handles. Private email addresses, internal moderation notes, tokens, penalties, and demotions are never exposed.'
});

export const DEFAULT_RANKING_CONFIG = Object.freeze({
  version: RANKING_CONFIG_VERSION,
  categories: DEFAULT_CATEGORY_DEFINITIONS,
  tiers: DEFAULT_TIERS,
  tieBreakRules: DEFAULT_TIE_BREAK_RULES,
  excludedStatuses: EXCLUDED_STATUSES,
  exceptionRules: DEFAULT_EXCEPTION_RULES,
  reviewRules: DEFAULT_REVIEW_RULES,
  statements: DEFAULT_TRANSPARENCY_STATEMENTS,
  botPatterns: Object.freeze([
    /\[bot\]$/i,
    /^dependabot/i,
    /^renovate/i,
    /^github-actions/i,
    /^allcontributors/i,
    /^codecov/i
  ]),
  scoreFloor: 0
});

/**
 * Returns sorted tiers ascending by minScore
 * @param {Object} config
 * @returns {Array<Object>}
 */
export function getSortedTiers(config = DEFAULT_RANKING_CONFIG) {
  const tiers = Array.isArray(config?.tiers) && config.tiers.length > 0
    ? config.tiers
    : DEFAULT_TIERS;
  return [...tiers].sort((a, b) => a.minScore - b.minScore);
}

/**
 * Returns ordered list of category definitions
 * @param {Object} config
 * @returns {Array<Object>}
 */
export function getCategoryList(config = DEFAULT_RANKING_CONFIG) {
  const categories = config?.categories || DEFAULT_CATEGORY_DEFINITIONS;
  return Object.values(categories);
}

/**
 * Resolves the active config by merging optional overrides safely.
 * @param {Object} [overrides]
 * @returns {Object}
 */
export function resolveRankingConfig(overrides = null) {
  if (!overrides || typeof overrides !== 'object') {
    return DEFAULT_RANKING_CONFIG;
  }

  return {
    ...DEFAULT_RANKING_CONFIG,
    ...overrides,
    categories: overrides.categories
      ? { ...DEFAULT_CATEGORY_DEFINITIONS, ...overrides.categories }
      : DEFAULT_CATEGORY_DEFINITIONS,
    tiers: Array.isArray(overrides.tiers) && overrides.tiers.length > 0
      ? overrides.tiers
      : DEFAULT_TIERS,
    tieBreakRules: Array.isArray(overrides.tieBreakRules) && overrides.tieBreakRules.length > 0
      ? overrides.tieBreakRules
      : DEFAULT_TIE_BREAK_RULES,
    exceptionRules: overrides.exceptionRules
      ? { ...DEFAULT_EXCEPTION_RULES, ...overrides.exceptionRules }
      : DEFAULT_EXCEPTION_RULES,
    reviewRules: overrides.reviewRules
      ? { ...DEFAULT_REVIEW_RULES, ...overrides.reviewRules }
      : DEFAULT_REVIEW_RULES,
    statements: overrides.statements
      ? { ...DEFAULT_TRANSPARENCY_STATEMENTS, ...overrides.statements }
      : DEFAULT_TRANSPARENCY_STATEMENTS
  };
}
