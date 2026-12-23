import { expect, it } from 'vitest';
import { createPdsReview } from './pds-review.js';

const report = { shopId: 'delhi-fps-paharganj-101', category: 'dealer', reason: 'conflict', month: '2025-10', consent: true };

async function call(handler, method, body) {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, end() {}, json(data) { this.data = data; } };
  await handler({ method, body, headers: {} }, res);
  return res;
}

it('rejects private fields and unauthorised queue access', async () => {
  const handler = createPdsReview(() => null, async () => null);
  for (const extra of [{ consent: false }, { notes: 'private' }, { shopId: 'unknown' }, { month: '2025-13' }]) {
    expect((await call(handler, 'POST', { ...report, ...extra })).code).toBe(400);
  }
  expect((await call(handler, 'GET')).code).toBe(403);
  expect((await call(handler, 'PATCH', {})).code).toBe(403);
  expect((await call(handler, 'POST', report)).code).toBe(503);
});

it('deduplicates a report and permits only one review decision', async () => {
  const records = new Map();
  const handler = createPdsReview(() => ({
    collection: () => ({ doc: id => id }),
    runTransaction: fn => fn({
      get: id => ({ data: () => records.get(id) }),
      create: (id, data) => records.set(id, data),
      update: (id, change) => records.set(id, { ...records.get(id), ...change })
    })
  }), async () => 'reviewer');
  expect((await call(handler, 'POST', report)).code).toBe(204);
  expect((await call(handler, 'POST', report)).code).toBe(409);
  const id = [...records.keys()][0];
  const decision = { id, decision: 'unresolved' };
  expect((await call(handler, 'PATCH', decision)).code).toBe(204);
  expect((await call(handler, 'PATCH', decision)).code).toBe(409);
  expect(records.get(id).reviewer).toBe('reviewer');
});

it('routes the monitor through the existing API dispatcher', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({
    gatewayMiddleware: null, backpressureMiddleware: null,
    meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
    idempotencyLayer: { execute: (req, res, _, run) => run() }
  });
  const response = await call((req, res) => dispatch({ ...req, url: '/api/pds-review' }, res),
    'POST', { ...report, notes: 'private' });
  expect(response.code).toBe(400);
});
