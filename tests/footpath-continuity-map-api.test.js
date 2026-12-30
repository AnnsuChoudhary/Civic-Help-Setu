import { describe, expect, it } from 'vitest';
import { handlerFor } from '../api/_lib/handlers/footpath-continuity-map.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';
import { createApiDispatcher } from '../api/[...path].js';

function createMockDb() {
  const cols = new Map();
  const getCol = (name) => {
    if (!cols.has(name)) cols.set(name, new Map());
    return cols.get(name);
  };
  return {
    collection: (name) => ({
      doc: (id) => ({
        id,
        get: async () => {
          const c = getCol(name);
          return c.has(id) ? { id, exists: true, data: () => c.get(id) } : { id, exists: false, data: () => undefined };
        },
        set: async (data) => {
          getCol(name).set(id, data);
        },
      }),
      limit: () => ({
        get: async () => ({
          docs: [...getCol(name).entries()].map(([id, data]) => ({ id, exists: true, data: () => data })),
        }),
      }),
      orderBy: () => ({
        limit: () => ({
          get: async () => ({
            docs: [...getCol(name).entries()].map(([id, data]) => ({ id, exists: true, data: () => data })),
          }),
        }),
      }),
    }),
  };
}

function callHandler(handler, { method = 'GET', url = '/api/footpath-continuity-map/records', body, headers = {} } = {}) {
  return new Promise((resolve) => {
    const outHeaders = {};
    const res = {
      statusCode: 200,
      setHeader(k, v) {
        outHeaders[k.toLowerCase()] = v;
      },
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(payload) {
        resolve({ status: this.statusCode, headers: outHeaders, body: payload });
      },
    };
    handler({ method, url, body, headers, query: {} }, res);
  });
}

