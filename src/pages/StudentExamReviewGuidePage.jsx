import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public Examination Revaluation and Answer-Script Inspection Guide","intro":"Understand the difference between marks verification, scrutiny, revaluation and answer-script copy inspection. The examining board or university notice controls the actual process.","steps":["Identify the exact examining authority, examination session, course/class and result notification before selecting a process.","Verification or recounting commonly checks specified totaling or transfer issues; scrutiny and revaluation have authority-specific meanings. Read the notice definition rather than assuming they are interchangeable.","Answer-script inspection or photocopy access is a separate request where offered. Some authorities require it before a revaluation request.","Copy the deadline, fee, permitted subjects, application form and payment method from the current authority notice. Do not reuse a prior session's dates or fee.","Save the submitted form, transaction receipt and acknowledgement. If a revised result is issued, follow the authority's correction or appeal instructions."],"docs":["Result and examination-session notice","Current authority-specific revaluation / scrutiny rules","Deadline and fee copied from the current notice","Application form and transaction receipt","Answer-script copy or inspection acknowledgement, if requested","Final decision and correction correspondence"],"sources":[["CBSE examination portal","https://www.cbse.gov.in/"],["University of Delhi: Revaluation / Rechecking / Photocopy","https://exam.du.ac.in/exam/revaluation"]],"note":"A revaluation request never guarantees an increase in marks; marks may remain unchanged or change according to the authority's rules. If the deadline is not published here, treat it as unknown and check the latest official notice."};

export default function StudentExamReviewGuidePage(){
 const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [authority,setAuthority]=useState('');

const [processType,setProcessType]=useState('');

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
  role="note">Authority-specific information only. Confirm the current notice before acting.</p>
</header>
 <section
  className="card">
<h2>Find the relevant step</h2>
<label
  htmlFor="guide-search">Search this guide</label>
<input
  id="guide-search"
  className="input-field"
  type="search"
  value={query}
  onChange={e=>setQuery(e.target.value)}
  placeholder="Search process, documents or follow-up"/>
<ol>{visibleSteps.map((step,index)=>
<li
  key={index}>{step}
</li>)}
</ol>{visibleSteps.length===0&&<p
  role="status">No matching steps. Try another search term.</p>}
</section>
 <section
  className="card">
<h2>Preparation checklist</h2>
<p
  aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Checklist selections stay in this page session only.</p>
<ul>{GUIDE.docs.map(item=>
<li
  key={item}>
<label>
<input
  type="checkbox"
  checked={checked.includes(item)}
  onChange={()=>toggle(item)}/> {item}
</label>
</li>)}
</ul>
<button
  type="button"
  className="btn btn-secondary no-print"
  onClick={()=>window.print()}>Print checklist</button>
</section>
 <section
  className="card"
  aria-labelledby="exam-deadline-title">
<h2
  id="exam-deadline-title">Authority-specific deadline check</h2>
<p>Enter the closing date from the current board or university notification. The guide does not pre-fill or infer deadlines.</p>
<label
  htmlFor="exam-authority">Examining authority</label>
<input
  id="exam-authority"
  className="input-field"
  value={authority}
  onChange={e=>setAuthority(e.target.value)}
  placeholder="Board or university name"/>
<label
  htmlFor="exam-process">Request type</label>
<select
  id="exam-process"
  className="input-field"
  value={processType}
  onChange={e=>setProcessType(e.target.value)}>
<option
  value="">Choose a request</option>
<option>Marks verification / recounting</option>
<option>Scrutiny</option>
<option>Revaluation</option>
<option>Answer-script inspection / photocopy</option>
</select>
<label
  htmlFor="exam-deadline">Official deadline</label>
<input
  id="exam-deadline"
  className="input-field"
  type="date"
  value={deadline}
  onChange={e=>setDeadline(e.target.value)}/>
<p
  role="status">{!deadline?'Deadline status: Not entered — check the current official notice.':new Date(deadline+'T23:59:59')<new
  Date()?'Deadline expired according to the date entered.':
  'Entered deadline has not yet passed. Confirm the notice has not been superseded.'}
</p>
<p>Authority: {authority||'Not entered'} · Request: {processType||'Not selected'}
</p>
</section>
 <section className="card">
<h2>Official starting points</h2>
<p>Use the issuing authority's current notification, circular or service page as the source of truth. A portal link is not proof that a scheme is open or that an application will be approved.</p><ul>{GUIDE.sources.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Current scheme-specific notice date: not recorded in this guide. Record the date shown on the authority's latest notice.</p>
</section>
<aside className="card" role="note">
<h2>Important safeguards</h2>
<p>{GUIDE.note}
</p>
</aside>
</main>;

}
