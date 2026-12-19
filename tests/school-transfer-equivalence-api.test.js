import { describe, expect, it } from 'vitest';
import { createSchoolTransferEquivalenceHandler } from '../api/_lib/handlers/school-transfer-equivalence.js';

function createMockDb(initialDocs = {}) {
  const collections = new Map();
  let seq = 1;
  const ensureCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };
  for (const [col, entries] of Object.entries(initialDocs)) {
    const map = ensureCol(col);
    for (const [id, data] of Object.entries(entries)) {
      map.set(id, data);
    }
  }

  return {
    collection(name) {
      const docs = ensureCol(name);
      return {
        where(field, _op, value) {
          return {
            async get() {
              const matched = [...docs.entries()]
                .filter(([, data]) => data[field] === value)
                .map(([id, data]) => ({ id, data: () => data }));
              return { docs: matched };
            },
          };
        },
        async add(record) {
          const id = `${name}-${seq++}`;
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

describe('school-transfer-equivalence API handler (#3831)', () => {
  it('GET separates official rules from user reports and includes jurisdiction, non-guarantee notice, and history', async () => {
    const db = createMockDb({
      schoolTransferEquivalenceReports: {
        'rep-pending': {
          state: 'Delhi',
          reportType: 'changed_notice',
          schemeOrExamYear: '2026–27',
          proposedChange: 'Updated non-plan admission circular.',
          status: 'pending_review',
        },
      },
    });
    const handler = createSchoolTransferEquivalenceHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-19T00:00:00.000Z'),
    });
    const res = createMockRes();
    await handler(
      {
        method: 'GET',
        query: { originState: 'Delhi', destState: 'Maharashtra', gradeBand: 'elementary_1_8' },
        headers: {},
      },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.nonGuaranteeNotice).toMatch(/never guarantees/i);
    expect(res.body.officialRules.every((r) => r.recordOrigin === 'official_verified')).toBe(true);
    expect(res.body.userReports).toHaveLength(1);
    expect(res.body.userReports[0].recordOrigin).toBe('user_report');
    expect(res.body.userReports[0].verified).toBe(false);
    expect(res.body.correctionHistory.length).toBeGreaterThanOrEqual(2);
  });

  it('POST rejects OTP/PII and duplicate reports, and queues valid reports for human verification', async () => {
    const db = createMockDb();
    const handler = createSchoolTransferEquivalenceHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-19T00:00:00.000Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const otpRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.0.0.1' },
        body: {
          state: 'Delhi',
          reportType: 'incorrect_rule',
          schemeOrExamYear: '2026–27',
          proposedChange: 'Portal asks for OTP 123456 and student name Aarav',
          officialSourceUrl: 'https://www.edudel.nic.in/notice.pdf',
        },
      },
      otpRes
    );
    expect(otpRes.statusCode).toBe(400);

    const payload = {
      targetRecordId: 'delhi-doe-changed-notice-2026',
      state: 'Delhi',
      reportType: 'changed_notice',
      schemeOrExamYear: '2026–27',
      proposedChange: 'DoE updated 2026–27 inter-state TC countersignature deadline notice.',
      officialSourceUrl: 'https://www.edudel.nic.in/circular-2026.pdf',
      sourceDate: '2026-12-10',
    };

    const okRes = createMockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.2' }, body: payload }, okRes);
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');

    const dupRes = createMockRes();
    await handler({ method: 'POST', headers: { 'x-forwarded-for': '10.0.0.2' }, body: payload }, dupRes);
    expect(dupRes.statusCode).toBe(409);
    expect(dupRes.body.error).toBe('duplicate_report');
  });

  it('moderation endpoints enforce auth, handle unavailable DB (503), and append auditable correction history', async () => {
    const db = createMockDb({
      schoolTransferEquivalenceReports: {
        'rep-1': {
          targetRecordId: 'delhi-doe-changed-notice-2026',
          state: 'Delhi',
          schemeOrExamYear: '2026–27',
          reportType: 'changed_notice',
          proposedChange: 'New circular issued by DoE.',
          officialSourceUrl: 'https://www.edudel.nic.in/circular.pdf',
          status: 'pending_review',
        },
      },
    });

    const deniedHandler = createSchoolTransferEquivalenceHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ status: 403 }),
    });
    const deniedRes = createMockRes();
    await deniedHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, deniedRes);
    expect(deniedRes.statusCode).toBe(403);

    const unavailableDbHandler = createSchoolTransferEquivalenceHandler({
      getDatabase: async () => null,
      authorizeModerator: async () => ({ userId: 'mod-1' }),
    });
    const unavailRes = createMockRes();
    await unavailableDbHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, unavailRes);
    expect(unavailRes.statusCode).toBe(503);

    const modHandler = createSchoolTransferEquivalenceHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ userId: 'mod-1' }),
      now: () => new Date('2026-12-19T12:00:00.000Z'),
    });

    const queueRes = createMockRes();
    await modHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, queueRes);
    expect(queueRes.statusCode).toBe(200);
    expect(queueRes.body.items).toHaveLength(1);

    const patchRes = createMockRes();
    await modHandler(
      {
        method: 'PATCH',
        headers: {},
        body: { id: 'rep-1', decision: 'approved', rationale: 'Verified official PDF on edudel.nic.in.' },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.status).toBe('approved');
    expect(patchRes.body.historyEntry.newStatus).toBe('approved');
    expect(patchRes.body.historyEntry.reviewedBy).toBe('mod-1');
  });
});
