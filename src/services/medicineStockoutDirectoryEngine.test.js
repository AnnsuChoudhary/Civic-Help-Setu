import { describe, expect, it } from 'vitest';
import {
  MEDICINE_STOCKOUT_SOURCE_CATALOG,
  MEDICINE_SUPPORTED_STATES,
} from '../data/medicineStockoutDirectoryCatalog.js';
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
} from '../data/medicineStockoutDirectoryFixtures.js';
import {
  buildCatalogIndex,
  computeRecordDiff,
  detectClinicalAdvicePrompt,
  evaluateSourceFreshness,
  evaluateStockoutPlan,
  generateStockoutSummary,
  mapStockoutToAuthorities,
  scanForSensitiveInput,
  searchMedicineRecords,
  validateCorrectionPayload,
  validateReviewTransition,
  validateSourceRecord,
} from './medicineStockoutDirectoryEngine.js';

describe('medicineStockoutDirectoryEngine (#4302)', () => {
  it('validates every bundled catalog source record with zero invalid or duplicate entries', () => {
    const index = buildCatalogIndex(MEDICINE_STOCKOUT_SOURCE_CATALOG, {
      referenceDate: '2026-12-28',
    });
    expect(index.invalidRecords).toEqual([]);
    expect(index.duplicateConflicts).toEqual([]);
    expect(index.records.length).toBe(MEDICINE_STOCKOUT_SOURCE_CATALOG.length);
  });

  it('rejects missing fields, invalid calendar dates, and unsafe URLs at ingestion time', () => {
    expect(validateSourceRecord(VALID_SYNTHETIC_RECORD).valid).toBe(true);

    const missingRes = validateSourceRecord(FIXTURE_MISSING_FIELDS);
    expect(missingRes.valid).toBe(false);
    expect(missingRes.errors.join(' ')).toMatch(/title/i);

    const badDateRes = validateSourceRecord(FIXTURE_INVALID_CALENDAR_DATE);
    expect(badDateRes.valid).toBe(false);
    expect(badDateRes.errors.join(' ')).toMatch(/publicationDate/i);

    const badUrlRes = validateSourceRecord(FIXTURE_UNSAFE_URL);
    expect(badUrlRes.valid).toBe(false);
    expect(badUrlRes.errors.join(' ')).toMatch(/HTTPS/i);
  });

  it('deduplicates identical entries and flags conflicting duplicate IDs visibly', () => {
    const identicalIndex = buildCatalogIndex([VALID_SYNTHETIC_RECORD, { ...VALID_SYNTHETIC_RECORD }], {
      referenceDate: '2026-12-28',
    });
    expect(identicalIndex.records).toHaveLength(1);
    expect(identicalIndex.duplicateConflicts).toHaveLength(0);

    const conflictIndex = buildCatalogIndex(FIXTURE_CONFLICTING_PAIR, {
      referenceDate: '2026-12-28',
    });
    expect(conflictIndex.duplicateConflicts).toHaveLength(1);
    expect(conflictIndex.records[0].verificationStatus).toBe('conflicting');
    expect(conflictIndex.records[0].freshness.canPresentAsCurrentVerified).toBe(false);
  });

  it('enforces configurable freshness windows and blocks stale, future-dated, and unavailable sources from verified presentation', () => {
    const staleEval = evaluateSourceFreshness(FIXTURE_STALE_SOURCE, '2026-12-28');
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.maxAgeDays).toBe(14);
    expect(staleEval.canPresentAsCurrentVerified).toBe(false);

    const futureEval = evaluateSourceFreshness(FIXTURE_FUTURE_VERIFIED_DATE, '2026-12-28');
    expect(futureEval.isFutureDated).toBe(true);
    expect(futureEval.canPresentAsCurrentVerified).toBe(false);

    const conflictEval = evaluateSourceFreshness(FIXTURE_ACTIVE_CONFLICTING_STATUS, '2026-12-28');
    expect(conflictEval.canPresentAsCurrentVerified).toBe(false);

    const unavailableEval = evaluateSourceFreshness(FIXTURE_UNAVAILABLE_AUTHORITY, '2026-12-28');
    expect(unavailableEval.canPresentAsCurrentVerified).toBe(false);
  });

  it('maps 5 separate authority tiers and handles unlisted states without guessing', () => {
    const catalog = buildCatalogIndex(MEDICINE_STOCKOUT_SOURCE_CATALOG, {
      referenceDate: '2026-12-28',
    }).records;

    const rjMap = mapStockoutToAuthorities(
      {
        state: 'Rajasthan',
        facilityTier: 'district_hospital',
        issueType: 'formulary_counter_stockout',
      },
      catalog
    );
    expect(rjMap.tiers.map((t) => t.level)).toEqual([
      'central',
      'state',
      'district',
      'municipal',
      'institutional',
    ]);
    expect(rjMap.stateSupported).toBe(true);
    expect(rjMap.tiers[1].records.some((r) => r.id === 'HMS-RJ-RMSC-009')).toBe(true);

    const unlistedMap = mapStockoutToAuthorities(
      {
        state: 'Goa',
        facilityTier: 'phc_uphc',
        issueType: 'formulary_counter_stockout',
      },
      catalog
    );
    expect(unlistedMap.stateSupported).toBe(false);
    expect(unlistedMap.tiers[1].records).toHaveLength(0);
    expect(unlistedMap.tiers[1].unavailableStateWarning).toMatch(/No verified state-level/i);
  });

  it('supports plain-language synonym search, combinable filters, and deterministic ranking', () => {
    const catalog = buildCatalogIndex(MEDICINE_STOCKOUT_SOURCE_CATALOG, {
      referenceDate: '2026-12-28',
    }).records;

    const tbRes = searchMedicineRecords(catalog, { query: 'tb', sortBy: 'relevance' });
    expect(tbRes.items.some((r) => r.id === 'HMS-IN-VERT-004')).toBe(true);
    expect(tbRes.rankingExplanation).toMatch(/deterministically/i);

    const idRes = searchMedicineRecords(catalog, { recordId: 'HMS-TN-TNMS-010' });
    expect(idRes.items.map((r) => r.id)).toEqual(['HMS-TN-TNMS-010']);

    const tierSorted = searchMedicineRecords(catalog, { sortBy: 'id_asc' });
    const ids = tierSorted.items.map((r) => r.id);
    expect(ids).toEqual([...ids].sort((a, b) => a.localeCompare(b)));

    expect(MEDICINE_SUPPORTED_STATES).toContain('Tamil Nadu');
  });

  it('refuses clinical substitution prompts, screens PII, detects timeline conflicts, and filters verified citations in summaries', () => {
    const clinicalPrompt = detectClinicalAdvicePrompt({
      userNotes: 'Which medicine can I take instead of metformin?',
    });
    expect(clinicalPrompt.blocked).toBe(true);

    const pii = scanForSensitiveInput('ABHA 12-3456-7890-1234 and phone 9876543210');
    expect(pii.hasSensitive).toBe(true);

    const plan = evaluateStockoutPlan({
      state: 'Delhi',
      facilityTier: 'unknown',
      issueType: 'offered_unprescribed_substitution',
      substitutionObserved: 'Different active salt / therapeutic class suggested (clinical decision required)',
      naEndorsement: 'NA stamp refused or counter gave verbal refusal only',
      prescriptionDate: '2026-12-25',
      visitDate: '2026-12-20',
      userNotes: 'Substitute my tablet please',
    });
    expect(plan.clinicalBlocked).toBe(true);
    expect(plan.timelineConflicts.length).toBeGreaterThan(0);
    expect(plan.warnings.join(' ')).toMatch(/NA stamp/i);

    const catalog = buildCatalogIndex(
      [VALID_SYNTHETIC_RECORD, FIXTURE_STALE_SOURCE, FIXTURE_UNAVAILABLE_AUTHORITY],
      { referenceDate: '2026-12-28' }
    ).records;
    const summary = generateStockoutSummary(
      {
        state: 'Maharashtra',
        facilityTier: 'district_hospital',
        issueType: 'formulary_counter_stockout',
        visitDate: '2026-12-27',
        userNotes: 'Counter reported generic stockout.',
      },
      plan,
      [],
      catalog
    );
    expect(summary).toContain('HMS-MH-TEST-901');
    expect(summary).not.toContain('HMS-MH-STALE-905');
    expect(summary).not.toContain('HMS-XX-UNAV-909');
  });

  it('validates corrections, review state transitions, and field-level audit diffs', () => {
    expect(
      validateCorrectionPayload({
        submissionKind: 'classification_appeal',
        appealTarget: 'substitution_boundary_guidance',
        reason: 'substitution_boundary_clarification',
        note: 'Counter offered different strength without doctor note.',
      }).valid
    ).toBe(true);

    expect(
      validateCorrectionPayload({
        submissionKind: 'source_correction',
        reason: 'broken_official_link',
        note: 'Suggest substitute medicine for diabetes please.',
      }).valid
    ).toBe(false);

    expect(
      validateReviewTransition(
        { recordId: 'HMS-IN-NLEM-001', action: 'approve', reason: 'Verified active' },
        { verificationStatus: 'retired' }
      ).valid
    ).toBe(false);

    const diffs = computeRecordDiff(VALID_SYNTHETIC_RECORD, {
      ...VALID_SYNTHETIC_RECORD,
      verificationStatus: 'retired',
    });
    expect(diffs).toEqual([
      { field: 'verificationStatus', from: 'verified', to: 'retired' },
    ]);
  });
});
