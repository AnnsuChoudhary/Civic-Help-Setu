import { describe, expect, it } from 'vitest';
import { ROAD_EXCAVATION_SOURCE_CATALOG } from '../data/roadExcavationCatalog.js';
import {
  FIXTURE_ACTIVE_CONFLICTING_STATUS,
  FIXTURE_CONFLICTING_PAIR,
  FIXTURE_FUTURE_VERIFIED_DATE,
  FIXTURE_INVALID_CALENDAR_DATE,
  FIXTURE_MISSING_FIELDS,
  FIXTURE_STALE_SOURCE,
  FIXTURE_UNAVAILABLE_AUTHORITY,
  FIXTURE_UNSAFE_URL,
  VALID_SYNTHETIC_RECORD,
} from '../data/roadExcavationFixtures.js';
import {
  computeRecordDiff,
  evaluateRecordFreshness,
  evaluateRoadExcavationComparison,
  generateRoadExcavationSummary,
  getRoadExcavationCatalog,
  importRoadExcavationSourceBatch,
  mapRoadExcavationToAuthorities,
  scanForSensitiveInput,
  searchRoadExcavationRecords,
  validateCorrectionPayload,
  validateReviewTransition,
  validateSourceRecord,
} from './roadExcavationEngine.js';

describe('roadExcavationEngine (#4295)', () => {
  it('validates and deduplicates the entire bundled multi-state catalog cleanly', () => {
    const batch = importRoadExcavationSourceBatch(
      ROAD_EXCAVATION_SOURCE_CATALOG,
      ROAD_EXCAVATION_SOURCE_CATALOG
    );
    expect(batch.ok).toBe(true);
    expect(batch.rejected).toHaveLength(0);
    expect(batch.duplicateSkipped.length).toBe(ROAD_EXCAVATION_SOURCE_CATALOG.length);
    expect(batch.records.length).toBe(ROAD_EXCAVATION_SOURCE_CATALOG.length);
  });

  it('rejects missing fields, invalid calendar dates, unsafe URLs, and conflicting duplicate IDs', () => {
    expect(validateSourceRecord(FIXTURE_MISSING_FIELDS).valid).toBe(false);
    expect(validateSourceRecord(FIXTURE_INVALID_CALENDAR_DATE).valid).toBe(false);
    expect(validateSourceRecord(FIXTURE_UNSAFE_URL).valid).toBe(false);
    expect(validateSourceRecord(VALID_SYNTHETIC_RECORD).valid).toBe(true);

    const conflictBatch = importRoadExcavationSourceBatch([], FIXTURE_CONFLICTING_PAIR);
    expect(conflictBatch.ok).toBe(false);
    expect(conflictBatch.rejected[0].id).toBe('REX-MH-CONF-903');
    expect(conflictBatch.rejected[0].errors[0]).toMatch(/Conflicting duplicate/i);
  });

  it('enforces configurable freshness thresholds and blocks stale/future/unavailable records from verified presentation', () => {
    const stale = evaluateRecordFreshness(FIXTURE_STALE_SOURCE, {
      referenceDate: '2026-12-27',
    });
    expect(stale.isStale).toBe(true);
    expect(stale.freshnessState).toBe('stale');
    expect(stale.canPresentAsCurrentVerified).toBe(false);

    // Custom relaxed interval overrides default 30d window
    const customFresh = evaluateRecordFreshness(
      { ...FIXTURE_STALE_SOURCE, reviewIntervalDays: 200 },
      { referenceDate: '2026-12-27' }
    );
    expect(customFresh.isStale).toBe(false);
    expect(customFresh.canPresentAsCurrentVerified).toBe(true);

    const future = evaluateRecordFreshness(FIXTURE_FUTURE_VERIFIED_DATE, {
      referenceDate: '2026-12-27',
    });
    expect(future.freshnessState).toBe('future_dated');
    expect(future.canPresentAsCurrentVerified).toBe(false);

    const conflicting = evaluateRecordFreshness(FIXTURE_ACTIVE_CONFLICTING_STATUS, {
      referenceDate: '2026-12-27',
    });
    expect(conflicting.canPresentAsCurrentVerified).toBe(false);

    const missing = evaluateRecordFreshness(FIXTURE_UNAVAILABLE_AUTHORITY, {
      referenceDate: '2026-12-27',
    });
    expect(missing.canPresentAsCurrentVerified).toBe(false);
  });

  it('supports combined filters, plain-language search synonyms, deterministic ordering, and ranking explanation', () => {
    const catalog = getRoadExcavationCatalog({ referenceDate: '2026-12-27' });
    const res = searchRoadExcavationRecords(catalog, {
      query: 'barricade',
      state: 'Maharashtra',
      sortBy: 'relevance',
    });
    expect(res.items.length).toBeGreaterThan(0);
    expect(res.rankingExplanation).toContain('Ordered deterministically');
    expect(res.items.some((r) => r.id === 'REX-MH-BMC-007')).toBe(true);

    const exact = searchRoadExcavationRecords(catalog, {
      query: 'REX-TN-GCC-010',
      sortBy: 'relevance',
    });
    expect(exact.items[0].id).toBe('REX-TN-GCC-010');
    expect(exact.items[0].matchedFields).toContain('id(exact)');
  });

  it('maps responsibilities across all 5 jurisdiction tiers without fabricating missing contacts', () => {
    const catalog = getRoadExcavationCatalog({ referenceDate: '2026-12-27' });
    const mumbaiMap = mapRoadExcavationToAuthorities(
      { state: 'Maharashtra', roadOwner: 'municipal' },
      catalog
    );
    expect(mumbaiMap.tiers.map((t) => t.level)).toEqual([
      'municipal',
      'district',
      'state',
      'central',
      'institutional',
    ]);
    const districtTier = mumbaiMap.tiers.find((t) => t.level === 'district');
    expect(districtTier.availability).toBe('missing');

    const unlisted = mapRoadExcavationToAuthorities(
      { state: 'Goa', roadOwner: 'state_pwd' },
      catalog
    );
    expect(unlisted.isUnlistedState).toBe(true);
    expect(unlisted.tiers.find((t) => t.level === 'state').availability).toBe(
      'unavailable_state_specific'
    );
  });

  it('evaluates permit vs site observation neutrally and catches contradictory completion or missing stretch', () => {
    const base = {
      permitSource: 'published_permit',
      stretchMatch: 'same_stretch',
      permitStartDate: '2026-12-01',
      excavationEndDate: '2026-12-05',
      restorationDeadlineDate: '2026-12-15',
      observationDate: '2026-12-10',
      workStage: 'excavation_underway',
      permitUtility: 'water',
      observedUtility: 'gas',
      barrierCondition: 'not_seen',
      completionRecord: 'restoration_certificate',
      completionDate: '2026-12-08',
      surfaceCondition: 'open_trench',
    };
    const res = evaluateRoadExcavationComparison(base, { referenceDate: '2026-12-27' });
    expect(res.valid).toBe(true);
    expect(res.findings.join(' ')).toMatch(/outside the entered excavation window/i);
    expect(res.findings.join(' ')).toMatch(/Utility shown on permit differs/i);
    expect(res.findings.join(' ')).toMatch(/Safety barrier gap observed/i);
    expect(res.findings.join(' ')).toMatch(/joint site reinspection/i);
    expect(res.safetyCue).toBeTruthy();

    const wrongStretch = evaluateRoadExcavationComparison(
      { ...base, stretchMatch: 'different_stretch' },
      { referenceDate: '2026-12-27' }
    );
    expect(wrongStretch.findings.join(' ')).not.toMatch(/outside the entered excavation window/i);

    const futureObs = evaluateRoadExcavationComparison(
      { ...base, observationDate: '2027-02-01' },
      { referenceDate: '2026-12-27' }
    );
    expect(futureObs.valid).toBe(false);
  });

  it('blocks PII in drafts/corrections, validates review transitions, and computes field diffs', () => {
    expect(scanForSensitiveInput('Aadhaar 4567 8912 3456').hasSensitive).toBe(true);
    expect(
      validateCorrectionPayload({
        submissionKind: 'classification_appeal',
        appealTarget: 'authority_mapping',
        reason: 'automated_comparison_disagreement',
        note: 'Call me at 9876543210 about this road',
      }).valid
    ).toBe(false);

    expect(
      validateCorrectionPayload({
        submissionKind: 'classification_appeal',
        appealTarget: 'authority_mapping',
        reason: 'automated_comparison_disagreement',
        note: 'Highway stretch routed to municipal tier instead of state PWD.',
      }).valid
    ).toBe(true);

    const retiredCheck = validateReviewTransition(
      { action: 'approve', reason: 'Trying to approve retired item' },
      { statusOverride: 'retired' },
      '2026-12-27'
    );
    expect(retiredCheck.valid).toBe(false);

    const reopenCheck = validateReviewTransition(
      { action: 'reopen', reason: 'Reopening after new circular' },
      { statusOverride: 'retired' },
      '2026-12-27'
    );
    expect(reopenCheck.valid).toBe(true);

    const diff = computeRecordDiff(
      { statusOverride: 'unverified', revision: 0 },
      { statusOverride: 'verified', revision: 1, correctedUrl: 'https://morth.nic.in/' }
    );
    expect(diff.map((d) => d.field)).toContain('statusOverride');
    expect(diff.map((d) => d.field)).toContain('correctedUrl');

    const catalog = getRoadExcavationCatalog({ referenceDate: '2026-12-27' });
    const summaryText = generateRoadExcavationSummary({
      caseForm: { state: 'Maharashtra', roadOwner: 'municipal', permitReference: 'BMC/TR/2026' },
      catalog,
      generatedDate: '2026-12-27',
    });
    expect(summaryText).toContain('BMC/TR/2026');
    expect(summaryText).toContain('never submits government applications');
  });
});
