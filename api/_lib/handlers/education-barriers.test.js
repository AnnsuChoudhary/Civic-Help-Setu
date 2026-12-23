import { expect, it, vi } from 'vitest';
import { createBarrierHandler, moderate, publicGroup } from './education-barriers.js';

const selection = { service: 'ignou', barrier: 'reader', stage: 'apply' };
const batch = { ...selection, pending: 7, count: 0, history: [] };

async function call(handler, body) {
  const res = { setHeader: vi.fn(), status(code) { this.code = code; return this; },
    json(value) { this.value = value; }, end() {} };
  await handler({ method: body ? 'POST' : 'GET', url: '/api/education-barriers', body }, res);
  expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
  return res;
}

it('blocks personal data, spoofed statuses and unknown categories before persistence', async () => {
  const connect = vi.fn();
  for (const extra of [{ phone: 'private' }, { status: 'verified' }, { consent: false },
    { service: 'constructor' }, { barrier: ['reader'] }, { stage: 'private' }]) {
    expect((await call(createBarrierHandler(connect), { ...selection, consent: true, ...extra })).code).toBe(400);
  }
  expect(connect).not.toHaveBeenCalled();
});

it('requires a current batch and a retest before verification or reopening', () => {
  expect(() => moderate(batch, 'publish', 6)).toThrow();
  expect(() => moderate({ ...batch, pending: 4 }, 'publish', 4)).toThrow();
  expect(moderate(batch, 'discard', 7).pending).toBe(0);
  const open = moderate(batch, 'publish', 7);
  expect(() => moderate(open, 'verified', 0)).toThrow();
  const fixed = moderate(moderate(open, 'working', 0), 'retest', 0);
  const verified = moderate(fixed, 'verified', 0);
  expect(publicGroup(verified).history.at(-1).note).toBe('passed');
  expect(moderate(verified, 'reopened', 0).history.at(-1).status).toBe('reopened');
});

it('redacts unexpected data, internal counts and invalid provenance', () => {
  const open = moderate(batch, 'publish', 7);
  open.history[0].email = 'private';
  const visible = publicGroup({ ...open, name: 'private', pending: 3 });
  expect(visible.count).toBe(5);
  expect(visible).not.toHaveProperty('pending');
  expect(JSON.stringify(visible)).not.toContain('private');
  expect(publicGroup({ ...open, count: 4 })).toBeNull();
  expect(publicGroup({ ...open, history: [{ status: 'verified', date: '2026-01-01' }] })).toBeNull();
});

it('uses counters only and excludes unmoderated groups from GET', async () => {
  let record;
  const ref = { data: () => record };
  const db = {
    collection: () => ({ doc: () => ref, where: () => ({ get: () => ({ docs: [ref] }) }) }),
    runTransaction: fn => fn({ get: () => ref, set: (_, value) => { record = value; } })
  };
  const handler = createBarrierHandler(() => db);
  for (let i = 0; i < 7; i++) expect((await call(handler, { ...selection, consent: true })).code).toBe(202);
  expect(record).toEqual(batch);
  expect((await call(handler)).value.groups).toEqual([]);
  record = moderate(record, 'publish', 7);
  expect((await call(handler)).value.groups[0].count).toBe(5);
});

it('routes through the dispatcher without replay storage', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const execute = vi.fn();
  const response = await call(createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null,
    idempotencyLayer: { execute } }), selection);
  expect(response.code).toBe(400);
  expect(execute).not.toHaveBeenCalled();
});

it('cannot claim remediation across unidentified centres', () => {
  const open = moderate({ ...batch, service: 'centre' }, 'publish', 7);
  expect(() => moderate(open, 'working', 0)).toThrow();
});