describe('/api/footpath-continuity-map Serverless API (#5232)', () => {
  it('mounts cleanly in createApiDispatcher and returns redacted public map records with accessibility filters', async () => {
    const dispatcher = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    const res = await callHandler(dispatcher, {
      method: 'GET',
      url: '/api/footpath-continuity-map/records?requiredFeatures=tactileWarningBlocks&featureStatusFilter=gap_or_missing',
    });
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.records[0].stableId).toBe('FGC-KA-DULT-2026-002');
    expect(res.body.privacyNotice).toContain('protects reporter location');
  });

  it('rejects PII & exact addresses on public observation endpoint, coarsens location, and enforces rate limit', async () => {
    const db = createMockDb();
    const limiter = createRateLimiter({ limit: 2, windowMs: 60000 });
    const handler = handlerFor({
      getStore: async () => db,
      rateLimiter: limiter,
      now: () => new Date('2026-12-28T12:00:00.000Z'),
    });

    const piiReject = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      headers: { 'x-real-ip': '203.0.113.10' },
      body: {
        targetSegmentId: 'FGC-KA-BBMP-2026-001',
        summary: 'Broken curb ramp reported by 9876543210 outside Flat No. 22',
      },
    });
    expect(piiReject.status).toBe(400);
    expect(piiReject.body.error).toContain('privacy');

    const okSubmit = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      headers: { 'x-real-ip': '203.0.113.10' },
      body: {
        targetSegmentId: 'FGC-KA-BBMP-2026-001',
        featureKey: 'curbRampAtEnds',
        reportedFeatureStatus: 'damaged_or_partial',
        reporterCoords: { lat: 12.9784912, lng: 77.6387123 },
        publicAnchorZone: 'Indiranagar Metro East Corner (~250m grid)',
        summary: 'Kerb apron slab fractured along east corner exit.',
      },
    });
    expect(okSubmit.status).toBe(201);
    expect(okSubmit.body.receiptCode).toMatch(/^FGC-OBS-/);
    expect(okSubmit.body.observation.reporterLocationProtected).toBe(true);
    expect(okSubmit.body.observation.rawReporterLocationStripped).toBe(true);
    expect(okSubmit.body.observation.publicDisplayCoords.lat).not.toBe(12.9784912);

    // 3rd request hits limit=2 -> 429
    const limited = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      headers: { 'x-real-ip': '203.0.113.10' },
      body: { targetSegmentId: 'FGC-KA-BBMP-2026-001', summary: 'Another valid report text.' },
    });
    expect(limited.status).toBe(429);
    expect(limited.headers['retry-after']).toBeTruthy();
  });

  it('rejects self-link and cross-jurisdiction duplicate link proposals', async () => {
    const db = createMockDb();
    const handler = handlerFor({ getStore: async () => db });

    const selfDup = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      body: {
        submissionKind: 'duplicate_link_proposal',
        targetSegmentId: 'FGC-KA-BBMP-2026-001',
        primaryObsId: 'CO-KA-101',
        duplicateObsId: 'CO-KA-101',
        summary: 'Duplicate check on same corner.',
      },
    });
    expect(selfDup.status).toBe(400);

    const crossJurDup = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      body: {
        submissionKind: 'duplicate_link_proposal',
        targetSegmentId: 'FGC-KA-BBMP-2026-001',
        primaryObsId: 'CO-KA-101',
        duplicateObsId: 'CO-MH-201',
        summary: 'Cross-state duplicate attempt.',
      },
    });
    expect(crossJurDup.status).toBe(400);
  });

  it('enforces server-side RBAC, cross-jurisdiction isolation, 409 optimistic concurrency, and moderation audit', async () => {
    const db = createMockDb();
    let actor = { ok: false, status: 401, error: 'Missing token' };
    const handler = handlerFor({
      getStore: async () => db,
      verifyActor: async () => actor,
      now: () => new Date('2026-12-28T12:30:00.000Z'),
    });

    // Unauthenticated -> 401
    expect((await callHandler(handler, { method: 'GET', url: '/api/footpath-continuity-map/queue' })).status).toBe(401);

    // Citizen role -> 403
    actor = { ok: true, actorId: 'cit-1', role: 'citizen', jurisdiction: 'KA' };
    expect((await callHandler(handler, { method: 'GET', url: '/api/footpath-continuity-map/queue' })).status).toBe(403);

    // KA inspector cannot mutate MH record -> 403
    actor = { ok: true, actorId: 'insp-ka', role: 'inspector', jurisdiction: 'KA' };
    const crossWrite = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/records',
      body: {
        action: 'add_repair_commitment',
        stableId: 'FGC-MH-BMC-2026-003',
        commitment: { title: 'Unauthorized cross-state write' },
      },
    });
    expect(crossWrite.status).toBe(403);

    // Stale expectedVersion -> 409
    const staleVersion = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/records',
      body: {
        action: 'add_repair_commitment',
        stableId: 'FGC-KA-BBMP-2026-001',
        expectedVersion: 99,
        commitment: { title: 'Valid KA commitment' },
      },
    });
    expect(staleVersion.status).toBe(409);

    // Valid KA inspector commitment write -> 200 & audit log entry
    const validWrite = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/records',
      body: {
        action: 'add_repair_commitment',
        stableId: 'FGC-KA-BBMP-2026-001',
        expectedVersion: 2,
        commitment: { title: 'Repair missing tactile strip outside Metro gate', targetCompletionDate: '2027-02-10' },
      },
    });
    expect(validWrite.status).toBe(200);
    expect(validWrite.body.record.version).toBe(3);

    // Submit citizen observation then moderate it
    const obsRes = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/observations',
      body: {
        targetSegmentId: 'FGC-KA-BBMP-2026-001',
        summary: 'Temporary barricade narrowing footpath to 0.9m.',
      },
    });
    expect(obsRes.status).toBe(201);

    const modRes = await callHandler(handler, {
      method: 'POST',
      url: '/api/footpath-continuity-map/moderate',
      body: {
        receiptCode: obsRes.body.receiptCode,
        decision: 'approve_observation',
        note: 'Verified non-PII community report.',
      },
    });
    expect(modRes.status).toBe(200);
    expect(modRes.body.observation.moderationStatus).toBe('approved_community_report');

    const auditRes = await callHandler(handler, { method: 'GET', url: '/api/footpath-continuity-map/audit' });
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.count).toBeGreaterThanOrEqual(3);
  });
});
