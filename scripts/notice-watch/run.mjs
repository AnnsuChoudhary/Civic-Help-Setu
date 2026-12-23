import { mkdir, readFile, rename, rmdir, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import sources from '../../src/components/noticeWatch/sources.json' with { type: 'json' };
import { approve, poll } from './monitor.mjs';

const [command, id, ...args] = process.argv.slice(2);
if (!Object.hasOwn(sources, id)) throw Error('Select an allowlisted source');
const dir = join(homedir(), '.civic-notice-watch');
const lock = join(dir, 'lock');
const path = join(dir, id + '.json');
const feed = fileURLToPath(new URL('../../src/components/noticeWatch/reviews.json', import.meta.url));

async function save(file, value) {
  await writeFile(file + '.tmp', JSON.stringify(value, null, 2) + '\n', { mode: 0o600 });
  await rename(file + '.tmp', file);
}

await mkdir(dir, { recursive: true, mode: 0o700 });
await mkdir(lock);
try {
  const state = await readFile(path, 'utf8').then(JSON.parse).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return { history: [] };
  });
  if (command === 'check' && args[0] === '--terms-approved') {
    await poll(id, state, () => save(path, state),
      (hash, bytes) => writeFile(join(dir, hash), bytes, { mode: 0o600 }));
  } else if (command === 'approve') {
    const record = approve(state, ...args);
    const reviews = JSON.parse(await readFile(feed, 'utf8'));
    if (reviews.some(r => r.id === id && r.retrieved === record.retrieved)) throw Error('Already reviewed');
    await save(feed, [record, ...reviews]);
  } else if (command !== 'show') {
    throw Error('Use check with terms approval, show or approve');
  }
  console.log(JSON.stringify({ checked: state.checked, failed: state.failed, versions: state.history.slice(-2) }, null, 2));
} finally {
  await rmdir(lock);
}
