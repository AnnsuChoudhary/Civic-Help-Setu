import { describe, expect, it, vi } from 'vitest';
import { createTradeLicenceNocPlannerHandler } from '../api/_lib/handlers/trade-licence-noc-planner.js';

function createMockRes() {
  const res = {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader: vi.fn((k, v) => {
      res.headers[k] = v;
    }),
    status: vi.fn((code) => {
      res.statusCode = code;
      return res;
    }),
    json: vi.fn((payload) => {
      res.body = payload;
      return res;
    }),
  };
  return res;
}

function createFakeDb() {
  const collections = new Map();
  const getCol = (name) => {
    if (!collections.has(name)) collections.set(name, new Map());
    return collections.get(name);
  };
  return {
    collection: (name) => ({
      add: async (data) => {
        const id = `doc-${getCol(name).size + 1}`;
        getCol(name).set(id, { ...data });
        return { id };
      },
      where: (field, _op, value) => ({
        get: async () => {
          const docs = [];
          for (const [id, data] of getCol(name).entries()) {
            if (data[field] === value) {
              docs.push({ id, data: () => ({ ...data }) });
            }
          }
          return { docs };
        },
      }),
      get: async () => {
        const docs = [];
        for (const [id, data] of getCol(name).entries()) {
          docs.push({ id, data: () => ({ ...data }) });
        }
        return { docs };
      },
      doc: (id) => ({
        get: async () => ({
          exists: getCol(name).has(id),
          data: () => ({ ...getCol(name).get(id) }),
        }),
        update: async (patch) => {
          const cur = getCol(name).get(id) || {};
          getCol(name).set(id, { ...cur, ...patch });
        },
      }),
    }),
  };
}

describe('trade-licence-noc-planner API handler (#3829)', () => {
  it('GET returns verified official plan and separated audit history', async () => {
    const handler = createTradeLicenceNocPlannerHandler({
      now: () => new Date('2026-11-20T10:00:00Z'),
    });
    const res = createMockRes();
    await handler(
      {
        method: 'GET',
        query: {
          jurisdictionId: 'IN-DL-MCD',
          financialYear: '2026-27',
          categoryId: 'eating_house',
          areaSqFt: '600',
        },
      },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.sourceLayer).toBe('verified_official_catalog');
    expect(res.body.plan.jurisdictionId).toBe('IN-DL-MCD');
    expect(Array.isArray(res.body.auditableCorrectionHistory)).toBe(true);
  });

  it('POST rejects OTP/PII payloads and non-official URLs, and queues valid reports as unverified', async () => {
    const db = createFakeDb();
    const handler = createTradeLicenceNocPlannerHandler({
      getDatabase: async () => db,
      now: () => new Date('2026-11-20T10:00:00Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    const badRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: {
          jurisdictionId: 'IN-DL-MCD',
          reportType: 'fee_change',
          summary: 'Fee changed; share OTP 123456 with support.',
          officialSourceUrl: 'https://unofficial-blog.com/fee',
          sourceDate: '2026-11-10',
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
        headers: {},
        body: {
          jurisdictionId: 'IN-DL-MCD',
          financialYear: '2026-27',
          reportType: 'fee_change',
          summary: 'MCD published a revised retail fee slab circular for FY 2026-27.',
          officialSourceUrl: 'https://mcdonline.nic.in/circular-2026',
          sourceDate: '2026-11-15',
        },
      },
      okRes
    );
    expect(okRes.statusCode).toBe(201);
    expect(okRes.body.sourceLayer).toBe('unverified_citizen_report');
    expect(okRes.body.status).toBe('pending_review');
  });

  it('enforces moderator authorization on moderation GET and PATCH, and records audit entries', async () => {
    const db = createFakeDb();
    const handler = createTradeLicenceNocPlannerHandler({
      getDatabase: async () => db,
      authorizeModerator: async (req) =>
        req.headers?.authorization === 'Bearer mod-token'
          ? { userId: 'mod-1' }
          : { status: 403 },
      now: () => new Date('2026-11-20T12:00:00Z'),
      rateLimiter: { check: () => ({ allowed: true }) },
    });

    // Submit report first
    const postRes = createMockRes();
    await handler(
      {
        method: 'POST',
        headers: {},
        body: {
          jurisdictionId: 'IN-KA-BBMP',
          financialYear: '2026-27',
          reportType: 'changed_notice',
          summary: 'BBMP issued updated Sakala renewal cutoff notice.',
          officialSourceUrl: 'https://bbmptax.karnataka.gov.in/notice',
          sourceDate: '2026-11-10',
        },
      },
      postRes
    );
    expect(postRes.statusCode).toBe(201);

    // Unauthorized moderation view blocked
    const unauthMod = createMockRes();
    await handler({ method: 'GET', query: { view: 'moderation' }, headers: {} }, unauthMod);
    expect(unauthMod.statusCode).toBe(403);

    // Authorized moderation view returns pending item
    const authMod = createMockRes();
    await handler(
      { method: 'GET', query: { view: 'moderation' }, headers: { authorization: 'Bearer mod-token' } },
      authMod
    );
    expect(authMod.statusCode).toBe(200);
    expect(authMod.body.items).toHaveLength(1);

    // Moderator approves report -> creates audit entry
    const patchRes = createMockRes();
    await handler(
      {
        method: 'PATCH',
        headers: { authorization: 'Bearer mod-token' },
        body: {
          id: postRes.body.id,
          decision: 'approved_for_catalog_update',
          reviewNote: 'Verified against BBMP notice.',
        },
      },
      patchRes
    );
    expect(patchRes.statusCode).toBe(200);
    expect(patchRes.body.status).toBe('approved_for_catalog_update');
    expect(patchRes.body.auditEntry.reviewerId).toBe('mod-1');
  });
});
