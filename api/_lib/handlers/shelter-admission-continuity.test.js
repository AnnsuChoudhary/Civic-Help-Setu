import { expect, it } from 'vitest';
import { createShelterAdmissionHandler } from './shelter-admission-continuity.js';

// Synthetic in-memory transaction adapter.
function database() {
  const docs = new Map();
  const ref = path => ({ path, collection: name => collection(path + '/' + name) });
  const snap = r => ({ exists: docs.has(r.path), data: () => docs.get(r.path) });
  function collection(path) {
    return {
      doc: id => ref(path + '/' + id),
      orderBy: () => ({ limit: n => ({ get: async () => ({
        docs: [...docs.entries()].filter(([key]) => key.startsWith(path + '/')).slice(0, n)
          .map(([key]) => snap(ref(key))),
      }) }) }),
    };
  }
  return { collection, getAll: async (...refs) => refs.map(snap),
    runTransaction: async fn => fn({
      get: async r => snap(r), set: (r, v) => docs.set(r.path, v),
      create: (r, v) => { if (docs.has(r.path)) throw Error('duplicate'); docs.set(r.path, v); },
    }) };
}
async function call(handler, method, url, body) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } };
  await handler({ method, url, body, headers: {} }, res);
  return res;
}
const admin = { ok: true, actorId: 'synthetic', role: 'admin', jurisdiction: 'Delhi' };
const now = () => new Date('2026-07-29T12:00:00Z');

it('persists deduplicated source flags and enforces scoped review and audit access', async () => {
  const db = database();
  let identity = admin;
  const handler = createShelterAdmissionHandler({ getDb: async () => db, verify: async () => identity, now });
  const command = { id: 'delhi-suh-route', version: 1, revision: 0, action: 'submit', reason: 'conflict' };
  expect((await call(handler, 'POST', '/', { ...command, identityNumber: 'rejected' })).code).toBe(400);
  expect((await call(handler, 'POST', '/', command)).value.review.pending).toEqual(['conflict']);
  expect((await call(handler, 'POST', '/', command)).value.review.revision).toBe(1);
  const decision = { ...command, revision: 1, action: 'publish', reason: 'verified' };
  identity = { ...admin, jurisdiction: 'Maharashtra' };
  expect((await call(handler, 'POST', '/', decision)).code).toBe(403);
  expect((await call(handler, 'GET', '/?history=delhi-suh-route')).code).toBe(403);
  identity = { ...admin, jurisdiction: '' };
  expect((await call(handler, 'POST', '/', decision)).code).toBe(403);
  identity = admin;
  expect((await call(handler, 'POST', '/', decision)).value.review.revision).toBe(2);
  const history = await call(handler, 'GET', '/?history=delhi-suh-route');
  expect(history.value.events).toHaveLength(2);
  expect(history.value.events[0].actor).toBeUndefined();
  expect(history.headers['Cache-Control']).toBe('private, no-store');
  identity = { ok: false, status: 401 };
  expect((await call(handler, 'GET', '/?history=delhi-suh-route')).code).toBe(401);
});

it('fails safely when persistence is unavailable and dispatches without caching', async () => {
  const handler = createShelterAdmissionHandler({ getDb: async () => null, now });
  expect((await call(handler, 'GET', '/')).code).toBe(503);
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
  const result = await call(dispatch, 'POST', '/api/shelter-admission-continuity', { action: 'invalid' });
  expect(result.code).toBe(400);
  expect(result.headers['Cache-Control']).toBe('private, no-store');
});
