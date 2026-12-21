import { it, expect } from 'vitest';
import { pack } from './scenarios';
import { validate, VERSION, replay, restore } from './engine';
const [scenario] = validate(pack);
const best = ['list', 'basic', 'due', 'app', 'off', 'leave'];
it('scores independent tasks and explains the alternatives', () => {
  expect(replay(scenario, best)).toMatchObject({ score: 6, stage: null });
  const run = replay(scenario, ['once', ...best.slice(1)]);
  expect(run.score).toBe(5);
  expect(run.log[0].finding).toBe('Unnecessary location');
  expect(run.log[0].stage.reason).toContain('Lake Gate');
});
it('changes later prompts for ongoing grants and rejects answers from other branches', () => {
  const actions = ['always', 'basic', 'bundle', 'app'];
  expect(replay(scenario, actions).stage.preferred).toBe('both');
  expect(() => replay(scenario, [...actions, 'off'])).toThrow();
  expect(replay(scenario, [...actions, 'both']).stage.preferred).toBe('revoke');
  expect(replay(scenario, [...actions, 'both', 'revoke']).score).toBe(4);
});
it('replays every route deterministically with feedback', () => {
  let count = 0;
  function visit(answers) {
    const run = replay(scenario, answers);
    if (run.stage) {
      for (const key of Object.keys(run.stage.options)) visit([...answers, key]);
      return;
    }
    count++;
    expect(run.log.length).toBe(6);
    expect(run.score).toBe(run.log.filter((e) => !e.finding).length);
    expect(run.log.every((e) => e.stage.reason && e.stage.evidence && e.result)).toBe(true);
    expect(replay(scenario, answers)).toEqual(run);
  }
  visit([]);
  expect(count).toBe(216);
});
it('rejects unsupported versions, duplicate cases, missing content and invalid links', () => {
  expect(() => validate({ ...pack, version: 0 })).toThrow();
  expect(() => validate({ ...pack, cases: [scenario, scenario] })).toThrow();
  for (const patch of [
    { preferred: 'missing' },
    { hint: '' },
    { reason: '' },
    { options: {} },
    { variants: [{ when: { missing: 'no' } }] },
  ]) {
    expect(() =>
      validate({
        ...pack,
        cases: [{ ...scenario, levels: [{ ...scenario.levels[0], ...patch }] }],
      }),
    ).toThrow();
  }
});
it('restores only validated decisions and ignores injected scores', () => {
  const save = { version: VERSION, id: scenario.id, practice: false, answers: best, review: false };
  expect(restore(pack.cases, JSON.stringify({ ...save, score: 90 }))).toEqual(save);
  for (const patch of [
    { version: 0 },
    { answers: ['bad'] },
    { id: 'missing' },
    { answers: [...best, 'close'] },
    { review: true, answers: [] },
  ])
    expect(() => restore(pack.cases, JSON.stringify({ ...save, ...patch }))).toThrow();
});
