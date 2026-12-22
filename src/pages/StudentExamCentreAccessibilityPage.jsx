import { useMemo, useState } from 'react';
const GUIDE={
  "n": 4566,
  "slug": "exam-centre-accessibility-reporting",
  "component": "StudentExamCentreAccessibilityPage",
  "route": "/student-support/exam-centre-accessibility",
  "title": "Student Public Examination Centre Accessibility and Facility Reporting",
  "subtitle": "Prepare an accessibility request or facility report for an examination centre, covering step-free access, toilets, seating, signage and approved support arrangements.",
  "topics": [
    "Step-free route, lift and accessible entrance",
    "Accessible toilet, seating, signage and queue arrangements",
    "Approved assistive arrangements and exam-specific request process",
    "Pre-exam confirmation and on-the-day reporting",
    "Escalation to the examination authority and accessibility grievance channel"
  ],
  "steps": [
    "Read the current examination notice and accessibility instructions; identify the authority responsible for your exam and centre.",
    "Check the official centre information for physical access, accessible toilet, seating, signage and transport drop-off details where published.",
    "Request an accommodation through the exam authority's published channel within its stated process; do not assume that a request is automatically approved.",
    "If a facility is missing or unsafe, report the exact barrier to the centre superintendent and examination authority without confronting staff or attempting unsafe access.",
    "Keep the acknowledgement and ask for the documented escalation contact if no response is received; use the disability-rights authority route for broader access complaints where appropriate."
  ],
  "checklist": [
    "Exam name and centre code stored privately",
    "Specific access barrier or accommodation requested",
    "Relevant published exam notice and rules",
    "Request acknowledgement and date",
    "Accessible alternative or contingency confirmed with the authority"
  ],
  "authorities": [
    {
      "name": "Department of Empowerment of Persons with Disabilities",
      "role": "Central disability rights, accessibility policy and grievance information",
      "url": "https://depwd.gov.in/"
    },
    {
      "name": "Chief Commissioner for Persons with Disabilities",
      "role": "Official disability-rights complaint and guidance information",
      "url": "https://ccpd.nic.in/"
    },
    {
      "name": "National Testing Agency",
      "role": "Exam-specific accessibility instructions for NTA examinations",
      "url": "https://nta.ac.in/"
    }
  ],
  "warning": "Centre facilities and permitted accommodations differ by examination, centre and published rules. Do not assume that a particular facility exists or that an accommodation is approved until the exam authority confirms it.",
  "follow": "Report barriers through the examination authority first and retain the acknowledgement. For unresolved disability-access issues, consult the official disability-rights grievance route. Avoid sharing diagnosis records or identity documents in public reports."
};
export default function StudentExamCentreAccessibilityPage(){
 const [query,setQuery]=useState(''),[checked,setChecked]=useState([]),[status,setStatus]=useState('not-started'),[notes,setNotes]=useState('');
 const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
 const toggle=item=>setChecked(old=>old.includes(item)?old.filter(v=>v!==item):[...old,item]);
 return <main className="container section" aria-labelledby="guide-title">
 <header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4566</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Source review: 22 December 2026. Verify the latest exam, regulator or authority notice before submitting documents.</p></header>
 <section className="card"><h2>Choose the competent authority</h2><label htmlFor="authority-search">Search official authorities</label><input id="authority-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search authority or responsibility"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Visit official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the issuing institution or regulator's official website and confirm the responsible office.</p>}</section>
 <section className="card"><h2>Key checks</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><h3>Step-by-step process</h3><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section>
 <section className="card"><h2>Document and evidence checklist</h2><p>Use this as a preparation aid only. Upload documents only through the competent authority's verified channel.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} checks complete.</p></section>
 <section className="card"><h2>Follow-up tracker</h2><label htmlFor="status">Current status</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking authority requirements</option><option value="preparing">Preparing documents</option><option value="submitted">Submitted to authority</option><option value="clarification">Clarification requested</option><option value="follow-up">Follow-up required</option></select><label htmlFor="notes">Private next-step reminder (no identity numbers or sensitive details)</label><textarea id="notes" className="input-field" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Record a non-sensitive follow-up action"/><p role="status">Status: {status.replace('-', ' ')}. Notes stay in this page session; no application is submitted.</p></section>
 <section className="card"><h2>Safeguards and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible communication formats and ask the authority how to provide any required supporting record securely. Never post full document scans publicly.</p></section>
 </main>;
}