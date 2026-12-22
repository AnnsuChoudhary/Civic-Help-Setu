import{useMemo,useState}from'react';const GUIDE={
  "n": 4548,
  "slug": "hostel-deposit-refund-mess-billing-complaint",
  "component": "StudentHostelDepositBillingGuidePage",
  "route": "/student-support/hostel-deposit-mess-billing",
  "title": "Student Hostel Deposit Refund and Mess Billing Complaint Guide",
  "subtitle": "Prepare a fair, evidence-based request for itemised hostel or mess charges, unexplained deductions and deposit refunds while distinguishing public hostel rules from private contracts.",
  "topics": [
    "Hostel allotment terms and deposit receipt",
    "Itemised mess bills, attendance and published rates",
    "Inventory/room-condition record and deduction evidence",
    "Public institution rules versus private hostel/rental contract",
    "Written grievance, acknowledgement and consumer route"
  ],
  "steps": [
    "Identify whether the accommodation is operated by a government institution, university, private contractor or independent landlord; different rules and forums may apply.",
    "Read the signed allotment letter, hostel handbook, fee schedule and deposit receipt to identify authorised deductions and refund conditions.",
    "Request an itemised statement showing the charge period, rate, attendance or consumption basis and each deduction.",
    "Compare the statement with receipts, inventory records and the published rules; keep original evidence and redact other residents' personal information.",
    "Submit a written query to the hostel warden/accounts office and retain acknowledgement; escalate through the institution's grievance route or a suitable consumer/legal service where applicable."
  ],
  "checklist": [
    "Operator type and governing terms identified",
    "Deposit receipt and allotment terms available",
    "Itemised mess bill requested",
    "Deductions compared with published rules and inventory",
    "Written complaint acknowledgement saved"
  ],
  "authorities": [
    {
      "name": "UGC e-Samadhan",
      "role": "Higher-education grievance channel for matters within its scope",
      "url": "https://samadhaan.ugc.ac.in/"
    },
    {
      "name": "National Consumer Helpline",
      "role": "Consumer grievance information for eligible private hostel or service disputes",
      "url": "https://consumerhelpline.gov.in/"
    },
    {
      "name": "Department of Higher Education",
      "role": "Central higher-education policy and institutional information",
      "url": "https://www.education.gov.in/"
    }
  ],
  "warning": "Refund rights and deductions depend on the applicable allotment terms, institution rules, state law and whether the provider is public or private. This guide does not promise a refund or treat every private contract as a government service.",
  "follow": "Ask the operator to identify the exact rule or contract clause supporting each deduction. Keep receipts and correspondence, and use the institution, consumer or legal-aid route that matches the operator and dispute."
};export default function StudentHostelDepositBillingGuidePage(){const[q,setQ]=useState(''),[checked,setChecked]=useState([]),[stage,setStage]=useState('not-started'),[memo,setMemo]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecked(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4548</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Check the current academic-year notification, operator and jurisdiction.</p></header><section className="card"><h2>Find the relevant public authority</h2><label htmlFor="authority-search">Search official starting points</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the hostel operator's official department or institution website.</p>}</section><section className="card"><h2>Understand the process</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Application and evidence checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} items checked.</p></section><section className="card"><h2>Private follow-up tracker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking current rules</option><option value="preparing">Preparing documents</option><option value="submitted">Application or complaint submitted</option><option value="waiting">Waiting for response</option><option value="appeal">Appeal or escalation needed</option></select><label htmlFor="memo">Non-sensitive reminder</label><textarea id="memo" className="input-field" rows="3" value={memo} onChange={e=>setMemo(e.target.value)} placeholder="Record only a general next step"/><p role="status">Stage: {stage.replace('-', ' ')}. This tracker stays in the current page session and does not submit an application.</p></section><section className="card"><h2>Limitations and grievance route</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not post application numbers, identity documents or other residents' private information publicly. Ask for accessible application support through the responsible office.</p></section></main>}