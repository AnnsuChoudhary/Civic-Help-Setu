import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_REFERENCE_DATE,
  DEFAULT_REFERENCE_ISO,
  EMERGENCY_CONTACTS,
  OFFICIAL_SOURCES,
  SAMPLE_NOTICES,
} from './catalog.js';
import {
  analyzeNoticeCollection,
  buildAuthorityRoute,
  buildPrintableSummary,
  evaluateContact,
  evaluateNoticeTiming,
  evaluateSourceFreshness,
  filterNotices,
  formatDateTimeIST,
} from './engine.js';
import { clearSavedLogs, loadSavedLogs, saveTrackerLog } from './storage.js';

describe('coastal safety alert engine', () => {
  beforeEach(() => {
    clearSavedLogs();
  });

  it('formats ISO timestamps deterministically in IST and returns Not confirmed for null/invalid', () => {
    expect(formatDateTimeIST('2026-12-27T11:30:00+05:30')).toBe('27 Dec 2026, 11:30 IST');
    expect(formatDateTimeIST('2026-12-27T06:00:00Z')).toBe('27 Dec 2026, 11:30 IST');
    expect(formatDateTimeIST(null)).toBe('Not confirmed');
    expect(formatDateTimeIST('bad')).toBe('Not confirmed');
  });

  it('detects active, expired, incomplete, unavailable, superseded, conflicting, and stale sample notices', () => {
    const { notices, summary } = analyzeNoticeCollection(SAMPLE_NOTICES, DEFAULT_REFERENCE_ISO);
    const byId = new Map(notices.map((n) => [n.id, n]));

    expect(byId.get('demo-kl-highwave-001').effectiveStatus).toBe('active');
    expect(byId.get('demo-ga-expired-005').effectiveStatus).toBe('expired');
    expect(byId.get('demo-wb-incomplete-006').effectiveStatus).toBe('expiry_unconfirmed');
    expect(byId.get('demo-wb-incomplete-006').timing.isStale).toBe(true);
    expect(byId.get('demo-py-unavailable-007').effectiveStatus).toBe('unavailable');

    expect(byId.get('demo-od-squall-v1').effectiveStatus).toBe('superseded');
    expect(byId.get('demo-od-squall-v1').replacedById).toBe('demo-od-squall-v2');
    expect(byId.get('demo-od-squall-v2').effectiveStatus).toBe('active');

    expect(byId.get('demo-mh-conflict-a').effectiveStatus).toBe('conflicting');
    expect(byId.get('demo-mh-conflict-b').effectiveStatus).toBe('conflicting');

    expect(summary.total).toBe(SAMPLE_NOTICES.length);
    expect(summary.superseded).toBe(1);
    expect(summary.conflicting).toBe(2);
    expect(summary.expired).toBe(1);
    expect(summary.incomplete).toBe(1);
    expect(summary.unavailable).toBe(1);
  });

  it('handles invalid timestamps and reversed expiry windows safely', () => {
    const missingIssued = evaluateNoticeTiming(
      { ...SAMPLE_NOTICES[0], issuedAt: null },
      DEFAULT_REFERENCE_ISO
    );
    expect(missingIssued.lifecycle).toBe('invalid_time');

    const reversed = evaluateNoticeTiming(
      {
        ...SAMPLE_NOTICES[0],
        issuedAt: '2026-12-28T10:00:00+05:30',
        expiresAt: '2026-12-27T10:00:00+05:30',
      },
      DEFAULT_REFERENCE_ISO
    );
    expect(reversed.lifecycle).toBe('invalid_time');
  });

  it('hides expired emergency contact numbers and marks unconfirmed contacts cleanly', () => {
    const sar = EMERGENCY_CONTACTS.find((c) => c.id === 'maritime-sar-1554');
    const expiredDemo = EMERGENCY_CONTACTS.find((c) => c.id === 'expired-demo-helpline');

    const evalSar = evaluateContact(sar, DEFAULT_REFERENCE_DATE);
    expect(evalSar.isExpired).toBe(false);
    expect(evalSar.displayNumber).toBe('1554');

    const evalExpired = evaluateContact(expiredDemo, DEFAULT_REFERENCE_DATE);
    expect(evalExpired.isExpired).toBe(true);
    expect(evalExpired.displayNumber).toBeNull();
  });

  it('flags stale official source references exceeding review window', () => {
    const olderSource = OFFICIAL_SOURCES.find((s) => s.id === 'coast-guard-sar');
    const evaluated = evaluateSourceFreshness(olderSource, '2026-12-27');
    expect(evaluated.needsReview).toBe(true);

    const recentSource = OFFICIAL_SOURCES.find((s) => s.id === 'imd');
    expect(evaluateSourceFreshness(recentSource, '2026-12-27').needsReview).toBe(false);
  });

  it('filters notices and hides superseded entries unless explicitly enabled', () => {
    const { notices } = analyzeNoticeCollection(SAMPLE_NOTICES, DEFAULT_REFERENCE_ISO);
    const defaultList = filterNotices(notices, {});
    expect(defaultList.some((n) => n.id === 'demo-od-squall-v1')).toBe(false);

    const withSuperseded = filterNotices(notices, { includeSuperseded: true });
    expect(withSuperseded.some((n) => n.id === 'demo-od-squall-v1')).toBe(true);

    const mhConflicts = filterNotices(notices, { state: 'Maharashtra', status: 'conflicting' });
    expect(mhConflicts).toHaveLength(2);

    const staleOnly = filterNotices(notices, { status: 'stale' });
    expect(staleOnly.some((n) => n.id === 'demo-wb-incomplete-006')).toBe(true);
  });

  it('routes verified states, provides fallback for unlisted states, and flags emergency situations', () => {
    const klRoute = buildAuthorityRoute({
      state: 'Kerala',
      district: 'Ernakulam',
      situation: 'harbour_closure_enquiry',
    });
    expect(klRoute.hasVerifiedStatePortal).toBe(true);
    expect(klRoute.sources.some((s) => s.id === 'kerala-orders')).toBe(true);
    expect(klRoute.usesEmergencyBanner).toBe(false);

    const fallback = buildAuthorityRoute({
      state: 'Gujarat',
      district: 'Veraval',
      situation: 'sea_emergency_distress',
    });
    expect(fallback.hasVerifiedStatePortal).toBe(false);
    expect(fallback.usesEmergencyBanner).toBe(true);
    expect(fallback.sources.some((s) => s.id === 'coast-guard-sar')).toBe(true);
  });

  it('stores only masked references and redacted notes locally', () => {
    const res = saveTrackerLog({
      state: 'Kerala',
      district: 'Kollam',
      situation: 'weather_ocean_alert',
      checkedDate: '2026-12-27',
      referenceCode: 'INCOIS-2026-9876',
      note: 'Call me on 9876543210 for vessel IND-KL-02-MM-1122 update.',
    });
    expect(res.maskedReference).toBe('************9876');
    expect(res.wasRedacted).toBe(true);

    const loaded = loadSavedLogs();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].maskedReference).toBe('************9876');
    expect(loaded[0].redactedNote).not.toContain('9876543210');
    expect(loaded[0].redactedNote).not.toContain('IND-KL-02-MM-1122');
  });

  it('builds plain-text printable summary with disclaimers and never asserts safe/permitted sailing', () => {
    const { notices } = analyzeNoticeCollection(SAMPLE_NOTICES, DEFAULT_REFERENCE_ISO);
    const contacts = EMERGENCY_CONTACTS.map((c) => evaluateContact(c, DEFAULT_REFERENCE_DATE));
    const route = buildAuthorityRoute({ state: 'Odisha', situation: 'weather_ocean_alert' });
    const summary = buildPrintableSummary({ notices, contacts, route, referenceIso: DEFAULT_REFERENCE_ISO });

    expect(summary).toContain('Not an official weather/navigation warning');
    expect(summary).toContain('[HIDDEN — EXPIRED]');
    expect(summary).toContain('https://incois.gov.in/');
    expect(summary.toLowerCase()).not.toContain('safe to sail');
    expect(summary.toLowerCase()).not.toContain('fishing is permitted');
    expect(summary.toLowerCase()).not.toContain('fishing is allowed');
  });
});
