import { describe, it, expect } from 'vitest';
import {
  OBSERVATION_VISIBILITY,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  RtiPreparationEngineStore,
  SOURCE_RECORD_KIND,
  VERIFICATION_STATUS,
  WORKFLOW_ASSESSMENT_STATUS,
  buildFirstAppealPreparation,
  buildFocusedRtiDraft,
  evaluateRecordAuthoritativeStatus,
  evaluateRtiWorkflowStage,
  queryOfficialAuthorities,
  queryOfficialRtiRules,
  validateNoCredentialsOrSensitivePII,
} from './rtiPreparationEngineService.js';

const REF_DATE = '2026-12-19T12:00:00+05:30';

describe('rtiPreparationEngineService (#3809)', () => {
  it('models authority, geography, service category, effective period, and official URLs explicitly', () => {
    const rules = queryOfficialRtiRules({ state: 'Delhi', referenceDate: REF_DATE });
    const delhiRule = rules.find((r) => r.id === 'rule-dl-rti-current');
    expect(delhiRule).toBeDefined();
    expect(delhiRule.authority.authorityType).toBe('STATE_PUBLIC_AUTHORITY');
    expect(delhiRule.geography.jurisdictionCode).toBe('IN-DL');
    expect(delhiRule.serviceCategory).toBe('SECTION_6_3_TRANSFER');
    expect(delhiRule.effectivePeriod.publicationDate).toBe('2012-08-01');
    expect(delhiRule.effectivePeriod.effectiveFrom).toBe('2012-08-01');
    expect(delhiRule.effectivePeriod.lastVerifiedAt).toBe('2026-11-22');
    expect(delhiRule.evaluation.isAuthoritativeCurrent).toBe(true);
    expect(delhiRule.evaluation.safeOfficialUrl).toBe('https://rtionline.delhi.gov.in/');
  });

  it('excludes historical/superseded rules by default and supports jurisdiction switching', () => {
    const defaultRules = queryOfficialRtiRules({
      state: 'ALL',
      includeNational: true,
      includeHistorical: false,
      referenceDate: REF_DATE,
    });
    expect(defaultRules.some((r) => r.id === 'rule-central-rti-2005-superseded')).toBe(false);

    const withHistory = queryOfficialRtiRules({
      state: 'ALL',
      includeNational: true,
      includeHistorical: true,
      referenceDate: REF_DATE,
    });
    expect(withHistory.some((r) => r.id === 'rule-central-rti-2005-superseded')).toBe(true);

    const mhAuthorities = queryOfficialAuthorities({
      state: 'Maharashtra',
      includeNational: false,
      referenceDate: REF_DATE,
    });
    expect(mhAuthorities.length).toBe(1);
    expect(mhAuthorities[0].geography.district).toBe('Pune');
  });

  it('flags stale, conflicting, incomplete, unverified, and future-effective records and refuses inference', () => {
    const staleRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Karnataka',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(staleRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_STALE_SOURCE);
    expect(staleRes.deadlinesAvailable).toBe(false);
    expect(staleRes.pioDeadlineDate).toBe('UNAVAILABLE');
    expect(staleRes.inferred).toBe(false);

    const conflictRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Rajasthan',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(conflictRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_CONFLICTING_SOURCES);
    expect(conflictRes.feeDisplay).toBe('CONFLICTING');
    expect(conflictRes.deadlinesAvailable).toBe(false);

    const incompleteRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Tamil Nadu',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(incompleteRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_INCOMPLETE_RECORD);
    expect(incompleteRes.officialSourceUrl).toBe('');

    const unverifiedRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Gujarat',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(unverifiedRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_UNVERIFIED_SOURCE);

    const futureRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'West Bengal',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(futureRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.CANNOT_INFER_FUTURE_EFFECTIVE);

    const missingStateRes = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Goa',
      filingDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(missingStateRes.status).toBe(WORKFLOW_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE);
    expect(missingStateRes.feeDisplay).toBe('UNKNOWN');
  });

  it('computes Section 6(3) transfer, Section 7(3) fee pause, Life & Liberty, and First Appeal deadlines for current verified rules', () => {
    const res = evaluateRtiWorkflowStage({
      authorityScope: 'state',
      state: 'Delhi',
      filingDate: '2026-11-01',
      transferDate: '2026-11-08', // >5 days after filing -> transferWindowExceeded
      additionalFeeNoticeDate: '2026-11-15',
      additionalFeePaidDate: '2026-11-20', // 5-day pause
      replyOutcome: 'no_reply',
      isBplApplicant: true,
      referenceDate: REF_DATE,
    });
    expect(res.status).toBe(WORKFLOW_ASSESSMENT_STATUS.AUTHORITATIVE_STAGE_COMPUTED);
    expect(res.deadlinesAvailable).toBe(true);
    expect(res.outcomeGuaranteed).toBe(false);
    expect(res.transferDeadlineDate).toBe('2026-11-06');
    expect(res.transferWindowExceeded).toBe(true);
    expect(res.feePauseDays).toBe(5);
    expect(res.pioDeadlineDate).toBe('2026-12-13'); // 2026-11-08 + 30 + 5 days
    expect(res.firstAppealDeadlineDate).toBe('2027-01-12'); // +30 days
    expect(res.firstAppealReady).toBe(true);
    expect(res.feeDisplay).toContain('Rs. 0');

    // Rejects chronologically invalid dates
    const badOrder = evaluateRtiWorkflowStage({
      authorityScope: 'central',
      filingDate: '2026-11-10',
      transferDate: '2026-11-01',
      referenceDate: REF_DATE,
    });
    expect(badOrder.status).toBe(WORKFLOW_ASSESSMENT_STATUS.UNAVAILABLE_INPUT_OR_JURISDICTION);
    expect(badOrder.deadlinesAvailable).toBe(false);
  });

  it('rejects credentials and sensitive PII across draft builders, milestones, observations, and review queue', () => {
    expect(validateNoCredentialsOrSensitivePII('Aadhaar 1234 5678 9012').safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII('PAN ABCDE1234F').safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII('otp=123456').safe).toBe(false);

    const badDraft = buildFocusedRtiDraft({
      authorityName: 'MCD',
      subjectSummary: 'Road repair',
      customQuestion: 'Call me at 9876543210 or email citizen@example.org',
    });
    expect(badDraft.ok).toBe(false);

    const goodDraft = buildFocusedRtiDraft({
      templateId: 'tpl-civic-works',
      authorityName: 'MCD Engineering',
      subjectSummary: 'Ward 42 Drain',
      recordReference: 'WRK-42',
      dateRange: '2026-06-01 to 2026-11-01',
    });
    expect(goodDraft.ok).toBe(true);
    expect(goodDraft.isDraftSuggestion).toBe(true);
    expect(goodDraft.draftText).toContain('WRK-42');

    const appealPrep = buildFirstAppealPreparation({
      authorityName: 'MCD Engineering',
      faaDesignation: 'Superintending Engineer',
      filingDate: '2026-11-01',
      pioDeadlineDate: '2026-12-01',
      firstAppealDeadlineDate: '2026-12-31',
      replyOutcome: 'no_reply',
      appealChecklistProgress: { 'fa-chk-1': true, 'fa-chk-2': true },
    });
    expect(appealPrep.ok).toBe(true);
    expect(appealPrep.completedChecklistCount).toBe(2);
  });

  it('keeps official records separate from private-by-default community observations and handles duplicates + moderation', () => {
    const store = new RtiPreparationEngineStore();
    const obsInput = {
      actorId: 'citizen-a',
      targetAuthorityId: 'auth-dl-mcd-civic-works',
      title: 'Zonal desk queue timing',
      notes: 'Counter accepted physical IPO before 1 PM.',
      shareForModeration: false,
    };
    const saved = store.submitCommunityObservation(obsInput);
    expect(saved.observation.recordKind).toBe(SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION);
    expect(saved.observation.visibility).toBe(OBSERVATION_VISIBILITY.PRIVATE);

    // Other citizen cannot see private observation
    const otherView = store.getCommunityObservations({ actorId: 'citizen-b', viewerRole: 'citizen' });
    expect(otherView.some((o) => o.id === saved.observation.id)).toBe(false);

    // Official queries never include community observations
    const officialAuths = store.getOfficialAuthorities({ referenceDate: REF_DATE });
    expect(officialAuths.every((a) => a.recordKind === SOURCE_RECORD_KIND.OFFICIAL_RECORD)).toBe(true);

    // Duplicate observation blocked
    const dup = store.submitCommunityObservation(obsInput);
    expect(dup.duplicate).toBe(true);

    // Private observation cannot be moderated directly
    expect(() =>
      store.moderateObservation({
        observationId: saved.observation.id,
        decision: 'approve',
        actorRole: 'moderator',
        rationale: 'Attempt on private item',
      })
    ).toThrow(/Private user observations/);

    // Shared observation can be approved by moderator with rationale
    const shared = store.submitCommunityObservation({
      actorId: 'citizen-a',
      targetAuthorityId: 'auth-dl-mcd-civic-works',
      title: 'Ground floor wheel-chair ramp',
      notes: 'Ramp accessible near RTI facilitation counter.',
      shareForModeration: true,
    });
    expect(shared.observation.visibility).toBe(OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION);

    const moderated = store.moderateObservation({
      observationId: shared.observation.id,
      decision: 'approve',
      actorRole: 'moderator',
      actorId: 'mod-1',
      rationale: 'Confirmed non-PII accessibility note.',
    });
    expect(moderated.visibility).toBe(OBSERVATION_VISIBILITY.MODERATED_PUBLIC);
  });

  it('supports private milestones, downloadable JSON/Markdown chronology, review queue duplicates, and audit history', () => {
    const store = new RtiPreparationEngineStore();
    store.addCaseMilestone({
      actorId: 'user-1',
      caseTitle: 'Ward 42 Drain Desilting RTI',
      authorityName: 'MCD Engineering',
      milestoneType: 'application_filed',
      eventDate: '2026-11-01',
      referenceCode: 'RTI-2026-42',
      notes: 'Submitted online via Delhi RTI portal.',
    });
    expect(store.getCaseMilestones('user-2')).toHaveLength(0);

    const md = store.exportCaseChronology('user-1', 'markdown');
    expect(md.filename).toBe('rti-case-chronology.md');
    expect(md.content).toContain('Ward 42 Drain Desilting RTI');
    expect(md.content).toContain('RTI-2026-42');

    const json = store.exportCaseChronology('user-1', 'json');
    const parsed = JSON.parse(json.content);
    expect(parsed.milestoneCount).toBe(1);
    expect(parsed.milestones[0].visibility).toBe('PRIVATE');

    // Duplicate review report merges into existing pending Karnataka outdated report
    const dupReport = store.submitReviewQueueItem({
      targetId: 'rule-ka-rti-stale',
      reviewType: REVIEW_QUEUE_TYPE.DUPLICATE_REPORT,
      summary: 'Karnataka RTI verification date is older than 90 days.',
      actorId: 'citizen-x',
    });
    expect(dupReport.duplicateDetected).toBe(true);
    expect(dupReport.item.duplicateCount).toBe(2);

    // Citizen cannot resolve review queue
    expect(() =>
      store.resolveReviewQueueItem({
        itemId: 'rq-rti-1',
        resolutionAction: 'CONFIRM_VERIFIED',
        actorRole: 'citizen',
        rationale: 'No permission',
      })
    ).toThrow(/Reviewer or admin role/);

    // Reviewer resolves stale Karnataka rule with rationale -> updates rule verificationStatus & auditHistory
    const resolved = store.resolveReviewQueueItem({
      itemId: 'rq-rti-1',
      resolutionAction: 'CONFIRM_VERIFIED',
      actorRole: 'reviewer',
      actorId: 'rev-1',
      rationale: 'Re-verified against rtionline.karnataka.gov.in on 2026-12-18.',
      verifiedDate: '2026-12-18',
    });
    expect(resolved.status).toBe(REVIEW_QUEUE_STATUS.RESOLVED);

    const updatedRule = store
      .getOfficialRules({ state: 'Karnataka', referenceDate: REF_DATE })
      .find((r) => r.id === 'rule-ka-rti-stale');
    expect(updatedRule.evaluation.verificationStatus).toBe(VERIFICATION_STATUS.VERIFIED);
    expect(store.getAuditHistory().some((a) => a.action === 'REVIEW_CONFIRM_VERIFIED')).toBe(true);

    // Direct check for malformed/incomplete record object
    const emptyEval = evaluateRecordAuthoritativeStatus(null, REF_DATE);
    expect(emptyEval.verificationStatus).toBe(VERIFICATION_STATUS.INCOMPLETE);
  });
});
