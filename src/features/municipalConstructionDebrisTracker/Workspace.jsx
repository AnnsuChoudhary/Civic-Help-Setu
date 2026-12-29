import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useSourceReviews } from '../../hooks/useSourceReviews';
import { evidence, paths, pathways, stageLabels } from './catalog';
import { advance, defaults, directory, health, kinds, newPlan, nextStage, observationTypes, search, states, statuses, summary, today, validatePlan } from './engine';
import './workspace.css';

const endpoint = '/api/municipal-construction-debris';
const key = 'municipal-construction-debris-private-v1';
const reasons = { broken: 'Broken link', changed: 'Source changed', conflict: 'Conflicting guidance', appeal: 'Reconsideration' };

async function request(body, admin, query = '') {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const token = await admin?.getSessionToken();
    const res = await fetch(endpoint + query, { method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw Error();
    return await res.json();
  } finally { clearTimeout(timer); }
}

function SourceActions({ row, review, data, admin }) {
  const [reason, setReason] = useState('broken');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState(null);
  async function send(action) {
    setBusy(true);
    try {
      await data.submit(row, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setMessage(action === 'submit' ? 'Flag sent for site review.' : 'Site review recorded.');
      setConfirmed(false);
    } catch { setMessage('Update unconfirmed. Refresh before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    setBusy(true);
    try {
      const result = await request(null, admin, '?history=' + encodeURIComponent(row.id));
      if (!Array.isArray(result.events)) throw Error();
      setEvents(result.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
    finally { setBusy(false); }
  }
  return <details><summary>Flag source or request reconsideration</summary>
    <p>Only the source ID, revision and reason are sent to site reviewers.</p>
    <label>Source concern<select value={reason} onChange={e => setReason(e.target.value)}>
      {Object.entries(reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <button disabled={!review || busy || !!data.status} onClick={() => send('submit')}>Send source flag</button>
    {admin && review && <fieldset><legend>Authorized source review</legend>
      <p>Pending concerns · {review.pending.map(k => reasons[k]).join(', ') || 'None'}</p>
      <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked the source and jurisdiction today.</label>
      <button disabled={!confirmed || busy || !!data.status} onClick={() => send('publish')}>Verify source</button>
      <button disabled={busy || !!data.status} onClick={() => send('withhold')}>Withhold source</button>
      <button disabled={busy} onClick={history}>Load audit history</button>
      {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
    </fieldset>}
    <p role="status">{message}</p>
  </details>;
}

function Card({ row, data, admin, choose, locked, selected }) {
  const review = data.reviews[row.id], state = health(row, review, today());
  const show = ['dated', 'historical', 'unverified', 'stale'].includes(state);
  return <article><h3>{row.title}</h3>
    <p>{row.state} · {row.district || 'No district specified'} · {row.municipality || 'No municipality specified'} · {row.kind}</p>
    <p>Source state <strong>{state}</strong> · v{row.version}</p>
    {state !== 'dated' && <p className="mcd-warning">Confirm with the authority before relying on this {state} record.</p>}
    {show && <p>{row.guidance}</p>}
    <p>{row.authority} · <a href={row.source.url} target="_blank" rel="noopener noreferrer">{row.source.title} (new tab)</a></p>
    <p>{row.locator} · Published {row.source.published || 'unknown'} · Effective {row.source.effective || 'unknown'} · Checked {review?.checked || row.source.checked}</p>
    {row.history.length > 0 && <details><summary>Earlier versions</summary><ol>{row.history.map(v =>
      <li key={v.version}>v{v.version} · <a href={v.source.url}>{v.source.title}</a> · {v.source.checked}</li>)}</ol></details>}
    <button disabled={locked} onClick={choose}>{selected ? 'Selected for checklist' : 'Prepare checklist'}</button>
    <SourceActions {...{ row, review, data, admin }} />
  </article>;
}

function PrivatePlan({ plan, setPlan, reviews }) {
  const row = directory.records.find(r => r.id === plan.recordId);
  const [message, setMessage] = useState('');
  const [approved, setApproved] = useState('');
  const [clearing, setClearing] = useState(false);
  const [receipt, setReceipt] = useState('');
  const day = today();
  const review = row && reviews[row.id];
  const output = row ? summary(plan, row, review, day) : '';
  const allowed = !!output && approved === JSON.stringify([plan, output]);
  const next = nextStage(plan);
  function update(p) { setPlan(p); setApproved(''); }
  function record(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const result = advance(plan, next, form.get('date'), day, next === 'receipt' ? receipt : '');
    if (!result) { setMessage('Check the date and receipt choice. Milestones must be in order.'); return; }
    update(result); setReceipt(''); setMessage('Personal milestone recorded.'); e.currentTarget.reset();
  }
  function save() {
    if (!validatePlan(plan, directory.records, day)) { setMessage('Select a pathway and valid record first.'); return; }
    try { sessionStorage.setItem(key, JSON.stringify(plan)); setMessage('Draft saved for this browser session.'); }
    catch { setMessage('Storage unavailable. Keep this page open or print a reviewed summary.'); }
  }
  function restore() {
    try {
      const raw = sessionStorage.getItem(key);
      const saved = raw && validatePlan(JSON.parse(raw), directory.records, day);
      if (!saved) { setMessage('No valid saved draft. Clear it and start again.'); return; }
      update(saved); setMessage('Draft recovered. Check the source again.');
    } catch { setMessage('Saved draft unavailable. Clear it and start again.'); }
  }
  function clear() {
    try { sessionStorage.removeItem(key); } catch { setMessage('Storage could not be cleared. Check browser settings.'); return; }
    update(newPlan()); setClearing(false); setReceipt(''); setMessage('Private draft cleared.');
  }
  function download() {
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'debris-preparation.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="mcd-plan"><h2>2. Private preparation and follow-up</h2>
    <p>No addresses, names, receipts or uploads are needed. Record your own milestones. They do not verify an official decision or enforcement action.</p>
    {row ? <>
      <h3>{row.title}</h3>
      <label>Pathway<select value={plan.path} disabled={plan.events.length > 0} onChange={e => update({ ...plan, path: e.target.value })}>
        <option value="">Choose pathway</option>{Object.entries(pathways).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </select></label>
      <fieldset><legend>Optional evidence preparation prompts</legend>{row.checks.map(k => <label key={k}>
        <input type="checkbox" checked={plan.checks.includes(k)} onChange={e => update({ ...plan,
          checks: e.target.checked ? [...plan.checks, k] : plan.checks.filter(c => c !== k) })} /> {evidence[k]}</label>)}</fieldset>
      <p role="status">{plan.events.length} of {paths[plan.path]?.length || 0} personal milestones recorded</p>
      <ol>{plan.events.map((event, i) => <li key={i}>{event.date} · {stageLabels[event.stage]}{event.receipt && ' · ' + event.receipt}</li>)}</ol>
      {next && <form onSubmit={record}>
        <p>Next step · {stageLabels[next]}</p>
        <label>Milestone date<input required type="date" min={plan.events.at(-1)?.date} max={day} name="date" /></label>
        {next === 'receipt' && <label>Receipt evidence<select required value={receipt} onChange={e => setReceipt(e.target.value)}>
          <option value="">Choose status</option><option value="available">Available privately</option><option value="missing">Missing</option></select></label>}
        <button>Record milestone</button>
      </form>}
      {plan.events.length > 0 && <button onClick={() => update({ ...plan, events: plan.events.slice(0, -1) })}>Undo last milestone</button>}
      <button onClick={save}>Save session draft</button>
      <label><input type="checkbox" checked={allowed} onChange={e => setApproved(e.target.checked ? JSON.stringify([plan, output]) : '')} /> I reviewed this summary for private export or printing.</label>
      <button disabled={!allowed} onClick={download}>Download summary</button>
      <button disabled={!allowed} onClick={() => window.print()}>Print summary</button>
      {allowed && <pre className="mcd-print">{output}</pre>}
    </> : <p>Choose a source record above to start.</p>}
    <button onClick={restore}>Recover session draft</button>
    <button onClick={() => setClearing(true)}>Clear private draft</button>
    {clearing && <p><button onClick={clear}>Confirm clear</button><button onClick={() => setClearing(false)}>Cancel</button></p>}
    <p role="status">{message}</p>
  </section>;
}

function ObservationDesk({ rows, admin, offline }) {
  const [recordId, setRecordId] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [queue, setQueue] = useState(null);
  const [busy, setBusy] = useState(false);
  async function send(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const result = await request({ action: 'observation', recordId, category, date, consent });
      setMessage(result.duplicate ? 'Identical observation already recorded.' : 'Sent to site reviewers. No official complaint was filed.');
      setConsent(false);
    } catch { setMessage('Receipt unconfirmed. Check fields or connection and retry safely.'); }
    finally { setBusy(false); }
  }
  async function load() {
    setBusy(true);
    try {
      const result = await request(null, admin, '?queue=1');
      if (!Array.isArray(result.reports)) throw Error();
      setQueue(result); setMessage('Review queue loaded.');
    } catch { setQueue(null); setMessage('Queue unavailable. Check access and retry.'); }
    finally { setBusy(false); }
  }
  async function decide(id, decision) {
    setBusy(true);
    try { await request({ action: 'review-observation', id, decision }, admin); setMessage('Site review recorded.'); }
    catch { setMessage('Decision unconfirmed. Reload the queue.'); }
    finally { setQueue(null); setBusy(false); }
  }
  const local = rows.filter(r => r.municipality);
  return <section><h2>3. Optional broad observation</h2>
    <p>Community observations are unverified. Do not identify people or enter addresses. This does not file a municipal complaint or establish a violation.</p>
    {!local.length && <p>Select a municipality with indexed records to report a broad observation.</p>}
    <form onSubmit={send}>
      <label>Local record<select required value={recordId} onChange={e => { setRecordId(e.target.value); setConsent(false); }}>
        <option value="">Choose local record</option>{local.map(r => <option key={r.id} value={r.id}>{r.title} · {r.municipality}</option>)}</select></label>
      <label>Observation category<select required value={category} onChange={e => { setCategory(e.target.value); setConsent(false); }}>
        <option value="">Choose category</option>{Object.entries(observationTypes).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label>Observation date<input required type="date" max={today()} value={date} onChange={e => { setDate(e.target.value); setConsent(false); }} /></label>
      <label><input required type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I consent to send these broad details to site reviewers.</label>
      <button disabled={!consent || busy || offline || !local.some(r => r.id === recordId)}>Send for site review</button>
    </form>
    {admin && <fieldset><legend>Authorized observation review</legend>
      <button disabled={busy || offline} onClick={load}>Load review queue</button>
      {queue?.limited && <p>Some results may be limited.</p>}
      {queue && !queue.reports.length && <p>No pending observations in this scope.</p>}
      <ul>{queue?.reports.map(r => <li key={r.id}>{r.recordId} · {r.date} · {observationTypes[r.category]} · unverified
        <button disabled={busy} onClick={() => decide(r.id, 'reviewed')}>Mark reviewed</button>
        <button disabled={busy} onClick={() => decide(r.id, 'rejected')}>Reject</button></li>)}</ul>
    </fieldset>}
    <p role="status">{message}</p>
  </section>;
}

function Journey({ admin }) {
  const data = useSourceReviews(endpoint, directory);
  const [filters, setFilters] = useState(defaults);
  const [page, setPage] = useState(1);
  const [plan, setPlan] = useState(newPlan);
  const result = search(directory.records, filters, data.reviews, today(), page);
  const all = search(directory.records, { ...filters, kind: '', status: '', query: '' }, data.reviews, today(), 1, 50).rows;
  const districts = [...new Set(directory.records.filter(r => r.state === filters.state && r.district).map(r => r.district))].sort();
  const municipalities = [...new Set(directory.records.filter(r => r.state === filters.state && r.municipality &&
    (!filters.district || r.district === filters.district)).map(r => r.municipality))].sort();
  function change(k, value) {
    setFilters(f => ({ ...f, [k]: value, ...(k === 'state' && { district: '', municipality: '' }),
      ...(k === 'district' && { municipality: '' }) })); setPage(1);
  }
  function select(label, k, options) {
    return <label>{label}<select value={filters[k]} onChange={e => change(k, e.target.value)}>
      <option value="">All</option>{options.map(v => <option key={v}>{v}</option>)}</select></label>;
  }
  const messages = { loading: 'Loading source reviews…', offline: 'Offline. Read the bundled references and reconnect to check reviews.',
    failed: 'Review service unavailable. Retry or check official sources.', partial: 'Some source reviews are incomplete.' };
  return <main className="mcd"><header><h1>Municipal construction debris permit and evidence tracker</h1>
    <p>Prepare for a local permission, pickup or possible dumping referral. This guide cannot issue permits, book vehicles or decide whether a violation occurred.</p>
    <p>Residents prepare privately. Site reviewers assess broad observations and source flags. Scoped administrators can verify or withhold source guidance.</p>
  </header>
    <section><h2>1. Find the relevant source</h2>
      <p>National guidance applies broadly. Local records appear only for the selected area. A historical notice may use older rules. Confirm the current procedure with the authority.</p>
      <div className="mcd-grid">
        {select('State or UT', 'state', states)}
        {select('District', 'district', districts)}
        {select('Municipality', 'municipality', municipalities)}
        {select('Record type', 'kind', kinds)}
        {select('Source state', 'status', [...new Set(['dated', 'historical', 'stale', 'unverified', 'conflicting', ...statuses.filter(s => !['published', 'historical'].includes(s))])])}
        {select('Sort', 'sort', ['title', 'checked'])}
        <label>Search<input type="search" maxLength={90} value={filters.query} onChange={e => change('query', e.target.value)} /></label>
      </div>
      <button onClick={() => { setFilters(defaults); setPage(1); }}>Reset filters</button>
      <p role="status">{messages[data.status]}</p>
      <button disabled={data.status === 'loading' || data.status === 'offline'} onClick={data.reload}>Refresh reviews</button>
      {directory.partial && <p role="alert">Invalid records were withheld.</p>}
      <p role="status">{result.total} matching records · Page {result.page} of {result.pages}</p>
      {!result.total && <p>No matching records. Reset filters or contact the local authority.</p>}
      <div className="mcd-cards">{result.rows.map(row => <Card key={row.id} {...{ row, data, admin }} locked={!!plan.recordId}
        selected={plan.recordId === row.id} choose={() => setPlan({ ...newPlan(), recordId: row.id, version: row.version })} />)}</div>
      <nav aria-label="Source pages"><button disabled={result.page <= 1} onClick={() => setPage(result.page - 1)}>Previous</button>
        <button disabled={result.page >= result.pages} onClick={() => setPage(result.page + 1)}>Next</button></nav>
    </section>
    <PrivatePlan plan={plan} setPlan={setPlan} reviews={data.reviews} />
    <ObservationDesk rows={all} admin={admin} offline={data.status === 'offline'} />
  </main>;
}
export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  return <Journey key={auth?.user?.id || 'guest'} admin={admin} />;
}
