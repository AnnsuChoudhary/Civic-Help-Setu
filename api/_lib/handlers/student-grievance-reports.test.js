import { describe, expect, it } from 'vitest';
import { createStudentGrievanceReportsHandler } from './student-grievance-reports.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('api/student-grievance-reports (#3834)', () => {
  it('suppresses public aggregate counts below 5 and displays >= 5 counts without exposing raw entries', async () => {
    const queue = [];
    for (let i = 0; i < 5; i += 1) {
      queue.push({
        id: `UGR-MH-${i}`,
        authorityId: 'maharashtra-hed-ombudsperson',
        jurisdictionLabel: 'Maharashtra',
        schemeYear: '2026-27',
        category: 'ombudsperson_not_appointed_or_stale',
        status: 'pending_review',
      });
    }
    queue.push({
      id: 'UGR-DL-1',
      authorityId: 'delhi-dhe-pgms-grievance',
      jurisdictionLabel: 'Delhi',
      schemeYear: '2026-27',
      category: 'stale_or_broken_link',
      status: 'pending_review',
    });

    const handler = createStudentGrievanceReportsHandler({ queue });
    const res = createMockRes();
    await handler({ method: 'GET', headers: {}, url: '/api/student-grievance-reports' }, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.officialRecordsModified).toBe(false);
    const mh = res.body.aggregates.find((a) => a.jurisdictionLabel === 'Maharashtra');
    const dl = res.body.aggregates.find((a) => a.jurisdictionLabel === 'Delhi');
    expect(mh.count).toBe(5);
    expect(dl.count).toBeNull();
    expect(dl.displayCount).toBe('Suppressed (<5)');
  });

  it('validates reports, blocks OTPs/roll numbers/legal-advice prompts, prevents duplicates (409), and enforces rate limits (429)', async () => {
    const queue = [];
    const handler = createStudentGrievanceReportsHandler({
      queue,
      rateLimiter: {
        count: 0,
        take() {
          this.count += 1;
          return this.count <= 4 ? { allowed: true } : { allowed: false, retryAfterSeconds: 45 };
        },
      },
    });

    // Rejects missing consent / sensitive input
    const badRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.10' },
        body: {
          consent: true,
          authorityId: 'ugc-sgrc-ombudsperson-2023',
          category: 'sgrc_not_constituted_or_missing',
          jurisdictionLabel: 'Delhi',
          schemeYear: '2026-27',
          details: 'My Roll No: 2026CS0012 and OTP 123456 failed on SGRC.',
        },
      },
      badRes
    );
    expect(badRes.statusCode).toBe(400);

    // Rejects outcome-guarantee prompt
    const legalRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '203.0.113.10' },
        body: {
          consent: true,
          authorityId: 'ugc-sgrc-ombudsperson-2023',
          category: 'fee_refund_or_certificate_rule_discrepancy',
          jurisdictionLabel: 'Delhi',
          schemeYear: '2026-27',
          details: 'Please guarantee fee refund and force ombudsperson to rule in my favour.',
        },
      },
      legalRes
    );
    expect(legalRes.statusCode).toBe(400);

    // Valid submission
    const okPayload = {
      consent: true,
      authorityId: 'ugc-sgrc-ombudsperson-2023',
      serviceId: 'sgrc-first-tier-filing',
      category: 'sgrc_not_constituted_or_missing',
      jurisdictionLabel: 'Maharashtra',
      schemeYear: '2026-27',
      observedIssueDate: '2026-12-18',
      officialSourceUrl: 'https://www.ugc.gov.in/',
      details: 'Affiliated public college website omits active SGRC chairperson notice.',
    };
    const okRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' }, body: okPayload },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
    expect(okRes.body.officialRecordsUnchanged).toBe(true);

    // Duplicate 409
    const dupRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' }, body: okPayload },
      dupRes
    );
    expect(dupRes.statusCode).toBe(409);

    // Rate limit 429
    const limitRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '203.0.113.10' }, body: okPayload },
      limitRes
    );
    expect(limitRes.statusCode).toBe(429);
  });

  it('requires admin role for queue inspection and PATCH decisions, maintaining auditable correction history', async () => {
    const queue = [];
    const correctionHistory = [];
    let currentRole = 'citizen';
    let authed = false;

    const handler = createStudentGrievanceReportsHandler({
      queue,
      correctionHistory,
      verifyActor: async () =>
        authed
          ? { ok: true, actorId: 'admin_u1', role: currentRole }
          : { ok: false, status: 401, error: 'Authentication required' },
      now: () => new Date('2026-12-23T10:00:00Z'),
    });

    const postRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: {
          consent: true,
          authorityId: 'ugc-esamadhaan-regulator',
          category: 'stale_or_broken_link',
          jurisdictionLabel: 'Bihar',
          schemeYear: '2026-27',
          details: 'State university Ombudsperson directory PDF returns 404 on official portal.',
        },
      },
      postRes
    );
    const reportId = postRes.body.reportId;

    // Unauthenticated queue read -> 401
    const unauthQueue = createMockRes();
    await handler(
      { method: 'GET', headers: {}, url: '/api/student-grievance-reports?view=queue' },
      unauthQueue
    );
    expect(unauthQueue.statusCode).toBe(401);

    // Non-admin -> 403
    authed = true;
    const citizenQueue = createMockRes();
    await handler(
      { method: 'GET', headers: {}, url: '/api/student-grievance-reports?view=queue' },
      citizenQueue
    );
    expect(citizenQueue.statusCode).toBe(403);

    // Admin -> 200 & PATCH decision -> 200
    currentRole = 'admin';
    const adminQueue = createMockRes();
    await handler(
      { method: 'GET', headers: {}, url: '/api/student-grievance-reports?view=queue' },
      adminQueue
    );
    expect(adminQueue.statusCode).toBe(200);
    expect(adminQueue.body.items).toHaveLength(1);

    const patchRes = createMockRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: {
          id: reportId,
          status: 'approved',
          reason: 'Verified broken directory URL; scheduled circular update.',
        },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.officialRecordsUnchanged).toBe(true);
    expect(patchRes.body.item.status).toBe('approved');
    expect(patchRes.body.item.auditTrail).toHaveLength(2);
    expect(correctionHistory).toHaveLength(1);

    // Prevent re-deciding already approved entry
    const rePatchRes = createMockRes();
    await handler(
      {
        method: 'PATCH',
        headers: {},
        body: {
          id: reportId,
          status: 'rejected',
          reason: 'Attempted overwrite after approval.',
        },
      },
      rePatchRes
    );
    expect(rePatchRes.statusCode).toBe(409);
  });
});
