import { describe, it, expect } from 'vitest';
import {
  createBenefitPaymentReversalsHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveBenefitReversalRole,
} from '../api/_lib/handlers/benefit-payment-reversals.js';
import { createMemoryBenefitReversalStore } from '../api/_lib/benefitPaymentReversalStore.js';
import { SOURCE_REVIEW_STATES } from '../src/data/benefitPaymentReversalData.js';

const USERS = Object.freeze({
  citizenA: { actorId: 'user_CitizenA', role: 'citizen' },
  citizenB: { actorId: 'user_CitizenB', role: 'citizen' },
  reviewer: { actorId: 'user_Reviewer', role: 'reviewer' },
  admin: { actorId: 'user_Admin', role: 'admin' },
});

const fakeVerify = async (req) => {
  const key = req.headers?.['x-test-user'];
  const user = USERS[key];
  return user ? { ok: true, ...user } : { ok: false, status: 401, code: 'unauthenticated', error: 'Sign in required.' };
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
  const store = overrides.store || createMemoryBenefitReversalStore();
  return {
    store,
    handler: createBenefitPaymentReversalsHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'test-salt-with-sufficient-entropy-1234',
      now: () => '2026-12-23T10:00:00.000Z',
      ...overrides,
    }),
  };
}

describe('benefit-payment-reversals API (#4352)', () => {
  it('serves health, public sources, and stateless checklist evaluation without sign-in', async () => {
    const { handler } = makeHandler();

    const healthRes = createRes();
    await handler({ method: 'GET', url: '/api/benefit-payment-reversals' }, healthRes);
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.ok).toBe(true);

    const sourcesRes = createRes();
    await handler({ method: 'GET', url: '/api/benefit-payment-reversals/sources' }, sourcesRes);
    expect(sourcesRes.statusCode).toBe(200);
    expect(sourcesRes.body.sources.length).toBeGreaterThan(0);

    const evalRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/checklist/evaluate',
        body: {
          intake: {
            schemeCategory: 'agriculture_pmkisan',
            failureMode: 'aadhaar_mapper_inactive',
            jurisdiction: 'Maharashtra',
          },
        },
      },
      evalRes
    );
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.results.length).toBeGreaterThan(0);
  });

  it('rejects personal data and enforces rate limits on public endpoints', async () => {
    const { handler } = makeHandler();
    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/submissions',
        body: {
          sourceId: 'src-pfms-know-payment',
          reportedIssue: 'My Aadhaar is 1234 5678 9012 and payment failed',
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
        url: '/api/benefit-payment-reversals/submissions',
        headers: { 'x-vercel-forwarded-for': '203.0.113.9' },
        body: {
          sourceId: 'src-pfms-know-payment',
          reportedIssue: 'PFMS page circular date changed on 2026-12-20.',
        },
      },
      rlRes
    );
    expect(rlRes.statusCode).toBe(429);
    expect(rlRes.headers['retry-after']).toBe('15');
  });

  it('prevents cross-account draft leakage and blocks duplicate draft creation', async () => {
    const { handler } = makeHandler();

    const unauth = createRes();
    await handler({ method: 'GET', url: '/api/benefit-payment-reversals/drafts' }, unauth);
    expect(unauth.statusCode).toBe(401);

    const saveA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          intake: {
            schemeCategory: 'social_pension_nsap',
            failureMode: 'bank_account_closed_frozen',
            jurisdiction: 'Tamil Nadu',
            failureDate: '2026-11-20',
            maskedReference: 'TN-2026-XXXX-01',
          },
          checkedItemIds: ['chk-portal-payment-extract'],
          summaryDraft: 'Citizen A private draft text',
        },
      },
      saveA
    );
    expect(saveA.statusCode).toBe(201);
    const draftId = saveA.body.draft.id;

    // Duplicate draft returns duplicate: true instead of creating a second record
    const dupA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          intake: {
            schemeCategory: 'social_pension_nsap',
            failureMode: 'bank_account_closed_frozen',
            jurisdiction: 'Tamil Nadu',
            failureDate: '2026-11-20',
            maskedReference: 'TN-2026-XXXX-01',
          },
        },
      },
      dupA
    );
    expect(dupA.statusCode).toBe(200);
    expect(dupA.body.duplicate).toBe(true);

    // Citizen B sees 0 drafts and gets 403 when attempting to delete Citizen A's draft
    const listB = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/benefit-payment-reversals/drafts',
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
        url: `/api/benefit-payment-reversals/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delB
    );
    expect(delB.statusCode).toBe(403);
  });

  it('enforces backend role checks for source-review queue, moderation decisions, appeals, and audit logs', async () => {
    const { handler } = makeHandler();

    // Citizen submits flag
    const subRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/submissions',
        body: {
          sourceId: 'src-up-koshvani',
          submissionType: 'stale_or_conflict_flag',
          jurisdiction: 'Uttar Pradesh',
          reportedIssue: 'Koshvani return scroll instruction updated in latest treasury circular.',
          sourceUrl: 'https://koshvani.up.nic.in',
        },
      },
      subRes
    );
    expect(subRes.statusCode).toBe(201);
    const submissionId = subRes.body.submission.id;

    // Citizen cannot access review queue or audit log
    const forbiddenQueue = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/benefit-payment-reversals/review-queue',
        headers: { 'x-test-user': 'citizenA' },
      },
      forbiddenQueue
    );
    expect(forbiddenQueue.statusCode).toBe(403);

    const forbiddenAudit = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/benefit-payment-reversals/audit',
        headers: { 'x-test-user': 'citizenA' },
      },
      forbiddenAudit
    );
    expect(forbiddenAudit.statusCode).toBe(403);

    // Reviewer moderates submission -> needs_correction
    const decideRes = createRes();
    await handler(
      {
        method: 'POST',
        url: `/api/benefit-payment-reversals/review-queue/${submissionId}/decide`,
        headers: { 'x-test-user': 'reviewer' },
        body: {
          targetKind: 'submission',
          decision: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
          reason: 'Clarify exact circular date from Koshvani portal.',
        },
      },
      decideRes
    );
    expect(decideRes.statusCode).toBe(200);
    expect(decideRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.NEEDS_CORRECTION);

    // Citizen appeals back to awaiting_verification
    const appealRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/benefit-payment-reversals/appeals',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          targetKind: 'submission',
          targetId: submissionId,
          reason: 'Added circular date 2026-12-15 from official Koshvani notice.',
        },
      },
      appealRes
    );
    expect(appealRes.statusCode).toBe(200);
    expect(appealRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    // Admin inspects audit log
    const auditRes = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/benefit-payment-reversals/audit',
        headers: { 'x-test-user': 'admin' },
      },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit.length).toBe(3);
  });

  it('fails closed in deployed env when pseudonym salt is missing and resolves roles safely', () => {
    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(resolveActorSalt({ BENEFIT_REVERSAL_ACTOR_SALT: '1234567890abcdef' })).toBe('1234567890abcdef');
    expect(pseudonymousActorRef('user_123', '1234567890abcdef')).not.toContain('user_123');

    expect(resolveBenefitReversalRole({ role: 'admin' })).toBe('admin');
    expect(resolveBenefitReversalRole({ benefitReversalRole: 'reviewer' })).toBe('reviewer');
    expect(resolveBenefitReversalRole({ role: 'superuser' })).toBe('citizen');
  });
});
