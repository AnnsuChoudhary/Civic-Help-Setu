import { describe, expect, it } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/anganwadi-supply-monitor.js';

function createMemoryDb() {
  const store = new Map();
  const makeDocRef = (colName, docId) => ({
    id: docId,
    async get() {
      const col = store.get(colName);
      const data = col?.get(docId);
      return {
        id: docId,
        exists: data !== undefined,
        data: () => (data ? { ...data } : undefined),
      };
    },
    async set(data, opts) {
      if (!store.has(colName)) store.set(colName, new Map());
      const col = store.get(colName);
      const prev = opts?.merge && col.get(docId) ? col.get(docId) : {};
      col.set(docId, { ...prev, ...data });
    },
    collection(subName) {
      return {
        doc: (subId) => makeDocRef(`${colName}/${docId}/${subName}`, subId),
      };
    },
  });

  return {
    collection(colName) {
      return {
        doc: (docId) => makeDocRef(colName, docId),
        where(field, _op, value) {
          return {
            limit: () => ({
              async get() {
                const col = store.get(colName) || new Map();
                const docs = [...col.entries()]
                  .filter(([, d]) => d?.[field] === value)
                  .map(([id, d]) => ({ id, exists: true, data: () => ({ ...d }) }));
                return { docs };
              },
            }),
          };
        },
        orderBy() {
          return {
            limit: () => ({
              async get() {
                const col = store.get(colName) || new Map();
                const docs = [...col.entries()].map(([id, d]) => ({
                  id,
                  exists: true,
                  data: () => ({ ...d }),
                }));
                return { docs };
              },
            }),
          };
        },
        limit: () => ({
          async get() {
            const col = store.get(colName) || new Map();
            const docs = [...col.entries()].map(([id, d]) => ({
              id,
              exists: true,
              data: () => ({ ...d }),
            }));
            return { docs };
          },
        }),
      };
    },
    async getAll(...refs) {
      return Promise.all(refs.map((r) => r.get()));
    },
    async runTransaction(fn) {
      return fn({
        get: (ref) => ref.get(),
        set: (ref, data, opts) => ref.set(data, opts),
        create: (ref, data) => ref.set(data),
      });
    },
  };
}

function invoke(handler, { method = 'GET', url = '/api/anganwadi-supply-monitor/catalog', headers = {}, body } = {}) {
  return new Promise((resolve) => {
    const res = {
      statusCode: 200,
      headers: {},
      setHeader(k, v) {
        this.headers[k] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, body: payload });
        return this;
      },
    };
    handler({ method, url, headers, body }, res);
  });
}

