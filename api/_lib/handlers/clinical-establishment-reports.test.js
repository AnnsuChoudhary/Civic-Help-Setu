import { describe, expect, it } from 'vitest';
import { createClinicalEstablishmentReportsHandler } from './clinical-establishment-reports.js';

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
  authorityId: 'up-lucknow-dra',
  facilityRecordId: 'up-lck-hospital-v2',
  revision: 2,
  jurisdictionLabel: 'Lucknow, Uttar Pradesh',
  schemeYear: '2026-27',
  category: 'missing_tariff_or_certificate_display',
  observedIssueDate: '2026-12-20',
  officialSourceUrl: 'https://lucknow.nic.in/',
  details: 'Standardized room and ICU tariff chart was missing in reception display.',
  consent: true,
};

describe('api/_lib/handlers/clinical-establishment-reports (#3836)', () => {
  it('validates payloads, rejects PII/OTPs/clinical quality prompts/non-official URLs, and suppresses duplicates', async () => {
    const queue = [];
    const correctionHistory = [];
    const handler = createClinicalEstablishmentReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () => ({ ok: true, actorId: 'admin_1', role: 'admin' }),
    });

    const invalidCases = [
      { ...VALID_REPORT, consent: false },
      { ...VALID_REPORT, authorityId: 'unknown-authority' },
      { ...VALID_REPORT, facilityRecordId: 'fabricated-facility' },
      { ...VALID_REPORT, officialSourceUrl: 'http://lucknow.nic.in/' },
      { ...VALID_REPORT, observedIssueDate: '2025-02-29' },
      { ...VALID_REPORT, details: 'short' },
      { ...VALID_REPORT, details: 'Reception asked for OTP 123456 for verification' },
      { ...VALID_REPORT, details: 'Aadhaar 1234 5678 9012 on intake sheet' },
      { ...VALID_REPORT, details: 'Patient diagnosis cardiac case sheet no 42' },
      { ...VALID_REPORT, details: 'Which is the best hospital for surgery?' },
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
    const handler = createClinicalEstablishmentReportsHandler({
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
          body: { ...VALID_REPORT, details: `Missing bilingual rate board observation #${i + 1}.` },
        },
        r
      );
      expect(r.code).toBe(201);
    }

    const getUnder = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/clinical-establishment-reports' }, getUnder);
    expect(getUnder.code).toBe(200);
    expect(getUnder.body.totalReports).toBeNull();
    expect(getUnder.body.aggregates[0].suppressed).toBe(true);
    expect(JSON.stringify(getUnder.body)).not.toContain('Missing bilingual rate board');

    const fifth = createRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: { ...VALID_REPORT, details: 'Missing bilingual rate board observation #5.' },
      },
      fifth
    );
    expect(fifth.code).toBe(201);

    const getAtThreshold = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/clinical-establishment-reports' }, getAtThreshold);
    expect(getAtThreshold.code).toBe(200);
    expect(getAtThreshold.body.totalReports).toBe(5);
    expect(getAtThreshold.body.aggregates[0].count).toBe(5);
  });

  it('enforces Clerk admin RBAC for queue inspection and immutable moderation decisions', async () => {
    const queue = [];
    const correctionHistory = [];
    let currentRole = 'citizen';
    let isAuthenticated = false;

    const handler = createClinicalEstablishmentReportsHandler({
      queue,
      correctionHistory,
      rateLimiter: { take: () => ({ allowed: true }) },
      verifyActor: async () =>
        isAuthenticated
          ? { ok: true, actorId: 'clerk_admin_9', role: currentRole }
          : { ok: false, status: 401, error: 'Authentication required' },
    });

    const postRes = createRes();
    await handler({ method: 'POST', headers: {}, body: VALID_REPORT }, postRes);
    const id = postRes.body.reportId;

    const unauthQueue = createRes();
    await handler(
      { method: 'GET', headers: {}, url: '/api/clinical-establishment-reports?view=queue' },
      unauthQueue
    );
    expect(unauthQueue.code).toBe(401);

    isAuthenticated = true;
    const citizenPatch = createRes();
    await handler(
      { method: 'PATCH', headers: {}, body: { id, status: 'approved', reason: 'Verified with CMO register.' } },
      citizenPatch
    );
    expect(citizenPatch.code).toBe(403);

    currentRole = 'admin';
    const adminQueue = createRes();
    await handler(
      { method: 'GET', headers: {}, url: '/api/clinical-establishment-reports?view=queue' },
      adminQueue
    );
    expect(adminQueue.code).toBe(200);
    expect(adminQueue.body.pendingCount).toBe(1);

    const approveRes = createRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: { id, status: 'approved', reason: 'Verified against Lucknow DRA register.' },
      },
      approveRes
    );
    expect(approveRes.code).toBe(200);
    expect(approveRes.body.item.status).toBe('approved');
    expect(approveRes.body.item.auditTrail).toHaveLength(2);
    expect(approveRes.body.officialRecordsUnchanged).toBe(true);
    expect(correctionHistory).toHaveLength(1);

    // Finalized record cannot be re-decided
    const reApprove = createRes();
    await handler(
      { method: 'PATCH', headers: {}, body: { id, status: 'rejected', reason: 'Trying to overwrite.' } },
      reApprove
    );
    expect(reApprove.code).toBe(409);
  });

  it('enforces rate limiting and rejects unsupported HTTP methods', async () => {
    const handler = createClinicalEstablishmentReportsHandler({
      queue: [],
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: false }) },
    });
    const res = createRes();
    await handler({ method: 'GET', headers: {}, url: '/api/clinical-establishment-reports' }, res);
    expect(res.code).toBe(429);

    const delHandler = createClinicalEstablishmentReportsHandler({
      queue: [],
      correctionHistory: [],
      rateLimiter: { take: () => ({ allowed: true }) },
    });
    const delRes = createRes();
    await delHandler({ method: 'DELETE', headers: {} }, delRes);
    expect(delRes.code).toBe(405);
  });
});
