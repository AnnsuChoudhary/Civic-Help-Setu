import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Public Education Travel Concession for Fieldwork and Study Visits Guide","intro":"Check whether an institution, state department or public agency has published support for required academic travel. Ordinary transport concessions and academic travel funding are different routes.","steps":["Get written academic approval before booking or travelling. Ask whether the activity is compulsory, who approves it and which budget or scheme applies.","Read the exact institution or agency notice. Record whether support is an advance, direct booking, reimbursement, concession or no-cost institutional arrangement.","Check covered expenses separately: fare class, local transport, lodging, meals, entry fees and taxes may be treated differently. Never assume every expense is covered.","Before travel, confirm claim deadlines, original-ticket rules, attendance proof, invoices, countersignatures and the person who certifies completion.","After the visit, submit only through the published institutional process and retain the acknowledgement."],"docs":["Academic purpose, itinerary and faculty approval","Official funding notice with issue/effective date","Written approval before travel, where required","Tickets, invoices and payment proof for permitted expenses","Attendance or fieldwork completion certification","Claim form and submission acknowledgement"],"sources":[["Ministry of Education","https://www.education.gov.in/"],["AICTE","https://www.aicte-india.org/"],["Example: NIT Sikkim travel-allowance circular (institution-specific, 9 Apr 2024)","https://nitsikkim.ac.in/documents/accounts/noticesAndCirculars/TADA_guidelines.pdf"]],"note":"No general student reimbursement entitlement is assumed. The NIT Sikkim circular is an institution-specific example, not a nationwide rule. Confirm the current rule with your own institution."};

export default function StudentFieldworkTravelGuidePage(){
 const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [fundingType,setFundingType]=useState('');

const [expenses,setExpenses]=useState('');

const [noticeDate,setNoticeDate]=useState('');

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
  aria-labelledby="travel-record-title">
<h2
  id="travel-record-title">Record the official funding terms</h2>
<p>Use this private, on-page worksheet to transcribe terms from the notice. Nothing is submitted or saved by this page.</p>
<label
  htmlFor="travel-funding-type">Funding type</label>
<select
  id="travel-funding-type"
  className="input-field"
  value={fundingType}
  onChange={e=>setFundingType(e.target.value)}>
<option
  value="">Select from the notice</option>
<option>Advance</option>
<option>Direct institutional booking</option>
<option>Reimbursement after travel</option>
<option>Transport concession</option>
<option>Other / not stated</option>
</select>
<label
  htmlFor="travel-expenses">Covered expenses exactly as published</label>
<textarea
  id="travel-expenses"
  className="input-field"
  rows="3"
  value={expenses}
  onChange={e=>setExpenses(e.target.value)}
  placeholder="Copy only the categories stated in the official notice"/>
<label
  htmlFor="travel-notice-date">Notice date</label>
<input
  id="travel-notice-date"
  className="input-field"
  type="date"
  value={noticeDate}
  onChange={e=>setNoticeDate(e.target.value)}/>
<p
  role="status">Funding type: {fundingType || 'Not verified'}. Covered expenses: {expenses.trim() ? 'Entered from notice' : 'Not verified'}.</p>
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
