import { describe, expect, it } from 'vitest';
import { createPensionReviewHandler } from './disability-pension-review-sources.js';
import { RECORDS } from '../../../src/features/disabilityPensionReview/catalog.js';

const limit = { take: () => ({ allowed: true }) };
const admin = { ok: true, role: 'admin', actorId: 'synthetic-reviewer', jurisdiction: 'Kerala' };
function memoryDb() {
  const values = new Map();
  const ref = id => ({ id, collection: () => ({ doc: n => ref(id + '/events/' + n),
    orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [...values.entries()].filter(([key]) => key.startsWith(id + '/events/'))
      .map(([, value]) => ({ data: () => value })) }) }) }) }) });
  return { values, collection: () => ({ doc: ref }), getAll: async (...refs) => refs.map(r => ({ data: () => values.get(r.id) })),
    runTransaction: async fn => fn({ get: async r => ({ data: () => values.get(r.id) }),
      set: (r, v) => values.set(r.id, v), create: (r, v) => { if (values.has(r.id)) throw Error('duplicate'); values.set(r.id, v); } }) };
}
async function call(handler, method, body, url = '/') {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, url, headers: {} }, res);
  return res;
}

describe('pension source review API', () => {
  it('deduplicates flags, validates commands and protects review history and decisions', async () => {
    const db = memoryDb();
    const handler = createPensionReviewHandler({ getDb: async () => db, verify: async () => admin, rate: limit, readLimit: limit,
      now: () => new Date('2026-12-29T12:00:00Z') });
    const command = { id: RECORDS[0].id, version: 1, revision: 0, action: 'submit', reason: 'conflict' };
    expect((await call(handler, 'POST', { ...command, phone: 'synthetic' })).code).toBe(400);
    expect((await call(handler, 'POST', command)).data.review.revision).toBe(1);
    expect((await call(handler, 'POST', command)).data.review.revision).toBe(1);
    const outsider = createPensionReviewHandler({ getDb: async () => db, verify: async () => ({ ...admin, jurisdiction: 'Tamil Nadu' }), rate: limit, readLimit: limit });
    const decision = { ...command, revision: 1, action: 'publish', reason: 'verified' };
    expect((await call(outsider, 'POST', decision)).code).toBe(403);
    expect((await call(outsider, 'GET', null, '/?history=' + command.id)).code).toBe(403);
    expect((await call(handler, 'POST', decision)).data.review.pending).toEqual([]);
    const history = await call(handler, 'GET', null, '/?history=' + command.id);
    expect(history.data.events).toHaveLength(2);
    expect(JSON.stringify(history.data)).not.toContain(admin.actorId);
  });

  it('fails closed for unavailable storage and missing authentication', async () => {
    const handler = createPensionReviewHandler({ getDb: async () => null, verify: async () => ({ ok: false, status: 401 }), rate: limit, readLimit: limit });
    expect((await call(handler, 'GET')).code).toBe(503);
    expect((await call(handler, 'GET', null, '/?history=' + RECORDS[0].id)).code).toBe(401);
    expect((await call(handler, 'POST', { id: RECORDS[0].id, version: 1, revision: 0, action: 'publish', reason: 'verified' })).code).toBe(401);
  });

  it('registers the endpoint on the shared dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    expect((await call(dispatch, 'POST', {}, '/api/disability-pension-review-sources')).code).toBe(400);
  }, 30000);
});
