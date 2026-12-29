import { describe, expect, it } from 'vitest';
import { createForestRightsReviewHandler } from './state-forest-rights-reviews.js';
import { RECORDS } from '../../../src/features/stateForestRightsJourney/catalog.js';

const limit = { take: () => ({ allowed: true }) };
function memoryDb() {
  const values = new Map();
  const ref = id => ({ id, collection: () => ({ doc: n => ref(id + '/events/' + n),
    orderBy: () => ({ limit: () => ({ get: async () => ({ docs: [...values.entries()].filter(([k]) => k.startsWith(id + '/events/'))
      .map(([, v]) => ({ data: () => v })) }) }) }) }) });
  return { values, collection: () => ({ doc: ref }), getAll: async (...refs) => refs.map(r => ({ data: () => values.get(r.id) })),
    runTransaction: async fn => fn({ get: async r => ({ data: () => values.get(r.id) }),
      set: (r, v) => values.set(r.id, v), create: (r, v) => { if (values.has(r.id)) throw Error('duplicate'); values.set(r.id, v); } }) };
}
async function call(handler, method, body, url = '/') {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, url, headers: {} }, res);
  return res;
}
describe('forest rights source review API', () => {
  it('deduplicates reports, validates commands, scopes review and records audit events', async () => {
    const db = memoryDb();
    const options = { getDb: async () => db, rate: limit, readLimit: limit, now: () => new Date('2026-12-29T12:00:00Z') };
    const handler = createForestRightsReviewHandler({ ...options, verify: async () => ({ ok: true, role: 'admin', actorId: 'synthetic-editor', jurisdiction: 'Maharashtra' }) });
    const command = { id: 'mh-scheduled-appeal', version: 1, revision: 0, action: 'submit', reason: 'conflict' };
    expect((await call(handler, 'POST', { ...command, name: 'synthetic' })).code).toBe(400);
    expect((await call(handler, 'POST', command)).data.review.revision).toBe(1);
    expect((await call(handler, 'POST', command)).data.review.revision).toBe(1);
    const decision = { ...command, revision: 1, action: 'publish', reason: 'verified' };
    const outsider = createForestRightsReviewHandler({ ...options, verify: async () => ({ ok: true, role: 'admin', actorId: 'synthetic-editor', jurisdiction: 'Odisha' }) });
    expect((await call(outsider, 'POST', decision)).code).toBe(403);
    expect((await call(outsider, 'GET', null, '/?history=' + command.id)).code).toBe(403);
    expect((await call(handler, 'POST', decision)).data.review.pending).toEqual([]);
    const history = await call(handler, 'GET', null, '/?history=' + command.id);
    expect(history.data.events).toHaveLength(2);
    expect(JSON.stringify(history.data)).not.toContain('synthetic-editor');
  });

  it('fails closed when storage or authentication is unavailable', async () => {
    const handler = createForestRightsReviewHandler({ getDb: async () => null, verify: async () => ({ ok: false, status: 401 }), rate: limit, readLimit: limit });
    expect((await call(handler, 'GET')).code).toBe(503);
    expect((await call(handler, 'GET', null, '/?history=' + RECORDS[0].id)).code).toBe(401);
  });

  it('registers the endpoint on the existing dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    expect((await call(dispatch, 'POST', {}, '/api/state-forest-rights-reviews')).code).toBe(400);
  }, 30000);
});
