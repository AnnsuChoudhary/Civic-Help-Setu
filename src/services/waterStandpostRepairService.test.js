import { describe, it, expect } from 'vitest';
import {
  UNVERIFIED_AUTHORITY_ID,
  VERIFIED_WATER_STANDPOST_AUTHORITIES,
} from '../data/waterStandpostAuthorities.js';
import {
  buildAuthoritySubmissionSummary,
  correctStandpostReport,
  createStandpostReport,
  detectProhibitedData,
  evaluateAuthorityVerification,
  filterStandpostReports,
  recordAuthorityAcknowledgement,
  recordRepairVisit,
  recordResidentConfirmation,
  resolveAuthorityForReport,
  summarizeStandpostReports,
  validateStandpostReportInput,
} from './waterStandpostRepairService.js';

const NOW = new Date('2026-12-18T10:00:00.000Z');

function validInput(overrides = {}) {
  return {
    jurisdictionId: 'delhi-djb',
    wardOrLocality: 'Ward 78, Karol Bagh',
    publicLandmark: 'Outside Govt Primary School Gate, Main Market Road',
    assetCode: 'SP-108',
    assetType: 'public_standpost',
    issueType: 'broken_tap',
    accessibilityBarrier: 'none',
    observedAt: '2026-12-18T08:30:00.000Z',
    observationNotes: 'Tap spindle snapped off; no water flow.',
    ...overrides,
  };
}

