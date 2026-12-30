import { useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import { LanguageContext } from '../../context/LanguageContext';
import { withCsrfHeaders } from '../../utils/csrf';
import {
  CATEGORIES, INSTITUTIONS, STATES, STAGES, SEED_SOURCES, PORTAL, emptyDraft, validateDraft, cleanDraft,
  routeFor, configuredRoute, applicableSources, searchSources, sourceState, sortedEvents, referenceDates, buildSummary, citationFooter, dateStatus, today,
} from './model';
import './workspace.css';

const KEY = 'chs:university-grievance-timeline:structured:v1';
const labels = {
  en: ['University grievance routing and timeline', 'Route a grievance', 'Case timeline', 'Source register', 'Prepare a summary'],
  hi: ['विश्वविद्यालय शिकायत मार्ग और समयरेखा', 'शिकायत का मार्ग चुनें', 'मामले की समयरेखा', 'स्रोत रजिस्टर', 'सारांश तैयार करें'],
  bn: ['বিশ্ববিদ্যালয়ের অভিযোগের পথ ও সময়রেখা', 'অভিযোগের পথ বেছে নিন', 'মামলার সময়রেখা', 'উৎস তালিকা', 'সারাংশ তৈরি করুন'],
  ta: ['பல்கலைக்கழகக் குறைதீர் வழி மற்றும் காலவரிசை', 'புகார் வழியைத் தேர்ந்தெடுக்கவும்', 'வழக்கின் காலவரிசை', 'ஆதாரப் பட்டியல்', 'சுருக்கம் தயாரிக்கவும்'],
};

async function request(auth, { view = 'public', method = 'GET', body } = {}) {
  const token = auth?.user?.isClerk ? await auth.getSessionToken?.() : null;
  const response = await fetch('/api/university-grievance-timeline?view=' + encodeURIComponent(view), {
    method, headers: withCsrfHeaders({ 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }),
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function download(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = 'university-grievance-summary.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function select(label, value, options, change) {
  return <label>{label}<select value={value} onChange={e => change(e.target.value)}>
    {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
  </select></label>;
}
function safeLocalDraft(d) {
  return { ...cleanDraft(d), state: '', institutionKey: '', notes: '', summary: '' };
}

export default function Workspace() {
  const auth = useOptionalAuth();
  const language = useContext(LanguageContext)?.language || 'en';
  return <Timeline key={auth?.user?.id || 'guest'} auth={auth} language={language} />;
}
function Timeline({ auth, language }) {
  const title = labels[language] || labels.en;
  const signedIn = !!auth?.user?.isClerk;
  const [draft, setDraft] = useState(emptyDraft);
  const [sources, setSources] = useState(SEED_SOURCES.map(s => ({ ...s, status: 'unverified' })));
  const [load, setLoad] = useState('loading');
  const [notice, setNotice] = useState('');
  const [event, setEvent] = useState({ stage: 'prepared', date: '' });
  const [filters, setFilters] = useState({ query: '', scope: '', status: '', kind: '', category: '' });
  const [reviewed, setReviewed] = useState(false);
  const [reason, setReason] = useState('');
  const [sourceId, setSourceId] = useState(SEED_SOURCES[0].id);
  const [shareReview, setShareReview] = useState(false);
  const [correctionId, setCorrectionId] = useState(null);
  const [queue, setQueue] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [history, setHistory] = useState([]);
  const [reviewId, setReviewId] = useState('');
  const [decision, setDecision] = useState('revise');
  const [reviewReason, setReviewReason] = useState('');
  const [sourceJson, setSourceJson] = useState('');
  const [newSourceId, setNewSourceId] = useState('');
  const [newSourceReason, setNewSourceReason] = useState('');
  const [evidence, setEvidence] = useState(null);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    request(null).then(data => {
      if (active) { setSources(data.sources); setLoad('ready'); setReviewed(false); }
    }).catch(() => {
      if (active) { setSources(SEED_SOURCES.map(s => ({ ...s, status: 'unverified' }))); setLoad('unavailable'); }
    });
    return () => { active = false; };
  }, [reload]);
  useEffect(() => {
    const offline = () => { setLoad('offline'); setSources(s => s.map(x => ({ ...x, status: 'unverified' }))); };
    const online = () => { setLoad('loading'); setReload(v => v + 1); };
    window.addEventListener('offline', offline); window.addEventListener('online', online);
    return () => { window.removeEventListener('offline', offline); window.removeEventListener('online', online); };
  }, []);

  const route = routeFor(draft.category, draft.institution, draft.state);
  const configured = load === 'ready' ? configuredRoute(sources, draft.category, draft.institution, draft.state, draft.institutionKey) : null;
  const matches = useMemo(() => applicableSources(sources, draft.institution, draft.state, draft.institutionKey), [sources, draft.institution, draft.state, draft.institutionKey]);
  const reference = sources.find(s => s.id === SEED_SOURCES[0].id) || SEED_SOURCES[0];
  const dates = load === 'ready' && !configured?.conflict && !configured?.unavailable ? referenceDates(draft.events, reference) : [];
  const citations = () => [citationFooter(load === 'ready' ? reference : { ...reference, status: 'unverified' }),
    ...(configured?.source ? [citationFooter(configured.source)] : [])].join('\n\n');
  const results = useMemo(() => searchSources(matches, filters), [matches, filters]);
  function update(field, value) { setDraft(d => ({ ...d, [field]: value })); setReviewed(false); }
  async function run(fn) {
    setBusy(true); setNotice('');
    try { await fn(); } catch (e) { setNotice(e.message || 'Operation failed.'); } finally { setBusy(false); }
  }
  function valid() {
    const errors = validateDraft(draft);
    if (errors.length) { setNotice(errors.join(' ')); return false; }
    return true;
  }
  function addEvent(e) {
    e.preventDefault();
    if (!event.date || !/^\d{4}-\d{2}-\d{2}$/.test(event.date)) return;
    if (draft.events.length >= 50) { setNotice('A maximum of 50 events is supported.'); return; }
    update('events', [...draft.events, { ...event, id: crypto.randomUUID() }]);
    setEvent({ stage: 'prepared', date: '' }); setNotice('Event recorded as your observation.');
  }
  function saveLocal() {
    if (!valid()) return;
    try { localStorage.setItem(KEY, JSON.stringify(safeLocalDraft(draft))); setNotice('Structured timeline saved on this device. Notes, location and summary are excluded.'); }
    catch { setNotice('Device storage unavailable.'); }
  }
  function restoreLocal() {
    try {
      const data = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!data || validateDraft(data).length) throw new Error();
      setDraft(cleanDraft(data)); setReviewed(false); setNotice('Device timeline restored.');
    } catch { setNotice('No valid device draft found.'); }
  }
  function clearLocal() {
    try { localStorage.removeItem(KEY); setNotice('Device draft removed.'); } catch { setNotice('Device storage unavailable.'); }
  }
  async function upload(file) {
    if (!file) return;
    if (file.type !== 'image/png' || !/^[a-z0-9_-]{1,80}\.png$/i.test(file.name) || file.size > 131072) {
      setNotice('Choose a PNG under 128 KB with a simple filename.'); return;
    }
    await run(async () => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = '';
      for (const byte of bytes) binary += String.fromCharCode(byte);
      const result = await request(auth, { method: 'POST', body: { action: 'evidence', data: btoa(binary), filename: file.name, mime: file.type } });
      setEvidence({ expiresAt: result.expiresAt }); setNotice('Private evidence stored until ' + result.expiresAt.slice(0, 10) + '.');
    });
  }
  function changeSource(id) {
    setCorrectionId(null);
    setSourceId(id);
    setShareReview(false);
  }
  async function submitCorrection(e) {
    e.preventDefault();
    if (!shareReview) { setNotice('Review the correction before sharing.'); return; }
    await run(async () => {
      const id = correctionId || crypto.randomUUID();
      setCorrectionId(id);
      await request(auth, { method: 'POST', body: { action: 'correction', id, sourceId, reason } });
      setCorrectionId(null);
      setReason(''); setShareReview(false); setNotice('Correction sent for editorial review. No official record was changed.');
    });
  }
  async function review(e) {
    e.preventDefault();
    await run(async () => {
      let source;
      if (decision === 'approve') {
        try { source = JSON.parse(sourceJson); } catch { throw new Error('Enter valid source JSON before approving.'); }
      }
      await request(auth, { method: 'POST', body: { action: 'review', id: reviewId, decision, reason: reviewReason, source } });
      setQueue(q => q.filter(x => x.id !== reviewId)); setReviewId(''); setReviewReason(''); setReload(v => v + 1);
      setNotice('Review recorded.');
    });
  }

  return <main className="ugt">
    <header><p>Civic Help Setu · Private preparation workspace</p><h1>{title[0]}</h1>
      <p>Find a possible channel and record your own dates. This workspace does not decide eligibility, submit grievances or predict outcomes.</p>
      <p><Link to="/university-grievance-ombudsperson">Related Ombudsperson tracker</Link></p>
    </header>
    <div role="status" aria-live="polite">{notice}</div>
    {load !== 'ready' && <p role="status">{load === 'loading' ? 'Loading source register…' : 'Source service unavailable or offline. Reference deadlines are paused.'}
      {load !== 'loading' && <button onClick={() => { setLoad('loading'); setReload(v => v + 1); }}>Retry sources</button>}</p>}
    <section><h2>{title[1]}</h2>
      <div className="ugt-grid">
        {select('Grievance category', draft.category, CATEGORIES, v => update('category', v))}
        {select('Institution type', draft.institution, INSTITUTIONS, v => update('institution', v))}
        {draft.institution === 'state' && select('State or union territory', draft.state, { '': 'Select a state or territory', ...Object.fromEntries(STATES.map(s => [s, s])) }, v => update('state', v))}
        <label>Institution source key (optional, published slug)<input value={draft.institutionKey} maxLength={60} onChange={e => update('institutionKey', e.target.value.toLowerCase())} /></label>
      </div>
      <p><strong>{route.jurisdiction}</strong></p>
      {configured?.conflict && <p role="status">Conflicting local routes. Confirm the correct channel with the institution.</p>}
      {configured?.unavailable && <p role="status">Local source is stale or unverified. Confirm the channel with the institution.</p>}
      <ol><li>Check the published procedure with the {configured?.route?.firstOffice || route.first}.</li>
        <li>For an institutional grievance, check the {configured?.route?.grievanceOffice || route.next}.</li>
        <li>After the available institutional remedies, check the {configured?.route?.appealOffice || route.appeal} appeal procedure.</li></ol>
      {configured?.route && <p><a href={configured.route.submissionUrl} target="_blank" rel="noreferrer">Published external submission channel</a>
        {' · '}{configured.source.title} · verified {configured.source.verifiedOn}. Confirm applicability before leaving.</p>}
      <p>{route.caution} These are suggested routing steps. Local rules and specialist channels may differ.</p>
      <p>Reference for the SGRC and appeal route <a href={reference.url} target="_blank" rel="noreferrer">{reference.title}</a>
        {' · '}{sourceState(reference)} · verified {reference.verifiedOn}</p>
      <p><a href={PORTAL} target="_blank" rel="noreferrer">UGC e-Samadhan (external portal)</a> · You must submit and follow up there yourself if appropriate.</p>
    </section>
    <section><h2>{title[2]}</h2>
      <form onSubmit={addEvent} className="ugt-grid">
        {select('Recorded stage', event.stage, STAGES, v => setEvent(x => ({ ...x, stage: v })))}
        <label>Event date<input type="date" required value={event.date} max={today()} onChange={e => setEvent(x => ({ ...x, date: e.target.value }))} /></label>
        <button type="submit">Add event</button>
      </form>
      {draft.events.length ? <ol>{sortedEvents(draft.events).map(e => <li key={e.id}><time dateTime={e.date}>{e.date}</time> · {STAGES[e.stage]} <button onClick={() => update('events', draft.events.filter(x => x.id !== e.id))}>Remove event</button></li>)}</ol> : <p>No events recorded yet.</p>}
      {dates.length > 0 && <><h3>Reference dates</h3><ul>{dates.map((r, i) => <li key={i}>{r.date} · {dateStatus(r.date)} · {r.label} · <a href={r.source}>UGC text</a></li>)}</ul>
        <p>Dates are planning aids. Weekday estimates exclude weekends only. Confirm receipt dates and applicable rules.</p></>}
      <label>Personal follow-up reminder date<input type="date" value={draft.reminder} onChange={e => update('reminder', e.target.value)} /></label>
      <label>Private notes (no names, IDs, contact details or credentials)<textarea maxLength={1200} value={draft.notes} onChange={e => update('notes', e.target.value)} /></label>
      <p>Notes remain in memory until you explicitly save or export. Device recovery stores only the structured timeline.</p>
      <div className="ugt-actions"><button onClick={saveLocal}>Save timeline on device</button><button onClick={restoreLocal}>Restore device timeline</button><button onClick={clearLocal}>Remove device timeline</button></div>
      {signedIn ? <div className="ugt-actions">
        <button disabled={busy} onClick={() => valid() && run(async () => { await request(auth, { method: 'POST', body: { action: 'draft', draft } }); setNotice('Private account draft saved.'); })}>Save account draft</button>
        <button disabled={busy} onClick={() => run(async () => { const data = await request(auth, { view: 'mine' }); if (!data.draft || validateDraft(data.draft).length) throw new Error('No valid account draft.'); setDraft(cleanDraft(data.draft)); setReviewed(false); setEvidence(data.evidence); setNotice('Account draft restored.'); })}>Restore account draft</button>
        <button disabled={busy} onClick={() => run(async () => { await request(auth, { view: 'draft', method: 'DELETE' }); setNotice('Account draft deleted.'); })}>Delete account draft</button>
      </div> : <p>Sign in with a configured Civic Help Setu account to save private drafts or evidence.</p>}
      {signedIn && <div><label>Private redacted PNG (optional, 128 KB maximum)<input type="file" accept="image/png,.png" disabled={busy} onChange={e => { upload(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <p>One image per account, accessible for 30 days. Physical deletion requires the configured retention policy. Only your account can retrieve it. Remove personal details before upload. Image metadata is stripped.</p>
        {evidence && <p>Evidence stored until {evidence.expiresAt?.slice(0, 10)}.
          {evidence.data && <a href={'data:image/png;base64,' + evidence.data} download="private-evidence.png"> Download private image</a>}</p>}
        <button disabled={busy} onClick={() => run(async () => { const data = await request(auth, { view: 'mine' }); setEvidence(data.evidence); setNotice(data.evidence ? 'Private image retrieved.' : 'No active private image.'); })}>Retrieve private image</button>
        <button disabled={busy} onClick={() => run(async () => { await request(auth, { view: 'evidence', method: 'DELETE' }); setEvidence(null); setNotice('Private evidence deleted.'); })}>Delete private evidence</button>
      </div>}
    </section>
    <section><h2>{title[3]}</h2>
      <p>Search matches every word across titles, authorities, jurisdictions and configured offices. National sources and exact jurisdiction matches are shown. Official text remains in its original language.</p>
      <div className="ugt-grid"><label>Search sources<input value={filters.query} onChange={e => setFilters(f => ({ ...f, query: e.target.value }))} /></label>
        {select('Scope', filters.scope, { '': 'All scopes', national: 'National', state: 'State', institution: 'Institution' }, v => setFilters(f => ({ ...f, scope: v })))}
        {select('Source state', filters.status, { '': 'All states', 'current reference': 'Current reference', stale: 'Stale', conflicting: 'Conflicting', unavailable: 'Unavailable', unverified: 'Unverified', uncertain: 'Uncertain', outdated: 'Outdated' }, v => setFilters(f => ({ ...f, status: v })))}
        {select('Source category filter', filters.category, { '': 'All categories', ...CATEGORIES }, v => setFilters(f => ({ ...f, category: v })))}
        {select('Source type', filters.kind, { '': 'All types', official: 'Official', guidance: 'Explanatory guidance' }, v => setFilters(f => ({ ...f, kind: v })))}
        <button onClick={() => setFilters({ query: '', scope: '', status: '', kind: '', category: '' })}>Reset filters</button>
      </div>
      {results.length ? <ul>{results.map(s => <li key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
        <p>{s.authority} · {s.jurisdiction} · {s.kind} · {sourceState(s)} · version {s.version}</p>
        <p>Published {s.publishedOn} · verified {s.verifiedOn} · effective {s.effectiveFrom}{s.effectiveTo && ' to ' + s.effectiveTo}</p>
        {s.kind === 'guidance' && <p>Explanatory guidance, unofficial for legal interpretation.</p>}</li>)}</ul> : <p>No matching sources. Check the filters or confirm local sources independently.</p>}
      {signedIn && <form onSubmit={submitCorrection}><h3>Request a source correction</h3>
        {select('Source', sourceId, Object.fromEntries(sources.map(s => [s.id, s.title])), changeSource)}
        <label>Correction or dispute (no personal details)<textarea required minLength={8} maxLength={600} value={reason} onChange={e => { setCorrectionId(null); setReason(e.target.value); setShareReview(false); }} /></label>
        <label className="ugt-check"><input type="checkbox" checked={shareReview} onChange={e => setShareReview(e.target.checked)} /> I reviewed this text and agree to share it with maintainers.</label>
        <button disabled={busy || !shareReview}>Send for review</button>
      </form>}
      {signedIn && <div><button disabled={busy} onClick={() => run(async () => setCorrections((await request(auth, { view: 'corrections' })).corrections))}>Check my correction requests</button>
        <ul>{corrections.map(c => <li key={c.id}>{c.sourceId} · {c.status} · {c.createdAt?.slice(0, 10)}
          {c.history?.length > 0 && <p>Review: {c.history.at(-1).reason}</p>}</li>)}</ul></div>}
    </section>
    <section className={'ugt-summary' + (reviewed ? ' ugt-reviewed' : '')}><h2>{title[4]}</h2>
      <button onClick={() => { if (valid()) { update('summary', buildSummary(draft, load === 'ready' ? reference : { ...reference, status: 'unverified' }, today(), configured).slice(0, 4000)); setReviewed(false); } }}>Generate dated summary</button>
      <label>Editable summary<textarea rows={12} maxLength={4000} value={draft.summary} onChange={e => update('summary', e.target.value)} /></label>
      <label className="ugt-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} /> I reviewed the summary, removed sensitive details and checked its citations.</label>
      <div className="ugt-actions"><button disabled={!reviewed || !draft.summary || validateDraft(draft).length > 0} onClick={() => download(draft.summary + '\n\n' + citations())}>Export reviewed summary</button>
        <button disabled={!reviewed || !draft.summary || validateDraft(draft).length > 0} onClick={() => window.print()}>Print reviewed summary</button></div>
      {reviewed && <pre className="ugt-print">{draft.summary + '\n\n' + citations()}</pre>}
    </section>
    {auth?.user?.role === 'admin' && signedIn && <section><h2>Maintainer review</h2>
      <button disabled={busy} onClick={() => run(async () => setQueue((await request(auth, { view: 'queue' })).queue))}>Load review queue</button>
      <form onSubmit={e => { e.preventDefault(); run(async () => {
        await request(auth, { method: 'POST', body: { action: 'correction', id: crypto.randomUUID(), sourceId: newSourceId, reason: newSourceReason } });
        setNewSourceId(''); setNewSourceReason(''); setNotice('Source proposal queued. Load the queue to review it.');
      }); }}>
        <h3>Propose a source</h3>
        <label>Stable source ID<input required pattern="[a-z0-9][a-z0-9-]{2,79}" value={newSourceId} onChange={e => setNewSourceId(e.target.value)} /></label>
        <label>Reason for proposal<textarea required minLength={8} maxLength={600} value={newSourceReason} onChange={e => setNewSourceReason(e.target.value)} /></label>
        <button disabled={busy}>Queue proposal</button>
      </form>
      <ul>{queue.map(q => <li key={q.id}>{q.sourceId} · {q.status} · {q.reason} <button onClick={() => {
        setReviewId(q.id); setHistory([]); setDecision('revise'); setReviewReason(''); const src = sources.find(s => s.id === q.sourceId); setSourceJson(JSON.stringify(src || { id: q.sourceId, version: 0 }, null, 2));
        run(async () => {
          const token = await auth.getSessionToken?.();
          const response = await fetch('/api/university-grievance-timeline?view=history&sourceId=' + encodeURIComponent(q.sourceId),
            { headers: token ? { Authorization: 'Bearer ' + token } : {} });
          if (!response.ok) throw new Error('Source history unavailable.');
          setHistory((await response.json()).history);
        });
      }}>Review</button></li>)}</ul>
      {reviewId && <form onSubmit={review}>
        {history.length > 0 && <details><summary>Source change history</summary><ul>{history.map(h => <li key={h.source.version}>
          Version {h.source.version} · {h.at} · {h.reason}</li>)}</ul></details>}
        {select('Decision', decision, { revise: 'Request revision', reject: 'Reject', approve: 'Approve source version', retire: 'Retire source' }, setDecision)}
        {decision === 'approve' && <label>Reviewed source JSON (keep current version for comparison)<textarea required rows={12} value={sourceJson} onChange={e => setSourceJson(e.target.value)} /></label>}
        <label>Reason<textarea required minLength={8} maxLength={600} value={reviewReason} onChange={e => setReviewReason(e.target.value)} /></label>
        <button disabled={busy}>Record review</button>
      </form>}
    </section>}
  </main>;
}
