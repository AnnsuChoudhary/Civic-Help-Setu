import { describe, expect, it } from 'vitest';
import {
  DEFAULT_REFERENCE_DATE,
  OFFICIAL_SOURCES,
  SAMPLE_SCENARIOS,
} from './catalog.js';
import {
  analyzeTimelineChronology,
  buildCorrectionPlan,
  buildCsvExport,
  buildJsonExport,
  buildPrintableSummaryText,
  daysBetweenIso,
  evaluateSourceHealth,
  filterSources,
  validateAndSanitizeEntry,
  validateCatalogSources,
} from './engine.js';
import { scanAndRedactSensitiveText } from './privacy.js';

describe('disasterBankRejectionNavigator engine (#6485)', () => {
  it('validates catalog sources have unique IDs and safe HTTPS URLs', () => {
    const res = validateCatalogSources(OFFICIAL_SOURCES, DEFAULT_REFERENCE_DATE);
    expect(res.valid).toBe(true);
    expect(res.errors).toEqual([]);
  });

  it('detects verified, stale (>180 days), unavailable, conflicting, incomplete, and future-dated sources', () => {
    const stale = evaluateSourceHealth(
      OFFICIAL_SOURCES.find((s) => s.id === 'src_mh_sdma'),
      DEFAULT_REFERENCE_DATE
    );
    expect(stale.effectiveStatus).toBe('stale');
    expect(stale.isAttentionRequired).toBe(true);
    expect(stale.daysSinceVerified).toBeGreaterThan(180);

    const unavailable = evaluateSourceHealth(
      OFFICIAL_SOURCES.find((s) => s.id === 'src_as_asdma'),
      DEFAULT_REFERENCE_DATE
    );
    expect(unavailable.effectiveStatus).toBe('unavailable');
    expect(unavailable.isAttentionRequired).toBe(true);

    const conflicting = evaluateSourceHealth(
      OFFICIAL_SOURCES.find((s) => s.id === 'src_kl_sdma'),
      DEFAULT_REFERENCE_DATE
    );
    expect(conflicting.effectiveStatus).toBe('conflicting');
    expect(conflicting.isAttentionRequired).toBe(true);

    const incomplete = evaluateSourceHealth(
      OFFICIAL_SOURCES.find((s) => s.id === 'src_mh_rev_general'),
      DEFAULT_REFERENCE_DATE
    );
    expect(incomplete.effectiveStatus).toBe('incomplete');
    expect(incomplete.isAttentionRequired).toBe(true);

    const badUrl = evaluateSourceHealth(
      { id: 'x', url: 'http://insecure.gov.in', lastVerifiedAt: '2026-12-20', status: 'verified' },
      DEFAULT_REFERENCE_DATE
    );
    expect(badUrl.effectiveStatus).toBe('unavailable');
    expect(badUrl.safeUrl).toBe('');

    const futureDate = evaluateSourceHealth(
      { id: 'y', url: 'https://pfms.nic.in/', lastVerifiedAt: '2027-01-15', status: 'verified' },
      DEFAULT_REFERENCE_DATE
    );
    expect(futureDate.effectiveStatus).toBe('unverified');
  });

  it('computes daysBetweenIso safely and returns null for invalid dates', () => {
    expect(daysBetweenIso('2026-12-20', '2026-12-27')).toBe(7);
    expect(daysBetweenIso('2026-02-30', '2026-12-27')).toBeNull();
    expect(daysBetweenIso('invalid', '2026-12-27')).toBeNull();
  });

  it('filters official sources by scheme, state, status, and keyword query', () => {
    const pmfbyOnly = filterSources(OFFICIAL_SOURCES, { schemeId: 'pmfby_crop_insurance' });
    expect(pmfbyOnly.some((s) => s.id === 'src_pmfby')).toBe(true);

    const upAndNational = filterSources(OFFICIAL_SOURCES, { stateId: 'UP' });
    expect(upAndNational.some((s) => s.id === 'src_up_rahat')).toBe(true);
    expect(upAndNational.some((s) => s.id === 'src_mh_sdma')).toBe(false);

    const staleOnly = filterSources(OFFICIAL_SOURCES, { status: 'stale' });
    expect(staleOnly.some((s) => s.id === 'src_mh_sdma')).toBe(true);

    const byQuery = filterSources(OFFICIAL_SOURCES, { query: 'ombudsman' });
    expect(byQuery.some((s) => s.id === 'src_rbi_cms')).toBe(true);
  });

  it('builds jurisdiction-aware correction plans and flags attention sources', () => {
    const mhPlan = buildCorrectionPlan({
      schemeId: 'sdrf_ndrf_ex_gratia',
      stateId: 'MH',
      districtId: 'MH-KOP',
      departmentId: 'revenue_relief',
      reasonId: 'aadhaar_not_seeded_npci',
      referenceAlias: 'REL-****-11',
      failureDate: '2026-12-10',
    });

    expect(mhPlan.state.code).toBe('MH');
    expect(mhPlan.district.name).toBe('Kolhapur');
    expect(mhPlan.hasAttentionSources).toBe(true);
    expect(mhPlan.validation.referenceValid).toBe(true);
    expect(mhPlan.validation.failureDateValid).toBe(true);
    expect(mhPlan.daysSinceFailure).toBe(17);
    expect(mhPlan.nonImpersonationNote).toMatch(/cannot submit forms/i);

    const futureFail = buildCorrectionPlan({
      failureDate: '2027-02-01',
      referenceAlias: '1234 5678 9012',
    });
    expect(futureFail.validation.failureDateValid).toBe(false);
    expect(futureFail.validation.referenceValid).toBe(false);
  });

  it('sanitizes tracker entries, rejects duplicates/invalid dates, and marks user_entered origin', () => {
    const ok = validateAndSanitizeEntry(
      {
        eventDate: '2026-12-15',
        authority: 'Home Bank Branch',
        actionType: 'seeding_requested',
        referenceAlias: 'BK-****-88',
        status: 'pending',
        notes: 'Aadhaar 1234 5678 9012 mistakenly pasted',
      },
      [],
      DEFAULT_REFERENCE_DATE
    );
    expect(ok.ok).toBe(true);
    expect(ok.redactedCount).toBeGreaterThan(0);
    expect(ok.entry.origin).toBe('user_entered');
    expect(ok.entry.officiallyConfirmed).toBe(false);
    expect(ok.entry.notes).not.toContain('1234 5678 9012');

    const dup = validateAndSanitizeEntry(
      {
        eventDate: '2026-12-15',
        authority: 'Home Bank Branch',
        actionType: 'seeding_requested',
        referenceAlias: 'BK-****-88',
        status: 'pending',
        notes: 'Repeat',
      },
      [ok.entry],
      DEFAULT_REFERENCE_DATE
    );
    expect(dup.ok).toBe(false);
    expect(dup.errors.join(' ')).toMatch(/already exists/i);

    const invalid = validateAndSanitizeEntry(
      { eventDate: '2027-05-01', authority: '', referenceAlias: 'bad@email.com' },
      [],
      DEFAULT_REFERENCE_DATE
    );
    expect(invalid.ok).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('flags chronological anomalies in tracker timelines', () => {
    const { sorted, warnings } = analyzeTimelineChronology([
      {
        id: '1',
        eventDate: '2026-11-10',
        actionType: 'repush_requested',
        referenceAlias: 'EX-1',
      },
      {
        id: '2',
        eventDate: '2026-11-20',
        actionType: 'rejection_received',
        referenceAlias: 'EX-2',
      },
    ]);
    expect(sorted[0].id).toBe('1');
    expect(warnings.length).toBe(1);
    expect(warnings[0]).toMatch(/earlier than the recorded rejection notice/i);
  });

  it('verifies built-in fictional sample scenarios contain no raw PII', () => {
    for (const sample of SAMPLE_SCENARIOS) {
      expect(scanAndRedactSensitiveText(sample.config.referenceAlias).hadSensitiveData).toBe(false);
      for (const entry of sample.entries) {
        expect(entry.origin).toBe('user_entered');
        expect(entry.officiallyConfirmed).toBe(false);
        expect(scanAndRedactSensitiveText(entry.notes).hadSensitiveData).toBe(false);
        expect(scanAndRedactSensitiveText(entry.referenceAlias).hadSensitiveData).toBe(false);
      }
    }
  });

  it('generates privacy-safe JSON, formula-safe CSV, and printable TXT exports', () => {
    const plan = buildCorrectionPlan({ stateId: 'UP', schemeId: 'sdrf_ndrf_ex_gratia' });
    const entries = [
      {
        id: 'e1',
        eventDate: '2026-12-12',
        actionType: 'grievance_filed',
        authority: '=HYPERLINK("bad")',
        referenceAlias: 'GRV-****-01',
        status: 'open',
        notes: 'Phone 9876543210 removed',
      },
    ];

    const jsonParsed = JSON.parse(buildJsonExport(plan, entries, ['doc_sanction_slip']));
    expect(jsonParsed.userEntered.origin).toBe('user_entered');
    expect(jsonParsed.userEntered.officiallyConfirmed).toBe(false);
    expect(jsonParsed.userEntered.entries[0].notes).not.toContain('9876543210');

    const csv = buildCsvExport(entries);
    expect(csv).toContain(`"'=HYPERLINK(""bad"")"`);
    expect(csv).not.toContain('9876543210');

    const txt = buildPrintableSummaryText(plan, entries, ['doc_sanction_slip']);
    expect(txt).toContain('NOT a government order or portal');
    expect(txt).toContain('[x] Relief approval / sanction reference');
    expect(txt).toContain('USER-ENTERED TRACKER NOTES');
  });
});
