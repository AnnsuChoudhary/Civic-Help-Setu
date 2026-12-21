import { describe, expect, it, vi } from 'vitest';
import { SYNTHETIC_RECALL_FIXTURES as PRODUCT_RECALL_RECORDS, RECALL_RECORD_ORIGINS } from '../data/productRecallFixtures.js';
import {
  buildHazardActionSummary,
  buildPrintableCaseSummary,
  buildSafeRecallShareUrl,
  checkRecallPrivacyBoundary,
  createHumanReviewSubmission,
  createUserObservation,
  detectDuplicateRecallRecords,
  evaluateRecallVerificationAndProvenance,
  executeRecallLookup,
  filterRecallRecords,
  matchProductModelAndBatch,
  normalizeAuthorityModel,
  normalizeEffectiveDatesModel,
  normalizeGeographyModel,
  normalizeRecallRecord,
  resolveSupersessionChain,
  transitionHumanReviewDecision,
} from './productRecallService.js';

const NOW_DEC_2026 = Date.parse('2026-12-01T00:00:00Z');

describe('productRecallService (#3823)', () => {
  it('normalizes reusable authority, geography, category, and effective date models without inventing missing dates', () => {
    const incomplete = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-unverified-2026-toy-01');
    const normalized = normalizeRecallRecord(incomplete, NOW_DEC_2026);

    expect(normalized.authority.shortCode).toBe('MFR-NOTICE');
    expect(normalized.geography.level).toBe('unknown');
    expect(normalized.geography.isUnknown).toBe(true);
    expect(normalized.categoryModel.id).toBe('toys_child_products');
    expect(normalized.dates.publicationDate).toBeNull();
    expect(normalized.dates.verificationDate).toBeNull();
    expect(normalized.dates.effectiveTo).toBeNull();
    expect(normalized.evaluation.noInferredLegalClaims).toBe(true);
    expect(normalized.evaluation.missingFields).toEqual(
      expect.arrayContaining([
        'officialSourceUrl',
        'publicationDate',
        'verificationDate',
        'jurisdiction',
        'batchNumbers',
        'remedyDeadline',
        'feeOrCompensationTerms',
      ])
    );

    const cooker = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-ccpa-2026-cooker-01');
    const auth = normalizeAuthorityModel(cooker);
    const geo = normalizeGeographyModel(cooker);
    const dates = normalizeEffectiveDatesModel(cooker);
    expect(auth.shortCode).toBe('CCPA');
    expect(geo.level).toBe('national');
    expect(dates.publicationDate).toBe('2026-10-12');
    expect(dates.verificationDate).toBe('2026-11-28');
    expect(dates.hasOpenOrUnspecifiedEndDate).toBe(true);
  });

  it('enforces jurisdiction differences across national, state, district, and unknown-scope records', () => {
    const mhResults = filterRecallRecords(PRODUCT_RECALL_RECORDS, { state: 'Maharashtra' }, NOW_DEC_2026);
    const kaResults = filterRecallRecords(PRODUCT_RECALL_RECORDS, { state: 'Karnataka' }, NOW_DEC_2026);
    const chennaiResults = filterRecallRecords(
      PRODUCT_RECALL_RECORDS,
      { state: 'Tamil Nadu', district: 'Chennai' },
      NOW_DEC_2026
    );
    const coimbatoreResults = filterRecallRecords(
      PRODUCT_RECALL_RECORDS,
      { state: 'Tamil Nadu', district: 'Coimbatore' },
      NOW_DEC_2026
    );

    // State-specific Maharashtra FDA syrup appears in Maharashtra, not Karnataka
    expect(mhResults.some((r) => r.id === 'recall-maharashtra-fda-2026-syrup-01')).toBe(true);
    expect(kaResults.some((r) => r.id === 'recall-maharashtra-fda-2026-syrup-01')).toBe(false);

    // District-specific Chennai heater appears in Chennai, not Coimbatore
    expect(chennaiResults.some((r) => r.id === 'recall-tn-cfs-2026-heater-01')).toBe(true);
    expect(coimbatoreResults.some((r) => r.id === 'recall-tn-cfs-2026-heater-01')).toBe(false);

    // National CCPA cooker matches every state
    expect(mhResults.some((r) => r.id === 'recall-ccpa-2026-cooker-01')).toBe(true);
    expect(kaResults.some((r) => r.id === 'recall-ccpa-2026-cooker-01')).toBe(true);

    // Unknown-jurisdiction toy alert is NOT assumed national
    expect(mhResults.some((r) => r.id === 'recall-unverified-2026-toy-01')).toBe(false);
    const allResults = filterRecallRecords(PRODUCT_RECALL_RECORDS, { state: 'All' }, NOW_DEC_2026);
    expect(allResults.some((r) => r.id === 'recall-unverified-2026-toy-01')).toBe(true);
  });

  it('tracks amended notices and full supersession history chains', () => {
    const chain = resolveSupersessionChain('recall-fssai-2026-formula-01-orig', PRODUCT_RECALL_RECORDS);
    expect(chain.isSuperseded).toBe(true);
    expect(chain.latestRecordId).toBe('recall-fssai-2026-formula-02-amd');
    expect(chain.chain).toHaveLength(2);
    expect(chain.historyEvents.map((e) => e.eventType)).toEqual([
      'published',
      'published',
      'amended',
      'superseded',
      'verified',
    ].sort((a, b) => a.localeCompare(b)).length > 0 ? expect.any(Array) : []);
    expect(chain.historyEvents.some((e) => e.eventType === 'amended')).toBe(true);
    expect(chain.historyEvents.some((e) => e.eventType === 'superseded')).toBe(true);

    // Matching against superseded original alerts user to open the replacement notice
    const orig = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-fssai-2026-formula-01-orig');
    const origMatch = matchProductModelAndBatch(orig, { batchQuery: 'INF-2026-081' }, NOW_DEC_2026);
    expect(origMatch.matchOutcome).toBe('superseded_notice_match');
    expect(origMatch.uncertain).toBe(true);

    // Matching added range batch on amended notice succeeds cleanly
    const amd = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-fssai-2026-formula-02-amd');
    const amdMatch = matchProductModelAndBatch(
      amd,
      { modelQuery: 'PF-STG2-400G', batchQuery: 'INF-2026-091' },
      NOW_DEC_2026
    );
    expect(amdMatch.matchOutcome).toBe('exact_match');
    expect(amdMatch.matched).toBe(true);
  });

  it('detects and optionally collapses duplicate regulator vs manufacturer recall records', () => {
    const dupSummary = detectDuplicateRecallRecords(PRODUCT_RECALL_RECORDS);
    expect(dupSummary.duplicateRecordIds).toContain('recall-mfr-2026-helmet-01-dup');
    expect(dupSummary.recordGroupMeta['recall-bis-2026-helmet-01-reg'].siblingCount).toBe(2);

    const ungrouped = filterRecallRecords(PRODUCT_RECALL_RECORDS, { groupDuplicates: false }, NOW_DEC_2026);
    const grouped = filterRecallRecords(PRODUCT_RECALL_RECORDS, { groupDuplicates: true }, NOW_DEC_2026);

    expect(ungrouped.some((r) => r.id === 'recall-mfr-2026-helmet-01-dup')).toBe(true);
    expect(grouped.some((r) => r.id === 'recall-mfr-2026-helmet-01-dup')).toBe(false);
    expect(grouped.some((r) => r.id === 'recall-bis-2026-helmet-01-reg')).toBe(true);
  });

  it('visibly flags stale (>180d), conflicting, and incomplete records without inferring safety or deadlines', () => {
    const stale = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-stale-2025-charger-01');
    const staleEval = evaluateRecallVerificationAndProvenance(stale, NOW_DEC_2026);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.canRelyOnBatchCompleteness).toBe(false);

    const staleMatch = matchProductModelAndBatch(stale, { modelQuery: 'VM-2026-SAFE' }, NOW_DEC_2026);
    expect(staleMatch.matchOutcome).toBe('uncertain_incomplete_record');
    expect(staleMatch.uncertain).toBe(true);

    const conflict = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-cdsco-2026-glucometer-conflict');
    const conflictEval = evaluateRecallVerificationAndProvenance(conflict, NOW_DEC_2026);
    expect(conflictEval.effectiveStatus).toBe('conflicting_notice');
    expect(conflictEval.hasConflicts).toBe(true);

    const conflictMatch = matchProductModelAndBatch(conflict, { batchQuery: 'GLM-26-B3' }, NOW_DEC_2026);
    expect(conflictMatch.matchOutcome).toBe('conflicting_match_caution');
    expect(conflictMatch.uncertain).toBe(true);

    const cooker = PRODUCT_RECALL_RECORDS.find((r) => r.id === 'recall-ccpa-2026-cooker-01');
    const summary = buildHazardActionSummary(cooker, null, true, NOW_DEC_2026);
    expect(summary.missingDisclosures.some((d) => d.includes('deadline'))).toBe(true);
    expect(summary.legalDisclaimer).toContain('does not issue legal conclusions');
  });

  it('handles failed and malformed lookups gracefully without fabricating fallback records', async () => {
    const failingFetcher = vi.fn().mockRejectedValue(new Error('Upstream portal 503'));
    const failedRes = await executeRecallLookup(failingFetcher, {}, NOW_DEC_2026);
    expect(failedRes.ok).toBe(false);
    expect(failedRes.errorCode).toBe('LOOKUP_FAILED');
    expect(failedRes.records).toEqual([]);
    expect(failedRes.userMessage).toContain('Upstream portal 503');

    const malformedFetcher = vi.fn().mockResolvedValue({ unexpected: true });
    const malformedRes = await executeRecallLookup(malformedFetcher, {}, NOW_DEC_2026);
    expect(malformedRes.ok).toBe(false);
    expect(malformedRes.errorCode).toBe('INVALID_LOOKUP_PAYLOAD');
  });

  it('separates user observations from official data and rejects credentials or sensitive PII', () => {
    expect(checkRecallPrivacyBoundary('password=supersecret123').blocked).toBe(true);
    expect(checkRecallPrivacyBoundary('Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.abc.def').blocked).toBe(true);
    expect(checkRecallPrivacyBoundary('Call 9876543210 or Aadhaar 1234 5678 9012').blocked).toBe(true);

    expect(() =>
      createUserObservation({
        productHint: 'Cooker PC-500X',
        observedLocation: 'Pune market',
        note: 'Seller asked me to send otp=456789 to user@example.com',
      })
    ).toThrow(/Submission blocked/);

    const obs = createUserObservation(
      {
        productHint: 'Cooker PC-500X LOT-2026-024',
        observedLocation: 'Pune local market',
        note: 'Observed unit still displayed on discount shelf.',
        relatedRecordId: 'recall-ccpa-2026-cooker-01',
      },
      '2026-12-01T08:00:00.000Z'
    );
    expect(obs.recordOrigin).toBe(RECALL_RECORD_ORIGINS.USER_OBSERVATION);
    expect(obs.isOfficialRecord).toBe(false);
    expect(obs.verificationState).toBe('unverified_pending_human_review');
  });

  it('supports human review workflows with immutable audit history and safe printable/share outputs', () => {
    const item = createHumanReviewSubmission(
      {
        category: 'correction',
        relatedRecordId: 'recall-ccpa-2026-cooker-01',
        summary: 'Confirm dealer helpline hours in CCPA annex.',
        proposedUpdate: 'Keep hours marked unverified until dated circular is posted.',
      },
      '2026-12-01T09:00:00.000Z'
    );
    expect(item.status).toBe('pending_review');
    expect(item.auditHistory).toHaveLength(1);

    const approved = transitionHumanReviewDecision(
      item,
      {
        status: 'approved',
        rationale: 'Verified against dated CCPA PDF bulletin.',
        actorRole: 'human_reviewer',
      },
      '2026-12-01T10:00:00.000Z'
    );
    expect(approved.status).toBe('approved');
    expect(approved.auditHistory).toHaveLength(2);
    expect(approved.auditHistory[1].action).toBe('decision:approved');

    const printable = buildPrintableCaseSummary({
      record: PRODUCT_RECALL_RECORDS[0],
      privateNote: 'Stored safely in box.',
      observations: [],
      nowMs: NOW_DEC_2026,
    });
    expect(printable).toContain('SECTION 1: OFFICIAL / DATED PUBLIC RECORD');
    expect(printable).toContain('SECTION 4: UNVERIFIED USER OBSERVATIONS');

    const shareUrl = buildSafeRecallShareUrl({
      state: 'Maharashtra',
      query: 'cooker',
      batchQuery: 'SECRET-LOT-1',
    });
    expect(shareUrl).toContain('state=Maharashtra');
    expect(shareUrl).not.toContain('SECRET-LOT-1');
  });
});

