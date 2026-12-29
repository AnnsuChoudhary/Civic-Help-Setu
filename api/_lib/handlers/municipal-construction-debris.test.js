import { expect, it } from 'vitest';
import { createDebrisHandler } from './municipal-construction-debris.js';

// In-memory synthetic Firestore adapter. No production records or identities.
function database() {
  const docs = new Map();
  const ref = path => ({ path, collection: name => collection(path + '/' + name) });
  const snap = r => ({ exists: docs.has(r.path), data: () => docs.get(r.path) });
  function collection(path) {
    return {
      doc: id => ref(path + '/' + id),
      where: (field, op, value) => ({ limit: n => ({ get: async () => ({
        docs: [...docs.entries()].filter(([key, data]) => key.startsWith(path + '/') && data[field] === value)
          .slice(0, n).map(([key]) => snap(ref(key))),
      }) }) }),
    };
  }
  return {
    collection,
    getAll: async (...refs) => refs.map(snap),
    runTransaction: async fn => fn({
      get: async r => snap(r),
      create: (r, v) => { if (docs.has(r.path)) throw Error('duplicate'); docs.set(r.path, v); },
      set: (r, v) => docs.set(r.path, v),
      update: (r, v) => docs.set(r.path, { ...docs.get(r.path), ...v }),
    }),
  };
}
async function call(handler, method, url, body) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } };
  await handler({ method, url, body, headers: {} }, res);
  return res;
}
const now = () => new Date('2026-07-29T12:00:00Z');
const actor = { ok: true, actorId: 'synthetic-reviewer', role: 'admin', jurisdiction: 'Delhi' };
const observation = { action: 'observation', recordId: 'delhi-mcd-complaints', category: 'roadside',
  date: '2026-07-29', consent: true };

it('deduplicates public observations, protects the queue and scopes decisions', async () => {
  const db = database();
  let identity = actor;
  const handler = createDebrisHandler({ getDb: async () => db, verify: async () => identity, now });
  expect((await call(handler, 'POST', '/', { ...observation, phone: 'rejected' })).code).toBe(400);
  expect((await call(handler, 'POST', '/', observation)).code).toBe(202);
  expect((await call(handler, 'POST', '/', { ...observation, recordId: 'delhi-mcd-malba' })).value.duplicate).toBe(true);
  identity = { ...actor, jurisdiction: 'Maharashtra' };
  expect((await call(handler, 'GET', '/?queue=1')).value.reports).toHaveLength(0);
  identity = { ...actor, role: 'citizen' };
  expect((await call(handler, 'GET', '/?queue=1')).code).toBe(403);
  identity = actor;
  const queue = await call(handler, 'GET', '/?queue=1');
  const id = queue.value.reports[0].id;
  expect(queue.value.reports[0].provenance).toBeUndefined();
  expect((await call(handler, 'POST', '/', { action: 'review-observation', id, decision: 'reviewed' })).code).toBe(200);
  expect((await call(handler, 'POST', '/', { action: 'review-observation', id, decision: 'reviewed' })).code).toBe(200);
  expect((await call(handler, 'POST', '/', { action: 'review-observation', id, decision: 'rejected' })).code).toBe(409);
  expect((await call(handler, 'GET', '/?queue=1')).value.reports).toHaveLength(0);
});

it('requires scoped authorization for source decisions and records audit revisions', async () => {
  const db = database();
  let identity = { ...actor, jurisdiction: 'Maharashtra' };
  const handler = createDebrisHandler({ getDb: async () => db, verify: async () => identity, now });
  const command = { id: 'delhi-mcd-complaints', version: 1, revision: 0, action: 'publish', reason: 'verified' };
  expect((await call(handler, 'POST', '/', command)).code).toBe(403);
  identity = actor;
  expect((await call(handler, 'POST', '/', command)).value.review.revision).toBe(1);
  expect((await call(handler, 'POST', '/', command)).value.review.revision).toBe(1);
  // The shared audit store is tested separately; the adapter covers review persistence.
  expect((await call(handler, 'GET', '/')).value.reviews.find(r => r.id === command.id).revision).toBe(1);
  identity = { ok: false, status: 401 };
  expect((await call(handler, 'GET', '/?history=' + command.id)).code).toBe(401);
  const unavailable = createDebrisHandler({ getDb: async () => null, now });
  expect((await call(unavailable, 'POST', '/', observation)).code).toBe(503);
});

it('routes the feature through the API dispatcher without caching private responses', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
  const result = await call(dispatch, 'POST', '/api/municipal-construction-debris', { action: 'observation' });
  expect(result.code).toBe(400);
  expect(result.headers['Cache-Control']).toBe('private, no-store');
});
