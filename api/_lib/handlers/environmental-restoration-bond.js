import { createHash, randomUUID } from 'node:crypto';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { defaultVerifyStudentGrievanceActor } from './student-grievance-reports.js';
import { DOCUMENTS, SOURCES } from '../../../src/features/environmentalRestorationBond/catalog.js';
import { FLAG_REASONS, REVIEW_DECISIONS, officialUrl, sourceHealth } from '../../../src/features/environmentalRestorationBond/engine.js';

const limiter = createRateLimiter({ limit: 20, windowMs: 60000 });
const documentIds = new Set(DOCUMENTS.map(d => d.id));
const healthCache = new Map();
const MAX_SOURCE_BYTES = 8 * 1024 * 1024;

async function probeSource(source, fetchSource) {
  const url = officialUrl(source.url);
  if (!url) return { state: 'unavailable' };
  const response = await fetchSource(url.split('#')[0], { method: 'GET', redirect: 'error', signal: AbortSignal.timeout(5000) });
  if (!response.ok || !response.body) return { state: 'unavailable' };
  const reader = response.body.getReader();
  const hash = createHash('sha256');
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_SOURCE_BYTES) { await reader.cancel(); return { state: 'unavailable' }; }
    hash.update(value);
  }
  if (!size) return { state: 'unavailable' };
  const observedChecksum = hash.digest('hex');
  return source.checksum && observedChecksum !== source.checksum
    ? { state: 'changed', observedChecksum } : { state: 'reachable' };
}

async function recordReview(db, documentId, reason, at, origin, fingerprint = null) {
  const id = createHash('sha256').update(JSON.stringify([documentId, reason, ...(fingerprint ? [fingerprint] : [])])).digest('hex');
  const ref = db.collection('environmentalRestorationReviews').doc(id);
  await db.runTransaction(async tx => {
    const doc = await tx.get(ref);
    if (!doc.exists) {
      tx.create(ref, { documentId, reason, origin, fingerprint, status: 'pending', revision: 1, createdAt: at });
      tx.create(ref.collection('events').doc(randomUUID()), { action: 'submitted', at });
    }
  });
  return id;
}

export function createRestorationBondHandler({
  database = getFirestoreAdmin, verify = defaultVerifyStudentGrievanceActor,
  fetchSource = globalThis.fetch, rateLimiter = limiter, now = () => new Date(),
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const rate = rateLimiter.take(clientKey(req.headers || {}));
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      return res.status(429).json({ error: 'Try again later.' });
    }
    const view = new URL(req.url || '/', 'https://localhost').searchParams.get('view');
    try {
      if (req.method === 'GET' && view === 'health') {
        const checks = await Promise.all(SOURCES.map(async source => {
          const cached = healthCache.get(source.id);
          if (cached && now().getTime() - cached.time < 300000) return cached.result;
          let probe = { state: 'unavailable' };
          try {
            probe = await probeSource(source, fetchSource);
          } catch { /* An unsuccessful probe does not establish a document finding. */ }
          const result = { sourceId: source.id, ...probe, checkedAt: now().toISOString() };
          const stale = sourceHealth(source, result.checkedAt).state === 'stale';
          if (probe.state === 'changed' || stale) {
            try {
              const db = await database();
              const document = DOCUMENTS.find(d => d.sourceId === source.id);
              if (db && document) {
                await recordReview(db, document.id, probe.state === 'changed' ? 'source-changed' : 'source-stale',
                  result.checkedAt, 'source-check', probe.observedChecksum || source.lastVerifiedAt);
                result.reviewQueue = 'recorded';
              } else result.reviewQueue = 'unavailable';
            } catch { result.reviewQueue = 'unavailable'; }
          }
          healthCache.set(source.id, { time: now().getTime(), result });
          return result;
        }));
        return res.status(200).json({ checks });
      }
      if (req.method === 'POST') {
        const body = req.body || {};
        if (Object.keys(body).sort().join(',') !== 'documentId,reason' ||
            !documentIds.has(body.documentId) || !FLAG_REASONS.includes(body.reason)) {
          return res.status(400).json({ error: 'Choose a catalog document and a supported reason.' });
        }
        const db = await database();
        if (!db) return res.status(503).json({ error: 'Review service unavailable.' });
        const id = await recordReview(db, body.documentId, body.reason, now().toISOString(), 'reader');
        return res.status(202).json({ id, status: 'recorded' });
      }
      if (!['GET', 'PATCH'].includes(req.method) || (req.method === 'GET' && view !== 'queue')) {
        return res.status(405).json({ error: 'Method unavailable.' });
      }
      const actor = await verify(req);
      if (!actor.ok) return res.status(actor.status || 401).json({ error: 'Authentication required.' });
      if (actor.role !== 'admin') return res.status(403).json({ error: 'Editor access required.' });
      const db = await database();
      if (!db) return res.status(503).json({ error: 'Review service unavailable.' });
      const collection = db.collection('environmentalRestorationReviews');
      if (req.method === 'GET') {
        const snapshot = await collection.where('status', '==', 'pending').limit(100).get();
        return res.status(200).json({ items: snapshot.docs.map(doc => ({
          id: doc.id, documentId: doc.data().documentId, reason: doc.data().reason, revision: doc.data().revision,
          origin: doc.data().origin, createdAt: doc.data().createdAt, fingerprint: doc.data().fingerprint,
        })) });
      }
      const { id, revision, decision } = req.body || {};
      if (typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id) ||
          !Number.isSafeInteger(revision) || revision < 1 || !REVIEW_DECISIONS.includes(decision)) {
        return res.status(400).json({ error: 'Invalid review decision.' });
      }
      const ref = collection.doc(id);
      const updated = await db.runTransaction(async tx => {
        const doc = await tx.get(ref);
        if (!doc.exists || doc.data().status !== 'pending' || doc.data().revision !== revision) return false;
        const at = now().toISOString();
        tx.update(ref, { status: 'reviewed', revision: revision + 1, decision, reviewedAt: at });
        tx.create(ref.collection('events').doc(randomUUID()), { action: decision, at, actorId: actor.actorId });
        return true;
      });
      return res.status(updated ? 200 : 409).json({ updated });
    } catch {
      return res.status(503).json({ error: 'Review service unavailable.' });
    }
  };
}

export default createRestorationBondHandler();
