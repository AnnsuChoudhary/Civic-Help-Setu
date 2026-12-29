import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { authorities } from '../../../src/features/womenEnterpriseGrantDisclosure/catalog.js';
import { directory, proposalUrl, validProposal } from '../../../src/features/womenEnterpriseGrantDisclosure/engine.js';

const hash = value => createHash('sha256').update(value).digest('hex');
const scopes = Object.values(authorities);
const allowed = (actor, authority) => authority && actor?.ok && actor.role === 'admin' && !!actor.actorId &&
  ['*', authority.state.toLowerCase(), (authority.district || '').toLowerCase(), (authority.municipality || '').toLowerCase()].filter(Boolean)
    .includes(String(actor.jurisdiction || '').toLowerCase());
const exact = (o, keys) => o && typeof o === 'object' && !Array.isArray(o) && Object.keys(o).sort().join() === keys;

export function createProposalHandler({ getDb, verify, rate = createRateLimiter({ limit: 12, windowMs: 60000 }),
  now = () => new Date() }) {
  return async (req, res, body, queue = false) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const limit = rate.take(clientKey(req.headers || {}) || 'unknown');
    if (!limit.allowed) return fail(429, 'Please wait before retrying.');
    try {
      if (queue || body?.action === 'review-proposal') {
        const actor = await verify(req);
        if (!actor?.ok) return fail(actor?.status || 401, 'Sign in required.');
        if (actor.role !== 'admin' || !actor.actorId || !scopes.some(a => allowed(actor, a))) return fail(403, 'Scoped administrator required.');
        const db = await getDb();
        if (!db) return fail(503, 'Review service unavailable.');
        const collection = db.collection('womenEnterpriseGrantProposals');
        if (queue) {
          const scope = String(actor.jurisdiction).toLowerCase();
          const state = scopes.find(a => a.state.toLowerCase() === scope)?.state;
          const query = scope === '*' ? collection : state ? collection.where('state', '==', state) : collection.where('jurisdiction', '==', scopes.find(a => a.district?.toLowerCase() === scope).district);
          const snapshot = await query.limit(100).get();
          return res.status(200).json({ proposals: snapshot.docs.map(d => d.data()).filter(p => allowed(actor, authorities[p.issuer]))
            .map(({ id, issuer, url, status, submittedAt }) => ({ id, issuer, url, status, submittedAt })), limited: snapshot.docs.length === 100 });
        }
        if (!exact(body, 'action,decision,id') || !/^[a-f0-9]{64}$/.test(body.id || '') ||
            !['accepted-for-editorial-review', 'rejected'].includes(body.decision)) return fail(400, 'Invalid review.');
        const result = await db.runTransaction(async tx => {
          const ref = collection.doc(body.id), snap = await tx.get(ref);
          if (!snap.exists) return 'missing';
          const row = snap.data();
          if (!authorities[row.issuer] || !allowed(actor, authorities[row.issuer])) return 'forbidden';
          if (row.status !== 'pending') return row.status === body.decision ? 'ok' : 'conflict';
          const at = now().toISOString();
          tx.update(ref, { status: body.decision, reviewedAt: at });
          tx.create(ref.collection('events').doc('decision'), { action: body.decision, at, reviewer: hash(actor.actorId).slice(0, 20) });
          return 'ok';
        });
        if (result === 'forbidden') return fail(403, 'Outside reviewer jurisdiction.');
        if (result !== 'ok') return fail(409, 'Proposal unavailable or already reviewed.');
        return res.status(200).json({ status: body.decision });
      }
      if (req.method !== 'POST' || !validProposal(body)) return fail(400, 'Use a clean official source link and authority.');
      const url = proposalUrl(body.url, body.issuer);
      if (directory.records.some(r => proposalUrl(r.source.url, r.issuer) === url)) return res.status(200).json({ duplicate: true });
      const db = await getDb();
      if (!db) return fail(503, 'Review service unavailable.');
      const authority = authorities[body.issuer];
      const id = hash(url), ref = db.collection('womenEnterpriseGrantProposals').doc(id);
      const duplicate = await db.runTransaction(async tx => {
        if ((await tx.get(ref)).exists) return true;
        const at = now().toISOString();
        tx.create(ref, { id, issuer: body.issuer, url, state: authority.state, jurisdiction: authority.district || authority.state,
          status: 'pending', submittedAt: at });
        tx.create(ref.collection('events').doc('submission'), { action: 'submitted', at });
        return false;
      });
      return res.status(duplicate ? 200 : 202).json({ duplicate, status: 'site-review' });
    } catch { return fail(503, 'Review service unavailable.'); }
  };
}
