import{useMemo,useState}from'react';const GUIDE={
  "n": 4560,
  "slug": "public-grievance-portal-selection-follow-up",
  "component": "StudentGrievancePortalAssistantPage",
  "route": "/student-support/grievance-portal-assistant",
  "title": "Student Public Grievance Portal Selection and Follow-Up Assistant",
  "subtitle": "Choose the right grievance channel for a delayed or denied public service by distinguishing central, state, local-body and institutional responsibilities.",
  "topics": [
    "Central government service grievance",
    "State/UT department and district administration grievance",
    "Municipal or local-body service complaint",
    "University, college or examination authority grievance",
    "Acknowledgement, reminder and escalation to the designated appellate officer"
  ],
  "steps": [
    "Identify which organisation actually delivers the service and which office made the decision; do not choose a portal only because it is familiar.",
    "For a central government department, check whether the issue falls within CPGRAMS and review its current exclusions and submission guidance.",
    "For a state, local-body or institutional service, use the department or institution's own published grievance mechanism first.",
    "Write a concise chronology with service name, acknowledgement date, issue and the remedy requested; redact unrelated personal information.",
    "Save the grievance registration number and track it through the same official portal; escalate only through the published review or appeal route."
  ],
  "checklist": [
    "Service provider and responsible department identified",
    "Original application acknowledgement stored privately",
    "Chronology and requested remedy prepared",
    "Correct jurisdiction and grievance portal confirmed",
    "Grievance acknowledgement and follow-up date recorded"
  ],
  "authorities": [
    {
      "name": "CPGRAMS",
      "role": "Central public grievance portal for eligible central government grievances",
      "url": "https://pgportal.gov.in/"
    },
    {
      "name": "National Government Services Portal",
      "role": "Find official state/UT and local public-service websites",
      "url": "https://services.india.gov.in/"
    },
    {
      "name": "UGC e-Samadhan",
      "role": "University and higher-education grievance route where applicable",
      "url": "https://samadhaan.ugc.ac.in/"
    }
  ],
  "warning": "Not every complaint is accepted by CPGRAMS, and central, state, local and institutional portals are not interchangeable. No grievance resolution deadline or outcome is guaranteed.",
  "follow": "Use the acknowledgement to follow up on the same portal. If the grievance is outside that portal's jurisdiction, request the correct designated authority and use the department's published appeal or escalation process."
};export default function StudentGrievancePortalAssistantPage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4560</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the current portal jurisdiction and published rules before submitting information.</p></header><section className="card"><h2>Choose the correct official channel</h2><label htmlFor="portal-search">Search grievance or information portals</label><input id="portal-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by authority or responsibility"/><p aria-live="polite">{sources.length} official channel(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official portal</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the department that owns the service and verify its official grievance or RTI page.</p>}</section><section className="card"><h2>Plan the request</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {GUIDE.checklist.length} items complete.</p></section><section className="card"><h2>Private acknowledgement tracker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="drafting">Preparing request</option><option value="submitted">Submitted</option><option value="acknowledged">Acknowledgement received</option><option value="appeal">Appeal or escalation needed</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record a general follow-up step only"/><p role="status">Stage: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a grievance or RTI request.</p></section><section className="card"><h2>Jurisdiction and privacy safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not upload passwords, OTPs, bank details or another person's private records. Use accessible or offline assistance if the portal cannot be used.</p></section></main>}