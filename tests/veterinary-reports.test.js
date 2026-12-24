import { describe, expect, it, vi } from 'vitest';
import { createVeterinaryReports } from '../api/_lib/handlers/veterinary-reports.js';
import { findServices, needsReview, notices } from '../src/components/veterinary/directory.js';

const report = { place: 'kollam', kind: 'illness' };

function fixture(options = {}) {
  const data = new Map();
  const collection = {
    add: async value => data.set('a', value),
    doc: id => id,
    where: (field, op, value) => ({
      limit: count => ({
        get: async () => ({
          docs: [...data.entries()].filter(([, d]) => d[field] === value)
            .slice(0, count).map(([id, d]) => ({ id, data: () => d })),
        }),
      }),
    }),
  };
  const db = {
    collection: () => collection,
    runTransaction: task => task({
      get: id => ({ exists: data.has(id), data: () => data.get(id) }),
      update: (id, changes) => data.set(id, { ...data.get(id), ...changes }),
    }),
  };
  const handler = createVeterinaryReports({
    database: async () => db,
    authorize: async req => req.headers.authorization ? { userId: 'moderator' } : { status: 401 },
    rate: { take: () => ({ allowed: true }) },
    ...options,
  });
  async function call(method, body, admin = false) {
    const res = {
      setHeader: vi.fn(),
      status(code) { this.code = code; return this; },
      json(value) { this.value = value; },
      end() {},
    };
    await handler({ method, body, headers: admin ? { authorization: 'test' } : {} }, res);
    expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'no-store');
    return res;
  }
  return { call, data };
}

describe('Veterinary observations', () => {
  it('keeps raw reports private, limits moderator output and never promotes them to notices', async () => {
    const { call, data } = fixture();
    const before = JSON.stringify(notices);
    expect((await call('POST', report)).value).toEqual({ status: 'pending' });
    expect(Object.keys(data.get('a')).sort()).toEqual(['createdAt', 'kind', 'place', 'status']);
    expect((await call('GET')).code).toBe(401);
    const review = { id: 'a', decision: 'reviewed' };
    expect((await call('PATCH', review)).code).toBe(401);
    expect((await call('PATCH', { ...review, decision: 'publish' }, true)).code).toBe(400);
    data.get('a').private = 'hidden';
    const queue = (await call('GET', undefined, true)).value.items;
    expect(queue[0]).toMatchObject(report);
    expect(queue[0]).not.toHaveProperty('private');
    expect((await call('PATCH', review, true)).code).toBe(200);
    expect(data.get('a').reviewer).toBe('moderator');
    expect((await call('PATCH', review, true)).code).toBe(409);
    expect((await call('GET', undefined, true)).value.items).toEqual([]);
    expect(JSON.stringify(notices)).toBe(before);
  });

  it.each([null, {}, { ...report, name: 'private' }, { ...report, place: 'constructor' },
    { ...report, kind: 'confirmed' }, { place: ['kollam'], kind: 'access' },
  ])('rejects malformed or identifying input %#', async body => {
    const { call, data } = fixture();
    expect((await call('POST', body)).code).toBe(400);
    expect(data.size).toBe(0);
  });

  it('handles throttling and unavailable storage without false success', async () => {
    const limited = fixture({ rate: { take: () => ({ allowed: false }) } });
    expect((await limited.call('POST', report)).code).toBe(429);
    const unavailable = fixture({ database: async () => null });
    expect((await unavailable.call('POST', report)).code).toBe(503);
  });
});

it('scopes statewide services and tests source review boundaries', () => {
  expect(findServices('kollam', 'Mobile unit')).toHaveLength(1);
  expect(findServices('tis', 'Helpline')).toEqual([]);
  expect(findServices('unknown', '')).toEqual([]);
  for (const { source } of [...findServices(), ...notices]) {
    expect(new URL(source.url).protocol).toBe('https:');
    const checked = Date.parse(source.checked);
    expect(needsReview(source, checked - 1)).toBe(true);
    expect(needsReview(source, checked + source.reviewDays * 86400000 - 1)).toBe(false);
    expect(needsReview(source, checked + source.reviewDays * 86400000)).toBe(true);
  }
});
