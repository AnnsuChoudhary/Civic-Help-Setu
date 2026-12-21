import { it, expect } from 'vitest';
import { tender } from './case';
import { validate, VERSION, replay, restore } from './engine';
const good = ['publish', 'pair', 'recuse', 'birch', 'hold', 'follow'];
it('reconstructs a perfect file and scores individual findings', () => {
  expect(replay(tender, good)).toMatchObject({ score: 6, stage: null });
  const result = replay(tender, ['private', ...good.slice(1)]);
  expect(result.score).toBe(5);
  expect(result.log[0].finding).toBe('Unequal access to criteria');
  expect(result.log[0].stage.reason).toContain('N1');
});
it('follows panel and inspection records and rejects out-of-branch actions', () => {
  const start = ['delay', 'one', 'retain'];
  expect(replay(tender, start).stage.preferred).toBe('rescore');
  expect(() => replay(tender, [...start, 'birch'])).toThrow();
  expect(replay(tender, ['publish', 'pair', 'ban']).stage.preferred).toBe('restore');
  const paid = [...start, 'rescore', 'pay'];
  expect(replay(tender, paid).stage.preferred).toBe('refer');
  expect(replay(tender, [...paid, 'refer']).score).toBe(2);
  expect(replay(tender, [...good.slice(0, 4), 'erase']).stage.preferred).toBe('preserve');
});
it('terminates deterministically with evidence and feedback on every legal path', () => {
  let total = 0;
  function visit(answers) {
    const result = replay(tender, answers);
    if (result.stage) {
      for (const key of Object.keys(result.stage.options)) visit([...answers, key]);
      return;
    }
    total++;
    expect(result.log.length).toBe(6);
    expect(result.score).toBe(result.log.filter((e) => !e.finding).length);
    expect(result.log.every((e) => e.stage.reason && e.stage.evidence && e.result)).toBe(true);
    expect(replay(tender, answers)).toEqual(result);
  }
  visit([]);
  expect(total).toBe(378);
});
it('validates versions, required fields, branch links and saved decisions', () => {
  const pack = { version: VERSION, cases: [tender] };
  expect(validate(pack)).toEqual([tender]);
  for (const invalid of [
    { ...pack, version: 0 },
    { ...pack, cases: [tender, tender] },
    ...['preferred', 'hint', 'reason', 'options', 'variants'].map((k) => ({
      ...pack,
      cases: [
        {
          ...tender,
          levels: [
            { ...tender.levels[0], [k]: k === 'variants' ? [{ when: { missing: 'no' } }] : '' },
          ],
        },
      ],
    })),
  ])
    expect(() => validate(invalid)).toThrow();
  const save = { version: VERSION, id: tender.id, practice: false, answers: good, review: false };
  expect(restore([tender], JSON.stringify({ ...save, score: 90 }))).toEqual(save);
  for (const patch of [
    { version: 0 },
    { answers: ['bad'] },
    { id: 'missing' },
    { answers: [...good, 'close'] },
    { review: true, answers: [] },
  ])
    expect(() => restore([tender], JSON.stringify({ ...save, ...patch }))).toThrow();
});
