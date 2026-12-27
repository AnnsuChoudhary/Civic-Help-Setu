import { describe, expect, it } from 'vitest';
import {
  CATALOG_REFERENCE_DATE,
  SAMPLE_TRACKER_CASES,
  UNIVERSITIES,
} from './catalog.js';
import {
  buildFollowUpSummaryText,
  buildServiceGuide,
  buildSourceRegister,
  evaluateSourceFreshness,
  filterUniversities,
  getFilterOptions,
  validateTrackerEntry,
} from './engine.js';
import {
  detectUnofficialPaymentSignals,
  maskReference,
  redactSensitiveText,
} from './privacy.js';
import { clearTrackerState, loadTrackerState, saveTrackerState } from './storage.js';

describe('evaluateSourceFreshness', () => {
  it('classifies current, stale, unavailable, missing, and future dates accurately', () => {
    expect(
      evaluateSourceFreshness({ availability: 'available', lastVerifiedDate: '2026-12-20' }, CATALOG_REFERENCE_DATE)
    ).toMatchObject({ status: 'current', ageDays: 7, needsVerification: false });

    expect(
      evaluateSourceFreshness({ availability: 'available', lastVerifiedDate: '2026-03-15' }, CATALOG_REFERENCE_DATE)
    ).toMatchObject({ status: 'stale', needsVerification: true });

    expect(
      evaluateSourceFreshness({ availability: 'unavailable', lastVerifiedDate: '2026-12-20' }, CATALOG_REFERENCE_DATE)
    ).toMatchObject({ status: 'unavailable', needsVerification: true });

    expect(
      evaluateSourceFreshness({ availability: 'available', lastVerifiedDate: 'bad-date' }, CATALOG_REFERENCE_DATE)
    ).toMatchObject({ status: 'missing_date', needsVerification: true });

    expect(
      evaluateSourceFreshness({ availability: 'available', lastVerifiedDate: '2027-01-10' }, CATALOG_REFERENCE_DATE)
    ).toMatchObject({ status: 'current', ageDays: 0, needsVerification: false });

    expect(evaluateSourceFreshness(null, CATALOG_REFERENCE_DATE)).toMatchObject({
      status: 'unavailable',
      needsVerification: true,
    });
  });
});

describe('filterUniversities and getFilterOptions', () => {
  it('filters by state, district, type, freshness, and query', () => {
    const options = getFilterOptions(UNIVERSITIES);
    expect(options.states).toContain('Maharashtra');
    expect(options.districts).toContain('Pune');

    const mh = filterUniversities(UNIVERSITIES, { state: 'Maharashtra' });
    expect(mh.map((u) => u.id)).toEqual(expect.arrayContaining(['sppu', 'university_of_mumbai']));

    const central = filterUniversities(UNIVERSITIES, { universityType: 'central' });
    expect(central.every((u) => u.universityType === 'central')).toBe(true);

    const needsReview = filterUniversities(UNIVERSITIES, {
      freshness: 'needs_review',
      referenceDate: CATALOG_REFERENCE_DATE,
    });
    expect(needsReview.map((u) => u.id)).toEqual(
      expect.arrayContaining(['ignou', 'vtu_status_unavailable_demo'])
    );

    expect(filterUniversities(UNIVERSITIES, { query: 'zz-no-university-999' })).toHaveLength(0);
  });
});

describe('buildServiceGuide', () => {
  it('applies direct-department fallback when university has no affiliated colleges', () => {
    const ignou = UNIVERSITIES.find((u) => u.id === 'ignou');
    const guide = buildServiceGuide(ignou, 'transcript', 'affiliated_college', CATALOG_REFERENCE_DATE);
    expect(guide.channelFallbackApplied).toBe(true);
    expect(guide.channel.id).toBe('university_department');
    expect(guide.freshness.status).toBe('stale');
  });

  it('omits affiliated-college escalation step for direct department applicants', () => {
    const sppu = UNIVERSITIES.find((u) => u.id === 'sppu');
    const affiliated = buildServiceGuide(sppu, 'duplicate_certificate', 'affiliated_college');
    const direct = buildServiceGuide(sppu, 'duplicate_certificate', 'university_department');
    expect(affiliated.escalationLadder.length).toBe(direct.escalationLadder.length + 1);
    expect(direct.escalationLadder.every((s) => !/affiliated college/i.test(s.office))).toBe(true);
  });

  it('returns safe URLs for all university sources and flags unavailable sources', () => {
    const vtu = UNIVERSITIES.find((u) => u.id === 'vtu_status_unavailable_demo');
    const guide = buildServiceGuide(vtu, 'degree_verification', 'affiliated_college');
    expect(guide.freshness.status).toBe('unavailable');
    expect(guide.safeSources[0].safeUrl).toBe('https://vtu.ac.in/');
  });
});

