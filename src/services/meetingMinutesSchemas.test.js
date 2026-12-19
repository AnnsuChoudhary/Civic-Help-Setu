import { describe, it, expect } from 'vitest';
import {
  SCHEMA_VERSIONS,
  SCORING_RUBRIC_V1,
  createEmptyProgressEnvelope,
  evaluateSourceFreshness,
  migrateProgressEnvelope,
  validateAllScenarios,
  validateHint,
  validateLevel,
  validateScenario,
  validateScoringRubric,
} from './meetingMinutesSchemas.js';
import { MEETING_MINUTES_SCENARIOS } from '../data/meetingMinutesScenarios/index.js';

describe('meetingMinutesSchemas', () => {
  it('validates all built-in synthetic scenarios cleanly', () => {
    const res = validateAllScenarios(MEETING_MINUTES_SCENARIOS);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('rejects non-synthetic scenarios and scenarios containing Aadhaar-like numbers', () => {
    const base = structuredClone(MEETING_MINUTES_SCENARIOS[0]);
    base.synthetic = false;
    base.briefing = 'Sample 1234 5678 9012 leak';
    const res = validateScenario(base);
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.includes('synthetic'))).toBe(true);
    expect(res.errors.some((e) => e.includes('AADHAAR_LIKE_DIGITS'))).toBe(true);
  });

  it('validates level, hint, and non-competitive scoring rubric rules', () => {
    expect(validateLevel(MEETING_MINUTES_SCENARIOS[0].level).valid).toBe(true);
    expect(validateHint(MEETING_MINUTES_SCENARIOS[0].hints[0]).valid).toBe(true);
    expect(validateScoringRubric(SCORING_RUBRIC_V1).valid).toBe(true);

    const badRubric = { ...SCORING_RUBRIC_V1, hintPenaltyPerHint: 5 };
    expect(validateScoringRubric(badRubric).valid).toBe(false);
  });

  it('flags unverified, missing-date, and stale (>180d) source records', () => {
    const refDate = new Date('2026-12-19T00:00:00Z');

    const fresh = evaluateSourceFreshness(
      {
        effectiveDate: '2026-01-01',
        lastVerifiedOn: '2026-11-01',
        verified: true,
      },
      refDate
    );
    expect(fresh.status).toBe('verified');
    expect(fresh.isFlagged).toBe(false);

    const stale = evaluateSourceFreshness(
      {
        effectiveDate: '2025-01-01',
        lastVerifiedOn: '2025-08-10',
        verified: true,
      },
      refDate
    );
    expect(stale.status).toBe('stale');
    expect(stale.isFlagged).toBe(true);

    const unverified = evaluateSourceFreshness(
      {
        effectiveDate: '2026-10-05',
        lastVerifiedOn: '2026-10-12',
        verified: false,
      },
      refDate
    );
    expect(unverified.status).toBe('unverified');
    expect(unverified.isFlagged).toBe(true);

    const missingDate = evaluateSourceFreshness(
      { effectiveDate: 'bad', lastVerifiedOn: '', verified: true },
      refDate
    );
    expect(missingDate.status).toBe('missing_date');
    expect(missingDate.isFlagged).toBe(true);
  });

  it('migrates legacy 0.9.0 and numeric v1 progress envelopes to 1.0.0 and safely rejects unsupported versions', () => {
    const legacyV09 = migrateProgressEnvelope({
      schemaVersion: '0.9.0',
      consentGranted: true,
      scenarios: {
        'ward-water-drain-meeting': {
          stageIndex: 2,
          inspectedRecordIds: ['rec-l1-agenda'],
          itemStatuses: { 'item-drain-desilting': 'decided' },
          completed: false,
        },
      },
    });
    expect(legacyV09.ok).toBe(true);
    expect(legacyV09.migrated).toBe(true);
    expect(legacyV09.envelope.schemaVersion).toBe(SCHEMA_VERSIONS.progress);
    expect(legacyV09.envelope.consent).toBe(true);
    expect(legacyV09.envelope.levels['ward-water-drain-meeting'].stageIndex).toBe(2);

    const legacyNumeric = migrateProgressEnvelope({
      version: 1,
      consent: true,
      levels: {},
    });
    expect(legacyNumeric.ok).toBe(true);
    expect(legacyNumeric.migrated).toBe(true);

    const future = migrateProgressEnvelope({ schemaVersion: '2.0.0', consent: true });
    expect(future.ok).toBe(false);
    expect(future.reason).toBe('UNSUPPORTED_SCHEMA_VERSION');
    expect(future.envelope).toEqual(createEmptyProgressEnvelope(false));
  });
});
