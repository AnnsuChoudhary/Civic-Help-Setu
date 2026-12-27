import { describe, it, expect } from 'vitest';
import {
  buildPrintableSummary,
  evaluateDeadline,
  evaluateFreshness,
  filterNotices,
  normalizeDraft,
  resolveGuidance,
} from './engine.js';

const REF_DATE = '2026-12-27';

describe('evaluateFreshness', () => {
  it('classifies verified, stale, unavailable, superseded, and undated records accurately', () => {
    expect(evaluateFreshness({ lastVerifiedAt: '2026-12-27' }, REF_DATE).status).toBe('verified');

    const stale = evaluateFreshness({ lastVerifiedAt: '2026-04-01' }, REF_DATE);
    expect(stale.status).toBe('stale');
    expect(stale.daysOld).toBeGreaterThan(180);
    expect(stale.warning).toContain('threshold: 180 days');

    expect(evaluateFreshness({ status: 'unavailable', lastVerifiedAt: '2026-09-05' }, REF_DATE).status).toBe(
      'unavailable',
    );
    expect(evaluateFreshness({ status: 'superseded', lastVerifiedAt: '2026-03-15' }, REF_DATE).status).toBe(
      'superseded',
    );
    expect(evaluateFreshness({ lastVerifiedAt: '' }, REF_DATE).status).toBe('missing_date');
    expect(evaluateFreshness(null, REF_DATE).status).toBe('unavailable');
  });
});

describe('evaluateDeadline', () => {
  it('computes expired, urgent, upcoming, open, and unknown urgency tiers', () => {
    expect(evaluateDeadline('', -10, REF_DATE).level).toBe('unknown');
    expect(evaluateDeadline('2026-12-20', -10, REF_DATE).level).toBe('expired');
    expect(evaluateDeadline('2027-01-10', -10, REF_DATE).level).toBe('urgent');
    expect(evaluateDeadline('2027-01-25', -10, REF_DATE).level).toBe('upcoming');
    expect(evaluateDeadline('2027-03-15', -10, REF_DATE).level).toBe('open');
  });
});

describe('resolveGuidance', () => {
  it('resolves district and department variations with official sources and non-submission disclaimer', () => {
    const result = resolveGuidance({
      examBodyId: 'mpsc',
      districtId: 'pune',
      departmentId: 'revenue',
      workflowType: 'disability-accommodation',
      examDate: '2027-01-20',
      referenceDate: REF_DATE,
    });
    expect(result.authorityLabel).toContain('Pune');
    expect(result.departmentVariationNote).toContain('Revenue');
    expect(result.sources.some((s) => s.url === 'https://mpsc.gov.in')).toBe(true);
    expect(result.sources.some((s) => s.url === 'https://disabilityaffairs.gov.in')).toBe(true);
    expect(result.disclaimer).toContain('does NOT submit requests');
    expect(result.deadline.level).toBe('upcoming');
  });

  it('returns null for an unknown workflow id', () => {
    expect(resolveGuidance({ workflowType: 'non-existent' })).toBeNull();
  });
});

describe('filterNotices', () => {
  it('links superseded v1 and active v2 notices properly', () => {
    const mpscNotices = filterNotices({ examBodyId: 'mpsc', referenceDate: REF_DATE });
    const v2 = mpscNotices.find((n) => n.version === 'v2');
    const v1 = mpscNotices.find((n) => n.version === 'v1');
    expect(v2.supersedes.id).toBe(v1.id);
    expect(v1.supersededBy.id).toBe(v2.id);
  });

  it('filters stale and unavailable notices accurately', () => {
    const stale = filterNotices({ status: 'stale', referenceDate: REF_DATE });
    expect(stale.length).toBeGreaterThanOrEqual(1);
    expect(stale.every((n) => n.freshness.status === 'stale')).toBe(true);

    const unavailable = filterNotices({ status: 'unavailable', referenceDate: REF_DATE });
    expect(unavailable.length).toBeGreaterThanOrEqual(1);
    expect(unavailable.every((n) => n.status === 'unavailable')).toBe(true);
  });

  it('returns empty array when search matches nothing', () => {
    expect(filterNotices({ query: 'zzz-no-match-999', referenceDate: REF_DATE })).toEqual([]);
  });
});

describe('normalizeDraft & buildPrintableSummary', () => {
  it('masks sensitive identifiers and includes non-submission disclaimer in printable summary', () => {
    const draft = normalizeDraft({
      examBodyId: 'kpsc',
      districtId: 'ernakulam',
      departmentId: 'health-services',
      workflowType: 'admit-card-correction',
      examDate: '2027-01-20',
      referenceLabel: 'KPSC202600884',
      notes: 'Contact 9876543210 or mail foo@example.org',
      checkedDocIds: ['admit-card-copy'],
    });
    expect(draft.referenceLabel).toBe('••••-84');
    expect(draft.notes).not.toContain('9876543210');
    expect(draft.notes).not.toContain('foo@example.org');

    const summary = buildPrintableSummary(draft, REF_DATE);
    expect(summary).toContain('NOT AN OFFICIAL SUBMISSION');
    expect(summary).toContain('••••-84');
    expect(summary).not.toContain('KPSC202600884');
    expect(summary).not.toContain('9876543210');
    expect(summary).toContain('Required Documents Ready: 1 of 3');
  });
});
