import { describe, expect, it } from 'vitest';
import {
  EXPLORER_SCHEMA_VERSION,
  NON_CLINICAL_NOTICE,
  NON_GUARANTEE_NOTICE,
  buildAuditableCorrectionLedger,
  buildClinicalExplorerSnapshot,
  buildDisclosureGapSummary,
  buildPrintableDisclosureSummary,
  evaluateFacilityDisclosureAndDuplicates,
  evaluateSourceStatus,
  isOfficialEstablishmentUrl,
  isRealDate,
  scanSensitiveEstablishmentInput,
  validateAuthorityRecord,
  validateFacilityDisclosureRecord,
} from './clinicalEstablishmentExplorerModel.js';
import {
  DISCLOSURE_CHECKLIST_ITEMS,
  EDGE_CASE_FIXTURES,
  FACILITY_DISCLOSURE_RECORDS,
  FIXTURE_REFERENCE_NOW,
  REGISTERING_AUTHORITIES,
} from './__fixtures__/clinicalEstablishmentFixtures.js';
import {
  CLINICAL_EXPLORER_STORAGE_KEY,
  createInitialProgress,
  deleteClinicalExplorerProgress,
  exportEstablishmentDraftJson,
  importEstablishmentDraftJson,
  readClinicalExplorerProgress,
  saveClinicalExplorerProgress,
} from './clinicalEstablishmentExplorerStorage.js';
import { STORAGE_INVENTORY_ALLOWLIST } from '../../services/sensitiveStorageGuardService.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

