import { describe, expect, it, vi } from 'vitest';
import { directory } from '../../../src/features/districtRenewableDisclosure/engine.js';
import { createDistrictRenewableHandler } from './district-renewable-disclosures.js';

const allow = { take: () => ({ allowed: true }) };
function memoryDb() {
  const docs = new Map();
  const ref = path => ({ path, id: path.split('/').at(-1), collection: name => collection(path + '/' + name) });
  const collection = path => ({ doc: id => ref(path + '/' + id),
    orderBy: key => ({ limit: count => ({ get: async () => ({ docs: [...docs.entries()]
      .filter(([name]) => name.startsWith(path + '/') && !name.slice(path.length + 1).includes('/'))
      .sort((a, b) => b[1][key] - a[1][key]).slice(0, count)
      .map(([, value]) => ({ data: () => value })) }) }) }),
  });
  const snapshot = r => ({ exists: docs.has(r.path), data: () => docs.get(r.path) });
  return { docs, db: { collection, getAll: async (...refs) => refs.map(snapshot),
    runTransaction: async work => work({
      get: async r => snapshot(r), set: (r, v) => docs.set(r.path, v),
      create: (r, v) => { if (docs.has(r.path)) throw Error('duplicate'); docs.set(r.path, v); },
    }),
  } };
}
async function call(handler, method, body, query = {}) {
  const res = { code: 200, body: null, setHeader() {}, status(code) { this.code = code; return this; },
    json(data) { this.body = data; return this; } };
  await handler({ method, body, query, headers: {} }, res);
  return res;
}
const command = (action, reason, revision = 0) => ({ id: directory.records[0].id,
  version: directory.records[0].version, action, reason, revision });

describe('renewable source review API', () => {
  it('validates flags, records decisions and enforces jurisdiction on the server', async () => {
    const { db, docs } = memoryDb();
    let actor = { ok: false, status: 401 };
    const handler = createDistrictRenewableHandler({ getDb: async () => db, verify: async () => actor,
      rate: allow, readLimit: allow, now: () => new Date('2026-07-29T12:00:00Z') });
    const flag = command('submit', 'changed');
    expect((await call(handler, 'POST', { ...flag, phone: 'private' })).code).toBe(400);
    expect((await call(handler, 'POST', flag)).code).toBe(200);
    expect((await call(handler, 'POST', flag)).code).toBe(200);
    expect(docs.size).toBe(2);
    expect((await call(handler, 'POST', command('publish', 'verified', 1))).code).toBe(401);
    actor = { ok: true, role: 'admin', actorId: 'test-editor', jurisdiction: 'Kerala' };
    expect((await call(handler, 'POST', command('publish', 'verified', 1))).code).toBe(403);
    actor.jurisdiction = 'Maharashtra';
    const decision = await call(handler, 'POST', command('publish', 'verified', 1));
    expect(decision.code).toBe(200);
    expect(decision.body.review.pending).toEqual([]);
    expect(decision.body.review.revision).toBe(2);
    expect((await call(handler, 'GET')).body.reviews).toHaveLength(directory.records.length);
    const query = { history: directory.records[0].id };
    const history = await call(handler, 'GET', null, query);
    expect(history.body.events.map(e => e.revision)).toEqual([1, 2]);
    expect(history.body.events[1].actor).toBeUndefined();
    actor.jurisdiction = 'Kerala';
    expect((await call(handler, 'GET', null, query)).code).toBe(403);
  });

  it('fails closed on unavailable storage and limits abuse', async () => {
    const getDb = vi.fn(async () => null);
    const handler = createDistrictRenewableHandler({ getDb, rate: allow, readLimit: allow });
    expect((await call(handler, 'POST', command('submit', 'broken'))).code).toBe(503);
    const limited = createDistrictRenewableHandler({ getDb, rate: { take: () => ({ allowed: false, retryAfterSeconds: 30 }) } });
    expect((await call(limited, 'POST', command('submit', 'broken'))).code).toBe(429);
    expect(getDb).toHaveBeenCalledTimes(1);
  });

  it('registers the route in the shared dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null,
      meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
      idempotencyLayer: { execute: (_req, _res, _key, run) => run() } });
    const res = { code: 200, setHeader() {}, status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
    await dispatch({ method: 'POST', url: '/api/district-renewable-disclosures', headers: {},
      body: { ...command('submit', 'broken'), extra: 'not allowed' } }, res);
    expect(res.code).toBe(400);
  });
});
