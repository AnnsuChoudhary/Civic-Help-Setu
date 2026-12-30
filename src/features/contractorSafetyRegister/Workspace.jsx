import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions';
import { authorities, channels, references } from './catalog';
import { request, useRegisterFeed } from './client';
import { ObservationForm, ReviewQueue, SourcePublisher } from './Forms';
import {
  categoryLabels, flagReasons, freshness, jurisdiction, kinds, observationSummary, officialSummary,
  selectRecords, today, validPublicRecord,
} from './model';
import './workspace.css';

const emptyFilters = { query: '', state: '', district: '', municipality: '', authority: '', kind: '', status: '', sort: 'newest' };
function FeedStatus({ feed, label }) {
  return <>
    <p role="status">{{
      loading: 'Loading ' + label + '…', offline: 'Offline. Loaded records may be out of date.',
      failed: label + ' unavailable. Retry or check the issuing authority.',
      ready: label + ' loaded.',
    }[feed.status]}</p>
    <button onClick={feed.refresh} disabled={feed.status === 'loading'}>Refresh {label}</button>
    {feed.next && <button onClick={feed.more} disabled={feed.status === 'loading'}>Load more {label}</button>}
  </>;
}
function LinkedRecord({ id, label }) {
  const [record, setRecord] = useState(null);
  const [message, setMessage] = useState('');
  async function inspect() {
    setMessage('Loading linked record…');
    try {
      const result = await request('record', { id });
      if (!validPublicRecord(result.row)) throw Error('invalid');
      setRecord(result.row); setMessage('');
    } catch { setMessage('Linked record unavailable. Retry or inspect the authority source.'); }
  }
  return <div>
    <button onClick={inspect}>Inspect {label}</button>
    {message && <p role="status">{message}</p>}
    {record && <p>{officialSummary(record)} · <a href={record.sourceUrl} target="_blank" rel="noopener noreferrer">Open authority source</a></p>}
  </div>;
}
function RecordCard({ row, count }) {
  const [reason, setReason] = useState('changed');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function flag() {
    setBusy(true);
    try {
      const result = await request(null, { body: { action: 'flag-record', id: row.id, reason } });
      setMessage(result.status === 'duplicate' ? 'This source flag already exists.' : 'Source flag sent to site reviewers.');
    } catch { setMessage('Flag unconfirmed. Retry safely.'); }
    finally { setBusy(false); }
  }
  return <article className="csr-card">
    <h3>{kinds[row.kind]} · {row.documentRef}</h3>
    <p><strong>{freshness(row)}</strong> · {authorities[row.authority].name} · {jurisdiction(row)}</p>
    <p>Contract {row.contractRef} · incident {row.incidentRef} · version {row.version}</p>
    {row.contractorRef && <p>Published contractor code {row.contractorRef}</p>}
    <p>Concern {categoryLabels[row.category]} · published action {row.measure === 'not-stated' ? 'not stated' : row.measure}</p>
    <p>Published {row.published} · effective {row.effective || 'unavailable'} · last verified {row.verifiedAt}</p>
    <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer">Read authority document (new tab)</a>
    {count > 1 && <p className="csr-warning">{count} distinct incident references in loaded, checked findings for this contractor code and area. Check the documents before drawing conclusions.</p>}
    {row.kind === 'repeat-violation' && <p>Repeat finding as published by the authority. Inspect the linked finding.</p>}
    <details><summary>Record links and identifiers</summary>
      <p>Record ID <code>{row.id}</code></p>
      {row.previousId && <LinkedRecord id={row.previousId} label="previous version" />}
      {row.relatedId && <LinkedRecord id={row.relatedId} label="related record" />}
    </details>
    <details><summary>Flag a source issue</summary>
      <label>Reason<select value={reason} onChange={e => setReason(e.target.value)}>
        {Object.entries(flagReasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
      <p>Only the record ID and reason are sent to site reviewers.</p>
      <button disabled={busy} onClick={flag}>Send source flag</button>
      <p role="status">{message}</p>
    </details>
  </article>;
}
function findingCount(row, records) {
  if (!row.contractorRef || !['violation', 'repeat-violation'].includes(row.kind)) return 0;
  return new Set(records.filter(r => r.authority === row.authority && r.state === row.state &&
    r.district === row.district && r.municipality === row.municipality && r.contractorRef === row.contractorRef &&
    ['violation', 'repeat-violation'].includes(r.kind) && freshness(r) === 'Source checked')
    .map(r => r.incidentRef)).size;
}
function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'public-works-safety-register.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Directory() {
  const records = useRegisterFeed('records');
  const observations = useRegisterFeed('observations');
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(1);
  const [message, setMessage] = useState('');
  const [reviewed, setReviewed] = useState(false);
  const matches = selectRecords(records.rows, filters).filter(r => !filters.status || freshness(r) === filters.status);
  const pages = Math.max(1, Math.ceil(matches.length / 10));
  const current = Math.min(page, pages);
  const visible = matches.slice((current - 1) * 10, current * 10);
  function change(key, value) {
    setFilters(old => ({ ...old, [key]: value, ...(key === 'state' && { district: '', municipality: '' }),
      ...(key === 'district' && { municipality: '' }) }));
    setPage(1); setReviewed(false);
  }
  const summary = [
    'Public works contractor safety register · loaded public records',
    'Structured filters: ' + ['state', 'authority', 'kind', 'status', 'sort'].filter(k => filters[k])
      .map(k => k + '=' + filters[k]).join(', '),
    ...matches.map(r => officialSummary(r)),
    'Community observations are unverified and are not included in authority findings.',
    'References may be incomplete or stale. Confirm the issuing authority and current source.',
    ...references.map(r => r.title + ' · ' + r.url + ' · checked ' + r.checked),
  ].join('\n');
  function save() {
    try { download(summary); setMessage('Download prepared.'); }
    catch { setMessage('Download unavailable. Use the printable summary.'); }
  }
  return <>
    <section>
      <h2>Authority-published register</h2>
      <p>Search loaded records by public reference, authority or location. Filters apply together. Load more pages to include additional records. No live safety rating is inferred.</p>
      <div className="csr-grid">
        <label>Search loaded records<input type="search" maxLength={80} value={filters.query} onChange={e => change('query', e.target.value)} /></label>
        <label>State<select value={filters.state} onChange={e => change('state', e.target.value)}>
          <option value="">All states</option>{INDIAN_STATES_AND_UTS.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>District<input maxLength={60} disabled={!filters.state} value={filters.district} onChange={e => change('district', e.target.value)} /></label>
        <label>Municipality<input maxLength={60} disabled={!filters.district} value={filters.municipality} onChange={e => change('municipality', e.target.value)} /></label>
        <label>Authority<select value={filters.authority} onChange={e => change('authority', e.target.value)}>
          <option value="">All authorities</option>{Object.entries(authorities).map(([k, a]) => <option value={k} key={k}>{a.name}</option>)}
        </select></label>
        <label>Record type<select value={filters.kind} onChange={e => change('kind', e.target.value)}>
          <option value="">All types</option>{Object.entries(kinds).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></label>
        <label>Source status<select value={filters.status} onChange={e => change('status', e.target.value)}>
          <option value="">All statuses</option>{['Source checked', 'Stale source', 'Superseded', 'withdrawn', 'conflicting', 'incomplete', 'Not effective yet'].map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>Sort<select value={filters.sort} onChange={e => change('sort', e.target.value)}>
          <option value="newest">Newest publication</option><option value="oldest">Oldest publication</option>
        </select></label>
      </div>
      <button onClick={() => { setFilters(emptyFilters); setPage(1); setReviewed(false); }}>Reset filters</button>
      <FeedStatus feed={records} label="authority records" />
      <p role="status">{matches.length} matching loaded records · page {current} of {pages}</p>
      {!matches.length && records.status !== 'loading' && <p>No matching records are loaded. Change filters, load more or check the authority source.</p>}
      {visible.map(row => <RecordCard key={row.id} row={row} count={findingCount(row, records.rows)} />)}
      <button disabled={current === 1} onClick={() => setPage(current - 1)}>Previous page</button>
      <button disabled={current === pages} onClick={() => setPage(current + 1)}>Next page</button>
      <details><summary>Prepare a public summary</summary>
        <p>Includes all matching loaded records, source links and dates. Check for missing pages before sharing.</p>
        <label><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> I reviewed the summary scope</label>
        <button disabled={!reviewed} onClick={save}>Download summary</button>
        <button disabled={!reviewed} onClick={() => window.print()}>Print summary</button>
        <p role="status">{message}</p>
      </details>
      <div className="csr-print"><h2>Public register summary</h2><pre>{summary}</pre></div>
    </section>
    <section>
      <h2>Reviewed community observations</h2>
      <p>These reports remain unverified observations. They do not identify a contractor or establish a violation.</p>
      <FeedStatus feed={observations} label="community observations" />
      {!observations.rows.length && observations.status === 'ready' && <p>No reviewed observations are listed on the loaded pages.</p>}
      <ul>{observations.rows.map(row => <li key={row.id}>{observationSummary(row)} · reviewed {row.reviewedAt || 'date unavailable'}</li>)}</ul>
    </section>
  </>;
}
function References() {
  const stale = r => Date.parse(today()) - Date.parse(r.checked) > 90 * 86400000;
  return <section>
    <h2>Official reference material</h2>
    <p>These references explain published processes. They do not prove a finding for a particular contract.</p>
    {references.map(r => <article className="csr-card" key={r.id}>
      <h3><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a></h3>
      <p>{authorities[r.authority].name} · {authorities[r.authority].scope}</p>
      <p>Publication date unavailable · last checked {r.checked}{stale(r) && ' · Stale source — recheck'}</p>
      <p>{r.note}</p>
    </article>)}
    <h2>Official channels to check</h2>
    <p>These links open external services. Check their scope before filing anything.</p>
    {channels.map(c => <article className="csr-card" key={c.id}>
      <h3><a href={c.url} target="_blank" rel="noopener noreferrer">{c.title}</a></h3>
      <p>{c.scope} · last checked {c.checked}{stale(c) && ' · Stale source — recheck'}</p>
      <p>{c.note}</p>
    </article>)}
  </section>;
}
export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' && auth.getSessionToken ? auth : null;
  const [view, setView] = useState('Register');
  const [revision, setRevision] = useState(0);
  const views = ['Register', 'Prepare observation', ...(admin ? ['Review queue', 'Publish source record'] : [])];
  const selected = views.includes(view) ? view : 'Register';
  return <main className="csr-workspace">
    <header>
      <p>Public works transparency</p>
      <h1>Contractor safety incident and corrective action register</h1>
      <p>Find authority-published incidents, corrective actions and findings. Compare linked versions and prepare a privacy-safe observation for site review.</p>
      <p>Civic Help Setu does not inspect worksites, certify safety, determine violations or file official complaints. For immediate danger, move to safety and contact local emergency services.</p>
    </header>
    <nav aria-label="Contractor safety workspace">
      {views.map(v => <button key={v} aria-pressed={selected === v} onClick={() => setView(v)}>{v}</button>)}
    </nav>
    {selected === 'Register' && <><Directory key={revision} /><References /></>}
    {selected === 'Prepare observation' && <ObservationForm />}
    {selected === 'Review queue' && admin && <ReviewQueue getToken={admin.getSessionToken} />}
    {selected === 'Publish source record' && admin && <SourcePublisher getToken={admin.getSessionToken}
      onPublished={() => setRevision(v => v + 1)} />}
  </main>;
}
