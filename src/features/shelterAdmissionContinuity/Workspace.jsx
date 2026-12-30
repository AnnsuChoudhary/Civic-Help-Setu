import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useSourceReviews } from '../../hooks/useSourceReviews';
import { categories, recordStates } from './catalog';
import { advance, currentStage, defaults, delhiBodies, delhiDistricts, directory, evaluate,
  newPlan, prompts, search, stages, states, summary, today, validatePlan } from './model';
import './workspace.css';

const endpoint = '/api/shelter-admission-continuity';
const storageKey = 'shelter-admission-private-v1';
const reasons = { broken: 'Broken link', changed: 'Source changed', conflict: 'Conflicting instructions', appeal: 'Reconsider a review' };
const kinds = ['Admission', 'Update', 'Referral', 'Guidelines'];
const messages = { loading: 'Checking source reviews…', offline: 'Offline. Bundled guidance remains available. Reconnect to check reviews.',
  failed: 'Source review service unavailable. Retry or check the official source.', partial: 'Some reviews are unavailable or incomplete.' };
const reviewFor = (data, id) => ['loading', 'offline', 'failed'].includes(data.status) ? null : data.reviews[id];

function SourceReview({ row, review, data, admin }) {
  const [reason, setReason] = useState('broken');
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState(null);
  async function send(action) {
    setBusy(true);
    try {
      await data.submit(row, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setMessage(action === 'submit' ? 'Flag sent for site review. No official complaint was filed.' : 'Site review recorded.');
      setVerified(false);
    } catch { setMessage('Update unconfirmed. Refresh reviews before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    setBusy(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const token = await admin.getSessionToken();
      if (!token) throw Error();
      const res = await fetch(endpoint + '?history=' + encodeURIComponent(row.id), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: controller.signal,
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (!Array.isArray(result.events)) throw Error();
      setEvents(result.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
    finally { clearTimeout(timer); setBusy(false); }
  }
  return <details><summary>Flag public guidance or request reconsideration</summary>
    <p>Send only a source reference and a reason. Do not send personal or shelter-resident details.</p>
    <label>Source concern<select value={reason} onChange={e => setReason(e.target.value)}>
      {Object.entries(reasons).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    <button disabled={!review || busy || !!data.status} onClick={() => send('submit')}>Send source flag</button>
    {admin && review && <fieldset><legend>Authorized site review</legend>
      <p>Pending flags · {review.pending.map(k => reasons[k] || k).join(', ') || 'None'}</p>
      <label><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} /> I checked the source and jurisdiction today.</label>
      <button disabled={!verified || busy || !!data.status} onClick={() => send('publish')}>Verify source</button>
      <button disabled={busy || !!data.status} onClick={() => send('withhold')}>Withhold source</button>
      <button disabled={busy || !!data.status} onClick={history}>Load audit history</button>
      {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
    </fieldset>}
    <p role="status">{message}</p>
  </details>;
}

function Listing({ row, data, admin, choose, locked }) {
  const review = data.reviews[row.id];
  const held = review?.publication === 'withheld' || review?.pending.includes('conflict') || row.source.status === 'conflicting';
  return <article><h3>{row.programme}</h3>
    <p>{row.state} · {row.kind} · {row.status}</p>
    {!!row.alerts.length && <p className="sac-warning">{row.alerts.join(' · ')}. Confirm with the authority.</p>}
    {!held && !['withdrawn', 'superseded', 'incomplete'].includes(row.source.status) && <p>Explanatory summary · {row.source.text}</p>}
    <p>{row.authority} · <a href={row.source.url} target="_blank" rel="noopener noreferrer">
      {row.source.title} (new tab)</a></p>
    <p>{row.source.section} · Published {row.source.published || 'unknown'} · Checked {row.checked} · v{row.version}</p>
    {row.versions.length > 1 && <details><summary>Source versions</summary><ol>{row.versions.map(v =>
      <li key={v.version}>v{v.version} · <a href={v.url}>{v.title}</a> · {v.checked}</li>)}</ol></details>}
    <button disabled={locked} onClick={choose}>Prepare enquiry</button>
    <SourceReview {...{ row, review, data, admin }} />
  </article>;
}

function Directory({ filters, setFilters, data, admin, choose, locked, day }) {
  const [page, setPage] = useState(1);
  const rows = directory.records.map(r => evaluate(r, reviewFor(data, r.id), day));
  const result = search(rows, filters, page);
  function change(key, value) {
    setPage(1);
    setFilters(f => ({ ...f, [key]: value, ...(key === 'state' && { district: '', body: '' }) }));
  }
  function select(label, key, options) {
    return <label>{label}<select value={filters[key]} onChange={e => change(key, e.target.value)}>
      <option value="">All / unspecified</option>{options.map(v => <option key={v}>{v}</option>)}</select></label>;
  }
  return <section><h2>1. Find public guidance</h2>
    <p>Choose a state to include its records. National references are shown everywhere. District and local-body selectors narrow local records where available. Coverage is limited and does not confirm admission or a vacancy.</p>
    <div className="sac-grid">
      {select('State or UT', 'state', states)}
      {filters.state === 'Delhi' && select('District', 'district', delhiDistricts)}
      {filters.state === 'Delhi' && select('Local body', 'body', delhiBodies)}
      {select('Record type', 'kind', kinds)}
      {select('Source status', 'status', ['guidance', 'historical', 'confirm', ...recordStates.slice(2)])}
      <label>Search public guidance<input type="search" maxLength={90} autoComplete="off" value={filters.query}
        onChange={e => change('query', e.target.value)} /></label>
      <label>Sort<select value={filters.sort} onChange={e => change('sort', e.target.value)}>
        <option value="name">Programme name</option><option value="checked">Last checked</option></select></label>
    </div>
    <button onClick={() => { setFilters(defaults); setPage(1); }}>Reset filters</button>
    <p role="status">{result.total} matching records · Page {result.page} of {result.pages}</p>
    {!result.total && <p>No matching records. Reset filters or ask the responsible local service.</p>}
    <div className="sac-cards">{result.rows.map(row => <Listing key={row.id} {...{ row, data, admin, locked }}
      choose={() => choose(row)} />)}</div>
    <nav aria-label="Guidance pages"><button disabled={result.page <= 1} onClick={() => setPage(result.page - 1)}>Previous</button>
      <button disabled={result.page >= result.pages} onClick={() => setPage(result.page + 1)}>Next</button></nav>
  </section>;
}

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'private-shelter-enquiry.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function CasePlan({ plan, setPlan, day, rows, draftKey }) {
  const [message, setMessage] = useState('');
  const [approved, setApproved] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const row = rows.find(r => r.id === plan.recordId);
  const text = row ? summary(plan, row, day) : '';
  const allowed = !!text && approved === JSON.stringify([plan, text]);
  const stage = currentStage(plan);
  function update(p) { setPlan(p); setApproved(''); }
  function record(e) {
    e.preventDefault();
    if (!validatePlan(plan, directory.records, day)) {
      setMessage('Choose the missing-document category before recording a milestone.'); return;
    }
    const form = new FormData(e.currentTarget);
    const next = advance(plan, form.get('kind'), form.get('date'), day);
    if (!next) { setMessage('Check the date, stage and preparation checklist.'); return; }
    update(next); setMessage('Personal milestone recorded.'); e.currentTarget.reset();
  }
  function save() {
    if (!validatePlan(plan, directory.records, day)) { setMessage('Choose a state, source and missing-document category first.'); return; }
    try { sessionStorage.setItem(draftKey, JSON.stringify(plan)); setMessage('Draft saved for this browser session.'); }
    catch { setMessage('Storage unavailable. Keep this page open or download a reviewed summary.'); }
  }
  function recover() {
    try {
      const raw = sessionStorage.getItem(draftKey);
      const p = raw && validatePlan(JSON.parse(raw), directory.records, day);
      if (!p) { setMessage('No valid session draft. Clear it and start again.'); return; }
      update(p); setMessage('Draft recovered. Check current source guidance.'); setConfirmClear(false);
    } catch { setMessage('Draft unavailable. Clear it and start again.'); }
  }
  function clear() {
    try { sessionStorage.removeItem(draftKey); }
    catch { setMessage('Storage could not be cleared. Check browser settings.'); return; }
    update(newPlan()); setConfirmClear(false); setMessage('Private draft cleared.');
  }
  return <section><h2>2. Prepare a private enquiry</h2>
    <p>Use categories only. Do not enter names, addresses, identity numbers, medical details or document images. Your notes stay in this page unless you choose to save them. Avoid saving on shared devices and clear any saved draft when finished.</p>
    {row ? <>
      <h3>{row.programme} · {plan.state}</h3>
      <p>{[plan.district, plan.body].filter(Boolean).join(' · ') || 'Locality unspecified'}</p>
      <p>Source · <a href={row.source.url}>{row.source.title}</a> · Checked {row.checked}</p>
      {!!row.alerts.length && <p className="sac-warning">{row.alerts.join(' · ')}. Confirm the current route.</p>}
      <label>Missing document category<select value={plan.missing} disabled={plan.events.length > 0}
        onChange={e => update({ ...plan, missing: e.target.value })}>
        <option value="">Choose a category</option>{Object.entries(categories).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <fieldset><legend>Preparation checklist</legend>
        <p>These are suggested questions. Check all to mark your preparation complete. The authority decides which documents, if any, are required.</p>
        {Object.entries(prompts).map(([k, v]) => <label key={k}><input type="checkbox" disabled={stage === 'complete'}
          checked={plan.checked.includes(k)} onChange={e => update({ ...plan, checked: e.target.checked ?
            [...plan.checked, k] : plan.checked.filter(x => x !== k) })} /> {v}</label>)}
      </fieldset>
      <h3>My follow-up history</h3>
      <p role="status">{stages[stage][0]} · {plan.events.length} personal milestones</p>
      <ol>{plan.events.map((e, i) => <li key={i}><time dateTime={e.date}>{e.date}</time> · {stages[e.kind][0]}</li>)}</ol>
      {stages[stage][1].length > 0 && <form key={stage} onSubmit={record}>
        <label>Personal milestone<select name="kind">{stages[stage][1].map(k => <option key={k} value={k}
          disabled={k === 'complete' && plan.checked.length !== Object.keys(prompts).length}>{stages[k][0]}</option>)}</select></label>
        <label>Milestone date<input required name="date" type="date" min={plan.events.at(-1)?.date} max={day} /></label>
        <button>Record milestone</button>
      </form>}
      {plan.events.length > 0 && <button onClick={() => update({ ...plan, events: plan.events.slice(0, -1) })}>Undo last milestone</button>}
      <button onClick={save}>Save session draft</button>
      <label><input type="checkbox" disabled={!text} checked={allowed} onChange={e =>
        setApproved(e.target.checked ? JSON.stringify([plan, text]) : '')} /> I reviewed this summary and will keep it private.</label>
      <button disabled={!allowed} onClick={() => download(text)}>Download summary</button>
      <button disabled={!allowed} onClick={() => window.print()}>Print summary</button>
      {allowed && <pre className="sac-print">{text}</pre>}
    </> : <p>Select a public source and state above to start.</p>}
    <button onClick={recover}>Recover session draft</button>
    <button onClick={() => setConfirmClear(true)}>Clear private draft</button>
    {confirmClear && <p><button onClick={clear}>Confirm clear</button><button onClick={() => setConfirmClear(false)}>Cancel</button></p>}
    <p role="status">{message}</p>
  </section>;
}

function Journey({ admin, draftKey }) {
  const data = useSourceReviews(endpoint, directory);
  const [filters, setFilters] = useState(defaults);
  const [plan, setPlan] = useState(newPlan);
  const [day] = useState(today);
  const rows = directory.records.map(r => evaluate(r, reviewFor(data, r.id), day));
  function choose(row) {
    if (plan.recordId || !states.includes(filters.state)) return;
    setPlan({ ...newPlan(), recordId: row.id, version: row.version, state: filters.state,
      district: filters.district, body: filters.body });
    document.getElementById('sac-plan').focus();
  }
  return <main className="sac"><header><h1>Government shelter admission document and continuity planner</h1>
    <p>Prepare questions when a document is missing. This guide cannot admit anyone, waive a requirement, reserve a bed or submit an application.</p>
    <p>For immediate danger, contact local emergency services or a trusted local support service. Seek a safe place to make an enquiry.</p>
    <p>Residents prepare privately. Site reviewers assess source flags. Scoped administrators verify or withhold public guidance.</p>
  </header>
    <p role="status">{messages[data.status]}</p>
    <button disabled={['loading', 'offline'].includes(data.status)} onClick={data.reload}>Refresh source reviews</button>
    {!filters.state && <p>Choose a state before preparing an enquiry.</p>}
    {plan.recordId && <p>Clear the current private draft before selecting another source.</p>}
    <Directory {...{ filters, setFilters, data, admin, choose, day }} locked={!!plan.recordId || !filters.state} />
    <div id="sac-plan" tabIndex={-1}><CasePlan {...{ plan, setPlan, day, rows, draftKey }} /></div>
  </main>;
}
export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const owner = auth?.user?.isClerk ? auth.user.id : 'guest';
  return <Journey key={owner} admin={admin} draftKey={storageKey + ':' + owner} />;
}
