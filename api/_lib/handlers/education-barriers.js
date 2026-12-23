import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { services, validGroup, validReport } from '../../../src/components/educationBarriers/catalog.js';

export const collectionName = 'educationBarrierGroups';
const transitions = {
  open: ['working', 'retest'], working: ['retest'], retest: ['verified', 'reopened'],
  verified: ['reopened'], reopened: ['working', 'retest']
};
const reasons = { open: 'accepted', working: 'progress', retest: 'fix', verified: 'passed', reopened: 'failed' };

// Operators review an exact batch. A concurrent submission requires a fresh review.
export function moderate(group, action, expected, date = new Date().toISOString().slice(0, 10)) {
  if (!validGroup(group) || expected !== group.pending) throw Error('Reload the group before review');
  const next = { ...group };
  if (action === 'discard' || action === 'publish') {
    if (!expected) throw Error('Empty batch');
    next.pending = 0;
    if (action === 'discard') return next;
    if (expected < 5) throw Error('Review at least five reports together');
    next.count += expected;
    if (next.history.length) return next;
    action = 'open';
  } else if (!services[group.service][2] || !transitions[group.history.at(-1)?.status]?.includes(action)) {
    throw Error('Invalid review transition');
  }
  next.history = [...group.history, { status: action, date }];
  return next;
}

// Explicit projection keeps internal fields and unexpected legacy data private.
export function publicGroup(group) {
  if (!validGroup(group) || !Number.isSafeInteger(group.count) || group.count < 5 ||
      !Array.isArray(group.history) || !group.history.length) return null;
  const { service, barrier, stage, count } = group;
  const history = [];
  for (const entry of group.history) {
    if (!/^\d{4}-\d\d-\d\d$/.test(entry?.date) || typeof entry.date !== 'string' ||
        !(history.length ? transitions[history.at(-1).status].includes(entry.status) : entry.status === 'open')) return null;
    history.push({ date: entry.date, status: entry.status, note: reasons[entry.status] });
  }
  return { service, barrier, stage, count: count - count % 5, history };
}

export function createBarrierHandler(connect = getFirestoreAdmin) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!['GET', 'POST'].includes(req.method)) return res.status(405).end();
    if (req.method === 'POST' && !validReport(req.body)) return res.status(400).end();
    try {
      const db = await connect();
      const groups = db.collection(collectionName);
      if (req.method === 'GET') {
        const snapshot = await groups.where('count', '>=', 5).get();
        return res.status(200).json({ groups: snapshot.docs.map(doc => publicGroup(doc.data())).filter(Boolean) });
      }
      const { service, barrier, stage } = req.body;
      const ref = groups.doc([service, barrier, stage].join('-'));
      await db.runTransaction(async tx => {
        const group = (await tx.get(ref)).data() ?? { service, barrier, stage, pending: 0, count: 0, history: [] };
        tx.set(ref, { ...group, pending: group.pending + 1 });
      });
      return res.status(202).end();
    } catch {
      return res.status(503).json({ error: 'Reporting unavailable' });
    }
  };
}

export default createBarrierHandler();
