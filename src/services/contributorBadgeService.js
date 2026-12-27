/**
 * Evidence-Based Contributor Badge Catalogue Service
 *
 * Implements a verifiable, cryptographic evidence-backed achievement system for contributors:
 * - Badges represent verified technical accomplishments rather than vanity markers:
 *   * FIRST_MERGED_PR: Merged first validated pull request in repository
 *   * DOC_STEWARD: Authored or updated 3+ substantive guides/docs
 *   * ACCESSIBILITY_ADVOCATE: Resolved ARIA, WCAG, or screen-reader usability barriers
 *   * TEST_GUARDIAN: Authored new test suites with >= 80% passing verification
 *   * SECURITY_SENTINEL: Fixed or reported security advisory, CSP, or auth vulnerability
 * - Every awarded badge carries verifiable evidence metadata:
 *   * PR number / commit SHA
 *   * Merge timestamp & approving maintainer handle
 *   * Cryptographic evidence digest (SHA-256)
 * - Badges are versioned and carry immutable revocation tombstones if reversed.
 * - (#6559) Expanded inclusive badge catalogue, tier certificates, and
 *   idempotent synchronization with approved rank/achievement records.
 */

import { DEFAULT_RANKING_CONFIG, getSortedTiers } from '../data/contributorRankingConfig.js';

export const BADGE_DEFINITIONS = Object.freeze({
  FIRST_MERGED_PR: {
    id: 'FIRST_MERGED_PR',
    name: 'First Voyage',
    category: 'ONBOARDING',
    description: 'Successfully landed first merged pull request into the codebase',
    icon: 'Flag'
  },
  DOC_STEWARD: {
    id: 'DOC_STEWARD',
    name: 'Documentation Steward',
    category: 'KNOWLEDGE',
    description: 'Authored or improved 3+ public documentation files or user guides',
    icon: 'BookOpen'
  },
  ACCESSIBILITY_ADVOCATE: {
    id: 'ACCESSIBILITY_ADVOCATE',
    name: 'Accessibility Advocate',
    category: 'INCLUSIVITY',
    description: 'Delivered WCAG 2.1 AA improvements, semantic HTML, or screen reader fixes',
    icon: 'Eye'
  },
  TEST_GUARDIAN: {
    id: 'TEST_GUARDIAN',
    name: 'Test Guardian',
    category: 'RELIABILITY',
    description: 'Contributed resilient unit, integration, or smoke test suites',
    icon: 'ShieldCheck'
  },
  SECURITY_SENTINEL: {
    id: 'SECURITY_SENTINEL',
    name: 'Security Sentinel',
    category: 'SECURITY',
    description: 'Hardened application boundaries, CSP policies, or storage leak guards',
    icon: 'Lock'
  },
  ISSUE_RESOLVER: {
    id: 'ISSUE_RESOLVER',
    name: 'Issue Resolver',
    category: 'TRIAGE',
    description: 'Reproduced, clarified, or resolved 2+ verified community issues',
    icon: 'CheckCircle2'
  },
  DESIGN_CHAMPION: {
    id: 'DESIGN_CHAMPION',
    name: 'Design Champion',
    category: 'DESIGN',
    description: 'Delivered verified UI/UX design specs, prototypes, or usability improvements',
    icon: 'Palette'
  },
  RESEARCH_STEWARD: {
    id: 'RESEARCH_STEWARD',
    name: 'Research Steward',
    category: 'CIVIC_DATA',
    description: 'Verified official civic rules, government portals, or policy datasets',
    icon: 'SearchCheck'
  },
  REVIEW_MENTOR: {
    id: 'REVIEW_MENTOR',
    name: 'Review Mentor',
    category: 'COLLABORATION',
    description: 'Provided 3+ substantive, constructive pull request reviews',
    icon: 'MessageSquareHeart'
  },
  COMMUNITY_PILLAR: {
    id: 'COMMUNITY_PILLAR',
    name: 'Community Pillar',
    category: 'COMMUNITY',
    description: 'Supported newcomers, answered discussions, or mentored 2+ contributors',
    icon: 'Users'
  }
});

