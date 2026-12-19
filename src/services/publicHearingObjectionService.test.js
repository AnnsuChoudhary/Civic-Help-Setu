import { describe, it, expect, beforeEach } from 'vitest';
import {
  AUTHORITATIVE_GUARDRAIL_NOTICE,
  EFFECTIVE_LIFECYCLE_STATUS,
  OBSERVATION_VISIBILITY,
  OFFICIAL_NOTICE_FIXTURES,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  SOURCE_RECORD_KIND,
  VERIFICATION_STATUS,
} from '../data/publicHearingObjectionData.js';
import {
  PublicHearingObjectionStore,
  buildAmendmentTimeline,
  buildCaseChronology,
  detectDuplicateObservation,
  detectNoticeConflicts,
  evaluateNoticeAuthoritativeStatus,
  exportChronologyJson,
  exportChronologyMarkdown,
  queryOfficialNotices,
  validateNoCredentialsOrSensitivePII,
} from './publicHearingObjectionService.js';

describe('Public Hearing Notice & Citizen Objection Service (#3811)', () => {
  let store;

  beforeEach(() => {
    store = new PublicHearingObjectionStore();
  });

  describe('Jurisdiction isolation & changes', () => {
    it('isolates notices by state and never leaks another state circular', () => {
      const mhNotices = queryOfficialNotices(store.getAllNotices(), {
        state: 'Maharashtra',
        includeNational: false,
      });
      expect(mhNotices.length).toBe(1);
      expect(mhNotices[0].geography.state).toBe('Maharashtra');
      expect(mhNotices.some((n) => n.geography.state === 'Karnataka')).toBe(false);

      const kaNotices = queryOfficialNotices(store.getAllNotices(), {
        state: 'Karnataka',
        includeNational: true,
      });
      expect(kaNotices.some((n) => n.geography.state === 'Karnataka')).toBe(true);
      expect(kaNotices.some((n) => n.geography.jurisdictionLevel === 'national')).toBe(true);
      expect(kaNotices.some((n) => n.geography.state === 'Maharashtra')).toBe(false);
    });

    it('returns empty list when switching to a state with no fixtures without fabricating fallback rules', () => {
      const sikkim = queryOfficialNotices(store.getAllNotices(), {
        state: 'Sikkim',
        includeNational: false,
      });
      expect(sikkim).toEqual([]);
    });

    it('excludes historical and superseded notices by default unless includeHistorical is true', () => {
      const activeOnly = queryOfficialNotices(store.getAllNotices(), {
        jurisdictionLevel: 'national',
        includeHistorical: false,
      });
      expect(activeOnly.some((n) => n.id === 'phn-in-moefcc-historical-2025')).toBe(false);

      const withHistory = queryOfficialNotices(store.getAllNotices(), {
        jurisdictionLevel: 'national',
        includeHistorical: true,
      });
      expect(withHistory.some((n) => n.id === 'phn-in-moefcc-historical-2025')).toBe(true);
    });
  });

  describe('Stale sources, incomplete records, conflicts & non-inference guardrails', () => {
    it('marks sources older than 90 days as STALE and refuses to infer deadlines, eligibility, fees, or outcomes', () => {
      const staleNotice = store.getNoticeById('phn-up-lucknow-eia-stale');
      const evalResult = evaluateNoticeAuthoritativeStatus(staleNotice, {
        asOfDate: '2026-12-19',
        allNotices: store.getAllNotices(),
      });

      expect(evalResult.isStale).toBe(true);
      expect(evalResult.verificationState).toBe(VERIFICATION_STATUS.STALE);
      expect(evalResult.isAuthoritativeCurrent).toBe(false);
      expect(evalResult.deadlineDisplay).toMatch(/UNAVAILABLE/i);
      expect(evalResult.eligibilityDisplay).toMatch(/UNKNOWN/i);
      expect(evalResult.feeDisplay).toMatch(/UNKNOWN/i);
      expect(evalResult.outcomeDisplay).toMatch(/UNAVAILABLE/i);
    });

    it('marks incomplete records with missing officialSourceUrl/deadline/fee as INCOMPLETE and UNKNOWN/UNAVAILABLE', () => {
      const incomplete = store.getNoticeById('phn-tn-chennai-metro-incomplete');
      const evalResult = evaluateNoticeAuthoritativeStatus(incomplete, {
        asOfDate: '2026-12-19',
        allNotices: store.getAllNotices(),
      });

      expect(evalResult.verificationState).toBe(VERIFICATION_STATUS.INCOMPLETE);
      expect(evalResult.isAuthoritativeCurrent).toBe(false);
      expect(evalResult.safeSourceUrl).toBe('');
      expect(evalResult.missingFields).toContain('officialSourceUrl');
      expect(evalResult.missingFields).toContain('effectivePeriod.objectionDeadline');
      expect(evalResult.deadlineDisplay).toMatch(/UNAVAILABLE/i);
      expect(evalResult.eligibilityDisplay).toMatch(/UNKNOWN/i);
      expect(evalResult.feeDisplay).toMatch(/UNKNOWN/i);
    });

    it('detects overlapping unlinked notices with differing deadlines/venues as CONFLICTING', () => {
      const conflicts = detectNoticeConflicts(OFFICIAL_NOTICE_FIXTURES);
      expect(conflicts.length).toBeGreaterThanOrEqual(1);
      const conflictPair = conflicts.find((c) =>
        c.noticeIds.includes('phn-dl-mcd-bylaw-conflict-a') &&
        c.noticeIds.includes('phn-dl-mcd-bylaw-conflict-b')
      );
      expect(conflictPair).toBeDefined();

      const evalConflict = evaluateNoticeAuthoritativeStatus(
        store.getNoticeById('phn-dl-mcd-bylaw-conflict-a'),
        { asOfDate: '2026-12-19', allNotices: store.getAllNotices() }
      );
      expect(evalConflict.hasConflict).toBe(true);
      expect(evalConflict.verificationState).toBe(VERIFICATION_STATUS.CONFLICTING);
      expect(evalConflict.isAuthoritativeCurrent).toBe(false);
      expect(evalConflict.deadlineDisplay).toMatch(/UNAVAILABLE/i);
    });

    it('never treats community observations as authoritative official records', () => {
      const obsEval = evaluateNoticeAuthoritativeStatus({
        id: 'obs-1',
        recordKind: SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION,
        title: 'Forwarded schedule',
      });
      expect(obsEval.isAuthoritativeCurrent).toBe(false);
      expect(obsEval.verificationState).toBe(VERIFICATION_STATUS.UNVERIFIED);
      expect(obsEval.lifecycleState).toBe(EFFECTIVE_LIFECYCLE_STATUS.UNKNOWN);
      expect(AUTHORITATIVE_GUARDRAIL_NOTICE).toContain('never infers');
    });

    it('builds amendment and supersession history chronologically', () => {
      const mumbai = store.getNoticeById('phn-mh-mumbai-dp-2026');
      const timeline = buildAmendmentTimeline(mumbai, store.getAllNotices());
      expect(timeline.length).toBe(2);
      expect(timeline[0].type).toBe('ORIGINAL_NOTICE');
      expect(timeline[1].type).toBe('CORRIGENDUM');

      const moefCurrent = store.getNoticeById('phn-in-moefcc-current-2026');
      const moefTimeline = buildAmendmentTimeline(moefCurrent, store.getAllNotices());
      expect(moefTimeline.some((e) => e.type === 'PRIOR_SUPERCEDED_NOTICE')).toBe(true);
    });
  });

  describe('Duplicate reports & privacy/credential guards', () => {
    it('rejects credentials and sensitive PII (Aadhaar, PAN, phone, email, OTP/password) in drafts, proofs, milestones, and observations', () => {
      expect(validateNoCredentialsOrSensitivePII('1234 5678 9012').safe).toBe(false);
      expect(validateNoCredentialsOrSensitivePII('ABCDE1234F').safe).toBe(false);
      expect(validateNoCredentialsOrSensitivePII('+91 9876543210').safe).toBe(false);
      expect(validateNoCredentialsOrSensitivePII('user@example.org').safe).toBe(false);
      expect(validateNoCredentialsOrSensitivePII('password=secret123').safe).toBe(false);

      expect(() =>
        store.createStructuredObjectionDraft(
          {
            noticeId: 'phn-mh-mumbai-dp-2026',
            clauseReference: 'Plot CTS-412',
            factualGrounds: 'My Aadhaar is 1234 5678 9012 and phone 9876543210',
            requestedModification: 'Retain open space reservation',
          },
          'citizen_1'
        )
      ).toThrow(/Privacy guard rejected/i);

      expect(() =>
        store.createSubmissionProofEntry(
          {
            noticeId: 'phn-mh-mumbai-dp-2026',
            channel: 'PORTAL',
            submittedDate: '2026-12-19',
            maskedReceiptRef: 'OTP 443322',
          },
          'citizen_1'
        )
      ).toThrow(/Privacy guard rejected/i);
    });

    it('detects duplicate community observations and deduplicates identical pending review queue reports', () => {
      const first = store.createCommunityObservation(
        {
          noticeId: 'phn-mh-mumbai-dp-2026',
          observationType: 'VENUE_ACCESSIBILITY',
          title: 'East gate wheelchair ramp blocked by construction barricade',
          description: 'Temporary construction barrier blocked east ramp access at Bandra Ward Office.',
        },
        'citizen_a'
      );
      expect(first.visibility).toBe(OBSERVATION_VISIBILITY.PRIVATE);

      const dupCheck = detectDuplicateObservation(
        {
          noticeId: 'phn-mh-mumbai-dp-2026',
          observationType: 'VENUE_ACCESSIBILITY',
          title: 'Ramp entrance on east gate blocked by construction barricade',
          description: 'East gate wheelchair ramp had temporary barriers at Bandra West Ward Office.',
        },
        Array.from(store.observations.values())
      );
      expect(dupCheck).not.toBeNull();
      expect(dupCheck.similarity).toBeGreaterThanOrEqual(0.45);

      const sub1 = store.submitReviewQueueItem(
        {
          queueType: REVIEW_QUEUE_TYPE.CORRECTION,
          noticeId: 'phn-mh-mumbai-dp-2026',
          summary: 'Room number updated from 201 to Ground Hall',
        },
        'citizen_a'
      );
      const sub2 = store.submitReviewQueueItem(
        {
          queueType: REVIEW_QUEUE_TYPE.CORRECTION,
          noticeId: 'phn-mh-mumbai-dp-2026',
          summary: 'Room number updated from 201 to Ground Hall',
        },
        'citizen_b'
      );
      expect(sub1.deduplicated).toBe(false);
      expect(sub2.deduplicated).toBe(true);
      expect(sub2.item.id).toBe(sub1.item.id);
    });
  });

  describe('Private-by-default observations, moderation, review queue, chronology & audit history', () => {
    it('keeps user observations private until explicitly shared and moderated', () => {
      const obs = store.createCommunityObservation(
        {
          noticeId: 'phn-ka-bwssb-tariff-2026',
          observationType: 'LANGUAGE_ACCESS',
          title: 'Counter desk missing Kannada summary printouts',
          description: 'Only English PDF printout was available at counter 2.',
        },
        'citizen_x'
      );

      // Visible to creator, hidden from other users
      expect(store.listVisibleObservations({ actorId: 'citizen_x' }).some((o) => o.id === obs.id)).toBe(true);
      expect(store.listVisibleObservations({ actorId: 'other_citizen' }).some((o) => o.id === obs.id)).toBe(false);

      // Cannot moderate before explicit share
      expect(() =>
        store.moderateCommunityObservation(obs.id, 'APPROVE', { role: 'moderator', userId: 'mod_1' }, 'Looks valid')
      ).toThrow(/not been shared/i);

      // Explicitly share for moderation
      store.shareObservationForModeration(obs.id, 'citizen_x');
      expect(obs.visibility).toBe(OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION);

      // Non-moderator rejected
      expect(() =>
        store.moderateCommunityObservation(obs.id, 'APPROVE', { role: 'citizen', userId: 'citizen_y' }, 'Self-approve')
      ).toThrow(/Authorization Error/i);

      // Moderator approves -> visible publicly as non-official community note
      store.moderateCommunityObservation(
        obs.id,
        'APPROVE',
        { role: 'moderator', userId: 'mod_1' },
        'Verified field accessibility note.'
      );
      expect(obs.visibility).toBe(OBSERVATION_VISIBILITY.MODERATED_PUBLIC);
      expect(store.listVisibleObservations({ actorId: 'other_citizen' }).some((o) => o.id === obs.id)).toBe(true);
    });

    it('builds downloadable JSON and Markdown chronology with option to omit private notes', () => {
      store.addCaseMilestone(
        {
          noticeId: 'phn-mh-mumbai-dp-2026',
          milestoneType: 'hearing_attended',
          title: 'Attended Ward H-West Hearing',
          date: '2027-01-05',
          notes: 'Internal personal note: spoke with neighbour representative.',
        },
        'citizen_1'
      );
      store.createStructuredObjectionDraft(
        {
          noticeId: 'phn-mh-mumbai-dp-2026',
          roleId: 'RESIDENT_CITIZEN',
          clauseReference: 'Plot CTS-412',
          factualGrounds: 'Buffer open space prevents monsoon flooding.',
          requestedModification: 'Retain coastal green reservation.',
        },
        'citizen_1'
      );
      store.createSubmissionProofEntry(
        {
          noticeId: 'phn-mh-mumbai-dp-2026',
          channel: 'IN_PERSON_COUNTER',
          submittedDate: '2027-01-06',
          maskedReceiptRef: 'DIARY-BMC-99XX',
        },
        'citizen_1'
      );

      const withPrivate = buildCaseChronology({
        notice: store.getNoticeById('phn-mh-mumbai-dp-2026'),
        milestones: store.milestones,
        drafts: store.drafts,
        proofs: store.proofs,
        includePrivateNotes: true,
      });
      const withoutPrivate = buildCaseChronology({
        notice: store.getNoticeById('phn-mh-mumbai-dp-2026'),
        milestones: store.milestones,
        drafts: store.drafts,
        proofs: store.proofs,
        includePrivateNotes: false,
      });

      const jsonText = exportChronologyJson(withPrivate);
      const mdPrivate = exportChronologyMarkdown(withPrivate);
      const mdRedacted = exportChronologyMarkdown(withoutPrivate);

      expect(jsonText).toContain('DIARY-BMC-99XX');
      expect(mdPrivate).toContain('Internal personal note: spoke with neighbour representative.');
      expect(mdRedacted).not.toContain('Internal personal note: spoke with neighbour representative.');
      expect(mdRedacted).toContain('[Private note omitted from export]');
    });

    it('enforces reviewer authorization, rationale, and audit history for review queue resolutions', () => {
      expect(() =>
        store.resolveReviewQueueItem(
          'rev-outdated-up-019',
          REVIEW_QUEUE_STATUS.MARKED_OUTDATED,
          { role: 'citizen', userId: 'c1' },
          'Mark stale'
        )
      ).toThrow(/Authorization Error/i);

      const resolved = store.resolveReviewQueueItem(
        'rev-outdated-up-019',
        REVIEW_QUEUE_STATUS.MARKED_OUTDATED,
        { role: 'reviewer', userId: 'rev_1' },
        'Confirmed UPPCB circular needs re-verification.'
      );
      expect(resolved.status).toBe(REVIEW_QUEUE_STATUS.MARKED_OUTDATED);
      expect(resolved.resolution.resolvedBy).toBe('rev_1');

      const audit = store.getAuditHistory();
      expect(audit.some((a) => a.action === `REVIEW_QUEUE_${REVIEW_QUEUE_STATUS.MARKED_OUTDATED}`)).toBe(true);
    });
  });
});
