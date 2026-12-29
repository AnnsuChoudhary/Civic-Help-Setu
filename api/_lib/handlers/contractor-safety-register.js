/* global process */
import { createHash } from 'node:crypto';
import { clientKey, createRateLimiter } from '../abuseGuard.js';
import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { bearerToken } from '../firebaseToken.js';
import { resolveRole } from '../../../src/services/roleService.js';
import { istDay } from '../../../src/services/issue2356ScholarshipAlertService.js';
import {
  flagReasons, jurisdiction, validId, validObservation, validOfficial, validRelation, sameScope,
} from '../../../src/features/contractorSafetyRegister/model.js';

const writeLimit = createRateLimiter({ limit: 20, windowMs: 60000 });
const readLimit = createRateLimiter({ limit: 120, windowMs: 60000 });
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const canonical = obj => Object.fromEntries(Object.keys(obj).sort().map(k => [k, obj[k]]));
const normalizedPlace = value => value.toLowerCase();
const exact = (obj, keys) => !!obj && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).sort().join() === [...keys].sort().join();
const inScope = (actor, row) => {
  const scope = actor?.jurisdiction?.trim().toLowerCase();
  return !!scope && (scope === '*' || scope === row.state.toLowerCase() || scope === jurisdiction(row).toLowerCase());
};
async function identifyReviewer(req) {
  const token = bearerToken(req.headers || {});
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!token) return { ok: false, status: 401 };
  if (!secretKey) return { ok: false, status: 503 };
  try {
    const { verifyToken, createClerkClient } = await import('@clerk/backend');
    const claims = await verifyToken(token, { secretKey });
    if (!claims.sub || !claims.sid) return { ok: false, status: 401 };
    const clerk = createClerkClient({ secretKey });
    const session = await clerk.sessions.getSession(claims.sid);
    if (session.status !== 'active' || session.userId !== claims.sub) return { ok: false, status: 401 };
    const user = await clerk.users.getUser(claims.sub);
    return { ok: true, id: claims.sub, role: resolveRole(user.publicMetadata),
      jurisdiction: typeof user.publicMetadata?.jurisdiction === 'string' ? user.publicMetadata.jurisdiction : '' };
  } catch { return { ok: false, status: 401 }; }
}
function queryOf(req) {
  try { return new URL(req.url || '', 'https://local.invalid').searchParams; }
  catch { return new URLSearchParams(); }
}
function publicRecord(row, head) {
  const { id, seriesId, authority, state, district, municipality, documentRef, contractRef,
    contractorRef, incidentRef, kind, category, measure, sourceUrl, published, effective, recordState,
    version, previousId, relatedId, checked, verifiedAt } = row;
  return { id, seriesId, authority, state, district, municipality, documentRef, contractRef,
    contractorRef, incidentRef, kind, category, measure, sourceUrl, published, effective, recordState,
    version, previousId, relatedId, checked, verifiedAt, superseded: head?.id !== id };
}
function publicReport(row) {
  const { id, state, district, municipality, category, observedOn, status, submittedAt, reviewedAt } = row;
  return { id, state, district, municipality, category, observedOn, status, submittedAt, reviewedAt: reviewedAt || null };
}
function queueRow(row) {
  if (row.type !== 'source-flag') return publicReport(row);
  const { id, type, state, district, municipality, recordId, reason, status, submittedAt } = row;
  return { id, type, state, district, municipality, recordId, reason, status, submittedAt };
}

