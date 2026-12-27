import { describe, it, expect, beforeEach } from 'vitest';
import {
  COI_GUIDANCE,
  NOMINATION_STATUS,
  RECOGNITION_CATEGORIES,
  REPORT_REASONS,
  REPORT_STATUS,
  VISIBILITY_PREFERENCES,
  createContributorRecognitionNominationService,
} from './contributorRecognitionNominationService.js';

const ALICE = { userId: 'u_alice', handle: 'alice-dev', role: 'citizen' };
const BOB = { userId: 'u_bob', handle: 'bob-qa', role: 'citizen' };
const CHARLIE = { userId: 'u_charlie', handle: 'charlie-docs', role: 'citizen' };
const MAINTAINER = { userId: 'u_maint', handle: 'lead-maint', role: 'admin' };
const MAINTAINER_2 = { userId: 'u_maint2', handle: 'second-maint', role: 'admin' };
const ANON = { userId: 'anon_1', handle: 'guest', role: 'anonymous', isAnonymous: true };

const VALID_PAYLOAD = {
  nomineeHandle: '@bob-qa',
  category: 'MENTORSHIP_ONBOARDING',
  contributionExample: 'Walked two first-time contributors through PR #4201 test failures and local setup.',
  explanation: 'Bob patiently explained every Vitest failure and helped both newcomers merge cleanly without pressure.',
  evidenceUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/4201',
};

