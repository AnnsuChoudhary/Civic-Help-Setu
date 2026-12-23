import {useMemo,useState} from 'react';
const GUIDE={
  "n": 4563,
  "slug": "passport-application-police-verification-readiness",
  "component": "StudentPassportReadinessGuidePage",
  "route": "/student-support/passport-readiness",
  "title": "Student Passport Application and Police Verification Readiness Guide",
  "subtitle": "Prepare for an official passport application, appointment and police-verification step, including address mismatches, rescheduling and status follow-up.",
  "topics": [
    "Fresh, re-issue and personal-detail correction routes",
    "Proof-of-address and identity documents as listed by Passport Seva",
    "Appointment confirmation and rescheduling",
    "Police verification address and contact readiness",
    "Application status, objection and official helpdesk escalation"
  ],
  "steps": [
    "Choose the correct fresh passport or re-issue service on the official Passport Seva portal and read the current document advisor.",
    "Check the current checklist for your applicant category and the details entered in the form; requirements can differ by case.",
    "Book or reschedule an appointment only through the official portal and keep the acknowledgement and appointment details private.",
    "Ensure the address and contact information in the application can be verified; follow the official instructions if you have recently moved or the address differs from supporting records.",
    "Track the application on the official portal and respond to any document or police-verification request using the published process."
  ],
  "checklist": [
    "Correct service type selected",
    "Current official document advisor reviewed",
    "Application details checked against supporting records",
    "Appointment acknowledgement stored privately",
    "Address and police-verification instructions reviewed"
  ],
  "authorities": [
    {
      "name": "Passport Seva",
      "role": "Official passport application, appointment, document advisor and status portal",
      "url": "https://www.passportindia.gov.in/"
    },
    {
      "name": "Ministry of External Affairs",
      "role": "Passport policy and consular authority information",
      "url": "https://www.mea.gov.in/"
    },
    {
      "name": "Digital Police Portal",
      "role": "Official police service discovery and state police links",
      "url": "https://digitalpolice.gov.in/"
    }
  ],
  "warning": "Passport documents, fees, verification requirements and timelines depend on applicant category and the current Passport Seva rules. This guide does not determine eligibility or guarantee passport issuance. Never enter a passport number, OTP or criminal-history information here.",
  "follow": "For a delay, objection or address mismatch, use the Passport Seva status and grievance routes and retain the acknowledgement. Do not pay an intermediary claiming to guarantee police verification or faster issuance."
};
export default function StudentPassportReadinessGuidePage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4563</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Check the destination and current government instructions before sending documents or booking an appointment.</p></header><section className="card"><h2>Official portals and authorities</h2><label htmlFor="source-search">Search official source</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority"/><p aria-live="polite">{sources.length} official source(s) found.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No source matches. Start from the relevant ministry or receiving authority's official website.</p>}</section><section className="card"><h2>Route and preparation</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Readiness checklist</h2><p>Use this checklist locally; do not attach identity scans to this page.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {GUIDE.checklist.length} items checked.</p></section><section className="card"><h2>Private status reminder</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking requirements</option><option value="preparing">Preparing documents</option><option value="submitted">Submitted</option><option value="waiting">Waiting for verification</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive next step</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record a reminder without personal identifiers"/><p role="status">Status: {stage.replace('-', ' ')}. This page does not store your note on a server or submit an application.</p></section><section className="card"><h2>Important safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use the official helpdesk or an authorised offline service counter if online access is unavailable. Verify any agent's authorisation independently.</p></section></main>}