import { expect, it, vi } from 'vitest';
import { createJourneyHandler } from './student-journey.js';
import { publicRows, weekMs, weekStart } from '../../../src/components/studentJourney/metrics.js';

const report = { consent: true, service: 'waiver', region: 'west', stage: 'apply', event: 'difficulty' };
const monday = Date.parse('2026-03-02T00:00:00Z');

async function call(handler, body) {
  const res = { setHeader: vi.fn(), status(code) { this.code = code; return this; },
    end() {}, json(data) { this.data = data; } };
  await handler({ method: body ? 'POST' : 'GET', body }, res);
  expect(res.setHeader).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
  return res;
}

it('rejects sensitive fields, arbitrary values and missing consent before storage', async () => {
  const connect = vi.fn();
  for (const extra of ['aadhaar', 'bank', 'caste', 'disability', 'applicationId'].map(k => ({ [k]: 'x' }))
    .concat([{ consent: false }, { event: 'waiting' }, { region: 'constructor' }, { service: ['waiver'] }])) {
    expect((await call(createJourneyHandler(connect), { ...report, ...extra })).code).toBe(400);
  }
  expect(connect).not.toHaveBeenCalled();
});

it('publishes only thresholded closed weeks and deletes expired buckets', async () => {
  let now = monday;
  const records = new Map();
  const collection = {
    doc: id => ({ id, get: () => ({ data: () => records.get(id) }) }),
    where: (_, op, date) => ({ limit: () => ({ get: () => ({
      docs: [...records].filter(([, r]) => op === '<=' && r.expiresAt <= date)
        .map(([id]) => ({ ref: { delete: () => records.delete(id) } }))
    }) }) })
  };
  const handler = createJourneyHandler(() => ({
    collection: () => collection,
    runTransaction: fn => fn({ get: ref => ref.get(), set: (ref, data) => records.set(ref.id, data) })
  }), () => now);
  for (let i = 0; i < 14; i++) expect((await call(handler, report)).code).toBe(204);
  await call(handler, { ...report, region: 'east' });
  expect([...records.values()]).toEqual([{ counts: {
    'waiver|west|apply|difficulty': 14, 'waiver|east|apply|difficulty': 1
  }, expiresAt: new Date(monday + 4 * weekMs) }]);
  now += weekMs - 1;
  expect(weekStart(now)).toBe(monday);
  expect((await call(handler)).data.rows).toEqual([]);
  now++;
  expect((await call(handler)).data.rows).toEqual([{ service: 'waiver', region: 'west',
    stage: 'apply', event: 'difficulty', week: '2026-03-02', count: 10 }]);
  now = monday + 4 * weekMs;
  expect((await call(handler)).data.rows).toEqual([]);
  expect(records.size).toBe(0);
});

it('suppresses nine and rejects malformed stored keys', () => {
  expect(publicRows({ 'waiver|west|apply|difficulty': 9, 'waiver|west|apply|private': 20 }, monday)).toEqual([]);
});

it('fails closed without leaking storage errors', async () => {
  const res = await call(createJourneyHandler(() => { throw Error('private'); }), report);
  expect(res.code).toBe(503);
  expect(JSON.stringify(res.data)).not.toContain('private');
});

it('routes reports through the dispatcher without request replay', async () => {
  const { createApiDispatcher } = await import('../../[...path].js');
  const execute = vi.fn();
  const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null,
    idempotencyLayer: { execute } });
  const response = await call((req, res) => dispatch({ ...req, url: '/api/student-journey' }, res),
    { ...report, consent: false });
  expect(response.code).toBe(400);
  expect(execute).not.toHaveBeenCalled();
});
