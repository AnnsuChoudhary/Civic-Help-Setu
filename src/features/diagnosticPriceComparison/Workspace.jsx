import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { minimizeForExternal } from '../../utils/dataMinimization.js';
import { withCsrfHeaders } from '../../utils/csrf.js';
import { CATEGORIES, CHECKLIST, EVIDENCE, FACILITIES, LOCATIONS, POLICY, RECORDS, SOURCES, TESTS } from './catalog.js';
import { cleanDraft, conflicts, FILTERS, health, priceLabel, REASONS, search, serviceLabel, summary } from './model.js';
import { LABELS } from './locales.js';
import './workspace.css';

const localKey = 'diagnostic-price-comparison-v1';
async function request(action,token,method='GET',body) {
  const headers = { 'Content-Type':'application/json', ...(token ? { Authorization:'Bearer '+token } : {}) };
  const response = await fetch('/api/diagnostic-price-comparison?action='+action,{
    method, headers:method === 'GET' ? headers : withCsrfHeaders(headers),
    ...(body ? { body:JSON.stringify(body) } : {}),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || 'Service unavailable.');
  return data;
}
function Select({ label, value, options, onChange }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">All</option>{Object.entries(options).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
  </select></label>;
}
function download(content) {
  const url = URL.createObjectURL(new Blob([content],{ type:'text/plain' }));
  const a = document.createElement('a'); a.href=url; a.download='diagnostic-comparison.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
export default function Workspace() {
  const auth = useOptionalAuth();
  return <Panel key={auth?.user?.id || 'public'} auth={auth} />;
}
function Panel({ auth }) {
  const { language } = useLanguage();
  const labels = LABELS[language] || LABELS.en;
  const [catalog,setCatalog] = useState({ sources:SOURCES,records:RECORDS });
  const [load,setLoad] = useState('loading');
  const [filters,setFilters] = useState({ ...FILTERS });
  const [checks,setChecks] = useState([]);
  const [evidence,setEvidence] = useState([]);
  const [selected,setSelected] = useState([]);
  const [text,setText] = useState('');
  const [citations,setCitations] = useState('');
  const [reviewed,setReviewed] = useState(false);
  const [message,setMessage] = useState('');
  const [mine,setMine] = useState(null);
  const [queue,setQueue] = useState(null);
  const [history,setHistory] = useState(null);
  const [target,setTarget] = useState('');
  const [reason,setReason] = useState('stale');
  const [observedOn,setObservedOn] = useState('');
  const [issue,setIssue] = useState('correction');
  const [reviewId,setReviewId] = useState('');
  const [candidate,setCandidate] = useState('');
  const [proposal,setProposal] = useState('');
  const [kind,setKind] = useState('source');
  const [consent,setConsent] = useState(false);
  const [imageConsent,setImageConsent] = useState(false);
  const [busy,setBusy] = useState(false);
  const refresh = async () => {
    try { const data = await request('catalog'); setCatalog(data); setLoad(data.offlineStore ? 'snapshot' : 'ready'); }
    catch { setLoad('offline'); }
  };
  useEffect(() => {
    let active = true;
    request('catalog').then(data => { if (active) { setCatalog(data); setLoad(data.offlineStore ? 'snapshot' : 'ready'); } })
      .catch(() => { if (active) setLoad('offline'); });
    return () => { active=false; };
  },[]);
  const rows = useMemo(() => search(catalog.records,catalog.sources,filters),[catalog,filters]);
  const flagged = useMemo(() => conflicts(catalog.records,catalog.sources),[catalog]);
  const chosen = catalog.records.filter(r => selected.includes(r.id));
  const change = (key,value) => setFilters(f => ({ ...f,[key]:value }));
  const toggle = (list,setter,id) => setter(a => a.includes(id) ? a.filter(x => x !== id) : [...a,id]);
  const draft = () => cleanDraft({ filters,checks,evidence });
  const restore = value => { const d=cleanDraft(value); setFilters(d.filters); setChecks(d.checks); setEvidence(d.evidence); setMessage('Structured draft restored.'); };
  const act = async (action,method='GET',body) => {
    setBusy(true); setMessage('');
    try {
      const token = await auth?.getSessionToken?.();
      if (!token) throw new Error('Sign in for private account features.');
      const data = await request(action,token,method,body);
      if (action === 'mine') setMine(data);
      else if (action === 'queue') setQueue(data.items);
      else if (action === 'history') setHistory(data.items);
      else { setMessage('Saved. Reload account data or the review queue to see updates.');
        if (action === 'review') { await refresh(); setQueue(null); setHistory(null); setReviewId(''); } }
      return data;
    } catch (e) { setMessage(e.message); return null; }
    finally { setBusy(false); }
  };
  const upload = async file => {
    if (!file || file.type !== 'image/png' || file.size > 131072 || !/^[a-z0-9_-]+\.png$/i.test(file.name)) {
      setMessage('Choose a redacted PNG under 128 KiB with a simple filename.'); return;
    }
    try { const bytes = new Uint8Array(await file.arrayBuffer());
      await act('image','POST',{ type:file.type,name:file.name,base64:btoa(Array.from(bytes,b => String.fromCharCode(b)).join('')) });
    } catch { setMessage('Could not read the image.'); }
  };
  const generate = () => {
    const output = summary(chosen,catalog.sources,checks,undefined,catalog.records,{ reason:issue,date:observedOn,evidence });
    setText(output); setCitations(output.split('Sources\n').slice(1).join('Sources\n')); setReviewed(false);
  };
  const selectedReview = queue?.find(q => q.id === reviewId);
  const exportText = () => minimizeForExternal(text) + '\n\nSource references\n' + citations;
  return <main className="diagnostic-workspace">
    <header className="diagnostic-hero">
      <p>Health · Public information</p><h1>{labels.title}</h1>
      <p>Compare published charges and their source dates. Listings do not confirm live availability, eligibility, medical advice or a booking.</p>
      <p>{labels.note} Translations are unofficial.</p>
      <Link to="/learn/public-health-centre-referral-diagnostic-availability">Open the public health centre referral guide</Link>
    </header>
    <p role="status" aria-live="polite">{load === 'loading' ? 'Loading source catalog…' : load === 'offline' ?
      'Network or server unavailable. Showing bundled historical listings.' : load === 'snapshot' ?
      'Storage unavailable. Showing bundled historical listings.' : 'Source catalog loaded.'}</p>
    {['offline','snapshot'].includes(load) && <button onClick={refresh}>Retry source service</button>}
    <section>
      <h2>{labels.compare}</h2>
      <p>Search matches test, facility, location, category, authority, source title and record ID. Filters combine. Prices may differ by patient category or date. Confirm charges and availability with the facility.</p>
      <div className="diagnostic-grid">
        <label>Search<input value={filters.query} maxLength={100} onChange={e => change('query',e.target.value)} /></label>
        <Select label="Location" value={filters.location} options={LOCATIONS} onChange={v => change('location',v)} />
        <Select label="Facility" value={filters.facility} options={Object.fromEntries(Object.entries(FACILITIES).map(([k,v]) => [k,v.name]))} onChange={v => change('facility',v)} />
        <Select label="Test" value={filters.test} options={TESTS} onChange={v => change('test',v)} />
        <Select label="Category" value={filters.category} options={CATEGORIES} onChange={v => change('category',v)} />
        <button onClick={() => setFilters({ ...FILTERS })}>Reset filters</button>
      </div>
      <p role="status">{rows.length} matching listings</p>
      {!rows.length && <p>No matching published listing. This does not mean the test is unavailable.</p>}
      {!!rows.length && <div className="diagnostic-table"><table>
        <caption>Published institutional listings in INR</caption>
        <thead><tr>{['Select','Test','Facility','Listed charge','Source and status'].map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map(r => {
          const s=catalog.sources.find(x => x.id === r.sourceId);
          return <tr key={r.id}>
            <td data-label="Select"><input type="checkbox" aria-label={'Select '+r.id} checked={selected.includes(r.id)} onChange={() => toggle(selected,setSelected,r.id)} /></td>
            <th scope="row" data-label="Test">{TESTS[r.test]}</th><td data-label="Facility">{FACILITIES[s.facility].name} · {LOCATIONS[s.jurisdiction]}</td>
            <td data-label="Listed charge">{priceLabel(r.price)}<small>{r.scope}</small><small>{serviceLabel(r,s,flagged.has(r.id))}</small></td>
            <td data-label="Source"><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
              <small>{s.authority} · {r.availability === 'retired' ? 'Retired' : flagged.has(r.id) ? 'Conflicting' : health(s)}</small>
              <small>Published {s.publishedOn || 'unknown'} · Verified {s.verifiedOn}</small></td>
          </tr>;
        })}</tbody></table></div>}
    </section>
    <section>
      <h2>Selected listings</h2>
      <p>Compare the same test and patient category. Different dates or unspecified categories prevent a reliable price comparison.</p>
      {chosen.length ? <ul>{chosen.map(r => {
        const s=catalog.sources.find(x => x.id === r.sourceId);
        return <li key={r.id}>{TESTS[r.test]} · {FACILITIES[s.facility].name} · {priceLabel(r.price)} · {r.availability === 'retired' ? 'retired' : flagged.has(r.id) ? 'conflicting' : health(s)} · {r.scope} · {serviceLabel(r,s,flagged.has(r.id))}</li>;
      })}</ul> : <p>Select listings in the table to review them together.</p>}
      <button onClick={() => setSelected([])}>Clear selection</button>
    </section>
    <section>
      <h2>{labels.sources}</h2>
      {catalog.sources.map(s => <article key={s.id}>
        <h3><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></h3>
        <p>{s.authority} · {LOCATIONS[s.jurisdiction]} · {health(s)} · v{s.version}</p>
        <p>Published {s.publishedOn || 'unknown'} · Document date {s.documentDate || 'unknown'} · Verified {s.verifiedOn}</p>
        <p>{s.context} Effective period {s.effectiveFrom || 'unknown'} to {s.effectiveTo || 'unknown'}.</p>
        <a href={FACILITIES[s.facility].portal} target="_blank" rel="noreferrer">Official grievance information for {FACILITIES[s.facility].name}</a>
      </article>)}
      <h3>National guidance</h3>
      <p><a href={POLICY.url} target="_blank" rel="noreferrer">{POLICY.title}</a> · {POLICY.authority} · Verified {POLICY.verifiedOn}. {POLICY.note}</p>
      <p>For current charges or a correction, contact the institution’s registration or billing desk using its official website. External sites handle any official submission.</p>
    </section>
    <section>
      <h2>{labels.checklist}</h2>
      {Object.entries(CHECKLIST).map(([id,label]) => <label className="diagnostic-check" key={id}>
        <input type="checkbox" checked={checks.includes(id)} onChange={() => toggle(checks,setChecks,id)} />{label}
      </label>)}
      <fieldset><legend>Evidence inventory, without personal details</legend>
        {Object.entries(EVIDENCE).map(([id,label]) => <label className="diagnostic-check" key={id}>
          <input type="checkbox" checked={evidence.includes(id)} onChange={() => toggle(evidence,setEvidence,id)} />{label}
        </label>)}
      </fieldset>
      <label className="diagnostic-check"><input type="checkbox" checked={consent} onChange={e => {
        setConsent(e.target.checked);
        try { if (e.target.checked) localStorage.setItem(localKey,JSON.stringify(draft())); else localStorage.removeItem(localKey); }
        catch { setMessage('Local storage unavailable.'); }
      }} />Save structured selections on this device</label>
      {consent && <button onClick={() => { try { localStorage.setItem(localKey,JSON.stringify(draft())); setMessage('Local draft saved.'); } catch { setMessage('Local storage unavailable.'); } }}>Update local draft</button>}
      <button onClick={() => { try { const d=JSON.parse(localStorage.getItem(localKey) || 'null'); if (d) restore(d); else setMessage('No local draft found.'); } catch { setMessage('Could not restore draft.'); } }}>Restore local draft</button>
      <div className="diagnostic-grid">
        <Select label="Issue category" value={issue} options={REASONS} onChange={setIssue} />
        <label>Observation date, if known<input type="date" value={observedOn} onChange={e => setObservedOn(e.target.value)} /></label>
      </div>
      <button onClick={generate}>Generate dated summary</button>
      {text && <>
        <label>Edit summary<textarea rows={10} value={text} onChange={e => { setText(e.target.value); setReviewed(false); }} /></label>
        <label className="diagnostic-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />I reviewed the summary and removed personal information.</label>
        <button disabled={!reviewed} onClick={() => download(exportText())}>Download with citations</button>
        <button disabled={!reviewed} onClick={() => window.print()}>Print reviewed summary</button>
        {reviewed && <pre className="diagnostic-print">{exportText()}</pre>}
      </>}
    </section>
    <section>
      <h2>Private account and corrections</h2>
      <p>Do not enter names, addresses, phone numbers, patient IDs, results or credentials. Corrections are unverified requests for editorial review. They do not file an official complaint.</p>
      {auth?.user ? <>
        <button disabled={busy} onClick={() => act('draft','POST',{ draft:draft() })}>Save account draft</button>
        <button disabled={busy} onClick={() => act('mine')}>Load private account data</button>
        {mine && <>
          {mine.draft && <button onClick={() => restore(mine.draft)}>Restore account draft</button>}
          <button disabled={busy} onClick={async () => { if (await act('draft','DELETE')) setMine(null); }}>Delete account draft</button>
          <ul>{mine.corrections.map(c => <li key={c.id}>{c.targetId} · {c.status}</li>)}</ul>
          {mine.image && <p>Private image available until {new Date(mine.image.expiresAt).toLocaleDateString()}.
            <button onClick={() => { const bytes=Uint8Array.from(atob(mine.image.base64),c => c.charCodeAt(0));
              const url=URL.createObjectURL(new Blob([bytes],{ type:'image/png' })); const a=document.createElement('a');
              a.href=url; a.download='private-evidence.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000); }}>Download private image</button></p>}
          <button disabled={busy} onClick={async () => { if (await act('image','DELETE')) setMine(null); }}>Delete private image</button>
        </>}
        <Select label="Listing or source to flag" value={target} options={Object.fromEntries([...catalog.sources,...catalog.records].map(r => [r.id,r.title || r.id]))} onChange={setTarget} />
        <Select label="Correction reason" value={reason} options={REASONS} onChange={setReason} />
        <button disabled={!target || !reason || busy} onClick={() => act('correction','POST',{ targetId:target,reason,requestId:crypto.randomUUID() })}>Request review</button>
        <p>Optional redacted administrative notice only. Private image access expires after 30 days. Physical deletion depends on the server retention policy. Images are never published or shared with reviewers. You can delete the image earlier. Do not upload medical reports.</p>
        <label className="diagnostic-check"><input type="checkbox" checked={imageConsent} onChange={e => setImageConsent(e.target.checked)} />I removed all personal details and faces.</label>
        <label>Upload redacted RGB PNG, maximum 128 KiB and 1024 pixels per side
          <input type="file" accept="image/png,.png" disabled={!imageConsent || busy} onChange={e => { upload(e.target.files?.[0]); e.target.value=''; }} /></label>
      </> : <p>Sign in to use private account features. Local checklists remain available without an account.</p>}
      {auth?.user?.role === 'admin' && <div>
        <h3>Maintainer review</h3>
        <Select label="Proposal kind" value={kind} options={{ source:'Source',record:'Listing' }} onChange={setKind} />
        <label>New source or listing JSON<textarea value={proposal} onChange={e => setProposal(e.target.value)} /></label>
        <button disabled={busy || !proposal || !kind} onClick={() => { try { act('propose','POST',{ kind,reason,candidate:JSON.parse(proposal) }); } catch { setMessage('Invalid JSON.'); } }}>Propose for review</button>
        <button disabled={busy} onClick={() => act('queue')}>Load review queue</button>
        <button disabled={busy} onClick={() => act('history')}>Load audit history</button>
        {history && <ul>{history.map(h => <li key={h.id}><details><summary>{h.at} · {h.targetId} · {h.decision} · {h.reason}</summary><pre>{JSON.stringify({ previous:h.previous,next:h.next },null,2)}</pre></details></li>)}</ul>}
        {queue && <Select label="Pending review" value={reviewId} options={Object.fromEntries(queue.filter(q => q.status === 'pending').map(q => [q.id,q.targetId+' · '+q.reason]))}
          onChange={id => { setReviewId(id); const q=queue.find(x => x.id === id);
            const base=q?.proposal || [...catalog.sources,...catalog.records].find(x => x.id === q?.targetId);
            setCandidate(base ? JSON.stringify(q?.proposal ? base : { ...base,version:base.version+1 },null,2) : ''); }} />}
        {selectedReview && <>
          <label>Next version JSON<textarea rows={8} readOnly={Boolean(selectedReview.proposal)} value={candidate} onChange={e => setCandidate(e.target.value)} /></label>
          {(['approve','reject','revise',...(!selectedReview.proposal ? ['retire'] : [])]).map(decision =>
            <button key={decision} disabled={busy} onClick={() => { try { act('review','POST',{ id:reviewId,decision,reason,
              candidate:decision === 'approve' && !selectedReview.proposal ? JSON.parse(candidate) : undefined }); } catch { setMessage('Invalid JSON.'); } }}>{decision}</button>)}
        </>}
      </div>}
      <p role="status" aria-live="polite">{message}</p>
    </section>
  </main>;
}
