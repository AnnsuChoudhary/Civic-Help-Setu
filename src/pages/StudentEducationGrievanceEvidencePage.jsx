import DelayDashboard from '../components/studentDelays/DelayDashboard';
import AppealIndex from '../components/educationAppeals/AppealIndex';
import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public Education Grievance Evidence and Acknowledgement Checklist","intro":"Organise a factual timeline and safe evidence checklist before contacting the institution or responsible public authority. This is a private drafting aid, not a grievance-submission portal.","steps":["Choose the authority by service provider: institution or college, affiliating university or board, state education department, or central regulator. Confirm the responsible office on its official website.","Record dates and events in chronological order. Use neutral factual wording and separate what you observed from what you were told.","Keep copies of notices, fee receipts, correspondence and acknowledgement numbers. Redact Aadhaar, bank details, personal phone numbers, signatures and unrelated student records before sharing.","Ask the receiving office for an acknowledgement or diary number, expected response route and the correct escalation contact.","Follow up using the authority's published procedure. This worksheet makes no legal determination and does not submit a complaint."],"docs":["Relevant notice, circular or service description","Dated fee receipt or transaction proof, if relevant","Copies of prior correspondence","Chronology with factual dates and events","Grievance acknowledgement / diary number","Redacted copy prepared for any permitted sharing"],"sources":[["University Grants Commission","https://www.ugc.gov.in/"],["National Government Services Portal","https://services.india.gov.in/"],["Ministry of Education","https://www.education.gov.in/"]],"note":"Do not enter Aadhaar numbers, bank details, passwords, OTPs, medical information or full identity documents. Draft entries remain in page memory only; exporting is a deliberate local download. No automatic submission occurs."};

export default function StudentEducationGrievanceEvidencePage(){
 const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [entryDate,setEntryDate]=useState('');

const [entryText,setEntryText]=useState('');

const [entries,setEntries]=useState([]);

const addEntry=e=>{e.preventDefault();

if(!entryDate||!entryText.trim())return;

setEntries(items=>[...items,{date:entryDate,text:entryText.trim()}].sort((a,b)=>a.date.localeCompare(b.date)));

setEntryDate('');

setEntryText('');

};

const exportChronology=()=>{const text=entries.map(x=>x.date+' — '+x.text).join('\n');

const blob=new Blob([text],{type:'text/plain;charset=utf-8'});

const url=URL.createObjectURL(blob);

const link=document.createElement('a');

link.href=url;

link.download='education-grievance-chronology.txt';

link.click();

URL.revokeObjectURL(url);

};

 const visibleSteps=useMemo(()=>GUIDE.steps.filter(step=>step.toLowerCase().includes(query.trim().toLowerCase())),[query]);

 const toggle=item=>setChecked(items=>items.includes(item)?items.filter(value=>value!==item):[...items,item]);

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
  role="note">Authority-specific information only. Confirm the current notice before acting.</p>
</header>
<DelayDashboard />
<AppealIndex />
 <section
  className="card">
<h2>Find the relevant step</h2>
<label
  htmlFor="guide-search">Search this guide</label>
<input
  id="guide-search"
  className="input-field"
  type="search"
  value={query}
  onChange={e=>setQuery(e.target.value)}
  placeholder="Search process, documents or follow-up"/>
<ol>{visibleSteps.map((step,index)=>
<li
  key={index}>{step}
</li>)}
</ol>{visibleSteps.length===0&&<p
  role="status">No matching steps. Try another search term.</p>}
</section>
 <section
  className="card">
<h2>Preparation checklist</h2>
<p
  aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Checklist selections stay in this page session only.</p>
<ul>{GUIDE.docs.map(item=>
<li
  key={item}>
<label>
<input
  type="checkbox"
  checked={checked.includes(item)}
  onChange={()=>toggle(item)}/> {item}
</label>
</li>)}
</ul>
<button
  type="button"
  className="btn btn-secondary no-print"
  onClick={()=>window.print()}>Print checklist</button>
</section>
 <section
  className="card"
  aria-labelledby="chronology-title">
<h2
  id="chronology-title">Private grievance chronology</h2>
<p>Use dates and factual descriptions only. Do not paste sensitive identifiers or confidential documents.</p>
<form
  onSubmit={addEntry}>
<label
  htmlFor="grievance-date">Event date</label>
<input
  id="grievance-date"
  className="input-field"
  type="date"
  required
  value={entryDate}
  onChange={e=>setEntryDate(e.target.value)}/>
<label
  htmlFor="grievance-event">Event or follow-up</label>
<textarea
  id="grievance-event"
  className="input-field"
  rows="2"
  required
  maxLength="700"
  value={entryText}
  onChange={e=>setEntryText(e.target.value)}
  placeholder="Example: Submitted request at the university office; acknowledgement received."/>
<button
  className="btn btn-secondary"
  type="submit">Add to chronology</button>
</form>
<ol>{entries.map((entry,i)=>
<li
  key={i}>
<strong>{entry.date}
</strong> — {entry.text} <button
  type="button"
  className="btn btn-secondary"
  onClick={()=>setEntries(items=>items.filter((_,index)=>index!==i))}
  aria-label={`Delete chronology entry ${i+1}`}>Delete</button>
</li>)}
</ol>
<p
  aria-live="polite">{entries.length} chronology entries in this page session.</p>
<div
  className="button-row">
<button
  type="button"
  className="btn btn-secondary"
  onClick={exportChronology}
  disabled={!entries.length}>Export chronology (.txt)</button>
<button
  type="button"
  className="btn btn-secondary"
  onClick={()=>setEntries([])}
  disabled={!entries.length}>Delete all entries</button>
<button
  type="button"
  className="btn btn-secondary"
  onClick={()=>window.print()}>Print</button>
</div>
<p
  role="note">Entries are not sent to a server and are not saved after leaving or refreshing this page.</p>
</section>
 <section
  className="card">
<h2>Official starting points</h2>
<p>Use the issuing authority's current notification, circular or service page as the source of truth. A portal link is not proof that a scheme is open or that an application will be approved.</p><ul>{GUIDE.sources.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Current scheme-specific notice date: not recorded in this guide. Record the date shown on the authority's latest notice.</p>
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
