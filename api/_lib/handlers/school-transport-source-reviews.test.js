import { describe, expect, it } from 'vitest';
import { createSchoolTransportSourceReviewHandler } from './school-transport-source-reviews.js';

async function call(handler, method, body) {
  const result = { headers: {} };
  const res = {
    setHeader(k, v) {
      result.headers[k] = v;
    },
    status(status) {
      return {
        json(data) {
          Object.assign(result, { status, data });
        },
      };
    },
  };
  await handler({ method, body, headers: {} }, res);
  return result;
}

describe('school-transport-source-reviews handler (#5608)', () => {
  it('rejects unsupported methods, malformed payloads, and unavailable db cleanly', async () => {
    const handler = createSchoolTransportSourceReviewHandler({ getDb: async () => null });
    const patchRes = await call(handler, 'PATCH', {});
    expect(patchRes.status).toBe(405);
    expect(patchRes.headers['Cache-Control']).toBe('private, no-store');

    const badRes = await call(handler, 'POST', {
      id: 'unknown-source',
      version: 1,
      action: 'submit',
      reason: 'broken',
      revision: 0,
    });
    expect(badRes.status).toBe(400);

    const getRes = await call(handler, 'GET');
    expect(getRes.status).toBe(503);
  });

  it('enforces admin RBAC and jurisdiction boundaries on publish/withhold', async () => {
    const citizenHandler = createSchoolTransportSourceReviewHandler({
      getDb: async () => null,
      verify: async () => ({
        ok: true,
        actorId: 'resident-1',
        role: 'citizen',
        jurisdiction: 'India',
      }),
    });
    const resCitizen = await call(citizenHandler, 'POST', {
      id: 'morth-parivahan-vahan',
      version: 1,
      action: 'publish',
      reason: 'verified',
      revision: 0,
    });
    expect(resCitizen.status).toBe(403);

    const wrongStateAdmin = createSchoolTransportSourceReviewHandler({
      getDb: async () => null,
      verify: async () => ({
        ok: true,
        actorId: 'admin-goa',
        role: 'admin',
        jurisdiction: 'Goa',
      }),
    });
    const resWrongState = await call(wrongStateAdmin, 'POST', {
      id: 'morth-parivahan-vahan',
      version: 1,
      action: 'withhold',
      reason: 'conflict',
      revision: 0,
    });
    expect(resWrongState.status).toBe(403);
  });
});
