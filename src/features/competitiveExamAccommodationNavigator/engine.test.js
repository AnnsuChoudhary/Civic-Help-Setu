import { describe, expect, it } from 'vitest';
import { OFFICIAL_SOURCES } from './catalog.js';
import {
  buildCorrectionDraft,
  buildGuidancePlan,
  createPreparationEntry,
  evaluateSourceFreshness,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportGuidanceSummaryText,
  filterSources,
  isEntryOverdue,
  removePreparationEntry,
  summarizePreparationTracker,
  updatePreparationEntryStage,
} from './engine.js';
import { DEFAULT_REFERENCE_DATE } from './schema.js';

describe('competitiveExamAccommodationNavigator engine (#6939)', () => {
  it('evaluates verified, aging, stale, incomplete, conflicting, and unavailable statuses transparently', () => {
    const ref = '2026-12-30';

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-central-depwd-guidelines'),
        ref,
      ).status,
    ).toBe('verified');

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-central-udid-swavlamban'),
        ref,
      ).status,
    ).toBe('aging');

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-central-dopt'),
        ref,
      ).status,
    ).toBe('stale');

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-ka-kpsc'),
        ref,
      ).status,
    ).toBe('incomplete');

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-central-nta'),
        ref,
      ).status,
    ).toBe('conflicting');

    expect(
      evaluateSourceFreshness(
        OFFICIAL_SOURCES.find((s) => s.id === 'src-rj-rpsc'),
        ref,
      ).status,
    ).toBe('unavailable');

    expect(evaluateSourceFreshness(null, ref).status).toBe('unavailable');
  });

  it('builds 4-tier authority chains reflecting central, state, district, and local variations', () => {
    const centralPlan = buildGuidancePlan({
      examFamily: 'central_recruitment',
      stateCode: 'MH',
      pathwayId: 'benchmark_rpwd_40plus',
      localBodyType: 'municipal_corporation',
      categoryId: 'scribe_or_reader',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(centralPlan.authorityChain.map((s) => s.tier)).toEqual([
      'central',
      'state',
      'district',
      'local_body',
    ]);
    expect(centralPlan.primaryAuthorityTier).toBe('central');
    expect(centralPlan.authorityChain.find((s) => s.tier === 'central').isPrimary).toBe(
      true,
    );

    const statePlan = buildGuidancePlan({
      examFamily: 'state_psc_recruitment',
      stateCode: 'KA',
      pathwayId: 'specified_difficulty_writing_below40',
      localBodyType: 'municipality_town',
      categoryId: 'compensatory_time',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(statePlan.primaryAuthorityTier).toBe('state');
    expect(statePlan.dataQualityWarnings.some((w) => w.status === 'incomplete')).toBe(
      true,
    );
    expect(
      statePlan.decisionNotices.some((n) => n.toLowerCase().includes('below 40%')),
    ).toBe(true);

    const localPlan = buildGuidancePlan({
      examFamily: 'district_local_selection',
      stateCode: 'RJ',
      pathwayId: 'pending_or_renewal_udid',
      localBodyType: 'gram_panchayat',
      categoryId: 'accessible_format_assistive',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(localPlan.primaryAuthorityTier).toBe('district');
    expect(localPlan.dataQualityWarnings.some((w) => w.status === 'unavailable')).toBe(
      true,
    );
    expect(localPlan.decisionNotices.length).toBeGreaterThanOrEqual(3);
  });

  it('surfaces conflicting warnings for NTA and BPSC pathways', () => {
    const ntaPlan = buildGuidancePlan({
      examFamily: 'central_entrance',
      stateCode: 'BR',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    const statuses = ntaPlan.dataQualityWarnings.map((w) => w.status);
    expect(statuses).toContain('conflicting');
  });

  it('filters sources accurately by tier, freshness status, and search query', () => {
    const staleOnly = filterSources({
      status: 'stale',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(staleOnly.length).toBeGreaterThanOrEqual(2);
    expect(staleOnly.every((s) => s.freshness.status === 'stale')).toBe(true);

    const stateOnly = filterSources({
      tier: 'state',
      query: 'kpsc',
      referenceDate: DEFAULT_REFERENCE_DATE,
    });
    expect(stateOnly.map((s) => s.id)).toEqual(['src-ka-kpsc']);

    expect(
      filterSources({ query: 'nonexistent-authority-xyz' }),
    ).toEqual([]);
  });

  it('creates, updates, summarizes, removes, and safely exports preparation entries', () => {
    const created = createPreparationEntry(
      {
        maskedRef: 'ssc-mh-26-xx',
        examFamily: 'central_recruitment',
        stateCode: 'MH',
        categoryId: 'scribe_or_reader',
        stage: 'preparing_documents',
        targetDate: '2026-12-20',
        notes: 'Contact phone 9876543210; Diagnosis: visual impairment',
      },
      { referenceDate: '2026-12-30' },
    );
    expect(created.ok).toBe(true);
    expect(created.entry.maskedRef).toBe('SSC-MH-26-XX');
    expect(created.entry.provenance).toBe('user_entered');
    expect(created.entry.officiallyConfirmed).toBe(false);
    expect(created.entry.notes).not.toContain('9876543210');
    expect(created.entry.notes).toContain('[REDACTED-PHONE]');
    expect(created.entry.notes).toContain('[REDACTED-MEDICAL]');

    expect(isEntryOverdue(created.entry, '2026-12-30')).toBe(true);

    const updated = updatePreparationEntryStage(
      [created.entry],
      created.entry.id,
      'exam_completed',
      '2026-12-30',
    );
    expect(isEntryOverdue(updated[0], '2026-12-30')).toBe(false);

    const summary = summarizePreparationTracker(updated, '2026-12-30');
    expect(summary.total).toBe(1);
    expect(summary.userEnteredCount).toBe(1);
    expect(summary.sampleCount).toBe(0);

    const csv = exportEntriesAsCsv([
      { ...created.entry, notes: '=cmd|"/C calc"!A0' },
    ]);
    expect(csv).toContain("'=cmd|");

    const json = JSON.parse(exportEntriesAsJson(updated));
    expect(json.schema).toBe('chs.competitive_exam_accommodation_tracker.v1');
    expect(json.entries).toHaveLength(1);

    const text = exportGuidanceSummaryText(
      buildGuidancePlan({ stateCode: 'TN', examFamily: 'state_psc_recruitment' }),
    );
    expect(text).toContain('Tamil Nadu');
    expect(text).toContain('NOT');

    expect(removePreparationEntry(updated, created.entry.id)).toEqual([]);
  });

  it('builds non-transmitted redacted correction drafts and rejects invalid URLs', () => {
    const bad = buildCorrectionDraft({
      sourceId: 'src-ka-kpsc',
      issueType: 'outdated_url',
      suggestedUrl: 'http://evil.example/fake',
      description: 'Updated notice URL found on portal.',
    });
    expect(bad.ok).toBe(false);

    const good = buildCorrectionDraft({
      sourceId: 'src-ka-kpsc',
      issueType: 'rule_update',
      suggestedUrl: 'https://kpsc.kar.nic.in/',
      description: 'Updated circular; candidate: Jane Doe phone 9876543210.',
    });
    expect(good.ok).toBe(true);
    expect(good.draft.transmitted).toBe(false);
    expect(good.draft.sensitiveInputDetected).toBe(true);
    expect(good.draft.description).toContain('[REDACTED-NAME]');
    expect(good.draft.description).toContain('[REDACTED-PHONE]');
  });
});
