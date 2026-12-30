import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext.jsx';
import { useSourceReviews } from '../../hooks/useSourceReviews.js';
import { getTodayIso } from '../forestRightsClaimGuide/engine.js';
import { DISTRICTS, RECORDS, STATES, freshness, indexRecords, officialUrl, selectRecords } from './catalog.js';
import { advance, appealRoute, CHECKS, CLAIMS, createJourney, EVIDENCE, GAPS, NEXT_GUIDANCE, nextStages, STAGES, summary, validLocation } from './workflow.js';
import './workspace.css';

const endpoint = '/api/state-forest-rights-reviews';
const indexed = indexRecords(RECORDS);
const directory = { records: indexed, partial: indexed.length !== RECORDS.length };
const labels = { submission: 'Submission', evidence: 'Evidence and deficiencies', appeal: 'Appeal procedure',
  'state-exception': 'State exception', directory: 'District directory' };
const reasons = { broken: 'Source unavailable', changed: 'Source changed', conflict: 'Conflicting guidance', appeal: 'Request reconsideration' };
const today = () => getTodayIso();

function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a'); a.href = url; a.download = 'forest-rights-preparation.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SourceCard({ record, review, service, admin }) {
  const [reason, setReason] = useState('broken');
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const [events, setEvents] = useState(null);
  const [busy, setBusy] = useState(false);
  const age = freshness(review?.checked || record.source.checked, today());
  const held = review?.publication === 'withheld' || review?.pending.some(r => ['broken', 'changed', 'conflict'].includes(r)) || age !== 'checked';
  async function send(action) {
    setBusy(true); setMessage('');
    try {
      await service.submit(record, review.revision, action, action === 'publish' ? 'verified' : reason, admin);
      setMessage(action === 'submit' ? 'Source flag sent to site reviewers. No petition was filed.' : 'Editorial decision recorded.');
      setConfirmed(false); setEvents(null);
    } catch { setMessage('Update unconfirmed. Refresh the review status before retrying.'); }
    finally { setBusy(false); }
  }
  async function history() {
    try {
      const token = await admin?.getSessionToken();
      if (!token) throw Error();
      const response = await fetch(`${endpoint}?history=${encodeURIComponent(record.id)}`, { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (!Array.isArray(data.events)) throw Error();
      setEvents(data.events);
    } catch { setMessage('Audit history unavailable. Sign in again or retry.'); }
  }
  const previous = directory.records.filter(r => r.series === record.series && r.version < record.version);
  return <article className="sfr-card">
    <h3>{labels[record.kind]}</h3><p>{record.authority} · {record.jurisdiction} · v{record.version}</p>
    {held ? <p className="sfr-warning">Guidance withheld or overdue for review. Confirm with the issuing authority.</p> : <p>{record.guidance}</p>}
    <p><a href={officialUrl(record.source.url)} target="_blank" rel="noopener noreferrer">{record.source.title} (official source, new tab)</a></p>
    <p>{record.source.locator} · Published {record.source.published || 'date unavailable'} · Effective {record.source.effective || 'date unavailable'} · Checked {review?.checked || record.source.checked}</p>
    <p>Editorial status {review ? `${review.publication}${review.pending.length ? ' · correction pending' : ''}` : 'unavailable'}</p>
    {previous.length > 0 && <details><summary>Earlier versions</summary><ol>{previous.map(r => <li key={r.id}>v{r.version} · {r.source.checked} · <a href={officialUrl(r.source.url)}>{r.source.title}</a></li>)}</ol></details>}
    {review && <details><summary>Report a source concern</summary><p>Only the source ID, revision and selected category are sent to site reviewers.</p>
      <label>Concern<select value={reason} onChange={e => setReason(e.target.value)}>{Object.entries(reasons).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
      <button type="button" disabled={busy} onClick={() => send('submit')}>Send source flag</button>
      {admin && <fieldset><legend>Editorial review</legend>
        <label className="sfr-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I checked this source and jurisdiction today.</label>
        <button type="button" disabled={!confirmed || busy} onClick={() => send('publish')}>Verify source</button>
        <button type="button" disabled={busy} onClick={() => send('withhold')}>Withhold source</button>
        <button type="button" onClick={history}>Load audit history</button>
        {events && <ol>{events.map(e => <li key={e.revision}>Revision {e.revision} · {e.action} · {e.at}</li>)}</ol>}
      </fieldset>}
    </details>}
    <p role="status">{message}</p>
  </article>;
}

function CasePreparation({ location, records, route }) {
  const [journey, setJourney] = useState(createJourney);
  const [date, setDate] = useState(today);
  const [confirmed, setConfirmed] = useState(false);
  const [message, setMessage] = useState('');
  const step = NEXT_GUIDANCE[journey.stage];
  const source = records.find(r => r.series === step.source);
  const usable = source && source.review?.publication !== 'withheld' && !source.review?.pending.some(r => ['broken', 'changed', 'conflict'].includes(r)) &&
    freshness(source.review?.checked || source.source.checked, today()) === 'checked';
  function move(stage) {
    const result = advance(journey, stage, date, today(), location);
    if (result.error) { setMessage(result.error); return; }
    setJourney(result.journey); setConfirmed(false); setMessage('Activity recorded locally.');
  }
  return <section className="sfr-panel" aria-labelledby="sfr-prepare"><h2 id="sfr-prepare">Private claim preparation</h2>
    <p>Record only categories and dates. Do not enter names, identity numbers, exact locations or documents. These checks stay in this page session.</p>
    <label>Claim pathway<select value={journey.claim} onChange={e => setJourney(old => ({ ...old, claim: e.target.value }))}>
      {Object.entries(CLAIMS).map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
    <fieldset><legend>Local preparation checklist</legend><p>Needed for this planner’s petition preparation. Confirm official requirements with the issuing authority.</p>
      {Object.entries(CHECKS).map(([id, text]) => <label className="sfr-check" key={id}><input type="checkbox" checked={journey.checks.includes(id)}
        onChange={() => { setJourney(old => ({ ...old, checks: old.checks.includes(id) ? old.checks.filter(x => x !== id) : [...old.checks, id] })); setConfirmed(false); }} /> {text}</label>)}
    </fieldset>
    <fieldset><legend>Preparation checklist</legend>
      <p>For this planner, identify the relevant form and ask the Forest Rights Committee about the current process. The evidence categories below are options to discuss, not mandatory documents.</p>
      {Object.entries(EVIDENCE).map(([id, label]) => <label className="sfr-check" key={id}><input type="checkbox" checked={journey.evidence.includes(id)}
        onChange={() => { setJourney(old => ({ ...old, evidence: old.evidence.includes(id) ? old.evidence.filter(x => x !== id) : [...old.evidence, id] })); setConfirmed(false); }} /> {label} · optional to explore</label>)}
    </fieldset>
    <label>Evidence gap, if any<select value={journey.gap} onChange={e => setJourney(old => ({ ...old, gap: e.target.value }))}>
      <option value="">Not recorded</option>{Object.entries(GAPS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
    <p>Current local step <strong>{STAGES[journey.stage] || 'Not started'}</strong></p>
    {source && (usable ? <p>{step.text} <a href={officialUrl(source.source.url)}>Read {source.source.locator}</a></p> :
      <p className="sfr-warning">Next-step source needs review. Confirm the procedure directly with the issuing office.</p>)}
    {nextStages(journey, location).length > 0 && <div className="sfr-fields"><label>Activity date<input type="date" max={today()} value={date} onChange={e => setDate(e.target.value)} /></label>
      {nextStages(journey, location).map(stage => <button type="button" key={stage} onClick={() => move(stage)}>{STAGES[stage]}</button>)}
    </div>}
    <ol aria-label="Local activity history">{journey.history.map((h, i) => <li key={i}>{h.date} · {STAGES[h.stage]}</li>)}</ol>
    <label className="sfr-check"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} /> I reviewed this private summary for download.</label>
    <button type="button" disabled={!confirmed} onClick={() => { download(summary(journey, location, records)); setMessage('Summary downloaded.'); }}>Download summary</button>
    <button type="button" onClick={() => { setJourney(createJourney()); setConfirmed(false); setMessage('Local preparation cleared.'); }}>Clear preparation</button>
    <p role="status">{message}</p>
    {route.source && <p>Selected decision route {route.target}. Confirm this with the linked source and issuing authority.</p>}
  </section>;
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const admin = auth?.user?.isClerk && auth.user.role === 'admin' ? auth : null;
  const service = useSourceReviews(endpoint, directory);
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [scheduled, setScheduled] = useState('unknown');
  const [decision, setDecision] = useState('unknown');
  const [kind, setKind] = useState('');
  const [query, setQuery] = useState('');
  const rows = selectRecords(directory.records, { state, district, scheduled, kind, query });
  const route = appealRoute({ state, scheduled, decision });
  const routeSource = directory.records.find(r => r.series === route.source && !directory.records.some(n => n.previous === r.id));
  const routeReview = routeSource && service.reviews[routeSource.id];
  const routeHeld = !routeSource || routeReview?.publication === 'withheld' || routeReview?.pending.some(r => ['broken', 'changed', 'conflict'].includes(r)) ||
    freshness(routeReview?.checked || routeSource?.source.checked, today()) !== 'checked';
  return <main className="sfr-shell">
    <header className="sfr-panel"><h1>State forest rights claim and appeal navigator</h1>
      <p>Prepare a claim, identify an evidence gap and understand possible review routes. Civic Help Setu cannot receive, decide or file a claim or appeal.</p>
      <p>Do not enter names, identity numbers, precise forest locations or documents. This is independent information, not legal advice.</p>
      <nav aria-label="Related forest rights guides"><Link to="/learn/forest-rights-claim-status-gram-sabha-guide">Gram Sabha documentation guide</Link> · <Link to="/learn/forest-rights-hearing-workspace">Community hearing workspace</Link></nav>
    </header>
    <section className="sfr-panel" aria-labelledby="sfr-location"><h2 id="sfr-location">Choose jurisdiction and decision</h2>
      <div className="sfr-fields">
        <label>State or UT<select value={state} onChange={e => { setState(e.target.value); setDistrict(''); setScheduled('unknown'); setDecision('unknown'); }}>
          <option value="">Select state or UT</option>{STATES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>District<select value={district} disabled={!state} onChange={e => { setDistrict(e.target.value); setScheduled('unknown'); }}>
          <option value="">Select district</option>{(DISTRICTS[state] || []).map(d => <option key={d}>{d}</option>)}<option value="other">Other / not indexed</option></select></label>
        {state === 'Maharashtra' && <label>Is this a Scheduled Area?<select value={scheduled} onChange={e => setScheduled(e.target.value)}>
          <option value="unknown">Not confirmed</option><option value="yes">Confirmed by authority</option><option value="no">Confirmed outside</option></select></label>}
        <label>Written decision received<select value={decision} onChange={e => setDecision(e.target.value)}>
          <option value="unknown">Not known</option><option value="gram">Gram Sabha resolution</option><option value="sdlc">SDLC decision</option><option value="dlc">DLC decision</option></select></label>
      </div>
      <p role="status">{!validLocation(state, district) ? 'Choose a state and district to view relevant references.' :
        district === 'other' ? 'District not indexed. Only national and applicable state references are shown.' : 'State and national references are shown. District rules require local confirmation.'}</p>
      {validLocation(state, district) && <div className="sfr-card"><h3>Possible review route</h3>
        {routeHeld && route.source ? <p className="sfr-warning">Source unavailable or disputed. Confirm the route with the issuing authority or legal aid.</p> : <><p><strong>{route.target}</strong></p><p>{route.note}</p></>}
        {decision === 'dlc' && state === 'Maharashtra' && scheduled === 'unknown' && !routeHeld && <p className="sfr-warning">Check the Maharashtra Scheduled Area notice before relying on any route.</p>}
      </div>}
    </section>
    <section className="sfr-panel" aria-labelledby="sfr-sources"><h2 id="sfr-sources">Official references</h2>
      <div className="sfr-fields"><label>Search references<input type="search" maxLength={80} value={query} onChange={e => setQuery(e.target.value)} /></label>
        <label>Reference type<select value={kind} onChange={e => setKind(e.target.value)}><option value="">All types</option>{Object.entries(labels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
      </div>
      <button type="button" onClick={() => { setQuery(''); setKind(''); }}>Reset reference filters</button>
      <p role="status">{service.status === 'loading' ? 'Loading review status…' : service.status === 'offline' ? 'Offline. Bundled references remain available.' :
        service.status === 'failed' || service.status === 'partial' ? 'Review status unavailable or incomplete. Confirm sources directly.' : 'Review status loaded.'}</p>
      {['failed', 'partial'].includes(service.status) && <button type="button" onClick={service.reload}>Retry review service</button>}
      {validLocation(state, district) && rows.length === 0 && <p>No matching references. Reset filters or confirm with the responsible office.</p>}
      {rows.map(record => <SourceCard key={record.id} record={record} review={service.reviews[record.id]} service={service} admin={admin} />)}
    </section>
    <CasePreparation key={`${state}/${district}/${scheduled}`} location={{ state, district, scheduled }}
      records={selectRecords(directory.records, { state, district, scheduled }).map(r => ({ ...r, review: service.reviews[r.id] }))}
      route={validLocation(state, district) && !routeHeld ? route : {}} />
  </main>;
}
