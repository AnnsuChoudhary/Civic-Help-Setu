import{useMemo,useState}from'react';const GUIDE={
  "n": 4557,
  "slug": "public-service-application-fee-waiver-exemption",
  "component": "StudentServiceFeeExemptionGuidePage",
  "route": "/student-support/service-fee-exemptions",
  "title": "Student Public-Service Application Fee Waiver and Exemption Discovery",
  "subtitle": "Find out whether a public-service fee exemption or reduced charge exists for a specific student category, and verify evidence and dispute routes before payment.",
  "topics": [
    "Service-specific fee schedule and exemption rule",
    "Student, income, disability or other category criteria only where officially notified",
    "Evidence accepted by the service authority",
    "Receipt and payment status reconciliation",
    "Complaint route for an incorrect or disputed charge"
  ],
  "steps": [
    "Identify the exact public service and issuing department; a scholarship fee waiver does not automatically apply to a passport, certificate or examination fee.",
    "Search the current service notification, fee schedule and official scheme rules for an explicit exemption or reduced-fee clause.",
    "Check the eligible category, income ceiling, domicile, institution and validity conditions exactly as written in the current notice.",
    "Before paying, ask the service authority how to claim the exemption and what acknowledgement or supporting proof it issues.",
    "If a charge appears inconsistent with the published rule, keep the receipt and notice and raise a complaint through the authority's official helpdesk or grievance channel."
  ],
  "checklist": [
    "Exact service and fee schedule identified",
    "Current exemption clause found in an official notice",
    "Eligibility and validity conditions reviewed",
    "Required evidence and submission point confirmed",
    "Receipt and complaint acknowledgement stored privately"
  ],
  "authorities": [
    {
      "name": "National Scholarship Portal",
      "role": "Central and participating scholarship scheme notices; not a universal public-service fee waiver",
      "url": "https://scholarships.gov.in/"
    },
    {
      "name": "National Government Services Portal",
      "role": "Find the service-owning department and its official fee instructions",
      "url": "https://services.india.gov.in/"
    },
    {
      "name": "National Consumer Helpline",
      "role": "Consumer complaint guidance for eligible disputed service charges",
      "url": "https://consumerhelpline.gov.in/"
    }
  ],
  "warning": "There is no universal student exemption for public-service application fees. A waiver exists only when the service or scheme's current official rules explicitly provide it; no free service, eligibility or refund is assumed.",
  "follow": "Ask the service-owning authority to identify the rule and fee head in writing. If a payment dispute remains, retain the receipt and acknowledgement and follow the published grievance or consumer route appropriate to the service."
};export default function StudentServiceFeeExemptionGuidePage(){const[q,setQ]=useState(''),[checked,setChecked]=useState([]),[status,setStatus]=useState('not-started'),[reminder,setReminder]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setChecked(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4557</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Source review: 22 December 2026. Service rules and portals vary by state/UT and service; verify the current official notice.</p></header><section className="card"><h2>Official service starting points</h2><label htmlFor="source-search">Search authorities and portals</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search by department or service"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Find the service-owning department through the official state/central government directory.</p>}</section><section className="card"><h2>Understand the rules and next steps</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private status and follow-up</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking official rules</option><option value="preparing">Preparing evidence</option><option value="submitted">Submitted</option><option value="waiting">Waiting for response</option><option value="escalation">Escalation required</option></select><label htmlFor="reminder">Non-sensitive reminder</label><textarea id="reminder" className="input-field" rows="3" value={reminder} onChange={e=>setReminder(e.target.value)} placeholder="Record only the next general action"/><p role="status">Stage: {status.replace('-', ' ')}. This tracker is local to the current page session and does not submit a request.</p></section><section className="card"><h2>Safeguards and grievance route</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Do not share passwords, OTPs, full identity numbers or document scans in public forms. Use an authorised offline service counter if needed.</p></section></main>}