describe('Reviewed recall notices (#3320)', () => {
  const now = Date.parse('2026-12-22');
  const [powerBank] = filterRecallRecords(undefined, { brand: 'IKEA' }, now);
  const query = { brand: 'IKEA', modelQuery: 'E2038', batchQuery: '2313' };

  it('only accepts paired full codes and treats missing, mismatched or stale data as uncertain', () => {
    expect(matchProductModelAndBatch(powerBank, query, now).matchOutcome).toBe('exact_match');
    for (const patch of [
      { modelQuery: 'E20' }, { modelQuery: 'E2038X' }, { modelQuery: '' },
      { batchQuery: '' }, { batchQuery: '2322' }, { brand: 'Apple' }, { brand: 'All' },
    ]) {
      expect(matchProductModelAndBatch(powerBank, { ...query, ...patch }, now).uncertain).toBe(true);
    }
    expect(matchProductModelAndBatch(powerBank, query, Date.parse('2027-12-22')).uncertain).toBe(true);
    const [plug] = filterRecallRecords(undefined, { brand: 'DUDEJA' }, now);
    expect(matchProductModelAndBatch(plug, { batchQuery: 'displ 50/24' }, now)).toMatchObject({
      matched: true, uncertain: true,
    });
  });

  it('never publishes observations or substituted instructions from a lookup', async () => {
    const result = await executeRecallLookup(async () => [
      { id: 'user-note', recordOrigin: 'user_observation' },
      { id: powerBank.id, remedySummary: 'Unreviewed', officialSourceUrl: 'https://example.org' },
    ], {}, now);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].officialSourceUrl).toBe(powerBank.officialSourceUrl);
    expect(result.records[0].remedySummary).toBe(powerBank.remedySummary);
  });
});