describe('waterStandpostRepairService (#3604)', () => {
  it('validates and creates a no-login standpost repair report with official provenance', () => {
    const report = createStandpostReport(validInput(), { now: NOW, trackingCode: 'WSP-2026-TEST01' });

    expect(report.trackingCode).toBe('WSP-2026-TEST01');
    expect(report.noLogin).toBe(true);
    expect(report.collectsHouseholdConsumption).toBe(false);
    expect(report.stage).toBe('submitted');
    expect(report.authoritySnapshot.officialSourceUrl).toBe('https://delhijalboard.delhi.gov.in/water-supply-citizen-charter');
    expect(report.authoritySnapshot.lastVerified).toBe('2026-03-01');
    expect(report.history).toHaveLength(1);
  });

  it('rejects household consumption fields and consumption text', () => {
    const withKey = validateStandpostReportInput(validInput({ householdConsumption: '1200 litres' }), NOW);
    expect(withKey.valid).toBe(false);
    expect(withKey.fieldErrors.form).toMatch(/Household consumption/i);

    const withKNo = validateStandpostReportInput(
      validInput({ observationNotes: 'Our K-No 1234567890 meter reading is 450 kilolitres' }),
      NOW
    );
    expect(withKNo.valid).toBe(false);
    expect(withKNo.fieldErrors.observationNotes).toMatch(/household consumption/i);

    const detected = detectProhibitedData('Monthly water bill and household usage 500 litres per day');
    expect(detected.hasProhibited).toBe(true);
    expect(detected.consumptionMatches.length).toBeGreaterThan(0);
  });

  it('rejects personal identity data and residential flat/house numbers', () => {
    const phoneCheck = validateStandpostReportInput(
      validInput({ observationNotes: 'Call 9876543210 for details' }),
      NOW
    );
    expect(phoneCheck.valid).toBe(false);
    expect(phoneCheck.fieldErrors.observationNotes).toMatch(/personal data/i);

    const houseCheck = validateStandpostReportInput(
      validInput({ publicLandmark: 'Opposite Flat No 402, Green Park' }),
      NOW
    );
    expect(houseCheck.valid).toBe(false);
    expect(houseCheck.fieldErrors.publicLandmark).toMatch(/personal data/i);
  });

  it('requires accessibility barrier when reporting an inaccessible water point', () => {
    const missingBarrier = validateStandpostReportInput(
      validInput({ issueType: 'inaccessible_point', accessibilityBarrier: 'none' }),
      NOW
    );
    expect(missingBarrier.valid).toBe(false);
    expect(missingBarrier.fieldErrors.accessibilityBarrier).toMatch(/accessibility barrier/i);

    const validBarrier = validateStandpostReportInput(
      validInput({ issueType: 'inaccessible_point', accessibilityBarrier: 'missing_ramp_step' }),
      NOW
    );
    expect(validBarrier.valid).toBe(true);
  });

  it('rejects future-dated observations and missing required fields', () => {
    const res = validateStandpostReportInput(
      validInput({ wardOrLocality: '', observedAt: '2027-01-01T00:00:00.000Z' }),
      NOW
    );
    expect(res.valid).toBe(false);
    expect(res.fieldErrors.wardOrLocality).toBeTruthy();
    expect(res.fieldErrors.observedAt).toMatch(/future/i);
  });

  it('labels unverified municipalities as unverified and never fabricates deadlines or fees', () => {
    const auth = resolveAuthorityForReport(UNVERIFIED_AUTHORITY_ID, 'Nagpur Municipal Area');
    expect(auth.verificationStatus).toBe('unverified');
    expect(auth.channels).toEqual([]);
    expect(auth.repairDeadlineDisclosure).toMatch(/Unknown \/ unverified/i);
    expect(auth.feeDisclosure).toMatch(/Unknown \/ unverified/i);

    const report = createStandpostReport(
      validInput({ jurisdictionId: UNVERIFIED_AUTHORITY_ID, customJurisdiction: 'Nagpur Municipal Area' }),
      { now: NOW }
    );
    expect(report.authoritySnapshot.verificationStatus).toBe('unverified');
    expect(report.authoritySnapshot.officialSourceUrl).toBe('');

    const summary = buildAuthoritySubmissionSummary(report, auth);
    expect(summary).toContain('Unverified / Unknown municipal source');
    expect(summary).toContain('No personal identity or household consumption data collected');
  });

  it('evaluates authority verification freshness accurately', () => {
    const djb = VERIFIED_WATER_STANDPOST_AUTHORITIES[0];
    const staleCheck = evaluateAuthorityVerification(djb, NOW);
    expect(staleCheck.status).toBe('needs_reverification');
    expect(staleCheck.needsReverification).toBe(true);

    const freshCheck = evaluateAuthorityVerification(djb, new Date('2026-03-15T00:00:00Z'));
    expect(freshCheck.status).toBe('verified');
    expect(freshCheck.needsReverification).toBe(false);
  });

  it('tracks acknowledgement, repair visit, resident confirmation, reopening, and correction', () => {
    const initial = createStandpostReport(validInput(), { now: NOW, trackingCode: 'WSP-2026-LIFE1' });

    const corrected = correctStandpostReport(
      initial,
      { publicLandmark: 'Near Municipal Park North Gate', issueType: 'leaking_standpost' },
      NOW
    );
    expect(corrected.publicLandmark).toBe('Near Municipal Park North Gate');
    expect(corrected.issueType).toBe('leaking_standpost');
    expect(corrected.correctedAt).toBeTruthy();

    const acked = recordAuthorityAcknowledgement(
      corrected,
      { docketReference: 'DJB-2026-8812', channelUsed: '1916 Helpline', acknowledgedAt: '2026-12-18T09:00:00.000Z' },
      NOW
    );
    expect(acked.stage).toBe('acknowledged');
    expect(acked.milestones.acknowledged.docketReference).toBe('DJB-2026-8812');

    const visited = recordRepairVisit(
      acked,
      { visitOutcome: 'repaired', visitedAt: '2026-12-18T09:30:00.000Z', crewNotes: 'Replaced brass spindle.' },
      NOW
    );
    expect(visited.stage).toBe('repair_visit');

    const reopened = recordResidentConfirmation(
      visited,
      { outcome: 'still_broken', confirmedAt: '2026-12-18T09:45:00.000Z', note: 'Slow drip remains.' },
      NOW
    );
    expect(reopened.stage).toBe('reopened');

    const confirmed = recordResidentConfirmation(
      reopened,
      { outcome: 'confirmed_working', confirmedAt: '2026-12-18T09:55:00.000Z', note: 'Tap closed cleanly.' },
      NOW
    );
    expect(confirmed.stage).toBe('resident_confirmed');
    expect(confirmed.history.length).toBe(6);
  });

  it('filters and summarizes reports accurately', () => {
    const r1 = createStandpostReport(validInput({ issueType: 'broken_tap' }), { now: NOW, trackingCode: 'WSP-2026-AAA1' });
    const r2 = recordResidentConfirmation(
      createStandpostReport(validInput({ jurisdictionId: 'bengaluru-bwssb', issueType: 'leaking_standpost' }), {
        now: NOW,
        trackingCode: 'WSP-2026-BBB2',
      }),
      { outcome: 'confirmed_working', confirmedAt: '2026-12-18T09:50:00.000Z' },
      NOW
    );

    expect(filterStandpostReports([r1, r2], { query: 'BBB2' })).toHaveLength(1);
    expect(filterStandpostReports([r1, r2], { issueType: 'broken_tap' })).toHaveLength(1);
    expect(filterStandpostReports([r1, r2], { stage: 'resident_confirmed' })).toHaveLength(1);

    const metrics = summarizeStandpostReports([r1, r2]);
    expect(metrics.total).toBe(2);
    expect(metrics.openCount).toBe(1);
    expect(metrics.confirmedCount).toBe(1);
  });
});
