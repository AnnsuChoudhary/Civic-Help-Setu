import { describe, expect, it } from 'vitest';
import { createWaterObservationHandler } from './rural-water-observations.js';
import { createWaterSourceReviewHandler } from './rural-water-functionality-reviews.js';
import { validReview } from '../../../src/services/sourceReviewContract.js';
import { RECORDS } from '../../../src/features/ruralWaterFunctionality/catalog.js';

const limit = { take: () => ({ allowed: true }) };
const now = () => new Date('2026-12-29T12:00:00Z');
const admin = state => async () => ({ ok: true, actorId: 'synthetic-reviewer', role: 'admin', jurisdiction: state });
function memoryDb() {
  const values = new Map();
  const ref = id => ({ id, collection: () => ({ doc: n => ref(id + '/events/' + n) }) });
  const collection = name => {
    const query = (filters = []) => ({ doc: id => ref(name + '/' + id),
      where: (field, _op, value) => query([...filters, [field, value]]),
      limit: n => ({ get: async () => ({ docs: [...values.entries()].filter(([k, v]) => k.startsWith(name + '/') && filters.every(([f, x]) => v[f] === x))
        .slice(0, n).map(([, v]) => ({ data: () => v })) }) }) });
    return query();
  };
  return { values, collection, getAll: async (...refs) => refs.map(r => ({ data: () => values.get(r.id) })),
    runTransaction: async fn => fn({ get: async r => ({ exists: values.has(r.id), data: () => values.get(r.id) }),
      create: (r, v) => { if (values.has(r.id)) throw Error('duplicate'); values.set(r.id, v); },
      set: (r, v) => values.set(r.id, v), update: (r, v) => values.set(r.id, { ...values.get(r.id), ...v }) }) };
}
async function call(handler, method, body, url = '/') {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, url, headers: {} }, res); return res;
}
describe('rural water review API', () => {
  it('deduplicates submissions, checks scope and audits decisions', async () => {
    const db = memoryDb();
    const options = { connect: async () => db, limit, now };
    const handler = createWaterObservationHandler({ ...options, identify: admin('Uttar Pradesh') });
    const outsider = createWaterObservationHandler({ ...options, identify: admin('Karnataka') });
    const report = { state: 'Uttar Pradesh', district: 'Fatehpur', issue: 'leak', observedOn: '2026-12-29', recordId: 'up-jjm-grievance', consent: true };
    expect((await call(handler, 'POST', { ...report, phone: 'synthetic' })).code).toBe(400);
    const first = await call(handler, 'POST', report);
    expect(first.code).toBe(202);
    expect((await call(handler, 'POST', report)).data.duplicate).toBe(true);
    expect((await call(outsider, 'GET')).data.reports).toEqual([]);
    expect((await call(handler, 'GET')).data.reports).toHaveLength(1);
    const decision = { id: first.data.id, decision: 'reviewed' };
    expect((await call(outsider, 'PATCH', decision)).code).toBe(403);
    expect((await call(handler, 'PATCH', decision)).code).toBe(200);
    expect((await call(handler, 'PATCH', decision)).code).toBe(409);
    const stored = db.values.get('ruralWaterFunctionalityObservations/' + first.data.id);
    expect(stored.audit).toHaveLength(2);
    expect(JSON.stringify(stored)).not.toContain('synthetic-reviewer');
  });
  it('fails closed without storage or reviewer authorization', async () => {
    const handler = createWaterObservationHandler({ connect: async () => null, identify: async () => ({ ok: false, status: 401 }), limit, now });
    expect((await call(handler, 'GET')).code).toBe(401);
    const body = { state: 'Karnataka', district: 'Mysuru', issue: 'irregular', observedOn: '2026-12-29', recordId: 'jjm-village-maintenance', consent: true };
    expect((await call(handler, 'POST', body)).code).toBe(503);
    const source = createWaterSourceReviewHandler({ getDb: async () => null, verify: admin('Karnataka'), readLimit: limit, rate: limit });
    expect((await call(source, 'GET')).code).toBe(503);
    expect((await call(source, 'GET', null, '/?history=jjm-village-maintenance')).code).toBe(403);
  });
  it('returns compatible source reviews and limits editorial actions by jurisdiction', async () => {
    const db = memoryDb();
    const handler = createWaterSourceReviewHandler({ getDb: async () => db, verify: admin('Uttar Pradesh'), readLimit: limit, rate: limit, now });
    const result = await call(handler, 'GET');
    expect(result.data.reviews.every(row => validReview(row, RECORDS.find(r => r.id === row.id)))).toBe(true);
    const command = { id: 'up-jjm-grievance', version: 1, revision: 0, action: 'publish', reason: 'verified' };
    expect((await call(handler, 'POST', command)).code).toBe(200);
    expect((await call(handler, 'POST', { ...command, id: 'jjm-village-maintenance' })).code).toBe(403);
  });
  it('registers both handlers on the existing dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    expect((await call(dispatch, 'POST', {}, '/api/rural-water-observations')).code).toBe(400);
    expect((await call(dispatch, 'POST', {}, '/api/rural-water-functionality-reviews')).code).toBe(400);
  }, 30000);
});
