import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { useOptionalAuth } from '../../context/AuthContext';
import { withCsrfHeaders } from '../../utils/csrf.js';
import { redactSensitiveText } from '../schoolFeeReceiptDisputeWorkspace/privacy.js';
import { CHECKLIST, HEADS, JURISDICTIONS, NATIONAL_REFERENCE, NOTICE_TYPES, REASONS, SCHOOL_TYPES, SOURCES } from './catalog.js';
import { classifyNotice, cleanDraft, isStale, makeSummary, overlappingOrders, searchSources, sourceHealth } from './model.js';
import { MESSAGES } from './locales.js';
import './navigator.css';

const KEY = 'fee-regulation-navigator-draft-v1';
async function request(action, token, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer '+token } : {}) };
  const res = await fetch('/api/school-fee-regulation-navigator?action='+action, {
    method, headers:method === 'GET' ? headers : withCsrfHeaders(headers),
    ...(body ? { body:JSON.stringify(body) } : {}),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || 'Service unavailable.');
  return data;
}
function Select({ label, value, options, onChange, empty = 'Select' }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{empty}</option>{Object.entries(options).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
  </select></label>;
}
function download(text) {
  const url = URL.createObjectURL(new Blob([text],{ type:'text/plain' }));
  const a = document.createElement('a');
  a.href=url; a.download='school-fee-clarification.txt'; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
export default function Navigator() {
  const auth = useOptionalAuth();
  return <Workspace key={auth?.user?.id || 'public'} auth={auth} />;
}
function Workspace({ auth }) {
  const { language } = useLanguage();
  const m = MESSAGES[language] || MESSAGES.en;
  const [sources,setSources] = useState(SOURCES);
  const [load,setLoad] = useState('loading');
  const [input,setInput] = useState({ ...cleanDraft(), noticeType:'unknown', noticeDate:'', academicYear:'', noticeAmount:'', receiptAmount:'', sameScope:false });
  const [query,setQuery] = useState('');
  const [health,setHealth] = useState('');
  const [summary,setSummary] = useState('');
  const [citations,setCitations] = useState('');
  const [reviewed,setReviewed] = useState(false);
  const [message,setMessage] = useState('');
  const [mine,setMine] = useState(null);
  const [queue,setQueue] = useState(null);
  const [history,setHistory] = useState(null);
  const [target,setTarget] = useState('');
  const [reason,setReason] = useState('outdated');
  const [reviewId,setReviewId] = useState('');
  const [candidate,setCandidate] = useState('');
  const [proposal,setProposal] = useState('');
  const [district,setDistrict] = useState('');
  const [consent,setConsent] = useState(false);
  const [redacted,setRedacted] = useState(false);
  const [busy,setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    request('catalog').then(data => {
      if (active) { setSources(data.sources); setLoad(data.offlineStore ? 'snapshot' : 'ready'); }
    }).catch(() => { if (active) setLoad('offline'); });
    return () => { active=false; };
  },[]);
  const results = useMemo(() => searchSources(sources,{ query,jurisdiction:input.jurisdiction,status:health,district }),[sources,query,input.jurisdiction,health,district]);
  const result = classifyNotice(input);
  const overlaps = useMemo(() => overlappingOrders(sources),[sources]);
  const change = (key,value) => setInput(i => ({ ...i,[key]:value, ...(['jurisdiction','schoolType','head','noticeType','noticeDate','academicYear','noticeAmount','receiptAmount'].includes(key) ? { sameScope:false } : {}) }));
  const act = async (action,method='GET',body) => {
    setBusy(true); setMessage('');
    try {
      const token = await auth?.getSessionToken?.();
      if (!token) throw new Error('Sign in to use private account features.');
      const data = await request(action,token,method,body);
      if (action === 'mine') setMine(data);
      else if (action === 'queue') setQueue(data.items);
      else if (action === 'history') setHistory(data.items);
      else {
        setMessage('Saved. Refresh account data or the review queue to see changes.');
        if (action === 'review') {
          const fresh = await request('catalog'); setSources(fresh.sources); setQueue(null); setReviewId(''); setHistory(null);
        }
      }
      return data;
    } catch (e) { setMessage(e.message); return null; }
    finally { setBusy(false); }
  };
  const draft = () => cleanDraft(input);
  const restore = value => {
    const d = cleanDraft(value); setInput(i => ({ ...i,...d,noticeAmount:'',receiptAmount:'',sameScope:false }));
    setMessage('Structured draft restored.');
  };
  const generate = () => {
    const text = makeSummary(input,sources);
    setSummary(text);
    setCitations(text.split('Reference sources\n')[1] || '');
    setReviewed(false);
  };
  const exportText = () => redactSensitiveText(summary + '\n\nSource citations\n' + citations).text;
  const upload = async file => {
    if (!file || file.type !== 'image/png' || file.size > 131072 || !/^[a-z0-9_-]+\.png$/i.test(file.name)) {
      setMessage('Choose a redacted RGB PNG under 128 KiB with a simple filename.'); return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const base64 = btoa(Array.from(bytes,b => String.fromCharCode(b)).join(''));
      await act('receipt','POST',{ type:file.type,name:file.name,base64 });
    } catch { setMessage('Could not read the image.'); }
  };
  const selectedReview = queue?.find(q => q.id === reviewId);
  return <main className="fee-navigator">
    <header>
      <p>Civic Help Setu · Independent guidance</p>
      <h1>{m.title}</h1>
      <p>For families preparing a factual clarification request. The relevant authority determines whether a charge is authorised. This workspace does not file complaints or guarantee a refund.</p>
      <p>{m.notice} Translated interface labels are unofficial.</p>
      <Link to="/learn/school-fee-receipt-dispute-workspace">Open the illustrative receipt comparison workspace</Link>
    </header>
    <p role="status">{load === 'loading' ? 'Loading sources…' : load === 'offline' ? 'Source service unavailable. Showing bundled references.' : load === 'snapshot' ? 'Storage unavailable. Showing bundled references.' : 'Source catalog loaded.'}</p>
    {['offline','snapshot'].includes(load) && <button onClick={async () => {
      try { const d = await request('catalog'); setSources(d.sources); setLoad(d.offlineStore ? 'snapshot' : 'ready'); }
      catch { setLoad('offline'); }
    }}>Retry sources</button>}
    <section>
      <h2>Classify a notice</h2>
      <div className="fee-grid">
        <Select label="State" value={input.jurisdiction} options={{ ...JURISDICTIONS,other:'Other state or territory' }} onChange={v => { change('jurisdiction',v); setDistrict(''); }} />
        <Select label="School category" value={input.schoolType} options={SCHOOL_TYPES} onChange={v => change('schoolType',v)} />
        <Select label="Notice type" value={input.noticeType} options={NOTICE_TYPES} onChange={v => change('noticeType',v)} />
        <Select label="Fee category" value={input.head} options={HEADS} onChange={v => change('head',v)} />
        <label>Notice date, if known<input type="date" value={input.noticeDate} onChange={e => change('noticeDate',e.target.value)} /></label>
        <label>Academic period, if known<input placeholder="YYYY-YY" maxLength={7} value={input.academicYear} onChange={e => change('academicYear',e.target.value)} /></label>
        <label>Notice amount in rupees<input inputMode="decimal" maxLength={11} value={input.noticeAmount} onChange={e => change('noticeAmount',e.target.value)} /></label>
        <label>Receipt amount in rupees<input inputMode="decimal" maxLength={11} value={input.receiptAmount} onChange={e => change('receiptAmount',e.target.value)} /></label>
      </div>
      <label className="fee-check"><input type="checkbox" checked={input.sameScope} onChange={e => change('sameScope',e.target.checked)} />Both amounts concern the same school, fee head and academic period</label>
      <p role="status">{result.message}{result.difference !== undefined && ' Difference ₹'+result.difference+'.'}</p>
      {input.jurisdiction === 'other' && <p>No state reference is indexed for this selection. Consult the relevant state education department.</p>}
      <p>Amounts and notice types are your observations. A payment demand or school circular may differ from an authority’s fee order. Check the applicable order before drawing conclusions.</p>
    </section>
    <section>
      <h2>{m.sources}</h2>
      <p>Search matches titles, authorities and scope. State and status filters combine. References describe legislation and may omit later amendments.</p>
      <div className="fee-grid">
        <label>Search references<input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} /></label>
        <Select label="Source status" value={health} options={{ 'dated reference':'Dated reference',stale:'Stale',uncertain:'Uncertain',conflicting:'Conflicting',unavailable:'Unavailable',retired:'Retired',expired:'Expired','not yet effective':'Not yet effective' }} onChange={setHealth} empty="All statuses" />
        <Select label="District coverage" value={district} options={Object.fromEntries(sources.filter(s => s.jurisdiction === input.jurisdiction && s.level === 'district').map(s => [s.district,s.district]))} onChange={setDistrict} empty="All districts" />
        <button onClick={() => { setQuery(''); setHealth(''); setDistrict(''); change('jurisdiction',''); }}>Reset search and state</button>
      </div>
      <p role="status">{results.length} matching references</p>
      {!results.length && <p>No matching source. An absent record does not establish that no rule exists.</p>}
      <ul>{results.map(s => <li key={s.id}>
        <h3><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></h3>
        <p>{s.authority} · {JURISDICTIONS[s.jurisdiction]} · {s.level === 'district' ? s.district : 'State'} · {s.kind} · v{s.version} · {sourceHealth(s)} {isStale(s) && '· Verification overdue'}</p>
        <p>Published {s.publishedOn} · Verified {s.verifiedOn} · Review interval {s.refreshDays} days</p>
        {overlaps.has(s.id) && <p>Potentially overlapping fee orders. Confirm applicability with the authority.</p>}
        <p>{s.scope} {s.note} {s.effectiveFrom && 'Effective from '+s.effectiveFrom} {s.effectiveTo && 'Until '+s.effectiveTo}</p>
        <p>Authority to check: {s.authorityRoute}. <a href={s.channel} target="_blank" rel="noreferrer">Education or government portal</a></p>
      </li>)}</ul>
      <h3>National context</h3>
      <p><a href={NATIONAL_REFERENCE.url} target="_blank" rel="noreferrer">{NATIONAL_REFERENCE.title}</a> · {NATIONAL_REFERENCE.authority}</p>
      <p>Published {NATIONAL_REFERENCE.publishedOn} · Verified {NATIONAL_REFERENCE.verifiedOn}. {NATIONAL_REFERENCE.note}</p>
      <p>For an official request, confirm the current channel and applicable school category with the authority. External sites have their own data requirements. Nothing is submitted automatically.</p>
    </section>
    <section>
      <h2>Preserve evidence</h2>
      {Object.entries(CHECKLIST).map(([key,label]) => <label className="fee-check" key={key}>
        <input type="checkbox" checked={input.checks.includes(key)} onChange={e => change('checks',e.target.checked ? [...input.checks,key] : input.checks.filter(k => k !== key))} />{label}
      </label>)}
      <label className="fee-check"><input type="checkbox" checked={consent} onChange={e => {
        setConsent(e.target.checked);
        try { if (e.target.checked) localStorage.setItem(KEY,JSON.stringify(draft())); else localStorage.removeItem(KEY); }
        catch { setMessage('Local storage unavailable.'); }
      }} />Save structured selections on this device</label>
      {consent && <button onClick={() => { try { localStorage.setItem(KEY,JSON.stringify(draft())); setMessage('Local draft saved.'); } catch { setMessage('Local storage unavailable.'); } }}>Update local draft</button>}
      <button onClick={() => { try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) restore(d); else setMessage('No local draft found.'); } catch { setMessage('Could not restore draft.'); } }}>Restore local draft</button>
      <h2>{m.prepare}</h2>
      <button onClick={generate} disabled={!input.jurisdiction}>Generate dated summary</button>
      {summary && <>
        <label>Edit clarification summary<textarea rows={10} value={summary} onChange={e => { setSummary(e.target.value); setReviewed(false); }} /></label>
        <label className="fee-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />I reviewed the summary and removed personal information.</label>
        <button disabled={!reviewed} onClick={() => download(exportText())}>Download with citations</button>
        <button disabled={!reviewed} onClick={() => window.print()}>Print reviewed summary</button>
        {reviewed && <pre className="fee-print">{exportText()}</pre>}
      </>}
    </section>
    <section>
      <h2>Private account and source corrections</h2>
      <p>Do not enter student names, identity numbers, bank details or credentials. Account drafts store selections only. A redacted PNG is private to your account and unavailable after 30 days. Corrections flag sources for review and do not file an official complaint.</p>
      {auth?.user ? <>
        <button disabled={busy} onClick={() => act('draft','POST',{ draft:draft() })}>Save account draft</button>
        <button disabled={busy} onClick={() => act('mine')}>Load account data</button>
        {mine && <>
          {mine.draft && <button onClick={() => restore(mine.draft)}>Restore account draft</button>}
          <button disabled={busy} onClick={async () => { if (await act('draft','DELETE')) setMine(null); }}>Delete account draft</button>
          <ul>{mine.corrections.map(c => <li key={c.id}>{c.targetId}: {c.status}</li>)}</ul>
          {mine.receipt && <p>Private PNG available until {new Date(mine.receipt.expiresAt).toLocaleDateString()}.
            <button onClick={() => downloadImage(mine.receipt.base64)}>Download private PNG</button></p>}
          <button disabled={busy} onClick={async () => { if (await act('receipt','DELETE')) setMine(null); }}>Delete private PNG</button>
        </>}
        <Select label="Reference to flag" value={target} options={Object.fromEntries(sources.map(s => [s.id,s.title]))} onChange={setTarget} />
        <Select label="Correction reason" value={reason} options={REASONS} onChange={setReason} />
        <button disabled={!target || !reason || busy} onClick={() => act('correction','POST',{ targetId:target,reason,requestId:crypto.randomUUID() })}>Request source review</button>
        <label className="fee-check"><input type="checkbox" checked={redacted} onChange={e => setRedacted(e.target.checked)} />I removed personal details from the image</label>
        <label>Upload redacted PNG, maximum 128 KiB and 1024 pixels per side
          <input type="file" accept="image/png,.png" disabled={!redacted || busy} onChange={e => { upload(e.target.files?.[0]); e.target.value=''; }} />
        </label>
      </> : <p>Sign in for private storage and correction requests.</p>}
      {auth?.user?.role === 'admin' && <div>
        <h3>Maintainer review</h3>
        <p>Propose a source, circular or fee order using its official URL. New records remain unpublished until reviewed.</p>
        <label>New source JSON<textarea rows={6} value={proposal} onChange={e => setProposal(e.target.value)} /></label>
        <button disabled={busy || !proposal} onClick={() => {
          try { act('propose','POST',{ candidate:JSON.parse(proposal),reason }); }
          catch { setMessage('Enter valid JSON.'); }
        }}>Propose source</button>
        <button disabled={busy} onClick={() => act('queue')}>Load review queue</button>
        <button disabled={busy} onClick={() => act('history')}>Load audit history</button>
        {history && <ul>{history.map(h => <li key={h.id}><details><summary>{h.at} · {h.targetId} · {h.decision} · {h.reason}</summary>
          <pre>{JSON.stringify({ previous:h.previous,next:h.next },null,2)}</pre></details></li>)}</ul>}
        {queue && <Select label="Pending review" value={reviewId} options={Object.fromEntries(queue.filter(q => q.status === 'pending').map(q => [q.id,q.targetId+' · '+q.reason]))}
          onChange={id => { setReviewId(id); const q = queue.find(x => x.id === id); const s = q?.proposal || sources.find(x => x.id === q?.targetId);
            setCandidate(s ? JSON.stringify(q?.proposal ? s : { ...s,version:s.version+1 },null,2) : ''); }} />}
        {selectedReview && <>
          <label>Next source version JSON<textarea rows={8} readOnly={Boolean(selectedReview.proposal)} value={candidate} onChange={e => setCandidate(e.target.value)} /></label>
          <Select label="Review reason" value={reason} options={REASONS} onChange={setReason} />
          {(selectedReview.proposal ? ['approve','reject','revise'] : ['approve','reject','revise','retire']).map(decision => <button key={decision} disabled={busy} onClick={() => {
            try { act('review','POST',{ id:reviewId,decision,reason,candidate:decision === 'approve' && !selectedReview.proposal ? JSON.parse(candidate) : undefined }); }
            catch { setMessage('Enter valid JSON.'); }
          }}>{decision}</button>)}
        </>}
      </div>}
      <p role="status" aria-live="polite">{message}</p>
    </section>
  </main>;
}
function downloadImage(base64) {
  const bytes = Uint8Array.from(atob(base64),c => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes],{ type:'image/png' }));
  const a = document.createElement('a'); a.href=url; a.download='private-evidence.png'; a.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}
