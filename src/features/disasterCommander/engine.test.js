import { expect, it } from 'vitest';
import { pack } from './scenarios';
import { validate, replay, restore, VERSION, keys } from './engine';
const cases = validate(pack);
const [flood] = cases;
it('carries forward unmet requests and changes the next report', () => {
  const sent = replay(flood, [['transport', 'water']]);
  expect(sent.board.changed).toBe(false);
  expect(sent.pending).toEqual({ shelter: 1, water: 1, transport: 0, messages: 1 });
  expect(sent.stock.transport).toBe(1);
  const held = replay(flood, [['shelter']]);
  expect(held.score).toBe(1);
  expect(held.board.changed).toBe(true);
  expect(held.board.priority).toBe('shelter');
  expect(held.board.round.evidence).toContain('unused');
});
it.each(cases)('checks all allocation combinations and stock conservation in $title', (item) => {
  let best = 0;
  function walk(answers) {
    const state = replay(item, answers);
    if (!state.board) {
      best = Math.max(best, state.score);
      for (const k of keys)
        expect(state.stock[k] + answers.filter((a) => a.includes(k)).length).toBe(item.stock[k]);
      expect(replay(item, answers)).toEqual(state);
      return;
    }
    const { available, round } = state.board;
    for (let mask = 0; mask < 2 ** available.length; mask++) {
      const selected = available.filter((_, i) => mask & (1 << i));
      if (selected.length <= round.slots) walk([...answers, selected]);
    }
  }
  walk([]);
  expect(best).toBe(8);
});
it('rejects duplicate, unavailable, depleted, over-limit and extra dispatches', () => {
  for (const answers of [
    [['water', 'water']],
    [['messages']],
    [['water', 'transport', 'shelter']],
    [['bad']],
    [['transport'], ['messages'], ['messages']],
    [[], [], [], []],
  ])
    expect(() => replay(flood, answers)).toThrow();
});
it('rejects unsupported packs and invalid saves and derives scores from actions', () => {
  for (const data of [
    { version: 0, cases },
    { version: VERSION, cases: [flood, flood] },
    { version: VERSION, cases: [{ ...flood, stock: {} }] },
    {
      version: VERSION,
      cases: [{ ...flood, levels: [{ ...flood.levels[0], requests: ['bad'] }] }],
    },
  ])
    expect(() => validate(data)).toThrow();
  const save = {
    version: VERSION,
    id: flood.id,
    practice: false,
    answers: [['water']],
    review: true,
  };
  expect(restore(cases, JSON.stringify({ ...save, score: 50 }))).toEqual(save);
  for (const patch of [{ version: 0 }, { id: 'missing' }, { answers: [['bad']] }, { answers: [] }])
    expect(() => restore(cases, JSON.stringify({ ...save, ...patch }))).toThrow();
});
