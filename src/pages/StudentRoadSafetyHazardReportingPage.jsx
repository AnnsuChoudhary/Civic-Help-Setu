import{useMemo,useState}from'react';const GUIDE={
  "n": 4553,
  "slug": "road-safety-traffic-hazard-reporting",
  "component": "StudentRoadSafetyHazardReportingPage",
  "route": "/student-support/road-safety-hazard-reporting",
  "title": "Student Road Safety and Traffic Hazard Reporting Near Institutions",
  "subtitle": "Prepare a safe report about dangerous crossings, speeding, poor lighting or road hazards near an institution and identify the road-owning or traffic authority.",
  "topics": [
    "Immediate danger and emergency response",
    "Traffic enforcement versus road-infrastructure responsibility",
    "Municipal, state PWD, NHAI or campus road ownership",
    "Safe location description and non-identifying evidence",
    "Acknowledgement, follow-up and escalation"
  ],
  "steps": [
    "If someone is in immediate danger or injured, move to a safe place and contact emergency services; do not enter traffic to collect evidence.",
    "Identify whether the location is a national highway, state road, municipal street or campus road; the responsible authority depends on road ownership.",
    "Describe the hazard using a nearby public landmark or road segment without publishing a student's regular travel pattern or personal location.",
    "Capture evidence only from a safe public place and never confront drivers, block traffic or attempt repairs.",
    "Report through the responsible road-owning agency or traffic police's official channel and keep the complaint acknowledgement for follow-up."
  ],
  "checklist": [
    "Immediate danger assessed; emergency service contacted if needed",
    "Road owner or responsible traffic authority identified",
    "Hazard category and public location description prepared",
    "Evidence captured only from a safe position",
    "Complaint acknowledgement and follow-up route recorded"
  ],
  "authorities": [
    {
      "name": "Emergency Response Support System — 112",
      "role": "Emergency assistance for immediate danger or injury",
      "url": "https://112.gov.in/"
    },
    {
      "name": "Ministry of Road Transport and Highways",
      "role": "National road safety and highway authority information",
      "url": "https://morth.nic.in/"
    },
    {
      "name": "National Highways Authority of India",
      "role": "National highway ownership and complaint information",
      "url": "https://nhai.gov.in/"
    }
  ],
  "warning": "Never step into traffic, confront a driver or attempt to repair road equipment. Do not post identifiable student travel routines, vehicle registration details or private contact information in public reports.",
  "follow": "If the first department does not own the road, ask it to identify the correct road-owning authority and retain the referral acknowledgement. For immediate danger use emergency services, not a routine complaint form."
};export default function StudentRoadSafetyHazardReportingPage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[status,setStatus]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4553</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the current jurisdiction and official instructions before taking action.</p></header><section className="card"><h2>Official help and authority links</h2><label htmlFor="authority-search">Search official authorities</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search service or authority"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No source matches. Start from the official state/UT department or responsible authority's website.</p>}</section><section className="card"><h2>Safety-first workflow</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {Math.min(GUIDE.topics.length,5)} checks complete.</p></section><section className="card"><h2>Private report follow-up</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="preparing">Preparing safe report</option><option value="submitted">Report submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder (do not include identity details or routine travel patterns)</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record only a general next step"/><p role="status">Status: {status.replace('-', ' ')}. This page does not send a report or store personal location data.</p></section><section className="card"><h2>Safety, neutrality and privacy</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline support if the online route is unavailable. Public reporting should describe the hazard, not expose students or other private individuals.</p></section></main>}