import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES, STATE_PROFILES } from './catalog.js';
import {
  buildContinuityMonitorPlan,
  buildCorrectionReport,
  buildRepresentationDraft,
  computeMonitorSummary,
  enrichSourceWithFreshness,
  filterSources,
} from './engine.js';
import { validateSourceRecord } from './schema.js';

describe('Mid-Day Meal Continuity Monitor catalog & engine', () => {
  it('ensures every official source record passes schema and safe https URL validation', () => {
    expect(OFFICIAL_SOURCES.length).toBeGreaterThanOrEqual(20);
    const ids = new Set();
    for (const source of OFFICIAL_SOURCES) {
      expect(ids.has(source.id)).toBe(false);
      ids.add(source.id);
      const result = validateSourceRecord(source);
      expect(result.errors).toEqual([]);
      expect(result.valid).toBe(true);
    }
  });

  it('always returns all four authority tiers with url, lastVerified, geography, and ruleVersion', () => {
    const plan = buildContinuityMonitorPlan({
      stateCode: 'UP',
      schoolType: 'government',
      kitchenModel: 'school_based_kitchen',
      localBodyType: 'gram_panchayat',
      domain: 'service_continuity',
      categoryId: 'foodgrain_supply_break',
    });

    expect(plan.authorityChain.map((t) => t.tier)).toEqual([
      'local_body',
      'district',
      'state',
      'central',
    ]);
    for (const tier of plan.authorityChain) {
      expect(tier.authority).toBeTruthy();
      expect(tier.geography).toBeTruthy();
      expect(tier.ruleVersion).toBeTruthy();
      expect(tier.sourceUrl).toMatch(/^https:\/\//);
      expect(tier.lastVerified).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it('differentiates rural, urban, tribal, and centralized kitchen responsibilities', () => {
    const rural = buildContinuityMonitorPlan({
      stateCode: 'MH',
      localBodyType: 'gram_panchayat',
      kitchenModel: 'school_based_kitchen',
    });
    const tribal = buildContinuityMonitorPlan({
      stateCode: 'MH',
      localBodyType: 'tribal_autonomous',
      areaContext: 'fifth_sixth_schedule',
    });
    const centralized = buildContinuityMonitorPlan({
      stateCode: 'DL',
      localBodyType: 'urban_local_body',
      kitchenModel: 'centralized_kitchen_ngo',
      domain: 'meal_quality_safety',
      categoryId: 'spoilage_contamination',
    });

    expect(rural.authorityChain[0].authority).toContain('Gram Panchayat');
    expect(tribal.authorityChain[0].authority).toContain('ITDP');
    expect(tribal.dataNotices.some((n) => n.id === 'special-governance-overlay')).toBe(true);
    expect(centralized.authorityChain[0].authority).toContain('Head Teacher');
    expect(centralized.authorityChain[1].authority).toContain('Food Safety Officer');
    expect(centralized.dataNotices.some((n) => n.id === 'centralized-kitchen-split')).toBe(true);
    expect(centralized.dataNotices.some((n) => n.id === 'state-jurisdiction-conflict')).toBe(true);
  });

  it('surfaces scope boundary for private unaided schools and fallback for unlisted states', () => {
    const privatePlan = buildContinuityMonitorPlan({
      stateCode: 'GENERIC',
      schoolType: 'private_unaided',
    });
    expect(privatePlan.state.code).toBe('GENERIC');
    expect(privatePlan.dataNotices.some((n) => n.id === 'private-school-scope-boundary')).toBe(true);
    expect(privatePlan.dataNotices.some((n) => n.id === 'state-portal-incomplete')).toBe(true);
    expect(privatePlan.authorityChain[3].sourceUrl).toContain('eatrightindia.gov.in');
    expect(STATE_PROFILES.GENERIC.hasDedicatedPortal).toBe(false);
  });

  it('flags Food Security Allowance variation notice for 3+ missed days and disaster context', () => {
    const fsaPlan = buildContinuityMonitorPlan({
      stateCode: 'TN',
      interruptionDuration: 'three_or_more_days',
      areaContext: 'disaster_drought_affected',
    });
    expect(fsaPlan.dataNotices.some((n) => n.id === 'fsa-variation-notice')).toBe(true);
    expect(fsaPlan.authorityChain[3].sourceUrl).toContain('nfsa.gov.in');
  });

  it('automatically promotes verified sources older than 180 days to outdated', () => {
    const source = {
      id: 'src_test_old',
      title: 'Old Circular',
      authority: 'MoE',
      tier: 'central',
      geography: 'All India',
      sourceUrl: 'https://pmposhan.education.gov.in/',
      lastVerified: '2026-01-01',
      ruleVersion: 'TEST-1',
      dataQuality: 'verified',
    };
    const enriched = enrichSourceWithFreshness(source, '2026-12-30');
    expect(enriched.freshness.isStale).toBe(true);
    expect(enriched.effectiveDataQuality).toBe('outdated');
  });

  it('filters sources by tier, data quality, and search query', () => {
    const unavailable = filterSources({ dataQuality: 'unavailable' });
    expect(unavailable.length).toBeGreaterThanOrEqual(1);
    expect(unavailable.every((s) => s.effectiveDataQuality === 'unavailable')).toBe(true);

    const hpState = filterSources({ tier: 'state', query: 'himachal' });
    expect(hpState.length).toBeGreaterThanOrEqual(2);

    const outdated = filterSources({ dataQuality: 'outdated' });
    expect(outdated.length).toBeGreaterThanOrEqual(1);
  });

  it('redacts sensitive data when generating representation and correction drafts', () => {
    const plan = buildContinuityMonitorPlan({ stateCode: 'MH' });
    const draft = buildRepresentationDraft({
      draftType: 'continuity_follow_up',
      schoolLabel: 'SCH-201',
      summary: 'Student: Aarav Mehta, phone 9876543210, Aadhaar 1234 5678 9012, roll no 45B',
      plan,
    });
    expect(draft.hadSensitiveData).toBe(true);
    expect(draft.text).not.toContain('9876543210');
    expect(draft.text).not.toContain('1234 5678 9012');
    expect(draft.text).not.toContain('Aarav Mehta');
    expect(draft.text).toContain('NOT been submitted electronically');

    const badCorr = buildCorrectionReport({
      sourceId: 'src_pmposhan_portal',
      issueType: 'broken_url',
      summary: 'short',
      suggestedUrl: 'http://insecure.example.com',
    });
    expect(badCorr.valid).toBe(false);
    expect(badCorr.errors.summary).toBeTruthy();
    expect(badCorr.errors.suggestedUrl).toBeTruthy();

    const goodCorr = buildCorrectionReport({
      sourceId: 'src_pmposhan_portal',
      issueType: 'outdated_source',
      summary: 'Updated state order reference contact 9876543210 needs review.',
      suggestedUrl: 'https://pmposhan.education.gov.in/',
    });
    expect(goodCorr.valid).toBe(true);
    expect(goodCorr.draft.summary).not.toContain('9876543210');
    expect(goodCorr.draft.submittedExternally).toBe(false);
  });

  it('computes continuity summary totals accurately', () => {
    const summary = computeMonitorSummary([
      {
        id: 'a1',
        title: 'Break 1',
        domain: 'service_continuity',
        interruptionDuration: 'three_or_more_days',
        missedMealDays: 4,
        severity: 'high',
        status: 'fsa_claim_tracked',
      },
      {
        id: 'a2',
        title: 'Safety 1',
        domain: 'meal_quality_safety',
        interruptionDuration: 'none_quality_only',
        missedMealDays: 0,
        severity: 'acute_safety',
        status: 'resolved_reported',
      },
    ]);
    expect(summary.total).toBe(2);
    expect(summary.totalMissedMealDays).toBe(4);
    expect(summary.fsaCheckCount).toBe(1);
    expect(summary.acuteSafetyCount).toBe(1);
    expect(summary.resolvedCount).toBe(1);
  });
});
