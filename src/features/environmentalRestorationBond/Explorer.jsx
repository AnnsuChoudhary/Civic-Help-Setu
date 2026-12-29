import { useEffect, useMemo, useRef, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { withCsrfHeaders } from '../../utils/csrf.js';
import { DOCUMENTS, DOCUMENT_TYPES } from './catalog.js';
import {
  buildExport, CATALOG, DISCLAIMER, FLAG_REASONS, ingestBundle, officialUrl,
  releaseLabel, REVIEW_DECISIONS, selectDocuments, sourceHealth,
} from './engine.js';
import './explorer.css';

const ENDPOINT = '/api/environmental-restoration-bond';
const TRUSTED_IDS = new Set(DOCUMENTS.map(d => d.id));
const EMPTY_FILTERS = { query: '', state: '', project: '', authority: '', type: '' };
const REASON_LABELS = {
  'broken-link': 'Source link unavailable', 'date-or-version': 'Date or version needs review',
  'conflicting-records': 'Records appear to conflict', 'sensitive-content': 'Potentially sensitive content',
  'source-changed': 'Source checksum changed', 'source-stale': 'Source review overdue',
  other: 'Other source concern',
};

async function request(path, { method = 'GET', body, token, signal } = {}) {
  const response = await fetch(ENDPOINT + path, {
    method, signal, cache: 'no-store', credentials: 'same-origin',
    headers: withCsrfHeaders({ ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) }),
    ...(body && { body: JSON.stringify(body) }),
  });
  if (!response.ok) throw Error('Service unavailable or request rejected (' + response.status + ').');
  return response.json();
}

