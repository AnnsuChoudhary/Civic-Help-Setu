import React,{useMemo,useState} from 'react';


const steps=["Identify the distribution licensee serving the premises using an official service-area source.","Select the correct request type: new connection, sanctioned-load enhancement or name transfer.","Check the licensee's current checklist for ownership or occupancy proof and any technical documents.","Submit documents only through the licensee's official secure portal or office channel.","Retain the application acknowledgement and track status through the licensee's official reference system."];


function Checklist(){
const [done,setDone]=useState([]);
return <section className="cn-card">
<h2>Preparation checklist <small>{done.length}/{steps.length}</small>
</h2>
<ul>{steps.map((s,i)=>
<li key={s}>
<label>
<input type="checkbox" checked={done.includes(i)} onChange={()=>setDone(a=>a.includes(i)?a.filter(n=>n!==i):[...a,i])}/> {s}</label>
</li>)}</ul>
</section>}

export default 
function ElectricityConnectionNavigatorPage(){
const [state,setState]=useState(''),[city,setCity]=useState(''),[licensee,setLicensee]=useState(''),[type,setType]=useState(''),[date,setDate]=useState(''),[notes,setNotes]=useState(''),[authority,setAuthority]=useState(''),[url,setUrl]=useState(''),[pub,setPub]=useState(''),[checked,setChecked]=useState(''),[copied,setCopied]=useState(false);
const draft=useMemo(()=>['ELECTRICITY CONNECTION REQUEST','State / UT: '+state,'City / area: '+city,'Distribution licensee: '+licensee,'Request type: '+type,'Date / period: '+date,'Notes: '+notes,'Confirm current requirements with the official licensee before submission.'].join('\n'),[state,city,licensee,type,date,notes]);
const stale=!checked||(Date.now()-new Date(checked).getTime()>90*86400000);
const copy=async()=>{try{await navigator.clipboard.writeText(draft);
setCopied(true)}catch{setCopied(false)}};
return <main className="cn-page">
<style>{`.cn-page{max-width:1050px;margin:auto;padding:clamp(16px,3vw,32px);color:var(--text-primary,#172033)}.cn-page *{box-sizing:border-box}.cn-hero{padding:28px;border:1px solid #c9dce9;border-radius:16px;background:#edf5fa;color:#17354a}.cn-hero h1{font-size:clamp(1.6rem,4vw,2.3rem);margin:10px 0}.cn-alert{padding:14px;margin:18px 0;background:#fff8e8;border-left:4px solid #b7791f;border-radius:8px;line-height:1.5}.cn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.cn-card{margin:16px 0;padding:20px;border:1px solid var(--border-main,#dce3e9);border-radius:13px;background:var(--surface-card,#fff)}.cn-card h2{font-size:1.1rem}.cn-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.cn-field{display:grid;gap:6px}.cn-field label{font-weight:650;font-size:.9rem}.cn-field input,.cn-field select,.cn-field textarea{width:100%;min-height:44px;padding:10px;border:1px solid #aebbc8;border-radius:8px;background:var(--surface-card,#fff);color:inherit;font:inherit}.cn-field textarea{min-height:90px}.cn-full{grid-column:1/-1}.cn-card ul{list-style:none;padding:0;display:grid;gap:12px}.cn-card li label{display:flex;gap:10px;align-items:flex-start;line-height:1.5}.cn-card li input{min-width:17px;min-height:17px}.cn-note{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;background:#f4f7f9;border:1px solid #dbe2e8;border-radius:8px}.cn-button{min-height:44px;padding:10px 16px;border:0;border-radius:8px;background:#145b83;color:white;font-weight:700}.cn-pill{display:inline-block;padding:4px 9px;background:#eef2f5;border-radius:99px;font-size:.8rem}.cn-muted{font-size:.88rem;color:var(--text-secondary,#5c6875);line-height:1.5}.cn-page :focus-visible{outline:3px solid #e2a43b;outline-offset:2px}@media(max-width:700px){.cn-grid,.cn-fields{grid-template-columns:1fr}.cn-full{grid-column:auto}.cn-card{padding:16px}}`}</style>
<header className="cn-hero">
<small>Public utility guide · Issue #4774</small>
<h1>Electricity Connection, Load & Name Transfer Navigator</h1>
<p>Organise new-connection, sanctioned-load enhancement and consumer-name transfer requirements by distribution licensee.</p>
</header>
<div className="cn-alert">
<strong>Privacy and jurisdiction:</strong> Do not upload ownership deeds, identity documents or account credentials to this guide. Requirements, fees and timelines are licensee-specific.</div>
<div className="cn-grid">
<section className="cn-card">
<h2>Jurisdiction and licensee</h2>
<div className="cn-fields">
<div className="cn-field">
<label htmlFor="cn-state">State / UT</label>
<input id="cn-state" value={state} onChange={e=>setState(e.target.value)}/>
</div>
<div className="cn-field">
<label htmlFor="cn-city">City / district</label>
<input id="cn-city" value={city} onChange={e=>setCity(e.target.value)}/>
</div>
<div className="cn-field cn-full">
<label htmlFor="cn-licensee">Distribution licensee</label>
<input id="cn-licensee" value={licensee} onChange={e=>setLicensee(e.target.value)}/>
</div>
</div>
</section>
<section className="cn-card">
<h2>Choose request</h2>
<div className="cn-field">
<label htmlFor="cn-type">Request type</label>
<select id="cn-type" value={type} onChange={e=>setType(e.target.value)}>
<option value="">Select request</option>
<option>New electricity connection</option>
<option>Sanctioned load enhancement</option>
<option>Consumer name transfer</option>
<option>Other service request</option>
</select>
</div>
<div className="cn-field">
<label htmlFor="cn-date">Relevant date / period</label>
<input id="cn-date" value={date} onChange={e=>setDate(e.target.value)}/>
</div>
<div className="cn-field">
<label htmlFor="cn-notes">Non-sensitive notes</label>
<textarea id="cn-notes" maxLength={900} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Do not enter identity numbers, account credentials or private document details."/>
</div>
</section>
</div>
<Checklist/>
<section className="cn-card">
<h2>Official source and freshness</h2>
<p className="cn-muted">Record the licensee or regulator source after checking the service area and current rules. URLs and dates are not independently authenticated.</p>
<div className="cn-fields">
<div className="cn-field">
<label htmlFor="cn-authority">Authority / publisher</label>
<input id="cn-authority" value={authority} onChange={e=>setAuthority(e.target.value)}/>
</div>
<div className="cn-field">
<label htmlFor="cn-url">Official source URL</label>
<input id="cn-url" type="url" value={url} onChange={e=>setUrl(e.target.value)}/>
</div>
<div className="cn-field">
<label htmlFor="cn-pub">Publication date</label>
<input id="cn-pub" type="date" value={pub} onChange={e=>setPub(e.target.value)}/>
</div>
<div className="cn-field">
<label htmlFor="cn-checked">Last checked</label>
<input id="cn-checked" type="date" value={checked} onChange={e=>setChecked(e.target.value)}/>
</div>
</div>
<p>
<span className="cn-pill">{!authority||!url?'Source incomplete':stale?'Potentially stale — re-check':'Date entered; not verified'}</span>
</p>
<p className="cn-muted">Confirm fees, eligibility, technical standards and processing times directly with the official licensee.</p>
</section>
<section className="cn-card">
<h2>Copy a preparation note</h2>
<div className="cn-note" aria-live="polite">{draft}</div>
<p>
<button className="cn-button" type="button" onClick={copy}>{copied?'Copied':'Copy note'}</button>
</p>
<p className="cn-muted">No application or document is submitted through this page.</p>
</section>
</main>}
