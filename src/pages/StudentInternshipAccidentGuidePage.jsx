import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public Internship Workplace Accident Reporting and Support Guide","intro":"Emergency-first information for interns who need to document a workplace accident and identify the appropriate support route. Coverage and reporting duties depend on the arrangement and establishment.","steps":["Immediate danger or urgent medical need comes first. Move to safety if possible and contact emergency services; in India, call 112. Do not delay care to complete paperwork.","Notify the designated workplace supervisor and internship / placement coordinator as soon as safely possible. Ask who is responsible for the incident record and next contact.","The administrative route may differ for a public internship scheme, direct employer placement, institution-supervised fieldwork or third-party host. Confirm the arrangement in the offer letter and ask the responsible office.","Keep a neutral record of date, time, location, work activity, witnesses if willing and who was notified. Do not include diagnosis, treatment details or another person's private information in this worksheet.","Ask the employer or responsible authority whether any insurance, Employees' State Insurance or other coverage applies. Do not assume coverage from internship status alone.","Retain acknowledgement and follow the institution or authority's published escalation route after immediate safety needs are addressed."],"docs":["Emergency assistance sought, if needed","Date, time and work location","Internship arrangement and host organisation","Factual incident description without medical details","Supervisor / placement office notification record","Official acknowledgement and follow-up contact"],"sources":[["Emergency Response Support System (112)","https://112.gov.in/"],["Ministry of Labour & Employment","https://labour.gov.in/"],["Employees' State Insurance Corporation","https://www.esic.gov.in/"]],"note":"This page makes no legal conclusion and does not claim that every intern is covered by ESI, employee insurance or a particular labour remedy. Do not record medical details here. Use emergency services first; this guide does not submit a report."};

export default function StudentInternshipAccidentGuidePage(){const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [arrangement,setArrangement]=useState('');

const [incidentDate,setIncidentDate]=useState('');

const [incidentTime,setIncidentTime]=useState('');

const [location,setLocation]=useState('');

const [description,setDescription]=useState('');

const exportIncident=()=>{const content=['Internship incident note','Arrangement: '+arrangement,'Date: '+incidentDate,'Time: '+incidentTime,'Location: '+location,'Description: '+description,'','This note contains no medical details and is not a submitted complaint.'].join('\n');

const blob=new Blob([content],{type:'text/plain;charset=utf-8'});

const url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;

a.download='internship-incident-note.txt';

a.click();

URL.revokeObjectURL(url);

};

const clearIncident=()=>{setArrangement('');

setIncidentDate('');

setIncidentTime('');

setLocation('');

setDescription('');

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
  role="note">Confirm the named programme's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)}/><ol>{visibleSteps.map((step,index)=><li key={index}>{step}</li>)}</ol>{!visibleSteps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(item=><li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/> {item}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="incident-note-title"><h2 id="incident-note-title">Private, non-medical incident note</h2><p>Do not delay emergency care. Keep this note factual and omit diagnosis, medication, treatment and other medical details.</p><label htmlFor="incident-arrangement">Internship arrangement</label><select id="incident-arrangement" className="input-field" value={arrangement} onChange={e=>setArrangement(e.target.value)}><option value="">Select if known</option><option>Public internship programme</option><option>Direct employer placement</option><option>Institution-supervised fieldwork</option><option>Third-party host / contractor</option><option>Not sure</option></select><label htmlFor="incident-date">Date</label><input id="incident-date" className="input-field" type="date" value={incidentDate} onChange={e=>setIncidentDate(e.target.value)}/><label htmlFor="incident-time">Approximate time</label><input id="incident-time" className="input-field" type="time" value={incidentTime} onChange={e=>setIncidentTime(e.target.value)}/><label htmlFor="incident-location">Work location (general description)</label><input id="incident-location" className="input-field" value={location} onChange={e=>setLocation(e.target.value)} placeholder="Avoid private home addresses"/><label htmlFor="incident-description">Factual description (no medical details)</label><textarea id="incident-description" className="input-field" rows="4" maxLength="700" value={description} onChange={e=>setDescription(e.target.value)} placeholder="What happened, the work activity and who was notified"/><p role="status">Incident note is held in this page session only. Arrangement: {arrangement||'Not recorded'}.</p><div className="button-row"><button type="button" className="btn btn-secondary" onClick={exportIncident} disabled={!description.trim()}>Download incident note</button><button type="button" className="btn btn-secondary" onClick={clearIncident}>Delete note</button><button type="button" className="btn btn-secondary" onClick={()=>window.print()}>Print</button></div></section><section className="card"><h2>Official starting points</h2><p>Use the issuing authority's current notice as the source of truth. Portal links do not establish eligibility or availability.</p>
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
<p>Programme-specific notice date: not recorded here. Check and record the date on the current notice.</p>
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
