import process from 'node:process';
import { getFirestoreAdmin } from '../api/_lib/firebaseAdmin.js';
import { collectionName, moderate } from '../api/_lib/handlers/education-barriers.js';

const [action, id, expected] = process.argv.slice(2);
const db = await getFirestoreAdmin();
if (!db) throw Error('Admin credentials required');
const groups = db.collection(collectionName);
if (action === 'list') {
  const result = await groups.get();
  console.table(result.docs.map(doc => {
    const { pending, count, history } = doc.data();
    return { id: doc.id, pending, count, status: history.at(-1)?.status };
  }));
} else {
  if (!/^[a-z]+-[a-z]+-[a-z]+$/.test(id)) throw Error('Use a group ID from list');
  const ref = groups.doc(id);
  await db.runTransaction(async tx => {
    const group = (await tx.get(ref)).data();
    tx.set(ref, moderate(group, action, Number(expected)));
  });
}
