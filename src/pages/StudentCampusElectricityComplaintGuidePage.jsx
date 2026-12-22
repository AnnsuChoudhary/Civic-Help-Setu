import{useMemo,useState}from'react';const GUIDE={
  "n": 4551,
  "slug": "campus-electricity-power-outage-complaint",
  "component": "StudentCampusElectricityComplaintGuidePage",
  "route": "/student-support/campus-electricity-complaints",
  "title": "Student Campus Electricity and Power-Outage Service Complaint Guide",
  "subtitle": "Distinguish campus maintenance failures from electricity-distribution outages and report exposed wiring, prolonged outages or damaged equipment safely.",
  "topics": [
    "Campus internal wiring, generator and building maintenance",
    "Distribution-company outage or supply interruption",
    "Exposed wiring, sparks, burning smell and electrical shock risk",
    "Complaint acknowledgement and supply restoration status",
    "Electrical inspector, campus safety office and consumer grievance route"
  ],
  "steps": [
    "For exposed live wiring, sparks, fire or electric shock risk, keep away, warn others from a safe distance and contact emergency services or the authorised utility; do not touch or attempt repairs.",
    "Determine whether the problem affects one room/building or the wider neighbourhood to help distinguish campus maintenance from a distribution outage.",
    "Report campus-side faults to the facilities or electrical maintenance office; report distribution-side outages through the utility's official outage or complaint channel.",
    "Provide the building/area, approximate time and observed issue without sharing student room numbers or personal schedules publicly.",
    "Record the complaint acknowledgement and escalate unresolved utility issues through the state electricity distribution company's published grievance mechanism and Consumer Grievance Redressal Forum where applicable."
  ],
  "checklist": [
    "Immediate electrical danger assessed from a safe distance",
    "Campus-side or distribution-side responsibility identified",
    "Building/area described without personal room details",
    "Official utility or campus complaint submitted",
    "Acknowledgement and published escalation route saved"
  ],
  "authorities": [
    {
      "name": "National Emergency Number 112",
      "role": "Emergency assistance for immediate danger, fire or injury",
      "url": "https://112.gov.in/"
    },
    {
      "name": "Central Electricity Authority",
      "role": "Electricity safety regulations and official safety information",
      "url": "https://cea.nic.in/"
    },
    {
      "name": "National Consumer Helpline",
      "role": "Consumer grievance guidance for eligible unresolved service issues",
      "url": "https://consumerhelpline.gov.in/"
    }
  ],
  "warning": "Never touch exposed wires, open electrical panels, climb poles or attempt repairs. Do not confront contractors or enter restricted electrical rooms. Immediate hazards require emergency action, not a routine online complaint.",
  "follow": "For a utility-side issue, use the distribution company's complaint number and state CGRF route. For a campus-side issue, use the institution's facilities and safety escalation process; keep public reports free of student personal details."
};export default function StudentCampusElectricityComplaintGuidePage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4551</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Authority ownership varies by location; verify the responsible local office.</p></header><section className="card"><h2>Find the responsible public authority</h2><label htmlFor="authority-search">Search official links</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Identify the local service owner through the relevant state or municipal government directory.</p>}</section><section className="card"><h2>Report safely</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Safe reporting checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {Math.min(5,GUIDE.topics.length)} checks complete.</p></section><section className="card"><h2>Private acknowledgement tracker</h2><label htmlFor="stage">Report status</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying service owner</option><option value="preparing">Preparing safe report</option><option value="submitted">Submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record only a general next step"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a complaint.</p></section><section className="card"><h2>Safety and privacy safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline reporting where needed. Never publish private student information, passwords or sensitive images.</p></section></main>}