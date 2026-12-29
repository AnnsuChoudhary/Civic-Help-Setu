import { useState } from 'react';
import StandardPageHeader from '../../components/common/StandardPageHeader.jsx';
import { LoadingState, EmptyState, ErrorState } from '../../components/common/AsyncStatePanel.jsx';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { istDay } from '../../services/issue2356ScholarshipAlertService.js';
import { assessSource, CHECKED, CITIES, ingest, RECORDS, searchRecords } from './catalog.js';
import { CATEGORIES, CHECKS, createCase, EVIDENCE, exportSummary, nextSteps, OBSERVATIONS, STAGES, transition } from './workflow.js';
import './workspace.css';

const endpoint = '/api/municipal-air-action-reviews';
const index = ingest(RECORDS);
const directory = { records: index.records, partial: index.rejected.length > 0 };
const reasons = { broken: 'Source unavailable', changed: 'Source changed', conflict: 'Conflicting information', appeal: 'Request reconsideration' };
const today = () => istDay(new Date());
function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'air-action-ward-review.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SourceDetails({ record, review, service, auth }) {
  const [reason, setReason] = useState('broken');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState(false);
  const status = assessSource(record, today(), review);
  async function send(action) {
    setBusy(true); setMessage('');
    try {
      await service.submit(record, review.revision, action, action === 'publish' ? 'verified' : reason, auth);
      setMessage('Source review updated. No government complaint was submitted.'); setConfirmed(false); setEvents(null);
    } catch { setMessage('Update unconfirmed. Refresh the review status before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    try {
      const token = await auth?.getSessionToken();
      if (!token) throw Error();
      const res = await fetch(`${endpoint}?history=${encodeURIComponent(record.id)}`, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json(); if (!Array.isArray(data.events)) throw Error();
      setEvents(data.events);
    } catch { setMessage('Audit history unavailable. Check access and retry.'); }
  }
  return <div>
    <p>Source status <strong>{status}</strong> · {review?.publication || 'Editorial status unavailable'}</p>
    <p>This is a published planning or reporting snapshot. Current implementation and ward outcomes require separate confirmation.</p>
    <p>{status === 'dated' ? record.statement : 'This statement needs review. Confirm it with the issuing authority.'}</p>
    {status === 'stale' && <p className="maa-warning">Source review is overdue.</p>}
    {status === 'conflicting' && <p className="maa-warning">A source concern is awaiting review or the record is withheld.</p>}
    <p><a href={record.source.url} target="_blank" rel="noopener noreferrer">{record.source.title} (official source, new tab)</a></p>
    <p>{record.source.authority} · {record.locator}</p>
    <p>Published {record.source.published || 'date not provided'} · Effective {record.source.effective || 'date not provided'} · Checked {review?.checked || record.source.checked}</p>
    {directory.records.some(r => r.series === record.series && r.version < record.version) && <details><summary>Earlier source versions</summary>
      <ol>{directory.records.filter(r => r.series === record.series && r.version < record.version).map(r => <li key={r.id}>v{r.version} · checked {r.source.checked} · <a href={r.source.url}>{r.source.title}</a></li>)}</ol></details>}
    <details><summary>Report a source concern</summary><p>Only the source ID and selected category are sent to site reviewers.</p>
      <label>Concern<select value={reason} onChange={e => setReason(e.target.value)}>{Object.entries(reasons).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
      <button type="button" disabled={!review || busy} onClick={() => send('submit')}>Send source flag</button>
      {auth && <fieldset><legend>Authorized editorial review</legend>
        <label className="maa-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked the source and jurisdiction today.</label>
        <button type="button" disabled={!review || !confirmed || busy} onClick={() => send('publish')}>Verify source</button>
        <button type="button" disabled={!review || busy} onClick={() => send('withhold')}>Withhold source</button>
        <button type="button" onClick={history}>Load audit history</button>
        {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
      </fieldset>}
    </details><p role="status">{message}</p>
  </div>;
}

function WardReview({ record, city, review }) {
  const [state, setState] = useState(createCase);
  const [ward, setWard] = useState('unknown');
  const [date, setDate] = useState(today);
  const [observation, setObservation] = useState('');
  const [evidence, setEvidence] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const status = assessSource(record, today(), review);
  function move(stage) {
    const result = transition(state, stage, { ward, date, observation, evidence }, today(), city.id);
    if (result.error) { setMessage(result.error); return; }
    setState(result.state); setConfirmed(false); setMessage('Saved in this page session only.');
  }
  return <section className="maa-panel" aria-labelledby="maa-ward-title"><h2 id="maa-ward-title">Private ward outcome review</h2>
    <p>Compare a local observation with published evidence. A visible measure does not establish completion or improved air quality.</p>
    <p>Use only categories and dates. Do not enter names, addresses or documents. This worksheet stays in memory until you leave or clear it.</p>
    {city.id === 'mumbai' && <p>Ward names come from the <a href="https://portal.mcgm.gov.in/irj/go/km/docs/documents/HomePage%20Data/CFC/Address%20and%20E-mail%20ID%27s%20of%20Ward%20Assistant%20Commissioner%20%26%20CFC%28Modified%20File%29.pdf">2017 BMC directory</a>. Confirm boundaries using the <a href="https://portal.mcgm.gov.in/irj/portal/anonymous/BMC-on-Map-Wards-Offices?guest_user=english">BMC ward map</a> (checked {CHECKED}). The selection does not establish a ward’s task ownership.</p>}
    {status !== 'dated' && <p className="maa-warning">Source needs confirmation. You can prepare a follow-up using the dated reference.</p>}
    <div className="maa-fields"><label>Ward<select value={ward} onChange={e => setWard(e.target.value)}>
      <option value="unknown">Unknown / confirm locally</option>{city.wards.map(w => <option key={w} value={w}>{w}</option>)}</select></label>
      <label>Observation date<input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)} /></label>
      <label>What did you observe?<select value={observation} onChange={e => setObservation(e.target.value)}><option value="">Choose observation</option>
        {Object.entries(OBSERVATIONS).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
      <label>Published ward evidence<select value={evidence} onChange={e => setEvidence(e.target.value)}><option value="">Choose evidence status</option>
        {Object.entries(EVIDENCE).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label></div>
    <fieldset><legend>Local preparation checklist</legend><p>These are optional for browsing and needed to plan a follow-up here.</p>
      {Object.entries(CHECKS).map(([id, label]) => <label className="maa-check" key={id}><input type="checkbox" checked={state.checks.includes(id)}
        onChange={() => { setState(s => ({ ...s, checks: s.checks.includes(id) ? s.checks.filter(x => x !== id) : [...s.checks, id] })); setConfirmed(false); }} /> {label}</label>)}
    </fieldset>
    <p>Local status <strong>{state.stage === 'start' ? 'Not started' : STAGES[state.stage]}</strong></p>
    {nextSteps(state).map(stage => <button type="button" key={stage} onClick={() => move(stage)}>{STAGES[stage]}</button>)}
    <ol aria-label="Private activity history">{state.history.map((h, i) => <li key={i}>{h.date} · {STAGES[h.stage]} · {h.ward} · {OBSERVATIONS[h.observation] || 'Follow-up planned'} · {EVIDENCE[h.evidence] || 'No evidence check'}</li>)}</ol>
    <label className="maa-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I reviewed the private summary for download.</label>
    <button type="button" disabled={!confirmed} onClick={() => { download(exportSummary(record, city, state, status, review)); setMessage('Private summary downloaded.'); }}>Download summary</button>
    <button type="button" onClick={() => { setState(createCase()); setWard('unknown'); setObservation(''); setEvidence(''); setConfirmed(false); setMessage('Local worksheet cleared.'); }}>Clear worksheet</button>
    <p role="status">{message}</p>
  </section>;
}

export default function Workspace() {
  const service = useSourceReviews(endpoint, directory);
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const [cityId, setCityId] = useState('');
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const city = CITIES.find(c => c.id === cityId);
  const rows = city ? searchRecords(directory.records, { city: cityId, category, query }) : [];
  const record = rows.find(r => r.id === selected);
  return <main className="maa-shell">
    <StandardPageHeader eyebrow="Environment" title="Municipal air quality action plan and ward review" align="left"
      subtitle="Explore published responsibilities and prepare a private ward-level evidence review." breadcrumbs={[{ label: 'Services', to: '/services' }, { label: 'Air action plan' }]} />
    <p>This independent guide cannot verify compliance, measure air quality or submit a complaint. Check current publications with the responsible authority.</p>
    <p>For additional city progress reports, consult <a href="https://prana.cpcb.gov.in/">CPCB’s PRANA portal</a> (checked {CHECKED}). City progress does not establish a ward outcome.</p>
    <section className="maa-panel"><h2>Find a published plan topic</h2>
      <div className="maa-fields"><label>State and city<select value={cityId} onChange={e => { setCityId(e.target.value); setSelected(''); }}>
        <option value="">Choose jurisdiction</option>{CITIES.map(c => <option key={c.id} value={c.id}>{c.state} · {c.label}</option>)}</select></label>
        <label>Topic<select value={category} onChange={e => { setCategory(e.target.value); setSelected(''); }}><option value="">All topics</option>
          {Object.entries(CATEGORIES).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        <label>Search topics<input type="search" maxLength={80} value={query} onChange={e => { setQuery(e.target.value); setSelected(''); }} /></label></div>
      <button type="button" onClick={() => { setCityId(''); setCategory(''); setQuery(''); setSelected(''); }}>Reset filters</button>
      {city && <p>Jurisdiction {city.state} · {city.district}. {city.id === 'mumbai' && <><a href="https://www.mcgm.gov.in/irj/go/km/docs/documents/Environment/Climate/Mumbai%20Climate%20Action%20Plan.pdf#page=37">BMC city context</a> · checked {CHECKED}. Ward-to-district assignments require confirmation.</>}</p>}
      {service.status === 'loading' && <LoadingState title="Loading editorial status" message="Published reference links remain available below." />}
      {service.status === 'offline' && <p role="status">Offline. Bundled source references may be outdated.</p>}
      {['failed', 'partial'].includes(service.status) && <ErrorState title="Review status unavailable or incomplete" message="Confirm sources directly before relying on them." onRetry={service.reload} />}
      {directory.partial && <p className="maa-warning">Some source records failed validation and were withheld.</p>}
      {!city ? <EmptyState title="Choose a jurisdiction" message="Plans are kept separate by city." /> : rows.length === 0 ?
        <EmptyState title="No matching topics" message="Reset filters or check the issuing authority." /> : <>
        <p role="status">{rows.length} matching topics in {city.label}. Matches use the selected city, topic and search text.</p>
        <ul>{rows.map(r => <li key={r.id}><button type="button" aria-pressed={selected === r.id} onClick={() => setSelected(r.id)}>{r.title}</button></li>)}</ul></>}
    </section>
    {record && <><section className="maa-panel"><h2>{record.title}</h2><p>{record.scope}</p>
      <p>Reported stakeholder {assessSource(record, today(), service.reviews[record.id]) === 'dated' ? record.owner || 'Not specified · confirm locally' : 'Needs source review'}</p>
      <SourceDetails key={record.id} record={record} review={service.reviews[record.id]} service={service} auth={admin} />
      <p>For updates, use the issuing authority’s source above. Check the ward office directly for local responsibility and published results.</p>
    </section><WardReview key={record.id} record={record} city={city} review={service.reviews[record.id]} /></>}
  </main>;
}
