import { describe, expect, it } from 'vitest';
import {
  buildSubmissionDraft, catalogueSnapshots, noticeTiming, NOTICE_MONITOR_SOURCES,
  officialNoticeLink, snapshotChanges, snapshotFreshness, validNoticeDate, validateMonitorCorrection, validateProof,
} from './hearingNoticeMonitor';

const base = NOTICE_MONITOR_SOURCES[0];

describe('hearing notice snapshots', () => {
  it('validates calendar dates and official links', () => {
    expect(validNoticeDate('2026-02-30')).toBe(false);
    expect(validNoticeDate('2024-02-29')).toBe(true);
    expect(officialNoticeLink('https://thane.nic.in/en/notice/test/')).toBe(true);
    expect(officialNoticeLink('https://gov.in.example.com/')).toBe(false);
    expect(officialNoticeLink('http://dda.gov.in/')).toBe(false);
  });

  it('does not turn listing dates or hearing dates into deadlines', () => {
    expect(noticeTiming(NOTICE_MONITOR_SOURCES[2], '2026-12-24')).toBe('deadline unknown');
    expect(noticeTiming(NOTICE_MONITOR_SOURCES[1], '2026-12-24')).toBe('past scheduled hearing');
    expect(noticeTiming({ ...base, deadline: '2026-12-24' }, '2026-12-24')).toContain('confirm cutoff');
    expect(noticeTiming({ ...base, deadline: '2026-12-23' }, '2026-12-24')).toBe('past deadline');
    expect(noticeTiming(base, 'bad')).toBe('unknown');
    expect(snapshotFreshness('2026-09-25', '2026-12-24')).toBe('within review interval');
    expect(snapshotFreshness('2026-09-24', '2026-12-24')).toBe('review due');
    expect(snapshotFreshness('2026-12-25', '2026-12-24')).toBe('unknown');
  });

  it('deduplicates identical snapshots and preserves linked amendments', () => {
    const revised = { ...base, revision: 2, supersedes: 1, deadline: '2026-12-30' };
    const [group] = catalogueSnapshots([revised, base, { ...base }]);
    expect(group.current).toEqual(revised);
    expect(group.snapshots).toHaveLength(2);
    expect(snapshotChanges(base, revised)).toContainEqual({
      field: 'deadline', before: null, after: '2026-12-30',
    });
  });

  it('withholds current fields for conflicting revisions and duplicate URLs', () => {
    expect(catalogueSnapshots([base, { ...base, deadline: '2026-12-30' }])[0].current).toBeNull();
    expect(catalogueSnapshots([base, { ...base, revision: 3, supersedes: 2 }])[0].conflict).toBe(true);
    expect(catalogueSnapshots([base, { ...base, id: 'duplicate' }]).every(g => g.conflict)).toBe(true);
    expect(() => catalogueSnapshots([{ ...base, checked: 'not a date' }])).toThrow();
    expect(catalogueSnapshots([])).toEqual([]);
  });

  it('requires user-authored draft content and validates local records', () => {
    expect(buildSubmissionDraft(base, {}).ok).toBe(false);
    const draft = buildSubmissionDraft(base, { reference: 'section 2', grounds: 'My concern', request: 'Clarify' });
    expect(draft.text).toContain(base.url);
    expect(draft.text).toContain('not submitted');
    expect(validateMonitorCorrection({ reason: 'broken', url: 'https://example.com', note: 'Unavailable' }).ok).toBe(false);
    expect(validateMonitorCorrection({ reason: 'broken', url: base.url, note: 'Unavailable' }).ok).toBe(true);
    expect(validateProof({ date: '2026-12-25', channel: 'portal', suffix: '' }, '2026-12-24').ok).toBe(false);
    expect(validateProof({ date: '2026-12-24', channel: 'portal', suffix: 'AB12' }, '2026-12-24').ok).toBe(true);
    expect(validateProof({ date: '2026-12-24', channel: 'portal', suffix: '123456789' }, '2026-12-24').ok).toBe(false);
  });
});
