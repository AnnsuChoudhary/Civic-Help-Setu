import { describe, expect, it } from 'vitest';
import { FARE_RECORD_STATUSES, REVIEW_STATUSES } from '../data/fareRevisionContract.js';
import {
  FARE_REVISION_DUPLICATE_FIXTURES,
  FARE_REVISION_RECORDS,
  PASSENGER_CHECKLIST_ITEMS,
} from '../data/fareRevisionRecords.js';
import {
  applyHumanReviewDecision,
  buildPrintableCaseSummary,
  buildSupersessionTimeline,
  compareFareSlabs,
  detectDuplicateFareRecords,
  detectSensitiveOrCredentialInput,
  evaluateConcessionRules,
  evaluateFareRecordHealth,
  lookupFareRevisions,
  validateMismatchSubmission,
} from './fareRevisionExplainerService.js';

const NOW_MS = Date.parse('2026-12-19T00:00:00.000Z');

describe('fareRevisionExplainerService (#3824)', () => {
  it('differentiates jurisdictions and filters by state, mode, category, and passenger group', () => {
    const delhiResult = lookupFareRevisions({ state: 'Delhi', mode: 'metro' }, FARE_REVISION_RECORDS, NOW_MS);
    expect(delhiResult.ok).toBe(true);
    expect(delhiResult.records).toHaveLength(1);
    expect(delhiResult.records[0].id).toBe('delhi-dmrc-metro-fare-2026');

    const karnatakaResult = lookupFareRevisions(
      { state: 'Karnataka', passengerGroup: 'women_pink' },
      FARE_REVISION_RECORDS,
      NOW_MS
    );
    expect(karnatakaResult.ok).toBe(true);
    expect(karnatakaResult.records).toHaveLength(1);
    expect(karnatakaResult.records[0].authority.shortCode).toBe('BMTC');
  });

  it('handles amended notices and preserves chronological supersession history', () => {
    const dmrc = FARE_REVISION_RECORDS.find((r) => r.id === 'delhi-dmrc-metro-fare-2026');
    const health = evaluateFareRecordHealth(dmrc, NOW_MS);
    expect(health.effectiveStatus).toBe(FARE_RECORD_STATUSES.AMENDED);
    expect(health.canRelyOnAmounts).toBe(true);
    expect(health.pendingClauseCount).toBe(1);

    const timeline = buildSupersessionTimeline(dmrc);
    expect(timeline.map((item) => item.noticeNumber)).toEqual([
      'DMRC/OP-TRF/2024/02',
      'DMRC/OP-TRF/2026/14',
      'DMRC/OP-TRF/2026/14-REV',
    ]);
    expect(timeline[0].status).toBe(FARE_RECORD_STATUSES.SUPERSEDED);
    expect(timeline[2].changeType).toBe('corrigendum');
  });

  it('detects and deduplicates duplicate fare revision records deterministically', () => {
    const deduped = detectDuplicateFareRecords(FARE_REVISION_DUPLICATE_FIXTURES);
    expect(deduped.canonicalRecords).toHaveLength(FARE_REVISION_RECORDS.length);
    expect(deduped.duplicateIds).toEqual(['karnataka-bmtc-bus-fare-2026-mirror']);

    const lookup = lookupFareRevisions(
      { state: 'Karnataka' },
      FARE_REVISION_DUPLICATE_FIXTURES,
      NOW_MS
    );
    expect(lookup.records).toHaveLength(1);
    expect(lookup.duplicateCount).toBe(1);
  });

  it('visibly flags stale (>180 days), conflicting, and unverified records without inventing amounts', () => {
    const staleRec = FARE_REVISION_RECORDS.find((r) => r.id === 'tamil-nadu-mtc-chennai-stale');
    const staleHealth = evaluateFareRecordHealth(staleRec, NOW_MS);
    expect(staleHealth.effectiveStatus).toBe(FARE_RECORD_STATUSES.STALE);
    expect(staleHealth.isStale).toBe(true);
    expect(staleHealth.canRelyOnAmounts).toBe(false);

    const conflictRec = FARE_REVISION_RECORDS.find((r) => r.id === 'maharashtra-best-mumbai-zone-conflict');
    const conflictSlabs = compareFareSlabs(conflictRec, NOW_MS);
    const conflictSlab = conflictSlabs.find((s) => s.slabId === 'best-z2-ac-conflict');
    expect(conflictSlab.deltaInr).toBeNull();
    expect(conflictSlab.isUnverifiedOrMissing).toBe(true);
    expect(conflictSlab.reliabilityLabel).toMatch(/Conflicting/i);

    const unverifiedRec = FARE_REVISION_RECORDS.find((r) => r.id === 'uttar-pradesh-lucknow-metro-unverified');
    const unverifiedSlabs = compareFareSlabs(unverifiedRec, NOW_MS);
    expect(unverifiedSlabs[0].previousFareInr).toBeNull();
    expect(unverifiedSlabs[0].revisedFareInr).toBeNull();
    expect(unverifiedSlabs[0].deltaInr).toBeNull();
    const unverifiedConcessions = evaluateConcessionRules(unverifiedRec, 'all', NOW_MS);
    expect(unverifiedConcessions[0].isComplete).toBe(false);
    expect(unverifiedConcessions[0].displayStatus).toBe(FARE_RECORD_STATUSES.UNVERIFIED);
  });

  it('handles failed lookups and missing jurisdiction coverage gaps safely', () => {
    const failed = lookupFareRevisions({}, null, NOW_MS);
    expect(failed.ok).toBe(false);
    expect(failed.errorCode).toBe('LOOKUP_UNAVAILABLE');
    expect(failed.lookupState).toBe('error');

    const blockedQuery = lookupFareRevisions({ query: 'Aadhaar 1234 5678 9012' }, FARE_REVISION_RECORDS, NOW_MS);
    expect(blockedQuery.ok).toBe(false);
    expect(blockedQuery.errorCode).toBe('SENSITIVE_QUERY_BLOCKED');

    const emptyGap = lookupFareRevisions({ state: 'Goa' }, FARE_REVISION_RECORDS, NOW_MS);
    expect(emptyGap.ok).toBe(true);
    expect(emptyGap.records).toEqual([]);
    expect(emptyGap.lookupState).toBe('empty_coverage_gap');
  });

  it('blocks PII and credentials across mismatch submissions and notes', () => {
    expect(detectSensitiveOrCredentialInput('password=mysecret123').detected).toBe(true);
    expect(detectSensitiveOrCredentialInput('pass no: DMRC99887766').detected).toBe(true);
    expect(detectSensitiveOrCredentialInput('Aadhaar 5544 3322 1100').detected).toBe(true);
    expect(detectSensitiveOrCredentialInput('Stage 3 ETIM ticket showed Rs 20 instead of Rs 17').detected).toBe(false);

    const badSubmission = validateMismatchSubmission(
      {
        observationKind: 'fare_overcharge_mismatch',
        recordId: 'karnataka-bmtc-bus-fare-2026',
        state: 'Karnataka',
        routeOrZoneLabel: 'Route 500D Stage 3',
        observedDetail: 'Conductor charged Rs 20; call me at 9876543210 or otp=459012',
      },
      FARE_REVISION_RECORDS,
      '2026-12-19'
    );
    expect(badSubmission.valid).toBe(false);
    expect(badSubmission.containsSensitiveSignal).toBe(true);
  });

  it('records human review decisions with immutable audit history and never auto-publishes', () => {
    const submission = {
      id: 'sub-101',
      observationKind: 'conflict_flag',
      reviewStatus: REVIEW_STATUSES.PENDING_REVIEW,
      status: REVIEW_STATUSES.PENDING_REVIEW,
      auditHistory: [],
    };
    const reviewed = applyHumanReviewDecision(submission, REVIEW_STATUSES.APPROVED, {
      reviewerRole: 'admin',
      reviewerNote: 'Verified official corrigendum PDF; queued for dataset release.',
      targetType: 'conflict',
      nowIso: '2026-12-19T08:00:00.000Z',
    });
    expect(reviewed.reviewStatus).toBe(REVIEW_STATUSES.APPROVED);
    expect(reviewed.publishedToOfficialCatalog).toBe(false);
    expect(reviewed.auditHistory).toHaveLength(1);
    expect(reviewed.auditHistory[0]).toMatchObject({
      targetType: 'conflict',
      fromStatus: REVIEW_STATUSES.PENDING_REVIEW,
      toStatus: REVIEW_STATUSES.APPROVED,
      actorRole: 'admin',
    });
  });

  it('builds privacy-minimised printable case summaries without leaking sensitive notes', () => {
    const dmrc = FARE_REVISION_RECORDS.find((r) => r.id === 'delhi-dmrc-metro-fare-2026');
    const summary = buildPrintableCaseSummary({
      record: dmrc,
      health: evaluateFareRecordHealth(dmrc, NOW_MS),
      slabs: compareFareSlabs(dmrc, NOW_MS),
      concessions: evaluateConcessionRules(dmrc, 'all', NOW_MS),
      checklistCompleted: { verify_effective_date: true },
      checklistItems: PASSENGER_CHECKLIST_ITEMS,
      privateNotes: 'My phone 9876543210 on Yellow Line',
      generatedDate: '2026-12-19',
    });

    expect(summary.plainText).toContain('DMRC/OP-TRF/2026/14-REV');
    expect(summary.plainText).not.toContain('9876543210');
    expect(summary.plainText).toContain('REDACTED FROM SUMMARY');
    expect(summary.checkedCount).toBe(1);
  });
});
