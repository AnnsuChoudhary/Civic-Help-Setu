import { describe, it, expect } from 'vitest';
import {
  AUTHORITY_DIRECTORY,
  DEFAULT_AS_OF_ISO,
  DEMO_CLOSURE_NOTICES,
} from './catalog.js';
import {
  appendNoticeVersion,
  buildPrintableSummary,
  evaluateNoticeFreshness,
  evaluateReferenceFreshness,
  filterClosureNotices,
  formatIstTimestamp,
  getSafeAlternateRouteGuidance,
  getSortedNoticeHistory,
  resolveAuthorities,
} from './engine.js';

describe('landslide road closure engine', () => {
  it('classifies fresh, aging, stale, conflicting, and unavailable notices accurately', () => {
    const fresh = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-uk-chm-01');
    const stale = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-kl-wyn-03');
    const conflicting = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-sk-mng-04');
    const unavailable = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-uk-chm-05');

    const freshResult = evaluateNoticeFreshness(fresh, DEFAULT_AS_OF_ISO);
    expect(freshResult.state).toBe('fresh');
    expect(freshResult.routingSafe).toBe(true);

    const agingResult = evaluateNoticeFreshness(
      { ...fresh, lastVerifiedAt: '2026-12-26T10:00:00Z' },
      DEFAULT_AS_OF_ISO,
    );
    expect(agingResult.state).toBe('aging');
    expect(agingResult.routingSafe).toBe(true);

    const staleResult = evaluateNoticeFreshness(stale, DEFAULT_AS_OF_ISO);
    expect(staleResult.state).toBe('stale');
    expect(staleResult.routingSafe).toBe(false);

    const conflictResult = evaluateNoticeFreshness(conflicting, DEFAULT_AS_OF_ISO);
    expect(conflictResult.routingSafe).toBe(false);

    const unavailableResult = evaluateNoticeFreshness(unavailable, DEFAULT_AS_OF_ISO);
    expect(unavailableResult.state).toBe('unavailable');
    expect(unavailableResult.routingSafe).toBe(false);
  });

  it('blocks alternate route recommendations for stale, conflicting, superseded, or stale-advisory records', () => {
    const freshNotice = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-hp-mnd-02');
    const staleNotice = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-kl-wyn-03');
    const conflictNotice = DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-sk-mng-04');

    const ok = getSafeAlternateRouteGuidance(freshNotice, DEFAULT_AS_OF_ISO);
    expect(ok.allowed).toBe(true);
    expect(ok.route?.waypoints.length).toBeGreaterThanOrEqual(2);

    const blockedStale = getSafeAlternateRouteGuidance(staleNotice, DEFAULT_AS_OF_ISO);
    expect(blockedStale.hasRoute).toBe(true);
    expect(blockedStale.allowed).toBe(false);
    expect(blockedStale.route).toBeNull();

    const blockedConflict = getSafeAlternateRouteGuidance(conflictNotice, DEFAULT_AS_OF_ISO);
    expect(blockedConflict.allowed).toBe(false);
    expect(blockedConflict.route).toBeNull();

    const blockedOldRoute = getSafeAlternateRouteGuidance(
      {
        ...freshNotice,
        alternateRoute: {
          ...freshNotice.alternateRoute,
          verifiedAt: '2026-12-20T00:00:00Z',
        },
      },
      DEFAULT_AS_OF_ISO,
    );
    expect(blockedOldRoute.allowed).toBe(false);
  });

  it('filters notices by state, district, department, query, and routing safety', () => {
    expect(filterClosureNotices(DEMO_CLOSURE_NOTICES, { state: 'Uttarakhand' }, DEFAULT_AS_OF_ISO)).toHaveLength(2);
    expect(filterClosureNotices(DEMO_CLOSURE_NOTICES, { state: 'Himachal Pradesh', status: 'closed' }, DEFAULT_AS_OF_ISO)).toHaveLength(1);
    expect(filterClosureNotices(DEMO_CLOSURE_NOTICES, { freshnessFilter: 'flagged' }, DEFAULT_AS_OF_ISO)).toHaveLength(3);
    expect(filterClosureNotices(DEMO_CLOSURE_NOTICES, { query: 'wayanad' }, DEFAULT_AS_OF_ISO)).toHaveLength(1);
    expect(filterClosureNotices(DEMO_CLOSURE_NOTICES, { query: 'nonexistent-xyz' }, DEFAULT_AS_OF_ISO)).toHaveLength(0);
  });

  it('resolves authorities across state, district, and department variations', () => {
    const broChamoli = resolveAuthorities(AUTHORITY_DIRECTORY, {
      state: 'Uttarakhand',
      district: 'Chamoli',
      department: 'Border Roads Organisation (BRO)',
    });
    expect(broChamoli).toHaveLength(1);
    expect(broChamoli[0].portalUrl).toBe('https://bro.gov.in');
  });

  it('preserves notice history immutably and enforces reviewer role guard', () => {
    const target = DEMO_CLOSURE_NOTICES[0];
    const originalCount = target.versions.length;

    const denied = appendNoticeVersion(target, {
      role: 'citizen',
      authority: 'Citizen',
      status: 'restored',
      changeSummary: 'Trying to overwrite official record.',
      recordedAt: '2026-12-27T15:00:00Z',
    });
    expect(denied.ok).toBe(false);
    expect(denied.notice.versions).toHaveLength(originalCount);

    const allowed = appendNoticeVersion(target, {
      role: 'reviewer',
      authority: 'DDMA Chamoli',
      status: 'restored',
      changeSummary: 'Official circular reopened both lanes. Contact 9876543210 omitted.',
      recordedAt: '2026-12-27T15:30:00Z',
    });
    expect(allowed.ok).toBe(true);
    expect(allowed.notice.versions).toHaveLength(originalCount + 1);
    expect(target.versions).toHaveLength(originalCount);
    expect(allowed.notice.versions.at(-1).changeSummary).toContain('[REDACTED_PHONE]');

    const sortedDesc = getSortedNoticeHistory(allowed.notice, { newestFirst: true });
    expect(sortedDesc[0].version).toBe(`v${originalCount + 1}`);
  });

  it('evaluates static source freshness, IST formatting, and redacted print summary', () => {
    expect(evaluateReferenceFreshness({ lastVerifiedAt: '2026-12-27' }, '2026-12-27').isStale).toBe(false);
    expect(evaluateReferenceFreshness({ lastVerifiedAt: '2025-01-01' }, '2026-12-27').isStale).toBe(true);
    expect(formatIstTimestamp('2026-12-27T11:30:00Z')).toContain('IST');
    expect(formatIstTimestamp('not-a-date')).toBe('Timestamp unavailable');

    const summary = buildPrintableSummary({
      notice: DEMO_CLOSURE_NOTICES.find((n) => n.id === 'notice-kl-wyn-03'),
      referenceEntries: [
        {
          observedDate: '2026-12-27',
          state: 'Kerala',
          district: 'Wayanad',
          corridorLabel: 'Ghat Km 5 user test@example.com',
          referenceCode: 'REF-101',
        },
      ],
      asOfIso: DEFAULT_AS_OF_ISO,
    });
    expect(summary).toContain('BLOCKED');
    expect(summary).toContain('[REDACTED_EMAIL]');
    expect(summary).not.toContain('test@example.com');
  });
});
