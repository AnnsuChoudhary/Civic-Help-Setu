import { describe, it, expect } from 'vitest';
import {
  createCommunityHallDisputeHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveCommunityHallRole,
} from '../api/_lib/handlers/community-hall-dispute.js';
import { createMemoryCommunityHallStore } from '../api/_lib/communityHallDisputeStore.js';
import { SOURCE_REVIEW_STATES } from '../src/data/communityHallDisputeData.js';
import { VALID_CANCELLATION_DISPUTE_INTAKE } from '../src/data/__fixtures__/communityHallDisputeFixtures.js';

const USERS = Object.freeze({
  citizenA: { actorId: 'user_CitizenA', role: 'citizen' },
  citizenB: { actorId: 'user_CitizenB', role: 'citizen' },
  reviewer: { actorId: 'user_Reviewer', role: 'reviewer' },
  admin: { actorId: 'user_Admin', role: 'admin' },
});

const fakeVerify = async (req) => {
  const key = req.headers?.['x-test-user'];
  const user = USERS[key];
  return user
    ? { ok: true, ...user }
    : { ok: false, status: 401, code: 'unauthenticated', error: 'Sign in required.' };
};

const allowAll = { take: () => ({ allowed: true, retryAfterSeconds: 0 }) };
const denyAll = { take: () => ({ allowed: false, retryAfterSeconds: 25 }) };

function createRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(k, v) {
      this.headers[k.toLowerCase()] = v;
      return this;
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

function makeHandler(overrides = {}) {
  const store = overrides.store || createMemoryCommunityHallStore();
  return {
    store,
    handler: createCommunityHallDisputeHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'community-hall-test-salt-entropy-5678',
      now: () => '2026-12-23T10:30:00.000Z',
      ...overrides,
    }),
  };
}

