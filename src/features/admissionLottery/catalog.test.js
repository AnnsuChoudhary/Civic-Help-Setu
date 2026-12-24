import { it, expect } from 'vitest';
import { records, indexRecords, search, status, citation } from './catalog';
import { blank, validRecord, questions } from './compare';
const rows = indexRecords(records);
const draw = rows.find((r) => r.id === 'dl-draw');
it('imports idempotently and rejects conflicting versions', () => {
  expect(indexRecords([...rows, ...rows])).toEqual(rows);
  expect(() => indexRecords([...rows, { ...draw, title: 'Other' }])).toThrow(/Conflicting/);
});
it.each([
  { id: '' },
  { url: 'http://edudel.nic.in' },
  { url: 'https://example.com' },
  { checked: '2026-02-29' },
  { authority: undefined },
  { published: '2027-01-01' },
  { area: 'XX' },
  { topic: 'Fake' },
  { days: -1 },
  { version: 2 },
  { next: 'missing' },
  { next: 'kv-school' },
  { cycle: null },
])('rejects malformed notices %o', (change) => {
  expect(() => indexRecords(rows.map((r) => (r === draw ? { ...r, ...change } : r)))).toThrow();
});
it('keeps the national statute distinct from school-level notices', () => {
  expect(search(rows, 'KV', 'Appeal', '').map((r) => r.id)).toEqual(['in-appeal']);
  expect(search(rows, 'DL', 'Appeal', '').map((r) => r.id)).toEqual(['dl-commission', 'in-appeal']);
  expect(search(rows, 'DL', 'Draw', 'delhi lottery')).toEqual([draw]);
  expect(search(rows, 'KV', '', 'dl-results')).toEqual([]);
  expect(search(rows, 'KV', 'Results', 'waitlisted')[0].next).toBe('kv-school');
});
it('expires at the refresh boundary and marks review gaps', () => {
  expect(status(draw, 'approved', '2026-12-30')).toBe('Source checked');
  expect(status(draw, 'approved', '2026-12-31')).toContain('Stale');
  expect(status(draw, 'pending', '2026-12-31')).toContain('disputed');
  expect(status(draw, 'retired', '2027-01-07')).toBe('Retired');
  expect(status(draw, undefined, draw.checked)).toContain('unverified');
  expect(citation(draw, 'pending')).toContain('2026–27');
});
it('guards chronology, personal information and evidence enums', () => {
  expect(validRecord(blank())).toBe(true);
  for (const delta of [
    { submitted: '2026-02-29' },
    { submitted: '2026-01-02', published: '2026-01-01' },
    { note: '12345678901' },
    { evidence: ['child name'] },
    { decision: 'Admitted' },
    { checks: [] },
  ]) {
    expect(validRecord({ ...blank(), ...delta })).toBe(false);
  }
});
it.each([
  ['Waitlisted', 'vacancy'],
  ['Not selected', 'priority group'],
  ['Provisional selection', 'document verification'],
  ['Refusal notice', 'written reasons'],
  ['Unavailable', 'inconclusive'],
])('responds to %s without predicting a result', (result, text) =>
  expect(questions({ ...blank(), result })[0]).toContain(text),
);
it('separates a local authority decision from a school reply', () => {
  const d = blank();
  d.checks[0] = 'Different';
  expect(questions(d).join(' ')).toContain('School and session differs');
  expect(questions({ ...d, decision: 'School reply' }).join(' ')).toContain(
    'not a local authority decision',
  );
  expect(questions({ ...d, decision: 'Local authority decision' }).join(' ')).toContain(
    'appeal body',
  );
});
it('keeps a school response separate from a section 32 appeal draft', () => {
  const draft = { ...blank(), purpose: 'Section 32 appeal preparation', decision: 'School reply' };
  expect(validRecord(draft)).toBe(false);
  draft.decision = 'Local authority decision';
  expect(validRecord(draft)).toBe(true);
  expect(questions(draft).join(' ')).toContain('written local authority decision');
});
