import { describe, expect, it } from 'vitest';
import { createRestorationBondHandler } from './environmental-restoration-bond.js';

async function call(handler, method, body, url = '/') {
  const result = {};
  const res = { setHeader() {}, status(status) { return { json(data) { Object.assign(result, { status, data }); } }; } };
  await handler({ method, body, url, headers: {} }, res);
  return result;
}

const rateLimiter = { take: () => ({ allowed: true }) };
const now = () => new Date('2026-12-29T12:00:00Z');

describe('restoration bond review API', () => {
  it('routes review requests through the existing dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    const response = await call(dispatch, 'POST', { documentId: 'unknown', reason: 'other' }, '/api/environmental-restoration-bond');
    expect(response.status).toBe(400);
  }, 30000);

  it('rejects arbitrary submissions and protects the editorial queue', async () => {
    const handler = createRestorationBondHandler({
      database: async () => null, verify: async () => ({ ok: true, role: 'citizen' }), rateLimiter, now,
    });
    expect((await call(handler, 'POST', { documentId: 'unknown', reason: 'other' })).status).toBe(400);
    expect((await call(handler, 'POST', { documentId: 'tn-recommendation', reason: 'other', note: 'private' })).status).toBe(400);
    expect((await call(handler, 'POST', { documentId: 'tn-recommendation', reason: 'other' })).status).toBe(503);
    expect((await call(handler, 'GET', null, '/?view=queue')).status).toBe(403);
    expect((await call(handler, 'PATCH', {})).status).toBe(403);
  });

  it('checks only the fixed source catalog and reports failed probes', async () => {
    const urls = [];
    const records = [];
    const db = {
      collection() { return { doc() { return { collection() { return { doc() { return {}; } }; } }; } }; },
      async runTransaction(fn) {
        return fn({ async get() { return { exists: false }; }, create(_ref, data) { records.push(data); } });
      },
    };
    const handler = createRestorationBondHandler({
      database: async () => db,
      fetchSource: async (url, options) => {
        urls.push(url);
        expect(options.redirect).toBe('error');
        expect(options.method).toBe('GET');
        return urls.length === 1 ? new Response('changed document') : new Response(null, { status: 503 });
      },
      rateLimiter, now,
    });
    const result = await call(handler, 'GET', null, '/?view=health&url=https://evil.test');
    expect(result.status).toBe(200);
    expect(urls).toHaveLength(3);
    expect(urls.every(url => ['environmentclearance.nic.in', 'www.tourism.rajasthan.gov.in'].includes(new URL(url).hostname))).toBe(true);
    expect(result.data.checks.map(c => c.state)).toEqual(['changed', 'unavailable', 'unavailable']);
    expect(result.data.checks[0].reviewQueue).toBe('recorded');
    expect(records[0]).toMatchObject({ reason: 'source-changed', origin: 'source-check', status: 'pending' });
  });

  it('deduplicates submissions and records authorized decisions with revision checks', async () => {
    const records = new Map();
    const events = [];
    const db = {
      collection() { return { doc(id) { return { id, collection() { return { doc(eventId) { return { eventId }; } }; } }; } }; },
      async runTransaction(fn) {
        return fn({
          async get(ref) { return { exists: records.has(ref.id), data: () => records.get(ref.id) }; },
          create(ref, value) { if (ref.eventId) events.push(value); else records.set(ref.id, value); },
          update(ref, value) { records.set(ref.id, { ...records.get(ref.id), ...value }); },
        });
      },
    };
    const handler = createRestorationBondHandler({
      database: async () => db, verify: async () => ({ ok: true, role: 'admin', actorId: 'editor' }), rateLimiter, now,
    });
    const body = { documentId: 'tn-recommendation', reason: 'conflicting-records' };
    const first = await call(handler, 'POST', body);
    const second = await call(handler, 'POST', body);
    expect(first.data.id).toBe(second.data.id);
    expect(records.size).toBe(1);
    expect(events).toHaveLength(1);
    expect((await call(handler, 'PATCH', { id: first.data.id, revision: 2, decision: 'dismissed' })).status).toBe(409);
    expect((await call(handler, 'PATCH', { id: first.data.id, revision: 1, decision: 'correction-requested' })).status).toBe(200);
    expect(events).toHaveLength(2);
    expect(records.get(first.data.id).status).toBe('reviewed');
    expect((await call(handler, 'PATCH', { id: first.data.id, revision: 1, decision: 'dismissed' })).status).toBe(409);
  });
});