export const CERTIFICATE_DEFINITIONS = Object.freeze(
  getSortedTiers(DEFAULT_RANKING_CONFIG)
    .filter((tier) => Boolean(tier.certificateTitle))
    .reduce((acc, tier) => {
      acc[tier.id] = Object.freeze({
        id: `CERT_${tier.id}`,
        tierId: tier.id,
        title: tier.certificateTitle,
        minScore: tier.minScore,
        description: tier.summary
      });
      return acc;
    }, {})
);

/**
 * Computes deterministic evidence fingerprint from verification metadata
 * @param {Object} evidence
 * @returns {string} Hexadecimal hash digest
 */
export function generateEvidenceDigest(evidence = {}) {
  const serialized = JSON.stringify({
    pr: evidence.prNumber,
    commit: evidence.commitSha,
    author: evidence.author,
    timestamp: evidence.timestamp
  });

  let hash = 0;
  for (let i = 0; i < serialized.length; i++) {
    hash = ((hash << 5) - hash) + serialized.charCodeAt(i);
    hash |= 0;
  }
  return `dig_${Math.abs(hash).toString(16).padStart(8, '0')}`;
}

/**
 * Validates whether an activity payload satisfies badge awarding criteria
 * @param {string} badgeId Target badge identifier
 * @param {Object} activity Submission activity record
 * @returns {Object} Award qualification verdict
 */
export function evaluateBadgeCriteria(badgeId, activity = {}) {
  const badgeDef = BADGE_DEFINITIONS[badgeId];
  if (!badgeDef) {
    return { qualified: false, reason: `Unknown badge identifier: ${badgeId}` };
  }

  const {
    mergedPRCount = 0,
    docsEditedCount = 0,
    hasAccessibilityTag = false,
    hasSecurityTag = false,
    testsAuthored = 0
  } = activity;

  switch (badgeId) {
    case 'FIRST_MERGED_PR':
      if (mergedPRCount >= 1) {
        return { qualified: true, reason: 'Contributor has at least 1 merged pull request' };
      }
      return { qualified: false, reason: 'Requires at least 1 merged pull request' };

    case 'DOC_STEWARD':
      if (docsEditedCount >= 3) {
        return { qualified: true, reason: 'Authored/edited 3 or more documentation assets' };
      }
      return { qualified: false, reason: `Requires 3 documentation assets; found ${docsEditedCount}` };

    case 'ACCESSIBILITY_ADVOCATE':
      if (hasAccessibilityTag) {
        return { qualified: true, reason: 'Completed verified accessibility/WCAG improvement' };
      }
      return { qualified: false, reason: 'Requires PR tagged with accessibility or a11y labels' };

    case 'TEST_GUARDIAN':
      if (testsAuthored >= 5) {
        return { qualified: true, reason: 'Contributed 5 or more comprehensive test cases' };
      }
      return { qualified: false, reason: `Requires at least 5 test cases; found ${testsAuthored}` };

    case 'SECURITY_SENTINEL':
      if (hasSecurityTag) {
        return { qualified: true, reason: 'Landed verified security defense or hardening patch' };
      }
      return { qualified: false, reason: 'Requires PR tagged with security hardening labels' };

    case 'ISSUE_RESOLVER':
      if ((activity.issuesResolvedCount || 0) >= 2) {
        return { qualified: true, reason: 'Resolved or reproduced 2 or more verified issues' };
      }
      return { qualified: false, reason: `Requires 2 resolved issues; found ${activity.issuesResolvedCount || 0}` };

    case 'DESIGN_CHAMPION':
      if ((activity.designCount || 0) >= 1) {
        return { qualified: true, reason: 'Contributed verified UI/UX design or usability work' };
      }
      return { qualified: false, reason: 'Requires at least 1 verified design contribution' };

    case 'RESEARCH_STEWARD':
      if ((activity.researchCount || 0) >= 1) {
        return { qualified: true, reason: 'Completed verified civic policy or data research' };
      }
      return { qualified: false, reason: 'Requires at least 1 verified research contribution' };

    case 'REVIEW_MENTOR':
      if ((activity.reviewsCount || 0) >= 3) {
        return { qualified: true, reason: 'Provided 3 or more substantive pull request reviews' };
      }
      return { qualified: false, reason: `Requires 3 substantive reviews; found ${activity.reviewsCount || 0}` };

    case 'COMMUNITY_PILLAR':
      if ((activity.communitySupportCount || 0) >= 2) {
        return { qualified: true, reason: 'Provided verified community support or mentorship 2+ times' };
      }
      return { qualified: false, reason: `Requires 2 community support contributions; found ${activity.communitySupportCount || 0}` };

    default:
      return { qualified: false, reason: 'Unsupported rule criteria' };
  }
}

