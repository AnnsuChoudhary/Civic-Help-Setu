import{useMemo,useState}from'react';const GUIDE={
  "n": 4559,
  "slug": "rti-public-education-service-information",
  "component": "StudentEducationRTIGuidePage",
  "route": "/student-support/education-rti-guide",
  "title": "Student RTI Guide for Public Education Service Information",
  "subtitle": "Learn how to request existing public education-service records, identify the correct Public Information Officer and understand central versus state RTI routes.",
  "topics": [
    "Request existing records rather than asking authorities to create explanations",
    "Identify the public authority and its Public Information Officer",
    "Central RTI Online portal versus state/UT RTI processes",
    "Application fee, BPL exemption and payment rules from current instructions",
    "First appeal, second appeal and information-commission routes"
  ],
  "steps": [
    "Name the public authority that holds the record: a central ministry, state department, public university, board or other covered public authority.",
    "Frame short, numbered questions seeking identifiable existing records, such as circulars, file notings, service standards or order copies.",
    "Use the Central RTI Online portal only for public authorities covered by that portal; state public authorities require the relevant state/UT process.",
    "Review current fee, exemption, language and submission rules on the competent authority's official RTI instructions before applying.",
    "Keep the application acknowledgement and follow the statutory first-appeal and information-commission route if the response is missing or incomplete."
  ],
  "checklist": [
    "Public authority and likely record holder identified",
    "Existing records and date range described clearly",
    "Central or state/UT portal jurisdiction confirmed",
    "Current fee or exemption rule checked",
    "Application acknowledgement and appeal calendar recorded"
  ],
  "authorities": [
    {
      "name": "RTI Online — Central Government",
      "role": "Online RTI requests and first appeals for covered central public authorities",
      "url": "https://rtionline.gov.in/"
    },
    {
      "name": "Right to Information Portal",
      "role": "Central RTI law, rules and information resources",
      "url": "https://rti.gov.in/"
    },
    {
      "name": "Central Information Commission",
      "role": "Second appeal and complaint information for central public authorities",
      "url": "https://cic.gov.in/"
    }
  ],
  "warning": "The central RTI Online portal does not cover every state or public authority. Fee, exemptions, timelines and appeal forum depend on the applicable RTI rules. This guide does not file an RTI request or provide legal advice.",
  "follow": "If a request is transferred or rejected, read the reason and use the first-appeal route stated by the competent authority. Never request another person's private records or publish personal identifiers in a draft."
};export default function StudentEducationRTIGuidePage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4559</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the current portal jurisdiction and published rules before submitting information.</p></header><section className="card"><h2>Choose the correct official channel</h2><label htmlFor="portal-search">Search grievance or information portals</label><input id="portal-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by authority or responsibility"/><p aria-live="polite">{sources.length} official channel(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official portal</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the department that owns the service and verify its official grievance or RTI page.</p>}</section><section className="card"><h2>Plan the request</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {GUIDE.checklist.length} items complete.</p></section><section className="card"><h2>Private acknowledgement tracker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="drafting">Preparing request</option><option value="submitted">Submitted</option><option value="acknowledged">Acknowledgement received</option><option value="appeal">Appeal or escalation needed</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record a general follow-up step only"/><p role="status">Stage: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a grievance or RTI request.</p></section><section className="card"><h2>Jurisdiction and privacy safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not upload passwords, OTPs, bank details or another person's private records. Use accessible or offline assistance if the portal cannot be used.</p></section></main>}