describe('clinicalEstablishmentExplorerModel (#3836)', () => {
  it('validates all curated registering authorities and facility disclosure fixtures', () => {
    REGISTERING_AUTHORITIES.forEach((auth) => {
      expect(validateAuthorityRecord(auth, { now: FIXTURE_REFERENCE_NOW }), auth.id).toEqual([]);
    });
    FACILITY_DISCLOSURE_RECORDS.forEach((fac) => {
      expect(validateFacilityDisclosureRecord(fac, { now: FIXTURE_REFERENCE_NOW }), fac.id).toEqual([]);
    });
  });

  it('enforces official HTTPS .gov.in/.nic.in URLs, real dates, jurisdictions, and forbids live-bed or quality claims', () => {
    expect(isOfficialEstablishmentUrl('https://www.clinicalestablishments.gov.in/')).toBe(true);
    expect(isOfficialEstablishmentUrl('https://lucknow.nic.in/')).toBe(true);
    expect(isOfficialEstablishmentUrl('http://clinicalestablishments.gov.in/')).toBe(false);
    expect(isOfficialEstablishmentUrl('https://clinicalestablishments.gov.in.attacker.example/')).toBe(false);
    expect(isOfficialEstablishmentUrl('https://user:pass@dgmhup.gov.in/')).toBe(false);

    expect(isRealDate('2025-02-29')).toBe(false);
    expect(isRealDate('2024-02-29')).toBe(true);

    const invalid = {
      ...FACILITY_DISCLOSURE_RECORDS[1],
      schemeYear: 'bad-year',
      effectiveFrom: '2026-06-01',
      effectiveTo: '2026-05-01',
      jurisdiction: { level: 'state', states: [] },
      liveBedAvailabilityClaimed: true,
      clinicalQualityRatingClaimed: true,
      source: { ...FACILITY_DISCLOSURE_RECORDS[1].source, verifiedAt: '2030-01-01T00:00:00Z' },
    };
    const errors = validateFacilityDisclosureRecord(invalid, { now: FIXTURE_REFERENCE_NOW });
    expect(errors.some((e) => e.includes('schemeYear'))).toBe(true);
    expect(errors.some((e) => e.includes('effectiveTo'))).toBe(true);
    expect(errors.some((e) => e.includes('jurisdiction'))).toBe(true);
    expect(errors.some((e) => e.includes('liveBedAvailabilityClaimed'))).toBe(true);
    expect(errors.some((e) => e.includes('clinicalQualityRatingClaimed'))).toBe(true);
    expect(errors.some((e) => e.includes('verifiedAt'))).toBe(true);
  });

  it('evaluates exact millisecond boundaries for expired, stale, broken, and unverified sources', () => {
    const source = {
      sourceTitle: 'CEA State Notice',
      issuingAuthority: 'MoHFW',
      sourceUrl: 'https://www.clinicalestablishments.gov.in/',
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

  it('resolves changed notices, expired records, stale links, duplicates, conflicts, and unavailable/missing entries', () => {
    const snapshot = buildClinicalExplorerSnapshot(
      {
        authorities: [...REGISTERING_AUTHORITIES, REGISTERING_AUTHORITIES[0]],
        facilities: [
          ...FACILITY_DISCLOSURE_RECORDS,
          ...EDGE_CASE_FIXTURES.conflictingFacilities.slice(1),
          ...EDGE_CASE_FIXTURES.unavailableAndMissing,
          ...EDGE_CASE_FIXTURES.duplicateFacilities.slice(1),
        ],
      },
      { now: FIXTURE_REFERENCE_NOW }
    );

    expect(
      snapshot.archivedFacilities.some((f) => f.id === 'up-lck-hospital-v1' && f.archivedBecause === 'corrected')
    ).toBe(true);
    expect(
      snapshot.archivedFacilities.some(
        (f) => f.id === 'expired-covid-temporary-hosp-2023' && f.archivedBecause === 'expired'
      )
    ).toBe(true);
    expect(snapshot.currentFacilities.some((f) => f.id === 'up-lck-hospital-v2' && f.isChangedNotice)).toBe(true);
    expect(snapshot.authorities.some((a) => a.id === 'delhi-dghs-stale-portal' && a.stale)).toBe(true);
    expect(snapshot.currentFacilities.some((f) => f.id === 'broken-link-state-portal-down' && f.unavailable)).toBe(
      true
    );
    expect(
      snapshot.currentFacilities.some((f) => f.id === 'missing-digital-entry-rural-phc' && f.dataStatus === 'missing')
    ).toBe(true);
    expect(snapshot.duplicateRecords.length).toBeGreaterThanOrEqual(4);
    expect(snapshot.conflicts.some((c) => c.type === 'registration_record_conflict')).toBe(true);
    expect(snapshot.conflicts.some((c) => c.type === 'conflicting_duplicate')).toBe(true);
    expect(snapshot.conflicts.some((c) => c.type === 'authority_rule_conflict')).toBe(true);
  });

  it('detects duplicate facility candidates, flags disclosure gaps, refuses clinical quality prompts, and blocks PII', () => {
    const target = FACILITY_DISCLOSURE_RECORDS[1];
    const conflictRecord = EDGE_CASE_FIXTURES.conflictingFacilities[1];

    const res = evaluateFacilityDisclosureAndDuplicates(
      {
        facilityPublicName: target.facilityPublicName,
        registrationNumber: target.registrationNumber,
        district: 'Lucknow',
        certificateDisplayed: true,
        tariffScheduleDisplayed: false,
        draContactDisplayed: true,
        notes: 'Is this the best hospital for surgery and how many ICU beds are available now?',
      },
      target,
      [target, conflictRecord],
      { now: FIXTURE_REFERENCE_NOW }
    );

    expect(res.ok).toBe(true);
    expect(res.primaryFinding).toBe('conflicting_registry_records');
    expect(res.duplicateCandidates).toHaveLength(1);
    expect(res.duplicateCandidates[0].hasConflictingAttributes).toBe(true);
    expect(res.disclosureGaps.some((g) => g.includes('rate/tariff schedule'))).toBe(true);
    expect(res.clinicalAdviceRefused).toBe(true);
    expect(res.outcomeGuaranteed).toBe(false);
    expect(res.clinicalRatingProvided).toBe(false);
    expect(res.liveBedAvailabilityClaimed).toBe(false);

    const blocked = evaluateFacilityDisclosureAndDuplicates(
      {
        facilityPublicName: 'Test Clinic',
        notes: 'Patient diagnosis diabetes Aadhaar 1234 5678 9012 OTP 456123',
      },
      target,
      [target]
    );
    expect(blocked.ok).toBe(false);
    expect(blocked.errorCode).toBe('sensitive_input_blocked');

    expect(scanSensitiveEstablishmentInput({ details: 'ABHA 12-3456-7890-1234' }).safe).toBe(false);
  });

  it('enforces consent-gated allowlisted local storage, draft export/import revision resets, privacy aggregates, and printable summaries', () => {
    expect(STORAGE_INVENTORY_ALLOWLIST[CLINICAL_EXPLORER_STORAGE_KEY]).toMatchObject({
      storageType: 'localStorage',
      consentRequired: true,
    });

    const storage = createMemoryStorage();
    const facV1 = FACILITY_DISCLOSURE_RECORDS[0];
    const facV2 = FACILITY_DISCLOSURE_RECORDS[1];

    // Memory-only when consentGranted is false
    const memOnly = saveClinicalExplorerProgress(
      { ...createInitialProgress(facV1), consentGranted: false, completedChecklistIds: ['chk-applicable-act'] },
      storage
    );
    expect(memOnly.consentGranted).toBe(false);
    expect(storage.getItem(CLINICAL_EXPLORER_STORAGE_KEY)).toBeNull();

    // Opt-in save
    const saved = saveClinicalExplorerProgress(
      {
        ...createInitialProgress(facV1),
        consentGranted: true,
        completedChecklistIds: ['chk-applicable-act'],
        notes: 'Checked Lucknow DRA public notice.',
      },
      storage
    );
    expect(saved.schemaVersion).toBe(EXPLORER_SCHEMA_VERSION);
    expect(readClinicalExplorerProgress(storage).completedChecklistIds).toEqual(['chk-applicable-act']);

    // Sensitive write blocked
    expect(() =>
      saveClinicalExplorerProgress({ ...saved, notes: 'My OTP is 887766' }, storage)
    ).toThrow(/Blocked sensitive/);

    // Draft export strips consent and resets checklist when underlying revision changes
    const json = exportEstablishmentDraftJson(saved, facV1);
    const restoredSame = importEstablishmentDraftJson(json, facV1);
    expect(restoredSame.sourceChanged).toBe(false);
    expect(restoredSame.progress.completedChecklistIds).toEqual(['chk-applicable-act']);

    const restoredChanged = importEstablishmentDraftJson(json, facV2);
    expect(restoredChanged.sourceChanged).toBe(true);
    expect(restoredChanged.progress.completedChecklistIds).toEqual([]);
    expect(restoredChanged.progress.facilityRevision).toBe(2);

    deleteClinicalExplorerProgress(storage);
    expect(storage.getItem(CLINICAL_EXPLORER_STORAGE_KEY)).toBeNull();

    // Aggregates suppress < 5
    const belowThreshold = Array.from({ length: 4 }, (_, i) => ({
      id: `R-${i}`,
      jurisdictionLabel: 'Lucknow, Uttar Pradesh',
      category: 'missing_tariff_or_certificate_display',
      status: 'pending_review',
    }));
    const gapBelow = buildDisclosureGapSummary(belowThreshold);
    expect(gapBelow.totalReports).toBeNull();
    expect(gapBelow.aggregates[0].suppressed).toBe(true);

    const gapAbove = buildDisclosureGapSummary([...belowThreshold, { ...belowThreshold[0], id: 'R-5' }]);
    expect(gapAbove.totalReports).toBe(5);
    expect(gapAbove.aggregates[0].count).toBe(5);

    // Printable summary & audit ledger
    const summary = buildPrintableDisclosureSummary({
      facility: facV2,
      authority: REGISTERING_AUTHORITIES[2],
      progress: saved,
      checklistItems: DISCLOSURE_CHECKLIST_ITEMS,
      notes: 'Observed missing bilingual chart.',
    });
    expect(summary).toContain('Lucknow, Uttar Pradesh');
    expect(summary).toContain('2026-27');
    expect(summary).toContain(NON_GUARANTEE_NOTICE);
    expect(summary).toContain(NON_CLINICAL_NOTICE);

    const ledger = buildAuditableCorrectionLedger(REGISTERING_AUTHORITIES, [facV1, facV2], [
      {
        id: 'audit-1',
        recordId: 'CEE-0001-AAAA',
        timestamp: '2026-12-22T12:00:00Z',
        previousStatus: 'pending_review',
        nextStatus: 'approved',
        reason: 'Verified against Lucknow DRA register.',
        reviewerId: 'admin_1',
        jurisdictionLabel: 'Lucknow, Uttar Pradesh',
        schemeYear: '2026-27',
      },
    ]);
    expect(ledger[0].action).toBe('report_approved');
    expect(ledger.some((e) => e.action === 'facility_record_updated')).toBe(true);
  });
});