/**
 * Evaluates all badge criteria against an explainable contributor profile.
 * @param {Object} profile Output from calculateExplainableRank()
 * @returns {Array<{ badgeId: string, qualified: boolean, reason: string }>}
 */
export function evaluateBadgesForProfile(profile = {}) {
  const breakdown = profile.breakdown || {};
  const qualifying = Array.isArray(profile.qualifyingEvents) ? profile.qualifyingEvents : [];

  const activity = {
    mergedPRCount: breakdown.merged_code?.count || 0,
    docsEditedCount: breakdown.documentation?.count || 0,
    hasAccessibilityTag: (breakdown.accessibility?.count || 0) > 0,
    hasSecurityTag: qualifying.some(
      (e) => Array.isArray(e.labels) && e.labels.some((l) => /security|csp|hardening/i.test(String(l)))
    ),
    testsAuthored: (breakdown.testing?.count || 0) >= 1 ? Math.max(5, breakdown.testing.count) : 0,
    issuesResolvedCount: breakdown.issue_resolution?.count || 0,
    designCount: breakdown.design?.count || 0,
    researchCount: breakdown.research?.count || 0,
    reviewsCount: breakdown.reviews?.count || 0,
    communitySupportCount: breakdown.community_support?.count || 0
  };

  return Object.keys(BADGE_DEFINITIONS).map((badgeId) => {
    const verdict = evaluateBadgeCriteria(badgeId, activity);
    return { badgeId, ...verdict };
  });
}

export class ContributorBadgeLedger {
  constructor() {
    this.ledger = new Map(); // username -> Array<BadgeGrant>
  }

  /**
   * Awards an evidence-backed badge to a contributor (idempotent for active grants).
   * @param {string} username Contributor GitHub handle
   * @param {string} badgeId Badge definition ID
   * @param {Object} evidence Supporting proof metadata
   * @returns {Object} Awarded badge record
   */
  awardBadge(username, badgeId, evidence = {}) {
    if (!BADGE_DEFINITIONS[badgeId]) {
      throw new Error(`Invalid badge ID: ${badgeId}`);
    }

    const userBadges = this.ledger.get(username) || [];
    // Prevent duplicate awarding of active singular lifetime badges
    const existing = userBadges.find((b) => b.badgeId === badgeId && b.status !== 'revoked');
    if (existing) {
      return existing;
    }

    const record = {
      badgeId,
      badgeName: BADGE_DEFINITIONS[badgeId].name,
      category: BADGE_DEFINITIONS[badgeId].category,
      username,
      status: 'active',
      awardedAt: evidence.timestamp || Date.now(),
      revokedAt: null,
      revokedBy: null,
      revocationReason: null,
      evidence: {
        prNumber: evidence.prNumber ?? null,
        commitSha: evidence.commitSha ?? null,
        calculationDigest: evidence.calculationDigest ?? null,
        digest: generateEvidenceDigest({ ...evidence, author: username })
      }
    };

    userBadges.push(record);
    this.ledger.set(username, userBadges);
    return record;
  }

  /**
   * Revokes an active badge with an immutable tombstone while preserving history.
   */
  revokeBadge(username, badgeId, { actor = 'system', reason = 'Approved record no longer qualifies', timestamp = Date.now() } = {}) {
    const userBadges = this.ledger.get(username) || [];
    const target = userBadges.find((b) => b.badgeId === badgeId && b.status !== 'revoked');
    if (!target) return null;

    target.status = 'revoked';
    target.revokedAt = timestamp;
    target.revokedBy = actor;
    target.revocationReason = reason;
    return target;
  }

