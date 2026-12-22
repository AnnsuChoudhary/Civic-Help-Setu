import {useMemo,useState} from 'react';

const GUIDE={"title":"Student Public Competitive-Exam Coaching Support and Fee Assistance Guide","intro":"Compare public coaching, free learning resources, stipends and fee reimbursement without assuming that every programme offers the same support.","steps":["Start with the public department or authorised body responsible for the scheme. Confirm that the current notice is active and that the examination you are preparing for is covered.","Separate the support type: free coaching delivered by an approved centre, coaching-fee reimbursement, direct fee assistance, stipend or self-learning content are different benefits.","Read the current notice for target group, income or education conditions, selection method, approved provider rules, attendance, course duration and renewal. Do not reuse a previous year's criteria.","If coaching is delivered through an authorised institution, confirm the institution is on the current approved list and ask how attendance, classes and learner support are monitored.","If the promised service is not delivered, keep the notice, selection or enrolment acknowledgement and factual attendance record. Use the scheme's published grievance contact.","Check publication and closing dates. Archived notices must not be displayed as open applications."],"docs":["Current official scheme notice and publication date","Eligibility and exam coverage copied from notice","Approved centre or provider confirmation, if applicable","Support type and covered costs","Attendance and continuation conditions","Official complaint acknowledgement if service was not delivered"],"sources":[["Social Justice Ministry: Free Coaching for SCs, OBCs and PM CARES Children Scheme beneficiaries","https://socialjustice.gov.in/index.php/schemes/30"],["SATHEE: Ministry of Education / IIT Kanpur learning portal","https://sathee.iitk.ac.in/"],["Ministry of Tribal Affairs","https://tribal.nic.in/"],["National Career Service","https://www.ncs.gov.in/"]],"note":"The Social Justice Ministry scheme page contains archived and dated notices; do not assume an old notice is open. SATHEE is a free learning resource, not the same as a stipend or reimbursement. No private coaching provider is endorsed and no exam success is guaranteed."};

export default function StudentPublicCoachingSupportGuidePage(){const[q,setQ]=useState('');

const[checked,setChecked]=useState([]);

const [supportType,setSupportType]=useState('');

const [exam,setExam]=useState('');

const [noticeDate,setNoticeDate]=useState('');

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
  role="note">Confirm the named authority's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={q} onChange={e=>setQ(e.target.value)}/><ol>{steps.map((x,i)=><li key={i}>{x}</li>)}</ol>{!steps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(x=><li key={x}><label><input type="checkbox" checked={checked.includes(x)} onChange={()=>toggle(x)}/> {x}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="coaching-support-type-title"><h2 id="coaching-support-type-title">Compare the type of support</h2><label htmlFor="coaching-support-type">What does the current notice offer?</label><select id="coaching-support-type" className="input-field" value={supportType} onChange={e=>setSupportType(e.target.value)}><option value="">Select from official notice</option><option>Free coaching delivered by approved centre</option><option>Fee reimbursement after payment</option><option>Direct fee assistance / payment to provider</option><option>Stipend or maintenance support</option><option>Free self-learning content</option><option>Not stated / unclear</option></select><label htmlFor="coaching-exam">Examination named in the notice</label><input id="coaching-exam" className="input-field" value={exam} onChange={e=>setExam(e.target.value)} placeholder="Enter exact exam name"/><label htmlFor="coaching-notice-date">Notice publication / closing date checked</label><input id="coaching-notice-date" className="input-field" type="date" value={noticeDate} onChange={e=>setNoticeDate(e.target.value)}/><p role="status">Support type: {supportType||'Not verified'} · Exam: {exam||'Not entered'} · Notice date: {noticeDate||'Not recorded'}</p><p>Expired or archived notices must be treated as closed until a current official notice says otherwise.</p></section><section className="card"><h2>Official starting points</h2><ul>{GUIDE.sources.map(([name,url])=><li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Scheme-specific notice date: not recorded here. Check the latest notice before acting.</p></section><aside className="card" role="note"><h2>Important safeguards</h2><p>{GUIDE.note}</p></aside></main>;}