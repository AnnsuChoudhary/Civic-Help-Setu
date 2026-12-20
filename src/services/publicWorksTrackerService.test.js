import { describe, it, expect } from 'vitest';
import {
  DEFAULT_REFERENCE_DATE,
  OBSERVATION_CONDITIONS,
  REVIEW_DECISIONS,
  REVIEW_TYPES,
  TENDER_STATUSES,
} from '../data/publicWorksTrackerData.js';
import {
  analyzeRecordCompletenessAndConflicts,
  applyAmendedNotice,
  buildPrintableCaseSummary,
  createInitialTrackerState,
  detectDuplicateWorks,
  detectSensitiveOrCredentialInput,
  getContextualGlossary,
  listPublicWorks,
  lookupPublicWorkById,
  resolveHumanReviewItem,
  submitCitizenObservation,
  submitHumanReviewRequest,
} from './publicWorksTrackerService.js';

describe('publicWorksTrackerService (#3827)', () => {
  it('handles jurisdiction differences and non-comparable cluster spend rules', () => {
    const kaWorks = listPublicWorks({ jurisdiction: 'IN-KA', referenceDate: DEFAULT_REFERENCE_DATE });
    expect(kaWorks.length).toBe(2);
    expect(kaWorks[0].jurisdictionProfile.portalName).toContain('KPPP');
    expect(kaWorks[0].health.spendAnalysis.comparable).toBe(true);

    const mhWorks = listPublicWorks({ jurisdiction: 'IN-MH', referenceDate: DEFAULT_REFERENCE_DATE });
    expect(mhWorks.length).toBe(1);
    expect(mhWorks[0].jurisdictionProfile.portalName).toContain('Mahatenders');
    expect(mhWorks[0].health.spendAnalysis.comparable).toBe(false);
    expect(mhWorks[0].health.spendAnalysis.utilizationPercent).toBeNull();
    expect(mhWorks[0].health.conflicts.length).toBeGreaterThan(0);
  });

  it('never invents missing deadlines or statuses and flags stale records', () => {
    const res = lookupPublicWorkById('PW-UP-LKO-2026-309', { referenceDate: '2026-12-19' });
    expect(res.ok).toBe(true);
    expect(res.record.workOrderRef).toBeNull();
    expect(res.record.effectiveDates.expectedCompletionDate).toBeNull();
    expect(res.record.health.isStale).toBe(true);
    expect(res.record.health.missingFields).toContain('workOrderRef');
    expect(res.record.health.missingFields).toContain('effectiveDates.expectedCompletionDate');
    expect(
      res.record.health.nonInferenceNotices.some((n) => n.includes('do not assume overdue status'))
    ).toBe(true);
  });

  it('detects duplicate records sharing tender or work-order references', () => {
    const dupMap = detectDuplicateWorks();
    expect(dupMap.get('PW-DL-MCD-2026-412')).toContain('PW-DL-MCD-2026-412-DUP');
    expect(dupMap.get('PW-DL-MCD-2026-412-DUP')).toContain('PW-DL-MCD-2026-412');

    const res = lookupPublicWorkById('PW-DL-MCD-2026-412');
    expect(res.ok).toBe(true);
    expect(res.record.health.duplicateProjectIds).toContain('PW-DL-MCD-2026-412-DUP');
    expect(
      res.record.health.nonInferenceNotices.some((n) => n.includes('do not double-count'))
    ).toBe(true);
  });

  it('returns explicit structured errors for failed lookups and outages', () => {
    const invalid = lookupPublicWorkById('x');
    expect(invalid.ok).toBe(false);
    expect(invalid.errorCode).toBe('INVALID_IDENTIFIER');

    const missing = lookupPublicWorkById('PW-NONE-9999');
    expect(missing.ok).toBe(false);
    expect(missing.errorCode).toBe('RECORD_NOT_FOUND');

    const outage = lookupPublicWorkById('PW-KA-BLR-2026-101', { simulateFailure: true });
    expect(outage.ok).toBe(false);
    expect(outage.errorCode).toBe('LOOKUP_UNAVAILABLE');

    expect(() => listPublicWorks({ simulateFailure: true })).toThrow(/unavailable/i);
    expect(analyzeRecordCompletenessAndConflicts(null).hasWarnings).toBe(true);
  });

  it('preserves supersession history when applying an amended notice', () => {
    const state = createInitialTrackerState();
    const updated = applyAmendedNotice(state, {
      projectId: 'PW-KA-BLR-2026-101',
      title: 'Corrigendum-2: Kerb Ramp Drainage Notch',
      sourceUrl: 'https://eproc.karnataka.gov.in/corrigendum/BBMP-W150-C2',
      publicationDate: '2026-12-01',
      verificationDate: '2026-12-05',
      summary: 'Added storm inlet notches at 8 kerb ramps and extended completion to 2027-02-15.',
      changedFields: ['expectedCompletionDate', 'kerbRampDrainage'],
      updatedExpectedCompletionDate: '2027-02-15',
      actorRole: 'maintainer',
    });

    const project = updated.records.find((r) => r.projectId === 'PW-KA-BLR-2026-101');
    expect(project.status.tenderStatus).toBe(TENDER_STATUSES.AMENDED);
    expect(project.effectiveDates.expectedCompletionDate).toBe('2027-02-15');
    expect(project.supersessionHistory.length).toBe(3);
    expect(project.supersessionHistory[1].status).toBe('superseded');
    expect(project.supersessionHistory[2].status).toBe('active');
    expect(updated.auditHistory[0].actionType).toBe('official_amendment_recorded');

    expect(() =>
      applyAmendedNotice(state, {
        projectId: 'PW-KA-BLR-2026-101',
        title: 'Bad Role',
        sourceUrl: 'https://eproc.karnataka.gov.in/c3',
        publicationDate: '2026-12-02',
        summary: 'Attempted unauthorized amendment.',
        actorRole: 'citizen',
      })
    ).toThrow(/Unauthorized/i);
  });

  it('separates citizen observations, blocks credentials/PII, and quarantines sensitive claims', () => {
    const state = createInitialTrackerState();

    // Hard block credentials / PII
    expect(detectSensitiveOrCredentialInput('password=mysecret123').blocked).toBe(true);
    expect(detectSensitiveOrCredentialInput('Call 9876543210 or test@example.com').blocked).toBe(true);
    expect(detectSensitiveOrCredentialInput('Aadhaar 1234 5678 9012').blocked).toBe(true);

    expect(() =>
      submitCitizenObservation(state, {
        projectId: 'PW-KA-BLR-2026-101',
        observedDate: '2026-12-10',
        condition: OBSERVATION_CONDITIONS[0],
        corridorNote: 'Contact me at citizen@example.com near Junction A',
      })
    ).toThrow(/email address/i);

    // Sensitive allegation routed to human redaction review quarantine
    const quarantinedRes = submitCitizenObservation(state, {
      projectId: 'PW-KA-BLR-2026-101',
      observedDate: '2026-12-10',
      condition: 'quality_concern_visible',
      corridorNote: 'Work stopped near House No. 14 and resident alleged bribe demand.',
    });
    expect(quarantinedRes.quarantined).toBe(true);
    expect(quarantinedRes.observation.reviewStatus).toBe('pending_human_review');
    expect(quarantinedRes.nextState.reviewQueue[0].reviewType).toBe(REVIEW_TYPES.SENSITIVE_SUBMISSION);

    // Clean observation stays separate from official records
    const cleanRes = submitCitizenObservation(quarantinedRes.nextState, {
      projectId: 'PW-KA-BLR-2026-101',
      observedDate: '2026-12-11',
      condition: 'work_active_matches_board',
      corridorNote: 'Tactile pavers delivered on east footpath stretch; barricade tape in place.',
    });
    expect(cleanRes.quarantined).toBe(false);
    expect(cleanRes.observation.recordOrigin).toBe('citizen_observation');
    expect(cleanRes.observation.uncertaintyLabel).toContain('Unverified');
  });

  it('enforces human review for corrections, conflicts, extracted clauses, and sensitive submissions with audit history', () => {
    let state = createInitialTrackerState();

    // 1. Fail-closed role check
    expect(() =>
      resolveHumanReviewItem(state, {
        reviewId: 'rev-seed-ka-clause',
        decision: REVIEW_DECISIONS.APPROVED,
        reviewerRole: 'citizen',
        rationale: 'Trying to approve without permission.',
      })
    ).toThrow(/authorized reviewer role/i);

    // 2. Approve extracted clause
    const clauseRes = resolveHumanReviewItem(state, {
      reviewId: 'rev-seed-ka-clause',
      decision: REVIEW_DECISIONS.APPROVED,
      reviewerRole: 'civic_reviewer',
      rationale: 'Verified 8 crossing count against BBMP Sheet 3 annexure.',
    });
    state = clauseRes.nextState;
    const kaProj = state.records.find((r) => r.projectId === 'PW-KA-BLR-2026-101');
    expect(
      kaProj.extractedClauses.find((c) => c.clauseId === 'cl-ka-101-ramp').verificationStatus
    ).toBe('verified_clause');

    // 3. Submit & resolve a correction with dated source URL
    const corrReq = submitHumanReviewRequest(state, {
      projectId: 'PW-UP-LKO-2026-309',
      reviewType: REVIEW_TYPES.CORRECTION,
      title: 'Add published UP PWD Work Order PDF link',
      summary: 'Found dated work order on Lucknow Municipal works register.',
      proposedSourceUrl: 'https://lmc.up.nic.in/works/WO-2026-309',
    });
    state = corrReq.nextState;
    const corrResolved = resolveHumanReviewItem(state, {
      reviewId: corrReq.reviewItem.reviewId,
      decision: REVIEW_DECISIONS.APPROVED,
      reviewerRole: 'auditor',
      rationale: 'Confirmed official municipal domain URL and matching tender reference.',
    });
    state = corrResolved.nextState;
    expect(state.auditHistory[0].actionType).toBe('review_approved');

    // 4. Quarantine and redact sensitive submission
    const sens = submitCitizenObservation(state, {
      projectId: 'PW-KA-BLR-2026-101',
      observedDate: '2026-12-12',
      condition: 'safety_barrier_missing',
      corridorNote: 'Open trench near Flat No. 2B without reflective cones.',
    });
    state = sens.nextState;
    const sensReviewId = state.reviewQueue.find(
      (r) => r.targetObservationId === sens.observation.observationId
    ).reviewId;
    const redacted = resolveHumanReviewItem(state, {
      reviewId: sensReviewId,
      decision: REVIEW_DECISIONS.REDACTED_AND_APPROVED,
      reviewerRole: 'maintainer',
      rationale: 'Removed house/flat number to protect resident privacy.',
      redactedNote: 'Open trench on east corridor segment without reflective cones.',
    });
    state = redacted.nextState;
    const updatedObs = state.observations.find(
      (o) => o.observationId === sens.observation.observationId
    );
    expect(updatedObs.corridorNote).toBe(
      'Open trench on east corridor segment without reflective cones.'
    );
    expect(updatedObs.reviewStatus).toBe('approved');
  });

  it('builds contextual glossary and neutral printable case summary excluding private notes', () => {
    const step2Terms = getContextualGlossary('step2');
    expect(step2Terms.some((t) => t.termId === 'corrigendum')).toBe(true);

    const state = createInitialTrackerState();
    const lookup = lookupPublicWorkById('PW-KA-BLR-2026-101', { records: state.records });
    const summary = buildPrintableCaseSummary({
      record: lookup.record,
      health: lookup.record.health,
      observations: state.observations,
      reviewItems: state.reviewQueue,
      auditHistory: state.auditHistory,
      checklistProgress: { 'chk-display-board': true },
    });

    expect(summary.textSummary).toContain('OFFICIAL RECORD & PROVENANCE');
    expect(summary.textSummary).toContain('SUPERSESSION / AMENDMENT HISTORY');
    expect(summary.textSummary).toContain('CITIZEN OBSERVATIONS (USER-SUBMITTED');
    expect(summary.textSummary).toContain('Private evidence notes are intentionally excluded');
  });
});
