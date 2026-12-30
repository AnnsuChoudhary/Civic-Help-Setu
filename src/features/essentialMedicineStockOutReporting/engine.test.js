import { describe, expect, it } from 'vitest';
import { DOCUMENT_CHECKLIST, OFFICIAL_SOURCES } from './catalog.js';
import {
  buildCorrectionReportDraft,
  buildSanitizedReportDraft,
  calculateChecklistProgress,
  diffCalendarDays,
  evaluateSourceFreshness,
  exportEntriesAsCsv,
  exportEntriesAsJson,
  exportEntriesAsText,
  filterFollowUpEntries,
  filterOfficialSources,
  resolveMedicineWorkflow,
  summarizeFollowUps,
} from './engine.js';
import { DATA_KINDS, DATA_QUALITY_STATUSES } from './schema.js';

const REF_DATE = '2026-12-30';

describe('source freshness evaluation', () => {
  it('classifies fresh, aging, stale, future_dated, unverified, conflicting, unavailable, superseded', () => {
    const base = {
      id: 'test',
      title: 'Test',
      authority: 'Test Auth',
      tier: 'central',
      geography: 'India',
      sourceUrl: 'https://mohfw.gov.in/',
      ruleVersion: '1',
      dataKind: DATA_KINDS.OFFICIAL_REFERENCE,
    };

    expect(evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-12-01' }, REF_DATE).status).toBe(
      DATA_QUALITY_STATUSES.FRESH,
    );
    expect(evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-09-12' }, REF_DATE).status).toBe(
      DATA_QUALITY_STATUSES.AGING,
    );
    expect(evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-04-12' }, REF_DATE).status).toBe(
      DATA_QUALITY_STATUSES.STALE,
    );
    expect(evaluateSourceFreshness({ ...base, lastVerifiedDate: '2027-02-01' }, REF_DATE).status).toBe(
      DATA_QUALITY_STATUSES.FUTURE_DATED,
    );
    expect(evaluateSourceFreshness({ ...base, lastVerifiedDate: null }, REF_DATE).status).toBe(
      DATA_QUALITY_STATUSES.UNVERIFIED,
    );
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-12-01', overrideStatus: 'conflicting' }, REF_DATE).status,
    ).toBe(DATA_QUALITY_STATUSES.CONFLICTING);
    expect(
      evaluateSourceFreshness({ ...base, lastVerifiedDate: '2026-12-01', overrideStatus: 'superseded' }, REF_DATE).status,
    ).toBe(DATA_QUALITY_STATUSES.SUPERSEDED);
    expect(
      evaluateSourceFreshness({ ...base, sourceUrl: 'http://legacy.invalid/x' }, REF_DATE).status,
    ).toBe(DATA_QUALITY_STATUSES.UNAVAILABLE);

    expect(diffCalendarDays('2026-12-01', '2026-12-30')).toBe(29);
  });
});

describe('jurisdiction-aware routing engine', () => {
  it('routes state/district variations accurately and surfaces stale/aging notices', () => {
    const up = resolveMedicineWorkflow(
      {
        stateId: 'UP',
        facilityTier: 'sdh_district_hospital',
        categoryId: 'formulary_stock_out',
        localBodyType: 'municipality',
        observedDate: REF_DATE,
      },
      REF_DATE,
    );
    expect(up.valid).toBe(true);
    expect(up.liveStockStatus).toBe('unavailable');
    expect(up.jurisdictionGap).toBe(false);
    expect(up.tierResponsibilities).toHaveLength(4);
    expect(up.outdatedOrConflictingNotices.some((n) => n.sourceId === 'src-up-mscl' && n.status === 'stale')).toBe(true);

    const ka = resolveMedicineWorkflow(
      {
        stateId: 'KA',
        facilityTier: 'phc',
        categoryId: 'formulary_stock_out',
        localBodyType: 'gram_panchayat',
      },
      REF_DATE,
    );
    expect(ka.outdatedOrConflictingNotices.some((n) => n.sourceId === 'src-ka-health' && n.status === 'aging')).toBe(true);
  });

  it('handles other_india fallback, central hospital override, pricing boundary, vertical programmes, and ULB clinics', () => {
    const fallback = resolveMedicineWorkflow(
      {
        stateId: 'other_india',
        facilityTier: 'chc',
        categoryId: 'formulary_stock_out',
        localBodyType: 'gram_panchayat',
      },
      REF_DATE,
    );
    expect(fallback.jurisdictionGap).toBe(true);

    const central = resolveMedicineWorkflow(
      {
        stateId: 'DL',
        facilityTier: 'medical_college',
        categoryId: 'formulary_stock_out',
        localBodyType: 'municipal_corporation',
        isCentralHospital: true,
      },
      REF_DATE,
    );
    expect(central.primaryAuthority.tier).toBe('central');
    expect(central.primaryAuthority.name).toContain('CPGRAMS');

    const pricing = resolveMedicineWorkflow(
      {
        stateId: 'MH',
        facilityTier: 'sdh_district_hospital',
        categoryId: 'price_overcharging_boundary',
        localBodyType: 'municipality',
      },
      REF_DATE,
    );
    expect(pricing.primaryAuthority.name).toContain('NPPA');
    expect(pricing.relevantSources.some((s) => s.id === 'src-ejagriti')).toBe(true);

    const vertical = resolveMedicineWorkflow(
      {
        stateId: 'TN',
        facilityTier: 'vertical_programme_clinic',
        categoryId: 'vertical_programme_shortage',
        localBodyType: 'municipality',
      },
      REF_DATE,
    );
    expect(vertical.urgentSafetyBanner).toBe(true);
    expect(vertical.relevantSources.some((s) => s.id === 'src-ntep')).toBe(true);

    const ulb = resolveMedicineWorkflow(
      {
        stateId: 'GJ',
        facilityTier: 'ulb_clinic',
        categoryId: 'formulary_stock_out',
        localBodyType: 'municipal_corporation',
      },
      REF_DATE,
    );
    expect(ulb.primaryAuthority.tier).toBe('local_body');
  });

  it('flags conflicting notice edge case for counter record mismatch', () => {
    const mismatch = resolveMedicineWorkflow(
      {
        stateId: 'RJ',
        facilityTier: 'phc',
        categoryId: 'counter_record_mismatch',
        localBodyType: 'gram_panchayat',
      },
      REF_DATE,
    );
    expect(
      mismatch.outdatedOrConflictingNotices.some((n) => n.status === 'conflicting'),
    ).toBe(true);
  });
});

