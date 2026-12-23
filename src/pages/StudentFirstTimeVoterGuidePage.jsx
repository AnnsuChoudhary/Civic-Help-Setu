import{useMemo,useState}from'react';const GUIDE={
  "n": 4554,
  "slug": "first-time-voter-registration-electoral-literacy",
  "component": "StudentFirstTimeVoterGuidePage",
  "route": "/student-support/first-time-voter-guide",
  "title": "Student Voter Registration and Electoral Literacy Guide for First-Time Voters",
  "subtitle": "Understand neutral Election Commission guidance on voter eligibility, first-time registration, electoral-roll correction and students temporarily living away from their home constituency.",
  "topics": [
    "Eligibility and ordinary residence under current election rules",
    "New voter registration and electoral-roll search",
    "Correction of entries and address shifting",
    "Students living away from their enrolled constituency",
    "Acknowledgement, application status and Electoral Registration Officer route"
  ],
  "steps": [
    "Read the Election Commission's current eligibility guidance and identify the constituency where you are ordinarily resident; temporary study accommodation does not automatically settle the legal question.",
    "Search the electoral roll through the official Voters' Service Portal before starting a new registration.",
    "Use the official form and instructions for new registration, correction or shifting as appropriate; do not submit duplicate applications without checking status.",
    "For a student living away from home, consult the ECI guidance or Electoral Registration Officer about ordinary residence and supporting documents before changing the enrolled address.",
    "Keep the application reference private and track its status through the official portal or the designated election office."
  ],
  "checklist": [
    "Current electoral-roll entry checked",
    "Ordinary-residence question reviewed using ECI guidance",
    "Correct registration/correction form identified",
    "Official document instructions checked",
    "Application acknowledgement and status route saved"
  ],
  "authorities": [
    {
      "name": "Voters' Service Portal",
      "role": "Official voter registration, correction, electoral-roll search and application status",
      "url": "https://voters.eci.gov.in/"
    },
    {
      "name": "Election Commission of India",
      "role": "Election law, voter education and official instructions",
      "url": "https://eci.gov.in/"
    },
    {
      "name": "National Voters' Services / Voter Helpline",
      "role": "Official voter services and support information",
      "url": "https://www.eci.gov.in/voter-education"
    }
  ],
  "warning": "This guide is politically neutral and does not recommend a candidate, party or voting choice. Eligibility and ordinary residence are determined under applicable election law; no registration approval or deadline is promised.",
  "follow": "If an application is rejected or remains pending, contact the Electoral Registration Officer using the official constituency contact details and follow the published appeal route. Do not post EPIC numbers, identity documents or a student's routine publicly."
};export default function StudentFirstTimeVoterGuidePage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[status,setStatus]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4554</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Verify the current jurisdiction and official instructions before taking action.</p></header><section className="card"><h2>Official help and authority links</h2><label htmlFor="authority-search">Search official authorities</label><input id="authority-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search service or authority"/><p aria-live="polite">{sources.length} official source(s) match.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No source matches. Start from the official state/UT department or responsible authority's website.</p>}</section><section className="card"><h2>Safety-first workflow</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Preparation checklist</h2>{GUIDE.topics.slice(0,5).map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {Math.min(GUIDE.topics.length,5)} checks complete.</p></section><section className="card"><h2>Private report follow-up</h2><label htmlFor="status">Current stage</label><select id="status" className="input-field" value={status} onChange={e=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="identifying">Identifying authority</option><option value="preparing">Preparing safe report</option><option value="submitted">Report submitted</option><option value="acknowledged">Acknowledgement received</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive reminder (do not include identity details or routine travel patterns)</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record only a general next step"/><p role="status">Status: {status.replace('-', ' ')}. This page does not send a report or store personal location data.</p></section><section className="card"><h2>Safety, neutrality and privacy</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use accessible or offline support if the online route is unavailable. Public reporting should describe the hazard, not expose students or other private individuals.</p></section></main>}