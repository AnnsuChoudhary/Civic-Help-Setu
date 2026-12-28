import { describe, expect, it } from 'vitest';
import { DEFAULT_AS_OF_DATE, DEMO_WARD_RECORDS } from './catalog.js';
import {
  buildPrintableSummary,
  daysBetweenIso,
  evaluateRecordFreshness,
  filterWardRecords,
  findAuthoritiesAndMeasures,
  groupRecurringIssues,
  summarizeWardHealth,
} from './engine.js';
import { FRESHNESS_STATUSES, RECORD_CLASSES } from './schema.js';

describe('engine freshness and status evaluation', () => {
  it('computes UTC day differences accurately', () => {
    expect(daysBetweenIso('2026-12-20', '2026-12-27')).toBe(7);
    expect(daysBetweenIso('2026-12-27', '2026-12-20')).toBe(-7);
    expect(daysBetweenIso('invalid', '2026-12-27')).toBeNull();
  });

  it('flags verified, effective-later, stale, revoked, superseded, conflicting, incomplete, and unavailable states', () => {
    const byId = Object.fromEntries(DEMO_WARD_RECORDS.map((r) => [r.id, r]));

    expect(evaluateRecordFreshness(byId['demo-dl-w14-inspection-01'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.VERIFIED);
    expect(evaluateRecordFreshness(byId['demo-dl-caqm-future'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.EFFECTIVE_LATER);
    expect(evaluateRecordFreshness(byId['demo-ka-w09-stale'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.STALE);
    expect(evaluateRecordFreshness(byId['demo-dl-revoked-grap'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.REVOKED);
    expect(evaluateRecordFreshness(byId['demo-dl-w14-notice-v1'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.SUPERSEDED);
    expect(evaluateRecordFreshness(byId['demo-mh-gw-conflict-a'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.CONFLICTING);
    expect(evaluateRecordFreshness(byId['demo-other-incomplete'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.INCOMPLETE);
    expect(evaluateRecordFreshness(byId['demo-tn-w22-unavailable'], DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.UNAVAILABLE);
    expect(evaluateRecordFreshness(null, DEFAULT_AS_OF_DATE).status)
      .toBe(FRESHNESS_STATUSES.UNAVAILABLE);
  });

  it('turns verified records stale when the freshness check date moves forward', () => {
    const inspection = DEMO_WARD_RECORDS.find((r) => r.id === 'demo-dl-w14-inspection-01');
    expect(evaluateRecordFreshness(inspection, '2027-04-01').status).toBe(FRESHNESS_STATUSES.STALE);
  });
});

describe('filtering, separation, and authority routing', () => {
  it('filters records by state, recordClass, freshness, and text query', () => {
    const citizenOnly = filterWardRecords(
      DEMO_WARD_RECORDS,
      { state: 'DL', recordClass: RECORD_CLASSES.CITIZEN_REPORT },
      DEFAULT_AS_OF_DATE,
    );
    expect(citizenOnly).toHaveLength(2);
    expect(citizenOnly.every((item) => item.record.recordClass === RECORD_CLASSES.CITIZEN_REPORT)).toBe(true);

    const noMatches = filterWardRecords(
      DEMO_WARD_RECORDS,
      { query: 'nonexistent-corridor-xyz' },
      DEFAULT_AS_OF_DATE,
    );
    expect(noMatches).toHaveLength(0);
  });

  it('keeps official counts and unverified citizen reports strictly separate in health summary and recurring clusters', () => {
    const health = summarizeWardHealth(DEMO_WARD_RECORDS, DEFAULT_AS_OF_DATE);
    expect(health.officialCount).toBeGreaterThan(0);
    expect(health.citizenReportCount).toBe(3);
    expect(health.officialCount + health.citizenReportCount).toBe(health.total);

    const groups = groupRecurringIssues(DEMO_WARD_RECORDS, DEFAULT_AS_OF_DATE);
    const ringRoad = groups.find((g) => g.corridorKey === 'dl-w14-ring-corridor');
    expect(ringRoad).toBeTruthy();
    expect(ringRoad.unverifiedCitizenReportCount).toBe(2);
    expect(ringRoad.isRecurringCitizenPattern).toBe(true);
    expect(ringRoad.officialFindingDeclared).toBe(false);
    expect(ringRoad.officialInspectionCount).toBe(1);
    expect(ringRoad.correctiveActionCount).toBe(1);
    expect(ringRoad.patternNote).toContain('NOT an official violation finding');

    const conflictGroup = groups.find((g) => g.corridorKey === 'mh-gw-station-road');
    expect(conflictGroup.hasConflictingOfficialRecords).toBe(true);
    expect(conflictGroup.unverifiedCitizenReportCount).toBe(1);
  });

  it('returns state-specific authorities and explicit national fallback for unlisted jurisdictions', () => {
    const dl = findAuthoritiesAndMeasures({
      stateId: 'DL',
      departmentRole: 'pollution_control',
      issueType: 'excavation_demolition_dust',
      asOfDate: DEFAULT_AS_OF_DATE,
    });
    expect(dl.usedFallback).toBe(false);
    expect(dl.authorities.some((a) => a.id === 'dl-dpcc')).toBe(true);
    expect(dl.measures.some((m) => m.id === 'dl-grap-stage-checks')).toBe(true);

    const other = findAuthoritiesAndMeasures({
      stateId: 'OTHER',
      departmentRole: 'all',
      issueType: 'uncovered_stockpile',
      asOfDate: DEFAULT_AS_OF_DATE,
    });
    expect(other.usedFallback).toBe(true);
    expect(other.authorities.some((a) => a.id === 'other-cpcb')).toBe(true);
    expect(other.authorities.some((a) => a.id === 'other-cpgrams')).toBe(true);
  });

  it('generates a redacted, non-official printable summary', () => {
    const text = buildPrintableSummary({
      records: DEMO_WARD_RECORDS,
      localNotes: [
        {
          observedDate: '2026-12-27',
          wardLabel: 'Ward 14',
          corridorLabel: 'Sample Road',
          issueType: 'uncovered_stockpile',
          maskedRefCode: '*********4821',
          summary: 'Contact 9876543210 truck MH12AB1234',
        },
      ],
      asOfDate: DEFAULT_AS_OF_DATE,
      stateFilter: 'DL',
    });
    expect(text).toContain('NOT A GOVERNMENT FILING OR OFFICIAL FINDING');
    expect(text).toContain('*********4821');
    expect(text).not.toContain('9876543210');
    expect(text).not.toContain('MH12AB1234');
  });
});
