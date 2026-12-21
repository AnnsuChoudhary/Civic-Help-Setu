import { it, expect } from 'vitest';
import { buildDraft, initial, problem, readNotes } from './evidence';
const sample = {
  ...initial,
  date: '2025-06-04',
  url: 'https://example.org/ad',
  claim: 'Save 40%',
  context: 'Small print limits the offer.',
  references: 'Screenshot A',
};
it('separates claims, observations and references without reaching a verdict', () => {
  const draft = buildDraft(sample);
  for (const value of [
    sample.date,
    sample.url,
    'Exact wording: “Save 40%”',
    'My observations: Small print',
    'Evidence references: Screenshot A',
  ])
    expect(draft).toContain(value);
  expect(draft).not.toMatch(/illegal|unlawful|violation/i);
});
it('supports offline ad placements and optional references', () => {
  const print = { ...sample, url: '', references: '', advertiser: 'Paper, page 4' };
  expect(buildDraft(print)).toContain('Paper, page 4');
  expect(buildDraft(print)).not.toContain('Evidence references');
  for (const patch of [{ date: '' }, { claim: ' ' }, { advertiser: '' }])
    expect(buildDraft({ ...print, ...patch })).toBe('');
});
it('rejects invalid saved values, future dates and non-public URL formats', () => {
  for (const patch of [
    { url: 'file:///private/a' },
    { url: 'not a link' },
    { url: 'https://user:pw@example.org' },
    { date: '2025-02-30' },
    { claim: 'a'.repeat(2001) },
    { checked: ['wrong'] },
  ]) {
    const data = { ...sample, ...patch };
    expect(problem(data)).toBeTruthy();
    expect(() => readNotes(JSON.stringify(data))).toThrow();
  }
  expect(problem(sample, '2025-06-03')).toBeTruthy();
  expect(readNotes(JSON.stringify({ ...sample, unused: 'extra' }))).toEqual(sample);
});