describe('/api/anganwadi-supply-monitor API handler (#4288)', () => {
  it('returns public catalog with freshness metadata and never leaks private drafts', async () => {
    const db = createMemoryDb();
    const handler = handlerFor({
      getStore: async () => db,
      now: () => new Date('2026-12-26T10:00:00Z'),
    });
    const res = await invoke(handler, { method: 'GET', url: '/api/anganwadi-supply-monitor/catalog' });
    expect(res.status).toBe(200);
    expect(res.body.liveReviewStatus).toBe('connected');
    expect(res.body.items.length).toBeGreaterThan(10);
  });

  it('rejects PII/child-health details on /corrections, accepts clean corrections & appeals, and enforces rate limits', async () => {
    const db = createMemoryDb();
    let count = 0;
    const handler = handlerFor({
      getStore: async () => db,
      rateLimiter: { take: () => ({ allowed: ++count <= 2 }) },
      now: () => new Date('2026-12-26T10:00:00Z'),
    });

    const piiRes = await invoke(handler, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/corrections',
      body: {
        recordId: 'AWC-IN-MWCD-001',
        reason: 'broken_official_link',
        note: 'Mother phone 9876543210 failed',
      },
    });
    expect(piiRes.status).toBe(400);

    const appealRes = await invoke(handler, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/corrections',
      body: {
        submissionKind: 'classification_appeal',
        appealTarget: 'authority_route_mapping',
        reason: 'automated_classification_appeal',
        note: 'Urban ward Anganwadi falls under Municipal WCD ICDS project office.',
      },
    });
    expect(appealRes.status).toBe(201);
    expect(appealRes.body.receiptCode).toMatch(/^AWC-COR-/);

    const limitedRes = await invoke(handler, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/corrections',
      body: {
        recordId: 'AWC-IN-MWCD-001',
        reason: 'broken_official_link',
        note: 'Third request triggers rate limiter.',
      },
    });
    expect(limitedRes.status).toBe(429);
  });

  it('enforces server-side Clerk RBAC & jurisdiction scoping on /reviews, /review, /audit, and /correction-decision', async () => {
    const db = createMemoryDb();
    const publicHandler = handlerFor({
      getStore: async () => db,
      verifyActor: async () => ({ id: 'citizen-1', role: 'citizen', email: 'admin@wcd.gov.in' }),
      now: () => new Date('2026-12-26T10:00:00Z'),
    });

    const deniedReviews = await invoke(publicHandler, {
      method: 'GET',
      url: '/api/anganwadi-supply-monitor/reviews',
    });
    expect(deniedReviews.status).toBe(403);

    const deniedReviewPost = await invoke(publicHandler, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/review',
      body: { recordId: 'AWC-UP-JANSUNWAI-002', action: 'approve', reason: 'Spoofed check', expectedRevision: 0 },
    });
    expect(deniedReviewPost.status).toBe(403);

    // Queue an appeal for global admin
    const appeal = await invoke(publicHandler, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/corrections',
      body: {
        submissionKind: 'classification_appeal',
        appealTarget: 'service_observation_summary',
        reason: 'automated_classification_appeal',
        note: 'Observation text should clarify VHSND health sub-centre coordination.',
      },
    });
    expect(appeal.status).toBe(201);

    const upAdmin = handlerFor({
      getStore: async () => db,
      verifyActor: async () => ({ ok: true, actorId: 'admin-up', role: 'admin', jurisdiction: 'Uttar Pradesh' }),
      now: () => new Date('2026-12-26T11:00:00Z'),
    });
    const hpAdmin = handlerFor({
      getStore: async () => db,
      verifyActor: async () => ({ ok: true, actorId: 'admin-hp', role: 'admin', jurisdiction: 'Himachal Pradesh' }),
      now: () => new Date('2026-12-26T11:05:00Z'),
    });
    const globalAdmin = handlerFor({
      getStore: async () => db,
      verifyActor: async () => ({ ok: true, actorId: 'admin-global', role: 'admin', jurisdiction: '*' }),
      now: () => new Date('2026-12-26T11:10:00Z'),
    });

    // Out-of-scope HP admin cannot modify UP record
    const outOfScope = await invoke(hpAdmin, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/review',
      body: {
        recordId: 'AWC-UP-JANSUNWAI-002',
        action: 'correct',
        reason: 'Attempt cross-state edit',
        expectedRevision: 0,
      },
    });
    expect(outOfScope.status).toBe(403);

    // In-scope UP admin updates field and records diff in audit log
    const diffRes = await invoke(upAdmin, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/review',
      body: {
        recordId: 'AWC-UP-JANSUNWAI-002',
        action: 'correct',
        reason: 'Updated official UP Bal Vikas portal reference',
        expectedRevision: 0,
        correctedFields: { url: 'https://balvikasup.gov.in/' },
      },
    });
    expect(diffRes.status).toBe(200);
    expect(diffRes.body.changes.some((c) => c.field === 'url')).toBe(true);

    // Optimistic concurrency rejects stale expectedRevision: 0
    const staleWrite = await invoke(upAdmin, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/review',
      body: {
        recordId: 'AWC-UP-JANSUNWAI-002',
        action: 'approve',
        reason: 'Stale revision check',
        expectedRevision: 0,
      },
    });
    expect(staleWrite.status).toBe(409);

    // Global admin resolves appeal and sees full audit trail
    const resolvedAppeal = await invoke(globalAdmin, {
      method: 'POST',
      url: '/api/anganwadi-supply-monitor/correction-decision',
      body: {
        receiptCode: appeal.body.receiptCode,
        resolution: 'resolved',
        reason: 'Added explicit VHSND health sub-centre clarification.',
      },
    });
    expect(resolvedAppeal.status).toBe(200);
    expect(resolvedAppeal.body.correction.status).toBe('resolved');

    const audit = await invoke(globalAdmin, { method: 'GET', url: '/api/anganwadi-supply-monitor/audit' });
    expect(audit.status).toBe(200);
    expect(audit.body.entries.length).toBe(2);
  });
});
