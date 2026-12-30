import { describe, expect, it } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/street-vendor-dispute-planner.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';
import { createApiDispatcher } from '../api/[...path].js';

function createMockDb() {
  const collections = new Map();
  const ensureCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };

  const makeDocRef = (colName, id) => ({
    id,
    parentCol: colName,
    get: async () => {
      const col = ensureCol(colName);
      return col.has(id)
        ? { id, exists: true, data: () => col.get(id) }
        : { id, exists: false, data: () => undefined };
    },
    set: async (data, opts) => {
      const col = ensureCol(colName);
      const prev = opts?.merge && col.has(id) ? col.get(id) : {};
      col.set(id, { ...prev, ...data });
    },
  });

  const makeColRef = (colName) => ({
    doc: (id) => makeDocRef(colName, id),
    limit: () => ({
      get: async () => {
        const col = ensureCol(colName);
        return {
          docs: [...col.entries()].map(([id, data]) => ({ id, exists: true, data: () => data })),
        };
      },
    }),
    where: (field, _op, val) => ({
      limit: () => ({
        get: async () => {
          const col = ensureCol(colName);
          return {
            docs: [...col.entries()]
              .filter(([, data]) => data?.[field] === val)
              .map(([id, data]) => ({ id, exists: true, data: () => data })),
          };
        },
      }),
    }),
    orderBy: () => ({
      limit: () => ({
        get: async () => {
          const col = ensureCol(colName);
          return {
            docs: [...col.entries()]
              .map(([id, data]) => ({ id, exists: true, data: () => data }))
              .reverse(),
          };
        },
      }),
    }),
  });

  return {
    collection: (name) => makeColRef(name),
    getAll: async (...refs) => Promise.all(refs.map((r) => r.get())),
    runTransaction: async (fn) => {
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data, opts) => {
          const col = ensureCol(ref.parentCol || 'vendorDisputeSourceReviews');
          col.set(ref.id, opts?.merge && col.has(ref.id) ? { ...col.get(ref.id), ...data } : data);
        },
      };
      return fn(tx);
    },
  };
}

function invokeHandler(
  handler,
  { method = 'GET', url = '/api/street-vendor-dispute-planner/catalog', body, headers = {} } = {}
) {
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
      json(data) {
        resolve({ status: this.statusCode, data, headers: this.headers });
        return this;
      },
    };
    handler({ method, url, body, headers }, res);
  });
}

