import { describe, expect, it } from 'vitest';
import { createStormwaterAccountabilityHandler } from '../api/_lib/handlers/stormwater-accountability.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';

function createFakeStore() {
  const collections = new Map();
  const getCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };
  return {
    collection(name) {
      const col = getCol(name);
      return {
        doc(id) {
          return {
            id,
            get: async () => ({
              id,
              exists: col.has(id),
              data: () => col.get(id),
            }),
            set: async (data) => {
              col.set(id, data);
            },
          };
        },
        limit() {
          return {
            get: async () => ({
              docs: Array.from(col.values()).map((data) => ({ data: () => data })),
            }),
          };
        },
      };
    },
    getAll: async (...refs) => Promise.all(refs.map((r) => r.get())),
  };
}

function createMockRes() {
  const headers = {};
  let statusCode = 200;
  let body = null;
  return {
    setHeader: (k, v) => {
      headers[k.toLowerCase()] = v;
    },
    status: (code) => {
      statusCode = code;
      return {
        json: (payload) => {
          body = payload;
          return payload;
        },
      };
    },
    get statusCode() {
      return statusCode;
    },
    get body() {
      return body;
    },
    get headers() {
      return headers;
    },
  };
}

describe('stormwater-accountability API integration (#4306)', () => {
  const fixedNow = () => new Date('2026-12-25T05:00:00Z');

  it('serves public catalog and degrades gracefully when Firestore store is unavailable', async () => {
    const handler = createStormwaterAccountabilityHandler({
      getStore: async () => null,
      now: fixedNow,
    });
    const res = createMockRes();
    await handler({ method: 'GET', url: '/api/stormwater-accountability', headers: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.body.liveReviewStatus).toBe('unavailable');
    expect(res.body.records.length).toBeGreaterThanOrEqual(10);
  });

  it('accepts clean correction requests, rejects PII, and enforces rate limits', async () => {
    const store = createFakeStore();
    const limiter = createRateLimiter({ limit: 2, windowMs: 60000 });
    const handler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      rateLimiter: limiter,
      now: fixedNow,
    });

    const piiRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/corrections',
        headers: { 'x-real-ip': '203.0.113.10' },
        body: {
          recordId: 'SW-MH-BMC-007',
          issueType: 'broken_or_moved_url',
          note: 'My phone is 9876543210 please fix this link.',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);

    const okRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/corrections',
        headers: { 'x-real-ip': '203.0.113.10' },
        body: {
          recordId: 'SW-MH-BMC-007',
          issueType: 'outdated_authority_or_ward',
          note: 'Ward stormwater notice URL moved to a newer section on portal.',
          referenceUrl: 'https://www.mcgm.gov.in/',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.receiptCode).toMatch(/^SW-COR-/);

    const limitedRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/corrections',
        headers: { 'x-real-ip': '203.0.113.10' },
        body: {
          recordId: 'SW-MH-BMC-007',
          issueType: 'stale_source_record',
          note: 'Checking rate limiting enforcement for repeated submissions.',
        },
      },
      limitedRes
    );
    expect(limitedRes.statusCode).toBe(429);
    expect(limitedRes.headers['retry-after']).toBeDefined();
  });

  it('enforces server-side auth, role, and jurisdiction checks on maintainer routes', async () => {
    const store = createFakeStore();

    const unauthHandler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: false, status: 401, error: 'Missing token' }),
      now: fixedNow,
    });
    const r401 = createMockRes();
    await unauthHandler({ method: 'GET', url: '/api/stormwater-accountability/reviews', headers: {} }, r401);
    expect(r401.statusCode).toBe(401);

    // Even with an admin-sounding email in headers, role='citizen' MUST get 403
    const citizenHandler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: true, actorId: 'user_citizen', role: 'citizen', jurisdiction: '*' }),
      now: fixedNow,
    });
    const r403 = createMockRes();
    await citizenHandler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/review',
        headers: { 'x-user-email': 'admin@gov.in' },
        body: { recordId: 'SW-MH-BMC-007', action: 'approve', reason: 'Spoof attempt', revision: 0 },
      },
      r403
    );
    expect(r403.statusCode).toBe(403);

    // Scoped admin cannot touch another state's record
    const scopedHandler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: true, actorId: 'admin_ka', role: 'admin', jurisdiction: 'Karnataka' }),
      now: fixedNow,
    });
    const rJurisdiction = createMockRes();
    await scopedHandler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/review',
        headers: {},
        body: { recordId: 'SW-MH-BMC-007', action: 'retire', reason: 'Cross-state edit', revision: 0 },
      },
      rJurisdiction
    );
    expect(rJurisdiction.statusCode).toBe(403);
  });

  it('accepts automated classification appeals without PII and lets scoped maintainers resolve them', async () => {
    const store = createFakeStore();
    const handler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: true, actorId: 'admin_global', role: 'admin', jurisdiction: '*' }),
      now: fixedNow,
    });

    const appealRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/corrections',
        headers: { 'x-real-ip': '203.0.113.55' },
        body: {
          submissionKind: 'classification_appeal',
          appealTarget: 'authority_mapping',
          expectedClassification: 'State PWD highway culvert',
          issueType: 'outdated_authority_or_ward',
          note: 'Service road culvert adjacent to highway is maintained by State PWD.',
        },
      },
      appealRes
    );
    expect(appealRes.statusCode).toBe(201);
    expect(appealRes.body.submissionKind).toBe('classification_appeal');

    const resolveRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/correction-decision',
        headers: {},
        body: {
          receiptCode: appealRes.body.receiptCode,
          resolution: 'accepted_updated',
          reason: 'Updated authority guidance note for highway-adjacent drains.',
        },
      },
      resolveRes
    );
    expect(resolveRes.statusCode).toBe(200);
    expect(resolveRes.body.correction.status).toBe('accepted_updated');

    const auditRes = createMockRes();
    await handler({ method: 'GET', url: '/api/stormwater-accountability/audit', headers: {} }, auditRes);
    expect(auditRes.body.entries.some((e) => e.receiptCode === appealRes.body.receiptCode)).toBe(true);
  });

  it('approves with field diffs, records audit entry, detects revision conflict, and filters audit by jurisdiction', async () => {
    const store = createFakeStore();
    const handler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: true, actorId: 'admin_global', role: 'admin', jurisdiction: '*' }),
      now: fixedNow,
    });

    const approveRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/review',
        headers: {},
        body: {
          recordId: 'SW-DL-MCD-008',
          action: 'approve',
          reason: 'Confirmed current portal availability and URL.',
          revision: 0,
          correctedFields: { url: 'https://mcdonline.nic.in/portal' },
        },
      },
      approveRes
    );
    expect(approveRes.statusCode).toBe(200);
    expect(approveRes.body.review.revision).toBe(1);
    expect(approveRes.body.changes.some((c) => c.field === 'url')).toBe(true);

    const conflictRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/stormwater-accountability/review',
        headers: {},
        body: {
          recordId: 'SW-DL-MCD-008',
          action: 'retire',
          reason: 'Stale client revision write attempt.',
          revision: 0,
        },
      },
      conflictRes
    );
    expect(conflictRes.statusCode).toBe(409);

    const auditRes = createMockRes();
    await handler({ method: 'GET', url: '/api/stormwater-accountability/audit', headers: {} }, auditRes);
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.entries).toHaveLength(1);
    expect(auditRes.body.entries[0].reviewerId).toBe('admin_global');
    expect(auditRes.body.entries[0].changes.length).toBeGreaterThanOrEqual(2);

    // Scoped Karnataka admin should not see Delhi MCD audit entries
    const kaHandler = createStormwaterAccountabilityHandler({
      getStore: async () => store,
      verifyActor: async () => ({ ok: true, actorId: 'admin_ka', role: 'admin', jurisdiction: 'Karnataka' }),
      now: fixedNow,
    });
    const kaAuditRes = createMockRes();
    await kaHandler({ method: 'GET', url: '/api/stormwater-accountability/audit', headers: {} }, kaAuditRes);
    expect(kaAuditRes.body.entries).toHaveLength(0);

    const getRes = createMockRes();
    await handler({ method: 'GET', url: '/api/stormwater-accountability', headers: {} }, getRes);
    expect(getRes.body.liveReviewStatus).toBe('connected');
    const updated = getRes.body.records.find((r) => r.id === 'SW-DL-MCD-008');
    expect(updated.verificationStatus).toBe('verified');
    expect(updated.url).toBe('https://mcdonline.nic.in/portal');
    expect(updated.reviewRevision).toBe(1);
  });
});
