import { describe, expect, it } from 'vitest';
import {
  BASELINE_CORRIDOR_RECORDS,
  FEATURE_STATUSES,
  SAFETY_DISCLOSURE_STATES,
  SEGMENT_STATUSES,
} from './catalog.js';
import {
  addCommunityObservation,
  addRepairCommitment,
  addVerifiedObservation,
  assessSafetyEvidenceDisclosure,
  buildRedactedExportSummary,
  detectSegmentConflicts,
  filterAndSearchRecords,
  linkDuplicateObservation,
  summarizeAccessibleFeatures,
  supersedeSegmentRecord,
  transitionSegmentStatus,
} from './model.js';
import {
  CONFLICTING_RECORDS,
  STALE_SOURCE_RECORD,
  UNASSESSED_GAP_WITHOUT_EVIDENCE,
} from './fixtures.js';

describe('5232 Footpath Continuity Model & Acceptance Rules', () => {
  it('never classifies route gaps as safe or unsafe when verified evidence is absent or stale', () => {
    const noEvidence = assessSafetyEvidenceDisclosure(UNASSESSED_GAP_WITHOUT_EVIDENCE, '2026-12-28');
    expect(noEvidence.canDescribeSafety).toBe(false);
    expect(noEvidence.state).toBe(SAFETY_DISCLOSURE_STATES.UNASSESSED_EVIDENCE_REQUIRED);
    expect(noEvidence.badgeLabel).toContain('Not Classified Safe/Unsafe');

    const staleDisclosure = assessSafetyEvidenceDisclosure(STALE_SOURCE_RECORD, '2026-12-28');
    expect(staleDisclosure.canDescribeSafety).toBe(false);
    expect(staleDisclosure.state).toBe(SAFETY_DISCLOSURE_STATES.UNASSESSED_EVIDENCE_REQUIRED);

    const communityOnlyRec = BASELINE_CORRIDOR_RECORDS.find((r) => r.stableId === 'FGC-MH-BMC-2026-003');
    const communityDisclosure = assessSafetyEvidenceDisclosure(communityOnlyRec, '2026-12-28');
    expect(communityDisclosure.canDescribeSafety).toBe(false);
  });

  it('records and summarizes individual accessible features separately', () => {
    const crossing = BASELINE_CORRIDOR_RECORDS.find((r) => r.stableId === 'FGC-KA-DULT-2026-002');
    const summary = summarizeAccessibleFeatures(crossing);
    expect(summary.totalFeatures).toBe(5);
    expect(summary.presentVerifiedCount).toBe(1);
    expect(summary.damagedOrPartialCount).toBe(1);
    expect(summary.missingCount).toBe(2);
    expect(summary.unverifiedCount).toBe(1);
  });

  it('separates verified official observations from community observations and enforces role permissions', () => {
    const target = BASELINE_CORRIDOR_RECORDS[0];

    const denied = addVerifiedObservation(
      target,
      { summary: 'Attempted official verify by citizen', date: '2026-12-24' },
      { actorRole: 'citizen' }
    );
    expect(denied.ok).toBe(false);
    expect(denied.statusCode).toBe(403);

    const allowed = addVerifiedObservation(
      target,
      {
        summary: 'Ward engineering re-verified continuous ramp.',
        date: '2026-12-24',
        featureKey: 'lightingAndObstructionFree',
        featureStatus: FEATURE_STATUSES.PRESENT_VERIFIED,
      },
      { actorRole: 'inspector' }
    );
    expect(allowed.ok).toBe(true);
    expect(allowed.record.verifiedObservations.length).toBe(target.verifiedObservations.length + 1);

    const comm = addCommunityObservation(target, {
      featureKey: 'clearWidthAdequacy',
      reportedFeatureStatus: FEATURE_STATUSES.DAMAGED_OR_PARTIAL,
      summary: 'Construction debris blocking 100ft road corner ramp',
      reporterCoords: { lat: 12.9784123, lng: 77.6387999 },
    });
    expect(comm.ok).toBe(true);
    expect(comm.observation.reporterLocationProtected).toBe(true);
    expect(comm.observation.rawReporterLocationStripped).toBe(true);
    expect(comm.observation.publicDisplayCoords.lat).not.toBe(12.9784123);
  });

  it('links duplicate reports cleanly while blocking self-links, circular chains, and cross-jurisdiction links', () => {
    const baseRecords = [...BASELINE_CORRIDOR_RECORDS];

    // Add a third community report to KA segment
    const added = addCommunityObservation(baseRecords[0], {
      id: 'CO-KA-103',
      summary: 'Another scooter obstruction at the exact same ramp corner',
    });
    const withThird = baseRecords.map((r, i) => (i === 0 ? added.record : r));

    const selfLink = linkDuplicateObservation(withThird, {
      primaryObsId: 'CO-KA-101',
      duplicateObsId: 'CO-KA-101',
    });
    expect(selfLink.ok).toBe(false);

    const crossJur = linkDuplicateObservation(withThird, {
      primaryObsId: 'CO-KA-101',
      duplicateObsId: 'CO-MH-201',
    });
    expect(crossJur.ok).toBe(false);

    const linked = linkDuplicateObservation(withThird, {
      primaryObsId: 'CO-KA-101',
      duplicateObsId: 'CO-KA-103',
      reason: 'Same corner ramp blockage',
    });
    expect(linked.ok).toBe(true);
    expect(linked.records[0].relationships.linkedDuplicates).toContain('CO-KA-103');

    // Circular link attempt: CO-KA-103 -> CO-KA-101 already exists, so trying to link CO-KA-101 as duplicate of CO-KA-103 must fail!
    const cycle = linkDuplicateObservation(linked.records, {
      primaryObsId: 'CO-KA-103',
      duplicateObsId: 'CO-KA-101',
    });
    expect(cycle.ok).toBe(false);
    expect(cycle.error).toContain('Circular');
  });

  it('supports accessibility filters, plain-language synonym search, combined filters, sorting, and match reasons', () => {
    const rampPresent = filterAndSearchRecords(
      BASELINE_CORRIDOR_RECORDS,
      { requiredFeatures: ['curbRampAtEnds'], featureStatusFilter: 'present_verified' },
      '2026-12-28'
    );
    expect(rampPresent.some((r) => r.stableId === 'FGC-KA-BBMP-2026-001')).toBe(true);
    expect(rampPresent.some((r) => r.stableId === 'FGC-MH-BMC-2026-003')).toBe(false);

    const gapCrossing = filterAndSearchRecords(
      BASELINE_CORRIDOR_RECORDS,
      { requiredFeatures: ['tactileWarningBlocks'], featureStatusFilter: 'gap_or_missing' },
      '2026-12-28'
    );
    expect(gapCrossing.map((r) => r.stableId)).toEqual(['FGC-KA-DULT-2026-002']);
    expect(gapCrossing[0].matchReasons.some((m) => m.includes('accessibility feature filter'))).toBe(true);

    const synonymHits = filterAndSearchRecords(
      BASELINE_CORRIDOR_RECORDS,
      { query: 'dropped kerb', jurisdiction: 'KA', sortBy: 'continuity_gaps_first' },
      '2026-12-28'
    );
    expect(synonymHits.length).toBe(2);
    expect(synonymHits[0].continuityState).toBe('severed_gap');
    expect(synonymHits[0].matchReasons.some((m) => m.includes('Matched search terms'))).toBe(true);
  });

  it('detects stale, conflicting, overdue-repair, and unsubstantiated safety-claim anomalies', () => {
    const conflicts = detectSegmentConflicts(
      [...CONFLICTING_RECORDS, STALE_SOURCE_RECORD, UNASSESSED_GAP_WITHOUT_EVIDENCE],
      '2026-12-28'
    );
    const types = conflicts.map((c) => c.type);
    expect(types).toContain('SPAN_CONTINUITY_CONTRADICTION');
    expect(types).toContain('COMMUNITY_VS_VERIFIED_CONFLICT');
    expect(types).toContain('OVERDUE_REPAIR_COMMITMENT');
    expect(types).toContain('STALE_PUBLISHED_RECORD');
    expect(types).toContain('UNSUBSTANTIATED_SAFETY_CLAIM');
  });

  it('preserves version history on status transitions, repair commitments, and superseding records', () => {
    const seg = BASELINE_CORRIDOR_RECORDS[0];
    const rc = addRepairCommitment(
      seg,
      { title: 'Install tactile strip', targetCompletionDate: '2027-02-01' },
      { actorRole: 'inspector' }
    );
    expect(rc.ok).toBe(true);

    const trans = transitionSegmentStatus(
      rc.record,
      SEGMENT_STATUSES.RESOLVED,
      { reason: 'Post-repair inspection passed', actorRole: 'inspector', actorId: 'staff-1' },
      '2026-12-28T10:00:00.000Z'
    );
    expect(trans.ok).toBe(true);
    expect(trans.record.status).toBe(SEGMENT_STATUSES.RESOLVED);

    const sup = supersedeSegmentRecord(
      [trans.record],
      trans.record.stableId,
      { title: 'Updated Corridor Segment S1' },
      { reason: 'New ward tender notice', actorRole: 'inspector' }
    );
    expect(sup.ok).toBe(true);
    expect(sup.archivedOld.status).toBe(SEGMENT_STATUSES.ARCHIVED);
    expect(sup.archivedOld.relationships.supersededById).toBe(sup.successor.stableId);
    expect(sup.successor.relationships.supersedesId).toBe(trans.record.stableId);

    const exp = buildRedactedExportSummary(sup.successor, {
      localChecklistIds: ['strip-gps-and-faces'],
      reminders: [{ targetDate: '2027-01-15', note: 'Follow up' }],
    });
    expect(exp.ok).toBe(true);
    expect(exp.text).toContain('not a government portal');
    expect(exp.text).toContain('USER-ENTERED LOCAL REMINDERS');
  });
});
