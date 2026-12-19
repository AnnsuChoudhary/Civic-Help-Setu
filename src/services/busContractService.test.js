import { describe, it, expect } from 'vitest';
import {
  BUS_CONTRACT_RECORDS,
  INITIAL_OBSERVATION_FIXTURES,
  INITIAL_REVIEW_QUEUE_FIXTURES,
  PORTAL_REFERENCE_DATE_ISO,
} from '../data/busContractFixtures.js';
import { REVIEW_ITEM_TYPES, REVIEW_QUEUE_STATUSES } from '../data/busContractModels.js';
import {
  buildAnonymisedServiceGapSummary,
  buildPrintableCaseSummary,
  decideHumanReviewItem,
  detectProhibitedBusPortalData,
  evaluateObservationDuplicate,
  inspectContractProvenance,
  lookupJurisdictionSchedules,
  recordMissedTripObservation,
  submitHumanReviewItem,
} from './busContractService.js';

describe('busContractService (#3825)', () => {
  it('supports jurisdiction-aware lookup differences and explicit failed-lookup error states', () => {
    const delhiRes = lookupJurisdictionSchedules({ state: 'Delhi (NCT)' });
    expect(delhiRes.ok).toBe(true);
    expect(delhiRes.records.map((r) => r.routeCode)).toEqual(['DTC-534']);

    const blrRes = lookupJurisdictionSchedules({ city: 'Bengaluru' });
    expect(blrRes.ok).toBe(true);
    expect(blrRes.records.map((r) => r.routeCode)).toEqual(['BMTC-500D']);

    const failedRes = lookupJurisdictionSchedules({ simulateLookupFailure: true });
    expect(failedRes.ok).toBe(false);
    expect(failedRes.errorCode).toBe('LOOKUP_FAILED');
    expect(failedRes.records).toEqual([]);
    expect(failedRes.message).toMatch(/no missing contract terms have been guessed/i);

    const badCatalog = lookupJurisdictionSchedules({ records: null });
    expect(badCatalog.ok).toBe(false);
    expect(badCatalog.errorCode).toBe('INVALID_CATALOG');
  });

  it('visibly identifies amended notices, stale records (>180d), conflicting sources, and incomplete records', () => {
    const amended = inspectContractProvenance(
      BUS_CONTRACT_RECORDS.find((r) => r.id === 'blr-bmtc-500d'),
      PORTAL_REFERENCE_DATE_ISO
    );
    expect(amended.canShowOfficialRules).toBe(true);
    expect(amended.isAmended).toBe(true);
    expect(amended.badgeType).toBe('amended');

    const conflict = inspectContractProvenance(
      BUS_CONTRACT_RECORDS.find((r) => r.id === 'mum-best-a115'),
      PORTAL_REFERENCE_DATE_ISO
    );
    expect(conflict.hasConflict).toBe(true);
    expect(conflict.badgeType).toBe('conflict');

    const stale = inspectContractProvenance(
      BUS_CONTRACT_RECORDS.find((r) => r.id === 'chn-mtc-21g'),
      PORTAL_REFERENCE_DATE_ISO
    );
    expect(stale.isStale).toBe(true);
    expect(stale.daysSinceVerification).toBeGreaterThan(180);
    expect(stale.badgeType).toBe('stale');

    const incomplete = inspectContractProvenance(
      BUS_CONTRACT_RECORDS.find((r) => r.id === 'unlisted-tier2-route'),
      PORTAL_REFERENCE_DATE_ISO
    );
    expect(incomplete.isIncomplete).toBe(true);
    expect(incomplete.canShowOfficialRules).toBe(false);
    expect(incomplete.badgeType).toBe('unverified');
  });

  it('detects exact and near-window (±15 min) duplicate observations and corroborates without duplicating', () => {
    const contract = BUS_CONTRACT_RECORDS.find((r) => r.id === 'delhi-dtc-534');
    const nearWindowDup = evaluateObservationDuplicate(
      {
        contractId: 'delhi-dtc-534',
        stopNameOrCluster: 'AIIMS Gate 1 Stop (Southbound)',
        observedDate: '2026-12-16',
        scheduledWindowTime: '08:50', // within 15 min of 08:40 seed
        categoryId: 'missed_scheduled_departure',
      },
      INITIAL_OBSERVATION_FIXTURES
    );
    expect(nearWindowDup.isDuplicate).toBe(true);
    expect(nearWindowDup.matchType).toBe('NEAR_WINDOW_DUPLICATE');

    const warnRes = recordMissedTripObservation({
      input: {
        contractId: 'delhi-dtc-534',
        stopNameOrCluster: 'AIIMS Gate 1 Stop (Southbound)',
        observedDate: '2026-12-16',
        scheduledWindowTime: '08:50',
        actualWaitMinutes: 30,
        categoryId: 'missed_scheduled_departure',
      },
      contract,
      existingObservations: INITIAL_OBSERVATION_FIXTURES,
      resolutionMode: 'warn',
      nowIso: '2026-12-19T10:00:00.000Z',
    });
    expect(warnRes.ok).toBe(false);
    expect(warnRes.outcome).toBe('duplicate_warning');

    const corroborateRes = recordMissedTripObservation({
      input: {
        contractId: 'delhi-dtc-534',
        stopNameOrCluster: 'AIIMS Gate 1 Stop (Southbound)',
        observedDate: '2026-12-16',
        scheduledWindowTime: '08:50',
        actualWaitMinutes: 30,
        categoryId: 'missed_scheduled_departure',
      },
      contract,
      existingObservations: INITIAL_OBSERVATION_FIXTURES,
      resolutionMode: 'corroborate',
      nowIso: '2026-12-19T10:05:00.000Z',
    });
    expect(corroborateRes.ok).toBe(true);
    expect(corroborateRes.outcome).toBe('corroborated');
    expect(corroborateRes.observations).toHaveLength(INITIAL_OBSERVATION_FIXTURES.length);
    expect(corroborateRes.observations.find((o) => o.id === 'obs-seed-delhi-01').corroborationCount).toBe(4);
    expect(corroborateRes.auditEvent.action).toBe('OBSERVATION_CORROBORATED');
  });

  it('rejects credentials and sensitive personal identifiers in observations and notes', () => {
    const scan = detectProhibitedBusPortalData({
      note: 'Call 9876543210 or use password=secret123 and Aadhaar 1234 5678 9012',
    });
    expect(scan.hasProhibited).toBe(true);
    expect(scan.hasCredential).toBe(true);

    const obsAttempt = recordMissedTripObservation({
      input: {
        contractId: 'delhi-dtc-534',
        stopNameOrCluster: 'AIIMS Stop',
        observedDate: '2026-12-19',
        scheduledWindowTime: '09:00',
        actualWaitMinutes: 20,
        categoryId: 'missed_scheduled_departure',
        note: 'Email me at rider@example.com or bearer eyJhbGciOiJIUzI1NiJ9.payload',
      },
      contract: BUS_CONTRACT_RECORDS[0],
      existingObservations: [],
    });
    expect(obsAttempt.ok).toBe(false);
    expect(obsAttempt.outcome).toBe('validation_error');
  });

  it('supports human review queue for corrections, conflicts, extracted clauses, and sensitive submissions with RBAC and supersession audit', () => {
    const citizenActor = { id: 'c1', role: 'citizen' };
    const adminActor = { id: 'a1', role: 'admin' };

    const queued = submitHumanReviewItem({
      input: {
        itemType: REVIEW_ITEM_TYPES.EXTRACTED_CLAUSE,
        contractId: 'chn-mtc-21g',
        routeCode: 'MTC-21G',
        title: 'Re-verified MTC peak dispatch frequency',
        summary: 'Verified against MTC published timetable portal.',
        officialSourceUrl: 'https://mtcbus.tn.gov.in/Home/routes',
        sourcePublishedAt: '2026-12-10',
        effectiveFrom: '2026-12-12',
        extractedClauseText: 'Morning peak departures on 21G run every 14 minutes between 07:00 and 10:00.',
      },
      existingQueue: INITIAL_REVIEW_QUEUE_FIXTURES,
      actor: citizenActor,
      nowIso: '2026-12-19T11:00:00.000Z',
    });
    expect(queued.ok).toBe(true);

    const deniedDecision = decideHumanReviewItem({
      itemId: queued.item.id,
      decision: 'approve',
      reviewerNotes: 'Looks good',
      queue: queued.queue,
      contracts: BUS_CONTRACT_RECORDS,
      actor: citizenActor,
    });
    expect(deniedDecision.ok).toBe(false);

    const approvedDecision = decideHumanReviewItem({
      itemId: queued.item.id,
      decision: 'approve',
      reviewerNotes: 'Checked against official MTC circular dated 2026-12-10.',
      queue: queued.queue,
      contracts: BUS_CONTRACT_RECORDS,
      actor: adminActor,
      nowIso: '2026-12-19T12:00:00.000Z',
    });
    expect(approvedDecision.ok).toBe(true);
    expect(approvedDecision.queue.find((q) => q.id === queued.item.id).status).toBe(
      REVIEW_QUEUE_STATUSES.APPROVED_PUBLISHED
    );
    const updatedMtc = approvedDecision.contracts.find((c) => c.id === 'chn-mtc-21g');
    expect(updatedMtc.officialSource.verifiedAt).toBe('2026-12-19');
    expect(updatedMtc.officialSource.supersessionHistory).toHaveLength(1);
    expect(approvedDecision.auditEvent.action).toBe('HUMAN_REVIEW_APPROVE');
  });

  it('builds anonymised service-gap summaries and printable dossiers without personal data', () => {
    const summary = buildAnonymisedServiceGapSummary();
    expect(summary.anonymised).toBe(true);
    expect(summary.containsPersonalData).toBe(false);
    expect(summary.routeSummaries.length).toBeGreaterThanOrEqual(2);

    const printable = buildPrintableCaseSummary({
      contract: BUS_CONTRACT_RECORDS[0],
      observations: INITIAL_OBSERVATION_FIXTURES,
      checklistState: { 'chk-dated-source': true },
      privateNotes: 'Observed 08:40 bus missing.',
    });
    expect(printable.plainText).toContain('OFFICIAL PUBLISHED RECORD (DATED SOURCE)');
    expect(printable.plainText).toContain('CITIZEN OBSERVATIONS (PRELIMINARY & SEPARATE FROM OFFICIAL RECORDS)');
    expect(printable.plainText).toContain('Not stated in verified public source — never inferred');
  });
});
