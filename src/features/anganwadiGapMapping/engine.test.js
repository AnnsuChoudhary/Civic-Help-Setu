import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  buildCorrectionReport,
  buildGapMappingPlan,
  buildGrievanceDraft,
  computeGapSummary,
  enrichSourceWithFreshness,
  filterSources,
} from './engine.js';
import { validateSourceRecord } from './schema.js';

describe('Anganwadi gap mapping catalog & engine', () => {
  it('ensures every official source record passes schema and https URL validation', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(15);
    const ids = new Set();
    for (const source of OFFICIAL_SOURCES) {
      expect(ids.has(source.id)).toBe(false);
      ids.add(source.id);
      const result = validateSourceRecord(source);
      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
    }
  });

  it('resolves distinct local-body authorities for rural, urban, and tribal areas', () => {
    const rural = buildGapMappingPlan({
      stateCode: 'MH',
      localBodyType: 'gram_panchayat',
      gapDomain: 'infrastructure',
      categoryId: 'drinking_water',
    });
    const urban = buildGapMappingPlan({
      stateCode: 'MH',
      localBodyType: 'urban_local_body',
      gapDomain: 'infrastructure',
      categoryId: 'drinking_water',
    });
    const tribal = buildGapMappingPlan({
      stateCode: 'OD',
      localBodyType: 'tribal_autonomous',
      areaContext: 'fifth_sixth_schedule',
      gapDomain: 'infrastructure',
      categoryId: 'building_structural',
    });

    expect(rural.authorityChain[0].authority).toContain('DWSM');
    expect(urban.authorityChain[0].authority).toContain('ULB');
    expect(tribal.authorityChain[0].authority).toContain('ITDP');
    expect(
      tribal.dataNotices.some((n) => n.id === 'special-governance-overlay'),
    ).toBe(true);
  });

  it('always returns all four authority tiers with sourceUrl, lastVerified, geography, and ruleVersion', () => {
    const plan = buildGapMappingPlan({
      stateCode: 'TN',
      localBodyType: 'gram_panchayat',
      gapDomain: 'nutrition_service',
      categoryId: 'thr_hcm_interruption',
    });
    expect(plan.authorityChain.map((t) => t.tier)).toEqual([
      'local_body',
      'district',
      'state',
      'central',
    ]);
    for (const tier of plan.authorityChain) {
      expect(tier.authority).toBeTruthy();
      expect(tier.sourceUrl).toMatch(/^https:\/\//);
      expect(tier.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(tier.geography).toBeTruthy();
      expect(tier.ruleVersion).toBeTruthy();
    }
    expect(plan.authorityChain[1].role).toContain('NFSA Section 15');
  });

  it('surfaces outdated, conflicting, incomplete, and unavailable data notices transparently', () => {
    const delhiPlan = buildGapMappingPlan({
      stateCode: 'DL',
      localBodyType: 'urban_local_body',
      gapDomain: 'infrastructure',
      categoryId: 'building_structural',
      referenceDate: '2026-12-30',
    });
    const statuses = new Set(delhiPlan.dataNotices.map((n) => n.status));
    expect(statuses.has('outdated')).toBe(true);
    expect(statuses.has('conflicting')).toBe(true);
    expect(statuses.has('incomplete')).toBe(true);
    expect(statuses.has('unavailable')).toBe(true);

    const genericPlan = buildGapMappingPlan({
      stateCode: 'UNKNOWN_UT',
      localBodyType: 'gram_panchayat',
    });
    expect(genericPlan.state.code).toBe('GENERIC');
    expect(
      genericPlan.dataNotices.some((n) => n.id === 'state-generic-fallback'),
    ).toBe(true);
  });

  it('promotes aging verified sources to outdated when past 180-day reference window', () => {
    const sample = OFFICIAL_SOURCES.find((s) => s.id === 'state-mh');
    const fresh = enrichSourceWithFreshness(sample, '2026-10-20');
    const stale = enrichSourceWithFreshness(sample, '2027-06-01');
    expect(fresh.effectiveQuality).toBe('verified');
    expect(stale.effectiveQuality).toBe('outdated');
    expect(stale.freshness.isStale).toBe(true);
  });

  it('filters sources accurately by query, tier, and effective quality', () => {
    const outdatedOnly = filterSources({ quality: 'outdated' }, '2026-12-30');
    expect(outdatedOnly.length).toBeGreaterThanOrEqual(2);
    expect(outdatedOnly.every((s) => s.effectiveQuality === 'outdated')).toBe(true);

    const maharashtra = filterSources({ query: 'Maharashtra', tier: 'state' });
    expect(maharashtra).toHaveLength(1);
    expect(maharashtra[0].id).toBe('state-mh');
  });

  it('flags acute safety risk as emergency handoff without claiming dispatch', () => {
    const safePlan = buildGapMappingPlan({ acuteSafetyRisk: false });
    const acutePlan = buildGapMappingPlan({ acuteSafetyRisk: true });
    expect(safePlan.emergencyHandoffRequired).toBe(false);
    expect(acutePlan.emergencyHandoffRequired).toBe(true);
  });

  it('redacts sensitive data in generated grievance drafts', () => {
    const plan = buildGapMappingPlan({ stateCode: 'KA' });
    const draft = buildGrievanceDraft({
      draftType: 'cdpo_report',
      plan,
      centreLabel: 'AWC-109 near 12.971612, 77.594566',
      observationSummary:
        'Call 9876543210 or Aadhaar 1234 5678 9012, child name: Aarav Verma reported missing tap.',
      referenceDate: '2026-12-30',
    });
    expect(draft.hadSensitiveData).toBe(true);
    expect(draft.text).not.toContain('9876543210');
    expect(draft.text).not.toContain('1234 5678 9012');
    expect(draft.text).not.toContain('Aarav Verma');
    expect(draft.text).toContain('[REDACTED-PHONE]');
    expect(draft.text).toContain('[REDACTED-AADHAAR]');
    expect(draft.text).toContain('12.97, 77.59 (~1km approx)');
  });

  it('validates and builds sanitized local source correction drafts', () => {
    const invalid = buildCorrectionReport({
      sourceId: 'state-dl',
      issueType: 'outdated_source',
      summary: 'short',
      suggestedUrl: 'http://insecure.example.com',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.summary).toBeTruthy();
    expect(invalid.errors.suggestedUrl).toBeTruthy();

    const valid = buildCorrectionReport(
      {
        sourceId: 'state-dl',
        issueType: 'outdated_source',
        summary: 'Circular moved to updated page; contact 9876543210 should be stripped.',
        suggestedUrl: 'https://wcd.delhi.gov.in/',
      },
      '2026-12-30',
    );
    expect(valid.valid).toBe(true);
    expect(valid.draft.submittedExternally).toBe(false);
    expect(valid.draft.summary).not.toContain('9876543210');
    expect(valid.markdown).toContain('Local draft only');
  });

  it('computes register summaries accurately including stale observations', () => {
    const summary = computeGapSummary(
      [
        {
          domain: 'infrastructure',
          severity: 'high',
          status: 'observed',
          dataQuality: 'conflicting',
          observationDate: '2026-01-10',
        },
        {
          domain: 'nutrition_service',
          severity: 'medium',
          status: 'resolved_reported',
          dataQuality: 'verified',
          observationDate: '2026-12-15',
        },
      ],
      '2026-12-30',
    );
    expect(summary.total).toBe(2);
    expect(summary.openCount).toBe(1);
    expect(summary.bySeverity.high).toBe(1);
    expect(summary.byQuality.conflicting).toBe(1);
    expect(summary.staleObservationCount).toBe(1);
    expect(STATE_PROFILES.some((s) => s.code === 'GENERIC')).toBe(true);
  });
});
