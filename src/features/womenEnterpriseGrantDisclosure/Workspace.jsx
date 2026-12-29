import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useSourceReviews } from '../../hooks/useSourceReviews';
import { authorities, docs, nextStages, requirements, stages } from './catalog';
import { advance, areas, defaults, directory, health, kinds, newPlan, proposalUrl, search, stage, statuses, summary, today, validatePlan } from './engine';
import './workspace.css';

const endpoint = '/api/women-enterprise-grant-disclosure';
const storageKey = 'women-enterprise-grant-private-v1';
const reasons = { broken: 'Broken link', changed: 'Source changed', conflict: 'Conflicting guidance', appeal: 'Reconsideration' };

async function proposalRequest(body, admin) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const token = await admin?.getSessionToken();
    const response = await fetch(endpoint + (body ? '' : '?queue=1'), {
      method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw Error();
    return await response.json();
  } finally { clearTimeout(timer); }
}

function ProposalDesk({ admin, offline }) {
  const [issuer, setIssuer] = useState('');
  const [url, setUrl] = useState('');
  const [message, setMessage] = useState('');
  const [queue, setQueue] = useState(null);
  const [busy, setBusy] = useState(false);
  async function propose(e) {
    e.preventDefault();
    const clean = proposalUrl(url, issuer);
    if (!clean) { setMessage('Choose an authority and enter a clean HTTPS link on its official domain.'); return; }
    setBusy(true);
    try {
      const result = await proposalRequest({ action: 'propose', issuer, url: clean });
      setMessage(result.duplicate ? 'This source is already recorded.' : 'Source sent for site review. It is not published.');
      setUrl('');
    } catch { setMessage('Receipt unconfirmed. Retry safely or check your connection.'); }
    finally { setBusy(false); }
  }
  async function load() {
    setBusy(true);
    try {
      const result = await proposalRequest(null, admin);
      if (!Array.isArray(result.proposals)) throw Error();
      setQueue(result); setMessage('Review queue loaded.');
    } catch { setQueue(null); setMessage('Review queue unavailable. Check access and retry.'); }
    finally { setBusy(false); }
  }
  async function decide(id, decision) {
    setBusy(true);
    try {
      await proposalRequest({ action: 'review-proposal', id, decision }, admin);
      setQueue(null); setMessage('Decision recorded. Reload the queue for current status.');
    } catch { setMessage('Decision unconfirmed. Reload the queue before retrying.'); setQueue(null); }
    finally { setBusy(false); }
  }
  return <section><h2>Suggest a public source</h2>
    <p>Send only an official public page link. Remove query strings, fragments and personal information. Site review does not publish a record or submit a grant application.</p>
    <form onSubmit={propose}>
      <label>Source authority<select required value={issuer} onChange={e => setIssuer(e.target.value)}>
        <option value="">Choose authority</option>{Object.entries(authorities).map(([key, a]) => <option key={key} value={key}>{a.name}</option>)}
      </select></label>
      <label>Public source URL<input required type="url" maxLength={180} autoComplete="off" value={url} onChange={e => setUrl(e.target.value)} /></label>
      <button disabled={busy || offline}>Suggest source</button>
    </form>
    {admin && <fieldset><legend>Authorized proposal review</legend>
      <button disabled={busy || offline} onClick={load}>Load proposal queue</button>
      {queue?.limited && <p>Showing up to 100 proposals.</p>}
      {queue && !queue.proposals.length && <p>No proposals in this scope.</p>}
      <ul>{queue?.proposals.map(p => <li key={p.id}>{authorities[p.issuer]?.name} · {p.status} · {p.submittedAt}
        <p>{p.url}</p>{p.status === 'pending' && <>
          <button disabled={busy || offline} onClick={() => decide(p.id, 'accepted-for-editorial-review')}>Accept for editorial review</button>
          <button disabled={busy || offline} onClick={() => decide(p.id, 'rejected')}>Reject</button>
        </>}</li>)}</ul>
    </fieldset>}
    <p role="status">{message}</p>
  </section>;
}

