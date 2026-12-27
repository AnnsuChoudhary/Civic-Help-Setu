import { describe, expect, it, vi } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/streetlight-repair-monitor.js';

function createMemoryFirestoreDouble() {
  const collections = new Map();
  const getCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };

  const makeDocRef = (colName, id) => ({
    id,
    _col: colName,
    collection: (sub) => makeColRef(`${colName}/${id}/${sub}`),
  });

  const makeColRef = (colName) => ({
    doc: (id) => makeDocRef(colName, id),
    orderBy: () => ({
      limit: (n) => ({
        get: async () => ({
          docs: [...getCol(colName).entries()]
            .slice(-n)
            .reverse()
            .map(([id, data]) => ({ id, data: () => data })),
        }),
      }),
    }),
    get: async () => ({
      docs: [...getCol(colName).entries()].map(([id, data]) => ({ id, data: () => data })),
    }),
  });

  return {
    collection: (name) => makeColRef(name),
    getAll: async (...refs) =>
      refs.map((ref) => ({
        id: ref.id,
        data: () => getCol(ref._col).get(ref.id),
      })),
    runTransaction: async (fn) =>
      fn({
        get: async (ref) => {
          const val = getCol(ref._col).get(ref.id);
          return { exists: val !== undefined, data: () => val };
        },
        set: (ref, next) => {
          getCol(ref._col).set(ref.id, next);
        },
        create: (ref, next) => {
          getCol(ref._col).set(ref.id, next);
        },
      }),
  };
}

function invokeHandler(route, { method = 'GET', url = '/api/streetlight-repair-monitor', body, headers = {} } = {}) {
  const responseHeaders = {};
  const res = {
    code: 200,
    setHeader(k, v) {
      responseHeaders[k] = v;
    },
    status(c) {
      this.code = c;
      return this;
    },
    json(data) {
      return { code: this.code, data, headers: responseHeaders };
    },
  };
  return route({ method, url, body, headers }, res);
}

describe('streetlight-repair-monitor API (#4294)', () => {
  it('serves the public catalog without PII and marks unavailable review store gracefully', async () => {
    const db = createMemoryFirestoreDouble();
    const route = handlerFor({ store: async () => db });

    const okRes = await invokeHandler(route, {
      method: 'GET',
      url: '/api/streetlight-repair-monitor/catalog',
    });
    expect(okRes.code).toBe(200);
    expect(okRes.data.reviewServiceAvailable).toBe(true);
    expect(okRes.data.records.length).toBeGreaterThanOrEqual(10);

    const noStoreRoute = handlerFor({ store: async () => null });
    const degradedRes = await invokeHandler(noStoreRoute, {
      method: 'GET',
      url: '/api/streetlight-repair-monitor/catalog',
    });
    expect(degradedRes.code).toBe(200);
    expect(degradedRes.data.reviewServiceAvailable).toBe(false);
  });

  it('accepts zero-PII corrections & classification appeals, blocks PII, and rate limits', async () => {
    const db = createMemoryFirestoreDouble();
    let allowed = true;
    const limiter = { take: () => ({ allowed, retryAfterSeconds: 30 }) };
    const route = handlerFor({ store: async () => db, limiter });

    const piiRes = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/corrections',
      body: {
        recordId: 'mh-source',
        reason: 'outdated_guidance',
        target: 'source_record',
        details: 'Call 9876543210 or email user@gmail.com',
      },
    });
    expect(piiRes.code).toBe(400);

    const appealRes = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/corrections',
      body: {
        recordId: 'mh-source',
        reason: 'classification_dispute',
        target: 'repeat_outage_flag',
        details: 'Wrongly flagged as repeat outage due to adjacent feeder work.',
        expectedRevision: 0,
      },
    });
    expect(appealRes.code).toBe(201);
    expect(appealRes.data.receiptCode).toMatch(/^STL-COR-/);

    allowed = false;
    const rateLimited = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/corrections',
      body: {
        recordId: 'mh-source',
        reason: 'broken_link',
        target: 'source_record',
      },
    });
    expect(rateLimited.code).toBe(429);
  });

  it('enforces server-side Clerk RBAC and jurisdiction scoping on maintainer endpoints', async () => {
    const db = createMemoryFirestoreDouble();
    const verify = vi.fn(async () => ({ ok: false, status: 401, error: 'Auth required' }));
    const route = handlerFor({ store: async () => db, verify });

    const unauth = await invokeHandler(route, {
      method: 'GET',
      url: '/api/streetlight-repair-monitor/reviews',
    });
    expect(unauth.code).toBe(401);

    // Spoofed citizen claiming admin header must fail (role comes only from verified Clerk token)
    verify.mockResolvedValue({ ok: true, actorId: 'usr_citizen', role: 'citizen', jurisdiction: '*' });
    const citizenForbidden = await invokeHandler(route, {
      method: 'GET',
      url: '/api/streetlight-repair-monitor/reviews',
      headers: { 'x-user-role': 'admin' },
    });
    expect(citizenForbidden.code).toBe(403);

    // Out-of-jurisdiction admin cannot mutate a Maharashtra record
    verify.mockResolvedValue({ ok: true, actorId: 'usr_tn_admin', role: 'admin', jurisdiction: 'TN' });
    const wrongJurisdiction = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/review',
      body: {
        recordId: 'mh-source',
        action: 'revise',
        reason: 'Check page number',
        expectedRevision: 0,
      },
    });
    expect(wrongJurisdiction.code).toBe(403);
  });

  it('records who, whatChanged, when, and reason on maintainer review & appeal resolution', async () => {
    const db = createMemoryFirestoreDouble();
    const verify = vi.fn(async () => ({
      ok: true,
      actorId: 'usr_mh_maintainer',
      role: 'admin',
      jurisdiction: 'MH',
    }));
    const route = handlerFor({ store: async () => db, verify });

    const flagRes = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/corrections',
      body: {
        recordId: 'mh-source',
        reason: 'outdated_guidance',
        target: 'source_record',
        details: 'Verify latest Sankalan FAQ URL',
        expectedRevision: 0,
      },
    });
    expect(flagRes.code).toBe(201);
    const receiptCode = flagRes.data.receiptCode;

    const reviewRes = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/review',
      body: {
        recordId: 'mh-source',
        action: 'approve',
        reason: 'Verified Sankalan FAQ Q1-4 live on mcgm.gov.in',
        expectedRevision: 1,
        correctionReceiptCode: receiptCode,
      },
    });
    expect(reviewRes.code).toBe(200);
    expect(reviewRes.data.review.state).toBe('approved');
    expect(reviewRes.data.whatChanged.some((c) => c.field === 'state')).toBe(true);

    // Optimistic concurrency rejects stale expectedRevision
    const staleRes = await invokeHandler(route, {
      method: 'POST',
      url: '/api/streetlight-repair-monitor/review',
      body: {
        recordId: 'mh-source',
        action: 'retire',
        reason: 'Stale revision attempt',
        expectedRevision: 1,
      },
    });
    expect(staleRes.code).toBe(409);

    const auditRes = await invokeHandler(route, {
      method: 'GET',
      url: '/api/streetlight-repair-monitor/audit',
    });
    expect(auditRes.code).toBe(200);
    expect(auditRes.data.entries.length).toBeGreaterThanOrEqual(2);
    const latest = auditRes.data.entries[0];
    expect(latest.actorId).toBe('usr_mh_maintainer');
    expect(latest.reason).toContain('Verified Sankalan FAQ');
    expect(latest.createdAt).toBeTruthy();
    expect(Array.isArray(latest.whatChanged)).toBe(true);
  });
});