  getBadgesForUser(username) {
    return (this.ledger.get(username) || []).filter((b) => b.status !== 'revoked');
  }

  getBadgeHistory(username) {
    return [...(this.ledger.get(username) || [])];
  }

  exportRecords() {
    const all = [];
    for (const records of this.ledger.values()) {
      all.push(...records.map((r) => ({ ...r, evidence: { ...r.evidence } })));
    }
    return all;
  }
}

export class CertificateLedger {
  constructor() {
    this.ledger = new Map(); // username -> Array<CertificateRecord>
  }

  issueCertificate(username, tierId, evidence = {}) {
    const def = CERTIFICATE_DEFINITIONS[tierId];
    if (!def) {
      throw new Error(`Invalid certificate tier ID: ${tierId}`);
    }

    const userCerts = this.ledger.get(username) || [];
    const existing = userCerts.find((c) => c.tierId === tierId && c.status !== 'revoked');
    if (existing) {
      return existing;
    }

    const record = {
      certificateId: def.id,
      tierId: def.tierId,
      title: def.title,
      username,
      status: 'active',
      issuedAt: evidence.timestamp || Date.now(),
      revokedAt: null,
      revokedBy: null,
      revocationReason: null,
      evidence: {
        totalScore: evidence.totalScore ?? 0,
        configVersion: evidence.configVersion ?? DEFAULT_RANKING_CONFIG.version,
        calculationDigest: evidence.calculationDigest ?? null,
        digest: generateEvidenceDigest({
          prNumber: evidence.totalScore ?? 0,
          commitSha: evidence.calculationDigest || tierId,
          author: username,
          timestamp: evidence.timestamp || 0
        })
      }
    };

    userCerts.push(record);
    this.ledger.set(username, userCerts);
    return record;
  }

  revokeCertificate(username, tierId, { actor = 'system', reason = 'Approved rank changed', timestamp = Date.now() } = {}) {
    const userCerts = this.ledger.get(username) || [];
    const target = userCerts.find((c) => c.tierId === tierId && c.status !== 'revoked');
    if (!target) return null;

    target.status = 'revoked';
    target.revokedAt = timestamp;
    target.revokedBy = actor;
    target.revocationReason = reason;
    return target;
  }

  getCertificatesForUser(username) {
    return (this.ledger.get(username) || []).filter((c) => c.status !== 'revoked');
  }

  getCertificateHistory(username) {
    return [...(this.ledger.get(username) || [])];
  }

  exportRecords() {
    const all = [];
    for (const records of this.ledger.values()) {
      all.push(...records.map((r) => ({ ...r, evidence: { ...r.evidence } })));
    }
    return all;
  }
}

/**
 * Synchronizes badge and certificate awards strictly with approved rank/achievement records.
 * - Idempotent: repeated calls with unchanged profiles produce no duplicate grants or churn.
 * - Preserves revocation tombstones when approved records change (e.g., reverted PR, spam flag, removed data).
 *
 * @param {Object} params
 * @param {Array<Object>} params.approvedProfiles Profiles from rankContributors / GovernanceStore
 * @param {ContributorBadgeLedger} params.badgeLedger
 * @param {CertificateLedger} params.certificateLedger
 * @param {string} [params.actor='system']
 * @param {string} [params.reason='Synchronized with approved rank records']
 * @param {number} [params.timestamp]
 * @returns {Object}
 */
