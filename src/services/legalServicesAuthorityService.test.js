import { describe, it, expect } from 'vitest';
import {
  ELIGIBILITY_ASSESSMENT_STATUS,
  EFFECTIVE_LIFECYCLE_STATUS,
  OBSERVATION_VISIBILITY,
  REVIEW_QUEUE_STATUS,
  REVIEW_QUEUE_TYPE,
  SOURCE_RECORD_KIND,
  VERIFICATION_STATUS,
} from '../data/legalServicesAuthorityData.js';
import {
  LegalServicesAuthorityStore,
  assessLegalAidEligibility,
  evaluateRecordAuthoritativeStatus,
  queryOfficialDirectory,
  queryOfficialRules,
  validateNoCredentialsOrSensitivePII,
} from './legalServicesAuthorityService.js';

const REF_DATE = '2026-12-19T12:00:00+05:30';

describe('legalServicesAuthorityService (#3810)', () => {
  it('models authority, geography, service category, effective period, and official URLs explicitly', () => {
    const rules = queryOfficialRules({ state: 'Delhi', includeNational: true, referenceDate: REF_DATE });
    expect(rules.length).toBeGreaterThanOrEqual(2);
    for (const rule of rules) {
      expect(rule.recordKind).toBe(SOURCE_RECORD_KIND.OFFICIAL_RECORD);
      expect(rule.authority.name).toBeTruthy();
      expect(rule.authority.authorityType).toBeTruthy();
      expect(rule.geography.jurisdictionLevel).toBeTruthy();
      expect(rule.serviceCategory).toBeTruthy();
      expect(rule.effectivePeriod.publicationDate).toBeTruthy();
      expect(rule.effectivePeriod.effectiveFrom).toBeTruthy();
      expect(rule.effectivePeriod.lastVerifiedAt).toBeTruthy();
      expect(rule.evaluation.safeOfficialUrl).toMatch(/^https:\/\//);
    }

    const dir = queryOfficialDirectory({ state: 'Maharashtra', includeNational: false, referenceDate: REF_DATE });
    expect(dir.some((d) => d.authority.authorityType === 'DLSA')).toBe(true);
    expect(dir.some((d) => d.authority.authorityType === 'TLSC')).toBe(true);
  });

  it('handles jurisdiction changes cleanly across states, districts, and unpopulated states', () => {
    const delhiOnly = queryOfficialRules({ state: 'Delhi', includeNational: false, referenceDate: REF_DATE });
    expect(delhiOnly.length).toBe(1);
    expect(delhiOnly[0].geography.state).toBe('Delhi');

    const mhOnly = queryOfficialRules({ state: 'Maharashtra', includeNational: false, referenceDate: REF_DATE });
    expect(mhOnly.length).toBe(1);
    expect(mhOnly[0].geography.state).toBe('Maharashtra');

    const sikkimOnly = queryOfficialRules({ state: 'Sikkim', includeNational: false, referenceDate: REF_DATE });
    expect(sikkimOnly).toEqual([]);

    const sikkimEligibility = assessLegalAidEligibility({
      state: 'Sikkim',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 120000,
      referenceDate: REF_DATE,
    });
    expect(sikkimEligibility.status).toBe(
      ELIGIBILITY_ASSESSMENT_STATUS.UNKNOWN_NO_AUTHORITATIVE_SOURCE
    );
    expect(sikkimEligibility.eligible).toBeNull();
    expect(sikkimEligibility.appliedIncomeCeilingDisplay).toContain('UNKNOWN');
  });

  it('never infers eligibility when sources are stale, conflicting, incomplete, historical, or future-effective', () => {
    // Stale source (Karnataka last verified 2026-04-10 vs 2026-12-19)
    const kaResult = assessLegalAidEligibility({
      state: 'Karnataka',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 100000,
      referenceDate: REF_DATE,
    });
    expect(kaResult.status).toBe(ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_STALE_SOURCE);
    expect(kaResult.eligible).toBeNull();

    // Conflicting source (Uttar Pradesh)
    const upResult = assessLegalAidEligibility({
      state: 'Uttar Pradesh',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 90000,
      referenceDate: REF_DATE,
    });
    expect(upResult.status).toBe(ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_CONFLICTING_SOURCES);
    expect(upResult.eligible).toBeNull();
    expect(upResult.appliedIncomeCeilingDisplay).toContain('CONFLICTING');

    // Incomplete record (Bihar)
    const brResult = assessLegalAidEligibility({
      state: 'Bihar',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 50000,
      referenceDate: REF_DATE,
    });
    expect(brResult.status).toBe(ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_INCOMPLETE_RECORD);
    expect(brResult.eligible).toBeNull();

    // Future-effective rule (West Bengal effective 2027-04-01)
    const wbResult = assessLegalAidEligibility({
      state: 'West Bengal',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 250000,
      referenceDate: REF_DATE,
    });
    expect(wbResult.status).toBe(ELIGIBILITY_ASSESSMENT_STATUS.CANNOT_INFER_FUTURE_EFFECTIVE);
    expect(wbResult.eligible).toBeNull();

    // Historical / superseded rule excluded from default query, included when requested
    const tnCurrentOnly = queryOfficialRules({
      state: 'Tamil Nadu',
      includeNational: false,
      includeHistorical: false,
      referenceDate: REF_DATE,
    });
    expect(tnCurrentOnly.length).toBe(1);
    expect(tnCurrentOnly[0].evaluation.effectiveLifecycleStatus).toBe(
      EFFECTIVE_LIFECYCLE_STATUS.CURRENT
    );

    const tnWithHistory = queryOfficialRules({
      state: 'Tamil Nadu',
      includeNational: false,
      includeHistorical: true,
      referenceDate: REF_DATE,
    });
    expect(tnWithHistory.length).toBe(2);
    expect(
      tnWithHistory.some(
        (r) => r.evaluation.effectiveLifecycleStatus === EFFECTIVE_LIFECYCLE_STATUS.SUPERSEDED
      )
    ).toBe(true);
  });

  it('evaluates authoritative current statutory-exempt and verified state-ceiling matches accurately', () => {
    const exemptRes = assessLegalAidEligibility({
      state: 'Bihar',
      statutoryCategoryCode: 'WOMEN_AND_CHILDREN',
      referenceDate: REF_DATE,
    });
    expect(exemptRes.status).toBe(
      ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_MATCH_STATUTORY_EXEMPT
    );
    expect(exemptRes.eligible).toBe(true);
    expect(exemptRes.officialSourceUrl).toBe('https://nalsa.gov.in/');

    const delhiEligible = assessLegalAidEligibility({
      state: 'Delhi',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 240000,
      referenceDate: REF_DATE,
    });
    expect(delhiEligible.status).toBe(
      ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_MATCH_INCOME_WITHIN_CEILING
    );
    expect(delhiEligible.eligible).toBe(true);
    expect(delhiEligible.appliedIncomeCeilingInr).toBe(300000);

    const delhiAbove = assessLegalAidEligibility({
      state: 'Delhi',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: 550000,
      referenceDate: REF_DATE,
    });
    expect(delhiAbove.status).toBe(
      ELIGIBILITY_ASSESSMENT_STATUS.AUTHORITATIVE_INCOME_ABOVE_CEILING
    );
    expect(delhiAbove.eligible).toBe(false);

    const missingIncome = assessLegalAidEligibility({
      state: 'Delhi',
      statutoryCategoryCode: 'INCOME_BELOW_STATE_CEILING',
      annualIncomeInr: null,
      referenceDate: REF_DATE,
    });
    expect(missingIncome.status).toBe(
      ELIGIBILITY_ASSESSMENT_STATUS.UNAVAILABLE_INCOME_OR_JURISDICTION
    );
    expect(missingIncome.eligible).toBeNull();
  });

  it('rejects javascript:/credential URLs and detects incomplete directory records', () => {
    const evalBadUrl = evaluateRecordAuthoritativeStatus(
      {
        recordKind: SOURCE_RECORD_KIND.OFFICIAL_RECORD,
        authority: { name: 'Test DLSA', authorityType: 'DLSA' },
        geography: { jurisdictionLevel: 'district', state: 'Delhi' },
        effectivePeriod: { effectiveFrom: '2026-01-01', lastVerifiedAt: '2026-12-10' },
        source: { officialUrl: 'javascript:alert(1)' },
        verificationStatus: VERIFICATION_STATUS.VERIFIED,
      },
      REF_DATE
    );
    expect(evalBadUrl.safeOfficialUrl).toBe('');
    expect(evalBadUrl.verificationStatus).toBe(VERIFICATION_STATUS.INCOMPLETE);
    expect(evalBadUrl.missingFields).toContain('officialUrl');
    expect(evalBadUrl.isAuthoritativeCurrent).toBe(false);
  });

  it('strictly separates official records from private-by-default community observations and enforces moderation', () => {
    const store = new LegalServicesAuthorityStore();

    const created = store.submitCommunityObservation({
      targetId: 'dir-dl-central-dlsa',
      state: 'Delhi',
      district: 'Central Delhi',
      title: 'Token counter opens at 10:15',
      notes: 'Queue moves faster before noon.',
      actorId: 'citizen-a',
    });
    expect(created.ok).toBe(true);
    expect(created.observation.visibility).toBe(OBSERVATION_VISIBILITY.PRIVATE);
    expect(created.observation.recordKind).toBe(SOURCE_RECORD_KIND.COMMUNITY_OBSERVATION);

    // Other viewers cannot see citizen-a's private observation
    const otherView = store.getCommunityObservations({ viewerActorId: 'citizen-b' });
    expect(otherView.some((o) => o.id === created.observation.id)).toBe(false);

    // Official queries never include community observations
    const officialDir = store.getOfficialDirectory({ referenceDate: REF_DATE });
    expect(officialDir.some((d) => d.id === created.observation.id)).toBe(false);

    // Moderating a private unshared observation is blocked
    const modPrivateAttempt = store.moderateCommunityObservation({
      observationId: created.observation.id,
      decision: 'APPROVE',
      rationale: 'Looks fine',
      actorRole: 'moderator',
      actorId: 'mod-1',
    });
    expect(modPrivateAttempt.ok).toBe(false);

    // Creator explicitly shares -> pending moderation -> non-moderator blocked -> moderator approves
    const shared = store.shareObservationForModeration(created.observation.id, 'citizen-a');
    expect(shared.ok).toBe(true);
    expect(shared.observation.visibility).toBe(OBSERVATION_VISIBILITY.SHARED_PENDING_MODERATION);

    const citizenModAttempt = store.moderateCommunityObservation({
      observationId: created.observation.id,
      decision: 'APPROVE',
      rationale: 'Self-approve',
      actorRole: 'citizen',
      actorId: 'citizen-a',
    });
    expect(citizenModAttempt.ok).toBe(false);

    const modApprove = store.moderateCommunityObservation({
      observationId: created.observation.id,
      decision: 'APPROVE',
      rationale: 'Factual, non-PII accessibility note.',
      actorRole: 'moderator',
      actorId: 'mod-1',
    });
    expect(modApprove.ok).toBe(true);
    expect(modApprove.observation.visibility).toBe(OBSERVATION_VISIBILITY.MODERATED_PUBLIC);

    const otherViewAfter = store.getCommunityObservations({ viewerActorId: 'citizen-b' });
    expect(otherViewAfter.some((o) => o.id === created.observation.id)).toBe(true);
  });

  it('handles duplicate review reports, role-gated resolution, and immutable audit history', () => {
    const store = new LegalServicesAuthorityStore();

    const first = store.submitReviewQueueItem({
      targetId: 'dir-mh-pune-dlsa',
      targetKind: 'DIRECTORY_ENTRY',
      reportType: REVIEW_QUEUE_TYPE.CORRECTION,
      summary: 'Front office shifted to ground floor annex.',
      evidenceUrl: 'https://legalservices.maharashtra.gov.in/',
      actorId: 'citizen-1',
    });
    expect(first.ok).toBe(true);
    expect(first.duplicateDetected).toBe(false);

    // Submitting identical pending report merges as duplicate
    const duplicate = store.submitReviewQueueItem({
      targetId: 'dir-mh-pune-dlsa',
      targetKind: 'DIRECTORY_ENTRY',
      reportType: REVIEW_QUEUE_TYPE.CORRECTION,
      summary: 'Front office shifted to ground floor annex.',
      actorId: 'citizen-2',
    });
    expect(duplicate.ok).toBe(true);
    expect(duplicate.duplicateDetected).toBe(true);
    expect(duplicate.item.id).toBe(first.item.id);
    expect(duplicate.item.duplicateCount).toBe(2);

    // Non-reviewer cannot resolve
    const unauthResolve = store.resolveReviewQueueItem({
      itemId: first.item.id,
      status: REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT,
      resolutionNotes: 'Trying without role',
      actorRole: 'citizen',
      actorId: 'citizen-1',
    });
    expect(unauthResolve.ok).toBe(false);

    // Reviewer resolves conflict -> updates target directory entry & logs audit entry
    const resolved = store.resolveReviewQueueItem({
      itemId: first.item.id,
      status: REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT,
      resolutionNotes: 'Annex location differs from district portal.',
      actorRole: 'reviewer',
      actorId: 'rev-1',
    });
    expect(resolved.ok).toBe(true);
    expect(resolved.item.status).toBe(REVIEW_QUEUE_STATUS.RESOLVED_CONFLICT);

    const updatedDir = store
      .getOfficialDirectory({ state: 'Maharashtra', includeNational: false, referenceDate: REF_DATE })
      .find((d) => d.id === 'dir-mh-pune-dlsa');
    expect(updatedDir.evaluation.verificationStatus).toBe(VERIFICATION_STATUS.CONFLICTING);

    const audit = store.getAuditHistory({ limit: 10 });
    expect(audit.some((a) => a.action === 'REVIEW_DUPLICATE_REPORT_LINKED')).toBe(true);
    expect(audit.some((a) => a.action === 'REVIEW_RESOLVED_CONFLICT')).toBe(true);
  });

  it('rejects credentials and sensitive PII across milestones, observations, and review reports', () => {
    expect(validateNoCredentialsOrSensitivePII('Aadhaar 4321 8765 9901').safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII('PAN ABCDE1234F').safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII('otp=123456').safe).toBe(false);
    expect(validateNoCredentialsOrSensitivePII('test@example.org').safe).toBe(false);

    const store = new LegalServicesAuthorityStore();
    const badMilestone = store.addCaseMilestone({
      caseTitle: 'Bail Aid',
      milestoneType: 'application_submitted',
      milestoneDate: '2026-12-15',
      notes: 'My Aadhaar is 4321 8765 9901 and phone 9876543210',
      actorId: 'citizen-1',
    });
    expect(badMilestone.ok).toBe(false);
    expect(badMilestone.error).toContain('Aadhaar');

    const badObs = store.submitCommunityObservation({
      targetId: 'dir-dl-central-dlsa',
      title: 'Contact',
      notes: 'Email clerk@example.com for token',
      actorId: 'citizen-1',
    });
    expect(badObs.ok).toBe(false);
    expect(badObs.error).toContain('Email');

    const badReview = store.submitReviewQueueItem({
      targetId: 'dir-dl-central-dlsa',
      summary: 'Use password=secret to open portal',
      actorId: 'citizen-1',
    });
    expect(badReview.ok).toBe(false);
  });

  it('builds private case milestones and exports downloadable JSON & Markdown chronologies', () => {
    const store = new LegalServicesAuthorityStore();
    const m1 = store.addCaseMilestone({
      caseTitle: 'Labour Wage Aid',
      authorityType: 'DLSA',
      state: 'Delhi',
      district: 'Central Delhi',
      milestoneType: 'application_submitted',
      milestoneDate: '2026-12-10',
      maskedReferenceId: 'LSAMS-XX12',
      notes: 'Submitted at Tis Hazari Front Office',
      actorId: 'citizen-1',
    });
    const m2 = store.addCaseMilestone({
      caseTitle: 'Labour Wage Aid',
      authorityType: 'DLSA',
      state: 'Delhi',
      district: 'Central Delhi',
      milestoneType: 'panel_advocate_assigned',
      milestoneDate: '2026-12-14',
      maskedReferenceId: 'LSAMS-XX12',
      notes: 'Counsel allotment letter noted',
      actorId: 'citizen-1',
    });
    expect(m1.ok && m2.ok).toBe(true);

    const chronology = store.buildCaseChronology({
      state: 'Delhi',
      actorId: 'citizen-1',
      referenceDate: REF_DATE,
    });
    expect(chronology.privacyClassification).toBe('PRIVATE_CITIZEN_CHRONOLOGY');
    expect(chronology.events.length).toBe(2);
    expect(chronology.events[0].date).toBe('2026-12-10');
    expect(chronology.events[1].date).toBe('2026-12-14');

    const json = store.exportChronologyJson(chronology);
    expect(JSON.parse(json).milestoneCount).toBe(2);

    const md = store.exportChronologyMarkdown(chronology);
    expect(md).toContain('# Free Legal Aid Private Case Chronology');
    expect(md).toContain('LSAMS-XX12');
    expect(md).toContain('https://dslsa.org/');
  });
});
