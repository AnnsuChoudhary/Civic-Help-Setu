import { useMemo, useState } from 'react';

const STEPS = [
  'If in immediate danger, move toward a staffed or populated area if safe. In India, call 112 for an emergency; do not delay urgent help to complete a form.',
  'Use the official operator or authority channel for the transport mode involved. For railway travel, consult the official Rail Madad channel; for other modes, confirm the responsible state or city authority.',
  'If safe, note the date, route or service, vehicle or coach identifier and a factual description. Preserve evidence privately; do not post it publicly.',
  "Keep the official acknowledgement reference and use the authority's published follow-up route. Ask about confidentiality before sharing sensitive details."
];
const DOCUMENTS = ['Date, approximate location and transport mode','Route, service or vehicle identifier if safely available','Factual incident summary','Evidence stored privately and shared only through an official channel','Official complaint acknowledgement for follow-up'];
const SOURCES = [['Emergency Response Support System (112)','https://112.gov.in/'],['Indian Railways Rail Madad','https://railmadad.indianrailways.gov.in/'],['Ministry of Road Transport and Highways','https://morth.nic.in/']];

export default function StudentTransportSafetyGuidePage() {
  const [query,setQuery]=useState('');
  const [checked,setChecked]=useState([]);
  const filtered=useMemo(()=>STEPS.filter(step=>step.toLowerCase().includes(query.trim().toLowerCase())),[query]);
  const toggle=item=>setChecked(current=>current.includes(item)?current.filter(value=>value!==item):[...current,item]);
  return <main className="container section" aria-labelledby="transport-safety-title">
    <header><p className="page-header-badge">Student safety guide</p><h1 id="transport-safety-title" className="page-header-title">Student Public Transport Safety Complaint and Harassment Reporting Guide</h1><p className="page-header-subtitle">Emergency-first information for immediate safety, official reporting routes and private evidence preparation. This page never submits a complaint or publishes a complainant's identity.</p></header>
    <aside className="card" role="alert" aria-labelledby="emergency-title"><h2 id="emergency-title">Immediate danger?</h2><p>Move toward a staffed, well-lit or populated area if safe to do so. In India, call <a href="https://112.gov.in/" target="_blank" rel="noopener noreferrer">112 emergency response</a>. Do not delay urgent help to complete a form.</p></aside>
    <section className="card"><h2>Find reporting guidance</h2><label htmlFor="transport-search">Search this guide</label><input id="transport-search" className="input-field" type="search" value={query} onChange={event=>setQuery(event.target.value)}/><ol>{filtered.map((step,index)=><li key={index}>{step}</li>)}</ol>{filtered.length===0&&<p role="status">No matching guidance. Try another term.</p>}</section>
    <section className="card"><h2>Private evidence checklist</h2><p aria-live="polite">{checked.length} of {DOCUMENTS.length} items prepared. This checklist stays in the current page session.</p><ul>{DOCUMENTS.map(item=><li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/> {item}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section>
    <section className="card"><h2>Official reporting starting points</h2><ul>{SOURCES.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Use the authority for the specific transport mode. Confirm current routes and availability on its official website.</p></section>
    <aside className="card" role="note"><h2>Privacy and follow-up</h2><p>Do not confront a suspected offender if it may increase risk. No complaint is sent by this guide, and complainant identity must not be posted publicly.</p></aside>
  </main>;
}