describe('checklist, drafts, filtering, and safe exports', () => {
  it('computes checklist progress accurately', () => {
    const requiredIds = DOCUMENT_CHECKLIST.filter((d) => !d.optional).map((d) => d.id);
    const partial = calculateChecklistProgress([requiredIds[0]], DOCUMENT_CHECKLIST);
    expect(partial.readyToEscalate).toBe(false);

    const ready = calculateChecklistProgress(requiredIds, DOCUMENT_CHECKLIST);
    expect(ready.readyToEscalate).toBe(true);
  });

  it('builds sanitized drafts and correction reports with clinical & privacy flags', () => {
    const routeInput = {
      stateId: 'TN',
      facilityTier: 'phc',
      categoryId: 'formulary_stock_out',
      localBodyType: 'municipality',
      observedDate: REF_DATE,
      hasWrittenNaSlip: false,
    };
    const routeResult = resolveMedicineWorkflow(routeInput, REF_DATE);
    const draft = buildSanitizedReportDraft(
      routeInput,
      routeResult,
      'My phone is 9876543210. Which substitute medicine can I take?',
    );
    expect(draft.sensitiveWarnings.length).toBeGreaterThan(0);
    expect(draft.clinicalAdviceBlocked).toBe(true);
    expect(draft.draftText).not.toContain('9876543210');

    const corr = buildCorrectionReportDraft({
      issueType: 'conflicting_source',
      stateId: 'MH',
      sourceId: 'src-mh-health',
      suggestedUrl: 'https://arogya.maharashtra.gov.in/?ref=123',
      summary: 'Posted district EDL PDF conflicts with phone 9876543210 notice.',
    });
    expect(corr.valid).toBe(true);
    expect(corr.markdown).not.toContain('9876543210');
    expect(corr.markdown).not.toContain('?ref=123');
  });

  it('filters sources and exports sanitized CSV/JSON/text', () => {
    const nonIllustrative = filterOfficialSources(
      OFFICIAL_SOURCES,
      { includeIllustrative: false },
      REF_DATE,
    );
    expect(nonIllustrative.every((s) => s.dataKind === DATA_KINDS.OFFICIAL_REFERENCE)).toBe(true);

    const staleOnly = filterOfficialSources(OFFICIAL_SOURCES, { status: 'stale' }, REF_DATE);
    expect(staleOnly.some((s) => s.id === 'src-up-mscl')).toBe(true);

    const entries = [
      {
        id: 'e1',
        shortLabel: '=SUM(1,2) PHC gap',
        stateId: 'MH',
        facilityTier: 'phc',
        categoryId: 'formulary_stock_out',
        statusId: 'preparing_enquiry',
        observedDate: REF_DATE,
        notes: 'Aadhaar 2345 6789 0123 noted by mistake',
        provenance: 'user_entered',
      },
    ];
    expect(filterFollowUpEntries(entries, { query: 'PHC' })).toHaveLength(1);
    expect(summarizeFollowUps(entries).open).toBe(1);

    const csv = exportEntriesAsCsv(entries);
    expect(csv).not.toContain('2345 6789 0123');
    expect(csv).toContain('"\'=SUM(1,2)');

    const json = JSON.parse(exportEntriesAsJson(entries));
    expect(json.entries[0].officiallyConfirmed).toBe(false);
    expect(exportEntriesAsText(entries)).not.toContain('2345 6789 0123');
  });
});
