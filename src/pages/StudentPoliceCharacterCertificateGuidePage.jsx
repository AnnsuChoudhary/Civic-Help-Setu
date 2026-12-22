import{useMemo,useState}from'react';const GUIDE={
  "n": 4562,
  "slug": "police-verification-character-certificate",
  "component": "StudentPoliceCharacterCertificateGuidePage",
  "route": "/student-support/police-character-certificate",
  "title": "Student Police Verification and Character Certificate Service Guide",
  "subtitle": "Understand the difference between police verification, a police character certificate and an institution-issued conduct certificate, then locate the correct jurisdiction-specific process.",
  "topics": [
    "Police verification linked to a passport or other application",
    "Police-issued character certificate where a state service offers it",
    "Institution-issued conduct or character certificate",
    "State/UT jurisdiction, local police station and official application route",
    "Acknowledgement, status check and correction or appeal route"
  ],
  "steps": [
    "Confirm exactly which certificate the requesting institution or employer requires; ask whether an institution-issued conduct certificate is sufficient.",
    "Identify whether the request is for passport police verification, a separate police certificate or an institution-issued document.",
    "Open the relevant state/UT police website or official Digital Police portal and confirm that the service is offered in your jurisdiction.",
    "Read the current document, fee and appointment instructions from the responsible police authority; do not infer a universal checklist.",
    "Track the acknowledgement through the official portal and use the published grievance or senior-officer route for an unexplained delay or correction."
  ],
  "checklist": [
    "Written requirement from the requesting institution",
    "Correct certificate type identified",
    "State/UT police service page verified",
    "Current document and fee instructions checked",
    "Acknowledgement and official status route saved"
  ],
  "authorities": [
    {
      "name": "Digital Police Portal",
      "role": "Central entry point for police services and state police links",
      "url": "https://digitalpolice.gov.in/"
    },
    {
      "name": "Ministry of Home Affairs",
      "role": "Central police and public safety policy information",
      "url": "https://www.mha.gov.in/"
    },
    {
      "name": "Passport Seva",
      "role": "Official passport-related police verification information",
      "url": "https://www.passportindia.gov.in/"
    }
  ],
  "warning": "A police verification, police-issued character certificate and college conduct certificate are different documents. Availability, eligibility, fees and timelines depend on the state/UT and the purpose; no criminal-history inference or outcome is made by this guide.",
  "follow": "Use the official state police helpdesk or grievance route for corrections and delays. Do not share criminal-history details, identity numbers or police documents in public comments, and do not pay an unofficial agent."
};export default function StudentPoliceCharacterCertificateGuidePage(){const[q,setQ]=useState(''),[checks,setChecks]=useState([]),[stage,setStage]=useState('not-started'),[memo,setMemo]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecks(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4562</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Confirm the current state/UT process and the exact certificate requested.</p></header><section className="card"><h2>Find the responsible authority</h2><label htmlFor="authority-search">Search official sources</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the relevant state/UT department or district authority's official website.</p>}</section><section className="card"><h2>Understand the route</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2><p>Use this locally; do not enter case details, names or identity numbers.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checks.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checks.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private follow-up marker</h2><label htmlFor="stage">Progress</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="preparing">Preparing information</option><option value="contacted">Authority contacted</option><option value="follow-up">Follow-up required</option></select><label htmlFor="memo">Non-sensitive reminder</label><textarea id="memo" className="input-field" rows="3" value={memo} onChange={e=>setMemo(e.target.value)} placeholder="Write only a general next step"/><p role="status">Progress: {stage.replace('-', ' ')}. Notes remain in this page session and are not submitted.</p></section><section className="card"><h2>Safeguards and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline support where needed. Share supporting documents only with the competent authority through its verified channel.</p></section></main>}