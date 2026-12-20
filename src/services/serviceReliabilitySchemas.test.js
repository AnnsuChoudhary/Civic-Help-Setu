import { describe, it, expect } from 'vitest';
import {
  SCHEMA_VERSIONS,
  SCORING_RUBRIC_V1,
  STALE_SOURCE_DAYS,
  evaluateSourceFreshness,
  migrateProgressEnvelope,
  validateHint,
  validateLevel,
  validateScenario,
  validateScoringRubric,
  validateSourceRecord,
} from './serviceReliabilitySchemas.js';
import { level1BrowserSessionStall } from '../data/serviceReliabilityScenarios/level1-browser-session-stall.js';

describe('serviceReliabilitySchemas', () => {
  it('validates the canonical scoring rubric and rejects invalid weights', () => {
    expect(validateScoringRubric(SCORING_RUBRIC_V1)).toEqual({ valid: true, errors: [] });

    const badWeights = {
      ...SCORING_RUBRIC_V1,
      weights: { diagnosis: 10, evidence: 10, branchAction: 10, supportReadiness: 10 },
    };
    expect(validateScoringRubric(badWeights).valid).toBe(false);

    const competitive = { ...SCORING_RUBRIC_V1, nonCompetitive: false };
    expect(validateScoringRubric(competitive).valid).toBe(false);
  });

  it('validates level and hint schemas strictly', () => {
    expect(validateLevel(level1BrowserSessionStall.level)).toEqual({ valid: true, errors: [] });
    expect(validateLevel({ id: '', levelNumber: 0 }).valid).toBe(false);

    expect(validateHint(level1BrowserSessionStall.hints[0])).toEqual({ valid: true, errors: [] });
    expect(
      validateHint({
        id: 'bad-hint',
        tier: 'unknown',
        stageKey: 'debrief',
        text: '',
        plainText: '',
        relatedClueIds: 'not-array',
      }).valid
    ).toBe(false);
  });

  it('flags unverified, missing-date, and stale (>180 days) source provenance records', () => {
    const refDate = '2026-12-18';

    const fresh = evaluateSourceFreshness(
      {
        id: 's1',
        title: 'Fresh Ref',
        publisher: 'Standard Body',
        jurisdiction: 'International',
        sourceVersion: '1.0',
        effectiveDate: '2025-01-01',
        lastVerifiedOn: '2026-11-18',
        verified: true,
        url: 'https://example.org',
      },
      refDate
    );
    expect(fresh.status).toBe('verified');
    expect(fresh.isFlagged).toBe(false);

    const stale = evaluateSourceFreshness(
      {
        id: 's2',
        title: 'Old Ref',
        publisher: 'Civic Lab',
        jurisdiction: 'Fictional',
        sourceVersion: '1.0',
        effectiveDate: '2025-01-01',
        lastVerifiedOn: '2026-01-01',
        verified: true,
        url: null,
      },
      refDate
    );
    expect(stale.status).toBe('stale');
    expect(stale.isFlagged).toBe(true);
    expect(stale.daysSinceVerified).toBeGreaterThan(STALE_SOURCE_DAYS);

    const unverified = evaluateSourceFreshness(
      {
        id: 's3',
        title: 'Draft Ref',
        publisher: 'Synthetic',
        jurisdiction: 'Fictional',
        sourceVersion: 'draft',
        effectiveDate: '2026-12-01',
        lastVerifiedOn: '2026-12-01',
        verified: false,
        url: null,
      },
      refDate
    );
    expect(unverified.status).toBe('unverified');
    expect(unverified.isFlagged).toBe(true);

    const missingDate = evaluateSourceFreshness(
      {
        id: 's4',
        title: 'No Date',
        publisher: 'Test',
        jurisdiction: 'Test',
        sourceVersion: '1.0',
        effectiveDate: '',
        lastVerifiedOn: '2026-12-01',
        verified: true,
        url: null,
      },
      refDate
    );
    expect(missingDate.status).toBe('missing_date');
    expect(missingDate.isFlagged).toBe(true);

    expect(
      validateSourceRecord({
        id: 'bad-url',
        title: 'Insecure',
        publisher: 'Test',
        jurisdiction: 'Test',
        sourceVersion: '1.0',
        effectiveDate: '2026-01-01',
        lastVerifiedOn: '2026-11-01',
        verified: true,
        url: 'http://insecure.example.com',
      }).valid
    ).toBe(false);
  });

  it('rejects scenarios with synthetic=false, missing branch fallback, or prohibited PII-like patterns', () => {
    expect(validateScenario(level1BrowserSessionStall)).toEqual({ valid: true, errors: [] });

    const nonSynthetic = { ...level1BrowserSessionStall, synthetic: false };
    expect(validateScenario(nonSynthetic).valid).toBe(false);

    const noFallback = {
      ...level1BrowserSessionStall,
      branchRules: level1BrowserSessionStall.branchRules.filter((r) => r.condition.type !== 'default'),
    };
    expect(validateScenario(noFallback).valid).toBe(false);

    const withAadhaar = {
      ...level1BrowserSessionStall,
      journeySummary: 'Please enter 1234 5678 9012 to test.',
    };
    const aadhaarCheck = validateScenario(withAadhaar);
    expect(aadhaarCheck.valid).toBe(false);
    expect(aadhaarCheck.errors.some((e) => e.includes('AADHAAR_LIKE_DIGITS'))).toBe(true);
  });

  it('migrates legacy progress envelopes and rejects corrupt or future major versions safely', () => {
    const v09 = {
      schemaVersion: '0.9.0',
      consentGranted: true,
      updatedAt: '2026-10-01T00:00:00.000Z',
      scenarios: {
        'foundation-browser-session': {
          stageIndex: 2,
          inspectedClueIds: ['L1-C1'],
          selectedCategory: 'browser',
          completed: false,
        },
      },
    };
    const migrated = migrateProgressEnvelope(v09);
    expect(migrated.ok).toBe(true);
    expect(migrated.migrated).toBe(true);
    expect(migrated.migratedFrom).toBe('0.9.0');
    expect(migrated.envelope.schemaVersion).toBe(SCHEMA_VERSIONS.progress);
    expect(migrated.envelope.consent).toBe(true);
    expect(migrated.envelope.levels['foundation-browser-session'].stageIndex).toBe(2);

    const numericV1 = {
      schemaVersion: 1,
      consent: true,
      levels: {
        'connectivity-network-drop': { stageIndex: 99, selectedCategory: 'invalid_cat' },
      },
    };
    const numericMigrated = migrateProgressEnvelope(numericV1);
    expect(numericMigrated.ok).toBe(true);
    expect(numericMigrated.migrated).toBe(true);
    expect(numericMigrated.envelope.levels['connectivity-network-drop'].stageIndex).toBe(4);
    expect(numericMigrated.envelope.levels['connectivity-network-drop'].selectedCategory).toBe('');

    const future = migrateProgressEnvelope({ schemaVersion: '2.0.0', consent: true, levels: {} });
    expect(future.ok).toBe(false);
    expect(future.reason).toBe('UNSUPPORTED_SCHEMA_VERSION');
    expect(future.envelope.consent).toBe(false);

    const corrupt = migrateProgressEnvelope('not-an-object');
    expect(corrupt.ok).toBe(false);
    expect(corrupt.reason).toBe('INVALID_PAYLOAD');
  });
});
