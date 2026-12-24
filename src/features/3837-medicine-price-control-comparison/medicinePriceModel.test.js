import { describe, expect, it, vi } from 'vitest';
import {
  BOARD_SCHEMA_VERSION,
  NON_CLINICAL_NOTICE,
  NON_GUARANTEE_NOTICE,
  buildAuditableCorrectionLedger,
  buildAvailabilityGapSummary,
  buildMedicineBoardSnapshot,
  buildPrintableEvidenceSummary,
  compareFormulationAndPrice,
  evaluateSourceStatus,
  isOfficialMedicineUrl,
  isRealDate,
  scanSensitiveMedicineInput,
  validateAuthorityServiceRecord,
  validatePriceNotificationRecord,
} from './medicinePriceModel.js';
import {
  DOCUMENT_CHECKLIST_ITEMS,
  EDGE_CASE_FIXTURES,
  FIXTURE_REFERENCE_NOW,
  MEDICINE_AUTHORITIES,
  PRICE_NOTIFICATIONS,
} from './__fixtures__/medicinePriceFixtures.js';
import {
  MEDICINE_PRICE_STORAGE_KEY,
  createInitialProgress,
  deleteMedicinePriceProgress,
  exportMedicineDraftJson,
  importMedicineDraftJson,
  readMedicinePriceProgress,
  saveMedicinePriceProgress,
} from './medicinePriceStorage.js';

