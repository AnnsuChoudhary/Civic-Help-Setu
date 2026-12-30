import { describe, expect, it } from 'vitest';
import { createContractorSafetyHandler } from './contractor-safety-register.js';
import { emptyObservation, emptyOfficial } from '../../../src/features/contractorSafetyRegister/model.js';

const allow = { take: () => ({ allowed: true }) };
const now = () => new Date('2026-07-29T12:00:00.000Z');
const actor = { ok: true, id: 'test-reviewer', role: 'admin', jurisdiction: 'Delhi' };
// In-memory test adapter and synthetic records only.
function memoryStore() {
  const values = new Map();
  const snapshot = path => ({ exists: values.has(path), data: () => values.get(path) });
  const ref = path => ({
    path, id: path.split('/').at(-1), get: async () => snapshot(path),
    collection: name => collection(path + '/' + name),
  });
  function collection(path, filters = [], after = '', max = Infinity) {
    return {
      doc: id => ref(path + '/' + id),
      where: (field, op, value) => {
        if (op !== '==') throw Error('Unsupported test query');
        return collection(path, [...filters, [field, value]], after, max);
      },
      orderBy: () => collection(path, filters, after, max),
      startAfter: cursor => collection(path, filters, cursor, max),
      limit: limit => collection(path, filters, after, limit),
      get: async () => ({ docs: [...values.entries()].filter(([key, row]) =>
        key.startsWith(path + '/') && !key.slice(path.length + 1).includes('/') &&
        key.slice(path.length + 1) > after && filters.every(([k, v]) => row[k] === v))
        .sort(([a], [b]) => a.localeCompare(b)).slice(0, max)
        .map(([key, row]) => ({ id: key.split('/').at(-1), data: () => row })) }),
    };
  }
  return { values, db: {
    collection: name => collection(name), getAll: async (...refs) => refs.map(r => snapshot(r.path)),
    runTransaction: async fn => fn({
      get: async r => snapshot(r.path),
      create: (r, value) => { if (values.has(r.path)) throw Error('duplicate'); values.set(r.path, value); },
      set: (r, value) => values.set(r.path, value),
      update: (r, value) => values.set(r.path, { ...values.get(r.path), ...value }),
    }),
  } };
}
async function call(handler, method, body, query = '') {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, headers: {}, url: '/api/contractor-safety-register' + query }, res);
  return res;
}
const official = {
  ...emptyOfficial(), state: 'Delhi', district: 'Test District', municipality: 'Test Municipality',
  documentRef: 'TEST-D1', contractRef: 'TEST-C1', contractorRef: 'TEST-V1', incidentRef: 'TEST-I1',
  sourceUrl: 'https://cpwd.gov.in/Publication/TEST.pdf', published: '2026-07-20', confirmed: true,
};
function setup(identity = actor) {
  const store = memoryStore();
  return { ...store, handler: createContractorSafetyHandler({
    connect: async () => store.db, identify: async () => identity, now, writes: allow, reads: allow,
  }) };
}
describe('contractor safety register API', () => {
  it('deduplicates observations, limits publication to scoped reviewers and keeps audit events', async () => {
    const { handler, values, db } = setup();
    const observation = { ...emptyObservation(), state: 'Delhi', district: 'Test District', observedOn: '2026-07-20', consent: true };
    const first = await call(handler, 'POST', { action: 'submit', observation });
    const retry = await call(handler, 'POST', { action: 'submit', observation });
    expect(first.code).toBe(202);
    expect(retry.data).toMatchObject({ id: first.data.id, duplicate: true });
    expect((await call(handler, 'GET', null, '?view=observations')).data.rows).toEqual([]);
    expect((await call(handler, 'GET', null, '?view=queue')).data.rows).toHaveLength(1);
    const denied = createContractorSafetyHandler({ connect: async () => db,
      identify: async () => ({ ...actor, jurisdiction: 'Odisha' }), now, writes: allow, reads: allow });
    expect((await call(denied, 'POST', { action: 'review', id: first.data.id, decision: 'published' })).code).toBe(403);
    expect((await call(handler, 'POST', { action: 'review', id: first.data.id, decision: 'published' })).code).toBe(200);
    expect((await call(handler, 'POST', { action: 'review', id: first.data.id, decision: 'published' })).code).toBe(200);
    expect((await call(handler, 'GET', null, '?view=observations')).data.rows[0]).toMatchObject({ status: 'published' });
    expect([...values.keys()].filter(k => k.endsWith('/events/reviewed'))).toHaveLength(1);
    expect(JSON.stringify([...values.values()])).not.toContain('test-reviewer');
  });
  it('enforces source scope, linked versions and explicit repeat findings', async () => {
    const { handler } = setup();
    const publish = record => call(handler, 'POST', { action: 'publish-record', record });
    const first = await publish({ ...official, kind: 'violation' });
    expect(first.code).toBe(200);
    expect((await publish({ ...official, kind: 'violation' })).data.status).toBe('duplicate');
    expect((await publish({ ...official, state: 'Odisha' })).code).toBe(403);
    const next = await publish({ ...official, kind: 'violation', version: 2, previousId: first.data.id });
    expect(next.code).toBe(200);
    const old = await call(handler, 'GET', null, '?view=record&id=' + first.data.id);
    expect(old.data.row.superseded).toBe(true);
    const flag = await call(handler, 'POST', { action: 'flag-record', id: next.data.id, reason: 'conflict' });
    expect(flag.code).toBe(202);
    expect((await call(handler, 'POST', { action: 'flag-record', id: next.data.id, reason: 'conflict' })).data.status).toBe('duplicate');
    const queue = await call(handler, 'GET', null, '?view=queue');
    expect(queue.data.rows[0]).toMatchObject({ type: 'source-flag', recordId: next.data.id });
    expect((await call(handler, 'POST', { action: 'review', id: flag.data.id, decision: 'published' })).code).toBe(409);
    expect((await call(handler, 'POST', { action: 'review', id: flag.data.id, decision: 'resolved' })).code).toBe(200);
    const repeat = { ...official, documentRef: 'TEST-D2', incidentRef: 'TEST-I2',
      kind: 'repeat-violation', relatedId: next.data.id };
    expect((await publish({ ...repeat, contractorRef: 'TEST-V2' })).code).toBe(409);
    expect((await publish(repeat)).code).toBe(200);
    expect((await publish({ ...official, version: 3, previousId: first.data.id })).code).toBe(409);
  });
  it('fails closed for missing permissions, invalid input and unavailable storage', async () => {
    const { handler } = setup({ ok: false, status: 401 });
    expect((await call(handler, 'POST', { action: 'publish-record', record: official })).code).toBe(401);
    expect((await call(handler, 'GET', null, '?view=queue')).code).toBe(401);
    const admin = setup().handler;
    expect((await call(admin, 'POST', { action: 'publish-record', record: { ...official, sourceUrl: 'https://example.org/' } })).code).toBe(400);
    expect((await call(admin, 'GET', null, '?view=record&id=bad')).code).toBe(400);
    expect((await call(admin, 'POST', '{broken')).code).toBe(400);
    const unavailable = createContractorSafetyHandler({ connect: async () => null, now, writes: allow, reads: allow });
    expect((await call(unavailable, 'GET')).code).toBe(503);
  });
  it('registers the endpoint in the application dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    const res = await call((req, response) => dispatch({ ...req, url: '/api/contractor-safety-register' }, response),
      'POST', { action: 'invalid' });
    expect(res.code).toBe(400);
  });
});
