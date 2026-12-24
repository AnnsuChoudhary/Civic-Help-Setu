import { describe, it, expect } from 'vitest';
import {
  createDataQualityLineageHandler,
  pseudonymousActorRef,
  resolveActorSalt,
  resolveDataQualityRole,
} from '../api/_lib/handlers/data-quality-lineage.js';
import { createMemoryDataQualityPortalStore } from '../api/_lib/dataQualityPortalStore.js';
import { CORRECTION_REQUEST_STATUSES, SOURCE_REVIEW_STATES } from '../src/data/dataQualityPortalData.js';
import {
  PII_INFECTED_CORRECTION_PAYLOAD,
  VALID_CORRECTION_PREPARATION,
  VALID_DATASET_REGISTRATION,
} from '../src/data/__fixtures__/dataQualityPortalFixtures.js';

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
  const store = overrides.store || createMemoryDataQualityPortalStore();
  return {
    store,
    handler: createDataQualityLineageHandler({
      verifyActor: fakeVerify,
      getStore: () => store,
      readLimiter: allowAll,
      publicWriteLimiter: allowAll,
      actorWriteLimiter: allowAll,
      actorSalt: 'data-quality-test-salt-with-entropy-5678',
      now: () => '2026-12-24T09:00:00.000Z',
      ...overrides,
    }),
  };
}

