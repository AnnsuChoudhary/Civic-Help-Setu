import { describe, expect, it } from 'vitest';
import { createHospitalMedicineHandler } from './hospital-medicine-stockout.js';

// In-memory transaction double. All records are synthetic and never deployed.
function database() {
  const docs = new Map();
  function snapshot(path) {
    return { id: path.split('/').at(-1), exists: docs.has(path), data: () => docs.get(path), ref: ref(path) };
  }
  function ref(path) {
    return { path, get: async () => snapshot(path), collection: name => collection(path + '/' + name) };
  }
  function collection(path, options = {}) {
    const chain = patch => collection(path, { ...options, ...patch });
    return {
      doc: id => ref(path + '/' + id),
      orderBy: (key, direction = 'asc') => chain({ key, direction }),
      where: (key, op, value) => chain({ filter: [key, value] }),
      limit: limit => chain({ limit }),
      startAfter: cursor => chain({ cursor }),
      get: async () => {
        let rows = [...docs.keys()].filter(key => key.startsWith(path + '/') &&
          !key.slice(path.length + 1).includes('/')).map(snapshot);
        if (options.filter) rows = rows.filter(r => r.data()[options.filter[0]] === options.filter[1]);
        rows.sort((a, b) => {
          const key = options.key;
          const x = key === '__name__' ? a.id : a.data()[key] ?? '';
          const y = key === '__name__' ? b.id : b.data()[key] ?? '';
          return (String(x).localeCompare(String(y)) || a.id.localeCompare(b.id)) * (options.direction === 'desc' ? -1 : 1);
        });
        if (options.cursor) rows = rows.slice(rows.findIndex(r => r.id === options.cursor.id) + 1);
        return { docs: rows.slice(0, options.limit ?? rows.length) };
      },
    };
  }
  return { collection, runTransaction: async fn => fn({
    get: r => r.get(), set: (r, value) => docs.set(r.path, value),
    create: (r, value) => { if (docs.has(r.path)) throw Error('duplicate'); docs.set(r.path, value); },
    update: (r, value) => docs.set(r.path, { ...docs.get(r.path), ...value }),
  }) };
}

const fixture = () => ({
  scope: { authority: 'rmscl', state: 'Rajasthan', district: 'Test District',
    municipality: 'Test Municipality', facility: 'TEST-FACILITY', medicine: 'paracetamol-500-tablet' },
  kind: 'order', reference: 'TEST-ORDER', sourceTitle: 'Synthetic test fixture only',
  url: 'https://rmsc.health.rajasthan.gov.in/test-fixture', published: '2026-07-20',
  effective: '2026-07-20', expires: null, observed: null, status: 'published',
  quantity: 100, related: null, batch: null, outcome: null,
});
const admin = { ok: true, role: 'admin', actorId: 'test-editor', jurisdiction: 'Rajasthan' };
function setup() {
  const db = database();
  let actor = admin;
  const handler = createHospitalMedicineHandler({ getDb: async () => db, verify: async () => actor,
    now: () => new Date('2026-07-29T10:00:00Z'), rate: { take: () => ({ allowed: true }) } });
  return {
    actor: value => { actor = value; },
    call: async (method, body, query = {}) => {
      const result = { status: 200, body: null };
      const res = { setHeader() {}, status(code) { result.status = code; return this; },
        json(value) { result.body = value; return result; } };
      await handler({ method, body, query, headers: {}, url: '/' }, res);
      return result;
    },
  };
}
const publish = (record, expectedVersion = 0, expectedId = null) =>
  ({ action: 'publish', record, expectedVersion, expectedId, attested: true });

describe('hospital medicine register API', () => {
  it('publishes immutable linked versions, retries safely and retains provenance', async () => {
    const app = setup();
    const first = await app.call('POST', publish(fixture()));
    expect(first.status).toBe(200);
    const { id } = first.body.record;
    expect((await app.call('POST', publish(fixture()))).body.record.version).toBe(1);
    const reordered = { ...fixture(), scope: Object.fromEntries(Object.entries(fixture().scope).reverse()) };
    expect((await app.call('POST', publish(reordered))).body.record.version).toBe(1);
    const changed = { ...fixture(), quantity: 80 };
    expect((await app.call('POST', publish(changed, 0))).status).toBe(409);
    expect((await app.call('POST', publish(changed, 1, id))).body.record.version).toBe(2);
    const detail = await app.call('GET', null, { id });
    expect(detail.body.history.map(r => r.quantity)).toEqual([100, 80]);
    expect(detail.body.history[0].audit).toBeUndefined();
    const receipt = { ...fixture(), kind: 'receipt', reference: 'TEST-RECEIPT', related: id };
    expect((await app.call('POST', publish(receipt))).status).toBe(200);
    expect((await app.call('POST', publish({ ...receipt, reference: 'TEST-OTHER',
      scope: { ...receipt.scope, district: 'Other District' } }))).status).toBe(409);
    const results = await app.call('POST', { action: 'search', filters: { kind: 'receipt' } });
    expect(results.body.records).toHaveLength(1);
    expect((await app.call('POST', publish({ ...changed, reference: 'TEST-NEW' }, 2, id))).status).toBe(409);
  });

  it('enforces roles, jurisdiction, validation and duplicate-safe flag review', async () => {
    const app = setup();
    const { body: { record } } = await app.call('POST', publish(fixture()));
    app.actor({ ...admin, role: 'citizen' });
    expect((await app.call('POST', publish(fixture()))).status).toBe(403);
    expect((await app.call('GET', null, { queue: '1' })).status).toBe(403);
    app.actor({ ...admin, jurisdiction: 'Gujarat' });
    expect((await app.call('POST', publish(fixture()))).status).toBe(403);
    expect((await app.call('POST', { ...publish(fixture()), attested: false })).status).toBe(400);
    const flag = { action: 'flag', id: record.id, version: record.version, reason: 'changed-source' };
    expect((await app.call('POST', flag)).body.status).toBe('recorded');
    expect((await app.call('POST', flag)).body.status).toBe('duplicate');
    app.actor(admin);
    const pending = await app.call('GET', null, { queue: '1' });
    const flagId = pending.body.flags[0].id;
    expect((await app.call('POST', { action: 'review', id: flagId, decision: 'needs-correction' })).status).toBe(200);
    expect((await app.call('POST', { action: 'review', id: flagId, decision: 'dismissed' })).status).toBe(409);
    expect((await app.call('POST', { ...flag, patient: 'not accepted' })).status).toBe(400);
    expect((await app.call('POST', { action: 'search', filters: { unknown: 'bad' } })).status).toBe(400);
    expect((await app.call('GET', null, { state: 'Gujarat' })).body.records).toEqual([]);
  });
});
