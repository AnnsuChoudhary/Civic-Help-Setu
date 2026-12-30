import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { withCsrfHeaders } from '../../utils/csrf.js';
import { stripImageMetadata } from '../../utils/imageMetadataStripper.js';
import { CHECKS, DEPARTMENTS, EVIDENCE, FACILITIES, ISSUES, JURISDICTIONS, SOURCES, STATUSES, TYPES,
  buildSummary, cleanDraft, freshness, searchSources } from './model.js';
import './workspace.css';

const storageKey='hospital-queue-appointment-v1';
const titles={ en:'Government Hospital Queue and Appointment Navigator', hi:'सरकारी अस्पताल कतार और अपॉइंटमेंट मार्गदर्शिका',
  bn:'সরকারি হাসপাতালের সারি ও অ্যাপয়েন্টমেন্ট নির্দেশিকা', ta:'அரசு மருத்துவமனை வரிசை மற்றும் முன்பதிவு வழிகாட்டி' };
async function request(action,token,method='GET',body) {
  const headers={ 'Content-Type':'application/json',...(token ? { Authorization:'Bearer '+token } : {}) };
  const response=await fetch('/api/hospital-queue-appointment?action='+action,{
    method,headers:method === 'GET' ? headers : withCsrfHeaders(headers),...(body ? { body:JSON.stringify(body) } : {}),
  });
  const data=await response.json();
  if (!response.ok || !data.ok) throw new Error(data.error || 'Service unavailable.');
  return data;
}
function Select({ label,value,options,onChange,empty='Select' }) {
  return <label>{label}<select value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{empty}</option>{Object.entries(options).map(([id,name]) => <option key={id} value={id}>{name}</option>)}
  </select></label>;
}
function save(blob,name) {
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
  const [type,setType]=useState('');
  const [sourceId,setSourceId]=useState('');
  const [message,setMessage]=useState('');
  const [summary,setSummary]=useState('');
  const [citations,setCitations]=useState('');
  const [reviewed,setReviewed]=useState(false);
  const [consent,setConsent]=useState(false);
  const [imageConsent,setImageConsent]=useState(false);
  const [image,setImage]=useState(null);
  const [mine,setMine]=useState(null);
  const [queue,setQueue]=useState(null);
  const [history,setHistory]=useState(null);
  const [reviewId,setReviewId]=useState('');
  const [decision,setDecision]=useState('approve');
  const [reason,setReason]=useState('rechecked');
  const [edit,setEdit]=useState(null);
  const [checked,setChecked]=useState(false);
  const [busy,setBusy]=useState(false);
  const refresh=async () => {
    try { const data=await request('catalog'); setSources(data.sources); setLoad(data.privateAvailable ? 'ready' : 'snapshot'); }
    catch { setLoad('offline'); }
  };
  useEffect(() => {
    let active=true;
    request('catalog').then(data => { if (active) { setSources(data.sources); setLoad(data.privateAvailable ? 'ready' : 'snapshot'); } })
      .catch(() => { if (active) setLoad('offline'); });
    return () => { active=false; };
  },[]);
  const rows=useMemo(() => searchSources(sources,{ query,jurisdiction:draft.jurisdiction,facility:draft.facility,
    type,department:draft.department }),[sources,query,draft.jurisdiction,draft.facility,type,draft.department]);
  const change=(key,value) => setDraft(d => ({ ...d,[key]:value,...(key === 'jurisdiction' ? { facility:'' } : {}) }));
  const toggle=(key,id) => setDraft(d => ({ ...d,[key]:d[key].includes(id) ? d[key].filter(x => x !== id) : [...d[key],id] }));
  const act=async (action,method='GET',body) => {
    setBusy(true); setMessage('');
    try {
      const token=await auth?.getSessionToken?.();
      if (!token) throw new Error('Sign in for private account features.');
      const data=await request(action,token,method,body);
      if (action === 'mine') setMine(data);
      else if (action === 'queue') setQueue(data.items);
      else if (action === 'history') setHistory(data.items);
      else { setMessage('Saved. Reload account data or the review queue for the latest status.');
        if (action === 'review') { setQueue(null); setHistory(null); setReviewId(''); setEdit(null); await refresh(); } }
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
      if (!result.ok || result.mimeType !== file.type) throw new Error('Could not safely remove metadata.');
      setImage({ bytes:result.bytes,type:result.mimeType }); setMessage('Metadata removed locally. Inspect the original for personal details before saving.');
    } catch (e) { setMessage(e.message); }
  };
  const selected=queue?.find(q => q.id === reviewId);
  const selectedSource=sources.find(s => s.id === selected?.sourceId);
  return <main className="hospital-queue">
    <header><p>Public health · Civic information</p><h1>{titles[language] || titles.en}</h1>
      <p>Find published appointment and queue information. Confirm the current schedule with the hospital before travelling. This tool cannot reserve a slot or show live tokens.</p>
      <p>For urgent care, contact the hospital emergency service. Routine OPD booking is a separate process.</p>
      <p>Some headings are translated. Official documents remain in their published language.</p>
      <Link to="/learn/public-hospital-department-opd-schedule-directory">Open the related OPD schedule checklist</Link>
    </header>
    <p role="status" aria-live="polite">{load === 'loading' ? 'Loading sources…' : load === 'offline' ?
      'Network or server unavailable. Showing bundled references.' : load === 'snapshot' ?
      'Private storage unavailable. Showing bundled references.' : 'Source directory loaded.'}</p>
    {['offline','snapshot'].includes(load) && <button onClick={refresh}>Retry source service</button>}
    <section><h2>Find hospital information</h2>
      <p>Search matches titles, authorities, facilities, departments, categories, identifiers and notes. Filters combine and results are ordered by identifier. Department searches also include facility-wide references. A match does not establish eligibility.</p>
      <div className="hospital-queue-grid">
        <label>Search<input value={query} maxLength={100} onChange={e => setQuery(e.target.value)} /></label>
        <Select label="Jurisdiction" value={draft.jurisdiction} options={JURISDICTIONS} onChange={v => change('jurisdiction',v)} empty="All jurisdictions" />
        <Select label="Facility" value={draft.facility} options={Object.fromEntries(Object.entries(FACILITIES)
          .filter(([,f]) => !draft.jurisdiction || f.jurisdiction === draft.jurisdiction).map(([k,f]) => [k,f.name]))}
          onChange={v => { change('facility',v); if (v) change('jurisdiction',FACILITIES[v].jurisdiction); }} empty="All facilities" />
        <Select label="Department" value={draft.department} options={DEPARTMENTS} onChange={v => change('department',v)} empty="All departments" />
        <Select label="Information type" value={type} options={TYPES} onChange={setType} empty="All types" />
        <button onClick={() => { setQuery(''); setType(''); setDraft(d => ({ ...d,jurisdiction:'',facility:'',department:'' })); }}>Reset filters</button>
      </div>
      <p role="status">{rows.length} matching references</p>
      {!rows.length && <p>No matching reference. Ask the hospital about the current process. Missing information does not mean a service is unavailable.</p>}
      <div className="hospital-queue-grid">{rows.map(s => <article key={s.id}>
        <h3><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></h3>
        <p>{FACILITIES[s.facility].name} · {JURISDICTIONS[s.jurisdiction]} · {TYPES[s.type]}</p>
        <p>{s.authority} · {DEPARTMENTS[s.department]} · {s.status} · {freshness(s)} · v{s.version}</p>
        <p>Published {s.publishedOn || 'unknown'} · Page updated {s.updatedOn || 'unknown'} · Checked {s.checkedOn}</p>
        <p>Editorial scope note · {s.detail}</p>
        <small>External official website. Confirm current arrangements directly.</small>
        {s.destination && <p><a href={s.destination} target="_blank" rel="noreferrer">Open official appointment portal (external)</a></p>}
      </article>)}</div>
    </section>
    <section><h2>Understand the process</h2>
      <ol><li>Identify the hospital, department and whether this is a new visit or follow-up.</li>
        <li>Check the official booking or walk-in instructions. A booking and a daily queue token may be separate.</li>
        <li>Confirm the department schedule, token rules and holiday changes with the facility.</li>
        <li>Ask the helpdesk about step-free access, wheelchair assistance, language support or an assisted registration desk. Availability varies by facility.</li>
        <li>For unresolved issues, use the institution’s published grievance channel or ask its helpdesk for the responsible officer.</li></ol>
      <p>Central institutions and state hospitals may use different systems. No queue length, fee, cutoff, attendance or accessibility entitlement is confirmed here.</p>
    </section>
    <section><h2>Prepare an enquiry</h2>
      <div className="hospital-queue-grid">
        <Select label="Issue category" value={draft.category} options={ISSUES} onChange={v => change('category',v)} />
        <label>Observation date, if known<input type="date" value={draft.date} onChange={e => change('date',e.target.value)} /></label>
      </div>
      <fieldset><legend>Preparation checklist</legend>{Object.entries(CHECKS).map(([id,label]) =>
        <label className="hospital-queue-check" key={id}><input type="checkbox" checked={draft.checks.includes(id)} onChange={() => toggle('checks',id)} />{label}</label>)}</fieldset>
      <fieldset><legend>Evidence inventory without personal details</legend>{Object.entries(EVIDENCE).map(([id,label]) =>
        <label className="hospital-queue-check" key={id}><input type="checkbox" checked={draft.evidence.includes(id)} onChange={() => toggle('evidence',id)} />{label}</label>)}</fieldset>
      <button onClick={() => { try { localStorage.setItem(storageKey,JSON.stringify(cleanDraft(draft))); setMessage('Structured draft saved locally.'); } catch { setMessage('Local storage unavailable.'); } }}>Save local draft</button>
      <button onClick={() => { try { const d=JSON.parse(localStorage.getItem(storageKey) || 'null'); if (d) restore(d); else setMessage('No local draft found.'); } catch { setMessage('Could not restore draft.'); } }}>Restore local draft</button>
      <button onClick={() => { try { localStorage.removeItem(storageKey); setMessage('Local draft deleted.'); } catch { setMessage('Local storage unavailable.'); } }}>Delete local draft</button>
      <button onClick={generate}>Generate dated summary</button>
      {summary && <><label>Edit summary<textarea rows={12} value={summary} onChange={e => { setSummary(e.target.value); setReviewed(false); }} /></label>
        <p>Remove personal information before sharing. Source references are appended to the export.</p>
        <label className="hospital-queue-check"><input type="checkbox" checked={reviewed} onChange={e => setReviewed(e.target.checked)} />I reviewed the summary and removed personal details.</label>
        <button disabled={!reviewed} onClick={() => save(new Blob([exportText()],{ type:'text/plain' }),'hospital-enquiry.txt')}>Download reviewed summary</button>
        <button disabled={!reviewed} onClick={() => window.print()}>Print reviewed summary</button>
        {reviewed && <pre className="hospital-queue-print">{exportText()}</pre>}</>}
    </section>
    <section><h2>Optional local evidence copy</h2>
      <p>Images stay in this browser session and are never uploaded. Select only a redacted administrative notice, never a medical record. Metadata removal cannot remove text or faces in pixels.</p>
      <label className="hospital-queue-check"><input type="checkbox" checked={imageConsent} onChange={e => { setImageConsent(e.target.checked); if (!e.target.checked) setImage(null); }} />I removed personal details from the image.</label>
      <label>Choose JPEG or PNG, maximum 5 MiB<input type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" disabled={!imageConsent}
        onChange={e => { inspectImage(e.target.files?.[0]); e.target.value=''; }} /></label>
      {image && <><button onClick={() => save(new Blob([image.bytes],{ type:image.type }),'redacted-notice.'+(image.type === 'image/png' ? 'png' : 'jpg'))}>Save metadata-stripped copy</button>
        <button onClick={() => setImage(null)}>Clear local copy</button></>}
    </section>
    <section><h2>Private observations and corrections</h2>
      <p>Account reports contain only selected jurisdiction, facility, department, category, date and source ID. They are unverified and visible to administrators. Reports persist until an operator applies a retention policy. No files or free text are submitted.</p>
      {auth?.user ? <>
        {draft.category === 'source' && <Select label="Source to correct" value={sourceId} options={Object.fromEntries(rows.map(s => [s.id,s.title]))} onChange={setSourceId} />}
        <label className="hospital-queue-check"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />I understand what will be shared with reviewers.</label>
        <button disabled={busy || !consent || !draft.jurisdiction || !draft.category || (draft.category === 'source' && (!sourceId || !rows.some(s => s.id === sourceId)))}
          onClick={() => act('report','POST',{ ...cleanDraft(draft),sourceId,consent:true,requestId:crypto.randomUUID() })}>Send private observation</button>
        <button disabled={busy} onClick={() => act('draft','POST',{ draft })}>Save account draft</button>
        <button disabled={busy} onClick={() => act('mine')}>Load account data</button>
        {mine && <><button disabled={!mine.draft} onClick={() => restore(mine.draft)}>Restore account draft</button>
          <button disabled={busy} onClick={async () => { if (await act('draft','DELETE')) setMine(null); }}>Delete account draft</button>
          <ul>{mine.reports.map(r => <li key={r.id}>{ISSUES[r.category]} · {r.status} · unverified</li>)}</ul></>}
      </> : <p>Sign in for private reporting or account drafts. Local preparation is available without an account.</p>}
      {auth?.user?.role === 'admin' && <div><h3>Maintainer review</h3>
        <button disabled={busy} onClick={() => act('queue')}>Load review queue</button>
        <button disabled={busy} onClick={() => act('history')}>Load audit history</button>
        {history && <pre>{JSON.stringify(history,null,2)}</pre>}
        {queue && <Select label="Pending observation" value={reviewId} options={Object.fromEntries(queue.filter(q => q.status === 'pending')
          .map(q => [q.id,JURISDICTIONS[q.jurisdiction]+' · '+ISSUES[q.category]]))} onChange={id => {
            setReviewId(id); setDecision('approve'); setChecked(false);
            setEdit(sources.find(s => s.id === queue.find(q => q.id === id)?.sourceId) || null);
          }} />}
        {selected && <>
          {selectedSource && <p>Source under review · <a href={selectedSource.url} target="_blank" rel="noreferrer">{selectedSource.title}</a></p>}
          <Select label="Decision" value={decision} options={{ approve:'Approve',reject:'Reject',revise:'Request revision',retire:'Retire source' }} onChange={setDecision} />
          <Select label="Reason" value={reason} options={{ rechecked:'Source rechecked',correction:'Correction',conflict:'Conflict',unavailable:'Unavailable',superseded:'Superseded' }} onChange={setReason} />
          {edit && ['approve','retire'].includes(decision) && <>
            {['title','url','detail','publishedOn','updatedOn','checkedOn','refreshDays','status'].map(field => field === 'status' ?
              <Select key={field} label="Source status" value={edit.status} options={Object.fromEntries(STATUSES.map(s => [s,s]))} onChange={v => setEdit(e => ({ ...e,status:v }))} /> :
              <label key={field}>{ { title:'Source title',url:'Official URL',detail:'Scope note',publishedOn:'Publication date',updatedOn:'Page update date',
                checkedOn:'Source checked on',refreshDays:'Refresh interval in days' }[field] }
                <input type={field.endsWith('On') ? 'date' : field === 'refreshDays' ? 'number' : 'text'} value={edit[field] ?? ''}
                  onChange={e => setEdit(s => ({ ...s,[field]:field === 'refreshDays' ? Number(e.target.value) : e.target.value || null }))} /></label>)}
            <label className="hospital-queue-check"><input type="checkbox" checked={checked} onChange={e => setChecked(e.target.checked)} />I checked the official source and its status.</label>
          </>}
          <button disabled={busy || (decision === 'retire' && !edit) || (selected.category === 'source' && decision === 'approve' && !edit) ||
            (edit && ['approve','retire'].includes(decision) && !checked)} onClick={() => act('review','POST',{
              id:reviewId,decision,reason,...(edit && ['approve','retire'].includes(decision) ?
                { sourceUpdate:Object.fromEntries(['title','url','detail','publishedOn','updatedOn','checkedOn','refreshDays','status'].map(k => [k,edit[k]])) } : {}),
            })}>Record review</button>
        </>}
      </div>}
    </section>
    <p role="status" aria-live="polite">{message}</p>
  </main>;
}
