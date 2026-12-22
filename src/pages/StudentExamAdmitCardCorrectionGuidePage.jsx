import { useMemo, useState } from 'react';

const GUIDE = {
  "n": 4568,
  "slug": "exam-admit-card-correction-escalation",
  "component": "StudentExamAdmitCardCorrectionGuidePage",
  "route": "/student-support/exam-admit-card-correction",
  "title": "Student Public Exam Admit Card and Application Correction Escalation",
  "subtitle": "Classify application and admit-card discrepancies, locate the issuing authority's correction route, and prepare evidence for timely follow-up.",
  "topics": [
    "Name, date of birth, category and subject discrepancies",
    "Photograph, signature and examination-city errors",
    "Published correction window and post-window helpdesk route",
    "Acknowledgement, evidence and escalation"
  ],
  "steps": [
    "Compare the admit card with the submitted application and the identity or academic records used during registration.",
    "Identify the examination authority from the original notification; do not assume that all exams use the same helpdesk or correction window.",
    "Check the current official notice for editable fields, correction dates, permitted evidence and any fee stated there.",
    "Submit a correction only through the official candidate portal or published helpdesk, and save its acknowledgement privately.",
    "If the correction window has closed, contact the named examination authority immediately and ask for the documented post-window process; do not assume an exception will be granted."
  ],
  "checklist": [
    "Application number stored privately",
    "Screenshot or PDF showing the incorrect field with unrelated personal data hidden",
    "Correct supporting record, if the authority requests it",
    "Official notice and correction-window details",
    "Helpdesk acknowledgement and follow-up reference"
  ],
  "authorities": [
    {
      "name": "National Testing Agency",
      "role": "Official information and exam-specific candidate notices for NTA examinations",
      "url": "https://nta.ac.in/"
    },
    {
      "name": "CBSE",
      "role": "Board examination notices and candidate services for CBSE examinations",
      "url": "https://www.cbse.gov.in/"
    },
    {
      "name": "National Government Services Portal",
      "role": "Find the responsible public authority when the exam issuer is unclear",
      "url": "https://services.india.gov.in/"
    }
  ],
  "warning": "Correction fields, windows, fees and post-window discretion are examination-specific. No universal correction deadline or guaranteed correction outcome is stated here. Never share login passwords or OTPs.",
  "follow": "Use only the helpdesk named in the current exam notice. If the portal does not acknowledge a correction, retain the reference and contact the examination authority through its published grievance route."
};

export default function StudentExamAdmitCardCorrectionGuidePage() {
 const [query,setQuery]=useState(''); const [checked,setChecked]=useState([]); const [status,setStatus]=useState('not-started'); const [reminder,setReminder]=useState('');
 const sources=useMemo(()=>GUIDE.authorities.filter((item)=>`${item.name} ${item.role}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
 const toggle=(item)=>setChecked((current)=>current.includes(item)?current.filter((value)=>value!==item):[...current,item]);
 return <main className="container section" aria-labelledby="guide-title">
  <header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4568</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the current notice and jurisdiction before acting.</p></header>
  <section className="card" aria-labelledby="route-title"><h2 id="route-title">Identify the responsible authority</h2><label htmlFor="source-search">Search official sources</label><input id="source-search" className="input-field" type="search" value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map((source)=><article className="card" key={source.name}><h3>{source.name}</h3><p>{source.role}</p><a href={source.url} target="_blank" rel="noopener noreferrer">Open official source</a></article>)}</div>{sources.length===0&&<p role="status">No match. Return to the issuing department's official website and use the contact route in the current notice.</p>}</section>
  <section className="card" aria-labelledby="steps-title"><h2 id="steps-title">Resolution workflow</h2><ul>{GUIDE.topics.map((item)=><li key={item}>{item}</li>)}</ul><ol>{GUIDE.steps.map((item)=><li key={item}>{item}</li>)}</ol></section>
  <section className="card" aria-labelledby="evidence-title"><h2 id="evidence-title">Evidence preparation checklist</h2><p>Keep original documents and transaction references private. Tick only after checking the item.</p>{GUIDE.checklist.map((item)=><label className="checkbox-row" key={item}><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/><span>{item}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} items ready.</p></section>
  <section className="card" aria-labelledby="follow-title"><h2 id="follow-title">Private follow-up tracker</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={(event)=>setStatus(event.target.value)}><option value="not-started">Not started</option><option value="checking">Checking records</option><option value="reported">Reported to responsible authority</option><option value="acknowledged">Acknowledgement received</option><option value="escalation">Escalation required</option><option value="resolved">Resolved / no further action</option></select><label htmlFor="reminder">Non-sensitive reminder</label><textarea id="reminder" className="input-field" rows="3" value={reminder} onChange={(event)=>setReminder(event.target.value)} placeholder="Record the next safe action; do not enter passwords or identifiers"/><p role="status">Stage: {status.replace('-', ' ')}. This tracker is session-only and does not submit a request.</p></section>
  <section className="card"><h2>Privacy and escalation safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible formats or an authorised offline helpdesk if the portal is inaccessible. Do not post application documents or personal identifiers in public comments.</p></section>
 </main>;
}
