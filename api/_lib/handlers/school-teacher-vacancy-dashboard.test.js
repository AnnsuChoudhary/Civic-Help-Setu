import { Buffer } from 'node:buffer';
import { describe, expect, it } from 'vitest';
import { createSchoolVacancyHandler, sanitizeReceipt } from './school-teacher-vacancy-dashboard.js';
import { RECORDS, SOURCES } from '../../../src/features/schoolTeacherVacancyDashboard/catalog.js';

function memoryDb() {
  const data = new Map();
  const doc = path => ({
    path, id: path.split('/').at(-1),
    get: async () => snapshot(path),
    set: async value => { data.set(path, structuredClone(value)); },
    delete: async () => { data.delete(path); },
  });
  function snapshot(path) {
    return { exists: data.has(path), data: () => data.has(path) ? structuredClone(data.get(path)) : undefined };
  }
  const query = (name, predicate = () => true, max = Infinity) => ({
    doc: id => doc(name + '/' + id),
    limit: n => query(name, predicate, n),
    where: (key, op, value) => query(name, item => op === '==' && item[key] === value, max),
    get: async () => ({ docs: [...data.entries()].filter(([path, value]) =>
      path.startsWith(name + '/') && predicate(value)).slice(0,max).map(([path]) => snapshot(path)) }),
  });
  return { collection: name => query(name), runTransaction: async fn => fn({
    get: ref => ref.get(), set: (ref, value) => ref.set(value),
  }) };
}
function harness() {
  const db = memoryDb();
  const handler = createSchoolVacancyHandler({ getDb: async () => db, verify: async req =>
    req.actor ? { ok: true, actorId: req.actor, role: req.actor === 'admin' ? 'admin' : 'citizen' } : { ok: false, status: 401 } });
  return async (action, method = 'GET', actor, body) => {
    let status, result;
    const res = { setHeader() {}, status(n) { status = n; return this; }, json(value) { result = value; return this; } };
    await handler({ url: '/api/school-teacher-vacancy-dashboard?action=' + action, method, actor, body }, res);
    return { status, result };
  };
}
describe('school vacancy API', () => {
  it('serves public catalog and isolates private drafts and privileged actions', async () => {
    const call = harness();
    expect((await call('catalog')).result.records).toHaveLength(RECORDS.length);
    expect((await call('mine')).status).toBe(401);
    expect((await call('queue','GET','citizen')).status).toBe(403);
    await call('draft','POST','alice',{ draft: { filters: { state: 'bihar', query: 'secret' }, checks: ['scope'] } });
    expect((await call('mine','GET','bob')).result.draft).toBeNull();
    expect((await call('mine','GET','alice')).result.draft.filters.query).toBe('');
    await call('draft','DELETE','alice');
    expect((await call('mine','GET','alice')).result.draft).toBeNull();
  });
  it('deduplicates corrections and enforces review version and history', async () => {
    const call = harness();
    const r = RECORDS.find(x => x.status === 'reported');
    const body = { targetId: r.id, reason: 'correction', requestId: 'request-one' };
    await call('correction','POST','alice',body);
    await call('correction','POST','alice',body);
    const queue = (await call('queue','GET','admin')).result.items;
    expect(queue).toHaveLength(1);
    expect(queue[0].owner).toBeUndefined();
    const review = { id: queue[0].id, reason: 'correction', decision: 'approve', candidate: { ...r, version: 2, count: r.count + 1 } };
    expect((await call('review','POST','alice',review)).status).toBe(403);
    expect((await call('review','POST','admin',{ ...review, candidate: r })).status).toBe(409);
    expect((await call('review','POST','admin',review)).status).toBe(200);
    expect((await call('catalog')).result.records.find(x => x.id === r.id).version).toBe(2);
    expect((await call('history','GET','admin')).result.items[0].previous.version).toBe(1);
    expect((await call('review','POST','admin',review)).status).toBe(409);
  });
  it('validates imports and rejects duplicate scope and unsafe evidence', async () => {
    const call = harness();
    const candidate = { ...SOURCES[0], id: 'another-source' };
    expect((await call('propose','POST','admin',{ kind: 'source', candidate, reason: 'correction' })).status).toBe(409);
    expect((await call('propose','POST','admin',{ kind: 'source', candidate: { ...candidate, url: 'https://example.com/' }, reason: 'correction' })).status).toBe(400);
    expect((await call('receipt','POST','alice',{ type: 'image/png', name: 'test.png', base64: 'PHN2Zz4=' })).status).toBe(400);
    expect(() => sanitizeReceipt({ type: 'image/jpeg', name: 'test.jpg', base64: 'AAAA' })).toThrow();
  });
});

describe('maintainer publication', () => {
  it('reviews a new record before publishing and supports retirement', async () => {
    const call = harness();
    const candidate = { ...RECORDS.find(r => r.sourceId === 'tn-trb-02-2025'),
      id: 'test-district-post', district: 'test-district' };
    const proposed = await call('propose','POST','admin',{ kind: 'record', candidate, reason: 'correction' });
    expect(proposed.status).toBe(200);
    expect((await call('catalog')).result.records.some(r => r.id === candidate.id)).toBe(false);
    const item = (await call('queue','GET','admin')).result.items[0];
    expect((await call('review','POST','admin',{ id: item.id, decision: 'approve', reason: 'correction' })).status).toBe(200);
    expect((await call('catalog')).result.records.some(r => r.id === candidate.id)).toBe(true);
    await call('correction','POST','alice',{ targetId: candidate.id, reason: 'stale', requestId: 'retire-request' });
    const next = (await call('queue','GET','admin')).result.items.find(q => q.status === 'pending');
    expect((await call('review','POST','admin',{ id: next.id, decision: 'retire', reason: 'stale' })).status).toBe(200);
    expect((await call('catalog')).result.records.find(r => r.id === candidate.id).status).toBe('retired');
  });
});

describe('private PNG receipts', () => {
  it('strips ancillary metadata and restricts receipt access to its owner', async () => {
    const { deflateSync } = await import('node:zlib');
    const crc = bytes => {
      let value = 0xffffffff;
      for (const byte of bytes) {
        value ^= byte;
        for (let i = 0; i < 8; i++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
      }
      return (value ^ 0xffffffff) >>> 0;
    };
    const chunk = (type, body) => {
      const payload = Buffer.concat([Buffer.from(type), body]);
      const length = Buffer.alloc(4), checksum = Buffer.alloc(4);
      length.writeUInt32BE(body.length); checksum.writeUInt32BE(crc(payload));
      return Buffer.concat([length, payload, checksum]);
    };
    const header = Buffer.alloc(13);
    header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4); header[8] = 8; header[9] = 2;
    const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header),
      chunk('tEXt', Buffer.from('private metadata')), chunk('IDAT', deflateSync(Buffer.from([0,1,2,3]))), chunk('IEND', Buffer.alloc(0))]);
    const body = { type: 'image/png', name: 'redacted.png', base64: png.toString('base64') };
    expect(Buffer.from(sanitizeReceipt(body), 'base64').includes(Buffer.from('private metadata'))).toBe(false);
    const call = harness();
    expect((await call('receipt','POST','alice',body)).status).toBe(200);
    expect((await call('mine','GET','bob')).result.receipt).toBeNull();
    expect((await call('mine','GET','alice')).result.receipt.base64).toBeTruthy();
    await call('receipt','DELETE','alice');
    expect((await call('mine','GET','alice')).result.receipt).toBeNull();
  });
});
