import { describe, it, expect, beforeEach } from 'vitest';
import {
  createWaterTankerReportsHandler,
  validateWaterTankerReportPayload,
  validateEvidenceMetadata,
  generateWaterTankerSeal,
  WATER_TANKER_REPORT_QUEUE,
} from '../api/_lib/handlers/water-tanker-reports.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';

const makeRes = () => {
  const out = { statusCode: 0, body: null, headers: {} };
  return {
    out,
    res: {
      setHeader: (k, v) => {
        out.headers[k] = v;
      },
      status: (code) => {
        out.statusCode = code;
        return {
          json: (data) => {
            out.body = data;
          },
        };
      },
    },
  };
};

describe('api/water-tanker-reports (#724, #4311)', () => {
  beforeEach(() => {
    WATER_TANKER_REPORT_QUEUE.length = 0;
  });

  const validPayload = {
    authorityId: 'bengaluru-bwssb-south',
    ward: 'Ward 176 - BTM Layout',
    reportType: 'missed_delivery',
    incidentDate: '2026-03-05',
    details: 'Scheduled morning tanker did not arrive in Ward 176 according to posted timetable.',
    officialSourceUrl: 'https://bwssb.karnataka.gov.in/tariff-notification',
  };

  it('validates a compliant citizen observation payload', () => {
    expect(validateWaterTankerReportPayload(validPayload)).toEqual([]);
  });

  it('rejects missing required fields', () => {
    const errors = validateWaterTankerReportPayload({});
    expect(errors.some((e) => e.includes('authorityId'))).toBe(true);
    expect(errors.some((e) => e.includes('ward'))).toBe(true);
    expect(errors.some((e) => e.includes('details'))).toBe(true);
  });

  it('strictly rejects personal data and credentials (Aadhaar, PAN, phone, email, exact address, OTP)', () => {
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Resident Aadhaar: 1234 5678 9012 denied supply.' }).some((e) => e.includes('Aadhaar'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Tax ID: ABCDE1234F overbilled.' }).some((e) => e.includes('PAN'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Call citizen at 9876543210 for verification.' }).some((e) => e.includes('phone'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Email me at resident@example.org about issue.' }).some((e) => e.includes('email'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Supply delivered to Flat No 102 instead of public tank.' }).some((e) => e.includes('flat/door'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Driver asked for password=secret123 during booking.' }).some((e) => e.includes('credentials'))).toBe(true);
    expect(validateWaterTankerReportPayload({ ...validPayload, details: 'Caller asked for OTP before arrival.' }).some((e) => e.includes('credentials'))).toBe(true);
  });

  it('supports #3838 notice correction, stale link, and conflict report types with noticeId and revision', async () => {
    const handler = createWaterTankerReportsHandler({ queue: [] });
    const { res, out } = makeRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-vercel-forwarded-for': '203.0.113.44' },
        body: {
          ...validPayload,
          reportType: 'outage_notice_correction',
          noticeId: 'djb-karolbagh-outage-2026-v2',
          revision: 2,
        },
      },
      res
    );
    expect(out.statusCode).toBe(201);
    expect(out.body.classification).toBe('reported_observation');
  });

  it('validates optional evidence metadata safely', () => {
    expect(validateEvidenceMetadata({ mimeType: 'image/jpeg', sizeBytes: 12000, metadataStripped: true })).toEqual([]);
    expect(validateEvidenceMetadata({ mimeType: 'image/svg+xml', sizeBytes: 500, metadataStripped: true }).length).toBeGreaterThan(0);
    expect(validateEvidenceMetadata({ mimeType: 'image/png', sizeBytes: 99999999, metadataStripped: true }).length).toBeGreaterThan(0);
    expect(validateEvidenceMetadata({ mimeType: 'image/png', sizeBytes: 500, metadataStripped: false }).length).toBeGreaterThan(0);
  });

  it('rejects insecure http URLs for official source verification', () => {
    const errors = validateWaterTankerReportPayload({ ...validPayload, officialSourceUrl: 'http://unsecured-site.org/tariff' });
    expect(errors.some((e) => e.includes('https://'))).toBe(true);
  });

  it('generates deterministic verification reference seal', () => {
    const timestamp = '2026-11-14T10:00:00.000Z';
    const seal1 = generateWaterTankerSeal('delhi-djb-central', timestamp);
    const seal2 = generateWaterTankerSeal('delhi-djb-central', timestamp);
    expect(seal1).toBe(seal2);
    expect(seal1).toMatch(/^WT-REP-[0-9A-F]{4}-[0-9A-F]{4}$/);
  });

  it('handles POST and returns neutral non-submission confirmation', async () => {
    const handler = createWaterTankerReportsHandler({ queue: [] });
    const { res, out } = makeRes();
    await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '203.0.113.10' }, body: validPayload }, res);

    expect(out.statusCode).toBe(201);
    expect(out.body.success).toBe(true);
    expect(out.body.officialComplaintSubmitted).toBe(false);
    expect(out.body.classification).toBe('reported_observation');
    expect(out.body.message).toContain('does NOT submit');
    expect(out.body.seal).toMatch(/^WT-REP-/);
  });

  it('enforces rate limiting (429) on public POST endpoint', async () => {
    const handler = createWaterTankerReportsHandler({
      queue: [],
      rateLimiter: createRateLimiter({ limit: 1, windowMs: 60_000 }),
    });
    const r1 = makeRes();
    await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '203.0.113.20' }, body: validPayload }, r1.res);
    expect(r1.out.statusCode).toBe(201);

    const r2 = makeRes();
    await handler({ method: 'POST', headers: { 'x-vercel-forwarded-for': '203.0.113.20' }, body: validPayload }, r2.res);
    expect(r2.out.statusCode).toBe(429);
    expect(r2.out.headers['Retry-After']).toBeDefined();
  });

  it('returns privacy-safe aggregate counts on public GET without exposing details', async () => {
    const queue = [
      { id: 'rep_1', authorityId: 'delhi-djb-central', ward: 'Ward 78', reportType: 'missed_delivery', details: 'Secret observation text', status: 'pending_review' },
    ];
    const handler = createWaterTankerReportsHandler({ queue });
    const { res, out } = makeRes();
    await handler({ method: 'GET', url: '/api/water-tanker-reports', headers: {} }, res);

    expect(out.statusCode).toBe(200);
    expect(out.body.pendingCount).toBe(1);
    expect(out.body.aggregates[0].countDisplay).toBe('fewer than 5');
    expect(JSON.stringify(out.body)).not.toContain('Secret observation text');
  });

  it('enforces server-side admin RBAC on GET ?view=queue and PATCH', async () => {
    const queue = [
      { id: 'rep_1', authorityId: 'delhi-djb-central', ward: 'Ward 78', reportType: 'missed_delivery', details: 'Observed delay.', status: 'pending_review', auditTrail: [] },
    ];

    // Unauthenticated -> 401
    const unauthHandler = createWaterTankerReportsHandler({
      queue,
      verifyActor: async () => ({ ok: false, status: 401, error: 'Auth required' }),
    });
    const rUnauth = makeRes();
    await unauthHandler({ method: 'GET', url: '/api/water-tanker-reports?view=queue', headers: {} }, rUnauth.res);
    expect(rUnauth.out.statusCode).toBe(401);

    // Citizen -> 403
    const citizenHandler = createWaterTankerReportsHandler({
      queue,
      verifyActor: async () => ({ ok: true, actorId: 'u_citizen', role: 'citizen' }),
    });
    const rCitizen = makeRes();
    await citizenHandler({ method: 'PATCH', headers: {}, body: { id: 'rep_1', status: 'approved', reason: 'Trying to approve' } }, rCitizen.res);
    expect(rCitizen.out.statusCode).toBe(403);

    // Admin -> 200 with immutable audit trail
    const adminHandler = createWaterTankerReportsHandler({
      queue,
      verifyActor: async () => ({ ok: true, actorId: 'u_admin_9', role: 'admin' }),
    });
    const rQueue = makeRes();
    await adminHandler({ method: 'GET', url: '/api/water-tanker-reports?view=queue', headers: {} }, rQueue.res);
    expect(rQueue.out.statusCode).toBe(200);
    expect(rQueue.out.body.items.length).toBe(1);

    const rPatch = makeRes();
    await adminHandler({ method: 'PATCH', headers: {}, body: { id: 'rep_1', status: 'needs_correction', reason: 'Source circular date mismatch' } }, rPatch.res);
    expect(rPatch.out.statusCode).toBe(200);
    expect(rPatch.out.body.item.status).toBe('needs_correction');
    expect(rPatch.out.body.auditEntry.reviewerId).toBe('u_admin_9');
  });

  it('rejects unsupported HTTP methods with 405', async () => {
    const handler = createWaterTankerReportsHandler({ queue: [] });
    const { res, out } = makeRes();
    await handler({ method: 'DELETE', headers: {} }, res);
    expect(out.statusCode).toBe(405);
    expect(out.body.error).toContain('Method Not Allowed');
  });
});
