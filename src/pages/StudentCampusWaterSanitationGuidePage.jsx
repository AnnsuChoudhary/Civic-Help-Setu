import{useMemo,useState}from'react';const GUIDE={
  "n": 4550,
  "slug": "campus-drinking-water-sanitation-complaint",
  "component": "StudentCampusWaterSanitationGuidePage",
  "route": "/student-support/campus-water-sanitation-complaints",
  "title": "Student Campus Drinking Water and Sanitation Complaint Tracker",
  "subtitle": "Classify drinking-water, toilet and sanitation problems, route reports to campus or local authorities, and track acknowledgement without exposing students or staff.",
  "topics": [
    "Water supply interruption, low pressure or visible contamination",
    "Drinking-water point cleanliness and safe access",
    "Toilet, washroom and handwashing facility condition",
    "Campus maintenance versus municipal or water-utility responsibility",
    "Urgent hazard handling, acknowledgement and escalation"
  ],
  "steps": [
    "If water appears contaminated or a sanitation hazard creates immediate danger, avoid using the affected facility and notify the campus safety or facilities office promptly.",
    "Identify whether the issue is inside a campus building, a campus-operated water source or a public utility connection.",
    "Record the affected facility or public area, issue category and time observed; do not publish names, room numbers or personal health details.",
    "Report through the campus maintenance or designated water/sanitation office; use the municipal body or water utility's official route when the public supply or public infrastructure is responsible.",
    "Keep the complaint acknowledgement and request the published escalation contact if the hazard remains unresolved."
  ],
  "checklist": [
    "Affected public facility identified without personal room details",
    "Issue category and time observed recorded",
    "Campus or public-utility responsibility checked",
    "Urgent safety concern reported promptly",
    "Acknowledgement and escalation route saved"
  ],
  "authorities": [
    {
      "name": "Jal Jeevan Mission",
      "role": "Government water-supply programme and public information",
      "url": "https://jaljeevanmission.gov.in/"
    },
    {
      "name": "Swachh Bharat Mission (Gramin)",
      "role": "Rural sanitation programme information and public resources",
      "url": "https://swachhbharatmission.ddws.gov.in/"
    },
    {
      "name": "Ministry of Housing and Urban Affairs",
      "role": "Urban sanitation and municipal service information",
      "url": "https://mohua.gov.in/"
    }
  ],
  "warning": "Do not drink water you reasonably suspect is unsafe or attempt repairs to plumbing, tanks or electrical equipment. This tracker is not a water-quality test and does not determine whether water is potable.",
  "follow": "For campus-side issues, use the institution's facilities and safety route. For public supply or municipal sanitation, contact the responsible local body or utility and keep the acknowledgement for follow-up. Do not publish private student or staff details."
};export default function StudentCampusWaterSanitationGuidePage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4550</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the local service owner and current complaint process.</p></header><section className="card"><h2>Official authority links</h2><label htmlFor="authority-search">Search official sources</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start with the institution's facilities office or the relevant local authority website.</p>}</section><section className="card"><h2>Issue classification and safe steps</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Safe reporting checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {Math.min(5,GUIDE.topics.length)} checks complete.</p></section><section className="card"><h2>Private complaint follow-up</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="urgent">Urgent issue referred</option><option value="identifying">Identifying service owner</option><option value="submitted">Complaint submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Do not include names, diagnoses or private details"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a complaint.</p></section><section className="card"><h2>Safety, privacy and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible offline reporting if needed. Public reports should describe the facility issue, not identify students or staff.</p></section></main>}