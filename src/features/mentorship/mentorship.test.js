import { it, expect } from 'vitest';
import { update, view } from '../../../api/_lib/mentorship.js';
import handler from '../../../api/_lib/handlers/mentorship.js';
import { outcomes } from './criteria';
const admin = { id: 'reviewer', admin: true };
const join = (id) => update([], { id }, { action: 'join' });
const request = (profiles, number = 1, kind = 'review') => ({
  action: 'confirm',
  useful: true,
  kind,
  number,
  channel: 'pull',
  helpers: profiles.map((p) => p.code),
});
const approve = (rows, event) =>
  update([...rows, event], admin, { action: 'approve', id: event.id });
it('requires useful confirmation, independent approval and equal, opt-in attribution', () => {
  const mentors = [join('a'), join('b')],
    recipient = { id: 'c' };
  const body = request(mentors);
  for (const patch of [
    { useful: false },
    { kind: 'comment' },
    { number: 0 },
    { helpers: ['unknown'] },
    { helpers: [mentors[0].code, mentors[0].code] },
  ])
    expect(() => update(mentors, recipient, { ...body, ...patch })).toThrow();
  const pending = update(mentors, recipient, body);
  const rows = [...mentors, pending];
  expect(view(rows, { id: 'a' }).profile.badges).toEqual([]);
  for (const actor of [
    recipient,
    { id: 'a', admin: true },
    { id: 'c', admin: true },
  ])
    expect(() =>
      update(rows, actor, { action: 'approve', id: pending.id }),
    ).toThrow();
  const done = [...mentors, approve(mentors, pending)];
  for (const id of ['a', 'b'])
    expect(view(done, { id }).profile.badges).toEqual(['Review partner']);
  expect(view(done)).toEqual({ listing: [] });
  done[0] = update(done, { id: 'a' }, { action: 'visibility', listed: true });
  expect(view(done).listing).toEqual([
    {
      alias: view(done, { id: 'a' }).profile.alias,
      badges: ['Review partner'],
    },
  ]);
  done[0] = update(done, { id: 'a' }, { action: 'visibility', listed: false });
  expect(view(done).listing).toEqual([]);
});
it('blocks self, duplicate, reciprocal and circular credit even across categories', () => {
  const a = join('a'),
    b = join('b'),
    c = join('c'),
    rows = [a, b, c];
  const send = (id, p, n) => update(rows, { id }, request([p], n, 'tutorial'));
  expect(() => send('a', a, 1)).toThrow();
  rows.push(send('a', b, 1));
  expect(() => update(rows, { id: 'a' }, request([b]))).toThrow();
  expect(() => send('b', a, 2)).toThrow();
  rows.push(send('b', c, 3));
  expect(() => send('c', a, 4)).toThrow();
});
it('requires three recipients and a full 30 days for sustained recognition', () => {
  const p = join('a'),
    rows = [p];
  Object.keys(outcomes).forEach((kind, i) => {
    const pending = update(
      rows,
      { id: 'recipient' + i },
      request([p], i + 1, kind),
      [0, 5, 29, 30][i] * 86400000,
    );
    rows.push(approve(rows, pending));
    const names = view(rows, { id: 'a' }).profile.badges;
    expect(names).toContain(outcomes[kind][0]);
    expect(names.includes('Sustained support')).toBe(i === 3);
  });
});
it('persists through the handler and excludes private records from public responses', async () => {
  const docs = new Map();
  const tx = {
    get: async () => ({
      docs: [...docs.values()].map((value) => ({ data: () => value })),
    }),
    set: (key, data) => docs.set(key, data),
  };
  const connect = async () => ({
    collection: () => ({ doc: (id) => id }),
    runTransaction: (fn) => fn(tx),
  });
  async function call(actor, body) {
    const res = {
      setHeader() {},
      status(s) {
        this.code = s;
        return this;
      },
      json(data) {
        return { code: this.code, data };
      },
    };
    return handler(
      {
        method: body ? 'POST' : 'GET',
        headers: actor ? { authorization: 'Bearer fixture-session' } : {},
        body,
      },
      res,
      { connect, identify: async () => actor },
    );
  }
  expect((await call(null, { action: 'join' })).code).toBe(401);
  const a = { id: 'a' };
  const {
    data: { profile },
  } = await call(a, { action: 'join' });
  await call({ id: 'b' }, request([profile]));
  const {
    data: { queue },
  } = await call(admin);
  expect(queue).toHaveLength(1);
  await call(admin, { action: 'approve', id: queue[0].id });
  await call(a, { action: 'visibility', listed: true });
  expect((await call()).data).toEqual({
    listing: [{ alias: profile.alias, badges: ['Review partner'] }],
  });
});
it('rejects repeat reviews and does not award rejected guidance', () => {
  const profile = join('a');
  const pending = update([profile], { id: 'b' }, request([profile]));
  const rejected = update([profile, pending], admin, {
    action: 'reject',
    id: pending.id,
  });
  expect(view([profile, rejected], { id: 'a' }).profile.badges).toEqual([]);
  expect(() => approve([profile], rejected)).toThrow();
  expect(view([profile, pending], { id: 'b' }).queue).toBeNull();
});
