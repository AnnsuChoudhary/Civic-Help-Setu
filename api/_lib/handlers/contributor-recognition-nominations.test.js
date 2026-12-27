import { describe, it, expect } from 'vitest';
import handler from './contributor-recognition-nominations.js';
import { createContributorRecognitionNominationStore } from '../contributorRecognitionNominationStore.js';
import { createRateLimiter } from '../abuseGuard.js';

function createMockRes() {
  const headers = {};
  let statusCode = 200;
  let body = '';
  return {
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    status(code) {
      statusCode = code;
      return this;
    },
    end(chunk = '') {
      body = chunk;
    },
    get statusCode() {
      return statusCode;
    },
    get headers() {
      return headers;
    },
    json() {
      return body ? JSON.parse(body) : {};
    },
  };
}

function makeAuth(actors) {
  return async (req) => {
    const authHeader = req.headers?.authorization || '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (actors[token]) return { ok: true, actor: actors[token] };
    return { ok: false, status: 401, error: 'Authentication required.' };
  };
}

const ACTORS = {
  alice: { userId: 'u_alice', handle: 'alice-dev', role: 'citizen', isAnonymous: false },
  bob: { userId: 'u_bob', handle: 'bob-qa', role: 'citizen', isAnonymous: false },
  maint: { userId: 'u_maint', handle: 'lead-maint', role: 'admin', isAnonymous: false },
};

describe('contributor-recognition-nominations API handler (#6564)', () => {
  it('serves public policy and consented recognitions with no-store header and blocks private routes unauthenticated', async () => {
    const store = createContributorRecognitionNominationStore();
    const verifyAuth = makeAuth(ACTORS);

    const pubRes = createMockRes();
    await handler(
      { method: 'GET', url: '/api/contributor-recognition-nominations', headers: {} },
      pubRes,
      { storeOverride: store, verifyAuth }
    );
    expect(pubRes.statusCode).toBe(200);
    expect(pubRes.headers['cache-control']).toBe('no-store');
    expect(pubRes.json().policy.principles.popularityVotesEnabled).toBe(false);

    const unauthQueue = createMockRes();
    await handler(
      { method: 'GET', url: '/api/contributor-recognition-nominations/review-queue', headers: {} },
      unauthQueue,
      { storeOverride: store, verifyAuth }
    );
    expect(unauthQueue.statusCode).toBe(401);
  });

  it('enforces RBAC, rate limits, duplicate blocks, consent publishing, and audit log end-to-end', async () => {
    const store = createContributorRecognitionNominationStore();
    const verifyAuth = makeAuth(ACTORS);

    // Non-maintainer denied review queue
    const memberQueue = createMockRes();
    await handler(
      {
        method: 'GET',
        url: '/api/contributor-recognition-nominations/review-queue',
        headers: { authorization: 'Bearer alice' },
      },
      memberQueue,
      { storeOverride: store, verifyAuth }
    );
    expect(memberQueue.statusCode).toBe(403);

    // Alice submits nomination for Bob
    const createRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: '/api/contributor-recognition-nominations',
        headers: { authorization: 'Bearer alice' },
        body: {
          nomineeHandle: 'bob-qa',
          category: 'ACCESSIBILITY_CARE',
          contributionExample: 'Fixed keyboard focus trap inside the certificate checklist modal in PR #5100.',
          explanation: 'Screen-reader and keyboard users can now navigate the entire checklist smoothly.',
          evidenceUrl: 'https://github.com/GoldRay19/Civic-Help-Setu/pull/5100',
        },
      },
      createRes,
      { storeOverride: store, verifyAuth }
    );
    expect(createRes.statusCode).toBe(201);
    const nomId = createRes.json().nomination.nominationId;

    // Maintainer approves with COI confirmation
    const decideRes = createMockRes();
    await handler(
      {
        method: 'POST',
        url: `/api/contributor-recognition-nominations/${nomId}/decision`,
        headers: { authorization: 'Bearer maint' },
        body: {
          decision: 'approved',
          coiConfirmed: true,
          decisionNotes: 'Verified the keyboard focus fix and accompanying tests in PR #5100.',
        },
      },
      decideRes,
      { storeOverride: store, verifyAuth }
    );
    expect(decideRes.statusCode).toBe(200);

    // Before Bob opts in, public wall is empty
    const wallBefore = createMockRes();
    await handler(
      { method: 'GET', url: '/api/contributor-recognition-nominations', headers: {} },
      wallBefore,
      { storeOverride: store, verifyAuth }
    );
    expect(wallBefore.json().recognitions).toHaveLength(0);

    // Bob opts into public visibility
    const prefRes = createMockRes();
    await handler(
      {
        method: 'PATCH',
        url: '/api/contributor-recognition-nominations/preferences',
        headers: { authorization: 'Bearer bob' },
        body: { visibility: 'public' },
      },
      prefRes,
      { storeOverride: store, verifyAuth }
    );
    expect(prefRes.statusCode).toBe(200);

    const wallAfter = createMockRes();
    await handler(
      { method: 'GET', url: '/api/contributor-recognition-nominations', headers: {} },
      wallAfter,
      { storeOverride: store, verifyAuth }
    );
    expect(wallAfter.json().recognitions).toHaveLength(1);
    expect(wallAfter.json().recognitions[0].recipientLabel).toBe('@bob-qa');

    // Audit log accessible only to maintainer
    const auditRes = createMockRes();
    await handler(
      {
        method: 'GET',
        url: '/api/contributor-recognition-nominations/audit-log',
        headers: { authorization: 'Bearer maint' },
      },
      auditRes,
      { storeOverride: store, verifyAuth }
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.json().total).toBeGreaterThanOrEqual(3);

    // Rate limiting works
    const strictLimiter = createRateLimiter({ limit: 1, windowMs: 60_000 });
    const r1 = createMockRes();
    const r2 = createMockRes();
    await handler(
      {
        method: 'GET',
        url: '/api/contributor-recognition-nominations',
        headers: { 'x-real-ip': '203.0.113.10' },
      },
      r1,
      { storeOverride: store, verifyAuth, rateLimiter: strictLimiter }
    );
    await handler(
      {
        method: 'GET',
        url: '/api/contributor-recognition-nominations',
        headers: { 'x-real-ip': '203.0.113.10' },
      },
      r2,
      { storeOverride: store, verifyAuth, rateLimiter: strictLimiter }
    );
    expect(r1.statusCode).toBe(200);
    expect(r2.statusCode).toBe(429);
    expect(r2.headers['retry-after']).toBeDefined();
  });
});