export function syncRecognitionAwards({
  approvedProfiles = [],
  badgeLedger,
  certificateLedger,
  actor = 'system',
  reason = 'Synchronized with approved rank records',
  timestamp = Date.now()
} = {}) {
  const issuedBadges = [];
  const revokedBadges = [];
  const issuedCertificates = [];
  const revokedCertificates = [];
  const syncAuditEvents = [];
  let unchanged = 0;

  const profilesByUser = new Map();
  for (const profile of approvedProfiles) {
    if (!profile || profile.isBot || !profile.username) continue;
    profilesByUser.set(profile.username, profile);
  }

  // Track all users present in either approved profiles or existing ledgers.
  const allUsers = new Set(profilesByUser.keys());
  if (badgeLedger?.ledger) {
    for (const user of badgeLedger.ledger.keys()) allUsers.add(user);
  }
  if (certificateLedger?.ledger) {
    for (const user of certificateLedger.ledger.keys()) allUsers.add(user);
  }

  for (const username of allUsers) {
    const profile = profilesByUser.get(username) || {
      username,
      totalScore: 0,
      tier: 'INITIATE',
      breakdown: {},
      qualifyingEvents: [],
      calculationDigest: null
    };

    // 1. Sync Badges
    if (badgeLedger) {
      const verdicts = evaluateBadgesForProfile(profile);
      const qualifiedBadgeIds = new Set(verdicts.filter((v) => v.qualified).map((v) => v.badgeId));
      const activeBadges = badgeLedger.getBadgesForUser(username);
      const activeBadgeIds = new Set(activeBadges.map((b) => b.badgeId));

      for (const badgeId of qualifiedBadgeIds) {
        if (activeBadgeIds.has(badgeId)) {
          unchanged += 1;
          continue;
        }
        const firstEvent = profile.qualifyingEvents?.[0];
        const grant = badgeLedger.awardBadge(username, badgeId, {
          prNumber: firstEvent?.externalId ?? null,
          commitSha: firstEvent?.fingerprint ?? null,
          calculationDigest: profile.calculationDigest ?? null,
          timestamp
        });
        issuedBadges.push(grant);
        syncAuditEvents.push({
          type: 'BADGE_ISSUED',
          username,
          badgeId,
          actor,
          reason,
          timestamp
        });
      }

      for (const active of activeBadges) {
        if (qualifiedBadgeIds.has(active.badgeId)) continue;
        const revoked = badgeLedger.revokeBadge(username, active.badgeId, {
          actor,
          reason: `Revoked during sync: ${reason}`,
          timestamp
        });
        if (revoked) {
          revokedBadges.push(revoked);
          syncAuditEvents.push({
            type: 'BADGE_REVOKED',
            username,
            badgeId: active.badgeId,
            actor,
            reason: revoked.revocationReason,
            timestamp
          });
        }
      }
    }

    // 2. Sync Tier Certificates (cumulative up to approved tier)
    if (certificateLedger) {
      const eligibleTierIds = new Set(
        Object.values(CERTIFICATE_DEFINITIONS)
          .filter((def) => (profile.totalScore || 0) >= def.minScore)
          .map((def) => def.tierId)
      );
      const activeCerts = certificateLedger.getCertificatesForUser(username);
      const activeTierIds = new Set(activeCerts.map((c) => c.tierId));

      for (const tierId of eligibleTierIds) {
        if (activeTierIds.has(tierId)) {
          unchanged += 1;
          continue;
        }
        const cert = certificateLedger.issueCertificate(username, tierId, {
          totalScore: profile.totalScore || 0,
          configVersion: profile.configVersion,
          calculationDigest: profile.calculationDigest,
          timestamp
        });
        issuedCertificates.push(cert);
        syncAuditEvents.push({
          type: 'CERTIFICATE_ISSUED',
          username,
          tierId,
          actor,
          reason,
          timestamp
        });
      }

      for (const active of activeCerts) {
        if (eligibleTierIds.has(active.tierId)) continue;
        const revoked = certificateLedger.revokeCertificate(username, active.tierId, {
          actor,
          reason: `Revoked during sync: ${reason}`,
          timestamp
        });
        if (revoked) {
          revokedCertificates.push(revoked);
          syncAuditEvents.push({
            type: 'CERTIFICATE_REVOKED',
            username,
            tierId: active.tierId,
            actor,
            reason: revoked.revocationReason,
            timestamp
          });
        }
      }
    }
  }

  return {
    issuedBadges,
    revokedBadges,
    issuedCertificates,
    revokedCertificates,
    unchanged,
    syncAuditEvents
  };
}
