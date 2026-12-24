import { describe, it, expect } from 'vitest';
import {
  createUtilityMeterEvidenceHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveUtilityMeterRole,
} from '../api/_lib/handlers/utility-meter-evidence.js';
import {
  createMemoryUtilityMeterStore,
  getProductionUtilityMeterStore,
} from '../api/_lib/utilityMeterEvidenceStore.js';
import { SOURCE_REVIEW_STATES } from '../src/data/utilityMeterEvidenceData.js';
import { VALID_METER_TIMELINE_ELECTRICITY } from '../src/data/__fixtures__/utilityMeterEvidenceFixtures.js';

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
const denyAll = { take: () => ({ allowed: false, retryAfterSeconds: 15 }) };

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
  const store = overrides.store || createMemoryUtilityMeterStore();
  return {
    store,
    handler: createUtilityMeterEvidenceHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'utility-meter-test-salt-with-entropy-1234',
      now: () => '2026-12-23T10:00:00.000Z',
      ...overrides,
    }),
  };
}

describe('utility-meter-evidence API (#4351)', () => {
  it('serves health, public sources, and stateless reading comparison without sign-in', async () => {
    const { handler } = makeHandler();

    const healthRes = createRes();
    await handler({ method: 'GET', url: '/api/utility-meter-evidence' }, healthRes);
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.ok).toBe(true);

    const sourcesRes = createRes();
    await handler({ method: 'GET', url: '/api/utility-meter-evidence/sources' }, sourcesRes);
    expect(sourcesRes.statusCode).toBe(200);
    expect(sourcesRes.body.sources.length).toBeGreaterThan(0);

    const evalRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/evaluate',
        body: {
          intake: {
            utilityType: 'electricity',
            jurisdiction: 'Maharashtra',
            maskedConsumerRef: 'XXXX-4821',
          },
          readings: VALID_METER_TIMELINE_ELECTRICITY,
        },
      },
      evalRes
    );
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.comparison.hasComparison).toBe(true);
    expect(evalRes.body.comparison.findings.length).toBeGreaterThan(0);
    expect(evalRes.body.results.length).toBeGreaterThan(0);
  });

  it('rejects personal data and enforces rate limits on public endpoints', async () => {
    const { handler } = makeHandler();
    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/submissions',
        body: {
          sourceId: 'src-merc-supply-code',
          reportedIssue: 'My Aadhaar is 1234 5678 9012 and bill is high',
        },
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.code).toBe('personal_data_rejected');

    const { handler: limitedHandler } = makeHandler({ publicWriteLimiter: denyAll });
    const rlRes = createRes();
    await limitedHandler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/submissions',
        headers: { 'x-vercel-forwarded-for': '203.0.113.11' },
        body: {
          sourceId: 'src-merc-supply-code',
          reportedIssue: 'MERC check date needs refresh for 2026.',
        },
      },
      rlRes
    );
    expect(rlRes.statusCode).toBe(429);
    expect(rlRes.headers['retry-after']).toBe('15');
  });

  it('prevents duplicate public submissions and enforces account-isolated drafts', async () => {
    const { handler } = makeHandler();
    const submissionBody = {
      sourceId: 'src-merc-supply-code',
      submissionType: 'stale_or_conflict',
      jurisdiction: 'Maharashtra',
      reportedIssue: 'MERC smart-meter provisional true-up circular needs verification.',
      proposedUrl: 'https://www.merc.gov.in/regulations/',
    };

    const sub1 = createRes();
    await handler(
      { method: 'POST', url: '/api/utility-meter-evidence/submissions', body: submissionBody },
      sub1
    );
    expect(sub1.statusCode).toBe(201);
    expect(sub1.body.submission.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const subDup = createRes();
    await handler(
      { method: 'POST', url: '/api/utility-meter-evidence/submissions', body: submissionBody },
      subDup
    );
    expect(subDup.statusCode).toBe(409);

    // Unauthenticated draft access rejected
    const unauth = createRes();
    await handler({ method: 'GET', url: '/api/utility-meter-evidence/drafts' }, unauth);
    expect(unauth.statusCode).toBe(401);

    // Citizen A saves draft
    const saveA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          intake: { utilityType: 'electricity', jurisdiction: 'Delhi', maskedConsumerRef: 'XXXX-4821' },
          readings: VALID_METER_TIMELINE_ELECTRICITY,
          summaryDraft: 'Citizen A private summary',
        },
      },
      saveA
    );
    expect(saveA.statusCode).toBe(201);
    const draftId = saveA.body.draft.id;

    // Citizen B cannot see or delete Citizen A's draft
    const listB = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/utility-meter-evidence/drafts',
        headers: { 'x-test-user': 'citizenB' },
      },
      listB
    );
    expect(listB.statusCode).toBe(200);
    expect(listB.body.drafts).toHaveLength(0);

    const delB = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/utility-meter-evidence/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delB
    );
    expect(delB.statusCode).toBe(403);
  });

  it('enforces backend RBAC on moderation queue, audit log, and appeal workflows', async () => {
    const { handler } = makeHandler();

    const sub = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/submissions',
        body: {
          sourceId: 'src-uperc-supply-code',
          reportedIssue: 'UPERC smart-meter billing cycle guidance needs amendment citation.',
        },
      },
      sub
    );
    const subId = sub.body.submission.id;

    // Citizen forbidden from review-queue and audit
    const qCitizen = createRes();
    await handler(
      { method: 'GET', url: '/api/utility-meter-evidence/review-queue', headers: { 'x-test-user': 'citizenA' } },
      qCitizen
    );
    expect(qCitizen.statusCode).toBe(403);

    const aCitizen = createRes();
    await handler(
      { method: 'GET', url: '/api/utility-meter-evidence/audit', headers: { 'x-test-user': 'citizenA' } },
      aCitizen
    );
    expect(aCitizen.statusCode).toBe(403);

    // Reviewer rejects submission, citizen appeals, admin inspects audit
    const dec = createRes();
    await handler(
      {
        method: 'POST',
        url: `/api/utility-meter-evidence/review-queue/${subId}/decide`,
        headers: { 'x-test-user': 'reviewer' },
        body: {
          targetKind: 'submission',
          decision: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
          reason: 'Attach UPERC amendment order number',
        },
      },
      dec
    );
    expect(dec.statusCode).toBe(200);
    expect(dec.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.NEEDS_CORRECTION);

    const appeal = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/utility-meter-evidence/appeals',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          targetKind: 'submission',
          targetId: subId,
          reason: 'Added UPERC amendment notification 2026 reference',
        },
      },
      appeal
    );
    expect(appeal.statusCode).toBe(200);
    expect(appeal.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const auditRes = createRes();
    await handler(
      { method: 'GET', url: '/api/utility-meter-evidence/audit', headers: { 'x-test-user': 'admin' } },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit.length).toBeGreaterThanOrEqual(3);
  });

  it('fails closed in deployed env without salt or Firestore and resolves roles safely', async () => {
    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(resolveUtilityMeterRole({ utilityMeterRole: 'reviewer' })).toBe('reviewer');
    expect(resolveUtilityMeterRole({ role: 'admin' })).toBe('admin');
    expect(resolveUtilityMeterRole({})).toBe('citizen');
    expect(pseudonymousActorRef('user_1', 'salt-1234567890123456')).toMatch(/^ume-/);
    expect(await getProductionUtilityMeterStore({ NODE_ENV: 'production' })).toBeNull();
  });
});
