import { describe, expect, it } from 'vitest';
import { createUnclaimedPropertyGuideHandler } from '../api/_lib/handlers/unclaimed-property-guide.js';

function createMockDb(initialQueue = {}, initialAudit = {}) {
  const queue = new Map(Object.entries(initialQueue));
  const audit = new Map(Object.entries(initialAudit));
  let seq = 1;

  return {
    collection(name) {
      const target = name === 'unclaimedPropertyAuditHistory' ? audit : queue;
      return {
        where(field, _op, value) {
          return {
            async get() {
              const matched = [...target.entries()]
                .filter(([, data]) => data[field] === value)
                .map(([id, data]) => ({ id, data: () => data }));
              return { docs: matched };
            },
          };
        },
        async add(record) {
          const id = `${name === 'unclaimedPropertyAuditHistory' ? 'aud' : 'sub'}-${seq++}`;
          target.set(id, record);
          return { id };
        },
        doc(id) {
          return {
            async get() {
              return target.has(id)
                ? { exists: true, data: () => target.get(id) }
                : { exists: false };
            },
            async update(patch) {
              target.set(id, { ...target.get(id), ...patch });
            },
          };
        },
      };
    },
    _dumpAudit() {
      return [...audit.values()];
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

describe('unclaimed-property-guide API handler (#3822)', () => {
  it('GET returns jurisdiction-filtered records, duplicate/conflict/coverage metadata, and validates asOfDate', async () => {
    const handler = createUnclaimedPropertyGuideHandler({
      now: () => new Date('2026-12-19T00:00:00.000Z'),
    });

    const tnRes = createMockRes();
    await handler(
      { method: 'GET', query: { category: 'immovable_property', state: 'Tamil Nadu' }, headers: {} },
      tnRes
    );
    expect(tnRes.statusCode).toBe(200);
    expect(tnRes.body.uncertaintySummary.conflictCount).toBeGreaterThan(0);
    expect(tnRes.body.uncertaintySummary.duplicateCount).toBeGreaterThan(0);

    const badDateRes = createMockRes();
    await handler(
      { method: 'GET', query: { asOfDate: 'not-a-date' }, headers: {} },
      badDateRes
    );
    expect(badDateRes.statusCode).toBe(400);
    expect(badDateRes.body.error).toBe('invalid_as_of_date');
  });

  it('POST rejects credentials/PII and queues valid extracted clause / conflict submissions with audit entry', async () => {
    const db = createMockDb();
    const handler = createUnclaimedPropertyGuideHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-19T00:00:00.000Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const badRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.1.1' },
        body: {
          submissionType: 'suspicious_notice',
          categoryId: 'unclaimed_deposits',
          state: 'Maharashtra',
          summary: 'Caller asked for my OTP 123456 and PAN ABCDE1234F to release deposit.',
        },
      },
      badRes
    );
    expect(badRes.statusCode).toBe(400);
    expect(badRes.body.error).toBe('validation_failed');

    const okRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.1.1' },
        body: {
          submissionType: 'extracted_clause',
          categoryId: 'immovable_property',
          state: 'Maharashtra',
          summary: 'Extracted objection window clause from Collectorate notice requires verification.',
          extractedClauseText: 'Objections must be filed within 45 days before the Sub-Divisional Officer.',
          officialSourceUrl: 'https://maharashtra.gov.in/notices/sample.pdf',
          sourceDate: '2026-12-10',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
    expect(okRes.body.requiresSensitiveReview).toBe(true);
    expect(db._dumpAudit().some((a) => a.action === 'SUBMITTED_FOR_HUMAN_REVIEW')).toBe(true);
  });

  it('requires admin moderation auth and mandatory reviewNote on PATCH, logging audit history', async () => {
    const db = createMockDb({
      'sub-1': {
        submissionType: 'source_conflict',
        state: 'Tamil Nadu',
        summary: '60-day vs 90-day conflict',
        status: 'pending_review',
        submittedAt: '2026-12-18T10:00:00.000Z',
      },
    });

    const deniedHandler = createUnclaimedPropertyGuideHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ status: 403 }),
    });
    const deniedRes = createMockRes();
    await deniedHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, deniedRes);
    expect(deniedRes.statusCode).toBe(403);

    const adminHandler = createUnclaimedPropertyGuideHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ userId: 'admin-user-1' }),
      now: () => new Date('2026-12-19T12:00:00.000Z'),
    });

    const modQueueRes = createMockRes();
    await adminHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, modQueueRes);
    expect(modQueueRes.statusCode).toBe(200);
    expect(modQueueRes.body.items).toHaveLength(1);

    const missingNoteRes = createMockRes();
    await adminHandler(
      { method: 'PATCH', body: { id: 'sub-1', decision: 'approved', reviewNote: 'ok' }, headers: {} },
      missingNoteRes
    );
    expect(missingNoteRes.statusCode).toBe(400);
    expect(missingNoteRes.body.error).toBe('review_note_required');

    const approvedRes = createMockRes();
    await adminHandler(
      {
        method: 'PATCH',
        body: {
          id: 'sub-1',
          decision: 'needs_verification',
          reviewNote: 'Confirmed both circulars exist; awaiting Revenue Department clarification.',
        },
        headers: {},
      },
      approvedRes
    );
    expect(approvedRes.statusCode).toBe(200);
    expect(approvedRes.body.status).toBe('needs_verification');
    expect(db._dumpAudit().some((a) => a.action === 'HUMAN_REVIEW_DECISION')).toBe(true);
  });
});
