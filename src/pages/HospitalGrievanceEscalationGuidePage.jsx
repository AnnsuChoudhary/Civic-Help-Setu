import React,{useMemo,useState} from 'react';


const SPEC={"title":"Public Hospital Grievance & Escalation Guide","summary":"Help identify hospital grievance contacts and distinguish facility, district and state escalation without collecting patient identifiers.","flow":"Facility grievance / district escalation / state escalation","steps":["Start with the grievance or patient-relations contact published by the specific public hospital.","Check whether the issue belongs to the facility, district health administration or state health department.","Describe the administrative concern factually and include only information required by the official secure channel.","Keep the acknowledgement, date and official correspondence privately; do not post patient identifiers.","If unresolved, follow the escalation sequence and officer details published by the relevant health authority."],"fields":["Hospital / facility name","Grievance category","District / state","Existing acknowledgement (private)"],"warning":"Do not enter patient names, diagnoses, medical records, Aadhaar numbers or phone numbers. This page does not publish unverified officer contacts."};


function Checklist({items}){
const [done,setDone]=useState([]);
return <div>
<div className="svc-head">
<h2>Before you proceed</h2>
<span>{done.length}/3 checked</span>
</div>
<ul className="svc-checks">{items.map((item,i)=>
<li key={item}>
<label>
<input type="checkbox" checked={done.includes(i)} onChange={()=>setDone(old=>old.includes(i)?old.filter(n=>n!==i):[...old,i])}/>
<span>{item}</span>
</label>
</li>)}</ul>
</div>}

