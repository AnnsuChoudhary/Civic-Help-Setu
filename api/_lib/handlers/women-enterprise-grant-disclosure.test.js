import { describe, expect, it } from 'vitest';
import { createGrantDisclosureHandler } from './women-enterprise-grant-disclosure';
import { directory } from '../../../src/features/womenEnterpriseGrantDisclosure/engine';

const actor = jurisdiction => async () => ({ ok: true, role: 'admin', actorId: 'synthetic-reviewer', jurisdiction });
function memoryDb() {
  const values = new Map();
  const ref = path => ({ path, collection: name => ({ doc: id => ref(path + '/' + name + '/' + id) }) });
  const collection = name => {
    const query = (filters = []) => ({
      doc: id => ref(name + '/' + id), where: (key, _op, val) => query([...filters, [key, val]]),
      limit: n => ({ get: async () => ({ docs: [...values.entries()].filter(([k, v]) =>
        k.startsWith(name + '/') && !k.slice(name.length + 1).includes('/') && filters.every(([f, x]) => v[f] === x))
        .slice(0, n).map(([, v]) => ({ data: () => v })) }) }),
    });
    return query();
  };
  const snap = r => ({ exists: values.has(r.path), data: () => values.get(r.path) });
  return { values, collection, getAll: async (...refs) => refs.map(snap),
    runTransaction: async fn => fn({ get: async r => snap(r),
      create: (r, v) => { if (values.has(r.path)) throw Error('duplicate'); values.set(r.path, v); },
      set: (r, v) => values.set(r.path, v), update: (r, v) => values.set(r.path, { ...values.get(r.path), ...v }) }) };
}
async function call(handler, method, body, url = '/') {
  const res = { setHeader() {}, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
  await handler({ method, body, url, headers: {} }, res);
  return res;
}
describe('grant disclosure API', () => {
  it('deduplicates suggestions, restricts review and audits decisions', async () => {
    const db = memoryDb();
    const options = { getDb: async () => db };
    const kerala = createGrantDisclosureHandler({ ...options, verify: actor('Kerala') });
    const mh = createGrantDisclosureHandler({ ...options, verify: actor('Maharashtra') });
    const body = { action: 'propose', issuer: 'ksum', url: 'https://startupmission.kerala.gov.in/schemes/new-public-guide' };
    expect((await call(kerala, 'POST', { ...body, phone: 'synthetic' })).code).toBe(400);
    expect((await call(kerala, 'POST', body)).code).toBe(202);
    expect((await call(kerala, 'POST', body)).data.duplicate).toBe(true);
    expect((await call(mh, 'GET', null, '/?queue=1')).data.proposals).toEqual([]);
    const rows = (await call(kerala, 'GET', null, '/?queue=1')).data.proposals;
    expect(rows).toHaveLength(1);
    const decision = { action: 'review-proposal', id: rows[0].id, decision: 'accepted-for-editorial-review' };
    expect((await call(mh, 'POST', decision)).code).toBe(403);
    expect((await call(kerala, 'POST', decision)).code).toBe(200);
    expect((await call(kerala, 'POST', decision)).code).toBe(200);
    expect([...db.values.keys()].filter(k => k.endsWith('/events/decision'))).toHaveLength(1);
  });
  it('checks source-review scope and fails closed when storage is unavailable', async () => {
    const db = memoryDb();
    const handler = createGrantDisclosureHandler({ getDb: async () => db, verify: actor('Maharashtra') });
    const command = { id: directory.records[0].id, version: 1, revision: 0, action: 'publish', reason: 'verified' };
    expect((await call(handler, 'POST', command)).code).toBe(403);
    const unavailable = createGrantDisclosureHandler({ getDb: async () => null, verify: actor('Kerala') });
    expect((await call(unavailable, 'GET')).code).toBe(503);
    expect((await call(unavailable, 'GET', null, '/?queue=1')).code).toBe(503);
    expect((await call(handler, 'GET', null, '/?history=' + command.id)).code).toBe(403);
  });
  it('records a scoped source review with an immutable event', async () => {
    const db = memoryDb();
    const handler = createGrantDisclosureHandler({ getDb: async () => db, verify: actor('Kerala') });
    const command = { id: directory.records[0].id, version: 1, revision: 0, action: 'publish', reason: 'verified' };
    const response = await call(handler, 'POST', command);
    expect(response.code).toBe(200);
    expect(response.data.review.revision).toBe(1);
    const event = db.values.get('womenEnterpriseGrantSourceReviews/' + command.id + '/events/1');
    expect(event.action).toBe('publish');
    expect(JSON.stringify(event)).not.toContain('synthetic-reviewer');
    expect((await call(handler, 'POST', command)).data.review.revision).toBe(1);
  });
  it('registers the feature with the existing API dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    expect((await call(dispatch, 'POST', {}, '/api/women-enterprise-grant-disclosure')).code).toBe(400);
  }, 30000);
});
