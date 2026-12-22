import{useMemo,useState}from'react';const GUIDE={
  "n": 4547,
  "slug": "government-hostel-admission-waiting-list",
  "component": "StudentGovernmentHostelAdmissionGuidePage",
  "route": "/student-support/government-hostel-admission",
  "title": "Student Government Hostel Admission and Waiting-List Process Guide",
  "subtitle": "Understand government hostel eligibility, published priority criteria, application documents, waiting-list follow-up, rejection reasons and official grievance routes without assuming live seat availability.",
  "topics": [
    "State/UT and department-specific hostel schemes",
    "Published eligibility and priority categories",
    "Application documents, deadlines and acknowledgement",
    "Waiting-list publication and status follow-up",
    "Rejection reasons, accessibility arrangements and appeal route"
  ],
  "steps": [
    "Identify the department that operates the hostel: state social welfare, tribal welfare, minority welfare, education department or a public university.",
    "Read the current admission notification for the exact hostel, academic year, eligibility, priority criteria, documents, fees and application dates.",
    "Submit an application only through the official portal or authorised office named in the notification and keep the acknowledgement private.",
    "Check waiting-list updates using the official notice or application status route; do not infer a seat from an old list or unofficial social-media post.",
    "If rejected or omitted, request the written reason and follow the grievance or appeal route published by the responsible department."
  ],
  "checklist": [
    "Hostel operator and scheme identified",
    "Current academic-year admission notification verified",
    "Eligibility and priority criteria reviewed",
    "Required documents and accessibility needs checked",
    "Application acknowledgement and waiting-list route saved"
  ],
  "authorities": [
    {
      "name": "National Government Services Portal",
      "role": "Find state/UT social welfare and hostel service portals",
      "url": "https://services.india.gov.in/"
    },
    {
      "name": "Ministry of Social Justice and Empowerment",
      "role": "Central social welfare programme and department information",
      "url": "https://socialjustice.gov.in/"
    },
    {
      "name": "Ministry of Tribal Affairs",
      "role": "Central tribal welfare scheme information and official links",
      "url": "https://tribal.nic.in/"
    }
  ],
  "warning": "Hostel eligibility, priority, fees, vacancies and waiting-list rules vary by state/UT, department, institution and academic year. This guide does not show live seat availability or guarantee admission.",
  "follow": "Use only the latest notification issued by the hostel-owning department. For a missing acknowledgement, wait-list discrepancy or rejection, contact the named nodal officer and retain the written response before escalating."
};export default function StudentGovernmentHostelAdmissionGuidePage(){const[q,setQ]=useState(''),[checked,setChecked]=useState([]),[stage,setStage]=useState('not-started'),[memo,setMemo]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecked(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4547</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Check the current academic-year notification, operator and jurisdiction.</p></header><section className="card"><h2>Find the relevant public authority</h2><label htmlFor="authority-search">Search official starting points</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the hostel operator's official department or institution website.</p>}</section><section className="card"><h2>Understand the process</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Application and evidence checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} items checked.</p></section><section className="card"><h2>Private follow-up tracker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking current rules</option><option value="preparing">Preparing documents</option><option value="submitted">Application or complaint submitted</option><option value="waiting">Waiting for response</option><option value="appeal">Appeal or escalation needed</option></select><label htmlFor="memo">Non-sensitive reminder</label><textarea id="memo" className="input-field" rows="3" value={memo} onChange={e=>setMemo(e.target.value)} placeholder="Record only a general next step"/><p role="status">Stage: {stage.replace('-', ' ')}. This tracker stays in the current page session and does not submit an application.</p></section><section className="card"><h2>Limitations and grievance route</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not post application numbers, identity documents or other residents' private information publicly. Ask for accessible application support through the responsible office.</p></section></main>}