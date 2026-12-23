import { expect, it, vi } from 'vitest';
import { createWorksHandler } from './works-reviews.js';

const action = { id: 'dda-mpd2041', revision: 1, status: 'approved', version: 0 };
const admin = { id: 'reviewer', publicMetadata: { role: 'admin' } };

async function call(handler, body) {
  const res = { setHeader: vi.fn(), status(code) { this.code = code; return this; },
    end() {}, json(value) { this.value = value; } };
  await handler({ method: body ? 'POST' : 'GET', headers: {}, body }, res);
  return res;
}

it('rejects anonymous, citizen, wrong jurisdiction and forged metadata before persistence', async () => {
  const db = vi.fn();
  for (const actor of [null, { id: 'c', publicMetadata: { role: 'citizen' } },
    { id: 'r', publicMetadata: { role: 'admin', jurisdiction: 'thane' } }]) {
    expect((await call(createWorksHandler(db, async () => actor), action)).code).toBe(403);
  }
  expect((await call(createWorksHandler(db), { ...action, role: 'admin' })).code).toBe(400);
  expect(db).not.toHaveBeenCalled();
});

it('persists versioned decisions and private audit entries, preventing duplicate writes', async () => {
  const data = new Map();
  const doc = id => ({ id, collection: () => ({ doc: v => id + '/' + v }) });
  const snapshot = ref => ({ data: () => data.get(ref.id) });
  const store = {
    collection: () => ({ doc }), getAll: (...refs) => refs.map(snapshot),
    runTransaction: fn => fn({ get: snapshot, set: (ref, item) => data.set(ref.id, item),
      create: (key, item) => data.set(key, item) })
  };
  const handler = createWorksHandler(() => store, async () => admin);
  expect((await call(handler, action)).code).toBe(204);
  expect((await call(handler, action)).code).toBe(409);
  expect(data.get('dda-mpd2041-1/1').reviewer).toBe('reviewer');
  const read = await call(handler);
  expect(read.value[0]).toEqual({ ...action, version: 1 });
  expect(JSON.stringify(read.value)).not.toContain('reviewer');
  let version = 1;
  for (const status of ['correction', 'pending', 'rejected', 'pending', 'approved', 'retired']) {
    expect((await call(handler, { ...action, status, version: version++ })).code).toBe(204);
  }
});

it('fails safely under throttling or database downtime', async () => {
  expect((await call(createWorksHandler(() => null))).code).toBe(503);
  expect((await call(createWorksHandler(null, null, { take: () => ({ allowed: false }) }))).code).toBe(429);
});
