import { expect, it } from 'vitest';
import { createReviewHandler } from './civil-source-review.js';

async function call(handler, method, body) {
  const result = {};
  const res = { setHeader() {}, status(status) { return { json(data) { Object.assign(result, { status, data }); } }; } };
  await handler({ method, body, headers: {} }, res);
  return result;
}

it('rejects invalid submissions and limits editor access', async () => {
  const handler = createReviewHandler(async () => null, async () => ({ ok: true, role: 'citizen' }));
  expect((await call(handler, 'POST', { category: 'parent', sourceIds: ['act', 'unknown'] })).status).toBe(400);
  expect((await call(handler, 'POST', { category: 'parent', sourceIds: ['act', 'delhi'] })).status).toBe(503);
  expect((await call(handler, 'GET')).status).toBe(403);
  expect((await call(handler, 'PATCH', {})).status).toBe(403);
});

it('queues source references and records an editor decision without changing sources', async () => {
  const data = new Map();
  const db = {
    collection: () => ({
      doc: id => ({ id }),
      where: () => ({ limit: () => ({ get: async () => ({
        docs: [...data].filter(([, value]) => value.status === 'pending')
          .map(([id, value]) => ({ id, data: () => value })),
      }) }) }),
    }),
    runTransaction: async fn => fn({
      get: async ref => ({ exists: data.has(ref.id), data: () => data.get(ref.id) }),
      create: (ref, value) => data.set(ref.id, value),
      update: (ref, value) => data.set(ref.id, { ...data.get(ref.id), ...value }),
    }),
  };
  const handler = createReviewHandler(async () => db, async () => ({ ok: true, role: 'admin', actorId: 'editor' }));
  const sent = await call(handler, 'POST', { category: 'parent', sourceIds: ['act', 'delhi'],
    readings: ['required', 'not required'], jurisdiction: 'Delhi', recordType: 'birth' });
  expect(sent.status).toBe(202);
  expect((await call(handler, 'GET')).data.items).toHaveLength(1);
  expect((await call(handler, 'PATCH', { id: sent.data.id, decision: 'different scope' })).status).toBe(200);
  expect((await call(handler, 'GET')).data.items).toHaveLength(0);
});
