import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public Fellowship Joining, Renewal and Exit Checklist","intro":"A stage-based checklist for students selected for a public fellowship. The award letter and named programme's current rules control every requirement.","steps":["Start with the award letter and identify the exact fellowship, issuing organisation, award date, host institution and programme contact.","For joining, check the programme's joining form, institutional forwarding, supervisor acceptance, registration evidence and research plan only where the named programme requires them.","For renewal, follow the programme's own progress-report cycle and supervisor or institutional certification. Record the actual reporting period and deadline from the notice.","For exit, read the award conditions for final report, completion certificate, accounts or utilisation statement, asset return and closure acknowledgement. Do not assume all programmes require the same documents.","Keep fellowship rules separate from employment terms. A fellowship award does not by itself establish employee status, leave, insurance or other employment benefits."],"docs":["Named programme award letter and conditions","Joining / undertaking instructions from the programme","Host institution and supervisor acknowledgement","Programme-specific progress and renewal report","Exit / completion instructions and final acknowledgement"],"sources":[["ICMR: Guidelines for Joining (programme-specific example)","https://www.icmr.gov.in/guidelines-for-joining-icmr"],["CSIR","https://www.csir.res.in/"],["Department of Science and Technology","https://dst.gov.in/"]],"note":"The ICMR joining page is an example for ICMR awards only, not a universal fellowship rule. Check the named programme's current award letter and instructions. No stipend, renewal or employment benefit is guaranteed."};

export default function StudentPublicFellowshipGuidePage(){const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [programme,setProgramme]=useState('');

const [stage,setStage]=useState('');

const [deadline,setDeadline]=useState('');

const visibleSteps=useMemo(()=>GUIDE.steps.filter(step=>step.toLowerCase().includes(query.trim().toLowerCase())),[query]);

const toggle=item=>setChecked(items=>items.includes(item)?items.filter(value=>value!==item):[...items,item]);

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
  role="note">Confirm the named programme's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)}/><ol>{visibleSteps.map((step,index)=><li key={index}>{step}</li>)}</ol>{!visibleSteps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(item=><li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/> {item}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="fellowship-stage-title"><h2 id="fellowship-stage-title">Fellowship stage planner</h2><label htmlFor="fellowship-name">Named fellowship programme</label><input id="fellowship-name" className="input-field" value={programme} onChange={e=>setProgramme(e.target.value)} placeholder="Enter the programme exactly as on the award letter"/><label htmlFor="fellowship-stage">Current stage</label><select id="fellowship-stage" className="input-field" value={stage} onChange={e=>setStage(e.target.value)}><option value="">Select stage</option><option value="joining">Joining</option><option value="renewal">Renewal / continuation</option><option value="exit">Exit / completion</option></select>{stage==='joining'&&<p>Compare the award letter with the official joining instructions. Check institutional forwarding, supervisor acceptance and registration evidence only if listed by the programme.</p>}{stage==='renewal'&&<p>Record the reporting period and renewal deadline from the named programme's notice. Ask the supervisor or fellowship office which progress certificate is required.</p>}{stage==='exit'&&<p>Check the programme's closure instructions for final report, completion certificate, accounts or asset return where applicable. Request written closure acknowledgement.</p>}<label htmlFor="fellowship-deadline">Deadline copied from the programme notice</label><input id="fellowship-deadline" className="input-field" type="date" value={deadline} onChange={e=>setDeadline(e.target.value)}/><p role="status">Programme: {programme||'Not entered'} · Stage: {stage||'Not selected'} · Notice deadline: {deadline||'Not recorded'}</p></section><section className="card"><h2>Official starting points</h2><p>Use the issuing authority's current notice as the source of truth. Portal links do not establish eligibility or availability.</p>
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
<p>Programme-specific notice date: not recorded here. Check and record the date on the current notice.</p>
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
