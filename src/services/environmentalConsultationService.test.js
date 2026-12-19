import { describe, it, expect, beforeEach } from 'vitest';
import {
  DATA_ORIGINS,
  REVIEW_QUEUE_STATUSES,
  VISIBILITY_LEVELS,
} from '../data/environmentalConsultationData.js';
import {
  addCaseMilestone,
  buildImpactCommentDraft,
  exportDownloadableChronology,
  getAuditHistory,
  getConsultationCopy,
  getHumanReviewQueue,
  getPlainLanguageSteps,
  getRoleChecklist,
  getVisibleCommunityObservations,
  lookupConsultationContext,
  processHumanReviewDecision,
  searchGlossary,
  submitCommunityObservation,
  submitHumanReviewItem,
  updateCommentResponseStatus,
} from './environmentalConsultationService.js';
import { resetConsultationStorageForTesting } from './environmentalConsultationStorage.js';

describe('environmentalConsultationService (#3812)', () => {
  beforeEach(() => {
    resetConsultationStorageForTesting();
  });

  it('models jurisdiction metadata explicitly and handles jurisdiction changes & unknown lookups', () => {
    const central = lookupConsultationContext({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      asOfDate: '2026-12-01',
    });
    expect(central.ok).toBe(true);
    expect(central.authority.level).toBe('central');
    expect(central.geography.state).toBe('Uttar Pradesh');
    expect(central.authoritativeDeadlineStatus).toBe('verified');
    expect(central.inferredLegalOutcome).toBeNull();
    expect(central.inferredEligibility).toBeNull();
    expect(central.inferredCompensationAmount).toBeNull();

    const odisha = lookupConsultationContext({
      jurisdictionCode: 'OD-SEIAA-OSPCB',
      impactDomain: 'biodiversity',
      asOfDate: '2026-12-01',
    });
    expect(odisha.ok).toBe(true);
    expect(odisha.authority.shortName).toBe('OD SEIAA / OSPCB');
    expect(odisha.citations.every((c) => c.impactDomain === 'biodiversity')).toBe(true);

    const missing = lookupConsultationContext({ jurisdictionCode: 'XX-UNKNOWN' });
    expect(missing.ok).toBe(false);
    expect(missing.errorCode).toBe('JURISDICTION_NOT_FOUND');

    const sensitiveQuery = lookupConsultationContext({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      query: 'password=secret123',
    });
    expect(sensitiveQuery.ok).toBe(false);
    expect(sensitiveQuery.errorCode).toBe('SENSITIVE_QUERY_BLOCKED');
  });

  it('detects stale sources, conflicting official notices, and incomplete/unavailable records without inferring', () => {
    const mh = lookupConsultationContext({
      jurisdictionCode: 'MH-SEIAA-MPCB',
      asOfDate: '2026-12-01',
    });
    expect(mh.ok).toBe(true);
    expect(mh.staleSources.length).toBeGreaterThan(0);
    expect(mh.conflicts.length).toBeGreaterThan(0);
    expect(mh.authoritativeDeadlineStatus).toBe('conflicting');

    const uk = lookupConsultationContext({
      jurisdictionCode: 'UK-UNVERIFIED-DRAFT',
      asOfDate: '2026-12-01',
    });
    expect(uk.ok).toBe(true);
    expect(uk.authoritativeDeadlineStatus).toBe('unavailable');
    expect(uk.unavailableFields).toContain('hearingDate');
    expect(uk.unavailableFields).toContain('commentDeadline');
    expect(uk.unavailableFields).toContain('compensationRuleSummary');
    expect(uk.citations[0].isIncomplete).toBe(true);
    expect(uk.inferredLegalOutcome).toBeNull();
  });

  it('keeps community observations private by default, detects duplicates, and blocks sensitive PII/credentials', () => {
    const sensitive = submitCommunityObservation({
      jurisdictionCode: 'UP-SEIAA-UPPCB',
      impactDomain: 'air',
      observationTitle: 'Dust near clinic',
      observationSummary: 'Call me at 9876543210 or Aadhaar 1234 5678 9012.',
      observedDate: '2026-11-28',
    });
    expect(sensitive.ok).toBe(false);
    expect(sensitive.errorCode).toBe('SENSITIVE_DATA_BLOCKED');

    const privateObs = submitCommunityObservation({
      jurisdictionCode: 'UP-SEIAA-UPPCB',
      impactDomain: 'air',
      citationId: 'cit-up-air-01',
      observationTitle: 'Heavy haul road dust during dry mornings',
      observationSummary: 'Crusher dust settles on mustard leaves within 300m of haul track.',
      observedDate: '2026-11-28',
      shareWithModeration: false,
    });
    expect(privateObs.ok).toBe(true);
    expect(privateObs.observation.dataOrigin).toBe(DATA_ORIGINS.COMMUNITY_OBSERVATION);
    expect(privateObs.observation.visibility).toBe(VISIBILITY_LEVELS.PRIVATE);

    // Public-only projection must hide private observations
    expect(
      getVisibleCommunityObservations({ jurisdictionCode: 'UP-SEIAA-UPPCB', includePrivate: false })
    ).toHaveLength(0);

    // Duplicate detection on matching report
    const duplicate = submitCommunityObservation({
      jurisdictionCode: 'UP-SEIAA-UPPCB',
      impactDomain: 'air',
      citationId: 'cit-up-air-01',
      observationTitle: 'Heavy haul road dust during dry mornings',
      observationSummary: 'Crusher dust settles on mustard leaves within 300m of haul track.',
      observedDate: '2026-11-28',
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.errorCode).toBe('DUPLICATE_OBSERVATION_DETECTED');
  });

  it('requires moderation approval before shared observations become publicly visible and enforces official URLs on corrections', () => {
    const sharedObs = submitCommunityObservation({
      jurisdictionCode: 'OD-SEIAA-OSPCB',
      impactDomain: 'biodiversity',
      observationTitle: 'Elephant corridor crossing near seasonal stream',
      observationSummary: 'Herd crossing marks observed on west ridge footpath after dusk.',
      observedDate: '2026-11-20',
      shareWithModeration: true,
    });
    expect(sharedObs.ok).toBe(true);
    expect(sharedObs.observation.visibility).toBe(VISIBILITY_LEVELS.PENDING_MODERATION);
    expect(
      getVisibleCommunityObservations({ jurisdictionCode: 'OD-SEIAA-OSPCB', includePrivate: false })
    ).toHaveLength(0);

    const queue = getHumanReviewQueue({ jurisdictionCode: 'OD-SEIAA-OSPCB' });
    const queuedObs = queue.find((item) => item.observationId === sharedObs.observation.id);
    expect(queuedObs).toBeTruthy();

    const unauthorized = processHumanReviewDecision({
      itemId: queuedObs.id,
      decision: REVIEW_QUEUE_STATUSES.APPROVED,
      reviewerRole: 'affected_resident',
      rationale: 'Looks valid',
    });
    expect(unauthorized.ok).toBe(false);
    expect(unauthorized.errorCode).toBe('UNAUTHORIZED_REVIEWER_ROLE');

    const approved = processHumanReviewDecision({
      itemId: queuedObs.id,
      decision: REVIEW_QUEUE_STATUSES.APPROVED,
      reviewerRole: 'moderator',
      rationale: 'Verified non-PII biodiversity observation with clear location context.',
    });
    expect(approved.ok).toBe(true);
    expect(
      getVisibleCommunityObservations({ jurisdictionCode: 'OD-SEIAA-OSPCB', includePrivate: false })
    ).toHaveLength(1);

    // Approving an official source conflict without a .gov.in/.nic.in URL must fail
    const badSourceApproval = processHumanReviewDecision({
      itemId: 'rev-eia-conflict-mh-01',
      decision: REVIEW_QUEUE_STATUSES.APPROVED,
      reviewerRole: 'admin',
      rationale: 'Confirming from blog post',
      officialSourceUrl: 'https://example-blog.com/notice',
    });
    expect(badSourceApproval.ok).toBe(false);
    expect(badSourceApproval.errorCode).toBe('OFFICIAL_SOURCE_URL_REQUIRED');

    const validSourceApproval = processHumanReviewDecision({
      itemId: 'rev-eia-conflict-mh-01',
      decision: REVIEW_QUEUE_STATUSES.APPROVED,
      reviewerRole: 'admin',
      rationale: 'Confirmed Corrigendum v2 date on MPCB portal.',
      officialSourceUrl: 'https://mpcb.gov.in/public-hearings/raigad-corrigendum-2026',
    });
    expect(validSourceApproval.ok).toBe(true);
  });

  it('builds citation-linked impact comments, tracks response status, and exports private+official chronology', () => {
    const missingCitation = buildImpactCommentDraft({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      impactDomain: 'water',
      citationId: '',
      commentTitle: 'Missing citation',
      commentBody: 'Should fail without official citation.',
    });
    expect(missingCitation.ok).toBe(false);
    expect(missingCitation.errorCode).toBe('CITATION_REQUIRED');

    const incompleteWarningDraft = buildImpactCommentDraft({
      jurisdictionCode: 'UK-UNVERIFIED-DRAFT',
      impactDomain: 'livelihood',
      citationId: 'cit-uk-incomplete-01',
      commentTitle: 'Missing slope annex',
      commentBody: 'The portal summary lacks page numbers and hearing date.',
    });
    expect(incompleteWarningDraft.ok).toBe(true);
    expect(incompleteWarningDraft.draft.citationIncompleteWarning).toContain('incomplete');

    const draftRes = buildImpactCommentDraft({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      impactDomain: 'water',
      citationId: 'cit-moef-water-01',
      commentTitle: 'Ash dyke seepage into Rihand feeder nallah',
      commentBody: 'Monsoon seepage exceeds the 15m toe-drain buffer claimed on page 118.',
      requestedMitigation: 'Independent quarterly piezometer monitoring.',
    });
    expect(draftRes.ok).toBe(true);
    expect(draftRes.draft.citationSnapshot.pageNumber).toBe(118);

    const trackRes = updateCommentResponseStatus({
      draftId: draftRes.draft.id,
      nextStatus: 'acknowledgement_logged',
      acknowledgementRef: 'PARIVESH-ACK-2026-88',
      responseDate: '2026-12-03',
    });
    expect(trackRes.ok).toBe(true);
    expect(trackRes.draft.responseStatus).toBe('acknowledgement_logged');
    expect(trackRes.draft.legalOutcomeInferred).toBeNull();

    const msRes = addCaseMilestone({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      title: 'Submitted written objection at Robertsganj desk',
      milestoneDate: '2026-12-03',
      notes: 'Kept stamped receipt copy in local folder.',
    });
    expect(msRes.ok).toBe(true);

    const exported = exportDownloadableChronology({
      jurisdictionCode: 'CENTRAL-MOEFCC-CAT-A',
      includePrivateMilestones: true,
    });
    expect(exported.ok).toBe(true);
    expect(exported.markdownText).toContain('[PRIVATE MILESTONE] Submitted written objection at Robertsganj desk');
    expect(exported.markdownText).toContain('official_verified');
    expect(exported.jsonText).toContain('"inferredLegalOutcome": null');
    expect(getAuditHistory().length).toBeGreaterThan(0);
  });

  it('prevents duplicate human review queue submissions and exposes multilingual guidance/glossary/checklists', () => {
    const first = submitHumanReviewItem({
      targetType: 'correction',
      jurisdictionCode: 'UP-SEIAA-UPPCB',
      summary: 'Executive summary Hindi translation missing Annex B dust table.',
    });
    expect(first.ok).toBe(true);

    const dup = submitHumanReviewItem({
      targetType: 'correction',
      jurisdictionCode: 'UP-SEIAA-UPPCB',
      summary: 'Executive summary Hindi translation missing Annex B dust table.',
    });
    expect(dup.ok).toBe(false);
    expect(dup.errorCode).toBe('DUPLICATE_REVIEW_ITEM');

    expect(getConsultationCopy('hi').title).toContain('पर्यावरण');
    expect(getConsultationCopy('bn').title).toContain('পরিবেশগত');
    expect(getConsultationCopy('ta').title).toContain('சுற்றுச்சூழல்');
    expect(getPlainLanguageSteps()).toHaveLength(5);
    expect(searchGlossary('corrigendum').length).toBe(1);
    expect(getRoleChecklist('panchayat_ward_rep').length).toBeGreaterThan(0);
  });
});
