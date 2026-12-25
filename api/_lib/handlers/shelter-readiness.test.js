import { expect, it } from 'vitest';
import { createShelterHandler } from './shelter-readiness.js';

async function call(handler, method, body, query = {}) {
  const result = {};
  const res = { setHeader() {}, status(status) { return { json(data) { Object.assign(result, { status, data }); } }; } };
  await handler({ method, body, query, headers: {} }, res);
  return result;
}

it('requires review access and rejects incomplete reports', async () => {
  const handler = createShelterHandler(async () => null, async () => ({ ok: true, role: 'citizen' }));
  expect((await call(handler, 'POST', {})).status).toBe(400);
  expect((await call(handler, 'GET', null, { view: 'queue' })).status).toBe(403);
  expect((await call(handler, 'PATCH', {})).status).toBe(403);
  expect((await call(handler, 'GET')).status).toBe(503);
});

it('keeps reports pending until a reviewer decides and omits reviewer identity from public results', async () => {
  const records = new Map();
  const collection = {
    doc(id) { return { id }; },
    where(_field, op, value) {
      return { limit() { return { async get() { return { docs: [...records.entries()]
        .filter(([, r]) => op === 'in' ? value.includes(r.status) : r.status === value)
        .map(([id, r]) => ({ id, data: () => r })) }; } }; } };
    },
  };
  const db = { collection: () => collection, async runTransaction(fn) {
    return fn({ async get(ref) { return { exists: records.has(ref.id), data: () => records.get(ref.id) }; },
      set(ref, value) { records.set(ref.id, value); },
      update(ref, value) { records.set(ref.id, { ...records.get(ref.id), ...value }); } });
  } };
  const handler = createShelterHandler(async () => db, async () => ({ ok: true, role: 'admin', actorId: 'reviewer' }));
  const report = { facilityId: 'analia-nodal', kind: 'unverified', reason: 'capacityUnclear', consent: true };
  const { data } = await call(handler, 'POST', report);
  expect((await call(handler, 'GET')).data.reports).toEqual([]);
  expect((await call(handler, 'PATCH', { id: data.id, decision: 'escalated' })).status).toBe(200);
  expect((await call(handler, 'PATCH', { id: data.id, decision: 'approved' })).status).toBe(200);
  const publicReport = (await call(handler, 'GET')).data.reports[0];
  expect(publicReport.status).toBe('approved');
  expect(publicReport).not.toHaveProperty('reviewer');
});
