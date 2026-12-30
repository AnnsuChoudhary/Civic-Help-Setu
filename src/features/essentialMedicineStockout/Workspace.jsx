import { useMemo, useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { withCsrfHeaders } from '../../utils/csrf.js';
import { stripImageMetadata } from '../../utils/imageMetadataStripper.js';
import { CATEGORIES, CHECKS, EVIDENCE, SOURCES, STATES, buildSummary, cleanDraft, freshness, searchSources } from './model.js';
import './workspace.css';

const key='essential-medicine-stockout-draft-v1';
const titles={ en:'Public Hospital Medicine Stock-Out Directory', hi:'सरकारी अस्पताल में दवा की अनुपलब्धता', bn:'সরকারি হাসপাতালে ওষুধের অনুপলব্ধতা', ta:'அரசு மருத்துவமனையில் மருந்து கிடைக்காத நிலை' };
async function call(action,token,method='GET',body) {
  const headers={ 'Content-Type':'application/json',...(token ? { Authorization:'Bearer '+token } : {}) };
  const response=await fetch('/api/essential-medicine-stockout?action='+action,{
    method,headers:method === 'GET' ? headers : withCsrfHeaders(headers),...(body ? { body:JSON.stringify(body) } : {}),
  });
  const data=await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || 'Service unavailable.');
  return data;
}
function Select({ label,value,options,onChange,all='Select' }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{all}</option>{Object.entries(options).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
  </select></label>;
}
function saveFile(blob,name) {
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url; a.download=name; a.click(); setTimeout(() => URL.revokeObjectURL(url),1000);
}
export default function Workspace() {
  const auth=useOptionalAuth();
  return <Panel key={auth?.user?.id || 'guest'} auth={auth} />;
}
function Panel({ auth }) {
  const { language }=useLanguage();
  const [sources,setSources]=useState(SOURCES);
  const [load,setLoad]=useState('loading');
  const [draft,setDraft]=useState(() => cleanDraft());
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState('');
  const [sourceId,setSourceId]=useState('');
  const [summary,setSummary]=useState('');
  const [citations,setCitations]=useState('');
  const [reviewed,setReviewed]=useState(false);
  const [consent,setConsent]=useState(false);
  const [message,setMessage]=useState('');
  const [mine,setMine]=useState(null);
  const [queue,setQueue]=useState(null);
  const [history,setHistory]=useState(null);
  const [reviewId,setReviewId]=useState('');
  const [decision,setDecision]=useState('approve');
  const [reason,setReason]=useState('rechecked');
  const [sourceStatus,setSourceStatus]=useState('reference');
  const [sourceEdit,setSourceEdit]=useState(null);
  const [sourceChecked,setSourceChecked]=useState(false);
  const [checkedDate,setCheckedDate]=useState('');
  const [busy,setBusy]=useState(false);
  const [image,setImage]=useState(null);
  const [imageConsent,setImageConsent]=useState(false);
  const refresh=async () => {
    try { const data=await call('catalog'); setSources(data.sources); setLoad(data.privateAvailable ? 'ready' : 'snapshot'); }
    catch { setLoad('offline'); }
  };
  useEffect(() => {
    let active=true;
    call('catalog').then(data => { if (active) { setSources(data.sources); setLoad(data.privateAvailable ? 'ready' : 'snapshot'); } })
      .catch(() => { if (active) setLoad('offline'); });
    return () => { active=false; };
  },[]);
  const rows=useMemo(() => searchSources(sources,{ query,state:draft.state,kind }),[sources,query,draft.state,kind]);
  const change=(k,v) => setDraft(d => ({ ...d,[k]:v }));
  const toggle=(k,id) => change(k,draft[k].includes(id) ? draft[k].filter(x => x !== id) : [...draft[k],id]);
  const act=async (action,method='GET',body) => {
    setBusy(true); setMessage('');
    try {
      const token=await auth?.getSessionToken?.();
      if (!token) throw new Error('Sign in to use private account features.');
      const data=await call(action,token,method,body);
      if (action === 'mine' && method === 'GET') setMine(data);
      else if (action === 'queue') setQueue(data.items);
      else if (action === 'history') setHistory(data.items);
      else { setMessage('Saved. Reload account data or the queue for the latest status.');
        if (action === 'review') { setQueue(null); setHistory(null); setReviewId(''); await refresh(); } }
      return data;
    } catch (e) { setMessage(e.message); return null; }
    finally { setBusy(false); }
  };
  const generate=() => {
    const output=buildSummary(draft,sources);
    setSummary(output); setCitations(output.split('Official references\n')[1] || ''); setReviewed(false);
  };
  const exportText=() => summary+'\n\nSource references\n'+citations;
  const restore=d => { setDraft(cleanDraft(d)); setMessage('Structured draft restored.'); };
  const inspectImage=async file => {
    setImage(null);
    if (!file || !((file.type === 'image/png' && /\.png$/i.test(file.name)) ||
        (file.type === 'image/jpeg' && /\.jpe?g$/i.test(file.name))) || file.size > 5*1024*1024) {
      setMessage('Choose a redacted JPEG or PNG under 5 MiB.'); return;
    }
    try {
      const bytes=new Uint8Array(await file.slice(0,8).arrayBuffer());
      const signature=file.type === 'image/png' ? bytes[0]===137 && bytes[1]===80 && bytes[2]===78 && bytes[3]===71 : bytes[0]===255 && bytes[1]===216;
      if (!signature) throw new Error('Invalid image signature.');
      const result=await stripImageMetadata(file);
      if (!result.ok || result.mimeType !== file.type) throw new Error('Metadata could not be removed safely.');
      setImage({ bytes:result.bytes,type:result.mimeType }); setMessage('Metadata removed locally. Inspect the image before saving it.');
    } catch (e) { setMessage(e.message); }
  };
  const selectedReview=queue?.find(q => q.id === reviewId);
  return <main className="stockout-workspace">
    <header><p>Public health · Civic information</p><h1>{titles[language] || titles.en}</h1>
      <p>Prepare a factual enquiry about an unavailable prescribed medicine. This workspace does not check live stock, establish entitlement, or file a complaint.</p>
      <p>Some headings may be translated. Official documents remain in their published language.</p>
      <p><strong>Clinical boundary</strong> Ask the prescribing clinician about treatment. Do not change a medicine, brand, strength or dose based on this guide.</p>
      <Link to="/learn/public-health-centre-referral-diagnostic-availability">Related public health centre guide</Link>
    </header>
    <p role="status" aria-live="polite">{load === 'loading' ? 'Loading official sources…' : load === 'offline' ?
      'Network or server unavailable. Showing bundled references.' : load === 'snapshot' ?
      'Private storage unavailable. Showing bundled references.' : 'Source directory loaded.'}</p>
    {['offline','snapshot'].includes(load) && <button onClick={refresh}>Retry source service</button>}
    <section><h2>Official source directory</h2>
      <p>Search matches titles, authorities, jurisdictions, categories, identifiers and notes. Results are ordered by identifier. National references appear with each state selection.</p>
      <div className="stockout-grid">
        <label>Search<input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} /></label>
        <Select label="Jurisdiction" value={draft.state} options={STATES} onChange={v => change('state',v)} all="All jurisdictions" />
        <Select label="Source type" value={kind} options={{ policy:'Policy',guidance:'Guidance',channel:'Grievance channel',procurement:'Procurement' }} onChange={setKind} all="All types" />
        <button onClick={() => { setQuery(''); setKind(''); change('state',''); }}>Reset filters</button>
      </div>
      {draft.state === 'other' && <p>No state-specific source is registered. Check your facility’s official helpdesk or state health department.</p>}
      <p role="status">{rows.length} matching sources</p>
      {!rows.length && <p>No matching source. This does not establish that a grievance channel is unavailable.</p>}
      <div className="stockout-sources">{rows.map(s => <article key={s.id}>
        <h3><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></h3>
        <p>{s.authority} · {s.jurisdiction} · {s.kind} · {freshness(s)} · v{s.version}</p>
        <p>Published {s.publishedOn || 'unknown'} · Checked {s.verifiedOn}</p><p>Editorial scope note · {s.note}</p>
        <small>External official website. Verify current instructions before submitting.</small>
      </article>)}</div>
    </section>
    <section><h2>Understand the layers</h2>
      <ol><li>National or state essential medicine lists describe policy priorities.</li>
        <li>A facility formulary describes what that facility is authorized to stock.</li>
        <li>Counter availability is a time-specific observation. A list cannot confirm it.</li></ol>
      <p>Ask the facility pharmacy to check the prescribed item. If it remains unavailable, ask the facility helpdesk for its current grievance route. State routes apply only to facilities under that state’s administration.</p>
    </section>
    <section><h2>Where to enquire</h2>
      <ol><li>Start with the facility pharmacy or helpdesk. Ask for a dated acknowledgement if available.</li>
        <li>For an unresolved enquiry, check the applicable department grievance information below. External websites handle any official submission.</li>
        <li>For procurement questions, use the relevant department’s published information. Procurement offices do not necessarily accept patient complaints.</li></ol>
      {searchSources(sources,{ state:draft.state }).filter(s => ['channel','procurement'].includes(s.kind)).map(s =>
        <p key={s.id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> · {s.jurisdiction} · {freshness(s)}</p>)}
      {draft.state === 'other' && <p>No state-specific channel is registered here. Ask the facility for its official route.</p>}
    </section>
    <section><h2>Prepare a private enquiry</h2>
      <div className="stockout-grid">
        <Select label="Observation category" value={draft.category} options={CATEGORIES} onChange={v => change('category',v)} />
        <label>Observation date, if known<input type="date" value={draft.date} onChange={e => change('date',e.target.value)} /></label>
      </div>
      <fieldset><legend>Preparation checklist</legend>{Object.entries(CHECKS).map(([id,label]) =>
        <label className="stockout-check" key={id}><input type="checkbox" checked={draft.checks.includes(id)} onChange={() => toggle('checks',id)} />{label}</label>)}</fieldset>
      <fieldset><legend>Evidence inventory, without personal details</legend>{Object.entries(EVIDENCE).map(([id,label]) =>
        <label className="stockout-check" key={id}><input type="checkbox" checked={draft.evidence.includes(id)} onChange={() => toggle('evidence',id)} />{label}</label>)}</fieldset>
      <button onClick={() => { try { localStorage.setItem(key,JSON.stringify(cleanDraft(draft))); setMessage('Structured draft saved on this device.'); } catch { setMessage('Local storage unavailable.'); } }}>Save local draft</button>
      <button onClick={() => { try { const d=JSON.parse(localStorage.getItem(key) || 'null'); if (d) restore(d); else setMessage('No local draft found.'); } catch { setMessage('Could not restore draft.'); } }}>Restore local draft</button>
      <button onClick={() => { try { localStorage.removeItem(key); setMessage('Local draft deleted.'); } catch { setMessage('Local storage unavailable.'); } }}>Delete local draft</button>
      <button onClick={generate}>Generate dated summary</button>
      {summary && <><label>Edit summary<textarea rows={12} value={summary} onChange={e => { setSummary(e.target.value); setReviewed(false); }} /></label>
        <p>You can add the prescribed item and counter response privately to the summary. Official references will be appended to the export. Remove personal or clinical details before sharing.</p>
        <label className="stockout-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />I reviewed the summary and removed personal details.</label>
        <button disabled={!reviewed} onClick={() => saveFile(new Blob([exportText()],{ type:'text/plain' }),'medicine-enquiry.txt')}>Download reviewed summary</button>
        <button disabled={!reviewed} onClick={() => window.print()}>Print reviewed summary</button>
        {reviewed && <pre className="stockout-print">{exportText()}</pre>}</>}
    </section>
    <section><h2>Optional local evidence copy</h2>
      <p>Images stay in this browser session and are never uploaded. Select only a redacted administrative notice, never a medical record. Metadata removal cannot remove faces or text in pixels. Clear the copy when finished.</p>
      <label className="stockout-check"><input type="checkbox" checked={imageConsent} onChange={e => setImageConsent(e.target.checked)} />I removed personal details from the image.</label>
      <label>Choose JPEG or PNG, maximum 5 MiB<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" disabled={!imageConsent}
        onChange={e => { inspectImage(e.target.files?.[0]); e.target.value=''; }} /></label>
      {image && <><button onClick={() => saveFile(new Blob([image.bytes],{ type:image.type }),'redacted-notice.'+(image.type === 'image/png' ? 'png' : 'jpg'))}>Save metadata-stripped copy</button>
        <button onClick={() => setImage(null)}>Clear local copy</button></>}
    </section>
    <section><h2>Private observations and corrections</h2>
      <p>Account reports contain only the selected state, category, date and source ID. They are unverified, visible to administrators for review, and never published. Reports persist until an operator applies a retention policy. No files or free text are submitted.</p>
      {auth?.user ? <>
        {draft.category === 'source' && <Select label="Source to correct" value={sourceId} options={Object.fromEntries(rows.map(s => [s.id,s.title]))} onChange={setSourceId} />}
        <label className="stockout-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I understand what will be shared with reviewers.</label>
        <button disabled={busy || !consent || !draft.state || !draft.category || (draft.category === 'source' && !sourceId)}
          onClick={() => act('report','POST',{ ...cleanDraft(draft),sourceId,consent:true,requestId:crypto.randomUUID() })}>Send private observation</button>
        <button disabled={busy} onClick={() => act('draft','POST',{ draft })}>Save account draft</button>
        <button disabled={busy} onClick={() => act('mine')}>Load account data</button>
        {mine && <><button onClick={() => restore(mine.draft)} disabled={!mine.draft}>Restore account draft</button>
          <button disabled={busy} onClick={async () => { if (await act('draft','DELETE')) setMine(null); }}>Delete account draft</button>
          <ul>{mine.reports.map(r => <li key={r.id}>{CATEGORIES[r.category]} · {r.status}</li>)}</ul></>}
      </> : <p>Sign in for private reporting or account drafts. Local preparation is available without an account.</p>}
      {auth?.user?.role === 'admin' && <div><h3>Maintainer review</h3>
        <button disabled={busy} onClick={() => act('queue')}>Load review queue</button>
        <button disabled={busy} onClick={() => act('history')}>Load audit history</button>
        {history && <pre>{JSON.stringify(history,null,2)}</pre>}
        {queue && <Select label="Pending observation" value={reviewId} options={Object.fromEntries(queue.filter(q => q.status === 'pending').map(q => [q.id,(STATES[q.state] || '')+' · '+CATEGORIES[q.category]]))} onChange={id => {
          setReviewId(id); setSourceChecked(false); setCheckedDate(''); setDecision('approve');
          const source=sources.find(s => s.id === queue.find(q => q.id === id)?.sourceId);
          setSourceStatus(source?.status || 'unverified'); setSourceEdit(source || null);
        }} />}
        {selectedReview && <>
          {selectedReview.sourceId && sources.find(s => s.id === selectedReview.sourceId) &&
            <p>Source under review · <a href={sources.find(s => s.id === selectedReview.sourceId).url} target="_blank" rel="noreferrer">{sources.find(s => s.id === selectedReview.sourceId).title}</a></p>}
          <Select label="Decision" value={decision} options={{ approve:'Approve',reject:'Reject',revise:'Request revision',retire:'Retire source' }} onChange={setDecision} />
          <Select label="Reason" value={reason} options={{ rechecked:'Source rechecked',superseded:'Superseded',conflict:'Conflict',unavailable:'Unavailable',correction:'Correction' }} onChange={setReason} />
          {selectedReview.category === 'source' && ['approve','retire'].includes(decision) &&
            <><Select label="Source status after review" value={sourceStatus} options={{ reference:'Reference',historical:'Historical',unverified:'Unverified',conflicting:'Conflicting',unavailable:'Unavailable',retired:'Retired' }} onChange={setSourceStatus} />
              {sourceEdit && <>
                {['title','url','note','publishedOn','refreshDays'].map(field => <label key={field}>{
                  { title:'Source title',url:'Official URL',note:'Scope note',publishedOn:'Publication date, if known',refreshDays:'Refresh interval in days' }[field]
                }<input type={field === 'publishedOn' ? 'date' : field === 'refreshDays' ? 'number' : 'text'}
                  value={sourceEdit[field] ?? ''} onChange={e => setSourceEdit(s => ({ ...s,[field]:field === 'refreshDays' ? Number(e.target.value) : e.target.value }))} /></label>)}
              </>}
              <label>Source checked on<input type="date" value={checkedDate} onChange={e => setCheckedDate(e.target.value)} /></label>
              <label className="stockout-check"><input type="checkbox" checked={sourceChecked} onChange={e => setSourceChecked(e.target.checked)} />I checked the official source and its status.</label></>}
          <button disabled={busy || (decision === 'retire' && selectedReview.category !== 'source') ||
            (selectedReview.category === 'source' && ['approve','retire'].includes(decision) && (!sourceChecked || !checkedDate || !sourceEdit || (decision === 'approve' && !sourceStatus)))} onClick={() =>
            act('review','POST',{ id:reviewId,decision,reason,...(selectedReview.category === 'source' && ['approve','retire'].includes(decision) ?
              { sourceUpdate:{ status:sourceStatus,verifiedOn:checkedDate,refreshDays:sourceEdit.refreshDays,
                title:sourceEdit.title,url:sourceEdit.url,note:sourceEdit.note,publishedOn:sourceEdit.publishedOn || null } } : {}) })}>Record review</button>
        </>}
      </div>}
    </section>
    <p role="status" aria-live="polite">{message}</p>
  </main>;
}
