import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_LEVELS,
  BINDING_NATURE,
  DEFAULT_REFERENCE_DATE,
  OFFICIAL_SOURCES,
  SOURCE_REVIEW_STATES,
  buildStructuredSummaryDraft,
  compareMeterReadingsAndBills,
  computeStableId,
  createDefaultFilters,
  createSourceGovernanceEngine,
  evaluateSourceFreshness,
  exportEvidenceChecklistBundle,
  hasForbiddenUtilityPII,
  migrateUtilityMeterState,
  prepareSummarySharePayload,
  projectPublicSources,
  rollbackUtilityMeterState,
  searchAndFilterEvidenceWorkspace,
  validateAndPrepareEvidenceFile,
  validateAuthorityMapping,
  validateInspectionRecord,
  validateMeterReadingEntry,
  validateOfficialUrl,
  validateSourceRecord,
  validateUtilityCaseIntake,
} from './utilityMeterEvidenceService.js';
import {
  INVALID_UPLOAD_FIXTURES,
  PROHIBITED_PII_SAMPLES,
  SAMPLE_INSPECTION_RECORD,
  STALE_AND_CONFLICTING_SOURCES,
  VALID_METER_TIMELINE_ELECTRICITY,
  VALID_METER_TIMELINE_WATER,
} from '../data/__fixtures__/utilityMeterEvidenceFixtures.js';

