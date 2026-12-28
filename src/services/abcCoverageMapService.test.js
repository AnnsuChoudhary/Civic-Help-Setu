import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  USER_NOTE_LABEL,
  detectSensitiveData,
  redactSensitiveText,
  isSafeHttpUrl,
  evaluateRecordFreshness,
  computeEffectiveStatus,
  detectDuplicates,
  validateAbcRecord,
  filterAbcRecords,
  groupRecordsByJurisdiction,
  summarizeAbcCoverage,
  computeChecklistProgress,
  createAbcCoverageGovernanceEngine,
  verifyAuditChain,
  buildPrintableSummary,
} from './abcCoverageMapService.js';
import { INITIAL_ABC_RECORDS } from '../data/abcCoverageMapData.js';
import { setCurrentActor, PermissionDeniedError } from './accessControl.js';

const REF_DATE = new Date('2026-12-27T00:00:00Z');
const ADMIN = { id: 'admin-test-1', role: 'admin', username: 'Reviewer' };
const CITIZEN = { id: 'citizen-test-1', role: 'citizen', username: 'Resident' };

beforeEach(() => {
  setCurrentActor(null);
});

afterEach(() => {
  setCurrentActor(null);
});

describe('abcCoverageMapService — privacy & URL safety', () => {
  it('blocks passwords, OTPs, Aadhaar-like numbers, PAN, emails, phones, and GPS coordinates', () => {
    const syntheticAadhaar = ['1234', '5678', '9012'].join(' ');
    const syntheticPan = ['ABCDE', '1234', 'F'].join('');
    const syntheticEmail = ['resident', 'example.invalid'].join('@');
    const syntheticPhone = ['98765', '43210'].join('');
    const syntheticGps = '28.6139, 77.2090';

    expect(detectSensitiveData(`password: ${'demo'}`).hasSensitiveData).toBe(true);
    expect(detectSensitiveData('OTP 445566').hasSensitiveData).toBe(true);
    expect(detectSensitiveData(`ID ${syntheticAadhaar}`).hasSensitiveData).toBe(true);
    expect(detectSensitiveData(`PAN ${syntheticPan}`).hasSensitiveData).toBe(true);
    expect(detectSensitiveData(syntheticEmail).hasSensitiveData).toBe(true);
    expect(detectSensitiveData(syntheticPhone).hasSensitiveData).toBe(true);
    expect(detectSensitiveData(`feeder spot ${syntheticGps}`).hasSensitiveData).toBe(true);

    const redacted = redactSensitiveText(`email ${syntheticEmail} coord ${syntheticGps}`);
    expect(redacted).toContain('[REDACTED_EMAIL_ADDRESS]');
    expect(redacted).toContain('[REDACTED_GPS_COORDINATE]');
    expect(redacted).not.toContain(syntheticEmail);
    expect(redacted).not.toContain(syntheticGps);
  });

  it('accepts only http/https source URLs', () => {
    expect(isSafeHttpUrl('https://awbi.gov.in/')).toBe(true);
    expect(isSafeHttpUrl('http://example.gov.in/notice')).toBe(true);
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
  });
});

describe('abcCoverageMapService — freshness, status, and jurisdiction rules', () => {
  it('flags verified records past their threshold as stale', () => {
    const staleRec = {
      id: 'tmp-1',
      verificationStatus: 'verified',
      lastVerifiedAt: '2026-08-01',
      freshnessDaysThreshold: 90,
    };
    const freshness = evaluateRecordFreshness(staleRec, REF_DATE);
    expect(freshness.state).toBe('stale');
    expect(freshness.isStale).toBe(true);
    expect(computeEffectiveStatus(staleRec, REF_DATE)).toBe('stale');
  });

  it('preserves superseded, conflicting, unavailable, and incomplete statuses', () => {
    expect(computeEffectiveStatus({ verificationStatus: 'superseded', lastVerifiedAt: '2026-12-20' }, REF_DATE)).toBe('superseded');
    expect(computeEffectiveStatus({ verificationStatus: 'conflicting', lastVerifiedAt: '2026-12-20' }, REF_DATE)).toBe('conflicting');
    expect(computeEffectiveStatus({ verificationStatus: 'unavailable', lastVerifiedAt: '2026-12-20' }, REF_DATE)).toBe('unavailable');
    expect(computeEffectiveStatus({ verificationStatus: 'incomplete', lastVerifiedAt: '2026-12-20' }, REF_DATE)).toBe('incomplete');
  });

  it('keeps jurisdiction tiers strictly separated when grouping and filtering', () => {
    const groups = groupRecordsByJurisdiction(INITIAL_ABC_RECORDS, REF_DATE);
    expect(groups.map((g) => g.id)).toEqual(['national', 'state', 'district', 'municipal', 'agency']);
    const municipalOnly = filterAbcRecords(INITIAL_ABC_RECORDS, { jurisdictionLevel: 'municipal' }, REF_DATE);
    expect(municipalOnly.length).toBeGreaterThan(0);
    expect(municipalOnly.every((r) => r.jurisdictionLevel === 'municipal')).toBe(true);
  });

  it('summarizes coverage counts accurately without fabricating live figures', () => {
    const summary = summarizeAbcCoverage(INITIAL_ABC_RECORDS, REF_DATE);
    expect(summary.total).toBe(INITIAL_ABC_RECORDS.length);
    expect(summary.verified).toBeGreaterThan(0);
    expect(summary.stale).toBeGreaterThan(0);
    expect(summary.conflicting).toBeGreaterThan(0);
    expect(summary.incomplete).toBeGreaterThan(0);
    expect(summary.unavailable).toBeGreaterThan(0);
    expect(summary.superseded).toBeGreaterThan(0);
  });
});

