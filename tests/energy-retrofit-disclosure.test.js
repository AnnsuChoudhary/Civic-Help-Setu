import { describe, expect, it } from 'vitest';
import { createEnergyRetrofitSourceReviewHandler } from '../api/_lib/handlers/energy-retrofit-source-reviews.js';
import { SOURCE_DIRECTORY } from '../src/features/publicBuildingEnergyRetrofit/catalog.js';
import { checkEnergyRetrofitSources } from '../scripts/check-energy-retrofit-sources.mjs';
import { invoke, testDatabase } from './municipalChecklistFixture.js';

const flag = {
  id: 'bee-public-buildings',
  version: 1,
  revision: 0,
  action: 'submit',
  reason: 'conflict',
};
const verify = { ...flag, action: 'publish', reason: 'verified' };
const editor = { ok: true, role: 'admin', jurisdiction: 'India', actorId: 'test-energy-editor' };

const apiFor = (db, actor = editor, options = {}) =>
  createEnergyRetrofitSourceReviewHandler({
    getDb: async () => db,
    verify: async () => actor,
    now: () => new Date('2026-12-29T02:00:00Z'),
    ...options,
  });

describe('energy retrofit source reviews API, dispatcher & health script (#5607)', () => {
  it('checks official portals with HEAD, manual redirects, and flags stale/unreachable responses without auto-publishing', async () => {
    const requests = [];
    const queue = await checkEnergyRetrofitSources(async (url, options) => {
      requests.push(options);
      if (url.includes('eprocure')) throw new Error('network down');
      if (url.includes('cpwd')) return new Response(null, { status: 302 });
      return new Response(null, { headers: { 'content-type': 'text/html' } });
    }, '2026-12-28');

    expect(queue.map((q) => q.id)).toEqual(['cpwd-engineering-standards', 'cppp-procurement-portal']);
    expect(requests.every((r) => r.method === 'HEAD' && r.redirect === 'manual')).toBe(true);
  });

  it('deduplicates flags, enforces transactional revisions, pseudonymizes audit actors, and withholds changed source versions', async () => {
    const db = testDatabase();
    const api = apiFor(db);

    const [a, b] = await Promise.all([invoke(api, flag), invoke(api, JSON.stringify(flag))]);
    expect(a.payload).toEqual(b.payload);
    expect(a.payload.review.pending).toEqual(['conflict']);

    // Stale revision 0 fails with 409 after flag moved revision to 1
    expect((await invoke(api, verify)).code).toBe(409);

    const withheld = await invoke(api, { ...flag, action: 'withhold', revision: 1 });
    expect(withheld.payload.review.publication).toBe('withheld');

    const verified = await invoke(api, { ...verify, revision: 2 });
    expect(verified.payload.review).toMatchObject({ pending: [], revision: 3, checked: '2026-12-29' });

    const fetched = (await invoke(apiFor(db))).payload;
    expect(fetched.reviews).toContainEqual(verified.payload.review);
    expect(JSON.stringify(fetched.reviews)).not.toMatch(/actor|digest|fingerprint/i);
    expect(JSON.stringify([...db.rows.values()])).not.toContain('test-energy-editor');

    // Digest mismatch / version change automatically withholds record
    const row = SOURCE_DIRECTORY.find((r) => r.id === flag.id);
    const changed = apiFor(db, editor, { records: [{ ...row, version: 2 }] });
    expect((await invoke(changed)).payload.reviews[0]).toMatchObject({
      publication: 'withheld',
      pending: ['changed'],
    });
  });

  it('enforces permission boundaries (401/403), input validation (400), rate limits (429), and dispatcher routing', async () => {
    const db = testDatabase();
    for (const actor of [{ ok: false }, { ...editor, role: 'citizen' }, { ...editor, jurisdiction: 'Goa' }]) {
      const api = apiFor(db, actor);
      for (const body of [verify, { ...flag, action: 'withhold' }]) {
        expect((await invoke(api, body)).code).toBe(actor.ok ? 403 : 401);
      }
    }
    for (const patch of [{ note: 'free text' }, { id: 'bad' }, { reason: 'other' }, { version: 9 }, { revision: -1 }]) {
      expect((await invoke(apiFor(db), { ...flag, ...patch })).code).toBe(400);
    }
    expect(db.rows.size).toBe(0);

    const limit = { take: () => ({ allowed: false, retryAfterSeconds: 60 }) };
    const limitedApi = apiFor(null, editor, { rate: limit, readLimit: limit });
    expect((await invoke(limitedApi)).code).toBe(429);
    expect((await invoke(limitedApi, flag)).code).toBe(429);

    const { createApiDispatcher } = await import('../api/[...path].js');
    const dispatch = createApiDispatcher({ gatewayMiddleware: null, backpressureMiddleware: null });
    const route = (req, res) => dispatch({ ...req, url: '/api/energy-retrofit-source-reviews' }, res);
    expect((await invoke(route, {})).code).toBe(400);
  }, 30000);
});
