import { describe, it, expect } from 'vitest';
import {
  createWeighbridgeCalibrationHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveWeighbridgeRole,
} from '../api/_lib/handlers/weighbridge-calibration.js';
import {
  createMemoryWeighbridgeStore,
  getProductionWeighbridgeStore,
} from '../api/_lib/weighbridgeCalibrationStore.js';
import { SOURCE_REVIEW_STATES } from '../src/data/weighbridgeCalibrationData.js';
import { VALID_WEIGHBRIDGE_INTAKE } from '../src/data/__fixtures__/weighbridgeCalibrationFixtures.js';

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
const denyAll = { take: () => ({ allowed: false, retryAfterSeconds: 20 }) };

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
  const store = overrides.store || createMemoryWeighbridgeStore();
  return {
    store,
    handler: createWeighbridgeCalibrationHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'weighbridge-test-salt-with-entropy-1234',
      now: () => '2026-12-23T10:00:00.000Z',
      ...overrides,
    }),
  };
}

describe('weighbridge-calibration API (#4349)', () => {
  it('serves health, filtered public sources, and stateless slip evaluation without registration', async () => {
    const { handler } = makeHandler();

    const healthRes = createRes();
    await handler({ method: 'GET', url: '/api/weighbridge-calibration' }, healthRes);
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.ok).toBe(true);

    const sourcesRes = createRes();
    await handler(
      { method: 'GET', url: '/api/weighbridge-calibration/sources?jurisdiction=Maharashtra&sortBy=newest_checked' },
      sourcesRes
    );
    expect(sourcesRes.statusCode).toBe(200);
    expect(sourcesRes.body.sources.length).toBeGreaterThan(0);
    expect(sourcesRes.body.orderingExplanation).toContain('Last-Checked');

    const evalRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/evaluate',
        body: { intake: VALID_WEIGHBRIDGE_INTAKE },
      },
      evalRes
    );
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.analysis.expectedNetKg).toBe(9620);
    expect(evalRes.body.analysis.matchedAuthorities.length).toBeGreaterThanOrEqual(3);
  });

  it('blocks PII, raw binary uploads, duplicate submissions, and enforces rate limits', async () => {
    const { handler } = makeHandler();

    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/submissions',
        body: {
          sourceId: 'src-mh-aaple-sarkar-metrology',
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
        url: '/api/weighbridge-calibration/submissions',
        body: {
          sourceId: 'src-mh-aaple-sarkar-metrology',
          reportedIssue: 'Attached data:image/png;base64,AAAA',
        },
      },
      binRes
    );
    expect(binRes.statusCode).toBe(400);
    expect(binRes.body.code).toBe('binary_upload_rejected');

    const sub1 = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/submissions',
        body: {
          sourceId: 'src-mh-aaple-sarkar-metrology',
          issueType: 'stale_or_broken_link',
          reportedIssue: 'Pune district office portal link moved to new subdomain.',
        },
      },
      sub1
    );
    expect(sub1.statusCode).toBe(201);

    const dupSub = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/submissions',
        body: {
          sourceId: 'src-mh-aaple-sarkar-metrology',
          issueType: 'stale_or_broken_link',
          reportedIssue: 'Pune district office portal link moved to new subdomain.',
        },
      },
      dupSub
    );
    expect(dupSub.statusCode).toBe(409);

    const { handler: throttled } = makeHandler({ publicWriteLimiter: denyAll });
    const rlRes = createRes();
    await throttled(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/submissions',
        body: {
          sourceId: 'src-mh-aaple-sarkar-metrology',
          reportedIssue: 'Valid text at least 15 chars long',
        },
      },
      rlRes
    );
    expect(rlRes.statusCode).toBe(429);
    expect(rlRes.headers['retry-after']).toBe('20');
  });

  it('enforces cross-account draft isolation and prevents unauthenticated access', async () => {
    const { handler } = makeHandler();

    const unauthRes = createRes();
    await handler({ method: 'GET', url: '/api/weighbridge-calibration/drafts' }, unauthRes);
    expect(unauthRes.statusCode).toBe(401);

    const saveA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: { intake: VALID_WEIGHBRIDGE_INTAKE, checkedChecklistIds: ['chk-slip-fields'] },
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
        url: '/api/weighbridge-calibration/drafts',
        headers: { 'x-test-user': 'citizenB' },
      },
      listB
    );
    expect(listB.statusCode).toBe(200);
    expect(listB.body.drafts).toEqual([]);

    const delB = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/weighbridge-calibration/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delB
    );
    expect(delB.statusCode).toBe(403);
  });

  it('enforces backend RBAC on review-queue, ingest, moderation, appeals, and audit logs', async () => {
    const { handler } = makeHandler();

    const citQueue = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/weighbridge-calibration/review-queue',
        headers: { 'x-test-user': 'citizenA' },
      },
      citQueue
    );
    expect(citQueue.statusCode).toBe(403);

    const citAudit = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/weighbridge-calibration/audit',
        headers: { 'x-test-user': 'citizenA' },
      },
      citAudit
    );
    expect(citAudit.statusCode).toBe(403);

    // Reviewer rejects pending UP source -> citizen appeals -> admin approves
    const rejRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/review-queue/src-up-mandi-electronic-weighment-pending/decide',
        headers: { 'x-test-user': 'reviewer' },
        body: {
          decision: SOURCE_REVIEW_STATES.REJECTED,
          reason: 'Gazette number not yet attached',
        },
      },
      rejRes
    );
    expect(rejRes.statusCode).toBe(200);
    expect(rejRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.REJECTED);

    const appealRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/appeals',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          targetId: 'src-up-mandi-electronic-weighment-pending',
          rationale: 'Verified official UP Mandi Parishad circular number 2026-11.',
        },
      },
      appealRes
    );
    expect(appealRes.statusCode).toBe(200);
    expect(appealRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const appRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/weighbridge-calibration/review-queue/src-up-mandi-electronic-weighment-pending/decide',
        headers: { 'x-test-user': 'admin' },
        body: {
          decision: SOURCE_REVIEW_STATES.APPROVED,
          reason: 'Confirmed against official UP portal',
        },
      },
      appRes
    );
    expect(appRes.statusCode).toBe(200);

    const auditRes = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/weighbridge-calibration/audit',
        headers: { 'x-test-user': 'admin' },
      },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit.length).toBeGreaterThanOrEqual(3);
  });

  it('fails closed in deployed environments without salt or Firestore and hashes actorRef pseudonymously', async () => {
    expect(resolveWeighbridgeRole({ weighbridgeRole: 'reviewer' })).toBe('reviewer');
    expect(resolveWeighbridgeRole({ role: 'admin' })).toBe('admin');
    expect(resolveWeighbridgeRole({ role: 'superadmin' })).toBe('citizen');

    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(pseudonymousActorRef('user_123', 'salt-1234567890123456')).toMatch(/^wbc-[a-f0-9]{24}$/);

    const prodStore = await getProductionWeighbridgeStore({ NODE_ENV: 'production' });
    expect(prodStore).toBeNull();
  });
});
