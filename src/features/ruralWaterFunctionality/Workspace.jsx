import { useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/AsyncStatePanel.jsx';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { istDay } from '../../services/issue2356ScholarshipAlertService.js';
import { CHECKED, DISTRICTS, indexRecords, RECORDS, searchRecords, sourceHealth, STATES } from './catalog.js';
import { advance, CHECKS, cleanDraft, draftSummary, ISSUES, newDraft, nextStages, REPORT_DECISIONS, STAGES, STORAGE_KEY, validDraft, validReport } from './workflow.js';
import './workspace.css';

const index = indexRecords(RECORDS);
const directory = { records: index.records, partial: index.rejected.length > 0 };
const sourceEndpoint = '/api/rural-water-functionality-reviews';
const reportEndpoint = '/api/rural-water-observations';
const today = () => istDay(new Date());
const reasons = { broken: 'Source unavailable', changed: 'Source changed', conflict: 'Conflicting information', appeal: 'Request reconsideration' };
const kinds = { maintenance: 'Village maintenance', assessment: 'Assessment', escalation: 'Escalation' };

async function request(url, { method = 'GET', body, token } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { method, cache: 'no-store', signal: controller.signal,
      headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
      body: body ? JSON.stringify(body) : undefined });
    if (!response.ok) throw Error();
    return await response.json();
  } finally { clearTimeout(timer); }
}
function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'rural-water-repair-preparation.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SourceCard({ record, review, service, admin }) {
  const [reason, setReason] = useState('broken');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [events, setEvents] = useState(null);
  const health = sourceHealth(record, today(), review);
  async function send(action) {
    setBusy(true); setMessage('');
    try {
      await service.submit(record, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setConfirmed(false); setMessage('Source review recorded by the site. No water complaint was filed.');
    } catch { setMessage('Update unconfirmed. Refresh review status before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    try {
      const token = await admin?.getSessionToken(); if (!token) throw Error();
      const result = await request(`${sourceEndpoint}?history=${encodeURIComponent(record.id)}`, { token });
      if (!Array.isArray(result.events)) throw Error();
      setEvents(result.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
  }
  return <article className="rwf-card"><h3>{record.title}</h3><p>{record.state} · {kinds[record.kind]} · version {record.version} · {record.status}</p>
    <p>Source state <strong>{health}</strong> · editorial {review?.publication || 'unavailable'}{review?.pending.length ? ' · concern pending' : ''}</p>
    {['dated', 'historical'].includes(health) ? <p>{record.guidance}</p> : <p className="rwf-warning">This record needs confirmation before use.</p>}
    <p><a href={record.source.url} target="_blank" rel="noopener noreferrer">{record.source.title} (official, new tab)</a></p>
    <p>{record.source.authority} · {record.locator}</p>
    <p>Published {record.source.published || 'date unavailable'} · checked {review?.checked || record.source.checked}</p>
    {directory.records.some(r => r.series === record.series && r.version < record.version) && <details><summary>Previous versions</summary>
      <ol>{directory.records.filter(r => r.series === record.series && r.version < record.version).map(r => <li key={r.id}>v{r.version} · <a href={r.source.url}>{r.source.title}</a> · checked {r.source.checked}</li>)}</ol></details>}
    <details><summary>Flag source information</summary><label>Concern<select value={reason} onChange={e => setReason(e.target.value)}>
      {Object.entries(reasons).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <button type="button" disabled={!review || busy} onClick={() => send('submit')}>Send source flag</button>
      {admin && <fieldset><legend>Authorized source review</legend><label className="rwf-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked this source and jurisdiction.</label>
        <button type="button" disabled={!review || !confirmed || busy} onClick={() => send('publish')}>Verify source</button>
        <button type="button" disabled={!review || busy} onClick={() => send('withhold')}>Withhold source</button>
        <button type="button" onClick={history}>Load source audit history</button>
        {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}</fieldset>}
    </details><p role="status">{message}</p>
  </article>;
}

function JurisdictionFields({ draft, setDraft }) {
  const locked = draft.history.length > 0;
  return <div className="rwf-fields">
    <label>State or UT<select value={draft.state} disabled={locked} onChange={e => setDraft(d => ({ ...d, state: e.target.value, district: '' }))}>
      <option value="">Choose state</option>{STATES.map(s => <option key={s}>{s}</option>)}</select></label>
    <label>District<select value={draft.district} disabled={!draft.state || locked} onChange={e => setDraft(d => ({ ...d, district: e.target.value }))}>
      <option value="">Choose district</option>{(DISTRICTS[draft.state] || []).map(d => <option key={d}>{d}</option>)}<option value="unknown">Other / not indexed</option></select></label>
    <label>Service area<select value={draft.body} disabled={locked} onChange={e => setDraft(d => ({ ...d, body: e.target.value }))}>
      <option value="rural">Rural village / Gram Panchayat</option><option value="urban">Urban municipality</option></select></label>
  </div>;
}

function RepairDraft({ draft, setDraft, reviews }) {
  const [message, setMessage] = useState('');
  const [confirmedFor, setConfirmedFor] = useState('');
  const [includeVillage, setIncludeVillage] = useState(false);
  const fingerprint = JSON.stringify([draft, reviews]);
  const confirmed = confirmedFor === fingerprint;
  const locked = draft.history.length > 0;
  function update(patch) { setDraft(old => ({ ...old, ...patch })); setConfirmedFor(''); }
  function move(stage) {
    const result = advance(draft, stage, today());
    if (result.error) { setMessage(result.error); return; }
    setDraft(result.draft); setConfirmedFor(''); setMessage('Activity recorded locally.');
  }
  function save() {
    const clean = cleanDraft(draft, today());
    if (!clean) { setMessage('Check the draft fields before saving.'); return; }
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(clean)); setMessage('Draft saved for this tab. Clear it when finished.'); }
    catch { setMessage('Session storage unavailable. The current page still works.'); }
  }
  function recover() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) { setMessage('No saved session draft.'); return; }
      const clean = cleanDraft(JSON.parse(raw), today());
      if (!clean) { setMessage('Saved draft is invalid. Clear it and start again.'); return; }
      setDraft(clean); setConfirmedFor(''); setIncludeVillage(false); setMessage('Session draft recovered.');
    } catch { setMessage('Saved draft unavailable. Clear it and start again.'); }
  }
  function clear() {
    try { sessionStorage.removeItem(STORAGE_KEY); } catch { /* Storage may be unavailable. */ }
    setDraft(newDraft()); setConfirmedFor(''); setIncludeVillage(false); setMessage('Local worksheet cleared.');
  }
  return <section className="rwf-panel" aria-labelledby="rwf-draft"><h2 id="rwf-draft">Private repair preparation</h2>
    <p>Record broad observations and your own follow-up steps. Do not enter names, addresses, phone numbers, credentials or documents. Changing jurisdiction after recording activity requires clearing the worksheet.</p>
    <div className="rwf-fields"><label>Issue category<select value={draft.issue} disabled={locked} onChange={e => update({ issue: e.target.value })}>
        <option value="">Choose category</option>{Object.entries(ISSUES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      <label>Village or Panchayat label (optional, private)<input maxLength={70} value={draft.village} onChange={e => update({ village: e.target.value })} /></label>
      <label>Activity date<input type="date" max={today()} value={draft.date} onChange={e => update({ date: e.target.value })} /></label></div>
    {draft.body === 'urban' && <p className="rwf-warning">Urban municipal services are outside this rural workflow. Use your municipality’s water service channel.</p>}
    <fieldset><legend>Local preparation checklist</legend><p>Needed to mark preparation complete here. Confirm actual requirements with the local office.</p>
      {Object.entries(CHECKS).map(([id, label]) => <label className="rwf-check" key={id}><input type="checkbox" checked={draft.checks.includes(id)} disabled={locked}
        onChange={() => update({ checks: draft.checks.includes(id) ? draft.checks.filter(x => x !== id) : [...draft.checks, id] })} /> {label}</label>)}</fieldset>
    <p>Local stage <strong>{STAGES[draft.stage] || 'Not started'}</strong></p>
    {nextStages(draft).map(stage => <button type="button" key={stage} onClick={() => move(stage)}>{STAGES[stage]}</button>)}
    <ol aria-label="Local activity history">{draft.history.map((event, i) => <li key={i}>{event.date} · {STAGES[event.stage]}</li>)}</ol>
    <p>Saving is optional. A session draft stays in this browser tab and can contain the private village label.</p>
    <button type="button" onClick={save}>Save session draft</button><button type="button" onClick={recover}>Recover session draft</button>
    <label className="rwf-check"><input type="checkbox" checked={includeVillage} onChange={e => { setIncludeVillage(e.target.checked); setConfirmedFor(''); }} /> Include private village label in export</label>
    <label className="rwf-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmedFor(e.target.checked ? fingerprint : '')} /> I reviewed this summary for download or printing.</label>
    <button type="button" disabled={!confirmed || !validDraft(draft, today())} onClick={() => { download(draftSummary(draft, includeVillage, reviews)); setMessage('Summary downloaded.'); }}>Download summary</button>
    <button type="button" disabled={!confirmed || !validDraft(draft, today())} onClick={() => window.print()}>Print summary</button>
    {confirmed && validDraft(draft, today()) && <div className="rwf-print"><pre>{draftSummary(draft, includeVillage, reviews)}</pre></div>}
    <button type="button" onClick={clear}>Clear worksheet and saved draft</button><p role="status">{message}</p>
  </section>;
}

function ReportForm({ draft, reviews }) {
  const [recordId, setRecordId] = useState('');
  const [observedOn, setObservedOn] = useState('');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const records = searchRecords(directory.records, { state: draft.state, district: draft.district }).rows;
  const available = directory.records.filter(r => !directory.records.some(n => n.previous === r.id) &&
    (r.state === 'India' || r.state === draft.state) && (!r.district || r.district === draft.district));
  async function submit() {
    const body = { state: draft.state, district: draft.district, issue: draft.issue, observedOn, recordId, consent };
    if (!validReport(body, today()) || draft.body !== 'rural') { setMessage('Choose an indexed district, issue, date and source, and confirm consent.'); return; }
    setBusy(true); setMessage('');
    try {
      const result = await request(reportEndpoint, { method: 'POST', body });
      if (!result.id || !result.status) throw Error();
      setMessage(result.duplicate ? `An identical report already exists (${result.status}).` : `Received for site review (${result.status}). No official complaint was filed.`);
      setConsent(false);
    } catch { setMessage('Receipt unconfirmed. Check your connection and retry; duplicate reports are detected.'); }
    finally { setBusy(false); }
  }
  return <section className="rwf-panel"><h2>Optional public-information report</h2>
    <p>Send only the district, date, category and source ID to site reviewers. The private village label and worksheet are never sent. This does not contact a water authority.</p>
    <p>{draft.state || 'No state'} · {draft.district || 'No district'} · {ISSUES[draft.issue] || 'No issue'}</p>
    <label>Observation date<input type="date" max={today()} value={observedOn} onChange={e => { setObservedOn(e.target.value); setConsent(false); }} /></label>
    <label>Related source<select value={recordId} onChange={e => { setRecordId(e.target.value); setConsent(false); }}><option value="">Choose source</option>
      {available.map(r => <option key={r.id} value={r.id}>{r.title} · {r.state}</option>)}</select></label>
    {records.length === 0 && <p>No indexed source for this selection.</p>}
    {recordId && reviews[recordId]?.pending.length > 0 && <p className="rwf-warning">This source already has a concern pending review.</p>}
    <label className="rwf-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} /> I agree to send these broad details for site review.</label>
    <button type="button" disabled={busy || !consent} onClick={submit}>Send for site review</button><p role="status">{message}</p>
  </section>;
}

function ReviewQueue({ admin }) {
  const [rows, setRows] = useState(null);
  const [limited, setLimited] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    try {
      const token = await admin.getSessionToken(); if (!token) throw Error();
      const result = await request(reportEndpoint, { token });
      if (!Array.isArray(result.reports)) throw Error();
      setRows(result.reports); setLimited(result.limited); setMessage('Review queue loaded.');
    } catch { setRows(null); setMessage('Review queue unavailable. Check your access and retry.'); }
    finally { setBusy(false); }
  }
  async function decide(id, decision) {
    setBusy(true);
    try {
      const token = await admin.getSessionToken(); if (!token) throw Error();
      await request(reportEndpoint, { method: 'PATCH', token, body: { id, decision } });
      setRows(old => old.filter(r => r.id !== id)); setMessage('Review decision recorded.');
    } catch { setMessage('Decision unconfirmed. Reload the queue before retrying.'); }
    finally { setBusy(false); }
  }
  return <section className="rwf-panel"><h2>Authorized review queue</h2>
    <button type="button" disabled={busy} onClick={load}>Load review queue</button><p role="status">{message}</p>
    {limited && <p>Results are limited to 100 stored reports. Narrow the deployment’s review process if more exist.</p>}
    {rows?.length === 0 && <EmptyState title="No pending reports in this view" message="Reload to check for new reports." />}
    <ul>{rows?.map(r => <li key={r.id}>{r.state} · {r.district} · {r.observedOn} · {ISSUES[r.issue]} · {r.recordId} · community observation
      {REPORT_DECISIONS.map(d => <button type="button" disabled={busy} key={d} onClick={() => decide(r.id, d)}>{d}</button>)}</li>)}</ul>
  </section>;
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' && auth.getSessionToken ? auth : null;
  const service = useSourceReviews(sourceEndpoint, directory);
  const [draft, setDraft] = useState(newDraft);
  const [filter, setFilter] = useState({ query: '', kind: '', sort: 'title', page: 1 });
  const result = draft.body === 'urban' ? { rows: [], total: 0, page: 1, pages: 1 } : searchRecords(directory.records, { ...filter, state: draft.state, district: draft.district });
  const updateFilter = patch => setFilter(old => ({ ...old, ...patch, page: 1 }));
  return <main className="rwf-shell"><StandardPageHeader eyebrow="Rural water" title="District rural drinking water functionality and repair guide" align="left"
    subtitle="Find published guidance and prepare a village-level repair follow-up." breadcrumbs={[{ label: 'Services', to: '/services' }, { label: 'Rural water repair' }]} />
    <p>This independent guide helps residents prepare. It cannot confirm live water supply, certify water quality or submit a government complaint.</p>
    <section className="rwf-panel"><h2>Find guidance</h2><p>Choose your service area. National references apply broadly; local instructions need confirmation. Clear the worksheet to change jurisdiction after recording activity.</p>
      <JurisdictionFields draft={draft} setDraft={setDraft} />
      <p>Jurisdiction {draft.state || 'India'} · {draft.district || 'District not selected'}</p>
      <div className="rwf-fields"><label>Search guidance<input type="search" maxLength={80} value={filter.query} onChange={e => updateFilter({ query: e.target.value })} /></label>
        <label>Topic<select value={filter.kind} onChange={e => updateFilter({ kind: e.target.value })}><option value="">All topics</option>{Object.entries(kinds).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Sort<select value={filter.sort} onChange={e => updateFilter({ sort: e.target.value })}><option value="title">Title</option><option value="checked">Last checked</option></select></label></div>
      <button type="button" onClick={() => setFilter({ query: '', kind: '', sort: 'title', page: 1 })}>Reset search</button>
      {service.status === 'loading' && <LoadingState title="Loading review status" message="Bundled source references remain available." />}
      {service.status === 'offline' && <p role="status">Offline. Check the official source when connected.</p>}
      {['failed', 'partial'].includes(service.status) && <ErrorState title="Review status unavailable or incomplete" message="Confirm current guidance with the issuing authority." onRetry={service.reload} />}
      {directory.partial && <p className="rwf-warning">Invalid source records were withheld.</p>}
      <p role="status">{result.total} matching references. Search uses the title, topic, authority and guidance.</p>
      {result.total === 0 ? <EmptyState title="No matching references" message={draft.body === 'urban' ? 'Urban municipal services are outside this rural guide.' : 'Reset search or confirm guidance with the local water office.'} /> : result.rows.map(record =>
        <SourceCard key={record.id} record={record} review={service.reviews[record.id]} service={service} admin={admin} />)}
      <nav aria-label="Reference pages"><button type="button" disabled={result.page <= 1} onClick={() => setFilter(f => ({ ...f, page: result.page - 1 }))}>Previous</button>
        <span>Page {result.page} of {result.pages}</span><button type="button" disabled={result.page >= result.pages} onClick={() => setFilter(f => ({ ...f, page: result.page + 1 }))}>Next</button></nav>
      <p>Source checks last bundled on {CHECKED}. District and village repair responsibilities are not verified by these national or state references.</p>
    </section>
    <RepairDraft draft={draft} setDraft={setDraft} reviews={service.reviews} />
    {draft.body === 'rural' && <ReportForm key={`${draft.state}/${draft.district}/${draft.body}/${draft.issue}`} draft={draft} reviews={service.reviews} />}
    {admin && <ReviewQueue admin={admin} />}
  </main>;
}