describe('medicinePriceModel (#3837)', () => {
  it('validates all curated authority/service and price notification fixtures', () => {
    MEDICINE_AUTHORITIES.forEach((auth) => {
      expect(validateAuthorityServiceRecord(auth, { now: FIXTURE_REFERENCE_NOW })).toEqual([]);
    });
    PRICE_NOTIFICATIONS.forEach((note) => {
      expect(validatePriceNotificationRecord(note, { now: FIXTURE_REFERENCE_NOW })).toEqual([]);
    });
  });

  it('enforces official HTTPS .gov.in/.nic.in URLs, real calendar dates, and valid jurisdictions', () => {
    expect(isOfficialMedicineUrl('https://nppaipdms.gov.in/')).toBe(true);
    expect(isOfficialMedicineUrl('https://www.nppaindia.nic.in/')).toBe(true);
    expect(isOfficialMedicineUrl('http://nppa.gov.in/')).toBe(false);
    expect(isOfficialMedicineUrl('https://nppa.gov.in.evil.example/')).toBe(false);
    expect(isOfficialMedicineUrl('https://user:pass@nppa.gov.in/')).toBe(false);

    expect(isRealDate('2025-02-29')).toBe(false);
    expect(isRealDate('2024-02-29')).toBe(true);

    const invalid = {
      ...PRICE_NOTIFICATIONS[1],
      schemeYear: 'bad',
      effectiveFrom: '2026-06-01',
      effectiveTo: '2026-05-01',
      jurisdiction: { level: 'state', states: [] },
      availabilityLayers: { liveStockClaimed: true },
      source: { ...PRICE_NOTIFICATIONS[1].source, verifiedAt: '2030-01-01T00:00:00Z' },
    };
    const errors = validatePriceNotificationRecord(invalid, { now: FIXTURE_REFERENCE_NOW });
    expect(errors.some((e) => e.includes('schemeYear'))).toBe(true);
    expect(errors.some((e) => e.includes('effectiveTo'))).toBe(true);
    expect(errors.some((e) => e.includes('jurisdiction'))).toBe(true);
    expect(errors.some((e) => e.includes('liveStockClaimed'))).toBe(true);
    expect(errors.some((e) => e.includes('verifiedAt'))).toBe(true);
  });

  it('evaluates exact millisecond boundaries for expired, stale, broken, and unverified sources', () => {
    const source = {
      sourceTitle: 'NPPA Order',
      issuingAuthority: 'NPPA',
      sourceUrl: 'https://nppa.gov.in/',
      verifiedAt: '2026-12-01T00:00:00Z',
      linkStatus: 'active',
      freshnessDays: 10,
    };
    const verifiedMs = Date.parse(source.verifiedAt);
    expect(evaluateSourceStatus(source, { now: verifiedMs + 10 * 86400000 }).status).toBe('current');
    expect(evaluateSourceStatus(source, { now: verifiedMs + 10 * 86400000 + 1 }).status).toBe('stale');

    const endOfDayMs = Date.parse('2026-12-15T23:59:59.999Z');
    const longFreshness = { ...source, freshnessDays: 30 };
    expect(evaluateSourceStatus(longFreshness, { now: endOfDayMs, effectiveTo: '2026-12-15' }).status).toBe('current');
    expect(evaluateSourceStatus(longFreshness, { now: endOfDayMs + 1, effectiveTo: '2026-12-15' }).status).toBe(
      'expired'
    );
    expect(evaluateSourceStatus({ ...source, linkStatus: 'broken' }, { now: verifiedMs }).status).toBe('broken_link');
    expect(evaluateSourceStatus({ ...source, linkStatus: 'unverified' }, { now: verifiedMs }).status).toBe(
      'unverified'
    );
  });

  it('handles changed notices, expired records, duplicates, unavailable services, and conflicts in snapshot', () => {
    const snapshot = buildMedicineBoardSnapshot(
      {
        authorities: [...MEDICINE_AUTHORITIES, MEDICINE_AUTHORITIES[0]],
        notifications: [
          ...PRICE_NOTIFICATIONS,
          ...EDGE_CASE_FIXTURES.conflictingNotifications.slice(1),
          ...EDGE_CASE_FIXTURES.unavailableAndMissing,
          ...EDGE_CASE_FIXTURES.duplicateNotifications.slice(1),
        ],
      },
      { now: FIXTURE_REFERENCE_NOW }
    );

    expect(snapshot.archivedNotifications.some((n) => n.id === 'nppa-atorvastatin-10mg-v1' && n.archivedBecause === 'corrected')).toBe(true);
    expect(snapshot.archivedNotifications.some((n) => n.id === 'expired-covid-repurposed-ceiling-2024' && n.archivedBecause === 'expired')).toBe(true);
    expect(snapshot.currentNotifications.some((n) => n.id === 'nppa-atorvastatin-10mg-v2' && n.isChangedNotice)).toBe(true);
    expect(snapshot.currentNotifications.some((n) => n.id === 'broken-link-portal-down' && n.unavailable)).toBe(true);
    expect(snapshot.currentNotifications.some((n) => n.id === 'missing-price-data-record' && n.dataStatus === 'missing')).toBe(true);
    expect(snapshot.duplicateRecords.length).toBeGreaterThanOrEqual(3);
    expect(snapshot.conflicts.some((c) => c.type === 'price_or_schedule_conflict')).toBe(true);
    expect(snapshot.conflicts.some((c) => c.type === 'conflicting_duplicate')).toBe(true);
  });

  it('normalizes pack sizes, computes pro-rata & GST distinctions, refuses mismatches, and enforces clinical/privacy guardrails', () => {
    const atorvastatin = PRICE_NOTIFICATIONS[1]; // 5.79 excl GST + 12% GST = 6.48/unit -> 64.80 for 10, 97.20 for 15

    // 15-tablet strip normalized against 10-tablet notification + loose 4-tablet purchase
    const cmp = compareFormulationAndPrice(
      {
        saltName: 'Atorvastatin',
        strength: '10 mg',
        dosageForm: 'tablet',
        combinationType: 'single',
        printedPackMrp: 120,
        printedPackUnits: 15,
        purchasedUnits: 4,
        amountCharged: 60,
      },
      atorvastatin,
      { now: FIXTURE_REFERENCE_NOW }
    );
    expect(cmp.ok).toBe(true);
    expect(cmp.equivalenceStatus).toBe('exact_match');
    expect(cmp.printedPerUnitMrp).toBe(8);
    expect(cmp.expectedProRataMrp).toBe(32);
    expect(cmp.retailExcessOverMrp).toBe(28);
    expect(cmp.primaryScenario).toBe('cut_strip_pro_rata_error');
    expect(cmp.ceilingAnalysis.ceilingPerUnitInclGst).toBe(6.48);
    expect(cmp.ceilingAnalysis.ceilingForPrintedPackInclGst).toBe(97.2);
    expect(cmp.ceilingAnalysis.packMrpExceedsCeiling).toBe(true);
    expect(cmp.outcomeGuaranteed).toBe(false);
    expect(cmp.nonGuaranteeNotice).toBe(NON_GUARANTEE_NOTICE);

    // Mismatched strength/dosage form rejected cleanly
    const mismatch = compareFormulationAndPrice(
      {
        saltName: 'Atorvastatin',
        strength: '20 mg',
        dosageForm: 'sr_er_tablet',
        printedPackMrp: 90,
        printedPackUnits: 10,
        amountCharged: 90,
      },
      atorvastatin,
      { now: FIXTURE_REFERENCE_NOW }
    );
    expect(mismatch.equivalenceStatus).toBe('mismatch_do_not_compare');
    expect(mismatch.ceilingAnalysis).toBeNull();

    // Clinical substitution prompt refused
    const clinicalPrompt = compareFormulationAndPrice(
      {
        printedPackMrp: 60,
        printedPackUnits: 10,
        amountCharged: 60,
        notes: 'Which alternative brand should I take and should I reduce dose?',
      },
      atorvastatin,
      { now: FIXTURE_REFERENCE_NOW }
    );
    expect(clinicalPrompt.clinicalAdviceRefused).toBe(true);
    expect(clinicalPrompt.nonClinicalNotice).toBe(NON_CLINICAL_NOTICE);

    // Sensitive OTP/Aadhaar blocked
    const otpBlocked = compareFormulationAndPrice(
      {
        printedPackMrp: 60,
        printedPackUnits: 10,
        amountCharged: 60,
        notes: 'My OTP is 445566 and Aadhaar 1234 5678 9012',
      },
      atorvastatin,
      { now: FIXTURE_REFERENCE_NOW }
    );
    expect(otpBlocked.ok).toBe(false);
    expect(otpBlocked.errorCode).toBe('sensitive_input_blocked');
  });

  it('enforces privacy-by-default storage consent, revision-change invalidation, <5 suppression, and printable summaries', () => {
    const store = new Map();
    const mockStorage = {
      getItem: vi.fn((k) => store.get(k) || null),
      setItem: vi.fn((k, v) => store.set(k, String(v))),
      removeItem: vi.fn((k) => store.delete(k)),
    };

    const note = PRICE_NOTIFICATIONS[1];
    const initial = createInitialProgress(note);
    saveMedicinePriceProgress(initial, mockStorage);
    expect(store.size).toBe(0); // memory-only when consentGranted is false

    expect(() =>
      saveMedicinePriceProgress({ ...initial, consentGranted: true, notes: 'password=secret123' }, mockStorage)
    ).toThrow();

    const saved = saveMedicinePriceProgress(
      {
        ...initial,
        consentGranted: true,
        stage: 'prepare_evidence_checklist',
        completedChecklistIds: ['chk-pack-mrp-photo'],
        notes: 'Checked strip count on counter.',
      },
      mockStorage
    );
    expect(saved.consentGranted).toBe(true);
    expect(readMedicinePriceProgress(mockStorage).completedChecklistIds).toEqual(['chk-pack-mrp-photo']);

    // Draft export & import against changed notification resets checklist ticks
    const draftJson = exportMedicineDraftJson(saved, PRICE_NOTIFICATIONS[0]);
    expect(JSON.parse(draftJson).schemaVersion).toBe(BOARD_SCHEMA_VERSION);
    const restored = importMedicineDraftJson(draftJson, PRICE_NOTIFICATIONS[1]);
    expect(restored.sourceChanged).toBe(true);
    expect(restored.progress.completedChecklistIds).toEqual([]);
    expect(restored.progress.stage).toBe('verify_label_and_batch');

    deleteMedicinePriceProgress(mockStorage);
    expect(mockStorage.removeItem).toHaveBeenCalledWith(MEDICINE_PRICE_STORAGE_KEY);

    // Aggregate <5 suppression check
    const fourReports = Array.from({ length: 4 }, () => ({
      jurisdictionLabel: 'Rajasthan',
      category: 'overcharge_above_mrp',
      status: 'pending_review',
    }));
    const suppressed = buildAvailabilityGapSummary(fourReports);
    expect(suppressed.aggregates[0].suppressed).toBe(true);
    expect(suppressed.aggregates[0].countDisplay).toBe('fewer than 5');

    const fiveReports = [
      ...fourReports,
      { jurisdictionLabel: 'Rajasthan', category: 'overcharge_above_mrp', status: 'pending_review' },
    ];
    const shown = buildAvailabilityGapSummary(fiveReports);
    expect(shown.aggregates[0].suppressed).toBe(false);
    expect(shown.aggregates[0].countDisplay).toBe('5');

    const summary = buildPrintableEvidenceSummary({
      notification: note,
      progress: saved,
      checklistItems: DOCUMENT_CHECKLIST_ITEMS,
      notes: 'Call 9876543210 for follow up',
    });
    expect(summary).toContain('National');
    expect(summary).toContain('2026-27');
    expect(summary).toContain('[FILL OFFLINE]');
    expect(summary).toContain('[REDACTED_PHONE]');
    expect(summary).not.toContain('9876543210');

    const ledger = buildAuditableCorrectionLedger(PRICE_NOTIFICATIONS, [
      {
        recordId: 'MPC-1234-ABCD',
        timestamp: '2026-12-23T11:00:00Z',
        reviewerId: 'admin_1',
        previousStatus: 'pending_review',
        nextStatus: 'approved',
        reason: 'Verified against S.O. 1618(E)',
        jurisdictionLabel: 'National',
        schemeYear: '2026-27',
      },
    ]);
    expect(ledger[0].recordId).toBe('MPC-1234-ABCD');
    expect(scanSensitiveMedicineInput({ note: 'ABHA 12-3456-7890-1234' }).safe).toBe(false);
  });
});
