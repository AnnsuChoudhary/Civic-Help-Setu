import { expect, it, vi } from 'vitest';
import { createGroundwaterReviewHandler } from './groundwater-reviews.js';

const validReport = {
  recordId: 'ka-bengaluru-urban-notified',
  revision: 1,
  category: 'new_borewell_noc',
  reason: 'location',
  consent: true,
};

async function call(handler, method, body) {
  const res = {
    setHeader() {},
    status(code) {
      this.code = code;
      return this;
    },
    end() {},
    json(data) {
      this.data = data;
    },
  };
  await handler({ method, body, headers: {} }, res);
  return res;
}

it('rejects private notes, coordinates, unverified records, and missing consent before storage', async () => {
  const connect = vi.fn();
  const handler = createGroundwaterReviewHandler(connect);
  for (const patch of [
    { notes: 'private note' },
    { lat: '12.971598' },
    { consent: false },
    { recordId: 'unknown-unit' },
    { revision: 0 },
    { category: 'telemetry_compliance' }, // not supported on ka-bengaluru-urban-notified
  ]) {
    expect((await call(handler, 'POST', { ...validReport, ...patch })).code).toBe(400);
  }
  expect(connect).not.toHaveBeenCalled();
});

it('denies anonymous moderation access and fails closed on unavailable storage', async () => {
  const handler = createGroundwaterReviewHandler(
    () => null,
    async () => null,
  );
  expect((await call(handler, 'GET')).code).toBe(403);
  expect((await call(handler, 'PATCH', {})).code).toBe(403);
  expect((await call(handler, 'POST', validReport)).code).toBe(503);
});

it('suppresses duplicate reports per revision and allows only a single moderator decision', async () => {
  const records = new Map();
  const handler = createGroundwaterReviewHandler(
    () => ({
      collection: () => ({ doc: (id) => id }),
      runTransaction: (fn) =>
        fn({
          get: (id) => ({ data: () => records.get(id) }),
          create: (id, value) => records.set(id, value),
          update: (id, patch) => records.set(id, { ...records.get(id), ...patch }),
        }),
    }),
    async () => 'moderator-user',
  );

  expect((await call(handler, 'POST', validReport)).code).toBe(204);
  expect((await call(handler, 'POST', validReport)).code).toBe(409);

  const id = [...records.keys()][0];
  expect((await call(handler, 'PATCH', { id, decision: 'needs-correction' })).code).toBe(204);
  expect((await call(handler, 'PATCH', { id, decision: 'dismissed' })).code).toBe(409);
  expect(records.get(id)).toMatchObject({
    reviewer: 'moderator-user',
    status: 'needs-correction',
  });
});

it('registers /api/groundwater-reviews in the shared Vercel API dispatcher', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({
    gatewayMiddleware: null,
    backpressureMiddleware: null,
    meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
    idempotencyLayer: { execute: (req, res, _, run) => run() },
  });
  const res = await call(
    (req, response) => dispatch({ ...req, url: '/api/groundwater-reviews' }, response),
    'POST',
    { ...validReport, notes: 'must not pass' },
  );
  expect(res.code).toBe(400);
});
