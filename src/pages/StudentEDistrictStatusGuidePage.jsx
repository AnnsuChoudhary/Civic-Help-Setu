import{useMemo,useState}from'react';const GUIDE={
  "n": 4558,
  "slug": "edistrict-application-status-delay-escalation",
  "component": "StudentEDistrictStatusGuidePage",
  "route": "/student-support/edistrict-status-escalation",
  "title": "Student E-District Service Application Status and Delay Escalation Guide",
  "subtitle": "Check an e-District acknowledgement on the correct state portal, understand missing-document notices and identify the designated escalation officer where published.",
  "topics": [
    "State/UT e-District portal and service jurisdiction",
    "Acknowledgement or application reference safety",
    "Published service timeline and designated officer",
    "Missing-document or clarification notice",
    "Delay escalation and appeal under the applicable state service rules"
  ],
  "steps": [
    "Identify the state/UT that accepted the application; e-District services and portals are not uniform across India.",
    "Open the exact state government's official e-District portal and use its published application-status service.",
    "Compare the status with the acknowledgement and read any deficiency or clarification notice carefully.",
    "If the published service timeline has passed, locate the designated officer, appellate authority or service-guarantee route in the applicable state notification.",
    "Submit a follow-up through the official portal or office and retain the acknowledgement; do not share the application reference publicly."
  ],
  "checklist": [
    "State/UT and service name identified",
    "Official e-District portal verified",
    "Acknowledgement number stored privately",
    "Current service standard or timeline located",
    "Deficiency notice and designated officer checked"
  ],
  "authorities": [
    {
      "name": "National Government Services Portal",
      "role": "Find official state/UT e-District and citizen-service portals",
      "url": "https://services.india.gov.in/"
    },
    {
      "name": "ServicePlus",
      "role": "Government service delivery platform used by participating departments",
      "url": "https://serviceonline.gov.in/"
    },
    {
      "name": "Department of Administrative Reforms and Public Grievances",
      "role": "Central public-service delivery and grievance policy information",
      "url": "https://darpg.gov.in/"
    }
  ],
  "warning": "Service timelines, designated officers, appeals and portal functionality are state/UT and service-specific. This guide does not show live application status and does not guarantee approval or delivery.",
  "follow": "If the portal is unavailable, use the state department's published helpdesk or service centre. For a delay, cite the applicable service notification and use the designated escalation route rather than relying on an assumed national deadline."
};export default function StudentEDistrictStatusGuidePage(){const[q,setQ]=useState(''),[checked,setChecked]=useState([]),[status,setStatus]=useState('not-started'),[reminder,setReminder]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecked(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4558</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Source review: 22 December 2026. Service rules and portals vary by state/UT and service; verify the current official notice.</p></header><section className="card"><h2>Official service starting points</h2><label htmlFor="source-search">Search authorities and portals</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Find the service-owning department through the official state/central government directory.</p>}</section><section className="card"><h2>Understand the rules and next steps</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private status and follow-up</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking official rules</option><option value="preparing">Preparing evidence</option><option value="submitted">Submitted</option><option value="waiting">Waiting for response</option><option value="escalation">Escalation required</option></select><label htmlFor="reminder">Non-sensitive reminder</label><textarea id="reminder" className="input-field" rows="3" value={reminder} onChange={e=>setReminder(e.target.value)} placeholder="Record only the next general action"/><p role="status">Stage: {status.replace('-', ' ')}. This tracker is local to the current page session and does not submit a request.</p></section><section className="card"><h2>Safeguards and grievance route</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not share passwords, OTPs, full identity numbers or document scans in public forms. Use an authorised offline service counter if needed.</p></section></main>}