describe('contributorRecognitionNominationService (#6564)', () => {
  let clock;
  let service;

  beforeEach(() => {
    clock = 1_760_000_000_000;
    service = createContributorRecognitionNominationService({ now: () => clock });
  });

  describe('eligibility, categories, evidence & anti-popularity rules', () => {
    it('exposes documented categories, COI guidance, and non-popularity principles', () => {
      const meta = service.getPolicyMetadata();
      expect(meta.categories.length).toBe(Object.keys(RECOGNITION_CATEGORIES).length);
      expect(meta.coiGuidance).toEqual([...COI_GUIDANCE]);
      expect(meta.principles.popularityVotesEnabled).toBe(false);
      expect(meta.principles.publicRankingsEnabled).toBe(false);
      expect(meta.principles.declinedNominationsPublic).toBe(false);
      expect(meta.principles.privacyByDefault).toBe(true);
    });

    it('rejects anonymous, suspended, and self nominations', () => {
      expect(service.submitNomination(ANON, VALID_PAYLOAD).code).toBe('ELIGIBILITY_REQUIRED');
      expect(
        service.submitNomination({ ...ALICE, suspended: true }, VALID_PAYLOAD).code
      ).toBe('ELIGIBILITY_REQUIRED');
      expect(
        service.submitNomination(ALICE, { ...VALID_PAYLOAD, nomineeHandle: 'alice-dev' }).code
      ).toBe('SELF_NOMINATION_FORBIDDEN');
    });

    it('rejects popularity vote fields, invalid URLs, short examples, and PII', () => {
      expect(service.submitNomination(ALICE, { ...VALID_PAYLOAD, votes: 99 }).code).toBe(
        'POPULARITY_FIELDS_FORBIDDEN'
      );
      expect(
        service.submitNomination(ALICE, { ...VALID_PAYLOAD, evidenceUrl: 'http://example.com' }).code
      ).toBe('INVALID_EVIDENCE_URL');
      expect(
        service.submitNomination(ALICE, { ...VALID_PAYLOAD, contributionExample: 'too short' }).code
      ).toBe('INVALID_CONTRIBUTION_EXAMPLE');
      expect(
        service.submitNomination(ALICE, { ...VALID_PAYLOAD, explanation: 'thanks!' }).code
      ).toBe('INVALID_EXPLANATION');
      expect(
        service.submitNomination(ALICE, {
          ...VALID_PAYLOAD,
          explanation: 'You can reach Bob at bob.personal@gmail.com for questions about this PR.',
        }).code
      ).toBe('PII_DETECTED');
    });
  });

  describe('duplicate nominations, cooldowns, rolling limits & nominee pause', () => {
    it('blocks duplicate active nomination for the same nominee and category', () => {
      const first = service.submitNomination(ALICE, VALID_PAYLOAD);
      expect(first.ok).toBe(true);

      const dup = service.submitNomination(ALICE, VALID_PAYLOAD);
      expect(dup.ok).toBe(false);
      expect(dup.status).toBe(409);
      expect(dup.code).toBe('DUPLICATE_ACTIVE_NOMINATION');
    });

    it('enforces cooldown after approval/decline and allows after cooldown expires', () => {
      const first = service.submitNomination(ALICE, VALID_PAYLOAD);
      service.reviewNomination(MAINTAINER, first.nomination.nominationId, {
        decision: NOMINATION_STATUS.DECLINED,
        coiConfirmed: true,
        decisionNotes: 'Needs a more specific link to the public review thread before recognition.',
      });

      const tooSoon = service.submitNomination(ALICE, VALID_PAYLOAD);
      expect(tooSoon.code).toBe('PAIR_COOLDOWN_ACTIVE');
      expect(tooSoon.status).toBe(429);

      // Advance 31 days
      clock += 31 * 24 * 60 * 60 * 1000;
      const afterCooldown = service.submitNomination(ALICE, VALID_PAYLOAD);
      expect(afterCooldown.ok).toBe(true);
    });

    it('enforces per-nominator rolling window limit and respects withdrawn slots', () => {
      const categories = Object.keys(RECOGNITION_CATEGORIES);
      for (let i = 0; i < 5; i += 1) {
        const res = service.submitNomination(ALICE, {
          ...VALID_PAYLOAD,
          nomineeHandle: `contributor-${i}`,
          category: categories[i],
        });
        expect(res.ok).toBe(true);
      }

      const sixth = service.submitNomination(ALICE, {
        ...VALID_PAYLOAD,
        nomineeHandle: 'contributor-6',
        category: categories[5],
      });
      expect(sixth.code).toBe('NOMINATION_LIMIT_REACHED');
      expect(sixth.status).toBe(429);
    });

    it('honors nominee pause preference to prevent unwanted nominations', () => {
      service.updateUserPreferences(BOB, { acceptNominations: false });
      const res = service.submitNomination(ALICE, VALID_PAYLOAD);
      expect(res.ok).toBe(false);
      expect(res.status).toBe(403);
      expect(res.code).toBe('NOMINEE_PAUSED');
    });
  });

  describe('maintainer review queue, COI recusal & decision states', () => {
    it('restricts review queue and audit log to maintainers', () => {
      expect(service.getReviewQueue(ALICE).code).toBe('MAINTAINER_REQUIRED');
      expect(service.getAuditLog(ALICE).code).toBe('MAINTAINER_REQUIRED');
    });

    it('enforces COI confirmation, self-review prevention, and recusal', () => {
      const nom = service.submitNomination(ALICE, {
        ...VALID_PAYLOAD,
        nomineeHandle: 'lead-maint',
      });
      const selfReview = service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Attempted self-approval should be rejected.',
      });
      expect(selfReview.code).toBe('CONFLICT_OF_INTEREST');

      const nom2 = service.submitNomination(ALICE, VALID_PAYLOAD);
      const noCoi = service.reviewNomination(MAINTAINER, nom2.nomination.nominationId, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: false,
        decisionNotes: 'Verified the mentoring PR thread and welcoming review.',
      });
      expect(noCoi.code).toBe('COI_CONFIRMATION_REQUIRED');

      const recusal = service.recuseNomination(
        MAINTAINER,
        nom2.nomination.nominationId,
        'I co-authored PR #4201 directly with the nominee.'
      );
      expect(recusal.ok).toBe(true);

      const blockedAfterRecusal = service.reviewNomination(MAINTAINER, nom2.nomination.nominationId, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Should fail because reviewer already recused themselves.',
      });
      expect(blockedAfterRecusal.code).toBe('CONFLICT_OF_INTEREST');

      const independentReview = service.reviewNomination(
        MAINTAINER_2,
        nom2.nomination.nominationId,
        {
          decision: NOMINATION_STATUS.APPROVED,
          coiConfirmed: true,
          decisionNotes: 'Verified the mentoring thread independently; clear community impact.',
        }
      );
      expect(independentReview.ok).toBe(true);
    });

    it('supports needs_more_info -> resubmission -> approved lifecycle with audit trail', () => {
      const nom = service.submitNomination(ALICE, VALID_PAYLOAD);
      const id = nom.nomination.nominationId;

      const askMore = service.reviewNomination(MAINTAINER, id, {
        decision: NOMINATION_STATUS.NEEDS_MORE_INFO,
        coiConfirmed: true,
        decisionNotes: 'Could you clarify which newcomer PR thread benefited from this mentoring?',
      });
      expect(askMore.ok).toBe(true);
      expect(askMore.nomination.status).toBe(NOMINATION_STATUS.NEEDS_MORE_INFO);

      const wrongActor = service.respondToInfoRequest(CHARLIE, id, {
        additionalInfo: 'I am not the nominator trying to reply.',
      });
      expect(wrongActor.code).toBe('FORBIDDEN');

      const reply = service.respondToInfoRequest(ALICE, id, {
        additionalInfo: 'It helped two newcomers resolve lint and Vitest issues on PR #4201 and #4204.',
      });
      expect(reply.ok).toBe(true);
      expect(reply.nomination.status).toBe(NOMINATION_STATUS.SUBMITTED);

      const approved = service.reviewNomination(MAINTAINER, id, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Reviewed both linked newcomer threads; strong mentorship demonstrated.',
      });
      expect(approved.ok).toBe(true);
      expect(approved.nomination.status).toBe(NOMINATION_STATUS.APPROVED);

      const audit = service.getAuditLog(MAINTAINER);
      expect(audit.ok).toBe(true);
      expect(audit.items.map((e) => e.action)).toEqual([
        'NOMINATION_APPROVED',
        'NOMINATION_RESUBMITTED',
        'NOMINATION_NEEDS_MORE_INFO',
        'NOMINATION_SUBMITTED',
      ]);
    });

    it('keeps declined nominations strictly private with respectful nominator-only notice', () => {
      const nom = service.submitNomination(ALICE, VALID_PAYLOAD);
      service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
        decision: NOMINATION_STATUS.DECLINED,
        coiConfirmed: true,
        decisionNotes: 'Appreciate the kindness; please cite a specific contribution next time.',
      });

      expect(service.getPublicRecognitions().recognitions).toHaveLength(0);

      const aliceDash = service.getMemberDashboard(ALICE);
      expect(aliceDash.notifications).toHaveLength(1);
      expect(aliceDash.notifications[0].eventType).toBe('declined');
      expect(aliceDash.notifications[0].respectful).toBe(true);

      const bobDash = service.getMemberDashboard(BOB);
      expect(bobDash.notifications).toHaveLength(0);
      expect(bobDash.received).toHaveLength(0);
    });
  });

  describe('recipient visibility consent & notification preferences', () => {
    it('publishes only after recipient consents and supports anonymous_public and unpublishing', () => {
      const nom = service.submitNomination(ALICE, VALID_PAYLOAD);
      service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Clear and thoughtful mentorship example verified.',
      });

      // Default is pending_consent -> NOT published!
      expect(service.getPublicRecognitions().recognitions).toHaveLength(0);

      // Opt into anonymous_public -> published without handle
      service.updateUserPreferences(BOB, { visibility: VISIBILITY_PREFERENCES.ANONYMOUS_PUBLIC });
      const anonWall = service.getPublicRecognitions().recognitions;
      expect(anonWall).toHaveLength(1);
      expect(anonWall[0].isAnonymous).toBe(true);
      expect(anonWall[0].recipientLabel).toBe('Community Contributor (Anonymous)');
      expect(anonWall[0]).not.toHaveProperty('votes');
      expect(anonWall[0]).not.toHaveProperty('rank');
      expect(anonWall[0]).not.toHaveProperty('nominatorHandle');

      // Opt into public -> shows handle
      service.updateUserPreferences(BOB, { visibility: VISIBILITY_PREFERENCES.PUBLIC });
      const pubWall = service.getPublicRecognitions().recognitions;
      expect(pubWall).toHaveLength(1);
      expect(pubWall[0].recipientLabel).toBe('@bob-qa');

      // Opt back to private -> immediately unpublished
      service.updateUserPreferences(BOB, { visibility: VISIBILITY_PREFERENCES.PRIVATE });
      expect(service.getPublicRecognitions().recognitions).toHaveLength(0);
    });

    it('respects notification opt-out and digest mode preferences', () => {
      service.updateUserPreferences(ALICE, {
        notifications: { enabled: true, respectfulDigest: true, events: { approved: false } },
      });
      service.updateUserPreferences(BOB, {
        notifications: { enabled: true, respectfulDigest: true },
      });

      const nom = service.submitNomination(ALICE, VALID_PAYLOAD);
      service.reviewNomination(MAINTAINER, nom.nomination.nominationId, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Verified welcoming onboarding feedback.',
      });

      expect(service.getMemberDashboard(ALICE).notifications).toHaveLength(0);
      const bobNotifs = service.getMemberDashboard(BOB).notifications;
      expect(bobNotifs).toHaveLength(1);
      expect(bobNotifs[0].deliveryMode).toBe('digest');
    });
  });

  describe('confidential reporting & moderation resolution', () => {
    it('accepts confidential reports, prevents duplicates, and unpublishes on action taken', () => {
      service.updateUserPreferences(BOB, { visibility: VISIBILITY_PREFERENCES.PUBLIC });
      const nom = service.submitNomination(ALICE, VALID_PAYLOAD);
      const id = nom.nomination.nominationId;

      service.reviewNomination(MAINTAINER, id, {
        decision: NOMINATION_STATUS.APPROVED,
        coiConfirmed: true,
        decisionNotes: 'Verified PR thread and mentorship notes.',
      });
      expect(service.getPublicRecognitions().recognitions).toHaveLength(1);

      const report = service.reportNomination(CHARLIE, id, {
        reason: REPORT_REASONS.PRESSURE_OR_HARASSMENT,
        details: 'Concerned this nomination was requested repeatedly as pressure.',
      });
      expect(report.ok).toBe(true);

      const dup = service.reportNomination(CHARLIE, id, {
        reason: REPORT_REASONS.SPAM_OR_DUPLICATE,
        details: 'Filing duplicate open report should fail.',
      });
      expect(dup.code).toBe('DUPLICATE_REPORT');

      const queue = service.getReviewQueue(MAINTAINER, { reportedOnly: true });
      expect(queue.items).toHaveLength(1);
      expect(queue.items[0].hasOpenReport).toBe(true);

      const resolved = service.resolveReport(MAINTAINER, report.report.reportId, {
        resolution: REPORT_STATUS.RESOLVED_ACTION_TAKEN,
        resolutionNotes: 'Confirmed pressure concern; unpublished respectfully and logged.',
        unpublish: true,
      });
      expect(resolved.ok).toBe(true);
      expect(service.getPublicRecognitions().recognitions).toHaveLength(0);
    });
  });
});
