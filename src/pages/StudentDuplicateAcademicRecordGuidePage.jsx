import {useMemo,useState} from 'react';

const GUIDE={"title":"Student Duplicate Marksheet and Academic Transcript Public-Service Guide","intro":"Find the issuing board or university first, then follow its published duplicate-document or transcript process. Requirements differ between academic authorities.","steps":["Identify the original issuing authority printed on the marksheet or degree. A school or college may forward the request, but the board or university may issue the document.","Choose the correct service: duplicate marksheet for a lost or damaged result document, transcript for an official consolidated academic record, or sealed transcript dispatch if the authority offers it.","Read the current authority notice for the application channel, fee, affidavit or loss-report requirement, identity proof and delivery options. Do not assume any of these is universally required.","Use only the official application portal or institution counter. Do not upload certificates or enter roll numbers into this guide.","Record the submission date and acknowledgement privately. Follow the authority's stated tracking and escalation route if the request is delayed."],"docs":["Issuing board / university identified","Current duplicate or transcript service notice","Published fee and payment method, if any","Affidavit / loss report only if current rules require it","Application acknowledgement and dispatch details"],"sources":[["CBSE official website","https://www.cbse.gov.in/"],["DigiLocker","https://www.digilocker.gov.in/"],["National Academic Depository","https://nad.gov.in/"],["University Grants Commission","https://www.ugc.gov.in/"]],"note":"Do not enter roll numbers, registration numbers, Aadhaar, certificate uploads or other academic identifiers here. Fee, affidavit, loss-report and dispatch requirements vary by issuer; unavailable details must be confirmed from the latest official notice."};

export default function StudentDuplicateAcademicRecordGuidePage(){const[q,setQ]=useState('');

const[checked,setChecked]=useState([]);

const [issuerType,setIssuerType]=useState('');

const [service,setService]=useState('');

const [stage,setStage]=useState('');

const steps=useMemo(()=>GUIDE.steps.filter(x=>x.toLowerCase().includes(q.trim().toLowerCase())),[q]);

const toggle=item=>setChecked(v=>v.includes(item)?v.filter(x=>x!==item):[...v,item]);

return <main
  className="container section"
  aria-labelledby="student-guide-title">
<header>
<p
  className="page-header-badge">Student public-service guide</p>
<h1
  id="student-guide-title"
  className="page-header-title">{GUIDE.title}
</h1>
<p
  className="page-header-subtitle">{GUIDE.intro}
</p>
<p
  role="note">Confirm the named authority's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)}/><ol>{steps.map((x,i)=><li key={i}>{x}</li>)}</ol>{!steps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(x=><li key={x}><label><input type="checkbox" checked={checked.includes(x)} onChange={()=>toggle(x)}/> {x}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="academic-record-route-title"><h2 id="academic-record-route-title">Choose the document service</h2><label htmlFor="record-issuer">Issuing authority</label><select id="record-issuer" className="input-field" value={issuerType} onChange={e=>setIssuerType(e.target.value)}><option value="">Choose authority type</option><option>School education board</option><option>Public university</option><option>Autonomous public institution</option><option>Not sure — check original document</option></select><label htmlFor="record-service">Document requested</label><select id="record-service" className="input-field" value={service} onChange={e=>setService(e.target.value)}><option value="">Choose document</option><option>Duplicate marksheet</option><option>Official transcript</option><option>Sealed transcript dispatch</option><option>Correction to issued record</option></select><label htmlFor="record-stage">Application stage</label><select id="record-stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Choose stage</option><option>Not started</option><option>Requirements checked</option><option>Submitted — acknowledgement received</option><option>Awaiting verification / dispatch</option><option>Delayed — follow-up needed</option></select><p role="status">Authority: {issuerType||'Not selected'} · Service: {service||'Not selected'} · Stage: {stage||'Not selected'}</p><p>Use the official issuer's notice to check the fee, documents, dispatch and tracking process.</p>
</section>
<section
  className="card">
<h2>Official starting points</h2>
<ul>{GUIDE.sources.map(([name,url])=>
<li
  key={url}>
<a
  href={url}
  target="_blank"
  rel="noopener noreferrer">{name}
</a>
</li>)}
</ul>
<p>Scheme-specific notice date: not recorded here. Check the latest notice before acting.</p>
</section>
<aside
  className="card"
  role="note">
<h2>Important safeguards</h2>
<p>{GUIDE.note}
</p>
</aside>
</main>;

}