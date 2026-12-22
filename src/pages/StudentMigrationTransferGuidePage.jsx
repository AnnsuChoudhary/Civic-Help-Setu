import {useMemo,useState} from 'react';

const GUIDE={"title":"Student University Migration and Inter-State Transfer Certificate Process Guide","intro":"Understand which authority issues a migration, transfer or eligibility certificate when changing institutions, boards or states. No single document is universally required.","steps":["Identify the institution you are leaving, the institution you are joining, the board or university affiliation and whether the move crosses a state or examining-board boundary.","A transfer certificate (TC) generally records departure from a school or institution. A migration certificate is typically associated with moving between boards or universities. An eligibility certificate may be separately required by the receiving university to assess admission eligibility. Confirm the exact definition in each authority's rules.","Ask the receiving institution for its written admission document list before requesting certificates. Do not apply for every certificate just because another institution requested one in a different case.","Check the issuing authority's current application channel, fee, signatures, no-dues conditions, timelines and correction route. These differ by board and university.","For name or course-detail mismatch, contact the authority that issued the incorrect record and the receiving institution. Ask which correction or clarification is accepted before submitting duplicate identity documents."],"docs":["Current admission / transfer instructions from receiving institution","Leaving institution and issuing board / university identified","Certificate type confirmed in writing","Official application and fee instructions","No-dues or verification proof only if required","Correction acknowledgement for conflicting course or name details"],"sources":[["University Grants Commission","https://www.ugc.gov.in/"],["CBSE official website","https://www.cbse.gov.in/"],["National Academic Depository","https://nad.gov.in/"],["DigiLocker","https://www.digilocker.gov.in/"]],"note":"Migration, transfer and eligibility certificates are not interchangeable in every jurisdiction. The receiving institution's current rules and the issuing board or university's process must be checked separately."};

export default function StudentMigrationTransferGuidePage(){const[q,setQ]=useState('');

const[checked,setChecked]=useState([]);

const [scenario,setScenario]=useState('');

const [certificate,setCertificate]=useState('');

const steps=useMemo(()=>GUIDE.steps.filter(x=>x.toLowerCase().includes(q.trim().toLowerCase())),[q]);

const toggle=item=>setChecked(v=>v.includes(item)?v.filter(x=>x!==item):[...v,item]);

return <main
  className="container section"
  aria-labelledby="student-guide-title">
<header>
<p
  className="page-header-badge">Student public-service guide</p>
<h1
  id="student-guide-title"
  className="page-header-title">{GUIDE.title}
</h1>
<p
  className="page-header-subtitle">{GUIDE.intro}
</p>
<p
  role="note">Confirm the named authority's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)}/><ol>{steps.map((x,i)=><li key={i}>{x}</li>)}</ol>{!steps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(x=><li key={x}><label><input type="checkbox" checked={checked.includes(x)} onChange={()=>toggle(x)}/> {x}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="migration-scenario-title"><h2 id="migration-scenario-title">Identify your transfer scenario</h2><label htmlFor="migration-scenario">Moving from and to</label><select id="migration-scenario" className="input-field" value={scenario} onChange={e=>setScenario(e.target.value)}><option value="">Choose scenario</option><option value="school-board">One school board to another board</option><option value="university">One university to another university</option><option value="interstate">Inter-state institution transfer</option><option value="board-university">Board to university / college</option></select>{scenario==='school-board'&&<p>Ask both boards and the receiving school which transfer and migration documents, if any, are required for this class and session.</p>}{scenario==='university'&&<p>Ask the receiving university whether it requires migration, eligibility or other university-specific records, and ask the previous university how it issues them.</p>}{scenario==='interstate'&&<p>Check the receiving state's board or university rules as well as the issuing authority's process. State change alone does not establish a universal certificate requirement.</p>}{scenario==='board-university'&&<p>Request the receiving university's written eligibility and admission checklist. Confirm which original board records and migration documents it accepts.</p>}
<label
  htmlFor="migration-certificate">Certificate requested by receiving institution</label>
<select
  id="migration-certificate"
  className="input-field"
  value={certificate}
  onChange={e=>setCertificate(e.target.value)}>
<option
  value="">Not confirmed</option>
<option>Transfer certificate</option>
<option>Migration certificate</option>
<option>Eligibility certificate</option>
<option>Other / written clarification requested</option>
</select>
<p
  role="status">Scenario: {scenario||'Not selected'} · Certificate: {certificate||'Not confirmed'}
</p>
</section>
<section
  className="card">
<h2>Official starting points</h2>
<ul>{GUIDE.sources.map(([name,url])=>
<li
  key={url}>
<a
  href={url}
  target="_blank"
  rel="noopener noreferrer">{name}
</a>
</li>)}
</ul>
<p>Scheme-specific notice date: not recorded here. Check the latest notice before acting.</p>
</section>
<aside
  className="card"
  role="note">
<h2>Important safeguards</h2>
<p>{GUIDE.note}
</p>
</aside>
</main>;

}