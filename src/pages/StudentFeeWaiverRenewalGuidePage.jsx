import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public University Fee Waiver Renewal and Continuation Guide","intro":"Check the continuation rules for an already approved public-university fee waiver. Renewal is not the same as applying for a new scholarship.","steps":["Locate the original sanction or award letter and identify the exact university, scheme, academic year and issuing office.","Check whether the current continuation notice specifies academic progress, attendance, credits, conduct, income recertification or other conditions. Include only conditions explicitly stated by that authority.","Confirm whether renewal is submitted by the student, verified by the department, or forwarded by the university. Record each stage and its acknowledgement.","If a deadline was missed, ask the scheme office whether late submission, restoration or appeal is available. Do not assume an extension or automatic reinstatement.","If the waiver is suspended or discontinued, request the written reason and follow the review or grievance route in the governing notice.","Do not treat a fee waiver as a separate scholarship or assume that continuation is automatic."],"docs":["Original fee-waiver sanction / award letter","Current academic-year continuation notice","Academic progress or attendance evidence only if required","Income document only if current rules require it","Department or university verification","Renewal acknowledgement or written suspension reason"],"sources":[["University Grants Commission","https://www.ugc.gov.in/"],["National Scholarship Portal (for separately notified scholarships, not a substitute for a university waiver rule)","https://scholarships.gov.in/"],["University / institution official website","https://www.education.gov.in/"]],"note":"There is no universal attendance, marks or income threshold for all fee waivers. Institution-specific rules control. This page does not decide eligibility or automatically renew a waiver."};

export default function StudentFeeWaiverRenewalGuidePage(){
 const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [status,setStatus]=useState('');

const [sourceDate,setSourceDate]=useState('');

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
  aria-labelledby="waiver-scenario-title">
<h2
  id="waiver-scenario-title">Renewal, suspension and appeal scenario planner</h2>
<label
  htmlFor="waiver-status">Current status shown by your institution</label>
<select
  id="waiver-status"
  className="input-field"
  value={status}
  onChange={e=>setStatus(e.target.value)}>
<option
  value="">Choose a status</option>
<option
  value="renewal">Renewal window open</option>
<option
  value="pending">Verification pending</option>
<option
  value="suspended">Waiver suspended / discontinued</option>
<option
  value="missed">Deadline may have been missed</option>
<option
  value="unknown">No current status published</option>
</select>{status==='renewal'&&<p>Compare the continuation checklist with the current notice and submit through the stated channel.</p>}{status==='pending'&&<p>Record the verification office and acknowledgement. Ask the institution which stage is pending.</p>}{status==='suspended'&&<p>Request the written reason and the published review or appeal procedure before assuming the waiver has ended permanently.</p>}{status==='missed'&&<p>Contact the issuing office promptly to ask whether late renewal or appeal is permitted. No extension is assumed.</p>}{status==='unknown'&&<p>Ask the university or scheme office for the current academic-year notice and a written status.</p>}
<label
  htmlFor="waiver-source-date">Date on current continuation notice</label>
<input
  id="waiver-source-date"
  className="input-field"
  type="date"
  value={sourceDate}
  onChange={e=>setSourceDate(e.target.value)}/>
<p
  role="status">Notice date: {sourceDate||'Not recorded'} · Scenario: {status||'Not selected'}
</p>
</section>
 <section
  className="card">
<h2>Official starting points</h2>
<p>Use the issuing authority's current notification, circular or service page as the source of truth. A portal link is not proof that a scheme is open or that an application will be approved.</p><ul>{GUIDE.sources.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Current scheme-specific notice date: not recorded in this guide. Record the date shown on the authority's latest notice.</p>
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
