import { expect, it, vi } from 'vitest';
import { createWetlandHandler } from './wetland-reviews.js';

const report = { site: 'kl-ashtamudi', revision: 1, topic: 'works', reason: 'conflict', consent: true };
async function call(handler, method, body) {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, end() {}, json(data) { this.data = data; } };
  await handler({ method, body, headers: {} }, res);
  return res;
}

it('rejects coordinates, free text, stale sources and missing consent before storage', async () => {
  const connect = vi.fn();
  const handler = createWetlandHandler(connect);
  for (const patch of [{ lat: 9 }, { notes: 'test' }, { consent: false }, { site: 'unknown' }, { revision: 0 }]) {
    expect((await call(handler, 'POST', { ...report, ...patch })).code).toBe(400);
  }
  expect(connect).not.toHaveBeenCalled();
});

it('rejects public queue access and returns failure on unavailable storage', async () => {
  const handler = createWetlandHandler(() => null, async () => null);
  expect((await call(handler, 'GET')).code).toBe(403);
  expect((await call(handler, 'PATCH', {})).code).toBe(403);
  expect((await call(handler, 'POST', report)).code).toBe(503);
});

it('keeps a single report per version and accepts only one human decision', async () => {
  const records = new Map();
  const handler = createWetlandHandler(() => ({
    collection: () => ({ doc: id => id }),
    runTransaction: fn => fn({
      get: id => ({ data: () => records.get(id) }),
      create: (id, value) => records.set(id, value),
      update: (id, changes) => records.set(id, { ...records.get(id), ...changes })
    })
  }), async () => 'reviewer');
  expect((await call(handler, 'POST', report)).code).toBe(204);
  expect((await call(handler, 'POST', report)).code).toBe(409);
  const id = [...records.keys()][0];
  const decision = { id, decision: 'unresolved' };
  expect((await call(handler, 'PATCH', decision)).code).toBe(204);
  expect((await call(handler, 'PATCH', decision)).code).toBe(409);
  expect(records.get(id)).toMatchObject({ reviewer: 'reviewer', status: 'unresolved' });
});

it('registers the endpoint in the shared dispatcher', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({
    gatewayMiddleware: null, backpressureMiddleware: null,
    meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
    idempotencyLayer: { execute: (req, res, _, run) => run() }
  });
  expect((await call((req, res) => dispatch({ ...req, url: '/api/wetland-reviews' }, res),
    'POST', { ...report, notes: 'private' })).code).toBe(400);
});
