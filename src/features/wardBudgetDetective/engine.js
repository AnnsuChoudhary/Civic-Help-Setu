import { buildCase, fields } from './levels';
export const VERSION = 1;
export const storageKey = 'chs.wardBudgetDetective';
const validText = (v) => typeof v === 'string' && v.trim().length > 0;
const fail = () => {
  throw new Error('Invalid case or progress');
};
export function validate(pack) {
  if (pack?.version !== VERSION || !Array.isArray(pack.cases)) fail();
  const ids = new Set();
  for (const item of pack.cases) {
    if (
      ![item?.id, item?.title, item?.objective].every(validText) ||
      ids.has(item.id) ||
      !Array.isArray(item.levels) ||
      !item.levels.length
    )
      fail();
    ids.add(item.id);
    const prior = new Map();
    for (const stage of item.levels) {
      if (
        ![stage?.id, stage?.title, stage?.document].every(validText) ||
        prior.has(stage.id) ||
        !Array.isArray(stage.variants ?? [])
      )
        fail();
      const choices = new Set();
      for (const row of [stage, ...(stage.variants ?? [])]) {
        if (row !== stage) {
          const conditions = Object.entries(row.when ?? {});
          if (!conditions.length || conditions.some(([id, key]) => !prior.get(id)?.has(key)))
            fail();
        }
        if (
          ![row.evidence, row.hint, row.reason, row.preferred].every(validText) ||
          !row.options ||
          Object.keys(row.options).length < 2 ||
          !Object.hasOwn(row.options, row.preferred)
        )
          fail();
        for (const [key, values] of Object.entries(row.options)) {
          if (
            !validText(key) ||
            !Array.isArray(values) ||
            values.length !== (key === row.preferred ? 2 : 3) ||
            !values.every(validText)
          )
            fail();
          choices.add(key);
        }
      }
      prior.set(stage.id, choices);
    }
  }
  return pack.cases;
}
export function compile(pack) {
  if (pack?.version !== VERSION || !Array.isArray(pack.cases)) fail();
  const cases = pack.cases.map((c) => {
    if (
      ![c?.ref, c?.period, c?.attachment, c?.included, c?.purpose].every(validText) ||
      c.included === c.attachment ||
      !Object.keys(fields).every((k) => Number.isSafeInteger(c[k]) && c[k] > 0) ||
      c.award !== c.order ||
      c.budget <= Math.max(c.order, c.completion) ||
      c.order === c.completion ||
      c.budget - c.completion === Math.abs(c.order - c.completion)
    )
      fail();
    return buildCase(c);
  });
  return validate({ version: pack.version, cases });
}
export async function loadCases() {
  const { pack } = await import('./cases.js');
  return compile(pack);
}
export function replay(item, answers) {
  if (!Array.isArray(answers) || answers.length > item.levels.length) fail();
  const decisions = new Map(),
    log = [];
  let score = 0;
  for (const base of item.levels) {
    const variant = base.variants?.find((v) =>
      Object.entries(v.when).every(([id, key]) => decisions.get(id) === key),
    );
    const stage = { ...base, ...variant };
    if (log.length === answers.length) return { stage, log, score };
    const key = answers[log.length];
    if (typeof key !== 'string' || !Object.hasOwn(stage.options, key)) fail();
    decisions.set(stage.id, key);
    const [action, result, finding] = stage.options[key];
    const points = Number(key === stage.preferred);
    score += points;
    log.push({ stage, action, result, finding, points });
  }
  return { stage: null, log, score };
}
export function restore(cases, raw) {
  const { version, id, practice, answers, review } = JSON.parse(raw);
  const item = cases.find((c) => c.id === id);
  if (version !== VERSION || !item || typeof practice !== 'boolean' || typeof review !== 'boolean')
    fail();
  replay(item, answers);
  if (review && !answers.length) fail();
  return { version, id, practice, answers, review };
}
