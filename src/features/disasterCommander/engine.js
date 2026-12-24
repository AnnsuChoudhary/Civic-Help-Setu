export const VERSION = 1;
export const storageKey = 'chs.disasterCommander';
export const resources = {
  shelter: 'Shelter spaces',
  water: 'Water packs',
  transport: 'Accessible transport',
  messages: 'Accessible messages',
};
export const keys = Object.keys(resources);
const text = (v) => typeof v === 'string' && v.trim().length > 0;
const check = (ok) => {
  if (!ok) throw Error('Invalid scenario or progress');
};
const subset = (list) =>
  Array.isArray(list) && new Set(list).size === list.length && list.every((k) => keys.includes(k));
export function validate(pack) {
  check(pack?.version === VERSION && Array.isArray(pack.cases));
  const ids = new Set();
  for (const c of pack.cases) {
    check([c?.id, c?.title, c?.place, c?.objective].every(text) && !ids.has(c.id));
    ids.add(c.id);
    check(keys.every((k) => Number.isSafeInteger(c.stock?.[k]) && c.stock[k] >= 0));
    check(Array.isArray(c.levels) && c.levels.length);
    c.levels.forEach((level, i) => {
      check(
        text(level?.title) &&
          Number.isInteger(level.slots) &&
          level.slots > 0 &&
          level.slots <= keys.length,
      );
      if (level.fallback) check(i > 0);
      for (const row of [level, level.fallback].filter(Boolean)) {
        check(
          text(row.evidence) &&
            text(row.hint) &&
            subset(row.requests) &&
            row.requests.length >= level.slots,
        );
      }
    });
  }
  return pack.cases;
}
export async function loadCases() {
  const { pack } = await import('./scenarios.js');
  return validate(pack);
}
export function replay(item, answers) {
  check(Array.isArray(answers) && answers.length <= item.levels.length);
  const stock = { ...item.stock };
  const pending = Object.fromEntries(keys.map((k) => [k, 0]));
  const log = [];
  let score = 0;
  for (const level of item.levels) {
    const changed = Boolean(level.fallback && !log.at(-1)?.covered);
    const round = changed ? { ...level.fallback, title: level.title, slots: level.slots } : level;
    const priority = round.requests[0];
    for (const key of round.requests) pending[key]++;
    const available = keys.filter((key) => stock[key] > 0 && pending[key] > 0);
    const board = {
      round,
      changed,
      priority,
      available,
      stock: { ...stock },
      pending: { ...pending },
    };
    if (answers.length === log.length) return { board, log, score, stock, pending };
    const sent = answers[log.length];
    check(subset(sent) && sent.length <= round.slots && sent.every((k) => available.includes(k)));
    for (const key of sent) {
      stock[key]--;
      pending[key]--;
    }
    const covered = sent.includes(priority);
    const points = sent.length + Number(covered);
    score += points;
    log.push({ ...board, sent, points, covered, remaining: { ...pending } });
  }
  return { board: null, log, score, stock, pending };
}
export function restore(cases, raw) {
  const { version, id, practice, answers, review } = JSON.parse(raw);
  const item = cases.find((c) => c.id === id);
  check(
    version === VERSION && item && typeof practice === 'boolean' && typeof review === 'boolean',
  );
  replay(item, answers);
  check(!review || answers.length);
  return { version, id, practice, answers, review };
}