describe('/api/street-vendor-dispute-planner API (#4334)', () => {
  it('degrades gracefully when Firestore is unavailable', async () => {
    const handler = handlerFor({ store: async () => null });
    const res = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/street-vendor-dispute-planner/catalog',
    });
    expect(res.status).toBe(200);
    expect(res.data.liveReviewStatus).toBe('unavailable');
    expect(res.data.items.length).toBeGreaterThanOrEqual(15);
  });

  it('rejects PII in public correction/dispute submissions, issues receipts, and enforces rate limits', async () => {
    const db = createMockDb();
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 });
    const handler = handlerFor({
      store: async () => db,
      limiter,
      now: () => new Date('2026-12-28T10:00:00Z'),
    });

    const piiRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'SVD-DL-MCD-008',
        reason: 'broken_official_link',
        note: 'Call me at 9876543210 about MCD portal update.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(piiRes.status).toBe(400);

    const ok1 = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/corrections',
      body: {
        submissionKind: 'zone_or_rule_dispute',
        appealTarget: 'vending_zone_rule',
        reason: 'conflicting_local_boundary',
        note: 'Site borders railway approach lane vs municipal ward street.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(ok1.status).toBe(201);
    expect(ok1.data.receiptCode).toMatch(/^SVD-COR-[A-F0-9]{4}-[A-F0-9]{4}$/);

    const ok2 = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/corrections',
      body: {
        submissionKind: 'stale_or_broken_link',
        recordId: 'SVD-DL-MCD-008',
        reason: 'outdated_notice_or_scheme',
        note: 'New municipal survey circular published on portal.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(ok2.status).toBe(201);

    const limited = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'SVD-DL-MCD-008',
        reason: 'broken_official_link',
        note: 'Third rapid submission to trigger rate limiter.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(limited.status).toBe(429);
  });

  it('enforces server-side Clerk RBAC, jurisdiction scope, optimistic concurrency, audit logs, and correction resolution', async () => {
    const db = createMockDb();
    const handler = handlerFor({
      store: async () => db,
      verifyActor: async (req) => {
        const token = req.headers?.authorization;
        if (!token) return { ok: false, status: 401, error: 'Missing token' };
        if (token === 'Bearer citizen-spoof') {
          return {
            ok: true,
            actorId: 'u-cit',
            role: 'citizen',
            email: 'admin@civic.local',
            jurisdiction: '*',
          };
        }
        if (token === 'Bearer mh-admin') {
          return { ok: true, actorId: 'u-mh', role: 'admin', jurisdiction: 'MH' };
        }
        if (token === 'Bearer global-admin') {
          return { ok: true, actorId: 'u-root', role: 'admin', jurisdiction: '*' };
        }
        return { ok: false, status: 401 };
      },
      now: () => new Date('2026-12-28T11:30:00Z'),
    });

    expect(
      (await invokeHandler(handler, { method: 'GET', url: '/api/street-vendor-dispute-planner/reviews' })).status
    ).toBe(401);
    expect(
      (
        await invokeHandler(handler, {
          method: 'GET',
          url: '/api/street-vendor-dispute-planner/reviews',
          headers: { authorization: 'Bearer citizen-spoof' },
        })
      ).status
    ).toBe(403);

    const crossState = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/review',
      headers: { authorization: 'Bearer mh-admin' },
      body: {
        recordId: 'SVD-DL-MCD-008',
        action: 'approve',
        reason: 'Cross-state approval should fail.',
        expectedRevision: 0,
      },
    });
    expect(crossState.status).toBe(403);

    const revised = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/review',
      headers: { authorization: 'Bearer global-admin' },
      body: {
        recordId: 'SVD-DL-MCD-008',
        action: 'revise',
        reason: 'Updated MCD survey round link verification date.',
        expectedRevision: 0,
        correctedLastVerifiedDate: '2026-12-28',
      },
    });
    expect(revised.status).toBe(200);
    expect(revised.data.review.revision).toBe(1);
    expect(revised.data.review.statusOverride).toBe('uncertain');

    const conflict = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/review',
      headers: { authorization: 'Bearer global-admin' },
      body: {
        recordId: 'SVD-DL-MCD-008',
        action: 'approve',
        reason: 'Stale revision check.',
        expectedRevision: 0,
      },
    });
    expect(conflict.status).toBe(409);

    const approved = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/review',
      headers: { authorization: 'Bearer global-admin' },
      body: {
        recordId: 'SVD-DL-MCD-008',
        action: 'approve',
        reason: 'Verified against official MCD portal.',
        expectedRevision: 1,
      },
    });
    expect(approved.status).toBe(200);
    expect(approved.data.review.statusOverride).toBe('verified');

    const dispute = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/corrections',
      body: {
        submissionKind: 'authority_mapping_dispute',
        appealTarget: 'authority_mapping',
        reason: 'wrong_jurisdiction_mapping',
        note: 'Need clarity on Railway station forecourt boundary.',
      },
    });
    expect(dispute.status).toBe(201);

    const decided = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/street-vendor-dispute-planner/correction-decision',
      headers: { authorization: 'Bearer global-admin' },
      body: {
        receiptCode: dispute.data.receiptCode,
        resolution: 'resolved',
        resolutionReason: 'Special land-owning authority card updated.',
      },
    });
    expect(decided.status).toBe(200);

    const audit = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/street-vendor-dispute-planner/audit',
      headers: { authorization: 'Bearer global-admin' },
    });
    expect(audit.status).toBe(200);
    expect(audit.data.entries.length).toBeGreaterThanOrEqual(3);
  });

  it('routes through createApiDispatcher()', async () => {
    const dispatcher = createApiDispatcher();
    const res = await new Promise((resolve) => {
      const mockRes = {
        statusCode: 200,
        headers: {},
        setHeader(k, v) {
          this.headers[k] = v;
        },
        getHeader(k) {
          return this.headers[k];
        },
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(data) {
          resolve({ status: this.statusCode, data });
          return this;
        },
        end() {
          resolve({ status: this.statusCode, data: null });
        },
      };
      dispatcher(
        {
          method: 'GET',
          url: '/api/street-vendor-dispute-planner/catalog',
          query: { path: ['street-vendor-dispute-planner', 'catalog'] },
          headers: {},
        },
        mockRes
      );
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data?.items)).toBe(true);
    expect(res.data.items.length).toBeGreaterThanOrEqual(15);
  });
});
