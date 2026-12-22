import{useMemo,useState}from'react';const GUIDE={
  "n": 4552,
  "slug": "bus-stop-last-mile-accessibility-reporting",
  "component": "StudentBusStopAccessibilityReportPage",
  "route": "/student-support/bus-stop-accessibility-reporting",
  "title": "Student Bus Stop and Last-Mile Accessibility Reporting Tool",
  "subtitle": "Document broken footpaths, inaccessible stops, unsafe crossings and last-mile barriers, then route the report to the transport, road, municipal or campus authority.",
  "topics": [
    "Bus stop access, boarding and kerb height",
    "Footpath continuity, tactile paving and crossing safety",
    "Lighting, shelter, signage and seating",
    "Transport agency versus municipal or road-owning authority",
    "Privacy-safe location description and acknowledgement tracking"
  ],
  "steps": [
    "If the location is immediately unsafe, move to a safe place and contact emergency services where necessary.",
    "Identify the service owner: city bus operator, state transport undertaking, municipal body, road authority or campus administration.",
    "Describe the barrier using a public stop name, route number or nearby landmark; do not publish a student's daily travel pattern.",
    "Capture a photograph only from a safe public place and avoid identifiable faces, vehicle registration details or private conversations.",
    "Submit the report through the responsible authority's official complaint channel and retain the acknowledgement for follow-up."
  ],
  "checklist": [
    "Public stop name or route reference identified",
    "Barrier type selected",
    "Responsible transport or road authority identified",
    "Evidence captured safely without exposing people",
    "Complaint acknowledgement and follow-up route recorded"
  ],
  "authorities": [
    {
      "name": "Sugamya Bharat Abhiyan",
      "role": "Accessibility initiative and public accessibility information",
      "url": "https://sugamyabharat.gov.in/"
    },
    {
      "name": "Ministry of Housing and Urban Affairs",
      "role": "Urban transport and municipal governance information",
      "url": "https://mohua.gov.in/"
    },
    {
      "name": "Ministry of Road Transport and Highways",
      "role": "Road safety and national road policy information",
      "url": "https://morth.nic.in/"
    }
  ],
  "warning": "Do not stand in traffic, enter a bus lane or confront an operator to gather evidence. Avoid publishing personal travel routines, live location or identifiable images of students.",
  "follow": "If the receiving office does not own the stop or footpath, ask it to identify the responsible agency and preserve the referral acknowledgement. Use an emergency channel for immediate danger rather than waiting for routine complaint processing."
};export default function StudentBusStopAccessibilityReportPage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4552</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Authority ownership varies by location; verify the responsible local office.</p></header><section className="card"><h2>Find the responsible public authority</h2><label htmlFor="authority-search">Search official links</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Identify the local service owner through the relevant state or municipal government directory.</p>}</section><section className="card"><h2>Report safely</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Safe reporting checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {Math.min(5,GUIDE.topics.length)} checks complete.</p></section><section className="card"><h2>Private acknowledgement tracker</h2><label htmlFor="stage">Report status</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying service owner</option><option value="preparing">Preparing safe report</option><option value="submitted">Submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record only a general next step"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a complaint.</p></section><section className="card"><h2>Safety and privacy safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline reporting where needed. Never publish private student information, passwords or sensitive images.</p></section></main>}