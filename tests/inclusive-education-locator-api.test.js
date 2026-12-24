import { describe, expect, it } from 'vitest';
import { createInclusiveEducationLocatorHandler } from '../api/_lib/handlers/inclusive-education-locator.js';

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
          const id = `corr-${seq++}`;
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

describe('inclusive-education-locator API handler (#3699, #3719)', () => {
  it('GET returns filtered facilities, district-scoped scheme rules, and coverage gaps without private notes', async () => {
    const handler = createInclusiveEducationLocatorHandler({
      now: () => new Date('2026-12-23T12:00:00.000Z'),
    });
    const res = createMockRes();
    await handler(
      { method: 'GET', query: { state: 'Telangana', district: 'Hyderabad' }, headers: {} },
      res
    );
    expect(res.statusCode).toBe(200);
    expect(res.body.facilities).toHaveLength(1);
    expect(res.body.facilities[0].id).toBe('telangana-hyderabad-niepid');
    expect(res.body.nonGuaranteeNotice).toMatch(/never guarantees/i);
    expect(res.body.coverage.totalStatesAndUts).toBe(36);

    const haridwarRes = createMockRes();
    await handler(
      { method: 'GET', query: { state: 'Uttarakhand', district: 'Haridwar' }, headers: {} },
      haridwarRes
    );
    expect(haridwarRes.statusCode).toBe(200);
    expect(haridwarRes.body.facilities).toHaveLength(6);
    expect(haridwarRes.body.facilities.every((f) => f.effectiveStatus === 'awaiting_verification')).toBe(true);

    const tnMaduraiRes = createMockRes();
    await handler(
      { method: 'GET', query: { state: 'Tamil Nadu', district: 'Madurai' }, headers: {} },
      tnMaduraiRes
    );
    expect(tnMaduraiRes.body.schemeRules.some((r) => r.id === 'tn-inclusive-education-state')).toBe(false);
  });

  it('POST validates inputs, rejects child/PII data, and queues valid corrections for review', async () => {
    const db = createMockDb();
    const handler = createInclusiveEducationLocatorHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-12-23T12:00:00.000Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const piiRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.1.1' },
        body: {
          facilityId: 'coverage-gap',
          state: 'Uttar Pradesh',
          district: 'Lucknow',
          correctionType: 'source_update',
          proposedChange: 'Student name Riya Aadhaar 1234 5678 9012 needs BRC room',
          officialSourceUrl: 'https://basiceducation.up.gov.in/notice.pdf',
          sourceDate: '2026-12-01',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.error).toBe('validation_failed');

    const okRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: { 'x-forwarded-for': '10.1.1.2' },
        body: {
          facilityId: 'delhi-south-doe-ie-branch',
          state: 'Delhi',
          district: 'South Delhi',
          correctionType: 'source_update',
          proposedChange: 'DoE published updated 2026 circular for zonal inclusive education resource rooms.',
          officialSourceUrl: 'https://edudel.nic.in/circular-2026.pdf',
          sourceDate: '2026-12-01',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.status).toBe('pending_review');
  });

  it('enforces moderator authorization on moderation GET and PATCH review', async () => {
    const db = createMockDb({
      'corr-1': {
        state: 'Delhi',
        district: 'South Delhi',
        correctionType: 'source_update',
        proposedChange: 'Circular updated on official portal.',
        status: 'pending_review',
        submittedAt: '2026-12-23T00:00:00.000Z',
      },
    });

    const unauthHandler = createInclusiveEducationLocatorHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ status: 401 }),
    });
    const unauthRes = createMockRes();
    await unauthHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, unauthRes);
    expect(unauthRes.statusCode).toBe(401);

    const adminHandler = createInclusiveEducationLocatorHandler({
      getDatabase: async () => db,
      authorizeModerator: async () => ({ userId: 'admin-1' }),
      now: () => new Date('2026-12-23T10:00:00.000Z'),
    });

    const listRes = createMockRes();
    await adminHandler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, listRes);
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.items).toHaveLength(1);

    const patchRes = createMockRes();
    await adminHandler(
      {
        method: 'PATCH',
        headers: {},
        body: { id: 'corr-1', decision: 'approved', reviewNote: 'Verified against edudel.nic.in' },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.status).toBe('approved');
  });
});
