import { getFirestoreAdmin } from '../firebaseAdmin.js';
import { publicRows, validReport, weekMs, weekStart } from '../../../src/components/studentJourney/metrics.js';

export function createJourneyHandler(connect = getFirestoreAdmin, clock = Date.now) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    const write = req.method === 'POST';
    if (!write && req.method !== 'GET') return res.status(405).end();
    if (write && (!validReport(req.body) || req.headers?.['sec-gpc'] === '1')) {
      return res.status(400).end();
    }
    try {
      const db = await connect();
      const weeks = db.collection('studentJourneyWeeks');
      const now = clock();
      const start = weekStart(now);
      const expired = await weeks.where('expiresAt', '<=', new Date(now)).limit(50).get();
      await Promise.all(expired.docs.map(doc => doc.ref.delete()));
      if (write) {
        const { service, region, stage, event } = req.body;
        const key = [service, region, stage, event].join('|');
        const ref = weeks.doc(String(start));
        await db.runTransaction(async tx => {
          const counts = (await tx.get(ref)).data()?.counts ?? {};
          counts[key] = (counts[key] ?? 0) + 1;
          tx.set(ref, { counts, expiresAt: new Date(start + 4 * weekMs) });
        });
        return res.status(204).end();
      }
      const weeksData = await Promise.all([1, 2, 3].map(async age => {
        const week = start - age * weekMs;
        const snapshot = await weeks.doc(String(week)).get();
        return publicRows(snapshot.data()?.counts ?? {}, week);
      }));
      return res.status(200).json({ rows: weeksData.flat() });
    } catch {
      return res.status(503).json({ error: 'Weekly reporting unavailable' });
    }
  };
}

export default createJourneyHandler();
