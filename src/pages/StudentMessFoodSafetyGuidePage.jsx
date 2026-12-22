import{useMemo,useState}from'react';const GUIDE={
  "n": 4549,
  "slug": "mess-food-safety-hygiene-complaint",
  "component": "StudentMessFoodSafetyGuidePage",
  "route": "/student-support/mess-food-safety-complaints",
  "title": "Student Mess Food Safety and Hygiene Complaint Route",
  "subtitle": "Use emergency-first guidance for suspected unsafe food, identify the responsible campus or food-safety authority, and prepare a privacy-safe report.",
  "topics": [
    "Immediate illness or serious reaction and emergency assistance",
    "Food quality, storage, hygiene and pest concerns",
    "Campus mess management versus licensed food business responsibility",
    "Safe evidence and receipt/meal details",
    "Food Safety Officer and official FSSAI complaint routes"
  ],
  "steps": [
    "If someone has a severe or rapidly worsening reaction, seek urgent medical help immediately; do not wait for a complaint portal response.",
    "Avoid consuming or handling the suspected food further. Preserve packaging or a receipt only if it is safe and practical.",
    "Identify whether the mess is directly operated by the institution or by an external food business; the responsible authority may differ.",
    "Record the date, meal service, general food description and public mess location without posting student names, diagnoses or private photographs.",
    "Report campus management concerns to the institution and food-business licensing or hygiene concerns through the relevant state Food Safety Officer/FSSAI channel; retain the acknowledgement."
  ],
  "checklist": [
    "Urgent health concern addressed before complaint filing",
    "Meal date and service period recorded",
    "Mess operator and licence details checked where available",
    "Safe receipt or packaging evidence retained privately",
    "Campus and/or official food-safety complaint acknowledgement saved"
  ],
  "authorities": [
    {
      "name": "Food Safety and Standards Authority of India",
      "role": "National food-safety regulator, consumer information and complaint guidance",
      "url": "https://www.fssai.gov.in/"
    },
    {
      "name": "FoSCoS",
      "role": "Official food-business licensing and registration information",
      "url": "https://foscos.fssai.gov.in/"
    },
    {
      "name": "National Consumer Helpline",
      "role": "Consumer grievance guidance for eligible food-service complaints",
      "url": "https://consumerhelpline.gov.in/"
    }
  ],
  "warning": "Do not consume suspected unsafe food or confront mess staff. Serious illness or an emergency needs prompt medical assistance, not an online report. Do not publish medical details or identifiable student information.",
  "follow": "Keep the campus complaint and food-safety complaint references distinct. If the mess is institution-operated, follow the institution's food-safety and grievance process; for a licensed food business, use the competent state food-safety authority's published route."
};export default function StudentMessFoodSafetyGuidePage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4549</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the local service owner and current complaint process.</p></header><section className="card"><h2>Official authority links</h2><label htmlFor="authority-search">Search official sources</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start with the institution's facilities office or the relevant local authority website.</p>}</section><section className="card"><h2>Issue classification and safe steps</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Safe reporting checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {Math.min(5,GUIDE.topics.length)} checks complete.</p></section><section className="card"><h2>Private complaint follow-up</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="urgent">Urgent issue referred</option><option value="identifying">Identifying service owner</option><option value="submitted">Complaint submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Do not include names, diagnoses or private details"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not submit a complaint.</p></section><section className="card"><h2>Safety, privacy and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible offline reporting if needed. Public reports should describe the facility issue, not identify students or staff.</p></section></main>}