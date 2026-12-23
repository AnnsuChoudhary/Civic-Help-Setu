import { useMemo, useState } from 'react';
const GUIDE={
  "n": 4565,
  "slug": "foreign-credential-recognition-checklist",
  "component": "StudentForeignCredentialRecognitionPage",
  "route": "/student-support/foreign-credential-recognition",
  "title": "Student Foreign Credential Evaluation and Recognition Checklist",
  "subtitle": "Identify the Indian regulator, university or professional body that can assess an overseas qualification, and prepare a complete evidence trail for a written decision.",
  "topics": [
    "Academic equivalence versus professional licensing",
    "Competent authority for the qualification and intended purpose",
    "Institution recognition and accreditation at the time of study",
    "Transcripts, programme duration, mode and awarding-body evidence",
    "Written equivalence or recognition decision and appeal route"
  ],
  "steps": [
    "Define why recognition is needed: admission, employment, public recruitment, further study or regulated professional practice.",
    "Identify the competent Indian authority for that purpose; AIU equivalence, UGC regulation and professional licensing are not interchangeable.",
    "Verify the overseas institution and exact programme status for the period in which you studied using the relevant official authority.",
    "Prepare transcripts, degree certificate, programme duration, course details, delivery mode and translations only as requested by the competent authority.",
    "Ask for a written decision and the published correction, review or appeal route if the application is incomplete or refused."
  ],
  "checklist": [
    "Exact qualification, awarding institution and country",
    "Purpose for which recognition is requested",
    "Recognition/accreditation evidence for the relevant study period",
    "Degree, transcript and programme-duration records",
    "Authority's current application checklist and written acknowledgement"
  ],
  "authorities": [
    {
      "name": "Association of Indian Universities",
      "role": "Equivalence information and evaluation route for foreign qualifications",
      "url": "https://aiu.ac.in/"
    },
    {
      "name": "University Grants Commission",
      "role": "Indian higher-education regulatory information and recognised-institution resources",
      "url": "https://www.ugc.gov.in/"
    },
    {
      "name": "National Medical Commission",
      "role": "Professional regulation route for medical qualifications and practice",
      "url": "https://www.nmc.org.in/"
    }
  ],
  "warning": "There is no single recognition route for every overseas credential. Academic equivalence, admission eligibility, public-employment acceptance and professional licensing may be decided by different bodies; no recognition outcome is guaranteed.",
  "follow": "If an authority redirects you, request the reason and the correct competent authority in writing. Keep copies of submitted documents and acknowledgements, and use only the review or appeal process published by that authority."
};
export default function StudentForeignCredentialRecognitionPage(){
 const [query,setQuery]=useState(''),[checked,setChecked]=useState([]),[status,setStatus]=useState('not-started'),[notes,setNotes]=useState('');
 const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
 const toggle=item=>setChecked(old=>old.includes(item)?old.filter(v=>v!==item):[...old,item]);
 return <main className="container section" aria-labelledby="guide-title">
 <header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4565</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Source review: 22 December 2026. Verify the latest exam, regulator or authority notice before submitting documents.</p></header>
 <section className="card"><h2>Choose the competent authority</h2><label htmlFor="authority-search">Search official authorities</label><input id="authority-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search authority or responsibility"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Visit official website</a></article>)}</div>{!sources.length&&<p role="status">No match. Start from the issuing institution or regulator's official website and confirm the responsible office.</p>}</section>
 <section className="card"><h2>Key checks</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><h3>Step-by-step process</h3><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section>
 <section className="card"><h2>Document and evidence checklist</h2><p>Use this as a preparation aid only. Upload documents only through the competent authority's verified channel.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={checked.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{checked.length} of {GUIDE.checklist.length} checks complete.</p></section>
 <section className="card"><h2>Follow-up tracker</h2><label htmlFor="status">Current status</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking authority requirements</option><option value="preparing">Preparing documents</option><option value="submitted">Submitted to authority</option><option value="clarification">Clarification requested</option><option value="follow-up">Follow-up required</option></select><label htmlFor="notes">Private next-step reminder (no identity numbers or sensitive details)</label><textarea id="notes" className="input-field" rows="3" value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Record a non-sensitive follow-up action"/><p role="status">Status: {status.replace('-', ' ')}. Notes stay in this page session; no application is submitted.</p></section>
 <section className="card"><h2>Safeguards and escalation</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible communication formats and ask the authority how to provide any required supporting record securely. Never post full document scans publicly.</p></section>
 </main>;
}