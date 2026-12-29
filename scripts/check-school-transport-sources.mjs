import process from 'node:process';
import { pathToFileURL } from 'node:url';
import {
  SOURCE_DIRECTORY,
  SOURCE_REVIEW_DAYS,
  validateSourceDirectory,
} from '../src/features/schoolTransportSafetyMap/catalog.js';
import { istDay } from '../src/services/issue2356ScholarshipAlertService.js';

// Non-mutating HEAD check without following redirects or auto-publishing changes.
export async function checkSchoolTransportSources(request = fetch, today = istDay(new Date())) {
  const queue = [...validateSourceDirectory(SOURCE_DIRECTORY)];
  for (const entry of SOURCE_DIRECTORY) {
    if (Date.parse(today) - Date.parse(entry.source.checked) > SOURCE_REVIEW_DAYS * 86_400_000) {
      queue.push({
        id: entry.id,
        reason: 'Source check is over 90 days old; manual re-verification needed.',
      });
    }
    if (entry.availability === 'unavailable') {
      queue.push({ id: entry.id, reason: 'Marked unavailable in catalogue.' });
    }
    try {
      const res = await request(entry.source.url, {
        method: 'HEAD',
        redirect: 'manual',
        signal: AbortSignal.timeout(8000),
      });
      const contentType = res.headers?.get?.('content-type') || '';
      const expected = entry.source.url.includes('.pdf') ? 'application/pdf' : 'text/html';
      if (!res.ok || (contentType && !contentType.includes(expected))) {
        queue.push({
          id: entry.id,
          reason: `Check HTTP status ${res.status} or content-type "${contentType}"`,
        });
      }
    } catch {
      queue.push({ id: entry.id, reason: 'Reachability unknown; verify source manually.' });
    }
  }
  return queue;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const queue = await checkSchoolTransportSources();
  console.log(JSON.stringify({ checked: SOURCE_DIRECTORY.length, queue }, null, 2));
  if (queue.length) process.exitCode = 1;
}
