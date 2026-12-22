import{useMemo,useState}from'react';const GUIDE={
  "n": 4555,
  "slug": "aadhaar-update-appointment-document-checklist",
  "component": "StudentAadhaarUpdateAppointmentPage",
  "route": "/student-support/aadhaar-update-appointment",
  "title": "Student Aadhaar Update Appointment and Document Checklist",
  "subtitle": "Prepare for an official Aadhaar demographic or biometric update, appointment and status check without entering an Aadhaar number or OTP into this page.",
  "topics": [
    "Demographic updates such as name, address or date of birth",
    "Biometric updates and required enrolment-centre visit",
    "Current UIDAI document list and accepted proof categories",
    "Appointment availability and centre accessibility",
    "Update acknowledgement, status check and rejection correction"
  ],
  "steps": [
    "Identify the exact update category and read UIDAI's current document list and process before booking.",
    "Use the official UIDAI appointment service or locate an authorised Aadhaar Seva Kendra/enrolment centre; verify centre details before travelling.",
    "Bring only the original supporting documents required for the selected update category and ask for an accessible service arrangement if needed.",
    "Complete biometric or demographic capture only at an authorised centre and collect the acknowledgement slip; do not share the enrolment ID publicly.",
    "Track the update through UIDAI's official status service and follow its published correction or grievance process if the request is rejected."
  ],
  "checklist": [
    "Update category selected",
    "Current UIDAI document list reviewed",
    "Authorised centre and appointment verified",
    "Original supporting document(s) prepared",
    "Acknowledgement slip retained privately"
  ],
  "authorities": [
    {
      "name": "UIDAI",
      "role": "Official Aadhaar update rules, documents, fees and service information",
      "url": "https://uidai.gov.in/"
    },
    {
      "name": "UIDAI Appointment Booking",
      "role": "Official appointment service for participating Aadhaar Seva Kendras",
      "url": "https://appointments.uidai.gov.in/"
    },
    {
      "name": "UIDAI myAadhaar",
      "role": "Official online services and update status access",
      "url": "https://myaadhaar.uidai.gov.in/"
    }
  ],
  "warning": "Update eligibility, accepted documents, fees and online/offline availability depend on UIDAI's current rules and the update category. No Aadhaar number, VID, OTP, biometric or document scan is collected by this page.",
  "follow": "For a rejected update, read the exact reason on the official UIDAI status service and follow the published correction or grievance route. Never share an OTP with an agent or pay anyone claiming to guarantee an update."
};export default function StudentAadhaarUpdateAppointmentPage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4555</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the latest UIDAI, bank or scheme instructions before acting.</p></header><section className="card"><h2>Official service links</h2><label htmlFor="source-search">Search official authorities</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search service or authority"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official portal</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the official service provider's website and confirm the responsible helpdesk.</p>}</section><section className="card"><h2>Understand the process</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Readiness checklist</h2>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {GUIDE.checklist.length} checks complete.</p></section><section className="card"><h2>Private follow-up marker</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking official rules</option><option value="appointment">Appointment or bank contact planned</option><option value="submitted">Request submitted</option><option value="waiting">Waiting for status</option><option value="correction">Correction or escalation needed</option></select><label htmlFor="note">Non-sensitive reminder only</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Do not enter account, Aadhaar or OTP details"/><p role="status">Status: {stage.replace('-', ' ')}. This tracker is session-only and does not access your bank or Aadhaar records.</p></section><section className="card"><h2>Privacy and escalation safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline assistance if needed. Share required documents only with the verified bank, UIDAI or scheme authority.</p></section></main>}