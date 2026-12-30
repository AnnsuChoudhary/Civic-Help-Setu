import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { istDay } from '../../services/issue2356ScholarshipAlertService.js';
import { DISTRICTS, RECORDS, STATES, findRecords, freshness, indexRecords, sourceUrl } from './catalog.js';
import { advance, CHECKS, createPlan, makeSummary, nextStages, STAGES, SUPPORT } from './workflow.js';
import './workspace.css';

const endpoint = '/api/disability-pension-review-sources';
const indexed = indexRecords(RECORDS);
const directory = { records: indexed, partial: indexed.length !== RECORDS.length };
const reasons = { broken: 'Source link unavailable', changed: 'Source changed', conflict: 'Conflicting guidance', appeal: 'Request reconsideration' };
const today = () => istDay(new Date());
const messages = { loading: 'Loading editorial status…', failed: 'Review service unavailable. Confirm with the issuing office or retry.',
  offline: 'Offline. Bundled references and local preparation remain available.', partial: 'Some review records are unavailable. Confirm with the issuing office.' };

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = 'pension-review-preparation.txt'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SourceCard({ record, review, service, admin }) {
  const [reason, setReason] = useState('broken');
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState(false);
  const earlier = directory.records.filter(r => r.kind === record.kind && r.version < record.version);
  const age = freshness(review?.checked || record.source.checked, today());
  const held = review?.publication === 'withheld' || review?.pending.some(reason => ['conflict', 'changed', 'broken'].includes(reason)) || age !== 'checked';
  async function send(action) {
    setBusy(true); setMessage('');
    try {
      await service.submit(record, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setMessage(action === 'submit' ? 'Source flag sent to site reviewers. No pension request was filed.' : 'Editorial decision recorded.');
      setVerified(false); setEvents(null);
    } catch { setMessage('Update unconfirmed. Refresh review status before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    setMessage('');
    try {
      const token = await admin?.getSessionToken();
      if (!token) throw Error();
      const res = await fetch(`${endpoint}?history=${encodeURIComponent(record.id)}`, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (!Array.isArray(data.events)) throw Error();
      setEvents(data.events);
    } catch { setMessage('Audit history unavailable. Sign in again or retry.'); }
  }
  return <article className="dprv-card">
    <h3>{record.title}</h3>
    <p>{record.authority} · State-wide reference · Version {record.version}</p>
    {held ? <p className="dprv-warning">Guidance withheld or overdue for review. Confirm directly with the issuing office.</p> : <p>{record.guidance}</p>}
    <p>Published {record.source.published || 'date unavailable'} · Effective {record.source.effective || 'date unavailable'} · Last checked {review?.checked || record.source.checked}</p>
    <p><a href={sourceUrl(record.source)} target="_blank" rel="noopener noreferrer">{record.source.title} (official source, new tab)</a></p>
    <p>Editorial status {review ? `${review.publication}${review.pending.length ? ' · correction pending' : ''}` : 'unavailable'}. This is not an individual hearing notice.</p>
    {earlier.length > 0 && <details><summary>Earlier source versions</summary><ol>{earlier.map(r => <li key={r.id}>
      Version {r.version} · checked {r.source.checked} · <a href={sourceUrl(r.source)}>{r.source.title}</a>
    </li>)}</ol></details>}
    {review && <details><summary>Report a source concern</summary>
      <label>Concern<select value={reason} onChange={e => setReason(e.target.value)}>{Object.entries(reasons).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
      <button type="button" disabled={busy} onClick={() => send('submit')}>Send source flag</button>
      {admin && <fieldset><legend>Editorial review</legend>
        <label><input type="checkbox" checked={verified} onChange={e => setVerified(e.target.checked)} /> I checked this source version with the issuing authority today.</label>
        <button type="button" disabled={!verified || busy} onClick={() => send('publish')}>Verify source</button>
        <button type="button" disabled={busy} onClick={() => send('withhold')}>Withhold source</button>
        <button type="button" onClick={history}>Load audit history</button>
        {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
      </fieldset>}
    </details>}
    <p role="status">{message}</p>
  </article>;
}

function Preparation({ location, records, reviewStatus }) {
  const [plan, setPlan] = useState(createPlan);
  const [date, setDate] = useState(today);
  const [noticeDate, setNoticeDate] = useState('');
  const [hearingDate, setHearingDate] = useState('');
  const [hearingTime, setHearingTime] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [support, setSupport] = useState([]);
  const [confirmed, setConfirmed] = useState(false);
  const [share, setShare] = useState(false);
  const [message, setMessage] = useState('');
  function move(stage) {
    const result = advance(plan, stage, { date, noticeDate, hearingDate, hearingTime, preferredDate, support, confirmed }, today());
    if (result.error) { setMessage(result.error); return; }
    setPlan(result.plan); setShare(false); setConfirmed(false); setMessage('Preparation step recorded locally.');
  }
  return <section className="dprv-panel" aria-labelledby="dprv-prepare">
    <h2 id="dprv-prepare">Prepare a private follow-up</h2>
    <p>These are planner checks, not official document requirements. Nothing is sent to a pension office. Do not enter identity, medical or bank details.</p>
    <fieldset><legend>Preparation checklist</legend>{CHECKS.map(c => <label key={c.id} className="dprv-check">
      <input type="checkbox" checked={plan.checked.includes(c.id)} onChange={() => {
        setPlan(old => ({ ...old, checked: old.checked.includes(c.id) ? old.checked.filter(id => id !== c.id) : [...old.checked, c.id] })); setShare(false);
      }} /> {c.text} ({c.needed ? 'needed for access planning' : 'optional'})
    </label>)}</fieldset>
    <p>Local stage <strong>{STAGES[plan.stage]}</strong></p>
    {nextStages(plan).length > 0 && <div className="dprv-fields">
      <label>Activity date<input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} /></label>
      {plan.stage === 'draft' && <label>Notice date on your notice<input type="date" value={noticeDate} max={today()} onChange={e => setNoticeDate(e.target.value)} /></label>}
      {nextStages(plan).includes('access-planned') && <fieldset><legend>Optional hearing access preferences</legend>
        <label>Preferred date, if any<input type="date" value={preferredDate} onChange={e => setPreferredDate(e.target.value)} /></label>
        {Object.entries(SUPPORT).map(([id, label]) => <label className="dprv-check" key={id}><input type="checkbox" checked={support.includes(id)}
          onChange={() => setSupport(old => old.includes(id) ? old.filter(s => s !== id) : [...old, id])} /> {label}</label>)}
        <p>These preferences do not book a hearing or establish that support is available.</p>
      </fieldset>}
      {nextStages(plan).includes('hearing-confirmed') && <>
        <label>Hearing date confirmed by office, if applicable<input type="date" value={hearingDate} onChange={e => { setHearingDate(e.target.value); setConfirmed(false); }} /></label>
        <label>Confirmed time in India time, if provided<input type="time" value={hearingTime} onChange={e => { setHearingTime(e.target.value); setConfirmed(false); }} /></label>
        <label className="dprv-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked this date with the issuing office.</label>
      </>}
      {nextStages(plan).map(stage => <button type="button" key={stage} onClick={() => move(stage)}>Record {STAGES[stage]}</button>)}
    </div>}
    <ol aria-label="Local activity history">{plan.history.map(h => <li key={h.stage}>{h.date} · {STAGES[h.stage]} (self-reported)</li>)}</ol>
    <label className="dprv-check"><input type="checkbox" checked={share} onChange={e => setShare(e.target.checked)} /> I reviewed this summary for download.</label>
    <button type="button" disabled={!share} onClick={() => { download(makeSummary(plan, location, records, reviewStatus)); setMessage('Summary downloaded.'); }}>Download preparation summary</button>
    <button type="button" onClick={() => { setPlan(createPlan()); setNoticeDate(''); setHearingDate(''); setHearingTime(''); setPreferredDate(''); setSupport([]); setConfirmed(false); setShare(false); setMessage('Local preparation cleared.'); }}>Clear local preparation</button>
    <p role="status">{message}</p>
  </section>;
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const service = useSourceReviews(endpoint, directory);
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const rows = findRecords(directory.records, { state, district, query, kind });
  return <main className="dprv-shell">
    <header className="dprv-panel"><h1>Disability pension review and hearing planner</h1>
      <p>Find published review routes and prepare questions about an official notice or an accessible hearing. Civic Help Setu cannot schedule hearings, decide eligibility or submit an appeal.</p>
      <p>Choose your state and district first. The references below cover Kerala state procedures. Other states need confirmation from their own pension authority.</p>
    </header>
    <section className="dprv-panel" aria-labelledby="dprv-find"><h2 id="dprv-find">Find a review route</h2>
      <div className="dprv-fields">
        <label>State or UT<select value={state} onChange={e => { setState(e.target.value); setDistrict(''); }}><option value="">Select state or UT</option>{STATES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>District<select value={district} disabled={state !== 'Kerala'} onChange={e => setDistrict(e.target.value)}><option value="">Select district</option>{state === 'Kerala' && DISTRICTS.map(d => <option key={d}>{d}</option>)}</select></label>
        <label>Search routes<input type="search" maxLength={80} value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label>Review type<select value={kind} onChange={e => setKind(e.target.value)}><option value="">All types</option><option value="beneficiary-list">Beneficiary list</option><option value="service-delivery">Service delivery</option></select></label>
      </div>
      <button type="button" onClick={() => { setQuery(''); setKind(''); setState(''); setDistrict(''); }}>Reset filters</button>
      <p role="status">{!state ? 'Select a state and district to see applicable references.' : state !== 'Kerala' ? 'No verified directory records for this state. Check the official state pension authority.' : !district ? 'Select a Kerala district.' : `${rows.length} matching references. State-wide guidance is not a district hearing schedule.`}</p>
      <p role="status">{messages[service.status] || 'Editorial status loaded.'}</p>
      {['failed', 'partial'].includes(service.status) && <button type="button" onClick={service.reload}>Retry review service</button>}
      {rows.map(record => <SourceCard key={record.id} record={record} review={service.reviews[record.id]} service={service} admin={admin} />)}
      {state && <p><a href="https://www.india.gov.in/" target="_blank" rel="noopener noreferrer">National Portal of India (government directory, new tab)</a></p>}
    </section>
    <Preparation key={`${state}/${district}`} location={{ state, district }} records={rows} reviewStatus={service.status || 'loaded'} />
  </main>;
}
