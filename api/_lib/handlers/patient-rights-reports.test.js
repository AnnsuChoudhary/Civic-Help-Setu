import { describe, expect, it } from 'vitest';
import { createPatientRightsReportsHandler } from './patient-rights-reports.js';
import { createApiDispatcher } from '../../[...path].js';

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
  authorityId: 'up-dgmh-lucknow-dra',
  serviceId: 'svc-lucknow-grievance-route-2026',
  jurisdictionLabel: 'Lucknow, Uttar Pradesh',
  schemeYear: '2026-27',
  category: 'mrd_request_channel_missing',
  observedIssueDate: '2026-12-20',
  officialSourceUrl: 'https://lucknow.nic.in/',
  details: 'Hospital MRD reception board did not list room number or copying fee schedule.',
  consent: true,
};

describe('api/_lib/handlers/patient-rights-reports (#3835)', () => {
  it('validates payloads, rejects OTPs/PII/UHID/clinical prompts/non-official URLs, and blocks duplicates', async () => {
    const queue = [];
    const correctionHistory = [];
    const handler = createPatientRightsReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => ({ ok: true, actorId: 'admin_1', role: 'admin' }),
    });

    const invalidCases = [
      { ...VALID_REPORT, consent: false },
      { ...VALID_REPORT, authorityId: 'unknown-authority' },
      { ...VALID_REPORT, serviceId: 'fabricated-service' },
      { ...VALID_REPORT, officialSourceUrl: 'http://lucknow.nic.in/' },
      { ...VALID_REPORT, officialSourceUrl: 'https://hospital.example.com/' },
      { ...VALID_REPORT, observedIssueDate: '2025-02-29' },
      { ...VALID_REPORT, details: 'short' },
      { ...VALID_REPORT, details: 'Desk asked for OTP 123456 for discharge copy' },
      { ...VALID_REPORT, details: 'Aadhaar 1234 5678 9012 written on form' },
      { ...VALID_REPORT, details: 'Patient UHID 112233 case sheet no 9' },
      { ...VALID_REPORT, details: 'Am I fit for discharge today?' },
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
    expect(okRes.headers['cache-control']).toBe('private, no-store');

    const dupRes = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, dupRes);
    expect(dupRes.code).toBe(409);
  });

  it('suppresses public aggregate counts below 5 and reveals >= 5 without exposing raw text', async () => {
    const queue = [];
    const handler = createPatientRightsReportsHandler({
      queue,
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => ({ ok: false, status: 401, error: 'Auth required' }),
    });

    for (let i = 0; i < 4; i += 1) {
      const r = createRes();
      await handler(
        {
          method: 'POST',
          headers: {},
          body: { ...VALID_REPORT, details: `MRD room signage missing observation #${i + 1}.` },
        },
        r
      );
      expect(r.code).toBe(201);
    }

    const getUnder = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports' }, getUnder);
    expect(getUnder.code).toBe(200);
    expect(getUnder.body.totalReports).toBeNull();
    expect(getUnder.body.aggregates[0].suppressed).toBe(true);
    expect(JSON.stringify(getUnder.body)).not.toContain('MRD room signage');

    const fifth = createRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: { ...VALID_REPORT, details: 'MRD room signage missing observation #5.' },
      },
      fifth
    );
    expect(fifth.code).toBe(201);

    const getAtThreshold = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports' }, getAtThreshold);
    expect(getAtThreshold.code).toBe(200);
    expect(getAtThreshold.body.totalReports).toBe(5);
    expect(getAtThreshold.body.aggregates[0].count).toBe(5);
  });

  it('enforces Clerk admin RBAC for queue inspection and immutable moderation decisions', async () => {
    const queue = [];
    const correctionHistory = [];
    let currentRole = 'citizen';
    let isAuthenticated = false;

    const handler = createPatientRightsReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () =>
        isAuthenticated
          ? { ok: true, actorId: 'user_mod_1', role: currentRole }
          : { ok: false, status: 401, error: 'Authentication required' },
    });

    const postRes = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, postRes);
    expect(postRes.code).toBe(201);
    const id = postRes.body.reportId;

    const unauthQueue = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports?view=queue' }, unauthQueue);
    expect(unauthQueue.code).toBe(401);

    isAuthenticated = true;
    const citizenQueue = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports?view=queue' }, citizenQueue);
    expect(citizenQueue.code).toBe(403);

    currentRole = 'admin';
    const adminQueue = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports?view=queue' }, adminQueue);
    expect(adminQueue.code).toBe(200);
    expect(adminQueue.body.items).toHaveLength(1);

    const approveRes = createRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: { id, status: 'approved', reason: 'Verified against Lucknow CMO portal.' },
      },
      approveRes
    );
    expect(approveRes.code).toBe(200);
    expect(approveRes.body.item.status).toBe('approved');
    expect(approveRes.body.item.auditTrail).toHaveLength(2);
    expect(approveRes.body.officialRecordsUnchanged).toBe(true);
    expect(correctionHistory).toHaveLength(1);

    const reDecide = createRes();
    await handler(
      { method: 'PATCH', headers: {}, body: { id, status: 'rejected', reason: 'Trying to overwrite.' } },
      reDecide
    );
    expect(reDecide.code).toBe(409);
  });

  it('enforces rate limiting and rejects unsupported HTTP methods', async () => {
    const handler = createPatientRightsReportsHandler({
      queue: [],
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: false, retryAfterSeconds: 60 }) },
    });
    const res = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/patient-rights-reports' }, res);
    expect(res.code).toBe(429);

    const delHandler = createPatientRightsReportsHandler({
      queue: [],
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: true }) },
    });
    const delRes = createRes();
    await delHandler({ method: 'DELETE', headers: {} }, delRes);
    expect(delRes.code).toBe(405);
  });

  it('is registered in api/[...path].js dispatcher under /api/patient-rights-reports', async () => {
    const apiRouter = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    const res = createRes();
    await apiRouter(
      {
        method: 'GET',
        headers: {},
        url: '/api/patient-rights-reports',
        query: { path: ['patient-rights-reports'] },
      },
      res
    );
    expect(res.code).toBe(200);
    expect(res.body.suppressionThreshold).toBe(5);
    expect(res.body.officialVsReportedNotice).toBeTruthy();
  });
});
