import { it, expect } from 'vitest';
import { loadWards, adapt, evaluate, restore, VERSION, projects, affordable } from './model';
const wards = await loadWards('en-IN');
const [summer, rain] = wards;
it('uses ranked local evidence and recalculates remaining funds', () => {
  const result = evaluate(summer, ['water', 'cool', 'cool']);
  expect(result.log.map((l) => [l.points, l.gap])).toEqual([
    [1, 'shade'],
    [0, 'access'],
    [2, 'water'],
  ]);
  expect(result).toMatchObject({ remaining: 0, score: 3, complete: true });
  expect(evaluate(rain, ['water']).score).toBe(0);
});
it('allows a perfect plan and a finish from every legal branch', () => {
  for (const w of wards) {
    expect(
      evaluate(
        w,
        w.levels.map((l) => l.needs[0]),
      ).score,
    ).toBe(2 * w.levels.length);
    function check(moves) {
      const state = evaluate(w, moves);
      if (state.complete) return;
      const choices = Object.keys(projects).filter((k) =>
        affordable(w, moves.length, state.remaining, k),
      );
      expect(choices.length).toBeGreaterThan(0);
      choices.forEach((k) => check([...moves, k]));
    }
    check([]);
  }
});
it('rejects malformed, over-budget and incompatible data', () => {
  for (const moves of [['cool', 'cool'], ['unknown'], ['water', 'water', 'water', 'water'], null])
    expect(() => evaluate(rain, moves)).toThrow();
  for (const pack of [
    { version: 0, wards },
    { version: VERSION, wards: [rain, rain] },
    { version: VERSION, wards: [{ ...rain, budget: 1 }] },
    { version: VERSION, wards: [{ ...rain, levels: [{}] }] },
  ])
    expect(() => adapt(pack)).toThrow();
  const save = { version: VERSION, id: rain.id, moves: ['water'], practice: true, review: true };
  expect(restore(wards, JSON.stringify(save))).toEqual(save);
  for (const change of [
    { version: 0 },
    { id: 'missing' },
    { moves: [] },
    { moves: ['cool', 'cool'] },
  ])
    expect(() => restore(wards, JSON.stringify({ ...save, ...change }))).toThrow();
});
it('localises site observations without changing the rules', async () => {
  const [local] = await loadWards('hi-IN');
  expect(local.levels[0].evidence).not.toBe(summer.levels[0].evidence);
  expect(evaluate(local, ['shade']).score).toBe(2);
  expect(await loadWards('unknown')).toEqual(wards);
});
