import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { createOfficeTokenDisruptionHandler } from '../api/_lib/handlers/office-token-disruption-monitor.js';
import {
  InMemoryOfficeTokenDisruptionStore,
  resetDefaultOfficeTokenDisruptionStoreForTests,
} from '../api/_lib/officeTokenDisruptionStore.js';
import { createRateLimiter } from '../api/_lib/abuseGuard.js';

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) {
      this.headers[k] = v;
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

const NOW = '2026-12-23T09:00:00.000Z';

describe('Office Token & Disruption Monitor API + Route Regression (#4353)', () => {
  let store;
  let handler;

  const call = async (method, url, { token, body, ip = '198.51.100.10' } = {}) => {
    const res = createMockRes();
    await handler(
      {
        method,
        url,
        headers: {
          'x-real-ip': ip,
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body,
      },
      res
    );
    return res;
  };

  beforeEach(() => {
    resetDefaultOfficeTokenDisruptionStoreForTests();
    store = new InMemoryOfficeTokenDisruptionStore();
    handler = createOfficeTokenDisruptionHandler({
      getStore: async () => store,
      now: () => NOW,
      readLimiter: createRateLimiter({ limit: 100, windowMs: 60000 }),
      writeLimiter: createRateLimiter({ limit: 15, windowMs: 60000 }),
      verifyActor: async (req) => {
        const auth = req.headers?.authorization;
        if (!auth) return { ok: false, status: 401, error: 'Authentication required.' };
        if (auth === 'Bearer citizen-a') return { ok: true, actorId: 'cit-a', role: 'citizen', jurisdiction: '*' };
        if (auth === 'Bearer citizen-b') return { ok: true, actorId: 'cit-b', role: 'citizen', jurisdiction: '*' };
        if (auth === 'Bearer admin-all') return { ok: true, actorId: 'adm-1', role: 'admin', jurisdiction: '*' };
        if (auth === 'Bearer admin-kerala') return { ok: true, actorId: 'adm-2', role: 'admin', jurisdiction: 'Kerala' };
        return { ok: false, status: 401, error: 'Invalid token.' };
      },
    });
  });

  it('serves health and filtered public records without authentication', async () => {
    const health = await call('GET', '/api/office-token-disruption-monitor');
    expect(health.statusCode).toBe(200);
    expect(health.body.status).toBe('healthy');

    const records = await call('GET', '/api/office-token-disruption-monitor/records?authorityLevel=central');
    expect(records.statusCode).toBe(200);
    expect(records.body.items).toHaveLength(1);
    expect(records.body.items[0].authorityLevel).toBe('central');
    expect(records.body.items[0]).not.toHaveProperty('privateDrafts');
  });

  it('enforces PII rejection, duplicate protection, non-submission notice, and rate limiting on disruption intake', async () => {
    const list = await call('GET', '/api/office-token-disruption-monitor/records');
    const targetId = list.body.items[0].id;

    const pii = await call('POST', '/api/office-token-disruption-monitor/disruptions', {
      body: {
        recordId: targetId,
        visitDate: '2026-12-22',
        category: 'portal_or_biometric_outage',
        summary: 'Email test@example.org for biometric outage.',
      },
    });
    expect(pii.statusCode).toBe(400);

    const payload = {
      recordId: targetId,
      visitDate: '2026-12-22',
      category: 'portal_or_biometric_outage',
      summary: 'Biometric terminal at counter 2 paused for 45 minutes.',
    };
    const ok = await call('POST', '/api/office-token-disruption-monitor/disruptions', { body: payload });
    expect(ok.statusCode).toBe(201);
    expect(ok.body.officialSubmissionOccurred).toBe(false);

    const dup = await call('POST', '/api/office-token-disruption-monitor/disruptions', { body: payload });
    expect(dup.statusCode).toBe(409);

    // Rate limit enforcement (15 writes/min)
    let limited = null;
    for (let i = 0; i < 20; i += 1) {
      const r = await call('POST', '/api/office-token-disruption-monitor/disruptions', {
        ip: '203.0.113.55',
        body: { ...payload, summary: `Repeated server disruption observation #${i} in afternoon.` },
      });
      if (r.statusCode === 429) {
        limited = r;
        break;
      }
    }
    expect(limited).not.toBeNull();
    expect(limited.statusCode).toBe(429);
  });

  it('prevents cross-account leakage of private drafts and evidence references', async () => {
    const anon = await call('GET', '/api/office-token-disruption-monitor/private-drafts');
    expect(anon.statusCode).toBe(401);

    const savedA = await call('POST', '/api/office-token-disruption-monitor/private-drafts', {
      token: 'citizen-a',
      body: {
        draftId: 'draft-a-1',
        recordId: 'central--delhi--psk-ito-herald-house--passport-counter',
        notes: 'Private visit note for user A',
        evidenceItems: [
          {
            evidenceId: 'ev-1111',
            sanitizedName: 'evidence-1111.txt',
            mimeType: 'text/plain',
            strippedSize: 120,
            metadataStripped: 'full',
          },
        ],
      },
    });
    expect(savedA.statusCode).toBe(201);

    const listA = await call('GET', '/api/office-token-disruption-monitor/private-drafts', {
      token: 'citizen-a',
    });
    expect(listA.body.drafts).toHaveLength(1);

    const listB = await call('GET', '/api/office-token-disruption-monitor/private-drafts', {
      token: 'citizen-b',
    });
    expect(listB.statusCode).toBe(200);
    expect(listB.body.drafts).toHaveLength(0);
  });

  it('enforces backend RBAC, jurisdiction scope, conflict checks, and audit logging on moderation', async () => {
    const citQueue = await call('GET', '/api/office-token-disruption-monitor/review-queue', {
      token: 'citizen-a',
    });
    expect(citQueue.statusCode).toBe(403);

    const conflictId = 'district--delhi--south-collectorate--edistrict-certificate-counter';
    const wrongJurisdiction = await call(
      'POST',
      `/api/office-token-disruption-monitor/review-queue/${conflictId}/decision`,
      {
        token: 'admin-kerala',
        body: { nextState: 'approved', resolutionNote: 'Outside scope' },
      }
    );
    expect(wrongJurisdiction.statusCode).toBe(403);

    const conflictBlocked = await call(
      'POST',
      `/api/office-token-disruption-monitor/review-queue/${conflictId}/decision`,
      {
        token: 'admin-all',
        body: { nextState: 'approved' },
      }
    );
    expect(conflictBlocked.statusCode).toBe(409);

    const approved = await call(
      'POST',
      `/api/office-token-disruption-monitor/review-queue/${conflictId}/decision`,
      {
        token: 'admin-all',
        body: { nextState: 'approved', resolutionNote: 'Confirmed 12:15 cutoff with SDM Saket circular.' },
      }
    );
    expect(approved.statusCode).toBe(200);
    expect(approved.body.record.reviewState).toBe('approved');

    const audit = await call('GET', '/api/office-token-disruption-monitor/audit-log', {
      token: 'admin-all',
    });
    expect(audit.statusCode).toBe(200);
    expect(audit.body.entries.length).toBeGreaterThan(0);
  });

  it('integrates with App.jsx, api/[...path].js, and Navbar.jsx without breaking existing routes', () => {
    const appSrc = readFileSync('src/App.jsx', 'utf8');
    const apiSrc = readFileSync('api/[...path].js', 'utf8');
    const navSrc = readFileSync('src/components/Navbar.jsx', 'utf8');

    expect(appSrc).toContain('/office-token-monitor');
    expect(appSrc).toContain('/counter-disruption-monitor');
    expect(appSrc).toContain('/office-service-hours');
    expect(appSrc).toContain('/counter-appointments');
    expect(appSrc).toContain('/nearby');
    expect(apiSrc).toContain('"office-token-disruption-monitor"');
    expect(navSrc).toContain('/office-token-monitor');
  });
});