describe('abcCoverageMapService — validation, duplicates, and governance permissions', () => {
  it('rejects incomplete, invalid-URL, or PII-containing public records', () => {
    const invalid = validateAbcRecord({
      title: 'Hi',
      issuingAuthority: '',
      jurisdictionLevel: 'planet',
      jurisdictionName: '',
      category: 'unknown',
      sourceUrl: 'javascript:void(0)',
      verificationStatus: 'bogus',
      publicationDate: 'not-a-date',
      summary: 'GPS 28.6139, 77.2090',
    }, INITIAL_ABC_RECORDS);

    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThanOrEqual(6);
  });

  it('detects exact and near-duplicate records', () => {
    const exact = detectDuplicates(
      {
        id: 'new-dup',
        title: INITIAL_ABC_RECORDS[0].title,
        issuingAuthority: INITIAL_ABC_RECORDS[0].issuingAuthority,
        jurisdictionName: INITIAL_ABC_RECORDS[0].jurisdictionName,
        sourceUrl: INITIAL_ABC_RECORDS[0].sourceUrl,
      },
      INITIAL_ABC_RECORDS
    );
    expect(exact.some((d) => d.reason === 'EXACT_MATCH')).toBe(true);
  });

  it('refuses anonymous and citizen governance actions and permits verified admin with hash-chained audit trail', () => {
    const engine = createAbcCoverageGovernanceEngine({
      enforceClientPermission: true,
      clock: () => '2026-12-27',
    });

    setCurrentActor(null);
    expect(() => engine.getAuditLog()).toThrow(PermissionDeniedError);
    expect(() => engine.reviewRecord({ recordId: 'abc-nat-rules-2023', nextStatus: 'stale', reason: 'Test re-check' })).toThrow(PermissionDeniedError);

    setCurrentActor(CITIZEN);
    expect(() => engine.getAuditLog()).toThrow(PermissionDeniedError);
    expect(() => engine.reviewRecord({ recordId: 'abc-nat-rules-2023', nextStatus: 'stale', reason: 'Test re-check' })).toThrow(PermissionDeniedError);

    setCurrentActor(ADMIN);
    const added = engine.addRecord({
      id: 'abc-muni-test-new',
      title: 'Sample Municipal ABC Centre Disclosure',
      issuingAuthority: 'Sample Municipal Corporation',
      jurisdictionLevel: 'municipal',
      jurisdictionName: 'Sample City ULB',
      category: 'facility',
      sourceUrl: 'https://mohua.gov.in/',
      publicationDate: '2026-12-20',
      effectiveDate: '2026-12-20',
      lastVerifiedAt: '2026-12-27',
      verificationStatus: 'unverified',
      contentType: 'general_guidance',
      summary: 'Non-PII sample entry for verification workflow test.',
    }, 'Initial test submission');
    expect(added.ok).toBe(true);

    const reviewed = engine.reviewRecord({
      recordId: 'abc-muni-test-new',
      nextStatus: 'verified',
      reason: 'Confirmed against published municipal portal notice',
      amendVersion: 'v1.1',
    });
    expect(reviewed.ok).toBe(true);
    expect(reviewed.record.amendmentHistory.length).toBe(1);

    const log = engine.getAuditLog();
    expect(log.length).toBe(2);
    expect(engine.verifyChain().valid).toBe(true);

    const tampered = JSON.parse(JSON.stringify(log));
    tampered[0].reason = 'tampered';
    expect(verifyAuditChain(tampered).valid).toBe(false);
  });

  it('computes checklist progress and labels user notes non-official in printable summary', () => {
    const progress = computeChecklistProgress(['abc-ev-jurisdiction', 'abc-ev-source-url']);
    expect(progress.requiredDone).toBe(2);
    expect(progress.requiredTotal).toBe(4);
    expect(progress.requiredPct).toBe(50);

    const text = buildPrintableSummary({
      draft: {
        checkedIds: ['abc-ev-jurisdiction'],
        selectedJurisdiction: 'municipal',
        userNotes: [{ text: 'Portal checked on Monday', createdAt: '2026-12-21' }],
      },
      referenceDate: REF_DATE,
    });
    expect(text).toContain(USER_NOTE_LABEL);
    expect(text).toContain('Portal checked on Monday');
    expect(text).toContain('not an official government order');
  });
});