describe('data-quality-lineage API (#4906)', () => {
  it('serves health, datasets with provenance, immutable versions, reproducible validation, and diffs without sign-in', async () => {
    const { handler } = makeHandler();

    const health = createRes();
    await handler({ method: 'GET', url: '/api/data-quality-lineage' }, health);
    expect(health.statusCode).toBe(200);
    expect(health.body.ok).toBe(true);
    expect(health.body.nonModificationNotice.body).toContain('never modifies official source datasets');

    const dsRes = createRes();
    await handler({ method: 'GET', url: '/api/data-quality-lineage/datasets' }, dsRes);
    expect(dsRes.statusCode).toBe(200);
    expect(dsRes.body.datasets.length).toBeGreaterThanOrEqual(5);

    const verRes = createRes();
    await handler(
      { method: 'GET', url: '/api/data-quality-lineage/datasets/ds-lgd-local-body-codes/versions' },
      verRes
    );
    expect(verRes.statusCode).toBe(200);
    expect(verRes.body.versions.every((v) => v.integrity.valid)).toBe(true);

    const valRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/validate',
        body: {
          datasetId: 'ds-lgd-local-body-codes',
          versionId: 'ds-lgd-local-body-codes@v1.2.0',
          baselineVersionId: 'ds-lgd-local-body-codes@v1.1.0',
        },
      },
      valRes
    );
    expect(valRes.statusCode).toBe(200);
    expect(valRes.body.report.confirmedErrors.length).toBeGreaterThan(0);
    expect(valRes.body.report.statisticalAnomalies.length).toBeGreaterThan(0);

    const cmpRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/compare',
        body: {
          datasetId: 'ds-municipal-water-quality-samples',
          versionIdA: 'ds-municipal-water-quality-samples@v1.0',
          versionIdB: 'ds-municipal-water-quality-samples@v2.0',
        },
      },
      cmpRes
    );
    expect(cmpRes.statusCode).toBe(200);
    expect(cmpRes.body.comparison.schemaDiff.changed).toBe(true);
  });

  it('registers datasets, appends immutable versions, and blocks overwriting existing versions or PII/raw bytes', async () => {
    const { handler } = makeHandler();

    const regRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/datasets',
        body: VALID_DATASET_REGISTRATION,
      },
      regRes
    );
    expect(regRes.statusCode).toBe(201);
    expect(regRes.body.dataset.versions[0].contentChecksum).toMatch(/^[a-f0-9]{64}$/);

    // Attempting to overwrite existing immutable version returns 409
    const overwriteRes = createRes();
    await handler(
      {
        method: 'POST',
        url: `/api/data-quality-lineage/datasets/${VALID_DATASET_REGISTRATION.id}/versions`,
        body: { versionLabel: 'v1.0.0', rows: VALID_DATASET_REGISTRATION.rows },
      },
      overwriteRes
    );
    expect(overwriteRes.statusCode).toBe(409);
    expect(overwriteRes.body.code).toBe('immutable_version_conflict');

    // Appending new successor version succeeds
    const appendRes = createRes();
    await handler(
      {
        method: 'POST',
        url: `/api/data-quality-lineage/datasets/${VALID_DATASET_REGISTRATION.id}/versions`,
        body: {
          versionLabel: 'v1.1.0',
          changeSummary: 'Added DEP-1004',
          rows: [...VALID_DATASET_REGISTRATION.rows, { depot_code: 'DEP-1004', state_code: '27', low_floor_buses: 60 }],
        },
      },
      appendRes
    );
    expect(appendRes.statusCode).toBe(201);
    expect(appendRes.body.dataset.versions).toHaveLength(2);

    // Reject PII and raw base64 data URLs
    const piiRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/corrections',
        body: PII_INFECTED_CORRECTION_PAYLOAD,
      },
      piiRes
    );
    expect(piiRes.statusCode).toBe(400);
    expect(piiRes.body.code).toBe('pii_rejected');

    const rawRes = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/corrections',
        body: { ...VALID_CORRECTION_PREPARATION, attachment: 'data:application/pdf;base64,AAAA' },
      },
      rawRes
    );
    expect(rawRes.statusCode).toBe(400);
    expect(rawRes.body.code).toBe('raw_bytes_rejected');
  });

  it('supports correction request submission, duplicate suppression, and rate limiting', async () => {
    const { handler } = makeHandler();
    const res1 = createRes();
    await handler(
      { method: 'POST', url: '/api/data-quality-lineage/corrections', body: VALID_CORRECTION_PREPARATION },
      res1
    );
    expect(res1.statusCode).toBe(201);

    const dup = createRes();
    await handler(
      { method: 'POST', url: '/api/data-quality-lineage/corrections', body: VALID_CORRECTION_PREPARATION },
      dup
    );
    expect(dup.statusCode).toBe(409);

    const limited = makeHandler({ publicWriteLimiter: denyAll }).handler;
    const rateRes = createRes();
    await limited(
      { method: 'POST', url: '/api/data-quality-lineage/corrections', body: VALID_CORRECTION_PREPARATION },
      rateRes
    );
    expect(rateRes.statusCode).toBe(429);
    expect(rateRes.headers['retry-after']).toBe('20');
  });

  it('strictly isolates private actor drafts and enforces reviewer/admin RBAC with hash-chained audit', async () => {
    const { handler } = makeHandler();

    const guestDraft = createRes();
    await handler({ method: 'GET', url: '/api/data-quality-lineage/drafts' }, guestDraft);
    expect(guestDraft.statusCode).toBe(401);

    const createA = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/drafts',
        headers: { 'x-test-user': 'citizenA' },
        body: { correction: VALID_CORRECTION_PREPARATION, summaryDraft: 'Citizen A note' },
      },
      createA
    );
    expect(createA.statusCode).toBe(201);
    const draftId = createA.body.draft.id;

    // Citizen B cannot read or delete Citizen A's draft
    const readB = createRes();
    await handler(
      {
        method: 'GET',
        url: `/api/data-quality-lineage/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      readB
    );
    expect(readB.statusCode).toBe(403);

    const delB = createRes();
    await handler(
      {
        method: 'DELETE',
        url: `/api/data-quality-lineage/drafts/${draftId}`,
        headers: { 'x-test-user': 'citizenB' },
      },
      delB
    );
    expect(delB.statusCode).toBe(403);

    // Citizen cannot access moderation queue or audit log
    const citizenQueue = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/data-quality-lineage/review-queue',
        headers: { 'x-test-user': 'citizenA' },
      },
      citizenQueue
    );
    expect(citizenQueue.statusCode).toBe(403);

    // Admin cannot approve dataset with Unknown licence
    const unknownApprove = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/review-queue/ds-cpgrams-disposal-turnaround/decide',
        headers: { 'x-test-user': 'admin' },
        body: {
          targetKind: 'dataset',
          decision: SOURCE_REVIEW_STATES.APPROVED,
          reason: 'Attempting approval despite Unknown licence',
        },
      },
      unknownApprove
    );
    expect(unknownApprove.statusCode).toBe(409);

    // Reviewer can transition correction request status and produce hash-chained audit
    const modCorr = createRes();
    await handler(
      {
        method: 'POST',
        url: '/api/data-quality-lineage/review-queue/dqcr-2026-101/decide',
        headers: { 'x-test-user': 'reviewer' },
        body: {
          targetKind: 'correction_request',
          decision: CORRECTION_REQUEST_STATUSES.ACKNOWLEDGED,
          reason: 'Acknowledged by LGD nodal reviewer',
        },
      },
      modCorr
    );
    expect(modCorr.statusCode).toBe(200);
    expect(modCorr.body.auditEntry.entryHash).toMatch(/^[a-f0-9]{64}$/);

    const auditRes = createRes();
    await handler(
      {
        method: 'GET',
        url: '/api/data-quality-lineage/audit',
        headers: { 'x-test-user': 'admin' },
      },
      auditRes
    );
    expect(auditRes.statusCode).toBe(200);
    expect(auditRes.body.audit.length).toBeGreaterThanOrEqual(1);
  });

  it('fails closed in deployed env without salt or storage and resolves roles from publicMetadata', async () => {
    expect(resolveActorSalt({ NODE_ENV: 'production' })).toBeNull();
    expect(resolveDataQualityRole({ dataQualityRole: 'reviewer' })).toBe('reviewer');
    expect(resolveDataQualityRole({ role: 'admin' })).toBe('admin');
    expect(resolveDataQualityRole({ role: 'citizen' })).toBe('citizen');
    expect(pseudonymousActorRef('u1', 'salt-1234567890123456')).toMatch(/^dqp-[a-f0-9]{24}$/);

    const unavailable = makeHandler({ getStore: () => null }).handler;
    const res = createRes();
    await unavailable({ method: 'GET', url: '/api/data-quality-lineage' }, res);
    expect(res.statusCode).toBe(503);
  });
});
