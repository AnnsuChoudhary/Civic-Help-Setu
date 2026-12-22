import {useMemo,useState} from 'react';
const GUIDE={
  "n": 4564,
  "slug": "overseas-document-attestation-apostille",
  "component": "StudentOverseasAttestationGuidePage",
  "route": "/student-support/overseas-document-attestation",
  "title": "Student Overseas Study Document Attestation and Apostille Route Guide",
  "subtitle": "Understand the difference between apostille, consular attestation, translation and issuing-authority verification before sending education documents abroad.",
  "topics": [
    "Destination-country acceptance requirements",
    "Apostille versus consular/legalisation route",
    "Issuing authority and prior state/MEA authentication, where applicable",
    "Certified translation and document format requirements",
    "University or employer verification and secure return delivery"
  ],
  "steps": [
    "Ask the destination university, employer or authority which documents need authentication and whether it accepts an apostille or requires another route.",
    "Identify the document's issuing authority and check whether the document type is eligible for the published e-Sanad or MEA process.",
    "Confirm whether state-level authentication or another prior verification is required for your document category and issuing state.",
    "Use only the current official MEA/e-Sanad instructions or the destination country's competent authority; confirm translation, copy and original-document rules before dispatch.",
    "Keep the application acknowledgement and courier receipt, and follow the published correction or status route if the record is rejected."
  ],
  "checklist": [
    "Destination country and receiving institution's written requirement",
    "Original degree, transcript or other requested document",
    "Issuing institution and state of issue",
    "Translation and copy requirements confirmed",
    "Official authentication acknowledgement and secure courier record"
  ],
  "authorities": [
    {
      "name": "Ministry of External Affairs — Apostille and Attestation",
      "role": "Central government guidance for document apostille and attestation",
      "url": "https://www.mea.gov.in/apostille.htm"
    },
    {
      "name": "e-Sanad",
      "role": "Online document verification and attestation service information",
      "url": "https://esanad.nic.in/"
    },
    {
      "name": "MEA Consular Services",
      "role": "Official consular service and jurisdiction information",
      "url": "https://www.mea.gov.in/"
    }
  ],
  "warning": "Apostille is not interchangeable with every consular attestation route. The correct process depends on the destination country, document type, issuing authority and receiving institution. No universal document list, fee or processing time is promised.",
  "follow": "If the destination authority rejects the document, request the exact reason and required legalisation format in writing before paying for another service. Do not send originals to an agent whose authorisation cannot be verified."
};
export default function StudentOverseasAttestationGuidePage(){const[q,setQ]=useState(''),[done,setDone]=useState([]),[stage,setStage]=useState('not-started'),[note,setNote]=useState('');const sources=useMemo(()=>GUIDE.authorities.filter(a=>`${a.name} ${a.role}`.toLowerCase().includes(q.trim().toLowerCase())),[q]);const toggle=v=>setDone(old=>old.includes(v)?old.filter(x=>x!==v):[...old,v]);return <main className="container section" aria-labelledby="guide-title"><header className="page-header"><p className="page-header-badge">Student public-service guide · Issue #4564</p><h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1><p className="page-header-subtitle">{GUIDE.subtitle}</p><p role="note">Official source review: 22 December 2026. Check the destination and current government instructions before sending documents or booking an appointment.</p></header><section className="card"><h2>Official portals and authorities</h2><label htmlFor="source-search">Search official source</label><input id="source-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search authority"/><p aria-live="polite">{sources.length} official source(s) found.</p><div className="card-grid">{sources.map(a=><article className="card" key={a.name}><h3>{a.name}</h3><p>{a.role}</p><a href={a.url} target="_blank" rel="noopener noreferrer">Open official website</a></article>)}</div>{!sources.length&&<p role="status">No source matches. Start from the relevant ministry or receiving authority's official website.</p>}</section><section className="card"><h2>Route and preparation</h2><ul>{GUIDE.topics.map(t=><li key={t}>{t}</li>)}</ul><ol>{GUIDE.steps.map(t=><li key={t}>{t}</li>)}</ol></section><section className="card"><h2>Readiness checklist</h2><p>Use this checklist locally; do not attach identity scans to this page.</p>{GUIDE.checklist.map(t=><label className="checkbox-row" key={t}><input type="checkbox" checked={done.includes(t)} onChange={()=>toggle(t)}/><span>{t}</span></label>)}<p aria-live="polite">{done.length} of {GUIDE.checklist.length} items checked.</p></section><section className="card"><h2>Private status reminder</h2><label htmlFor="stage">Current stage</label><select id="stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="not-started">Not started</option><option value="checking">Checking requirements</option><option value="preparing">Preparing documents</option><option value="submitted">Submitted</option><option value="waiting">Waiting for verification</option><option value="follow-up">Follow-up required</option></select><label htmlFor="note">Non-sensitive next step</label><textarea id="note" className="input-field" rows="3" value={note} onChange={e=>setNote(e.target.value)} placeholder="Record a reminder without personal identifiers"/><p role="status">Status: {stage.replace('-', ' ')}. This page does not store your note on a server or submit an application.</p></section><section className="card"><h2>Important safeguards</h2><p>{GUIDE.warning}</p><p>{GUIDE.follow}</p><p>Use the official helpdesk or an authorised offline service counter if online access is unavailable. Verify any agent's authorisation independently.</p></section></main>}