export function createContractorSafetyHandler({
  connect = getFirestoreAdmin, identify = identifyReviewer, now = () => new Date(),
  writes = writeLimit, reads = readLimit,
} = {}) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const fail = (code, error) => res.status(code).json({ error });
    const limit = (req.method === 'GET' ? reads : writes).take(clientKey(req.headers || {}) || 'unknown');
    if (!limit.allowed) {
      res.setHeader('Retry-After', String(limit.retryAfterSeconds));
      return fail(429, 'Please wait before retrying.');
    }
    if (!['GET', 'POST'].includes(req.method)) return fail(405, 'Method unavailable.');
    const query = queryOf(req);
    const view = query.get('view') || 'records';
    let body = req.body;
    if (typeof body === 'string') {
      if (body.length > 3000) return fail(413, 'Request too large.');
      try { body = JSON.parse(body); } catch { return fail(400, 'Invalid JSON.'); }
    }
    const action = body?.action;
    let actor;
    if ((req.method === 'GET' && view === 'queue') ||
        (req.method === 'POST' && ['publish-record', 'review'].includes(action))) {
      try { actor = await identify(req); } catch { actor = null; }
      if (!actor?.ok) return fail(actor?.status || 401, 'Reviewer sign-in required.');
      if (actor.role !== 'admin' || !actor.id || !actor.jurisdiction?.trim()) return fail(403, 'Scoped administrator access required.');
    }
    const at = now();
    const day = istDay(at);
    if (req.method === 'GET') {
      if (!['records', 'record', 'observations', 'queue'].includes(view) ||
          (view === 'record' && !validId(query.get('id'))) ||
          (query.has('after') && !validId(query.get('after')))) return fail(400, 'Invalid view or cursor.');
    } else if (action === 'submit') {
      if (!exact(body, ['action', 'observation']) || !validObservation(body.observation, day)) {
        return fail(400, 'Check the broad location, category, date and consent.');
      }
    } else if (action === 'flag-record') {
      if (!exact(body, ['action', 'id', 'reason']) || !validId(body.id) || !Object.hasOwn(flagReasons, body.reason)) {
        return fail(400, 'Invalid source flag.');
      }
    } else if (action === 'publish-record') {
      if (!exact(body, ['action', 'record']) || !validOfficial(body.record, day)) return fail(400, 'Invalid source record.');
      if (!inScope(actor, body.record)) return fail(403, 'Outside your jurisdiction.');
    } else if (action === 'review') {
      if (!exact(body, ['action', 'id', 'decision']) || !validId(body.id) ||
          !['published', 'rejected', 'resolved'].includes(body.decision)) return fail(400, 'Invalid review.');
    } else return fail(400, 'Invalid action.');

    try {
      const db = await connect();
      if (!db) return fail(503, 'Register unavailable.');
      const records = db.collection('contractorSafetyRecords');
      const heads = db.collection('contractorSafetyHeads');
      const reports = db.collection('contractorSafetyObservations');
      if (req.method === 'GET') {
        if (view === 'record') {
          const snap = await records.doc(query.get('id')).get();
          if (!snap.exists) return fail(404, 'Linked record unavailable.');
          const row = snap.data();
          const head = await heads.doc(row.seriesId).get();
          return res.status(200).json({ row: publicRecord(row, head.data()) });
        }
        let list = view === 'records' ? records : reports.where('status', '==', view === 'queue' ? 'pending' : 'published');
        list = list.orderBy('__name__');
        if (query.has('after')) list = list.startAfter(query.get('after'));
        const snapshot = await list.limit(51).get();
        const page = snapshot.docs.slice(0, 50);
        const next = snapshot.docs.length > 50 ? page.at(-1).id : null;
        let rows = page.map(doc => doc.data());
        if (view === 'records') {
          const refs = rows.map(row => heads.doc(row.seriesId));
          const current = refs.length ? await db.getAll(...refs) : [];
          rows = rows.map((row, i) => publicRecord(row, current[i]?.data()));
        } else {
          if (view === 'queue') rows = rows.filter(row => inScope(actor, row));
          rows = rows.map(view === 'queue' ? queueRow : publicReport);
        }
        return res.status(200).json({ rows, next });
      }
      if (action === 'submit') {
        const observation = { ...body.observation };
        delete observation.consent;
        const id = hash(canonical({ ...observation, district: normalizedPlace(observation.district),
          municipality: normalizedPlace(observation.municipality) }));
        const ref = reports.doc(id);
        const result = await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (snap.exists) return { id, status: snap.data().status, duplicate: true };
          const submittedAt = at.toISOString();
          tx.create(ref, { ...observation, id, status: 'pending', submittedAt });
          tx.create(ref.collection('events').doc('submitted'), { action: 'submitted', at: submittedAt });
          return { id, status: 'pending', duplicate: false };
        });
        return res.status(202).json(result);
      }
      if (action === 'flag-record') {
        const id = hash(['source-flag', body.id, body.reason]);
        const ref = reports.doc(id);
        const result = await db.runTransaction(async tx => {
          const source = await tx.get(records.doc(body.id));
          const existing = await tx.get(ref);
          if (!source.exists) return 'missing';
          if (existing.exists) return 'duplicate';
          const { state, district, municipality } = source.data();
          const submittedAt = at.toISOString();
          tx.create(ref, { id, type: 'source-flag', state, district, municipality, recordId: body.id,
            reason: body.reason, status: 'pending', submittedAt });
          tx.create(ref.collection('events').doc('submitted'), { action: 'submitted', at: submittedAt });
          return 'pending';
        });
        if (result === 'missing') return fail(404, 'Source record unavailable.');
        return res.status(202).json({ id, status: result });
      }
      if (action === 'review') {
        const ref = reports.doc(body.id);
        const result = await db.runTransaction(async tx => {
          const snap = await tx.get(ref);
          if (!snap.exists) return 'missing';
          const row = snap.data();
          if (!inScope(actor, row)) return 'forbidden';
          if (row.type === 'source-flag' ? body.decision === 'published' : body.decision === 'resolved') return 'conflict';
          if (row.status === body.decision) return row.status;
          if (row.status !== 'pending') return 'conflict';
          const reviewedAt = at.toISOString();
          tx.update(ref, { status: body.decision, reviewedAt });
          tx.create(ref.collection('events').doc('reviewed'), {
            action: 'reviewed', from: 'pending', to: body.decision, at: reviewedAt, actor: hash(actor.id).slice(0, 20),
          });
          return body.decision;
        });
        if (result === 'forbidden') return fail(403, 'Outside your jurisdiction.');
        if (['missing', 'conflict'].includes(result)) return fail(409, 'Refresh the review queue.');
        return res.status(200).json({ id: body.id, status: result });
      }
      const input = body.record;
      const seriesId = hash([input.authority, input.state, normalizedPlace(input.district),
        normalizedPlace(input.municipality), input.contractRef, input.documentRef]);
      const id = hash([seriesId, input.version]);
      const fingerprint = hash(canonical(input));
      const ref = records.doc(id);
      const head = heads.doc(seriesId);
      const result = await db.runTransaction(async tx => {
        const existing = await tx.get(ref);
        if (existing.exists) return existing.data().fingerprint === fingerprint ? 'duplicate' : 'conflict';
        const current = (await tx.get(head)).data();
        const previous = input.previousId ? (await tx.get(records.doc(input.previousId))).data() : null;
        const related = input.relatedId ? (await tx.get(records.doc(input.relatedId))).data() : null;
        if (input.version === 1 ? !!current :
          !current || current.id !== input.previousId || current.version !== input.version - 1 ||
          !previous || !sameScope(input, previous) || previous.documentRef !== input.documentRef ||
          previous.kind !== input.kind || previous.incidentRef !== input.incidentRef ||
          previous.contractorRef !== input.contractorRef) return 'conflict';
        const relatedHead = related ? (await tx.get(heads.doc(related.seriesId))).data() : null;
        if (!validRelation(input, related) || (related &&
          (related.recordState !== 'current' || relatedHead?.id !== input.relatedId))) return 'relation';
        const fields = { ...input };
        delete fields.confirmed;
        const checked = day;
        tx.create(ref, { ...fields, id, seriesId, checked, verifiedAt: at.toISOString(), fingerprint });
        tx.set(head, { id, version: input.version });
        tx.create(ref.collection('events').doc('published'), {
          action: 'published', at: at.toISOString(), actor: hash(actor.id).slice(0, 20), previousId: input.previousId,
        });
        return 'published';
      });
      if (result === 'conflict' || result === 'relation') return fail(409, 'Check the version and linked records before retrying.');
      return res.status(200).json({ id, status: result });
    } catch { return fail(503, 'Register unavailable. Retry or check the source directly.'); }
  };
}
export default createContractorSafetyHandler();
