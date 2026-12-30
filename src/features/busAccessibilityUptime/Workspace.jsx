import { useEffect, useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { useSourceReviews } from '../../hooks/useSourceReviews';
import { equipment, operators, outcomes, sourceReasons } from './catalog';
import { addWindow, bodies, defaults, directory, districts, evaluate, kinds, metrics, newPlan, search,
  states, summary, today, validatePlan, validReport } from './model';
import './workspace.css';

const endpoint = '/api/bus-accessibility-uptime';
const storage = 'bus-accessibility-private-v1:';
const reviewStatus = { loading: 'Checking source reviews…', offline: 'Offline. Private planning remains available.',
  failed: 'Source reviews unavailable. Retry or check the official source.', partial: 'Some source reviews are incomplete.' };

async function request(path, body, admin, signal) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal?.addEventListener('abort', cancel);
  const timer = setTimeout(cancel, 8000);
  try {
    const token = admin ? await admin.getSessionToken() : null;
    const res = await fetch(endpoint + path, { method: body ? 'POST' : 'GET', cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
      body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw Error();
    return await res.json();
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
}
function Select({ label, value, onChange, options, disabled = false }) {
  return <label>{label}<select value={value} disabled={disabled} onChange={e => onChange(e.target.value)}>
    <option value="">Choose</option>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
  </select></label>;
}
const choices = values => Object.fromEntries(values.map(v => [v, v]));
function SourceCard({ row, data, admin }) {
  const review = data.reviews[row.id];
  const [reason, setReason] = useState('broken');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function send(action) {
    setBusy(true);
    try {
      await data.submit(row, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setMessage(action === 'submit' ? 'Flag sent for site review.' : 'Site review recorded.');
      setConfirmed(false);
    } catch { setMessage('Update unconfirmed. Refresh before retrying.'); }
    finally { setBusy(false); }
  }
  const held = review?.publication === 'withheld' || review?.pending.includes('conflict') ||
    ['withdrawn', 'superseded', 'conflicting', 'incomplete'].includes(row.source.status);
  return <article><h3>{row.source.title}</h3>
    <p>{row.authority} · {row.state} · {row.kind}</p>
    <p>{row.status} {row.alerts.join(' · ')}</p>
    {!held && <p>Explanatory summary · {row.source.text}</p>}
    <p><a href={row.source.url} target="_blank" rel="noopener noreferrer">Open official source (new tab)</a></p>
    <p>{row.source.section} · Published {row.source.published || 'unknown'} · Checked {row.checked} · v{row.version}</p>
    {row.versions.length > 1 && <details><summary>Source versions</summary><ol>{row.versions.map(v =>
      <li key={v.version}>v{v.version} · <a href={v.url}>{v.title}</a> · {v.checked}</li>)}</ol></details>}
    <details><summary>Flag source or review</summary>
      <p>Only the source ID, revision and reason are sent. Do not include passenger details.</p>
      <Select label="Source concern" value={reason} onChange={setReason} options={sourceReasons} />
      <button disabled={!review || !!data.status || busy} onClick={() => send('submit')}>Send source flag</button>
      {admin && review && <fieldset><legend>Authorized source review</legend>
        <p>Pending · {review.pending.map(k => sourceReasons[k] || k).join(', ') || 'None'}</p>
        <label><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked the authority source today.</label>
        <button disabled={!confirmed || !!data.status || busy} onClick={() => send('publish')}>Verify source</button>
        <button disabled={!!data.status || busy} onClick={() => send('withhold')}>Withhold source</button>
      </fieldset>}
      <p role="status">{message}</p>
    </details>
  </article>;
}
function Directory({ data, admin, rows }) {
  const [filters, setFilters] = useState(defaults);
  const [page, setPage] = useState(1);
  const result = search(rows, filters, page);
  function change(k, v) {
    setPage(1); setFilters(f => ({ ...f, [k]: v, ...(k === 'state' && { district: '', body: '' }) }));
  }
  const select = (label, key, options) => <Select {...{ label, options }} value={filters[key]} onChange={v => change(key, v)} />;
  return <section><h2>1. Find public guidance</h2>
    <p>National guidance appears alongside matching state records. District and local-body filters apply to local records where published. These sources do not show live equipment status.</p>
    <div className="bau-grid">
      {select('State or UT', 'state', choices(states))}
      {filters.state === 'Delhi' && select('District', 'district', choices(districts))}
      {filters.state === 'Delhi' && select('Local body', 'body', choices(bodies))}
      {select('Record type', 'kind', choices(kinds))}
      {select('Source status', 'status', choices(['guidance', 'historical', 'unverified', 'superseded', 'withdrawn', 'conflicting', 'incomplete']))}
      <label>Search sources<input type="search" maxLength={90} autoComplete="off" value={filters.query} onChange={e => change('query', e.target.value)} /></label>
      {select('Sort', 'sort', { title: 'Source title', checked: 'Last checked' })}
    </div>
    <button onClick={() => { setFilters(defaults); setPage(1); }}>Reset filters</button>
    <p role="status">{result.total} matching records · Page {result.page} of {result.pages}</p>
    {!result.total && <p>No matching records. Reset filters or contact the relevant operator.</p>}
    <div className="bau-cards">{result.rows.map(row => <SourceCard key={row.id} {...{ row, data, admin }} />)}</div>
    <nav aria-label="Source pages"><button disabled={result.page <= 1} onClick={() => setPage(result.page - 1)}>Previous</button>
      <button disabled={result.page >= result.pages} onClick={() => setPage(result.page + 1)}>Next</button></nav>
  </section>;
}
function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'private-bus-accessibility-summary.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function PrivateWorksheet({ rows, draftKey, now }) {
  const [plan, setPlan] = useState(newPlan);
  const [message, setMessage] = useState('');
  const [approved, setApproved] = useState('');
  const [clearing, setClearing] = useState(false);
  const m = metrics(plan.windows);
  const text = summary(plan, now, rows);
  const allowed = !!text && approved === JSON.stringify([plan, text]);
  function update(p) { setPlan(p); setApproved(''); }
  function add(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const next = addWindow(plan, { date: f.get('date'), start: f.get('start'), end: f.get('end'), outcome: f.get('outcome') }, now);
    if (!next) { setMessage('Choose an operator and equipment, and enter a past, non-overlapping time window.'); return; }
    update(next); setMessage('Observation window added.'); e.currentTarget.reset();
  }
  function save() {
    if (!validatePlan(plan, now)) { setMessage('Choose an operator and equipment first.'); return; }
    try { sessionStorage.setItem(draftKey, JSON.stringify(plan)); setMessage('Draft saved for this browser session.'); }
    catch { setMessage('Storage unavailable. Keep this page open or download a reviewed summary.'); }
  }
  function recover() {
    try {
      const p = validatePlan(JSON.parse(sessionStorage.getItem(draftKey)), now);
      if (!p) { setMessage('No valid session draft. Clear it and start again.'); return; }
      update(p); setMessage('Draft recovered.'); setClearing(false);
    } catch { setMessage('Draft unavailable. Clear it and start again.'); }
  }
  function clear() {
    try { sessionStorage.removeItem(draftKey); }
    catch { setMessage('Storage could not be cleared.'); return; }
    update(newPlan()); setClearing(false); setMessage('Private draft cleared.');
  }
  return <section><h2>2. Private observation worksheet</h2>
    <p>Enter only times you observed, in India Standard Time. Use one equipment category at a time. Windows may cover different buses. Do not enter passenger names, vehicle identifiers or precise locations.</p>
    <div className="bau-grid">
      <Select label="Operator" value={plan.operator} options={Object.fromEntries(Object.entries(operators).map(([k,v]) => [k,v.label]))}
        disabled={plan.windows.length > 0} onChange={operator => update({ ...plan, operator })} />
      <Select label="Equipment or assistance" value={plan.equipment} options={equipment}
        disabled={plan.windows.length > 0} onChange={equipment => update({ ...plan, equipment })} />
    </div>
    <form onSubmit={add}><div className="bau-grid">
      <label>Observation date<input required type="date" name="date" max={today()} /></label>
      <label>Start time (IST)<input required type="time" name="start" /></label>
      <label>End time (IST)<input required type="time" name="end" /></label>
      <label>Observed outcome<select name="outcome" required defaultValue=""><option value="">Choose</option>
        {Object.entries(outcomes).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
    </div><button>Add observation window</button></form>
    <p role="status">Known observed minutes {m.known} · Available {m.available} · Unavailable {m.unavailable} · Unknown {m.unknown}</p>
    <p>Observed availability · {m.percent === null ? 'Unknown' : m.percent + '% of known observed minutes'}. Unknown time is excluded. This is not fleet uptime or an official finding.</p>
    <ol>{plan.windows.map((w, i) => <li key={w.date + w.start}>{w.date} · {w.start}–{w.end} · {outcomes[w.outcome]}
      <button onClick={() => update({ ...plan, windows: plan.windows.filter((_, j) => i !== j) })}>Remove window</button></li>)}</ol>
    <p>Keep the worksheet in memory or explicitly save it for this browser session. Avoid saving on shared devices.</p>
    <button onClick={save}>Save session draft</button><button onClick={recover}>Recover session draft</button>
    <button onClick={() => setClearing(true)}>Clear private draft</button>
    {clearing && <p><button onClick={clear}>Confirm clear</button><button onClick={() => setClearing(false)}>Cancel</button></p>}
    <label><input type="checkbox" checked={allowed} disabled={!text} onChange={e => setApproved(e.target.checked ? JSON.stringify([plan, text]) : '')} />
      I reviewed this summary and will keep it private.</label>
    <button disabled={!allowed} onClick={() => download(text)}>Download summary</button>
    <button disabled={!allowed} onClick={() => window.print()}>Print summary</button>
    {allowed && <pre className="bau-print">{text}</pre>}
    <p role="status">{message}</p>
  </section>;
}

function CommunityDesk({ admin, offline }) {
  const [category, setCategory] = useState('');
  const [outcome, setOutcome] = useState('');
  const [date, setDate] = useState('');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [aggregate, setAggregate] = useState(null);
  const [queue, setQueue] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [history, setHistory] = useState(null);
  useEffect(() => {
    if (offline) return;
    const controller = new AbortController();
    request('?view=aggregate&operator=dtc', null, null, controller.signal).then(data => {
      if (!controller.signal.aborted) setAggregate(Array.isArray(data.groups) ? data : { error: true });
    }).catch(() => { if (!controller.signal.aborted) setAggregate({ error: true }); });
    return () => controller.abort();
  }, [offline, refresh]);
  async function send(e) {
    e.preventDefault();
    if (!consent) return;
    const report = { action: 'report', operator: 'dtc', category, outcome, date, consent };
    if (!validReport(report, today())) { setMessage('Choose a valid observation date within the last 90 days.'); return; }
    setBusy(true);
    try {
      const result = await request('', report);
      setMessage(result.duplicate ? 'This broad observation was already recorded.' : 'Sent for site review. No complaint was filed with DTC.');
      setConsent(false); setRefresh(n => n + 1);
    } catch { setMessage('Submission unconfirmed. Check the date and connection, then retry safely.'); }
    finally { setBusy(false); }
  }
  async function loadQueue() {
    setBusy(true); setHistory(null);
    try {
      const result = await request('?view=queue', null, admin);
      if (!Array.isArray(result.reports)) throw Error();
      setQueue(result); setMessage('Review queue loaded.');
    } catch { setQueue(null); setMessage('Review queue unavailable or access denied.'); }
    finally { setBusy(false); }
  }
  async function decide(id, decision) {
    setBusy(true);
    try {
      await request('', { action: 'decide', id, decision }, admin);
      setMessage('Site review recorded. Reviewed observations remain unverified.');
      setQueue(null); setRefresh(n => n + 1);
    } catch { setMessage('Decision unconfirmed. Reload the queue before retrying.'); setQueue(null); }
    finally { setBusy(false); }
  }
  async function audit(id) {
    setBusy(true);
    try {
      const result = await request('?view=history&id=' + encodeURIComponent(id), null, admin);
      if (!Array.isArray(result.events)) throw Error();
      setHistory(result.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
    finally { setBusy(false); }
  }
  return <section><h2>3. Broad community observations</h2>
    <p>Delhi Transport Corporation observations are voluntary and unverified. They do not establish an operator fault. For an official complaint, use the <a href="https://dtc.delhi.gov.in/dtc/citizen-charter" target="_blank" rel="noopener noreferrer">DTC charter (new tab)</a>.</p>
    <h3>Reviewed observation groups</h3>
    <p>Last 90 days. Groups show distinct observation days after site review, with at least three days per group. These are not fleet uptime figures.</p>
    {offline ? <p>Offline. Reconnect to load groups.</p> : !aggregate ? <p role="status">Loading observation groups…</p> :
      aggregate.error ? <p role="alert">Groups unavailable. Retry below.</p> : aggregate.limited ? <p>Coverage limit reached. No groups shown.</p> :
      aggregate.groups.length ? <ul>{aggregate.groups.map(g => <li key={g.category + g.outcome}>
        {equipment[g.category]} · {outcomes[g.outcome]} · {g.days} distinct days</li>)}</ul> :
        <p>No groups meet the publication threshold.</p>}
    <button disabled={offline || busy} onClick={() => { setAggregate(null); setRefresh(n => n + 1); }}>Refresh groups</button>
    <form onSubmit={send}>
      <p>Send only the category, outcome and date for DTC. No route, passenger, vehicle or contact identifiers are collected.</p>
      <div className="bau-grid">
        <Select label="Observation category" value={category} options={equipment} onChange={v => { setCategory(v); setConsent(false); }} />
        <Select label="Observation outcome" value={outcome} options={outcomes} onChange={v => { setOutcome(v); setConsent(false); }} />
        <label>Observation day<input type="date" required max={today()} value={date} onChange={e => { setDate(e.target.value); setConsent(false); }} /></label>
      </div>
      <label><input type="checkbox" required checked={consent} onChange={e => setConsent(e.target.checked)} /> I consent to send these broad details for site review.</label>
      <button disabled={!consent || !category || !outcome || !date || offline || busy}>Send for site review</button>
    </form>
    {admin && <fieldset><legend>Scoped administrator review</legend>
      <button disabled={offline || busy} onClick={loadQueue}>Load review queue</button>
      {queue?.limited && <p>Queue is limited. Contact the site administrator to review remaining records.</p>}
      {queue && !queue.reports.length && <p>No pending observations in this scope.</p>}
      <ul>{queue?.reports.map(r => <li key={r.id}>{operators[r.operator].label} · {r.date} · {equipment[r.category]} · {outcomes[r.outcome]}
        <button disabled={busy} onClick={() => decide(r.id, 'reviewed')}>Mark reviewed</button>
        <button disabled={busy} onClick={() => decide(r.id, 'rejected')}>Reject</button>
        <button disabled={busy} onClick={() => audit(r.id)}>View audit</button></li>)}</ul>
      {history && <ol>{history.map((e, i) => <li key={i}>{e.action} · {e.at}</li>)}</ol>}
    </fieldset>}
    <p role="status">{message}</p>
  </section>;
}

function Journey({ admin, draftKey }) {
  const data = useSourceReviews(endpoint, directory);
  const [now] = useState(() => new Date());
  const rows = directory.records.map(r => evaluate(r,
    ['loading', 'offline', 'failed'].includes(data.status) ? null : data.reviews[r.id], today()));
  const offline = data.status === 'offline';
  return <main className="bau"><header><h1>Public bus accessibility and assistance observations</h1>
    <p>Explore official guidance, record private observation windows and review broad community trends. The site cannot verify live equipment, dispatch assistance or file an official complaint.</p>
    <p>Residents prepare privately or send broad observations. Scoped site reviewers assess submissions. Administrators maintain sources and review permissions.</p>
  </header>
    <p role="status">{reviewStatus[data.status]}</p>
    <button disabled={offline || data.status === 'loading'} onClick={data.reload}>Refresh source reviews</button>
    <Directory {...{ data, admin, rows }} />
    <PrivateWorksheet {...{ rows, draftKey, now }} />
    <CommunityDesk {...{ admin, offline }} />
  </main>;
}
export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const owner = auth?.user?.isClerk ? auth.user.id : 'guest';
  return <Journey key={owner} admin={admin} draftKey={storage + owner} />;
}