describe('community-hall-dispute API (#4347)', () => {
  it('serves health, filtered public sources (including compact mode), and stateless dispute evaluation without registration', async () => {
    const { handler } = makeHandler();

    const healthRes = createRes();
    await handler({ method: 'GET', url: '/api/community-hall-dispute' }, healthRes);
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.ok).toBe(true);
    expect(healthRes.headers['x-content-type-options']).toBe('nosniff');

    const sourcesRes = createRes();
    await handler(
      { method: 'GET', url: '/api/community-hall-dispute/sources?jurisdiction=Delhi&compact=1&sortBy=newest_checked' },
      sourcesRes
    );
    expect(sourcesRes.statusCode).toBe(200);
    expect(sourcesRes.body.compact).toBe(true);
    expect(sourcesRes.body.sources.length).toBeGreaterThan(0);
    expect(sourcesRes.body.orderingExplanation).toContain('Last-Checked');

    const evalRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/evaluate',
        body: { intake: VALID_CANCELLATION_DISPUTE_INTAKE },
      },
      evalRes
    );
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.analysis.daysBeforeEvent).toBe(40);
    expect(evalRes.body.analysis.financialMetrics.matchedCancellationRefundPercent).toBe(80);
    expect(evalRes.body.analysis.financialMetrics.tariffOverchargeInr).toBe(5000);
  });

  it('blocks PII, raw binary uploads, honeypot bots, duplicate flags, and enforces rate limiting', async () => {
    const { handler } = makeHandler();

    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/submissions',
        body: {
          sourceId: 'src-delhi-mcd-hall-circular',
          reportedIssue: 'My phone is 9876543210 and Aadhaar 1234 5678 9012',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.code).toBe('personal_data_rejected');

    const binRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/submissions',
        body: {
          sourceId: 'src-delhi-mcd-hall-circular',
          reportedIssue: 'Valid issue text',
          fileData: 'data:image/png;base64,AAAA',
        },
      },
      binRes
    );
    expect(binRes.statusCode).toBe(400);
    expect(binRes.body.code).toBe('binary_upload_rejected');

    const botRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/submissions',
        body: {
          sourceId: 'src-delhi-mcd-hall-circular',
          reportedIssue: 'Bot spam message for circular notice',
          website: 'http://spam.example',
        },
      },
      botRes
    );
    expect(botRes.statusCode).toBe(400);
    expect(botRes.body.code).toBe('spam_detected');

    const validSub = {
      sourceId: 'src-maharashtra-pmc-stale',
      reportedIssue: 'PMC ward tariff circular updated for 2026-27 winter schedule on official portal.',
      referenceUrl: 'https://www.pmc.gov.in',
    };
    const okSub = createRes();
    await handler({ method: 'POST', url: '/api/community-hall-dispute/submissions', body: validSub }, okSub);
    expect(okSub.statusCode).toBe(201);

    const dupSub = createRes();
    await handler({ method: 'POST', url: '/api/community-hall-dispute/submissions', body: validSub }, dupSub);
    expect(dupSub.statusCode).toBe(409);

    const limited = makeHandler({ readLimiter: denyAll });
    const rateRes = createRes();
    await limited.handler({ method: 'GET', url: '/api/community-hall-dispute/sources' }, rateRes);
    expect(rateRes.statusCode).toBe(429);
    expect(rateRes.headers['retry-after']).toBe('25');
  });

  it('isolates private drafts across accounts and refuses cross-account deletions', async () => {
    const { handler } = makeHandler();

    const saveA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: { intake: VALID_CANCELLATION_DISPUTE_INTAKE, summaryDraftText: 'Citizen A hall draft' },
      },
      saveA
    );
    expect(saveA.statusCode).toBe(201);
    const draftId = saveA.body.draft.id;

    const listB = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/community-hall-dispute/drafts',
        headers: { 'x-test-user': 'citizenB' },
      },
      listB
    );
    expect(listB.statusCode).toBe(200);
    expect(listB.body.drafts).toHaveLength(0);

    const delCross = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/community-hall-dispute/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delCross
    );
    expect(delCross.statusCode).toBe(403);

    const delOwn = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/community-hall-dispute/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenA' },
      },
      delOwn
    );
    expect(delOwn.statusCode).toBe(200);
  });

  it('enforces backend Clerk RBAC on moderation, ingestion, and audit endpoints and supports appeals', async () => {
    const { handler } = makeHandler();

    const unauthQueue = createRes();
    await handler({ method: 'GET', url: '/api/community-hall-dispute/review-queue' }, unauthQueue);
    expect(unauthQueue.statusCode).toBe(401);

    const citizenQueue = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/community-hall-dispute/review-queue',
        headers: { 'x-test-user': 'citizenA' },
      },
      citizenQueue
    );
    expect(citizenQueue.statusCode).toBe(403);

    const ingestRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/sources/ingest',
        headers: { 'x-test-user': 'reviewer' },
        body: {
          id: 'src-gujarat-amc-new',
          sourceName: 'AMC Community Hall & Party Plot Booking Tariff Order',
          authority: 'Ahmedabad Municipal Corporation (AMC)',
          authorityLevel: 'municipal',
          jurisdiction: 'Gujarat',
          url: 'https://ahmedabadcity.gov.in',
          issueDate: '2026-11-05',
          lastCheckedAt: '2026-12-20',
          reviewIntervalDays: 90,
        },
      },
      ingestRes
    );
    expect(ingestRes.statusCode).toBe(201);

    const decideFlag = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/review-queue/src-gujarat-amc-new/decide',
        headers: { 'x-test-user': 'admin' },
        body: {
          nextStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
          reason: 'Verify ward GST slab table before publishing',
        },
      },
      decideFlag
    );
    expect(decideFlag.statusCode).toBe(200);
    expect(decideFlag.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.NEEDS_CORRECTION);

    const appealRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/community-hall-dispute/appeals',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          targetId: 'src-gujarat-amc-new',
          reason: 'Attached updated AMC tariff annexure URL for re-review',
          evidenceUrl: 'https://ahmedabadcity.gov.in/hall-tariff',
        },
      },
      appealRes
    );
    expect(appealRes.statusCode).toBe(200);
    expect(appealRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const auditRes = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/community-hall-dispute/audit',
        headers: { 'x-test-user': 'admin' },
      },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit).toHaveLength(3);
  });

  it('resolves community hall roles and fails closed when salt is missing in production', () => {
    expect(resolveCommunityHallRole({ communityHallRole: 'reviewer' })).toBe('reviewer');
    expect(resolveCommunityHallRole({ role: 'admin' })).toBe('admin');
    expect(resolveCommunityHallRole({ role: 'superuser' })).toBe('citizen');
    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(pseudonymousActorRef('user_1', 'salt-1234567890123456')).toMatch(/^chd-[a-f0-9]{24}$/);
  });
});
