import { describe, it, expect, beforeEach } from 'vitest';
import {
  isBotAccount,
  resolveContributorTier,
  calculateContributorScore,
  ContributorRankingEngine,
  CONTRIBUTOR_TIERS,
  SCORING_WEIGHTS,
  qualifyActivityEvent,
  calculateExplainableRank,
  rankContributors,
  recalculateAllRanks,
  generatePeriodicRecap,
  formatRecapMarkdown,
  ContributionGovernanceStore,
  GovernanceError
} from './contributorRankingService.js';
import { CONTRIBUTION_STATUSES, CONTRIBUTION_TYPES } from '../data/contributorRankingConfig.js';

describe('contributorRankingService', () => {
  describe('isBotAccount', () => {
    it('detects common automation and bot accounts', () => {
      expect(isBotAccount('dependabot[bot]')).toBe(true);
      expect(isBotAccount('renovate-app')).toBe(true);
      expect(isBotAccount('github-actions[bot]')).toBe(true);
      expect(isBotAccount('allcontributors[bot]')).toBe(true);
      expect(isBotAccount('')).toBe(true);
      expect(isBotAccount(null)).toBe(true);
    });

    it('identifies genuine human contributors', () => {
      expect(isBotAccount('alice-dev')).toBe(false);
      expect(isBotAccount('civic_coder_99')).toBe(false);
      expect(isBotAccount('Babin123456')).toBe(false);
    });
  });

  describe('resolveContributorTier', () => {
    it('accurately resolves progressive contributor recognition tiers', () => {
      expect(resolveContributorTier(10)).toBe(CONTRIBUTOR_TIERS.INITIATE);
      expect(resolveContributorTier(35)).toBe(CONTRIBUTOR_TIERS.APPRENTICE);
      expect(resolveContributorTier(80)).toBe(CONTRIBUTOR_TIERS.BUILDER);
      expect(resolveContributorTier(160)).toBe(CONTRIBUTOR_TIERS.CORE_STEWARD);
      expect(resolveContributorTier(320)).toBe(CONTRIBUTOR_TIERS.FELLOW);
    });
  });

  describe('calculateContributorScore', () => {
    it('excludes bots and assigns zero score', () => {
      const res = calculateContributorScore({ username: 'dependabot[bot]', mergedFeaturePRs: 50 });
      expect(res.totalScore).toBe(0);
      expect(res.isBot).toBe(true);
      expect(res.rationale).toContain('bots are excluded');
    });

    it('calculates weighted composite score for human contributors', () => {
      const activity = {
        username: 'alice-dev',
        mergedFeaturePRs: 2,   // 2 * 25 = 50
        mergedBugfixPRs: 1,    // 1 * 18 = 18
        mergedDocPRs: 2,       // 2 * 10 = 20
        reviewsConducted: 2,   // 2 * 8 = 16
        testsAdded: 1,         // 1 * 15 = 15
        issuesTriaged: 1       // 1 * 5 = 5
      };

      const result = calculateContributorScore(activity);
      expect(result.totalScore).toBe(50 + 18 + 20 + 16 + 15 + 5); // 124
      expect(result.tier).toBe(CONTRIBUTOR_TIERS.BUILDER);
      expect(result.isBot).toBe(false);
      expect(result.breakdown.featurePRs.points).toBe(50);
      expect(result.breakdown.tests.points).toBe(15);
    });

    it('applies anti-gaming cap on documentation micro-edits', () => {
      const activity = {
        username: 'doc-spammer',
        mergedDocPRs: 20 // 20 * 10 = 200, but capped at 50
      };

      const result = calculateContributorScore(activity);
      expect(result.totalScore).toBe(50);
      expect(result.breakdown.docPRs.points).toBe(50);
    });

    it('applies penalties for spam PRs without dropping score below zero', () => {
      const spammer = {
        username: 'spammer_user',
        mergedDocPRs: 1, // 10
        spamOrInvalidPRs: 3 // 3 * -30 = -90
      };

      const result = calculateContributorScore(spammer);
      expect(result.totalScore).toBe(0); // Floor at 0
      expect(result.tier).toBe(CONTRIBUTOR_TIERS.INITIATE);
    });
  });

  describe('ContributorRankingEngine', () => {
    let engine;

    beforeEach(() => {
      engine = new ContributorRankingEngine();
    });

    it('ranks multiple contributors in descending score order', () => {
      engine.ingestContributor({ username: 'bob', mergedFeaturePRs: 1 }); // 25 pts
      engine.ingestContributor({ username: 'charlie', mergedFeaturePRs: 4 }); // 100 pts
      engine.ingestContributor({ username: 'dependabot[bot]', mergedFeaturePRs: 10 }); // Bot

      const leaderboard = engine.getRankedLeaderboard();
      expect(leaderboard.length).toBe(2);
      expect(leaderboard[0].username).toBe('charlie');
      expect(leaderboard[0].totalScore).toBe(100);
      expect(leaderboard[1].username).toBe('bob');
      expect(leaderboard[1].totalScore).toBe(25);
    });
  });

  describe('#6559 9-category explainable ranking, exclusions & exceptions', () => {
    it('excludes spam, duplicate, abandoned, unmerged, removed, bot, raw commits, and low-signal reviews unless documented exception applies', () => {
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.SPAM }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.DUPLICATE }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.ABANDONED }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.UNMERGED }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.REMOVED }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'dependabot[bot]', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.MERGED }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', sourceType: 'commit', category: CONTRIBUTION_TYPES.MERGED_CODE, status: CONTRIBUTION_STATUSES.MERGED }).qualified).toBe(false);
      expect(qualifyActivityEvent({ username: 'alice', category: CONTRIBUTION_TYPES.REVIEWS, status: CONTRIBUTION_STATUSES.APPROVED, commentBody: 'LGTM!' }).qualified).toBe(false);

      const excepted = qualifyActivityEvent({
        username: 'alice',
        category: CONTRIBUTION_TYPES.MERGED_CODE,
        status: CONTRIBUTION_STATUSES.ABANDONED,
        exception: {
          approvedBy: 'GoldRay19',
          reason: 'Patch was cherry-picked into release branch with attribution',
          documentedUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/99'
        }
      });
      expect(excepted.qualified).toBe(true);
      expect(excepted.exceptionApplied).toBe(true);
    });

    it('calculates deterministic explainable ranks across representative code and non-code histories', () => {
      const history = [
        { id: 'github:r:pr:1', username: 'maya', category: CONTRIBUTION_TYPES.ACCESSIBILITY, status: CONTRIBUTION_STATUSES.MERGED, title: 'ARIA landmarks', timestamp: '2026-01-10T00:00:00Z' },
        { id: 'github:r:pr:2', username: 'maya', category: CONTRIBUTION_TYPES.DESIGN, status: CONTRIBUTION_STATUSES.MERGED, title: 'Mobile spacing spec', timestamp: '2026-01-12T00:00:00Z' },
        { id: 'github:r:pr:3', username: 'maya', category: CONTRIBUTION_TYPES.RESEARCH, status: CONTRIBUTION_STATUSES.RESOLVED, title: 'Verified state fee chart', timestamp: '2026-01-15T00:00:00Z' },
        { id: 'github:r:pr:4', username: 'maya', category: CONTRIBUTION_TYPES.DOCUMENTATION, status: CONTRIBUTION_STATUSES.MERGED, title: 'Hindi glossary', timestamp: '2026-01-18T00:00:00Z' },
        { id: 'github:r:rev:5', username: 'maya', category: CONTRIBUTION_TYPES.REVIEWS, status: CONTRIBUTION_STATUSES.APPROVED, commentBody: 'Please add focus restoration after closing the modal dialog.', timestamp: '2026-01-20T00:00:00Z' },
        { id: 'github:r:disc:6', username: 'maya', category: CONTRIBUTION_TYPES.COMMUNITY_SUPPORT, status: CONTRIBUTION_STATUSES.QUALIFIED, title: 'Guided newcomer setup', timestamp: '2026-01-22T00:00:00Z' },
        { id: 'github:r:iss:7', username: 'maya', category: CONTRIBUTION_TYPES.ISSUE_RESOLUTION, status: CONTRIBUTION_STATUSES.RESOLVED, title: 'Reproduced offline bug', timestamp: '2026-01-24T00:00:00Z' },
        { id: 'github:r:test:8', username: 'maya', category: CONTRIBUTION_TYPES.TESTING, status: CONTRIBUTION_STATUSES.MERGED, title: 'Pagination tests', timestamp: '2026-01-26T00:00:00Z' },
        { id: 'github:r:pr:9', username: 'maya', category: CONTRIBUTION_TYPES.MERGED_CODE, subType: 'bugfix', status: CONTRIBUTION_STATUSES.MERGED, title: 'Fix cache TTL check', timestamp: '2026-01-28T00:00:00Z' },
        { id: 'github:r:spam:10', username: 'maya', category: CONTRIBUTION_TYPES.DOCUMENTATION, status: CONTRIBUTION_STATUSES.SPAM, title: 'Spam doc edit', timestamp: '2026-01-29T00:00:00Z' }
      ];

      const p1 = calculateExplainableRank('maya', history);
      const p2 = calculateExplainableRank('maya', [...history].reverse());

      expect(p1.totalScore).toBe(18 + 16 + 15 + 12 + 8 + 10 + 10 + 15 + 18); // 122
      expect(p1.diversityCount).toBe(9);
      expect(p1.tier).toBe(CONTRIBUTOR_TIERS.BUILDER);
      expect(p1.excludedEventCount).toBe(1);
      expect(p1.calculationDigest).toBe(p2.calculationDigest);
      expect(p1.tierDetails.next.id).toBe(CONTRIBUTOR_TIERS.CORE_STEWARD);
      expect(p1.tierDetails.pointsToNext).toBe(28);
    });

    it('breaks ties deterministically by diversity, event count, earliest milestone, then handle', () => {
      const profiles = [
        { username: 'zara', isBot: false, totalScore: 50, diversityCount: 1, qualifyingEventCount: 2, tierReachedAt: '2026-01-01T00:00:00Z' },
        { username: 'arjun', isBot: false, totalScore: 50, diversityCount: 3, qualifyingEventCount: 3, tierReachedAt: '2026-01-10T00:00:00Z' },
        { username: 'meera', isBot: false, totalScore: 50, diversityCount: 3, qualifyingEventCount: 4, tierReachedAt: '2026-01-15T00:00:00Z' }
      ];

      const ranked = rankContributors(profiles);
      expect(ranked.map((r) => r.username)).toEqual(['meera', 'arjun', 'zara']);
      expect(ranked.every((r) => r.isTied)).toBe(true);
      expect(ranked[0].tieBreakStep).toBe(3);
      expect(ranked[2].tieBreakStep).toBe(2);
    });

    it('recalculates ranks cleanly when GitHub events change or are removed', () => {
      const initial = [
        { id: 'github:r:pr:1', username: 'dev-one', category: CONTRIBUTION_TYPES.MERGED_CODE, subType: 'feature', status: CONTRIBUTION_STATUSES.MERGED, timestamp: '2026-02-01T00:00:00Z' },
        { id: 'github:r:pr:2', username: 'dev-two', category: CONTRIBUTION_TYPES.ACCESSIBILITY, status: CONTRIBUTION_STATUSES.MERGED, timestamp: '2026-02-02T00:00:00Z' }
      ];
      const first = recalculateAllRanks(initial);
      expect(first.rankings[0].username).toBe('dev-one');

      // Remove dev-one PR upstream
      const updated = [
        { ...initial[0], status: CONTRIBUTION_STATUSES.REMOVED },
        initial[1]
      ];
      const second = recalculateAllRanks(updated, { previousRankings: first.rankings });
      expect(second.rankings[0].username).toBe('dev-two');
      expect(second.rankChanges.length).toBe(2);
    });
  });

  describe('#6559 ContributionGovernanceStore RBAC & audit trail', () => {
    it('enforces maintainer permissions, requires reasons, handles attribution reports, and records immutable audit trail', () => {
      const store = new ContributionGovernanceStore({
        initialEvents: [
          {
            id: 'github:r:pr:10',
            username: 'wrong-user',
            category: CONTRIBUTION_TYPES.ACCESSIBILITY,
            status: CONTRIBUTION_STATUSES.MERGED,
            title: 'Keyboard nav fix',
            timestamp: '2026-03-01T00:00:00Z'
          }
        ]
      });

      const report = store.reportAttributionError({
        reporter: 'right-user',
        targetEventId: 'github:r:pr:10',
        claimedContributor: 'right-user',
        category: CONTRIBUTION_TYPES.ACCESSIBILITY,
        summary: 'PR #10 was authored by right-user via paired commit.',
        publicEvidenceUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/10'
      });
      expect(report.status).toBe('pending');

      // Non-maintainer blocked from reviewing, adjusting, and reading audit trail
      const contribActor = { username: 'right-user', role: 'contributor' };
      expect(() =>
        store.reviewAttributionReport({ actor: contribActor, reportId: report.id, decision: 'approved', resolutionNote: 'self approve' })
      ).toThrow(GovernanceError);
      expect(() =>
        store.applyManualAdjustment({ actor: contribActor, username: 'right-user', pointsDelta: 20, reason: 'unauthorized bump' })
      ).toThrow(GovernanceError);
      expect(() => store.getAuditTrail({ actor: contribActor })).toThrow(GovernanceError);

      // Maintainer without valid reason rejected
      const maintainer = { username: 'GoldRay19', role: 'maintainer' };
      expect(() =>
        store.applyManualAdjustment({ actor: maintainer, username: 'right-user', pointsDelta: 10, reason: 'no' })
      ).toThrow(GovernanceError);

      // Authorized review updates attribution and logs audit records
      const reviewRes = store.reviewAttributionReport({
        actor: maintainer,
        reportId: report.id,
        decision: 'approved',
        resolutionNote: 'Verified co-author commit history on PR #10',
        correctedAttribution: 'right-user'
      });
      expect(reviewRes.report.status).toBe('approved');
      expect(store.getContributorProgress('right-user').totalScore).toBe(18);
      expect(store.getContributorProgress('wrong-user').totalScore).toBe(0);

      // Manual adjustment adds audited points
      store.applyManualAdjustment({
        actor: maintainer,
        username: 'right-user',
        category: CONTRIBUTION_TYPES.COMMUNITY_SUPPORT,
        pointsDelta: 15,
        reason: 'Hosted community onboarding workshop on March 10'
      });
      expect(store.getContributorProgress('right-user').totalScore).toBe(33);

      const trail = store.getAuditTrail({ actor: maintainer });
      expect(trail.length).toBeGreaterThanOrEqual(3);
      expect(trail.some((e) => e.action === 'MANUAL_ADJUSTMENT')).toBe(true);
      expect(trail.some((e) => e.action === 'ATTRIBUTION_CORRECTED')).toBe(true);
    });
  });

  describe('#6559 privacy-safe periodic recap', () => {
    it('celebrates diverse categories with public links and strips private info, spam, and revocations', () => {
      const events = [
        {
          id: 'github:r:pr:1',
          username: 'asha',
          email: 'asha@secret.org',
          privateNotes: 'do not expose',
          category: CONTRIBUTION_TYPES.ACCESSIBILITY,
          status: CONTRIBUTION_STATUSES.MERGED,
          title: 'Fix focus trap',
          htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/1',
          timestamp: '2026-04-01T00:00:00Z'
        },
        {
          id: 'github:r:pr:2',
          username: 'kiran',
          category: CONTRIBUTION_TYPES.RESEARCH,
          status: CONTRIBUTION_STATUSES.RESOLVED,
          title: 'Update passport fee schedule',
          htmlUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/issues/2',
          timestamp: '2026-04-10T00:00:00Z'
        },
        {
          id: 'github:r:spam:3',
          username: 'spambot-ish',
          category: CONTRIBUTION_TYPES.MERGED_CODE,
          status: CONTRIBUTION_STATUSES.SPAM,
          title: 'Shameful spam PR',
          timestamp: '2026-04-11T00:00:00Z'
        }
      ];

      const recap = generatePeriodicRecap({
        events,
        rankings: [],
        badgeAwards: [
          { username: 'asha', badgeName: 'Accessibility Advocate', status: 'active' },
          { username: 'kiran', badgeName: 'Old Badge', status: 'revoked' }
        ],
        certificates: [],
        periodLabel: '2026 Annual Recap',
        startDate: '2026-01-01T00:00:00Z',
        endDate: '2026-12-31T23:59:59Z'
      });

      const serialized = JSON.stringify(recap);
      expect(recap.summary.totalQualifyingContributions).toBe(2);
      expect(recap.summary.nonCodeSharePercent).toBe(100);
      expect(recap.summary.categoriesRepresented).toBe(2);
      expect(recap.badgesCelebrated).toHaveLength(1);
      expect(serialized).not.toContain('asha@secret.org');
      expect(serialized).not.toContain('do not expose');
      expect(serialized).not.toContain('Shameful spam PR');
      expect(serialized).not.toContain('Old Badge');

      const md = formatRecapMarkdown(recap);
      expect(md).toContain('# Civic Help Setu — 2026 Annual Recap');
      expect(md).toContain('https://github.com/GoldRay19/Civic-Help-Setu/pull/1');
    });
  });
});
