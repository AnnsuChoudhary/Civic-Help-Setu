import { describe, it, expect } from 'vitest';
import { createPublicToiletAuditNetworkHandler } from '../api/_lib/handlers/public-toilet-audit-network.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';
import { REQUEST_TYPES, REVIEW_ACTIONS } from '../src/constants/toiletAuditNetwork.js';

function createMemoryFirestore() {
  const collections = new Map();
  const ensureCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };
  const makeRef = (colName, docId) => ({
    id: docId,
    async get() {
      const col = ensureCol(colName);
      return { id: docId, exists: col.has(docId), data: () => col.get(docId) };
    },
    async set(data) {
      ensureCol(colName).set(docId, data);
    },
  });
  return {
    collections,
    collection(name) {
      return {
        doc: (id) => makeRef(name, id),
        async get() {
          const docs = [];
          for (const [id, data] of ensureCol(name).entries()) {
            docs.push({ id, exists: true, data: () => data });
          }
          return {
            forEach(cb) {
              docs.forEach(cb);
            },
          };
        },
      };
    },
    async getAll(...refs) {
      return Promise.all(refs.map((r) => r.get()));
    },
    async runTransaction(fn) {
      return fn({
        get: (ref) => ref.get(),
        set: (ref, data) => ref.set(data),
      });
    },
  };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; },
  };
}

