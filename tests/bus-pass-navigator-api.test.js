import { describe, it, expect } from 'vitest';
import {
  createBusPassNavigatorHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveBusPassRole,
} from '../api/_lib/handlers/bus-pass-navigator.js';
import {
  createMemoryBusPassStore,
  getProductionBusPassStore,
} from '../api/_lib/busPassNavigatorStore.js';
import { SOURCE_REVIEW_STATES } from '../src/data/busPassNavigatorData.js';
import { VALID_STUDENT_REJECTION_INTAKE } from '../src/data/__fixtures__/busPassNavigatorFixtures.js';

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
  const store = overrides.store || createMemoryBusPassStore();
  return {
    store,
    handler: createBusPassNavigatorHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'bus-pass-test-salt-with-entropy-1234',
      now: () => '2026-12-23T10:00:00.000Z',
      ...overrides,
    }),
  };
}

describe('bus-pass-navigator API (#4348)', () => {
  it('serves health, filtered public sources, and stateless eligibility/dispute evaluation without registration', async () => {
    const { handler } = makeHandler();

    const healthRes = createRes();
    await handler({ method: 'GET', url: '/api/bus-pass-navigator' }, healthRes);
    expect(healthRes.statusCode).toBe(200);
    expect(healthRes.body.ok).toBe(true);

    const sourcesRes = createRes();
    await handler(
      { method: 'GET', url: '/api/bus-pass-navigator/sources?jurisdiction=Karnataka&sortBy=newest_checked' },
      sourcesRes
    );
    expect(sourcesRes.statusCode).toBe(200);
    expect(sourcesRes.body.sources.length).toBeGreaterThan(0);
    expect(sourcesRes.body.orderingExplanation).toContain('Last-Checked');

    const evalRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/evaluate',
        body: { intake: VALID_STUDENT_REJECTION_INTAKE },
      },
      evalRes
    );
    expect(evalRes.statusCode).toBe(200);
    expect(evalRes.body.analysis.daysUntilExpiry).toBe(8);
    expect(evalRes.body.analysis.matchedAuthorities.length).toBeGreaterThanOrEqual(4);
  });

  it('blocks PII, raw binary uploads, honeypot bots, duplicate submissions, and enforces rate limits', async () => {
    const { handler } = makeHandler();

    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/submissions',
        body: {
          sourceId: 'src-karnataka-bmtc-sevasindhu',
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
        url: '/api/bus-pass-navigator/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: { intake: VALID_STUDENT_REJECTION_INTAKE, bytes: [137, 80, 78, 71] },
      },
      binRes
    );
    expect(binRes.statusCode).toBe(400);
    expect(binRes.body.code).toBe('binary_upload_rejected');

    const botRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/submissions',
        body: {
          sourceId: 'src-delhi-dtc-pass-rules',
          reportedIssue: 'Valid looking spam submission text here',
          website_trap: 'http://spam.example.com',
        },
      },
      botRes
    );
    expect(botRes.statusCode).toBe(400);
    expect(botRes.body.code).toBe('automated_submission_rejected');

    const subPayload = {
      sourceId: 'src-delhi-dtc-pass-rules',
      jurisdiction: 'Delhi',
      issueType: 'stale_circular',
      reportedIssue: 'DTC portal renewal notice updated in December circular.',
      suggestedUrl: 'https://dtcpass.delhi.gov.in/',
    };
    const sub1 = createRes();
    await handler({ method: 'POST', url: '/api/bus-pass-navigator/submissions', body: subPayload }, sub1);
    expect(sub1.statusCode).toBe(201);

    const subDup = createRes();
    await handler({ method: 'POST', url: '/api/bus-pass-navigator/submissions', body: subPayload }, subDup);
    expect(subDup.statusCode).toBe(409);
    expect(subDup.body.code).toBe('duplicate_submission');

    const { handler: limitedHandler } = makeHandler({ publicWriteLimiter: denyAll });
    const limitedRes = createRes();
    await limitedHandler({ method: 'POST', url: '/api/bus-pass-navigator/submissions', body: subPayload }, limitedRes);
    expect(limitedRes.statusCode).toBe(429);
    expect(limitedRes.headers['retry-after']).toBe('20');
  });

  it('isolates private drafts across citizen accounts and rejects unauthenticated requests', async () => {
    const { handler } = makeHandler();

    const anonRes = createRes();
    await handler({ method: 'GET', url: '/api/bus-pass-navigator/drafts' }, anonRes);
    expect(anonRes.statusCode).toBe(401);

    const createResA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: {
          intake: VALID_STUDENT_REJECTION_INTAKE,
          checkedChecklistIds: ['chk_operator_and_scope'],
          summaryDraftText: 'Neutral summary draft for BMTC pass.',
        },
      },
      createResA
    );
    expect(createResA.statusCode).toBe(201);
    const draftId = createResA.body.draft.id;

    const listB = createRes();
    await handler(
      { method: 'GET', url: '/api/bus-pass-navigator/drafts', headers: { 'x-test-user': 'citizenB' } },
      listB
    );
    expect(listB.statusCode).toBe(200);
    expect(listB.body.drafts).toHaveLength(0);

    const delB = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/bus-pass-navigator/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delB
    );
    expect(delB.statusCode).toBe(403);

    const delA = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/bus-pass-navigator/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenA' },
      },
      delA
    );
    expect(delA.statusCode).toBe(200);
  });

  it('enforces backend RBAC for review queue, source ingestion, moderation decisions, appeals, and audit log', async () => {
    const { handler } = makeHandler();

    const citizenQueue = createRes();
    await handler(
      { method: 'GET', url: '/api/bus-pass-navigator/review-queue', headers: { 'x-test-user': 'citizenA' } },
      citizenQueue
    );
    expect(citizenQueue.statusCode).toBe(403);

    const citizenAudit = createRes();
    await handler(
      { method: 'GET', url: '/api/bus-pass-navigator/audit', headers: { 'x-test-user': 'citizenA' } },
      citizenAudit
    );
    expect(citizenAudit.statusCode).toBe(403);

    const newSrc = {
      sourceName: 'KSRTC Kerala Student Concession Portal Guidelines',
      authority: 'Kerala State Road Transport Corporation',
      authorityLevel: 'state',
      jurisdiction: 'Kerala',
      operatorCode: 'KSRTC-KL',
      passCategory: 'student',
      disputeTopic: 'new_application',
      url: 'https://onlineksrtcswift.com/',
      issueDate: '2026-11-20',
      lastCheckedAt: '2026-12-20T09:00:00.000Z',
      reviewIntervalDays: 60,
      bindingNature: 'binding_requirement',
      reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    };

    const ingestRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/sources/ingest',
        headers: { 'x-test-user': 'admin' },
        body: newSrc,
      },
      ingestRes
    );
    expect(ingestRes.statusCode).toBe(201);
    const srcId = ingestRes.body.source.id;

    const dupIngest = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/sources/ingest',
        headers: { 'x-test-user': 'admin' },
        body: newSrc,
      },
      dupIngest
    );
    expect(dupIngest.statusCode).toBe(409);

    const rejectRes = createRes();
    await handler(
      {
        method: 'POST',
        url: `/api/bus-pass-navigator/review-queue/${srcId}/decide`,
        headers: { 'x-test-user': 'reviewer' },
        body: { decision: 'needs_correction', reason: 'Confirm official portal URL domain' },
      },
      rejectRes
    );
    expect(rejectRes.statusCode).toBe(200);
    expect(rejectRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.NEEDS_CORRECTION);

    const appealRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/bus-pass-navigator/appeals',
        headers: { 'x-test-user': 'citizenA' },
        body: { targetId: srcId, rationale: 'Updated official KSRTC Kerala gazette notification attached' },
      },
      appealRes
    );
    expect(appealRes.statusCode).toBe(200);
    expect(appealRes.body.item.reviewStatus).toBe(SOURCE_REVIEW_STATES.AWAITING_VERIFICATION);

    const auditRes = createRes();
    await handler(
      { method: 'GET', url: '/api/bus-pass-navigator/audit', headers: { 'x-test-user': 'admin' } },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit.length).toBeGreaterThanOrEqual(3);
  });

  it('fails closed in deployed environments without salt or Firestore and derives roles strictly', async () => {
    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(resolveBusPassRole({ busPassRole: 'reviewer' })).toBe('reviewer');
    expect(resolveBusPassRole({ role: 'admin' })).toBe('admin');
    expect(resolveBusPassRole({ role: 'citizen' })).toBe('citizen');
    expect(pseudonymousActorRef('user-1', 'salt-1234567890123456')).toMatch(/^bpn-[a-f0-9]{24}$/);

    const store = await getProductionBusPassStore({ NODE_ENV: 'production' });
    expect(store).toBeNull();
  });
});
