import { describe, it, expect, beforeEach } from 'vitest';
import {
  BADGE_DEFINITIONS,
  CERTIFICATE_DEFINITIONS,
  generateEvidenceDigest,
  evaluateBadgeCriteria,
  evaluateBadgesForProfile,
  ContributorBadgeLedger,
  CertificateLedger,
  syncRecognitionAwards
} from './contributorBadgeService.js';
import { calculateExplainableRank } from './contributorRankingService.js';
import { CONTRIBUTION_STATUSES, CONTRIBUTION_TYPES } from '../data/contributorRankingConfig.js';

describe('contributorBadgeService', () => {
  describe('generateEvidenceDigest', () => {
    it('produces deterministic hexadecimal digests for identical evidence', () => {
      const evidence = {
        prNumber: 936,
        commitSha: 'abcdef1234567890',
        author: 'civic-contributor',
        timestamp: 1700000000000
      };

      const d1 = generateEvidenceDigest(evidence);
      const d2 = generateEvidenceDigest(evidence);
      expect(d1).toBe(d2);
      expect(d1).toMatch(/^dig_[a-f0-9]{8}$/);
    });
  });

  describe('evaluateBadgeCriteria', () => {
    it('evaluates FIRST_MERGED_PR based on merged PR count', () => {
      expect(evaluateBadgeCriteria('FIRST_MERGED_PR', { mergedPRCount: 0 }).qualified).toBe(false);
      expect(evaluateBadgeCriteria('FIRST_MERGED_PR', { mergedPRCount: 1 }).qualified).toBe(true);
    });

    it('evaluates DOC_STEWARD requiring at least 3 documentation changes', () => {
      expect(evaluateBadgeCriteria('DOC_STEWARD', { docsEditedCount: 2 }).qualified).toBe(false);
      expect(evaluateBadgeCriteria('DOC_STEWARD', { docsEditedCount: 3 }).qualified).toBe(true);
    });

    it('evaluates ACCESSIBILITY_ADVOCATE requiring accessibility labels', () => {
      expect(evaluateBadgeCriteria('ACCESSIBILITY_ADVOCATE', { hasAccessibilityTag: false }).qualified).toBe(false);
      expect(evaluateBadgeCriteria('ACCESSIBILITY_ADVOCATE', { hasAccessibilityTag: true }).qualified).toBe(true);
    });

    it('evaluates TEST_GUARDIAN requiring at least 5 authored test cases', () => {
      expect(evaluateBadgeCriteria('TEST_GUARDIAN', { testsAuthored: 4 }).qualified).toBe(false);
      expect(evaluateBadgeCriteria('TEST_GUARDIAN', { testsAuthored: 6 }).qualified).toBe(true);
    });

    it('evaluates SECURITY_SENTINEL requiring security hardening tag', () => {
      expect(evaluateBadgeCriteria('SECURITY_SENTINEL', { hasSecurityTag: false }).qualified).toBe(false);
      expect(evaluateBadgeCriteria('SECURITY_SENTINEL', { hasSecurityTag: true }).qualified).toBe(true);
    });

    it('returns false for unknown badge IDs', () => {
      expect(evaluateBadgeCriteria('UNKNOWN_BADGE', {}).qualified).toBe(false);
    });
  });

  describe('ContributorBadgeLedger', () => {
    let ledger;

    beforeEach(() => {
      ledger = new ContributorBadgeLedger();
    });

    it('awards badge with verifiable evidence digest', () => {
      const grant = ledger.awardBadge('contributor_raj', 'FIRST_MERGED_PR', {
        prNumber: 42,
        commitSha: '9a8b7c6d5e4f',
        timestamp: 1710000000000
      });

      expect(grant.badgeId).toBe('FIRST_MERGED_PR');
      expect(grant.username).toBe('contributor_raj');
      expect(grant.evidence.digest).toMatch(/^dig_/);
      expect(grant.evidence.prNumber).toBe(42);

      const badges = ledger.getBadgesForUser('contributor_raj');
      expect(badges.length).toBe(1);
    });

    it('prevents duplicate awarding of the same badge to the same user', () => {
      ledger.awardBadge('user_bob', 'DOC_STEWARD', { prNumber: 101 });
      ledger.awardBadge('user_bob', 'DOC_STEWARD', { prNumber: 102 });

      const badges = ledger.getBadgesForUser('user_bob');
      expect(badges.length).toBe(1);
    });

    it('throws error when awarding non-existent badge', () => {
      expect(() => {
        ledger.awardBadge('user_bob', 'NON_EXISTENT_BADGE', {});
      }).toThrow(/Invalid badge ID/);
    });
  });

  describe('#6559 inclusive badges, certificates & synchronization', () => {
    it('defines expanded non-code badges and tier certificates', () => {
      expect(BADGE_DEFINITIONS.DESIGN_CHAMPION).toBeTruthy();
      expect(BADGE_DEFINITIONS.RESEARCH_STEWARD).toBeTruthy();
      expect(BADGE_DEFINITIONS.REVIEW_MENTOR).toBeTruthy();
      expect(BADGE_DEFINITIONS.COMMUNITY_PILLAR).toBeTruthy();
      expect(BADGE_DEFINITIONS.ISSUE_RESOLVER).toBeTruthy();
      expect(CERTIFICATE_DEFINITIONS.APPRENTICE.minScore).toBe(30);
      expect(CERTIFICATE_DEFINITIONS.FELLOW.minScore).toBe(300);
    });

    it('synchronizes badges and certificates idempotently and preserves revocation tombstones when approved records change', () => {
      const badgeLedger = new ContributorBadgeLedger();
      const certLedger = new CertificateLedger();

      const events = [
        { id: 'github:r:pr:1', username: 'asha', category: CONTRIBUTION_TYPES.ACCESSIBILITY, status: CONTRIBUTION_STATUSES.MERGED, timestamp: '2026-03-01T00:00:00Z' },
        { id: 'github:r:pr:2', username: 'asha', category: CONTRIBUTION_TYPES.DESIGN, status: CONTRIBUTION_STATUSES.MERGED, timestamp: '2026-03-02T00:00:00Z' }
      ];
      const profile1 = calculateExplainableRank('asha', events);
      expect(profile1.totalScore).toBe(34); // APPRENTICE tier

      // First sync awards badges + Apprentice certificate
      const firstSync = syncRecognitionAwards({
        approvedProfiles: [profile1],
        badgeLedger,
        certificateLedger: certLedger,
        actor: 'GoldRay19',
        reason: 'Approved cycle 1',
        timestamp: 1000
      });
      expect(firstSync.issuedBadges.map((b) => b.badgeId).sort()).toEqual([
        'ACCESSIBILITY_ADVOCATE',
        'DESIGN_CHAMPION'
      ]);
      expect(firstSync.issuedCertificates.map((c) => c.tierId)).toEqual(['APPRENTICE']);

      // Re-sync on unchanged data is idempotent
      const secondSync = syncRecognitionAwards({
        approvedProfiles: [profile1],
        badgeLedger,
        certificateLedger: certLedger,
        actor: 'GoldRay19',
        reason: 'No-op re-sync',
        timestamp: 2000
      });
      expect(secondSync.issuedBadges).toHaveLength(0);
      expect(secondSync.revokedBadges).toHaveLength(0);
      expect(secondSync.issuedCertificates).toHaveLength(0);
      expect(secondSync.revokedCertificates).toHaveLength(0);
      expect(secondSync.unchanged).toBe(3);

      // Suppose PR #2 is reverted upstream -> score drops below 30, DESIGN_CHAMPION & APPRENTICE revoked with tombstone
      const revertedProfile = calculateExplainableRank('asha', [
        events[0],
        { ...events[1], status: CONTRIBUTION_STATUSES.UNMERGED }
      ]);
      expect(revertedProfile.totalScore).toBe(18);
      const revSync = syncRecognitionAwards({
        approvedProfiles: [revertedProfile],
        badgeLedger,
        certificateLedger: certLedger,
        actor: 'GoldRay19',
        reason: 'PR #2 reverted upstream',
        timestamp: 3000
      });
      expect(revSync.revokedBadges.map((b) => b.badgeId)).toEqual(['DESIGN_CHAMPION']);
      expect(revSync.revokedCertificates.map((c) => c.tierId)).toEqual(['APPRENTICE']);
      expect(badgeLedger.getBadgesForUser('asha').map((b) => b.badgeId)).toEqual(['ACCESSIBILITY_ADVOCATE']);
      // History retains revoked tombstones
      expect(badgeLedger.getBadgeHistory('asha')).toHaveLength(2);
      expect(certLedger.getCertificateHistory('asha')[0].status).toBe('revoked');
      expect(certLedger.getCertificateHistory('asha')[0].revocationReason).toContain('PR #2 reverted upstream');

      // Evaluate helper covers profile cleanly
      const verdicts = evaluateBadgesForProfile(revertedProfile);
      expect(verdicts.find((v) => v.badgeId === 'ACCESSIBILITY_ADVOCATE').qualified).toBe(true);
      expect(verdicts.find((v) => v.badgeId === 'DESIGN_CHAMPION').qualified).toBe(false);
    });
  });
});
