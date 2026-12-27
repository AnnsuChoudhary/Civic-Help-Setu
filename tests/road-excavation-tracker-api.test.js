import { describe, expect, it, vi } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/road-excavation-tracker.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';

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
    collection: (sub) => makeColRef(`${colName}/${id}/${sub}`),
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
          const col = ensureCol(ref.parentCol || 'roadExcavationReviews');
          col.set(ref.id, opts?.merge && col.has(ref.id) ? { ...col.get(ref.id), ...data } : data);
        },
        create: (ref, data) => {
          const col = ensureCol('events');
          col.set(ref.id, data);
        },
      };
      return fn(tx);
    },
  };
}

function invokeHandler(handler, { method = 'GET', url = '/api/road-excavation-tracker/catalog', body, headers = {} } = {}) {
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

describe('/api/road-excavation-tracker Level-3 endpoints (#4295)', () => {
  it('serves public catalog gracefully even when Firestore is unavailable', async () => {
    const handler = handlerFor({ store: async () => null });
    const res = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/road-excavation-tracker/catalog',
    });
    expect(res.status).toBe(200);
    expect(res.data.liveReviewStatus).toBe('unavailable');
    expect(res.data.items.length).toBeGreaterThan(10);
  });

  it('validates public zero-PII corrections/appeals and enforces rate limits', async () => {
    const db = createMockDb();
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 });
    const handler = handlerFor({
      store: async () => db,
      limiter,
      now: () => new Date('2026-12-27T10:00:00Z'),
    });

    // Reject PII phone number
    const piiRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'REX-MH-BMC-006',
        reason: 'broken_official_link',
        note: 'Call me on 9876543210 for permit pdf',
      },
      headers: { 'x-forwarded-for': '203.0.113.5' },
    });
    expect(piiRes.status).toBe(400);

    // Valid appeal succeeds
    const okRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/corrections',
      body: {
        submissionKind: 'classification_appeal',
        appealTarget: 'authority_mapping',
        reason: 'automated_comparison_disagreement',
        note: 'National highway stretch routed to municipal tier.',
      },
      headers: { 'x-forwarded-for': '203.0.113.5' },
    });
    expect(okRes.status).toBe(201);
    expect(okRes.data.receiptCode).toMatch(/^REX-COR-[A-F0-9]{4}-[A-F0-9]{4}$/);

    // 2nd valid request works, 3rd hits 429 rate limit
    await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'REX-TN-GCC-010',
        reason: 'outdated_policy_or_helpline',
        note: 'GCC updated the roadcut SOP page reference.',
      },
      headers: { 'x-forwarded-for': '203.0.113.5' },
    });
    const rateRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'REX-TN-GCC-010',
        reason: 'outdated_policy_or_helpline',
        note: 'Duplicate flood attempt for testing rate limiter.',
      },
      headers: { 'x-forwarded-for': '203.0.113.5' },
    });
    expect(rateRes.status).toBe(429);
  });

  it('enforces server-side Clerk RBAC, jurisdiction checks, optimistic concurrency, and field-diff audit logs', async () => {
    const db = createMockDb();
    const verify = vi.fn();
    const handler = handlerFor({
      store: async () => db,
      verify,
      now: () => new Date('2026-12-27T11:00:00Z'),
    });

    // Unauthenticated
    verify.mockResolvedValueOnce({ ok: false, status: 401 });
    expect(
      (await invokeHandler(handler, { method: 'GET', url: '/api/road-excavation-tracker/reviews' })).status
    ).toBe(401);

    // Citizen (even if header tries to spoof admin) -> 403
    verify.mockResolvedValueOnce({ ok: true, actorId: 'user-cit', role: 'citizen', jurisdiction: '*' });
    expect(
      (
        await invokeHandler(handler, {
          method: 'POST',
          url: '/api/road-excavation-tracker/review',
          headers: { 'x-user-role': 'admin' },
          body: { recordId: 'REX-MH-BMC-006', action: 'approve', reason: 'Spoof attempt' },
        })
      ).status
    ).toBe(403);

    // Out-of-jurisdiction admin (TN admin trying to modify MH record) -> 403
    verify.mockResolvedValueOnce({ ok: true, actorId: 'admin-tn', role: 'admin', jurisdiction: 'TN' });
    expect(
      (
        await invokeHandler(handler, {
          method: 'POST',
          url: '/api/road-excavation-tracker/review',
          body: { recordId: 'REX-MH-BMC-006', action: 'approve', reason: 'Cross-state edit' },
        })
      ).status
    ).toBe(403);

    // Valid MH admin reviews record
    verify.mockResolvedValue({ ok: true, actorId: 'admin-mh', role: 'admin', jurisdiction: 'MH' });
    const rev1 = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/review',
      body: {
        recordId: 'REX-MH-BMC-006',
        action: 'correct',
        expectedRevision: 0,
        correctedLastVerifiedDate: '2026-12-27',
        reason: 'Re-verified BMC trench guideline PDF URL and date',
      },
    });
    expect(rev1.status).toBe(200);
    expect(rev1.data.review.revision).toBe(1);
    expect(rev1.data.changes.some((c) => c.field === 'correctedLastVerifiedDate')).toBe(true);

    // Stale revision -> 409 conflict
    const staleRev = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/road-excavation-tracker/review',
      body: {
        recordId: 'REX-MH-BMC-006',
        action: 'approve',
        expectedRevision: 0,
        reason: 'Stale write attempt',
      },
    });
    expect(staleRev.status).toBe(409);

    // Audit trail contains actor & diff
    const auditRes = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/road-excavation-tracker/audit',
    });
    expect(auditRes.status).toBe(200);
    expect(auditRes.data.entries[0].reviewer).toBe('admin-mh');
    expect(auditRes.data.entries[0].reason).toContain('Re-verified BMC');
  });
});
