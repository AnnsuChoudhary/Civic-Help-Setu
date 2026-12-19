import { describe, expect, it } from 'vitest';
import { createFareRevisionExplainerHandler } from '../api/_lib/handlers/fare-revision-explainer.js';

function createMockDb(initialDocs = {}) {
  const docs = new Map(Object.entries(initialDocs));
  let seq = 1;
  return {
    collection() {
      return {
        where(_field, _op, value) {
          return {
            async get() {
              const matched = [...docs.entries()]
                .filter(([, data]) => data.status === value)
                .map(([id, data]) => ({ id, data: () => data }));
              return { docs: matched };
            },
          };
        },
        async add(record) {
          const id = `sub-${seq++}`;
          docs.set(id, record);
          return { id };
        },
        doc(id) {
          return {
            async get() {
              return docs.has(id)
                ? { exists: true, data: () => docs.get(id) }
                : { exists: false };
            },
            async set(data) {
              docs.set(id, data);
            },
            async update(patch) {
              docs.set(id, { ...docs.get(id), ...patch });
            },
          };
        },
      };
    },
  };
}

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('fare-revision-explainer API handler (#3824)', () => {
  it('GET returns jurisdiction-filtered records and separates official data from community submissions', async () => {
    const handler = createFareRevisionExplainerHandler({
      now: () => new Date('2026-12-19T00:00:00.000Z'),
    });
    const res = createMockRes();
    await handler({ method: 'GET', query: { state: 'Delhi', mode: 'metro' }, headers: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.records).toHaveLength(1);
    expect(res.body.records[0].id).toBe('delhi-dmrc-metro-fare-2026');
    expect(res.body.nonDeterminationNotice).toMatch(/never a legal determination/i);

    const blockedRes = createMockRes();
    await handler({ method: 'GET', query: { q: '9876543210' }, headers: {} }, blockedRes);
    expect(blockedRes.statusCode).toBe(400);
    expect(blockedRes.body.error).toBe('SENSITIVE_QUERY_BLOCKED');
  });

  it('POST validates mismatch reports, rejects credentials/PII, and queues safe observations', async () => {
    const db = createMockDb();
    const handler = createFareRevisionExplainerHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-19T00:00:00.000Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const piiRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.1' },
        body: {
          observationKind: 'fare_overcharge_mismatch',
          recordId: 'karnataka-bmtc-bus-fare-2026',
          state: 'Karnataka',
          routeOrZoneLabel: 'Route 335E Stage 3',
          observedDetail: 'ETIM charged Rs 20; pass no: BMTC123456 Aadhaar 1234 5678 9012',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.error).toBe('sensitive_data_rejected');

    const okRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.2' },
        body: {
          observationKind: 'source_correction',
          recordId: 'karnataka-bmtc-bus-fare-2026',
          state: 'Karnataka',
          city: 'Bengaluru',
          authorityId: 'karnataka-bmtc',
          routeOrZoneLabel: 'Ordinary Non-AC Stage 3',
          observedDetail: 'Updated circular posted on BMTC portal clarifying feeder stage rounding.',
          officialSourceUrl: 'https://mybmtc.karnataka.gov.in/circular-2026.pdf',
          sourceDate: '2026-12-10',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
    expect(okRes.body.publishedToOfficialCatalog).toBe(false);
  });

  it('requires moderator authorization for moderation queue and PATCH human review with audit history', async () => {
    const db = createMockDb({
      'sub-1': {
        observationKind: 'conflict_flag',
        targetType: 'conflict',
        state: 'Maharashtra',
        routeOrZoneLabel: 'Zone 2 Feeder',
        observedDetail: 'Depot chart still prints old slab.',
        status: 'pending_review',
        reviewStatus: 'pending_review',
        submittedAt: '2026-12-18T10:00:00.000Z',
        auditHistory: [],
      },
    });

    const unauthHandler = createFareRevisionExplainerHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ status: 403 }),
    });
    const unauthRes = createMockRes();
    await unauthHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, unauthRes);
    expect(unauthRes.statusCode).toBe(403);

    const modHandler = createFareRevisionExplainerHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ userId: 'mod-1', role: 'admin' }),
      now: () => new Date('2026-12-19T09:00:00.000Z'),
    });

    const queueRes = createMockRes();
    await modHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, queueRes);
    expect(queueRes.statusCode).toBe(200);
    expect(queueRes.body.items).toHaveLength(1);
    expect(queueRes.body.extractedClauses.length).toBeGreaterThanOrEqual(1);

    const patchRes = createMockRes();
    await modHandler(
      {
        method: 'PATCH',
        headers: {},
        body: {
          id: 'sub-1',
          decision: 'approved',
          reviewerNote: 'Verified conflict against Circular 11A; scheduled for official table update.',
        },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.reviewStatus).toBe('approved');
    expect(patchRes.body.publishedToOfficialCatalog).toBe(false);
    expect(patchRes.body.auditHistory).toHaveLength(1);

    const clausePatchRes = createMockRes();
    await modHandler(
      {
        method: 'PATCH',
        headers: {},
        body: {
          id: 'dmrc-clause-5-feeder',
          targetType: 'extracted_clause',
          decision: 'needs_verification',
          reviewerNote: 'Awaiting Phase IV AFC rollout circular.',
        },
      },
      clausePatchRes
    );
    expect(clausePatchRes.statusCode).toBe(200);
    expect(clausePatchRes.body.reviewStatus).toBe('needs_verification');
  });

  it('returns 405 for unsupported methods', async () => {
    const handler = createFareRevisionExplainerHandler();
    const res = createMockRes();
    await handler({ method: 'DELETE', headers: {} }, res);
    expect(res.statusCode).toBe(405);
  });
});
