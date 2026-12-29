import { useEffect, useState } from 'react';
import { validId, validPublicRecord, validPublicReport } from './model';

const endpoint = '/api/contractor-safety-register';
export async function request(view, { after, id, token, body, signal } = {}) {
  const query = new URLSearchParams();
  if (view) query.set('view', view);
  if (after) query.set('after', after);
  if (id) query.set('id', id);
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(abort, 8000);
  try {
    const response = await fetch(endpoint + (query.size ? '?' + query : ''), {
      method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw Error('Request failed (' + response.status + '). Refresh or check access before retrying.');
    return await response.json();
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

export function useRegisterFeed(view, getToken = null) {
  const [page, setPage] = useState({ cursor: null, revision: 0 });
  const [feed, setFeed] = useState({ rows: [], next: null, status: 'loading' });
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    async function load() {
      try {
        if (navigator.onLine === false) throw Error('offline');
        const token = getToken ? await getToken() : null;
        if (getToken && !token) throw Error('sign-in');
        const data = await request(view, { after: page.cursor, token, signal: controller.signal });
        const valid = view === 'records' ? validPublicRecord : validPublicReport;
        if (!Array.isArray(data.rows) || !data.rows.every(row => valid(row)) ||
            (data.next !== null && !validId(data.next))) throw Error('invalid response');
        if (active) setFeed(old => ({
          rows: page.cursor ? [...new Map([...old.rows, ...data.rows].map(row => [row.id, row])).values()] : data.rows,
          next: data.next, status: 'ready',
        }));
      } catch {
        if (active) setFeed(old => ({ ...old, status: navigator.onLine === false ? 'offline' : 'failed' }));
      }
    }
    load();
    return () => { active = false; controller.abort(); };
  }, [view, getToken, page]);
  useEffect(() => {
    const offline = () => setFeed(old => ({ ...old, status: 'offline' }));
    const online = () => {
      setFeed({ rows: [], next: null, status: 'loading' });
      setPage(old => ({ cursor: null, revision: old.revision + 1 }));
    };
    window.addEventListener('offline', offline);
    window.addEventListener('online', online);
    return () => { window.removeEventListener('offline', offline); window.removeEventListener('online', online); };
  }, []);
  function refresh() {
    setFeed({ rows: [], next: null, status: 'loading' });
    setPage(old => ({ cursor: null, revision: old.revision + 1 }));
  }
  function more() {
    if (!feed.next || feed.status === 'loading') return;
    setFeed(old => ({ ...old, status: 'loading' }));
    setPage(old => ({ cursor: feed.next, revision: old.revision + 1 }));
  }
  return { ...feed, refresh, more };
}
