import { describe, expect, it } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/medicine-stockout-directory.js';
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
    get: async () => {
      const col = ensureCol(colName);
      return col.has(id)
        ? { id, exists: true, data: () => col.get(id) }
        : { id, exists: false, data: () => undefined };
    },
    set: async (data) => {
      ensureCol(colName).set(id, data);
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
  };
}

function invokeHandler(
  handler,
  { method = 'GET', url = '/api/medicine-stockout-directory/catalog', body, headers = {} } = {}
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

describe('/api/medicine-stockout-directory Level-3 endpoints (#4302)', () => {
  it('serves bundled catalog gracefully when Firestore is unavailable', async () => {
    const handler = handlerFor({ store: async () => null });
    const res = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/medicine-stockout-directory/catalog',
    });
    expect(res.status).toBe(200);
    expect(res.data.liveReviewStatus).toBe('unavailable');
    expect(res.data.items.length).toBeGreaterThanOrEqual(20);
  });

  it('rejects PII & clinical substitution prompts, issues traceable receipts, and enforces rate limits', async () => {
    const db = createMockDb();
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 });
    const handler = handlerFor({
      store: async () => db,
      limiter,
      now: () => new Date('2026-12-28T10:00:00Z'),
    });

    const piiRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'HMS-DL-DGHS-008',
        reason: 'broken_official_link',
        note: 'Call me on 9876543210 for corrected URL',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(piiRes.status).toBe(400);

    const clinicalRes = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/corrections',
      body: {
        submissionKind: 'classification_appeal',
        appealTarget: 'substitution_boundary_guidance',
        reason: 'substitution_boundary_clarification',
        note: 'Please suggest a substitute medicine for metformin 500mg.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(clinicalRes.status).toBe(400);

    const ok1 = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/corrections',
      body: {
        submissionKind: 'classification_appeal',
        appealTarget: 'authority_mapping',
        reason: 'wrong_jurisdiction_mapping',
        note: 'Hospital is municipal corporation clinic rather than state medical college.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(ok1.status).toBe(201);
    expect(ok1.data.receiptCode).toMatch(/^HMS-COR-[A-F0-9]{4}-[A-F0-9]{4}$/);

    const ok2 = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'HMS-RJ-RMSC-009',
        reason: 'outdated_edl_or_portal',
        note: 'Updated RMSCL EDL schedule link published on state portal.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(ok2.status).toBe(201);

    const throttled = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/corrections',
      body: {
        submissionKind: 'source_correction',
        recordId: 'HMS-RJ-RMSC-009',
        reason: 'outdated_edl_or_portal',
        note: 'Repeated burst submission should be rate limited cleanly.',
      },
      headers: { 'x-real-ip': '203.0.113.55' },
    });
    expect(throttled.status).toBe(429);
    expect(throttled.headers['Retry-After']).toBeTruthy();
  });

  it('enforces server-side Clerk RBAC, jurisdiction scoping, optimistic concurrency, and field-diff audit trail', async () => {
    const db = createMockDb();
    let actor = { ok: false, status: 401, error: 'Missing token' };
    const handler = handlerFor({
      store: async () => db,
      verifyActor: async () => actor,
      now: () => new Date('2026-12-28T11:00:00Z'),
    });

    const unauth = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/medicine-stockout-directory/reviews',
    });
    expect(unauth.status).toBe(401);

    // Spoofed email/displayName without admin role must be rejected
    actor = {
      ok: true,
      actorId: 'usr-citizen-1',
      role: 'citizen',
      email: 'admin@civic.gov.in',
      displayName: 'Admin Maintainer',
      jurisdiction: '*',
    };
    const forbidden = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/medicine-stockout-directory/reviews',
    });
    expect(forbidden.status).toBe(403);

    // Delhi-scoped maintainer cannot modify Rajasthan record
    actor = { ok: true, actorId: 'usr-dl-admin', role: 'admin', jurisdiction: 'Delhi' };
    const wrongState = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/review',
      body: {
        recordId: 'HMS-RJ-RMSC-009',
        action: 'approve',
        reason: 'Trying cross-state modification',
        expectedRevision: 0,
      },
    });
    expect(wrongState.status).toBe(403);

    // Correct & retire Delhi record with full audit diff
    const corrected = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/review',
      body: {
        recordId: 'HMS-DL-DGHS-008',
        action: 'correct',
        expectedRevision: 0,
        reason: 'Verified updated DGHS Delhi URL and guidance',
        correctedUrl: 'https://health.delhi.gov.in',
        correctedRequirement: 'Verified Delhi DGHS & PGMS free essential medicine procedure.',
        correctedLastVerifiedDate: '2026-12-28',
      },
    });
    expect(corrected.status).toBe(200);
    expect(corrected.data.review.revision).toBe(1);
    expect(corrected.data.changes.length).toBeGreaterThan(0);

    // Stale expectedRevision returns 409 conflict
    const staleRev = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/review',
      body: {
        recordId: 'HMS-DL-DGHS-008',
        action: 'retire',
        expectedRevision: 0,
        reason: 'Stale revision check',
      },
    });
    expect(staleRev.status).toBe(409);

    const retired = await invokeHandler(handler, {
      method: 'POST',
      url: '/api/medicine-stockout-directory/review',
      body: {
        recordId: 'HMS-DL-DGHS-008',
        action: 'retire',
        expectedRevision: 1,
        reason: 'Superseded by updated state circular',
      },
    });
    expect(retired.status).toBe(200);
    expect(retired.data.review.statusOverride).toBe('retired');

    const audit = await invokeHandler(handler, {
      method: 'GET',
      url: '/api/medicine-stockout-directory/audit',
    });
    expect(audit.status).toBe(200);
    expect(audit.data.entries.length).toBe(2);
    expect(audit.data.entries[0].reviewer).toBe('usr-dl-admin');
  });

  it('mounts cleanly through the root Vercel API dispatcher', async () => {
    const dispatcher = createApiDispatcher();
    const res = await invokeHandler(dispatcher, {
      method: 'GET',
      url: '/api/medicine-stockout-directory/catalog',
    });
    expect(res.status).toBe(200);
    expect(Array.isArray(res.data.items)).toBe(true);
  });
});
