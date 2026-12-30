import { expect, it } from 'vitest';
import { aggregateReports, createBusAccessibilityHandler } from './bus-accessibility-uptime.js';

// Synthetic storage adapter and identities.
function database() {
  const docs = new Map();
  const ref = path => ({ path, collection: name => collection(path + '/' + name) });
  const snap = r => ({ exists: docs.has(r.path), data: () => docs.get(r.path) });
  function collection(path) {
    return {
      doc: id => ref(path + '/' + id),
      limit: n => ({ get: async () => ({ docs: [...docs.keys()].filter(k => k.startsWith(path + '/'))
        .slice(0, n).map(k => snap(ref(k))) }) }),
      where: (key, op, value) => ({ limit: n => ({ get: async () => ({
        docs: [...docs.entries()].filter(([k, v]) => k.startsWith(path + '/') &&
          (op === '==' ? v[key] === value : v[key] >= value)).slice(0, n).map(([k]) => snap(ref(k))),
      }) }) }),
    };
  }
  return { collection, getAll: async (...refs) => refs.map(snap),
    runTransaction: async fn => fn({ get: async r => snap(r),
      create: (r, v) => { if (docs.has(r.path)) throw Error('duplicate'); docs.set(r.path, v); },
      set: (r, v) => docs.set(r.path, v), update: (r, v) => docs.set(r.path, { ...docs.get(r.path), ...v }) }) };
}
async function call(handler, method, url, body) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; }, json(value) { this.value = value; return this; } };
  await handler({ method, url, body, headers: {} }, res);
  return res;
}
const now = () => new Date('2026-07-29T12:00:00Z');
const admin = { ok: true, actorId: 'synthetic', role: 'admin', jurisdiction: 'Delhi' };
const report = { action: 'report', operator: 'dtc', category: 'ramp', outcome: 'unavailable', date: '2026-07-29', consent: true };

it('deduplicates reports, scopes review and publishes only thresholded unverified groups', async () => {
  const db = database();
  let identity = admin;
  const handler = createBusAccessibilityHandler({ getDb: async () => db, verify: async () => identity, now });
  expect((await call(handler, 'POST', '/', { ...report, passenger: 'rejected' })).code).toBe(400);
  for (const date of ['2026-07-27', '2026-07-28', '2026-07-29']) {
    expect((await call(handler, 'POST', '/', { ...report, date })).code).toBe(202);
  }
  expect((await call(handler, 'POST', '/', report)).value.duplicate).toBe(true);
  expect((await call(handler, 'GET', '/?view=aggregate&operator=dtc')).value.groups).toEqual([]);
  identity = { ...admin, jurisdiction: 'Maharashtra' };
  expect((await call(handler, 'GET', '/?view=queue')).code).toBe(403);
  identity = { ...admin, role: 'citizen' };
  expect((await call(handler, 'GET', '/?view=queue')).code).toBe(403);
  identity = admin;
  const queue = await call(handler, 'GET', '/?view=queue');
  expect(queue.value.reports).toHaveLength(3);
  const id = queue.value.reports[0].id;
  identity = { ...admin, jurisdiction: '' };
  expect((await call(handler, 'POST', '/', { action: 'decide', id, decision: 'reviewed' })).code).toBe(403);
  identity = admin;
  for (const r of queue.value.reports) {
    expect((await call(handler, 'POST', '/', { action: 'decide', id: r.id, decision: 'reviewed' })).code).toBe(200);
  }
  expect((await call(handler, 'POST', '/', { action: 'decide', id, decision: 'rejected' })).code).toBe(409);
  const result = await call(handler, 'GET', '/?view=aggregate&operator=dtc');
  expect(result.value.groups).toEqual([{ category: 'ramp', outcome: 'unavailable', days: 3 }]);
  const audit = await call(handler, 'GET', '/?view=history&id=' + id);
  expect(audit.value.events).toHaveLength(2);
  expect(audit.value.events[0].reviewer).toBeUndefined();
  expect(result.headers['Cache-Control']).toBe('private, no-store');
});

it('excludes stale and unreviewed buckets and fails safely without storage', async () => {
  expect(aggregateReports([
    { operator: 'dtc', category: 'ramp', outcome: 'available', status: 'pending', date: '2026-07-29' },
    { operator: 'dtc', category: 'ramp', outcome: 'available', status: 'reviewed', date: '2025-01-01' },
  ], 'dtc', '2026-07-29')).toEqual([]);
  const handler = createBusAccessibilityHandler({ getDb: async () => null, now });
  expect((await call(handler, 'POST', '/', report)).code).toBe(503);
  const { createApiDispatcher } = await import('../../[...path].js');
  const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
  const result = await call(dispatch, 'POST', '/api/bus-accessibility-uptime', { action: 'report' });
  expect(result.code).toBe(400);
  expect(result.headers['Cache-Control']).toBe('private, no-store');
});

it('records source flags and requires jurisdiction for editorial decisions', async () => {
  const db = database();
  let identity = { ...admin, jurisdiction: 'Maharashtra' };
  const handler = createBusAccessibilityHandler({ getDb: async () => db, verify: async () => identity, now });
  const flag = { id: 'dtc-complaint', version: 1, revision: 0, action: 'submit', reason: 'conflict' };
  expect((await call(handler, 'POST', '/', flag)).value.review.pending).toEqual(['conflict']);
  const decision = { ...flag, revision: 1, action: 'publish', reason: 'verified' };
  expect((await call(handler, 'POST', '/', decision)).code).toBe(403);
  identity = admin;
  expect((await call(handler, 'POST', '/', decision)).value.review.revision).toBe(2);
  const reviews = await call(handler, 'GET', '/');
  expect(reviews.value.reviews.find(r => r.id === flag.id).pending).toEqual([]);
});