function downloadBundle(bundle) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'environmental-restoration-sources.json';
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Explorer() {
  const auth = useOptionalAuth();
  const [bundle, setBundle] = useState(CATALOG);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [checks, setChecks] = useState({});
  const [healthState, setHealthState] = useState('loading');
  const [refresh, setRefresh] = useState(0);
  const [online, setOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const [message, setMessage] = useState('');
  const [flagId, setFlagId] = useState(DOCUMENTS[0].id);
  const [reason, setReason] = useState(FLAG_REASONS[0]);
  const [queue, setQueue] = useState(null);
  const [queueError, setQueueError] = useState('');
  const [includeImports, setIncludeImports] = useState(false);
  const [compact, setCompact] = useState(false);
  const [importHash, setImportHash] = useState('');
  const [busy, setBusy] = useState(false);
  const pendingLink = useRef(null);
  const isEditor = auth?.user?.role === 'admin' && typeof auth.getSessionToken === 'function';

  useEffect(() => {
    const connect = () => { setOnline(true); setRefresh(n => n + 1); };
    const disconnect = () => setOnline(false);
    window.addEventListener('online', connect);
    window.addEventListener('offline', disconnect);
    return () => { window.removeEventListener('online', connect); window.removeEventListener('offline', disconnect); };
  }, []);

  useEffect(() => {
    if (!online) return;
    const controller = new AbortController();
    let active = true;
    const timer = setTimeout(() => controller.abort(), 8000);
    request('?view=health', { signal: controller.signal }).then(data => {
      if (!Array.isArray(data.checks)) throw Error('Invalid source check response');
      if (!active) return;
      setChecks(Object.fromEntries(data.checks.filter(c => c && typeof c.sourceId === 'string' &&
        ['reachable', 'changed', 'unavailable'].includes(c.state)).map(c => [c.sourceId, c])));
      setHealthState('ready');
    }).catch(() => { if (active) setHealthState('failed'); }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [online, refresh]);

  const rows = useMemo(() => selectDocuments(bundle, filters), [bundle, filters]);
  useEffect(() => {
    if (!pendingLink.current) return;
    const target = document.getElementById('erb-doc-' + pendingLink.current);
    target?.focus();
    pendingLink.current = null;
  }, [filters]);
  function followRecord(event, id) {
    if (rows.some(row => row.id === id)) return;
    event.preventDefault();
    pendingLink.current = id;
    setFilters(EMPTY_FILTERS);
  }
  const hasImports = bundle.documents.some(d => !TRUSTED_IDS.has(d.id));
  const setFilter = key => event => setFilters(old => ({ ...old, [key]: event.target.value }));
  const refreshHealth = () => { setHealthState('loading'); setRefresh(n => n + 1); };

  async function importFile(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 1024 * 1024) { setMessage('Import must be at most 1 MB.'); return; }
    try {
      const content = await file.text();
      const result = ingestBundle(bundle, JSON.parse(content));
      if (!result.valid) { setMessage('Import rejected. ' + result.errors.join(' ')); return; }
      const digest = globalThis.crypto?.subtle
        ? await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content)) : null;
      setImportHash(digest ? [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('') : '');
      setBundle(result.bundle);
      setMessage('Validated metadata added as an unverified, session-only preview.');
    } catch { setMessage('Could not read the JSON bundle. Check the schema and retry.'); }
  }

  async function flagSource(event) {
    event.preventDefault();
    if (!online || busy) return;
    setBusy(true);
    try {
      await request('', { method: 'POST', body: { documentId: flagId, reason } });
      setMessage('Source concern recorded for editorial review.');
    } catch (error) { setMessage(error.message + ' You can retry.'); }
    finally { setBusy(false); }
  }

  async function loadQueue() {
    setQueueError('');
    setQueue(null);
    try {
      const token = await auth?.getSessionToken?.();
      if (!token) throw Error('Editor sign in is required.');
      const data = await request('?view=queue', { token });
      if (!Array.isArray(data.items)) throw Error('Invalid queue response.');
      setQueue(data.items);
    } catch (error) { setQueueError(error.message); }
  }

  async function decide(item, decision) {
    setQueueError('');
    try {
      const token = await auth?.getSessionToken?.();
      if (!token) throw Error('Editor sign in is required.');
      await request('', { method: 'PATCH', token, body: { id: item.id, revision: item.revision, decision } });
      setQueue(old => old?.filter(row => row.id !== item.id));
      setMessage('Review decision recorded. Catalog changes require a separately reviewed source update.');
    } catch (error) { setQueueError(error.message + ' Refresh the queue before retrying.'); }
  }

  function exportRecords() {
    if (includeImports && !window.confirm('Include unverified local imports in this download? Review them for sensitive information first.')) return;
    const selected = includeImports ? bundle : CATALOG;
    downloadBundle(buildExport(selected, filters, new Date().toISOString(), TRUSTED_IDS));
    setMessage('Source references and methodology included in the downloaded JSON.');
  }

  return (
    <main className="erb-shell">
      <header>
        <p className="erb-kicker">Environmental disclosures</p>
        <h1>Public Environmental Restoration Bond and Monitoring Explorer</h1>
        <p>Follow the documents behind restoration commitments, monitoring and bond decisions.</p>
      </header>
      <aside className="erb-callout">{DISCLAIMER}</aside>
      {!online && <p role="status" className="erb-warning">Offline. The loaded catalog remains available. Source checks and editorial submissions require a connection.</p>}
      {message && <p role="status" className="erb-callout">{message}</p>}

      <section className="erb-panel" aria-labelledby="erb-filters">
        <h2 id="erb-filters">Find published records</h2>
        <div className="erb-grid">
          <label>Search records<input value={filters.query} onChange={setFilter('query')} /></label>
          <label>State<select value={filters.state} onChange={setFilter('state')}><option value="">All states</option>{[...new Set(bundle.projects.map(p => p.state))].sort().map(s => <option key={s}>{s}</option>)}</select></label>
          <label>Project<select value={filters.project} onChange={setFilter('project')}><option value="">All projects</option>{bundle.projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Authority<select value={filters.authority} onChange={setFilter('authority')}><option value="">All authorities</option>{bundle.authorities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label>Document type<select value={filters.type} onChange={setFilter('type')}><option value="">All types</option>{Object.entries(DOCUMENT_TYPES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        </div>
        <button type="button" onClick={() => setFilters(EMPTY_FILTERS)}>Reset filters</button>
        <p role="status">{rows.length} matching {rows.length === 1 ? 'record' : 'records'}. Timeline uses document dates, including dates referenced in minutes.</p>
      </section>

      <section className="erb-panel" aria-labelledby="erb-timeline">
        <h2 id="erb-timeline">Project timelines</h2>
        <label><input type="checkbox" checked={compact} onChange={e => setCompact(e.target.checked)} /> Compact reading view</label>
        {rows.length === 0 && <p>No matching records. Reset filters to see the catalog.</p>}
        {[...new Set(rows.map(d => d.projectId))].map(id => {
          const project = rows.find(d => d.projectId === id).project;
          const allProjectDocs = bundle.documents.filter(d => d.projectId === id);
          return <article key={id} className={'erb-project' + (compact ? ' erb-compact' : '')}>
            <h3>{project.name}</h3><p>{project.district}, {project.state}</p>
            <p><strong>{releaseLabel(allProjectDocs, id, TRUSTED_IDS)}</strong></p>
            <div className="erb-table-wrap"><table role="table">
              <caption>Source timeline for {project.name}</caption>
              <thead><tr role="row"><th role="columnheader" scope="col">Date and type</th><th role="columnheader" scope="col">Record and context</th><th role="columnheader" scope="col">Provenance</th></tr></thead>
              <tbody>{rows.filter(d => d.projectId === id).map(d => {
                const health = sourceHealth(d.source, new Date().toISOString(), checks[d.sourceId]);
                const linked = d.relatedIds.map(link => bundle.documents.find(item => item.id === link)).filter(Boolean);
                return <tr role="row" tabIndex={-1} key={d.id} id={'erb-doc-' + d.id}>
                  <td role="cell" data-label="Date and type">{d.date}<br />{d.dateKind}<br />{!TRUSTED_IDS.has(d.id) && 'Unverified type · '}{DOCUMENT_TYPES[d.type]}<br />Version {d.version}
                    <br />Effective period {d.effectiveFrom || 'unknown'} to {d.effectiveTo || 'unknown'}</td>
                  <td role="cell" data-label="Record and context"><strong>{d.title}</strong><p>{d.summary}</p>
                    {d.quote && <blockquote>{d.quote}<footer>{TRUSTED_IDS.has(d.id) ? 'Excerpt reproduced in the cited minutes' : 'Unverified imported excerpt'}</footer></blockquote>}
                    {linked.length > 0 && <p>Related records {linked.map((item, index) => <span key={item.id}>{index ? '; ' : ''}<a href={'#erb-doc-' + item.id} onClick={event => followRecord(event, item.id)}>{item.title}</a></span>)}</p>}
                    {d.supersedesId && <p>Supersedes {d.supersedesId}</p>}
                  </td>
                  <td role="cell" data-label="Provenance">{d.authority.name}<br />
                    <a href={officialUrl(d.source.url)} target="_blank" rel="noopener noreferrer">{d.source.title}</a>
                    <p>{d.source.locator}<br />Document date {d.source.documentDate}<br />
                      Publication date {d.source.publicationDate || 'not recorded'}<br />
                      Last checked {d.source.lastVerifiedAt}</p>
                    <p className={health.state === 'dated' ? '' : 'erb-warning'}>{health.label}</p>
                    <p>Link probe {checks[d.sourceId]?.state || 'not checked'}{checks[d.sourceId]?.checkedAt ? ' at ' + checks[d.sourceId].checkedAt : ''}</p>
                    {checks[d.sourceId]?.reviewQueue === 'unavailable' && <p className="erb-warning">Editorial queue unavailable. Flag this source for review when the service returns.</p>}
                    <p>{TRUSTED_IDS.has(d.id) ? 'Curated source reference' : 'Unverified local import'}</p>
                  </td>
                </tr>;
              })}</tbody>
            </table></div>
          </article>;
        })}
      </section>

      <section className="erb-panel" aria-labelledby="erb-health">
        <h2 id="erb-health">Source availability</h2>
        <p>Source checks compare downloaded files with recorded checksums. A matching file does not establish a release decision or confirm that no later notice exists.</p>
        <p role="status">{!online ? 'Offline' : healthState === 'loading' ? 'Checking source links…' : healthState === 'failed' ? 'Source checking is unavailable. Open the original links or retry.' : 'Source checks completed.'}</p>
        <button type="button" disabled={!online} onClick={refreshHealth}>Check source links again</button>
      </section>

      <section className="erb-panel" aria-labelledby="erb-review">
        <h2 id="erb-review">Source correction and review</h2>
        <p>Flag a catalog record for editors. Do not include personal information. Flags remain separate from authority records.</p>
        <form onSubmit={flagSource} className="erb-grid">
          <label>Catalog record<select value={flagId} onChange={e => setFlagId(e.target.value)}>{DOCUMENTS.map(d => <option key={d.id} value={d.id}>{d.title}</option>)}</select></label>
          <label>Reason<select value={reason} onChange={e => setReason(e.target.value)}>{FLAG_REASONS.map(r => <option key={r} value={r}>{REASON_LABELS[r]}</option>)}</select></label>
          <button disabled={!online || busy} type="submit">Send source concern for review</button>
        </form>
        {isEditor && <div className="erb-project">
          <h3>Editor queue</h3><button type="button" onClick={loadQueue}>Load pending reviews</button>
          {queueError && <p role="alert">{queueError}</p>}
          {queue?.length === 0 && <p>No pending reviews.</p>}
          {queue?.map(item => <div key={item.id}><p>{DOCUMENTS.find(d => d.id === item.documentId)?.title || item.documentId} · {REASON_LABELS[item.reason]}</p>
            <p>Recorded {item.createdAt || 'unknown'}{item.fingerprint ? ' · Source reference ' + item.fingerprint : ''}</p>
            {REVIEW_DECISIONS.map(decision => <button key={decision} type="button" onClick={() => decide(item, decision)}>{decision}</button>)}
          </div>)}
        </div>}
      </section>

      <section className="erb-panel" aria-labelledby="erb-export">
        <h2 id="erb-export">Export and preview metadata</h2>
        <p>Exports include the current filters, source references and methodology. Imported metadata stays in this page session and is never published.</p>
        {hasImports && <label><input type="checkbox" checked={includeImports} onChange={e => setIncludeImports(e.target.checked)} /> Include unverified imports in export</label>}
        <div className="erb-actions">
          <button type="button" onClick={exportRecords}>Download source bundle</button>
          <label>Preview a JSON metadata bundle<input type="file" accept=".json,application/json" onChange={importFile} /></label>
          {hasImports && <button type="button" onClick={() => { setBundle(CATALOG); setIncludeImports(false); setImportHash(''); setMessage('Local preview cleared.'); }}>Clear local preview</button>}
        </div>
        <p>Use public document metadata only. Maximum file size 1 MB. Imports require the documented schema.</p>
        {importHash && <p>Last imported metadata file SHA-256 {importHash}. This checksum covers the file selected here.</p>}
      </section>
    </main>
  );
}
