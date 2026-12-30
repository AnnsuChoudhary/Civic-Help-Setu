import { Buffer } from 'node:buffer';
import { deflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { createUniversityTimelineHandler, cleanPng } from './university-grievance-timeline.js';
import { emptyDraft, SEED_SOURCES } from '../../../src/features/universityGrievanceTimeline/model.js';

function memoryDb() {
  const values = new Map();
  const ref = path => ({
    path,
    collection: name => collection(path + '/' + name),
    get: async () => snapshot(path),
    set: async (value, options) => put(path, value, options),
    delete: async () => values.delete(path),
  });
  function snapshot(path) {
    return { exists: values.has(path), data: () => values.get(path) };
  }
  function put(path, value, options) {
    values.set(path, options?.merge ? { ...values.get(path), ...value } : structuredClone(value));
  }
  function collection(path) {
    return {
      doc: id => ref(path + '/' + id),
      where: (field, _op, value) => ({ limit: n => ({ get: async () => ({ docs: [...values.entries()]
        .filter(([key, data]) => key.startsWith(path + '/') && !key.slice(path.length + 1).includes('/') && data[field] === value)
        .slice(0, n).map(([key]) => ({ id: key.split('/').at(-1), data: () => values.get(key) })) }) }) }),
      limit: n => ({ get: async () => ({ docs: [...values.entries()].filter(([key]) => key.startsWith(path + '/') && !key.slice(path.length + 1).includes('/'))
        .slice(0, n).map(([key]) => ({ id: key.split('/').at(-1), data: () => values.get(key) })) }) }),
    };
  }
  return { collection, runTransaction: async fn => {
    const writes = [];
    const result = await fn({ get: r => r.get(), set: (r, v, o) => writes.push(() => put(r.path, v, o)) });
    writes.forEach(w => w());
    return result;
  } };
}
function setup() {
  const db = memoryDb();
  const handler = createUniversityTimelineHandler({
    database: async () => db,
    verify: async req => req.actor ? { ok: true, actorId: req.actor, role: req.actor === 'admin' ? 'admin' : 'citizen' } : { ok: false, status: 401 },
    now: () => new Date('2026-08-09T12:00:00Z'),
  });
  const call = (actor, method, view, body) => handler({ actor, method, query: { view }, body });
  return { call };
}
describe('university timeline API', () => {
  it('isolates persisted drafts and rejects unsafe data and unauthenticated access', async () => {
    const { call } = setup();
    expect((await call(null, 'GET', 'public')).body.sources).toHaveLength(1);
    expect((await call(null, 'GET', 'mine')).status).toBe(401);
    const draft = { ...emptyDraft(), notes: 'Private preparation' };
    expect((await call('alice', 'POST', '', { action: 'draft', draft })).status).toBe(200);
    expect((await call('alice', 'GET', 'mine')).body.draft.notes).toBe('Private preparation');
    expect((await call('bob', 'GET', 'mine')).body.draft).toBeNull();
    expect((await call('alice', 'POST', '', { action: 'draft', draft: { ...draft, notes: 'hello@example.com' } })).status).toBe(400);
  });
  it('requires a server-side admin and rejects stale source versions', async () => {
    const { call } = setup();
    const correction = { action: 'correction', id: 'request-123', sourceId: SEED_SOURCES[0].id, reason: 'Please check the source reference.' };
    expect((await call('alice', 'POST', '', correction)).status).toBe(200);
    expect((await call('alice', 'POST', '', correction)).status).toBe(200);
    expect((await call('alice', 'GET', 'corrections')).body.corrections).toHaveLength(1);
    expect((await call('bob', 'GET', 'corrections')).body.corrections).toHaveLength(0);
    expect((await call('alice', 'GET', 'queue')).status).toBe(403);
    const queue = (await call('admin', 'GET', 'queue')).body.queue;
    const review = { action: 'review', id: queue[0].id, decision: 'approve', reason: 'Checked against the published source.', source: SEED_SOURCES[0] };
    expect((await call('alice', 'POST', '', review)).status).toBe(403);
    expect((await call('admin', 'POST', '', { ...review, source: { ...review.source, version: 0 } })).status).toBe(400);
    expect((await call('admin', 'POST', '', review)).status).toBe(200);
    expect((await call(null, 'GET', 'public')).body.sources[0].version).toBe(2);
    expect((await call('alice', 'GET', 'corrections')).body.corrections[0].status).toBe('approve');
    expect((await call('admin', 'POST', '', review)).status).toBe(409);
  });
  it('limits writes and rejects invalid uploads', async () => {
    const { call } = setup();
    expect(() => cleanPng('AAAA', 'test.png', 'image/png')).toThrow();
    expect((await call('alice', 'POST', '', { action: 'evidence', data: 'AAAA', filename: 'test.png', mime: 'image/png' })).status).toBe(400);
    for (let i = 0; i < 19; i++) await call('alice', 'POST', '', { action: 'draft', draft: emptyDraft() });
    expect((await call('alice', 'POST', '', { action: 'draft', draft: emptyDraft() })).status).toBe(429);
  });
});

function pngChunk(type, data) {
  const name = Buffer.from(type);
  const content = Buffer.concat([name, data]);
  let crc = 0xffffffff;
  for (const byte of content) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  const len = Buffer.alloc(4), end = Buffer.alloc(4);
  len.writeUInt32BE(data.length); end.writeUInt32BE((crc ^ 0xffffffff) >>> 0);
  return Buffer.concat([len, content, end]);
}
it('strips PNG metadata and keeps evidence private and expiring', async () => {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4); header[8] = 8; header[9] = 2;
  const png = Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), pngChunk('IHDR', header),
    pngChunk('tEXt', Buffer.from('metadata')), pngChunk('IDAT', deflateSync(Buffer.from([0, 0, 0, 0]))), pngChunk('IEND', Buffer.alloc(0))]);
  const data = png.toString('base64');
  expect(Buffer.from(cleanPng(data, 'redacted.png', 'image/png'), 'base64').includes(Buffer.from('metadata'))).toBe(false);
  const { call } = setup();
  expect((await call('alice', 'POST', '', { action: 'evidence', data, filename: 'redacted.png', mime: 'image/png' })).status).toBe(200);
  expect((await call('alice', 'GET', 'mine')).body.evidence.expiresAt).toBe('2026-09-08T12:00:00.000Z');
  expect((await call('bob', 'GET', 'mine')).body.evidence).toBeNull();
});