export default 
function HospitalGrievanceEscalationGuidePage(){

const [state,setState]=useState(''),[district,setDistrict]=useState(''),[provider,setProvider]=useState(''),[category,setCategory]=useState(SPEC.flow),[period,setPeriod]=useState(''),[notes,setNotes]=useState(''),[sourceOwner,setSourceOwner]=useState(''),[sourceUrl,setSourceUrl]=useState(''),[sourceDate,setSourceDate]=useState(''),[checkedDate,setCheckedDate]=useState(''),[copied,setCopied]=useState(false);


const stale=!checkedDate||(Date.now()-new Date(checkedDate).getTime()>90*86400000);


const summary=useMemo(()=>[SPEC.title.toUpperCase(),'State / UT: '+(state||'Not entered'),'District / city: '+(district||'Not entered'),'Provider / facility: '+(provider||'Not entered'),'Category: '+category,'Relevant date / period: '+(period||'Not entered'),'Notes: '+(notes||'Not entered'),'Confirm the current official source and secure submission channel before proceeding.'].join('\n'),[state,district,provider,category,period,notes]);


const copy=async()=>{try{await navigator.clipboard.writeText(summary);
setCopied(true)}catch{setCopied(false)}};


return <main className="svc-page">
<style>{`.svc-page{max-width:1080px;margin:auto;padding:clamp(16px,3vw,32px);color:var(--text-primary,#172033)}.svc-page *{box-sizing:border-box}.svc-hero{padding:28px;border:1px solid #c9dce9;border-radius:16px;background:linear-gradient(135deg,#eaf4fa,#f5f8fb);color:#17354a}.svc-hero h1{font-size:clamp(1.6rem,4vw,2.4rem);margin:10px 0}.svc-hero p{line-height:1.6}.svc-kicker{font-size:.75rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase}.svc-alert{margin:18px 0;padding:14px;border-left:4px solid #b7791f;background:#fff8e8;border-radius:8px;line-height:1.55}.svc-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.svc-card{margin:16px 0;padding:20px;border:1px solid var(--border-main,#dce3e9);border-radius:13px;background:var(--surface-card,#fff)}.svc-card h2{font-size:1.1rem;margin:0 0 14px}.svc-muted{font-size:.88rem;color:var(--text-secondary,#5c6875);line-height:1.5}.svc-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.svc-field{display:grid;gap:6px}.svc-field label{font-size:.9rem;font-weight:650}.svc-field input,.svc-field select,.svc-field textarea{width:100%;min-height:44px;padding:10px 12px;border:1px solid #aebbc8;border-radius:8px;background:var(--surface-card,#fff);color:inherit;font:inherit}.svc-field textarea{min-height:100px}.svc-full{grid-column:1/-1}.svc-head{display:flex;justify-content:space-between;gap:12px}.svc-checks{list-style:none;padding:0;margin:14px 0;display:grid;gap:12px}.svc-checks label{display:flex;align-items:flex-start;gap:10px;line-height:1.5}.svc-checks input{margin-top:4px;min-width:17px;min-height:17px;accent-color:#176b9b}.svc-pill{display:inline-block;padding:4px 9px;border-radius:99px;background:#eef2f5;font-size:.75rem;font-weight:700}.svc-draft{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;background:#f4f7f9;border:1px solid #dbe2e8;border-radius:8px;line-height:1.5}.svc-button{min-height:44px;padding:11px 16px;border:0;border-radius:8px;background:#145b83;color:#fff;font-weight:700;cursor:pointer}.svc-button:focus-visible,.svc-field :focus-visible,.svc-checks input:focus-visible{outline:3px solid #e2a43b;outline-offset:2px}.svc-row{padding:12px 0;border-top:1px solid #e2e7eb}@media(max-width:700px){.svc-grid,.svc-fields{grid-template-columns:1fr}.svc-full{grid-column:auto}.svc-card{padding:16px}}`}</style>
<header className="svc-hero">
<span className="svc-kicker">Public service guide · Issue #4772</span>
<h1>{SPEC.title}</h1>
<p>{SPEC.summary}</p>
</header>
<div className="svc-alert" role="note">
<strong>Privacy and availability:</strong> {SPEC.warning} Do not rely on this page for live inventory, official contact details or account status.</div>
<div className="svc-grid">
<section className="svc-card">
<h2>1. Jurisdiction and provider</h2>
<p className="svc-muted">Select the relevant state and district, then use the provider named in the official bill, register or facility source.</p>
<div className="svc-fields">
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-state">State / UT</label>
<input id="hospital-grievance-escalation-state" value={state} onChange={e=>setState(e.target.value)}/>
</div>
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-district">District / city</label>
<input id="hospital-grievance-escalation-district" value={district} onChange={e=>setDistrict(e.target.value)}/>
</div>
<div className="svc-field svc-full">
<label htmlFor="hospital-grievance-escalation-provider">Provider / facility public name</label>
<input id="hospital-grievance-escalation-provider" value={provider} onChange={e=>setProvider(e.target.value)}/>
</div>
</div>
</section>
<section className="svc-card">
<h2>2. Select the request category</h2>
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-category">Category</label>
<select id="hospital-grievance-escalation-category" value={category} onChange={e=>setCategory(e.target.value)}>
<option>{x.flow}</option>
<option>Hospital / facility name</option>
<option>Grievance category</option>
<option>District / state</option>
<option>Existing acknowledgement (private)</option>
<option>General enquiry / correction</option>
</select>
</div>
<div className="svc-field" style={{marginTop:12}}>
<label htmlFor="hospital-grievance-escalation-period">Relevant date / period</label>
<input id="hospital-grievance-escalation-period" value={period} onChange={e=>setPeriod(e.target.value)} placeholder="Date or billing / reporting period"/>
</div>
<div className="svc-field" style={{marginTop:12}}>
<label htmlFor="hospital-grievance-escalation-notes">Non-sensitive notes</label>
<textarea id="hospital-grievance-escalation-notes" maxLength={1000} value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Do not enter patient details, account credentials, OTPs or payment information."/>
</div>
</section>
</div>
<section className="svc-card">
<Checklist items={SPEC.steps}/>
</section>
<section className="svc-card">
<h2>3. Official source record</h2>
<p className="svc-muted">Record the official regulator, utility or provider source after checking its jurisdiction and current status. No source is automatically fetched or authenticated here.</p>
<div className="svc-fields">
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-owner">Authority / publisher</label>
<input id="hospital-grievance-escalation-owner" value={sourceOwner} onChange={e=>setSourceOwner(e.target.value)}/>
</div>
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-url">Official source URL</label>
<input id="hospital-grievance-escalation-url" type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://..."/>
</div>
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-published">Publication date</label>
<input id="hospital-grievance-escalation-published" type="date" value={sourceDate} onChange={e=>setSourceDate(e.target.value)}/>
</div>
<div className="svc-field">
<label htmlFor="hospital-grievance-escalation-checked">Last checked date</label>
<input id="hospital-grievance-escalation-checked" type="date" value={checkedDate} onChange={e=>setCheckedDate(e.target.value)}/>
</div>
</div>
<div className="svc-row">
<span className="svc-pill">{!sourceOwner||!sourceUrl?'Incomplete source':stale?'Potentially stale — re-check':'Date entered; not independently verified'}</span>
<p className="svc-muted">An absent record does not prove a service, licence, stock item or entitlement is unavailable.</p>
</div>
</section>
<section className="svc-card">
<h2>4. Prepare a private follow-up note</h2>
<div className="svc-draft" aria-live="polite">{summary}</div>
<p>
<button className="svc-button" type="button" onClick={copy}>{copied?'Copied':'Copy note'}</button>
</p>
<p className="svc-muted">The note remains in this browser page state only. No external application or complaint is submitted. Use only the provider's verified secure channel for sensitive records.</p></section>
</main>}