describe('privacy redaction and payment safety', () => {
  it('redacts credentials, bank details, UPI IDs, contact details, IDs, and HTML tags', () => {
    const raw =
      '<script>alert(1)</script> OTP 482910 password=secret123 user@okaxis A/C 123456789012 SBIN0001234 phone 9876543210 email a@example.org';
    const result = redactSensitiveText(raw);
    expect(result.hadSensitiveData).toBe(true);
    expect(result.text).not.toContain('<script>');
    expect(result.text).not.toContain('482910');
    expect(result.text).not.toContain('secret123');
    expect(result.text).not.toContain('user@okaxis');
    expect(result.text).not.toContain('123456789012');
    expect(result.text).not.toContain('SBIN0001234');
    expect(result.text).not.toContain('9876543210');
    expect(result.text).not.toContain('a@example.org');
  });

  it('detects unofficial payment and middleman claims', () => {
    const res = detectUnofficialPaymentSignals(
      'Pay via upi://pay?pa=agent@ybl or WhatsApp agent fee for guaranteed fast-track degree'
    );
    expect(res.hasWarning).toBe(true);
    expect(res.warnings.length).toBeGreaterThanOrEqual(2);
  });

  it('masks references safely', () => {
    expect(maskReference('APP-2026-0042')).toBe('••••••••0042');
    expect(maskReference('1234')).toBe('••••');
    expect(maskReference('')).toBe('');
  });
});

describe('validateTrackerEntry', () => {
  it('rejects missing fields, invalid dates, and future dates', () => {
    const invalid = validateTrackerEntry({
      label: 'ab',
      universityId: 'unknown',
      serviceType: 'invalid',
      status: 'invalid',
      applicationRef: '1',
      applicationDate: '2099-01-01',
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.label).toBeTruthy();
    expect(invalid.errors.universityId).toBeTruthy();
    expect(invalid.errors.serviceType).toBeTruthy();
    expect(invalid.errors.status).toBeTruthy();
    expect(invalid.errors.applicationRef).toBeTruthy();
    expect(invalid.errors.applicationDate).toBeTruthy();
  });

  it('accepts valid entries while redacting sensitive notes and flagging unofficial payments', () => {
    const res = validateTrackerEntry({
      label: 'Duplicate degree follow-up',
      universityId: 'sppu',
      serviceType: 'duplicate_certificate',
      status: 'submitted_pending',
      applicationRef: 'DEMO-2026-101',
      applicationDate: '2026-12-01',
      notes: 'Broker asked for WhatsApp UPI transfer; my OTP 654321',
    });
    expect(res.valid).toBe(true);
    expect(res.hadSensitiveData).toBe(true);
    expect(res.hasPaymentWarning).toBe(true);
    expect(res.entry.notes).not.toContain('654321');
  });
});

describe('sample data, source register, summary, and storage fallback', () => {
  it('keeps sample tracker cases privacy-safe and clearly labeled', () => {
    expect(SAMPLE_TRACKER_CASES.length).toBeGreaterThanOrEqual(3);
    SAMPLE_TRACKER_CASES.forEach((sample) => {
      expect(sample.isSample).toBe(true);
      expect(redactSensitiveText(sample.notes).hadSensitiveData).toBe(false);
    });
  });

  it('builds source register counts including stale and unavailable sources', () => {
    const reg = buildSourceRegister(CATALOG_REFERENCE_DATE);
    expect(reg.counts.total).toBe(reg.all.length);
    expect(reg.counts.stale).toBeGreaterThanOrEqual(2); // NAD + IGNOU
    expect(reg.counts.unavailable).toBeGreaterThanOrEqual(1); // VTU
    expect(reg.all.every((s) => s.safeUrl.startsWith('https://'))).toBe(true);
  });

  it('masks references in exported summary text by default', () => {
    const text = buildFollowUpSummaryText(SAMPLE_TRACKER_CASES);
    expect(text).toContain('does not submit university applications');
    expect(text).not.toContain('DEMO-TR-2026-014');
    expect(text).toContain('-014');
  });

  it('persists and clears tracker state cleanly in memory fallback when window is absent', () => {
    saveTrackerState('unit-test', {
      entries: [{ ...SAMPLE_TRACKER_CASES[0], notes: 'Call 9876543210' }],
      checkedDocs: { d1: true },
    });
    const loaded = loadTrackerState('unit-test');
    expect(loaded.storageMode).toBe('memory');
    expect(loaded.state.entries[0].notes).not.toContain('9876543210');
    expect(loaded.state.checkedDocs.d1).toBe(true);

    clearTrackerState('unit-test');
    expect(loadTrackerState('unit-test').state).toBeNull();
  });
});
