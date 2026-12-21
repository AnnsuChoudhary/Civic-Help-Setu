import { it, expect } from 'vitest';
import { pack } from './cases';
import { compile, replay, restore, VERSION } from './engine';
import { sourceStatus, sources } from './guidance';
const cases = compile(pack);
const [lane, park] = cases;
it('derives opposite answer keys and checkable calculations', () => {
  expect(replay(lane, ['order', 'above', 'missing', 'specific', 'local']).score).toBe(5);
  expect(replay(park, ['order', 'below', 'missing', 'specific', 'local']).score).toBe(5);
  expect(replay(lane, ['order']).stage.reason).toContain('₹12,000 above');
  expect(replay(park, ['order']).stage.reason).toContain('₹14,000 below');
});
it('uses a correction branch and rejects out-of-branch choices', () => {
  const run = replay(lane, ['budget', 'ceiling']);
  expect(run.stage.preferred).toBe('pair');
  expect(run.stage.reason).toContain('W3');
  expect(() => replay(lane, ['budget', 'ceiling', 'missing'])).toThrow();
  expect(replay(lane, ['budget', 'ceiling', 'pair']).score).toBe(1);
});
it.each(cases)('replays all $ref paths with consistent explanations and scores', (item) => {
  let count = 0;
  function visit(answers) {
    const run = replay(item, answers);
    if (run.stage) {
      for (const key of Object.keys(run.stage.options)) visit([...answers, key]);
      return;
    }
    count++;
    expect(run.log.length).toBe(5);
    expect(run.score).toBe(run.log.filter((e) => !e.finding).length);
    expect(run.log.every((e) => e.stage.reason && e.stage.evidence && e.result)).toBe(true);
    expect(replay(item, answers)).toEqual(run);
  }
  visit([]);
  expect(count).toBe(216);
});
it('rejects impossible amounts, ambiguous options and incompatible content', () => {
  expect(() => compile({ ...pack, version: 0 })).toThrow();
  const [row] = pack.cases;
  expect(() => compile({ ...pack, cases: [row, row] })).toThrow();
  for (const patch of [
    { order: -1 },
    { award: 500 },
    { completion: 96000 },
    { attachment: '' },
    { completion: NaN },
  ]) {
    expect(() => compile({ ...pack, cases: [{ ...row, ...patch }] })).toThrow();
  }
});
it('validates saved choices and ignores untrusted scores', () => {
  const save = { version: VERSION, id: lane.id, practice: false, answers: ['order'], review: true };
  expect(restore(cases, JSON.stringify({ ...save, score: 90 }))).toEqual(save);
  for (const patch of [{ version: 0 }, { answers: ['bad'] }, { id: 'missing' }, { answers: [] }])
    expect(() => restore(cases, JSON.stringify({ ...save, ...patch }))).toThrow();
});
it('flags overdue and unverified references', () => {
  const s = sources[0];
  expect(sourceStatus(s, s.checked)).toBe('Reviewed');
  expect(sourceStatus(s, s.due)).toContain('overdue');
  expect(sourceStatus({ ...s, verified: false }, s.checked)).toContain('Unverified');
});
