import { describe, expect, it } from 'vitest';
import {
  DEFAULT_AS_OF_DATE,
  ILLUSTRATIVE_ITI_RECORDS,
  INITIAL_DEMO_REPORTS,
} from './catalog.js';
import {
  buildComparisonMatrix,
  buildPrintableReportSummary,
  computeEquipmentRatio,
  computeSanctionedSeats,
  detectDuplicateReport,
  evaluateFreshness,
  filterItiRecords,
  getEffectiveStatus,
  resolveAuthoritiesForState,
  summarizeDataHealth,
} from './engine.js';

describe('ITI trade affiliation engine', () => {
  it('evaluates freshness and flags records older than 180 days as stale', () => {
    const fresh = evaluateFreshness('2026-11-18', DEFAULT_AS_OF_DATE);
    expect(fresh.valid).toBe(true);
    expect(fresh.isStale).toBe(false);
    expect(fresh.ageDays).toBe(39);

    const stale = evaluateFreshness('2025-11-10', DEFAULT_AS_OF_DATE);
    expect(stale.valid).toBe(true);
    expect(stale.isStale).toBe(true);
    expect(stale.label).toMatch(/stale/i);

    const invalid = evaluateFreshness('not-a-date', DEFAULT_AS_OF_DATE);
    expect(invalid.valid).toBe(false);
    expect(invalid.isStale).toBe(true);
  });

  it('computes effective status across verified, stale, incomplete, conflicting, unavailable, and superseded', () => {
    const byId = Object.fromEntries(ILLUSTRATIVE_ITI_RECORDS.map((r) => [r.id, r]));
    expect(getEffectiveStatus(byId['iti-mh-pune-elec'], DEFAULT_AS_OF_DATE)).toBe('verified');
    expect(getEffectiveStatus(byId['iti-mh-pune-elec-v1'], DEFAULT_AS_OF_DATE)).toBe('superseded');
    expect(getEffectiveStatus(byId['iti-mh-pune-fitter'], DEFAULT_AS_OF_DATE)).toBe('conflicting');
    expect(getEffectiveStatus(byId['iti-tn-chn-welder'], DEFAULT_AS_OF_DATE)).toBe('stale');
    expect(getEffectiveStatus(byId['iti-gj-ahm-mech-ev'], DEFAULT_AS_OF_DATE)).toBe('incomplete');
    expect(getEffectiveStatus(byId['iti-up-lko-diesel'], DEFAULT_AS_OF_DATE)).toBe('unavailable');
    expect(getEffectiveStatus(null, DEFAULT_AS_OF_DATE)).toBe('unavailable');
  });

  it('computes sanctioned seats and equipment ratio safely when fields are missing', () => {
    expect(computeSanctionedSeats({ affiliatedUnits: 4, seatsPerUnit: 20 })).toBe(80);
    expect(computeSanctionedSeats({ affiliatedUnits: null, seatsPerUnit: 20 })).toBeNull();
    expect(computeEquipmentRatio({ essentialItemsReported: 18, essentialItemsRequired: 20 })).toBe(90);
    expect(computeEquipmentRatio({ essentialItemsReported: null, essentialItemsRequired: 15 })).toBeNull();
    expect(computeEquipmentRatio({ essentialItemsReported: 0, essentialItemsRequired: 0 })).toBeNull();
  });

  it('filters by state, district, management, affiliation, status, search, and hides superseded by default', () => {
    const active = filterItiRecords(ILLUSTRATIVE_ITI_RECORDS, {}, DEFAULT_AS_OF_DATE);
    expect(active.some((r) => r.verificationStatus === 'superseded')).toBe(false);

    const withSuperseded = filterItiRecords(
      ILLUSTRATIVE_ITI_RECORDS,
      { includeSuperseded: true },
      DEFAULT_AS_OF_DATE,
    );
    expect(withSuperseded.length).toBe(active.length + 1);

    const puneNcvt = filterItiRecords(
      ILLUSTRATIVE_ITI_RECORDS,
      { state: 'Maharashtra', district: 'Pune', affiliationBody: 'ncvt' },
      DEFAULT_AS_OF_DATE,
    );
    expect(puneNcvt).toHaveLength(1);
    expect(puneNcvt[0].id).toBe('iti-mh-pune-elec');

    const none = filterItiRecords(ILLUSTRATIVE_ITI_RECORDS, { search: 'nonexistent-xyz' });
    expect(none).toHaveLength(0);
  });

  it('caps side-by-side comparison to 3 unique records and summarizes data health', () => {
    const matrix = buildComparisonMatrix(
      ILLUSTRATIVE_ITI_RECORDS,
      [
        'iti-mh-pune-elec',
        'iti-mh-pune-elec',
        'iti-mh-pune-fitter',
        'iti-ka-blr-copa',
        'iti-tn-chn-welder',
      ],
      DEFAULT_AS_OF_DATE,
    );
    expect(matrix).toHaveLength(3);
    expect(matrix[0].sanctionedSeats).toBe(80);
    expect(matrix[0].equipmentRatio).toBe(90);

    const health = summarizeDataHealth(ILLUSTRATIVE_ITI_RECORDS, DEFAULT_AS_OF_DATE);
    expect(health.totalActive).toBe(6);
    expect(health.verified).toBe(2);
    expect(health.stale).toBe(1);
    expect(health.incomplete).toBe(1);
    expect(health.conflicting).toBe(1);
    expect(health.unavailable).toBe(1);
    expect(health.superseded).toBe(1);
  });

  it('resolves national + state authorities and detects duplicate reports', () => {
    const mhAuth = resolveAuthoritiesForState('Maharashtra');
    expect(mhAuth.national.length).toBeGreaterThanOrEqual(2);
    expect(mhAuth.state).toHaveLength(1);
    expect(mhAuth.state[0].department).toMatch(/DVET/);

    const dups = detectDuplicateReport(
      { recordId: 'iti-mh-pune-fitter', categoryId: 'affiliation_mismatch' },
      INITIAL_DEMO_REPORTS,
    );
    expect(dups).toHaveLength(1);
  });

  it('generates printable redacted summary with official portal links and non-submission notice', () => {
    const rec = ILLUSTRATIVE_ITI_RECORDS[0];
    const summary = buildPrintableReportSummary(
      {
        recordId: rec.id,
        instituteCode: rec.instituteCode,
        categoryId: 'missing_equipment',
        observedAt: '2026-12-20',
        summary: 'Workshop tool mismatch observed; contact 9876543210 or user@example.com',
        evidenceDescription: 'Tool list PDF screenshot',
        referenceNote: 'Roll No: 2026ELEC0099',
      },
      rec,
      DEFAULT_AS_OF_DATE,
    );
    expect(summary).toContain('NOT an official filing');
    expect(summary).not.toContain('9876543210');
    expect(summary).not.toContain('user@example.com');
    expect(summary).not.toContain('2026ELEC0099');
    expect(summary).toContain('https://affiliation-dgt.skillindiadigital.gov.in');
    expect(summary).toContain('https://pgportal.gov.in');
  });
});