describe('public-toilet-audit-network API handler (#4297 / #4317)', () => {
  it('returns public catalog with overlay status on GET and degrades cleanly when DB unavailable', async () => {
    const db = createMemoryFirestore();
    const handler = createPublicToiletAuditNetworkHandler({ getStore: async () => db });
    const res = makeRes();
    await handler({ method: 'GET', url: '/api/public-toilet-audit-network', headers: {} }, res);
    expect(res.statusCode).toBe(200);
    expect(res.headers['Cache-Control']).toBe('no-store');
    expect(res.body.liveReviewStatus).toBe('connected');
    expect(res.body.records.length).toBe(12);

    const noDb = createPublicToiletAuditNetworkHandler({ getStore: async () => null });
    const degraded = makeRes();
    await noDb({ method: 'GET', url: '/api/public-toilet-audit-network', headers: {} }, degraded);
    expect(degraded.statusCode).toBe(200);
    expect(degraded.body.liveReviewStatus).toBe('unavailable');
    expect(degraded.body.records.length).toBe(12);
  });

  it('validates zero-PII corrections & appeals, rate-limits via trusted Vercel headers, and generates unique receipts', async () => {
    const db = createMemoryFirestore();
    const handler = createPublicToiletAuditNetworkHandler({
      getStore: async () => db,
      rateLimiter: createRateLimiter({ limit: 2, windowMs: 60000 }),
      now: () => new Date('2026-12-27T12:00:00.000Z'),
    });

    // Reject PII -> 400
    const pii = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-vercel-forwarded-for': '10.0.0.99' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'stale_source_url',
        summary: 'Call 9876543210 about the new URL.',
      },
    }, pii);
    expect(pii.statusCode).toBe(400);

    // Reject oversized body -> 413
    const big = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-vercel-forwarded-for': '10.0.0.2' },
      body: 'x'.repeat(20 * 1024),
    }, big);
    expect(big.statusCode).toBe(413);

    // Valid correction #1 -> 201
    const ok1 = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-vercel-forwarded-for': '10.0.0.1' },
      body: {
        requestType: REQUEST_TYPES.CORRECTION,
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'conflicting_official_circular',
        summary: 'Municipal portal notice links to updated sanitation page.',
        referenceUrl: 'https://bbmp.gov.in/',
      },
    }, ok1);
    expect(ok1.statusCode).toBe(201);
    expect(ok1.body.receiptCode).toMatch(/^PTA-COR-[A-F0-9]{4}-[A-F0-9]{4}-[A-F0-9]{4}$/);
    expect(ok1.body.message).toContain('does NOT submit');

    // Valid automated-classification appeal #2 -> 201
    const ok2 = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-vercel-forwarded-for': '10.0.0.1' },
      body: {
        requestType: REQUEST_TYPES.CLASSIFICATION_APPEAL,
        appealTarget: 'freshness_classification',
        reasonCode: 'stale_classification_dispute',
        summary: 'Freshness interval should remain flagged under live_status 7-day policy.',
      },
    }, ok2);
    expect(ok2.statusCode).toBe(201);
    expect(ok2.body.requestType).toBe(REQUEST_TYPES.CLASSIFICATION_APPEAL);

    // 3rd call from same trusted IP -> 429
    const limited = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-vercel-forwarded-for': '10.0.0.1' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'stale_source_url',
        summary: 'Another valid factual correction request.',
      },
    }, limited);
    expect(limited.statusCode).toBe(429);
    expect(limited.headers['Retry-After']).toBeDefined();

    // Missing trusted edge headers do not collide on bucket or receipt ID
    const noHdr1 = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: {},
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'stale_source_url',
        summary: 'First same-millisecond request without trusted header.',
      },
    }, noHdr1);
    const noHdr2 = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: { 'x-forwarded-for': '203.0.113.5' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'incorrect_hours_or_status',
        summary: 'Second same-millisecond request with untrusted header.',
      },
    }, noHdr2);
    expect(noHdr1.statusCode).toBe(201);
    expect(noHdr2.statusCode).toBe(201);
    expect(noHdr2.body.receiptCode).not.toBe(noHdr1.body.receiptCode);
    expect(db.collections.get('publicToiletAuditCorrections').size).toBe(4);

    // DB outage -> 503
    const noDb = createPublicToiletAuditNetworkHandler({ getStore: async () => null });
    const down = makeRes();
    await noDb({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: {},
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'stale_source_url',
        summary: 'Valid correction while Firestore is offline.',
      },
    }, down);
    expect(down.statusCode).toBe(503);
  });

  it('enforces RBAC, strict jurisdiction scoping across /reviews /audit /review /correction-decision, 409 concurrency, and field diffs', async () => {
    const db = createMemoryFirestore();
    const actors = {
      citizenAdminEmail: { ok: true, actorId: 'u_cit', role: 'citizen', jurisdiction: '*', email: 'admin@civic.gov.in' },
      scopedMH: { ok: true, actorId: 'u_mh', role: 'admin', jurisdiction: 'IN-MH-BMC' },
      globalAdmin: { ok: true, actorId: 'u_all', role: 'admin', jurisdiction: '*' },
    };

    const handler = createPublicToiletAuditNetworkHandler({
      getStore: async () => db,
      now: () => new Date('2026-12-27T12:00:00.000Z'),
      verifyActor: async (req) => {
        const key = req.headers?.authorization?.replace('Bearer ', '');
        if (!key || !actors[key]) return { ok: false, status: 401, error: 'Authentication required.' };
        return actors[key];
      },
    });

    // 401 unauthenticated
    const unauth = makeRes();
    await handler({ method: 'GET', url: '/api/public-toilet-audit-network/reviews', headers: {} }, unauth);
    expect(unauth.statusCode).toBe(401);

    // 403 citizen with admin@ email
    const cit = makeRes();
    await handler({
      method: 'GET',
      url: '/api/public-toilet-audit-network/reviews',
      headers: { authorization: 'Bearer citizenAdminEmail' },
    }, cit);
    expect(cit.statusCode).toBe(403);

    // 403 scoped admin reviewing outside jurisdiction
    const cross = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/review',
      headers: { authorization: 'Bearer scopedMH' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        action: REVIEW_ACTIONS.APPROVE,
        reason: 'Cross-jurisdiction attempt.',
        expectedRevision: 1,
      },
    }, cross);
    expect(cross.statusCode).toBe(403);

    // 400 future lastVerifiedDate relative to injected clock
    const futureDate = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/review',
      headers: { authorization: 'Bearer globalAdmin' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        action: REVIEW_ACTIONS.APPROVE,
        reason: 'Future date relative to injected clock.',
        lastVerifiedDate: '2026-12-29',
        expectedRevision: 1,
      },
    }, futureDate);
    expect(futureDate.statusCode).toBe(400);

    // Seed corrections in KA and MH to verify scoping and resolution
    const kaCorr = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: {},
      body: {
        recordId: 'PTA-KA-BBMP-001',
        reasonCode: 'stale_source_url',
        summary: 'KA correction for scoping and resolution verification.',
      },
    }, kaCorr);
    const mhCorr = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/corrections',
      headers: {},
      body: {
        recordId: 'PTA-MH-BMC-001',
        reasonCode: 'stale_source_url',
        summary: 'MH correction for scoping verification.',
      },
    }, mhCorr);

    // Scoped MH admin cannot resolve KA correction -> 403
    const crossCorr = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/correction-decision',
      headers: { authorization: 'Bearer scopedMH' },
      body: {
        receiptCode: kaCorr.body.receiptCode,
        resolution: 'dismissed',
        reason: 'Cross-jurisdiction correction resolution attempt.',
      },
    }, crossCorr);
    expect(crossCorr.statusCode).toBe(403);

    // Global admin corrects & approves KA record linked to kaCorr receipt -> rev 2 + field diffs + resolves kaCorr
    const corrected = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/review',
      headers: { authorization: 'Bearer globalAdmin' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        action: REVIEW_ACTIONS.CORRECT,
        reason: 'Verified active BBMP circular URL and free fee notice.',
        lastVerifiedDate: '2026-12-20',
        correctedUrl: 'https://bbmp.gov.in/',
        correctedFees: 'Free (verified on BBMP board)',
        linkedReceiptCode: kaCorr.body.receiptCode,
        expectedRevision: 1,
      },
    }, corrected);
    expect(corrected.statusCode).toBe(200);
    expect(corrected.body.review.revision).toBe(2);
    expect(corrected.body.auditEntry.reviewerRef).toMatch(/^rev-[a-f0-9]{12}$/);
    expect(corrected.body.auditEntry.changes.some((c) => c.field === 'status' && c.to === 'verified')).toBe(true);
    expect(corrected.body.auditEntry.changes.some((c) => c.field === 'correctedFees')).toBe(true);

    // Verify public GET reflects correctedFees & verified status
    const afterGet = makeRes();
    await handler({ method: 'GET', url: '/api/public-toilet-audit-network', headers: {} }, afterGet);
    const updatedKa = afterGet.body.records.find((r) => r.id === 'PTA-KA-BBMP-001');
    expect(updatedKa.fees).toBe('Free (verified on BBMP board)');

    // 409 optimistic concurrency conflict on stale expectedRevision
    const conflict = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/review',
      headers: { authorization: 'Bearer globalAdmin' },
      body: {
        recordId: 'PTA-KA-BBMP-001',
        action: REVIEW_ACTIONS.MARK_NEEDS_CORRECTION,
        reason: 'Stale client revision attempt.',
        expectedRevision: 1,
      },
    }, conflict);
    expect(conflict.statusCode).toBe(409);

    // Scoped MH admin resolves MH correction -> 200
    const mhResolved = makeRes();
    await handler({
      method: 'POST',
      url: '/api/public-toilet-audit-network/correction-decision',
      headers: { authorization: 'Bearer scopedMH' },
      body: {
        receiptCode: mhCorr.body.receiptCode,
        resolution: 'escalated',
        reason: 'Awaiting BMC ward confirmation of sewer work completion.',
      },
    }, mhResolved);
    expect(mhResolved.statusCode).toBe(200);
    expect(mhResolved.body.correction.status).toBe('escalated');

    // Scoped MH admin MUST only see MH records, MH corrections, and MH audit entries (zero KA leakage!)
    const mhReviews = makeRes();
    await handler({
      method: 'GET',
      url: '/api/public-toilet-audit-network/reviews',
      headers: { authorization: 'Bearer scopedMH' },
    }, mhReviews);
    expect(mhReviews.statusCode).toBe(200);
    expect(mhReviews.body.records.every((r) => r.jurisdictionCode === 'IN-MH-BMC')).toBe(true);
    expect(mhReviews.body.pendingCorrections).toHaveLength(0);

    const mhAudit = makeRes();
    await handler({
      method: 'GET',
      url: '/api/public-toilet-audit-network/audit',
      headers: { authorization: 'Bearer scopedMH' },
    }, mhAudit);
    expect(mhAudit.statusCode).toBe(200);
    expect(mhAudit.body.entries.every((e) => e.recordId === 'PTA-MH-BMC-001')).toBe(true);

    // Global admin sees both KA and MH audit entries
    const globalAudit = makeRes();
    await handler({
      method: 'GET',
      url: '/api/public-toilet-audit-network/audit',
      headers: { authorization: 'Bearer globalAdmin' },
    }, globalAudit);
    expect(globalAudit.statusCode).toBe(200);
    expect(globalAudit.body.entries).toHaveLength(2);

    // 405 & 404
    const badMethod = makeRes();
    await handler({ method: 'DELETE', url: '/api/public-toilet-audit-network', headers: {} }, badMethod);
    expect(badMethod.statusCode).toBe(405);
    expect(badMethod.headers.Allow).toBe('GET, POST');

    const notFound = makeRes();
    await handler({ method: 'GET', url: '/api/public-toilet-audit-network/unknown', headers: {} }, notFound);
    expect(notFound.statusCode).toBe(404);
  });
});