describe('utilityMeterEvidenceService (#4351)', () => {
  it('validates official URLs, dates, authority mappings, and complete source records', () => {
    expect(validateOfficialUrl('https://www.merc.gov.in/regulations').ok).toBe(true);
    expect(validateOfficialUrl('http://www.merc.gov.in/regulations').ok).toBe(false);
    expect(validateOfficialUrl('https://bit.ly/abc').ok).toBe(false);
    expect(validateOfficialUrl('https://127.0.0.1/test').ok).toBe(false);

    expect(validateAuthorityMapping('central', 'auth-mop-cea').ok).toBe(true);
    expect(validateAuthorityMapping('municipal', 'auth-mop-cea').ok).toBe(false);
    expect(validateAuthorityMapping('unknown_tier', '').ok).toBe(false);

    expect(AUTHORITY_LEVELS.map((l) => l.id)).toEqual([
      'central',
      'state',
      'district',
      'municipal',
      'institutional',
    ]);

    for (const src of OFFICIAL_SOURCES) {
      expect(validateSourceRecord(src).ok, src.id).toBe(true);
    }

    const badSource = validateSourceRecord({
      id: 'BAD ID',
      sourceName: 'Hi',
      authority: '',
      authorityLevel: 'state',
      jurisdiction: '',
      url: 'http://bit.ly/123',
      issueDate: '2026-02-30',
      lastCheckedAt: '2025-01-01',
      bindingNature: 'invalid',
      reviewStatus: 'unknown',
    });
    expect(badSource.ok).toBe(false);
    expect(badSource.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('detects stale sources, conflicting rules, incomplete fields, and unverified submissions', () => {
    const [staleSrc, conflictIncompleteSrc] = STALE_AND_CONFLICTING_SOURCES;
    const staleEval = evaluateSourceFreshness(staleSrc, DEFAULT_REFERENCE_DATE);
    expect(staleEval.isStale).toBe(true);
    expect(staleEval.needsCautionBanner).toBe(true);

    const conflictEval = evaluateSourceFreshness(conflictIncompleteSrc, DEFAULT_REFERENCE_DATE);
    expect(conflictEval.isUnverified).toBe(true);
    expect(conflictEval.hasConflict).toBe(true);
    expect(conflictEval.missingFields).toContain('lastCheckedAt');
    expect(conflictEval.missingFields).toContain('circularNumber');
  });

  it('rejects prohibited PII and unmasked consumer account numbers across inputs', () => {
    for (const sample of Object.values(PROHIBITED_PII_SAMPLES)) {
      expect(hasForbiddenUtilityPII(sample), sample).toBe(true);
    }
    const badIntake = validateUtilityCaseIntake({
      utilityType: 'electricity',
      jurisdiction: 'Delhi',
      maskedConsumerRef: '908172635412',
    });
    expect(badIntake.ok).toBe(false);

    const badReading = validateMeterReadingEntry({
      readingDate: '2026-12-01',
      meterValue: 100,
      billedUnits: 50,
      billedAmountInr: 400,
      billNumberMasked: 'CA-987654321',
    });
    expect(badReading.ok).toBe(false);
  });

  it('compares chronological electricity and water readings transparently without accusing fraud', () => {
    const elec = compareMeterReadingsAndBills(
      VALID_METER_TIMELINE_ELECTRICITY,
      [SAMPLE_INSPECTION_RECORD],
      'electricity'
    );
    expect(elec.hasComparison).toBe(true);
    expect(elec.metrics.consecutiveEstimatedCount).toBe(2);
    expect(elec.metrics.regressionCount).toBe(1);
    expect(elec.findings.some((f) => f.code === 'consecutive_provisional_cycles')).toBe(true);
    expect(elec.findings.some((f) => f.code === 'dial_lower_than_prior_billed_reading')).toBe(true);
    expect(elec.findings.some((f) => f.code === 'billed_exceeds_actual_dial_delta')).toBe(true);
    expect(elec.summaryText.toLowerCase()).not.toContain('fraud');

    const water = compareMeterReadingsAndBills(VALID_METER_TIMELINE_WATER, [], 'water');
    expect(water.unitLabel).toBe('kL');
    expect(water.findings.some((f) => f.code === 'billed_exceeds_actual_dial_delta')).toBe(true);
  });

  it('supports multi-filter search, transparent ordering, and one-step filter reset', () => {
    const defaults = createDefaultFilters();
    const res1 = searchAndFilterEvidenceWorkspace({
      ...defaults,
      utilityType: 'electricity',
      bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
      sortBy: 'authority_level',
    });
    expect(res1.results.length).toBeGreaterThan(0);
    expect(res1.results.every((r) => r.bindingNature === BINDING_NATURE.BINDING_REQUIREMENT)).toBe(true);
    expect(res1.sortOrderReason).toContain('Central -> State');

    const empty = searchAndFilterEvidenceWorkspace({ ...defaults, query: 'nonexistent-utility-token-xyz' });
    expect(empty.results).toHaveLength(0);
  });

  it('rejects unsafe/disguised/encrypted uploads and strips metadata on clean files with consent', async () => {
    const noConsent = await validateAndPrepareEvidenceFile({
      fileName: 'meter.png',
      declaredType: 'image/png',
      bytes: INVALID_UPLOAD_FIXTURES.minimalValidPngBytes,
      consentAccepted: false,
    });
    expect(noConsent.ok).toBe(false);
    expect(noConsent.code).toBe('CONSENT_REQUIRED');

    const disguised = await validateAndPrepareEvidenceFile({
      fileName: 'meter.png',
      declaredType: 'image/png',
      bytes: INVALID_UPLOAD_FIXTURES.disguisedExecutable,
      consentAccepted: true,
    });
    expect(disguised.ok).toBe(false);

    const encryptedPdf = await validateAndPrepareEvidenceFile({
      fileName: 'bill.pdf',
      declaredType: 'application/pdf',
      bytes: INVALID_UPLOAD_FIXTURES.encryptedPdfBytes,
      consentAccepted: true,
    });
    expect(encryptedPdf.ok).toBe(false);
    expect(encryptedPdf.code).toBe('pdf_encrypted');

    const activePdf = await validateAndPrepareEvidenceFile({
      fileName: 'bill.pdf',
      declaredType: 'application/pdf',
      bytes: INVALID_UPLOAD_FIXTURES.activeScriptPdfBytes,
      consentAccepted: true,
    });
    expect(activePdf.ok).toBe(false);
    expect(activePdf.code).toBe('pdf_active_content');

    const cleanPng = await validateAndPrepareEvidenceFile({
      fileName: 'meter-dial.png',
      declaredType: 'image/png',
      bytes: INVALID_UPLOAD_FIXTURES.minimalValidPngBytes,
      consentAccepted: true,
    });
    expect(cleanPng.ok).toBe(true);
    expect(cleanPng.attachment.sha256).toBeTruthy();

    const duplicate = await validateAndPrepareEvidenceFile({
      fileName: 'meter-dial-copy.png',
      declaredType: 'image/png',
      bytes: INVALID_UPLOAD_FIXTURES.minimalValidPngBytes,
      existingAttachments: [cleanPng.attachment],
      consentAccepted: true,
    });
    expect(duplicate.ok).toBe(false);
    expect(duplicate.code).toBe('duplicate');
  });

  it('enforces source-review queue transitions, duplicate prevention, appeals, and audit chain', () => {
    const engine = createSourceGovernanceEngine({
      now: () => '2026-12-23T11:00:00.000Z',
    });

    const sub = engine.submitFlagOrCorrection(
      {
        sourceId: 'src-merc-supply-code',
        submissionType: 'stale_or_conflict',
        jurisdiction: 'Maharashtra',
        reportedIssue: 'MERC check date is older than 90 days; verify 2026 smart meter order.',
        proposedUrl: 'https://www.merc.gov.in/regulations/',
      },
      { id: 'citizen_1', role: 'citizen' }
    );
    expect(sub.submission.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);
    expect(sub.submission.bindingNature).toBe(BINDING_NATURE.UNVERIFIED_SUBMISSION);

    // Duplicate prevention
    expect(() =>
      engine.submitFlagOrCorrection(
        {
          sourceId: 'src-merc-supply-code',
          submissionType: 'stale_or_conflict',
          jurisdiction: 'Maharashtra',
          reportedIssue: 'MERC check date is older than 90 days; verify 2026 smart meter order.',
          proposedUrl: 'https://www.merc.gov.in/regulations/',
        },
        { id: 'citizen_1', role: 'citizen' }
      )
    ).toThrow(/already been logged/i);

    // Citizen cannot moderate
    expect(() =>
      engine.moderateItem(
        { id: 'citizen_1', role: 'citizen' },
        { targetKind: 'submission', targetId: sub.submission.id, decision: SOURCE_REVIEW_STATES.REJECTED, reason: 'No link' }
      )
    ).toThrow();

    // Admin rejects, citizen appeals
    const rejected = engine.moderateItem(
      { id: 'admin_1', role: 'admin' },
      { targetKind: 'submission', targetId: sub.submission.id, decision: SOURCE_REVIEW_STATES.REJECTED, reason: 'Needs exact order no' }
    );
    expect(rejected.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.REJECTED);

    const appealed = engine.appealModeration(
      { id: 'citizen_1', role: 'citizen' },
      { targetKind: 'submission', targetId: sub.submission.id, reason: 'Added MERC case order number 42 of 2026' }
    );
    expect(appealed.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const audit = engine.getAuditLog({ id: 'admin_1', role: 'admin' });
    expect(audit).toHaveLength(3);
    expect(audit[1].prevHash).toBe(audit[0].entryHash);
    expect(audit[2].prevHash).toBe(audit[1].entryHash);
  });

  it('requires user review before copying summary and preserves citations in exports', () => {
    const comparison = compareMeterReadingsAndBills(VALID_METER_TIMELINE_ELECTRICITY, [SAMPLE_INSPECTION_RECORD], 'electricity');
    const summary = buildStructuredSummaryDraft({
      intake: { utilityType: 'electricity', jurisdiction: 'Delhi', maskedConsumerRef: 'XXXX-4821' },
      comparison,
      inspections: [SAMPLE_INSPECTION_RECORD],
      citedSources: projectPublicSources(OFFICIAL_SOURCES).slice(0, 2),
    });
    expect(summary).toContain('DISCLAIMER:');
    expect(summary).toContain('Last Checked:');

    expect(prepareSummarySharePayload({ summaryText: summary, reviewedByUser: false }).ok).toBe(false);
    expect(prepareSummarySharePayload({ summaryText: summary, reviewedByUser: true, citedSources: OFFICIAL_SOURCES }).ok).toBe(true);

    const bundle = exportEvidenceChecklistBundle({
      intake: { utilityType: 'electricity', jurisdiction: 'Delhi', maskedConsumerRef: 'XXXX-4821' },
      comparison,
      inspections: [SAMPLE_INSPECTION_RECORD],
      checkedItemIds: ['chk-chronological-bills'],
      checklistResults: searchAndFilterEvidenceWorkspace(createDefaultFilters()).results,
      citedSources: projectPublicSources(OFFICIAL_SOURCES),
    });
    expect(bundle.markdown).toContain('https://powermin.gov.in');
    expect(bundle.jsonIndex.sources.length).toBeGreaterThan(0);
    expect(computeStableId('rd', ['a', 1])).toBe(computeStableId('rd', ['a', 1]));
  });

  it('migrates v0 state cleanly and rolls back to exact snapshot', () => {
    const legacyV0 = {
      utilityType: 'water',
      jurisdiction: 'Delhi',
      maskedConsumerRef: 'XXXX-9911',
      consentGranted: true,
      readings: VALID_METER_TIMELINE_WATER,
    };
    const migrated = migrateUtilityMeterState(legacyV0);
    expect(migrated.schemaVersion).toBe('utility-meter-evidence/v1');
    expect(migrated.intake.utilityType).toBe('water');
    expect(migrated.readings).toHaveLength(3);

    const rolledBack = rollbackUtilityMeterState(migrated);
    expect(rolledBack).toEqual(legacyV0);

    expect(validateInspectionRecord({ inspectionDate: '2026-12-10', authorityName: 'DJB ZRO', status: 'site_inspection_completed' }).ok).toBe(true);
  });
});
