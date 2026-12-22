import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Internship Accessibility Accommodation Request Guide","intro":"Prepare an optional, plain-language request for an accessible interview, worksite or remote internship arrangement. This is a discussion draft, not a legal form.","steps":["Identify the contact responsible for internship adjustments: placement office, programme coordinator, HR or the named accessibility / equal-opportunity contact.","Describe the work or interview task and the adjustment that would make participation accessible. Share only the information needed to discuss the adjustment.","Possible topics include accessible documents, captioning, assistive technology compatibility, step-free access, flexible scheduling, remote participation or an alternative communication format.","Ask how the request will be handled confidentially, who will see it and whether any supporting document is genuinely required by the provider.","If the first contact cannot help, request the establishment's equal-opportunity policy and the published escalation contact. Do not assume one process applies to every internship."],"docs":["Internship offer or interview instructions, if available","Name of the placement / HR / accessibility contact","Specific task or barrier to discuss","Optional adjustment request in plain language","Confidentiality and follow-up contact details"],"sources":[["Department of Empowerment of Persons with Disabilities: FAQs","https://depwd.gov.in/en/faqs-4/"],["Rights of Persons with Disabilities Act, 2016 (India Code)","https://www.indiacode.nic.in/bitstream/123456789/19015/1/rpwd_act_2016.pdf"],["Office of Chief Commissioner for Persons with Disabilities: Equal Opportunity Policy","https://ccpd.nic.in/equal-opportunity-policy/"]],"note":"Do not enter a diagnosis, disability certificate number, Aadhaar number or medical history in this tool. The generated wording is optional and should be reviewed before sending. It is not legal advice or a mandatory form."};

export default function StudentInternshipAccommodationGuidePage(){const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [contact,setContact]=useState('');

const [task,setTask]=useState('');

const [adjustment,setAdjustment]=useState('');

const [purpose,setPurpose]=useState('');

const [channel,setChannel]=useState('');

const draft='Subject: Request to discuss an internship accessibility adjustment\n\nHello '+(contact||'Internship / Placement Team')+',\n\nI would like to discuss an adjustment for the following interview or internship task: '+(task||'[describe task]')+'.\n\nAdjustment requested: '+(adjustment||'[describe adjustment]')+'.\n\nThis would help me participate by: '+(purpose||'[explain briefly]')+'.\n\nPreferred discussion method: '+(channel||'Please let me know an accessible option')+'.\n\nPlease let me know the appropriate confidential contact and any relevant process. I can discuss task-related requirements without sharing unnecessary medical details.\n\nThank you.';

const downloadDraft=()=>{const blob=new Blob([draft],{type:'text/plain;charset=utf-8'});

const url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;

a.download='internship-accommodation-request-draft.txt';

a.click();

URL.revokeObjectURL(url);

};

const clearDraft=()=>{setContact('');

setTask('');

setAdjustment('');

setPurpose('');

setChannel('');

};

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
  role="note">Confirm the named programme's current instructions before acting.</p></header><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)}/><ol>{visibleSteps.map((step,index)=><li key={index}>{step}</li>)}</ol>{!visibleSteps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(item=><li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/> {item}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="accommodation-draft-title"><h2 id="accommodation-draft-title">Optional accommodation request draft</h2><p>Keep the request focused on the adjustment and the internship task. You do not need to put a diagnosis or certificate number in this draft.</p><label htmlFor="accommodation-contact">Placement / HR / programme contact (optional)</label><input id="accommodation-contact" className="input-field" value={contact} onChange={e=>setContact(e.target.value)} placeholder="Role or office, not a personal phone number"/><label htmlFor="accommodation-task">Interview or work task</label><textarea id="accommodation-task" className="input-field" rows="2" value={task} onChange={e=>setTask(e.target.value)} placeholder="Describe the task or setting to discuss"/><label htmlFor="accommodation-adjustment">Adjustment requested</label><textarea id="accommodation-adjustment" className="input-field" rows="3" value={adjustment} onChange={e=>setAdjustment(e.target.value)} placeholder="Describe the practical adjustment you would like to discuss"/><label htmlFor="accommodation-purpose">How would this help you participate?</label><textarea id="accommodation-purpose" className="input-field" rows="2" value={purpose} onChange={e=>setPurpose(e.target.value)}/><label htmlFor="accommodation-channel">Preferred discussion method</label><select id="accommodation-channel" className="input-field" value={channel} onChange={e=>setChannel(e.target.value)}><option value="">Choose if useful</option><option>Email</option><option>Video meeting with captions</option><option>In-person accessible meeting</option><option>Phone / other agreed format</option></select><h3>Draft preview</h3><textarea className="input-field" rows="9" readOnly aria-label="Generated request draft" value={draft}/><div className="button-row"><button type="button" className="btn btn-secondary" onClick={downloadDraft}>Download draft</button><button type="button" className="btn btn-secondary" onClick={()=>window.print()}>Print draft</button><button type="button" className="btn btn-secondary" onClick={clearDraft}>Clear draft</button></div><p role="note">Draft is held only in this page session. Review confidentiality with the provider before sharing.</p></section><section className="card"><h2>Official starting points</h2><p>Use the issuing authority's current notice as the source of truth. Portal links do not establish eligibility or availability.</p>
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
