import { describe, expect, it } from 'vitest';
import { createMedicinePriceReportsHandler } from './medicine-price-reports.js';

function createRes() {
  const headers = {};
  return {
    code: 200,
    headers,
    body: null,
    setHeader(k, v) {
      headers[String(k).toLowerCase()] = v;
    },
    status(c) {
      this.code = c;
      return this;
    },
    json(data) {
      this.body = data;
      return this;
    },
    end() {
      return this;
    },
  };
}

const VALID_REPORT = {
  authorityId: 'nppa-central-dpco',
  notificationId: 'nppa-atorvastatin-10mg-v2',
  revision: 2,
  jurisdictionLabel: 'National',
  schemeYear: '2026-27',
  category: 'overcharge_above_mrp',
  observedIssueDate: '2026-12-20',
  officialSourceUrl: 'https://nppaipdms.gov.in/',
  details: 'Retailer charged extra GST on top of printed MRP on a 10-tablet strip.',
  consent: true,
};

describe('api/_lib/handlers/medicine-price-reports (#3837)', () => {
  it('validates payloads, rejects PII/OTPs/clinical advice/non-official URLs, and suppresses duplicates', async () => {
    const queue = [];
    const correctionHistory = [];
    const handler = createMedicinePriceReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => ({ ok: true, actorId: 'admin_1', role: 'admin' }),
    });

    const invalidCases = [
      { ...VALID_REPORT, consent: false },
      { ...VALID_REPORT, authorityId: 'unknown-authority' },
      { ...VALID_REPORT, notificationId: 'fabricated-note' },
      { ...VALID_REPORT, officialSourceUrl: 'http://nppa.gov.in/' },
      { ...VALID_REPORT, observedIssueDate: '2025-02-29' },
      { ...VALID_REPORT, details: 'short' },
      { ...VALID_REPORT, details: 'My OTP is 123456 for verification' },
      { ...VALID_REPORT, details: 'Aadhaar 1234 5678 9012 on prescription' },
      { ...VALID_REPORT, details: 'Which alternative brand should I take instead?' },
    ];

    for (const payload of invalidCases) {
      const res = createRes();
      await handler({ method: 'POST', headers: {}, body: payload }, res);
      expect(res.code).toBe(400);
    }

    const okRes = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, okRes);
    expect(okRes.code).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
    expect(okRes.body.officialRecordsUnchanged).toBe(true);

    // Identical duplicate report suppressed with 409
    const dupRes = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, dupRes);
    expect(dupRes.code).toBe(409);
  });

  it('suppresses public aggregate counts below 5 and reveals >= 5 without exposing raw text', async () => {
    const queue = [];
    const handler = createMedicinePriceReportsHandler({
      queue,
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => ({ ok: false, status: 401, error: 'Auth required' }),
    });

    for (let i = 0; i < 4; i += 1) {
      const res = createRes();
      await handler(
        {
          method: 'POST',
          headers: {},
          body: { ...VALID_REPORT, details: `Observed mismatch report #${i + 1} for audit check` },
        },
        res
      );
      expect(res.code).toBe(201);
    }

    const pub4 = createRes();
    await handler({ method: 'GET', url: '/api/medicine-price-reports', headers: {} }, pub4);
    expect(pub4.code).toBe(200);
    expect(pub4.body.aggregates[0].suppressed).toBe(true);
    expect(pub4.body.aggregates[0].countDisplay).toBe('fewer than 5');
    expect(JSON.stringify(pub4.body)).not.toContain('Observed mismatch report');

    const fifth = createRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: { ...VALID_REPORT, details: 'Observed mismatch report #5 for audit check' },
      },
      fifth
    );
    expect(fifth.code).toBe(201);

    const pub5 = createRes();
    await handler({ method: 'GET', url: '/api/medicine-price-reports', headers: {} }, pub5);
    expect(pub5.body.aggregates[0].suppressed).toBe(false);
    expect(pub5.body.aggregates[0].countDisplay).toBe('5');
  });

  it('enforces Clerk admin RBAC on verification queue and records immutable audit history', async () => {
    const queue = [];
    const correctionHistory = [];
    let currentActor = { ok: false, status: 401, error: 'Missing token' };
    const handler = createMedicinePriceReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => currentActor,
    });

    const createResponse = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, createResponse);
    const reportId = createResponse.body.reportId;

    // Unauthenticated -> 401
    const unauthQueue = createRes();
    await handler({ method: 'GET', url: '/api/medicine-price-reports?view=queue', headers: {} }, unauthQueue);
    expect(unauthQueue.code).toBe(401);

    // Citizen role -> 403
    currentActor = { ok: true, actorId: 'citizen_1', role: 'citizen' };
    const citizenPatch = createRes();
    await handler(
      { method: 'PATCH', headers: {}, body: { id: reportId, status: 'approved', reason: 'Attempt' } },
      citizenPatch
    );
    expect(citizenPatch.code).toBe(403);

    // Admin role -> 200 and locks finalized decision against overwrite (409)
    currentActor = { ok: true, actorId: 'admin_1', role: 'admin' };
    const adminQueue = createRes();
    await handler({ method: 'GET', url: '/api/medicine-price-reports?view=queue', headers: {} }, adminQueue);
    expect(adminQueue.code).toBe(200);
    expect(adminQueue.body.items).toHaveLength(1);

    const adminPatch = createRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: { id: reportId, status: 'approved', reason: 'Confirmed against S.O. 1618(E).' },
      },
      adminPatch
    );
    expect(adminPatch.code).toBe(200);
    expect(adminPatch.body.auditEntry.reviewerId).toBe('admin_1');
    expect(correctionHistory).toHaveLength(1);

    const repeatPatch = createRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: { id: reportId, status: 'rejected', reason: 'Trying to overwrite finalized entry.' },
      },
      repeatPatch
    );
    expect(repeatPatch.code).toBe(409);

    const badMethod = createRes();
    await handler({ method: 'DELETE', headers: {} }, badMethod);
    expect(badMethod.code).toBe(405);
  });

  it('registers /api/medicine-price-reports in the shared Vercel API dispatcher', async () => {
    const { createApiDispatcher } = await import('../../[...path].js');
    const dispatch = createApiDispatcher({
      gatewayMiddleware: null,
      backpressureMiddleware: null,
      meshLayer: { executeRoute: (req, res, _, run) => run(req, res) },
      idempotencyLayer: { execute: (req, res, _, run) => run() },
    });
    const res = createRes();
    await dispatch(
      {
        method: 'POST',
        url: '/api/medicine-price-reports',
        headers: {},
        body: { ...VALID_REPORT, details: 'OTP 123456 should be blocked' },
      },
      res
    );
    expect(res.code).toBe(400);
  });
});