function SourceReview({ row, review, data, admin }) {
  const [reason, setReason] = useState('broken');
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState(null);
  async function send(action) {
    setBusy(true); setMessage('');
    try {
      await data.submit(row, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setVerified(false);
      setMessage(action === 'submit' ? 'Flag sent to site reviewers. No grant application was submitted.' : 'Site review recorded.');
    } catch { setMessage('Update unconfirmed. Refresh reviews before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    setBusy(true);
    try {
      const token = await admin?.getSessionToken();
      if (!token) throw Error();
      const res = await fetch(endpoint + '?history=' + encodeURIComponent(row.id), {
        headers: { Authorization: 'Bearer ' + token }, cache: 'no-store',
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (!Array.isArray(result.events)) throw Error();
      setEvents(result.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
    finally { setBusy(false); }
  }
  return <details><summary>Flag source or request reconsideration</summary>
    <p>Only the record, version and reason are sent. Do not include personal information.</p>
    <label>Source concern<select value={reason} onChange={e => setReason(e.target.value)}>
      {Object.entries(reasons).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></label>
    <button disabled={!review || busy || !!data.status} onClick={() => send('submit')}>Send source flag</button>
    {admin && review && <fieldset><legend>Authorized site review</legend>
      <p>Pending concerns · {review.pending.map(key => reasons[key]).join(', ') || 'None'}</p>
      <label><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} /> I checked the source and jurisdiction today.</label>
      <button disabled={!verified || busy || !!data.status} onClick={() => send('publish')}>Verify source</button>
      <button disabled={busy || !!data.status} onClick={() => send('withhold')}>Withhold source</button>
      <button disabled={busy} onClick={history}>Load audit history</button>
      {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
    </fieldset>}
    <p role="status">{message}</p>
  </details>;
}

function RecordCard({ row, data, admin, selected, choose, locked }) {
  const review = data.reviews[row.id];
  const state = health(row, review, today());
  const visible = ['dated', 'historical', 'unverified', 'stale'].includes(state);
  return <article><h3>{row.title}</h3>
    <p>{row.state} · {row.district || 'State-wide reference'} · {row.kind} · v{row.version}</p>
    <p>Source state <strong>{state}</strong></p>
    {!visible && <p className="weg-warning">Confirm this information with the authority before relying on it.</p>}
    {state === 'unverified' && <p className="weg-warning">Unverified source summary · site review status is unavailable or pending. Check the linked authority.</p>}
    {state === 'stale' && <p className="weg-warning">Potentially outdated summary · check the current official call before using it.</p>}
    {visible && <dl>{Object.entries(row.facts).map(([key, value]) => <div key={key}>
      <dt>{key[0].toUpperCase() + key.slice(1)}</dt><dd>{value}</dd>
    </div>)}</dl>}
    {visible && requirements[row.id] && <><h4>Requirements listed by the source</h4>
      <ul>{requirements[row.id].map(text => <li key={text}>{text}</li>)}</ul></>}
    <p>{row.authority}<br /><a href={row.source.url} target="_blank" rel="noopener noreferrer">{row.source.title} (new tab)</a></p>
    <p>Published {row.source.published || 'date unavailable'} · Effective {row.source.effective || 'date unavailable'} · Checked {review?.checked || row.source.checked}</p>
    <p>Original source check {row.source.verifiedAt} · day precision</p>
    {row.history.length > 0 && <details><summary>Earlier source versions</summary><ol>
      {row.history.map(v => <li key={v.version}>v{v.version} · <a href={v.source.url}>{v.source.title}</a> · checked {v.source.checked}</li>)}
    </ol></details>}
    {row.related && <p>Related record · {directory.records.find(r => r.id === row.related)?.title}</p>}
    <button disabled={selected || locked} onClick={choose}>{selected ? 'Selected for checklist' : 'Prepare checklist'}</button>
    <SourceReview {...{ row, review, data, admin }} />
  </article>;
}

function Plan({ plan, setPlan, data, clear }) {
  const row = directory.records.find(r => r.id === plan.recordId);
  const [message, setMessage] = useState('');
  const [approved, setApproved] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const day = today();
  const output = row ? summary(plan, row, data.reviews[row.id], day) : '';
  const allowed = !!output && approved === JSON.stringify([plan, output]);
  function update(next) { setPlan(next); setApproved(''); }
  function record(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = advance(plan, form.get('stage'), form.get('date'), day);
    if (!next) { setMessage('Check the stage and date. Events must be in order and not duplicated.'); return; }
    update(next); setMessage('Personal milestone recorded.'); e.currentTarget.reset();
  }
  function save() {
    const clean = validatePlan(plan, directory.records, day);
    if (!clean) { setMessage('Select a valid record before saving.'); return; }
    try { sessionStorage.setItem(storageKey, JSON.stringify(clean)); setMessage('Private draft saved for this browser session.'); }
    catch { setMessage('Session storage unavailable. Keep this page open or download a summary.'); }
  }
  function restore() {
    try {
      const raw = sessionStorage.getItem(storageKey);
      const clean = raw && validatePlan(JSON.parse(raw), directory.records, day);
      if (!clean) { setMessage('No valid saved draft. Clear it and start again.'); return; }
      update(clean); setMessage('Draft recovered. Check the current source again.');
    } catch { setMessage('Saved draft unavailable. Clear it and start again.'); }
  }
  function erase() {
    try { sessionStorage.removeItem(storageKey); } catch { setMessage('Storage could not be cleared. Check browser settings.'); return; }
    clear(); setConfirmClear(false); setApproved(''); setMessage('Private draft cleared.');
  }
  function download() {
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'grant-preparation.txt'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return <section className="weg-plan" aria-labelledby="weg-plan-title"><h2 id="weg-plan-title">2. Private preparation and follow-up</h2>
    <p>Choose a record above. Track your own steps without entering names, bank details, identity numbers or documents. Milestones do not confirm an award or payment.</p>
    {row ? <>
      <h3>{row.title}</h3>
      <fieldset><legend>Preparation prompts</legend><p>These are optional planning prompts. The authority decides which documents are mandatory.</p>
        {row.checklist.map(k => <label key={k}><input type="checkbox" checked={plan.checks.includes(k)} onChange={e => update({
          ...plan, checks: e.target.checked ? [...plan.checks, k] : plan.checks.filter(c => c !== k),
        })} /> {docs[k]}</label>)}
      </fieldset>
      <p role="status">Current personal stage · {stages[stage(plan)]}</p>
      {plan.events.length ? <ol>{plan.events.map((event, i) => <li key={i}>{event.date} · {stages[event.stage]}</li>)}</ol> : <p>No personal milestones recorded.</p>}
      <form key={stage(plan)} onSubmit={record}>
        <label>Next personal milestone<select name="stage">{nextStages[stage(plan)].map(k => <option key={k} value={k}>{stages[k]}</option>)}</select></label>
        <label>Milestone date<input required type="date" name="date" min={plan.events.at(-1)?.date} max={day} /></label>
        <button>Record milestone</button>
      </form>
      {plan.events.length > 0 && <button onClick={() => update({ ...plan, events: plan.events.slice(0, -1) })}>Undo last milestone</button>}
      <p>Save only on a trusted device. Browser session restoration may retain the draft.</p>
      <button onClick={save}>Save session draft</button>
      <label><input type="checkbox" checked={allowed} onChange={e => setApproved(e.target.checked ? JSON.stringify([plan, output]) : '')} /> I reviewed this summary for export or printing.</label>
      <button disabled={!allowed} onClick={download}>Download summary</button>
      <button disabled={!allowed} onClick={() => window.print()}>Print summary</button>
      {allowed && <pre className="weg-print">{output}</pre>}
    </> : <p>No record selected.</p>}
    <button onClick={restore}>Recover session draft</button>
    <button onClick={() => setConfirmClear(true)}>Clear private draft</button>
    {confirmClear && <p><button onClick={erase}>Confirm clear</button><button onClick={() => setConfirmClear(false)}>Cancel</button></p>}
    <p role="status">{message}</p>
  </section>;
}

function Journey({ admin }) {
  const data = useSourceReviews(endpoint, directory);
  const [filters, setFilters] = useState(defaults);
  const [page, setPage] = useState(1);
  const [plan, setPlan] = useState(newPlan);
  const result = search(directory.records, filters, data.reviews, today(), page);
  function change(key, value) {
    setFilters(f => ({ ...f, [key]: value, ...(key === 'state' && { district: '', municipality: '' }),
      ...(key === 'district' && { municipality: '' }) })); setPage(1);
  }
  const districts = [...new Set(directory.records.filter(r => r.state === filters.state && r.district).map(r => r.district))];
  const municipalities = [...new Set(directory.records.filter(r => r.state === filters.state && r.district === filters.district && r.municipality).map(r => r.municipality))];
  function select(label, key, options) {
    return <label>{label}<select value={filters[key]} onChange={e => change(key, e.target.value)}>
      <option value="">All</option>{options.map(value => <option key={value}>{value}</option>)}
    </select></label>;
  }
  const messages = { loading: 'Loading source reviews…', offline: 'Offline. Reconnect to check current guidance.',
    failed: 'Source reviews unavailable. Retry or check the official link.', partial: 'Some reviews are unavailable or incomplete.' };
  return <main className="weg"><header><h1>Women entrepreneurship grant disclosure guide</h1>
    <p>Explore published selection, disbursement and reporting information. This guide cannot decide eligibility, approve grants or file applications.</p>
    <p>Residents can prepare a private checklist. Site reviewers can flag sources for correction. Authorized administrators can verify or withhold source guidance.</p>
  </header>
    <section><h2>1. Find a source</h2>
      <p>Search titles, authorities, jurisdictions or record types. State references apply across that state. District entries appear only when that district is selected. Municipal rules are not listed unless verified.</p>
      <div className="weg-grid">
        {select('State or UT', 'state', areas)}
        {select('District', 'district', districts)}
        {select('Municipality', 'municipality', municipalities)}
        {select('Record type', 'kind', kinds)}
        {select('Source state', 'status', [...new Set(['dated', 'historical', 'stale', 'conflicting', 'unverified', ...statuses.filter(s => !['published', 'historical'].includes(s))])])}
        <label>Search<input type="search" maxLength={90} value={filters.query} onChange={e => change('query', e.target.value)} /></label>
        {select('Sort', 'sort', ['title', 'checked'])}
      </div>
      <button onClick={() => { setFilters(defaults); setPage(1); }}>Reset filters</button>
      <p role="status">{messages[data.status]}</p>
      <button disabled={data.status === 'loading' || data.status === 'offline'} onClick={data.reload}>Refresh reviews</button>
      {directory.partial && <p role="alert">Invalid records were withheld.</p>}
      <p role="status">{result.total} matching records · Page {result.page} of {result.pages}</p>
      {result.total === 0 && <p>No matching records. Reset filters or confirm directly with the authority.</p>}
      <div className="weg-cards">{result.rows.map(row => <RecordCard key={row.id} {...{ row, data, admin }}
        selected={plan.recordId === row.id} locked={!!plan.recordId}
        choose={() => setPlan({ ...newPlan(), recordId: row.id, version: row.version })} />)}</div>
      <nav aria-label="Source pages"><button disabled={result.page <= 1} onClick={() => setPage(result.page - 1)}>Previous</button>
        <button disabled={result.page >= result.pages} onClick={() => setPage(result.page + 1)}>Next</button></nav>
    </section>
    <Plan {...{ plan, setPlan, data }} clear={() => setPlan(newPlan())} />
    <ProposalDesk admin={admin} offline={data.status === 'offline'} />
  </main>;
}
export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  return <Journey key={auth?.user?.id || 'guest'} admin={admin} />;
}
