import { describe, it, expect } from 'vitest';
import {
  detectDuplicateRecords,
  detectNoticeConflicts,
  detectSensitivePersonalData,
  evaluateNoticeFreshness,
  validateAuthority,
  validateEffectiveDates,
  validateExtractedClause,
  validateGeography,
  validateProcurementNotice,
  validateSourceProvenance,
} from './procurementMonitorModels.js';
import { MONITOR_NOTICES_FIXTURES } from './procurementMonitorFixtures.js';

describe('procurementMonitorModels (#3826)', () => {
  it('validates all grounded notice fixtures without schema or PII errors', () => {
    MONITOR_NOTICES_FIXTURES.forEach((notice) => {
      const errors = validateProcurementNotice(notice);
      expect(errors, `Fixture ${notice.id} failed validation: ${JSON.stringify(errors)}`).toEqual([]);
    });
  });

  it('rejects invalid authority, geography hierarchy, dates, and non-https source URLs', () => {
    expect(
      validateAuthority({
        id: 'Bad ID',
        name: '',
        departmentType: 'invalid_dept',
        portalName: '',
        portalUrl: 'http://insecure.gov.in',
      }).length
    ).toBeGreaterThanOrEqual(4);

    expect(
      validateGeography({
        level: 'national',
        states: ['Karnataka'],
        districts: [],
        localBody: '',
      })
    ).not.toEqual([]);

    expect(
      validateEffectiveDates({
        publicationDate: '2026-12-10',
        closingDate: '2026-12-01',
        verificationDate: '2026-02-30',
      }).length
    ).toBeGreaterThanOrEqual(2);

    expect(
      validateSourceProvenance({
        sourceUrl: 'http://gem.gov.in',
        publicationDate: '2026-12-01',
        verificationDate: '2026-12-10',
        verifiedBy: '',
        supersessionHistory: 'invalid',
      }).length
    ).toBeGreaterThanOrEqual(3);
  });

  it('requires dated citations for verified clauses and uncertainty notes for missing/conflicting clauses', () => {
    const missingCitation = validateExtractedClause({
      clauseId: 'c1',
      clauseType: 'emd',
      extractionStatus: 'verified_from_source',
      plainSummary: 'EMD waived for MSEs.',
      verbatimText: 'EMD waived.',
      sourceCitation: null,
    });
    expect(missingCitation.some((e) => e.field.includes('sourceCitation'))).toBe(true);

    const missingUncertainty = validateExtractedClause({
      clauseId: 'c2',
      clauseType: 'turnover',
      extractionStatus: 'missing_in_notice',
      plainSummary: 'Not stated.',
      uncertaintyNote: '',
    });
    expect(missingUncertainty.some((e) => e.field.includes('uncertaintyNote'))).toBe(true);
  });

  it('identifies stale verification, duplicate records, and notice conflicts', () => {
    const staleNotice = MONITOR_NOTICES_FIXTURES.find((n) => n.id === 'maha-ulb-2026-774');
    const freshness = evaluateNoticeFreshness(staleNotice.effectiveDates, '2026-12-19');
    expect(freshness.isStale).toBe(true);
    expect(freshness.tier).toBe('stale');

    const duplicates = detectDuplicateRecords(MONITOR_NOTICES_FIXTURES);
    expect(duplicates.some((d) => d.key === 'PMC/IT/2026/402')).toBe(true);

    const conflictNotice = MONITOR_NOTICES_FIXTURES.find((n) => n.id === 'kppp-pwd-ramp-2026-310');
    const conflicts = detectNoticeConflicts(conflictNotice);
    expect(conflicts.some((c) => c.kind === 'conflicting_clause')).toBe(true);
    expect(conflicts.some((c) => c.kind === 'amendment_conflict')).toBe(true);
  });

  it('detects credentials, Aadhaar, PAN, and proprietary bid pricing', () => {
    const sensitive = detectSensitivePersonalData({
      note: 'Aadhaar 4321 8765 1234 and password=Secret123',
      bidAmount: '420000',
    });
    expect(sensitive.hasSensitiveData).toBe(true);
    expect(sensitive.findings.length).toBeGreaterThanOrEqual(3);
  });
});
