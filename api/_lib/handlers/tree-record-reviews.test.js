import { expect, it, vi } from 'vitest';
import { createTreeReview } from './tree-record-reviews.js';

const flag = { project: 'ka-kothnur', revision: 1, reason: 'conflict', topic: 'inspection', consent: true };
async function call(handler, method, body) {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, end() {}, json(data) { this.data = data; } };
  await handler({ method, body, headers: {} }, res);
  return res;
}

it('rejects identifiers, unknown project revisions and unprivileged decisions', async () => {
  const db = vi.fn();
  const handler = createTreeReview(db, async () => null);
  for (const patch of [{ notes: 'private' }, { consent: false }, { project: 'unknown' }, { revision: 0 }]) {
    expect((await call(handler, 'POST', { ...flag, ...patch })).code).toBe(400);
  }
  expect((await call(handler, 'GET')).code).toBe(403);
  expect((await call(handler, 'PATCH', { role: 'admin' })).code).toBe(403);
  expect(db).not.toHaveBeenCalled();
});

it('deduplicates flags and keeps one final human decision', async () => {
  const records = new Map();
  const handler = createTreeReview(() => ({
    collection: () => ({ doc: id => id }),
    runTransaction: fn => fn({
      get: id => ({ data: () => records.get(id) }),
      create: (id, value) => records.set(id, value),
      update: (id, changes) => records.set(id, { ...records.get(id), ...changes })
    })
  }), async () => 'reviewer');
  expect((await call(handler, 'POST', flag)).code).toBe(204);
  expect((await call(handler, 'POST', flag)).code).toBe(409);
  const id = [...records.keys()][0];
  const decision = { id, decision: 'unresolved' };
  expect((await call(handler, 'PATCH', decision)).code).toBe(204);
  expect((await call(handler, 'PATCH', decision)).code).toBe(409);
  expect(records.get(id)).toMatchObject({ reviewer: 'reviewer', status: 'unresolved' });
});

it('fails closed on storage errors', async () => {
  expect((await call(createTreeReview(() => null), 'POST', flag)).code).toBe(503);
});

it('registers review requests in the application dispatcher', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({
    gatewayMiddleware: null, backpressureMiddleware: null,
    meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
    idempotencyLayer: { execute: (req, res, _, run) => run() }
  });
  expect((await call((req, res) => dispatch({ ...req, url: '/api/tree-record-reviews' }, res),
    'POST', { ...flag, notes: 'private' })).code).toBe(400);
});
