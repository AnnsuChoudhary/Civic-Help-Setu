import { describe, expect, it } from 'vitest';
import { createExamAccommodationPlannerHandler } from '../api/_lib/handlers/exam-accommodation-planner.js';

function createMockDb(initialDocs = {}) {
  const docs = new Map(Object.entries(initialDocs));
  let seq = 1;
  return {
    collection() {
      return {
        where(_field, _op, value) {
          return {
            async get() {
              const matched = [...docs.entries()]
                .filter(([, data]) => data.status === value)
                .map(([id, data]) => ({ id, data: () => data }));
              return { docs: matched };
            },
          };
        },
        async add(record) {
          const id = `rep-${seq++}`;
          docs.set(id, record);
          return { id };
        },
        doc(id) {
          return {
            async get() {
              return docs.has(id)
                ? { exists: true, data: () => docs.get(id) }
                : { exists: false };
            },
            async update(patch) {
              docs.set(id, { ...docs.get(id), ...patch });
            },
          };
        },
      };
    },
  };
}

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

describe('exam-accommodation-planner API handler (#3833)', () => {
  it('GET returns jurisdiction-filtered rules, coverage, conflicts, and non-guarantee notice', async () => {
    const handler = createExamAccommodationPlannerHandler({
      now: () => new Date('2026-12-19T00:00:00.000Z'),
    });
    const res = createMockRes();
    await handler(
      { method: 'GET', query: { state: 'Maharashtra', year: '2026-27' }, headers: {} },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.rules.some((r) => r.id === 'maharashtra-2026-assistive-device')).toBe(true);
    expect(res.body.nonGuaranteeNotice).toMatch(/does not guarantee/i);
    expect(res.body.coverage.conflicts.length).toBeGreaterThanOrEqual(1);
    expect(res.body.correctionHistory.length).toBeGreaterThanOrEqual(1);
  });

  it('POST rejects OTP/PII, blocks duplicate pending reports, and records initial auditHistory', async () => {
    const db = createMockDb();
    const handler = createExamAccommodationPlannerHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-19T06:00:00.000Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const piiRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.1' },
        body: {
          authorityId: 'cbse',
          jurisdictionState: 'All India',
          examBoard: 'CBSE',
          examYear: '2026-27',
          reportType: 'changed_notice',
          proposedChange: 'OTP 123456 Aadhaar 1234 5678 9012 needed for CWSN',
          officialSourceUrl: 'https://www.cbse.gov.in/cwsn.pdf',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.error).toBe('validation_failed');

    const validBody = {
      authorityId: 'cbse',
      jurisdictionState: 'All India',
      examBoard: 'CBSE',
      examYear: '2026-27',
      reportType: 'changed_notice',
      proposedChange: 'CBSE published revised 2026-27 CWSN scribe proforma dates.',
      officialSourceUrl: 'https://www.cbse.gov.in/cwsn-2026.pdf',
      sourceDate: '2026-12-10',
    };

    const okRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '10.0.0.2' }, body: validBody },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
    expect(okRes.body.record.auditHistory).toHaveLength(1);

    const dupRes = createMockRes();
    await handler(
      { method: 'POST', headers: { 'x-forwarded-for': '10.0.0.3' }, body: validBody },
      dupRes
    );
    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.error).toBe('duplicate_report');
  });

  it('enforces moderator authorization and appends auditable correction history on PATCH', async () => {
    const db = createMockDb({
      'rep-1': {
        authorityId: 'cbse',
        jurisdictionState: 'All India',
        examBoard: 'CBSE',
        examYear: '2026-27',
        reportType: 'changed_notice',
        proposedChange: 'New circular issued on cbse.gov.in',
        status: 'pending_review',
        submittedAt: '2026-12-19T00:00:00.000Z',
        auditHistory: [
          { action: 'submitted', timestamp: '2026-12-19T00:00:00.000Z', actor: 'community_reporter' },
        ],
      },
    });

    const unauthHandler = createExamAccommodationPlannerHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ status: 401 }),
    });
    const unauthRes = createMockRes();
    await unauthHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, unauthRes);
    expect(unauthRes.statusCode).toBe(401);

    const adminHandler = createExamAccommodationPlannerHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ userId: 'mod-admin-1' }),
      now: () => new Date('2026-12-19T12:00:00.000Z'),
    });

    const modListRes = createMockRes();
    await adminHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, modListRes);
    expect(modListRes.statusCode).toBe(200);
    expect(modListRes.body.items).toHaveLength(1);

    const patchRes = createMockRes();
    await adminHandler(
      {
        method: 'PATCH',
        headers: {},
        body: {
          id: 'rep-1',
          decision: 'approved',
          reviewNote: 'Confirmed against CBSE circular PDF',
          officialSourceUrl: 'https://www.cbse.gov.in/cwsn-2026.pdf',
        },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.status).toBe('approved');
    expect(patchRes.body.auditHistory).toHaveLength(2);
    expect(patchRes.body.auditHistory[1].actor).toBe('mod-admin-1');
  });

  it('returns 503 when storage is unavailable', async () => {
    const handler = createExamAccommodationPlannerHandler({
      getDatabase: async () => null,
      rateLimiter: { check: () => ({ allowed: true }) },
    });
    const res = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: {
          authorityId: 'cbse',
          jurisdictionState: 'All India',
          examBoard: 'CBSE',
          examYear: '2026-27',
          reportType: 'stale_link',
          proposedChange: 'Circular URL returned 404 on cbse.gov.in today.',
        },
      },
      res
    );
    expect(res.statusCode).toBe(503);
    expect(res.body.error).toBe('storage_unavailable');
  });
});
