import CareerHandoff from '../components/careerHandoff/CareerHandoff';
import CreditPlanner from '../components/internshipCredit/CreditPlanner';
import { useMemo, useState } from 'react';

const GUIDE={"title":"Student Internship Learning-Plan and Supervisor Feedback Record Template","intro":"A customisable, non-official learning record for objectives, tasks, supervisor feedback and reflection. Keep employer-confidential information out of the template.","steps":["Agree learning objectives with the supervisor and map them to the institution's internship rubric, required hours or assessment format.","Write objectives as observable skills or outcomes. Avoid copying proprietary code, customer details, internal documents or confidential project data.","Record task dates and concise learning outcomes. Keep a separate record of feedback and follow-up actions without confidential employer content.","Review the record with the supervisor at the agreed cadence and capture only feedback that may be shared under the employer's policy.","Before submission, check the institution's format, required signatures, attendance evidence and report deadline."],"docs":["Institution's internship handbook or assessment rubric","Agreed learning objectives","Dated task and learning log","Supervisor feedback and action items","Final reflection and completion evidence"],"sources":[["AICTE","https://www.aicte-india.org/"],["University Grants Commission","https://www.ugc.gov.in/"]],"note":"This is a non-official template, not an employer or institution form. Entries stay in page memory until exported; nothing is uploaded. Do not record trade secrets, source code, client data, personal data or confidential employer information."};

export default function StudentInternshipLearningRecordPage(){const [query,setQuery]=useState('');

const [checked,setChecked]=useState([]);

const [objectives,setObjectives]=useState('');

const [taskDate,setTaskDate]=useState('');

const [taskSummary,setTaskSummary]=useState('');

const [taskLearning,setTaskLearning]=useState('');

const [tasks,setTasks]=useState([]);

const [feedback,setFeedback]=useState('');

const [reflection,setReflection]=useState('');

const addTask=e=>{e.preventDefault();

if(!taskDate||!taskSummary.trim()||!taskLearning.trim())return;

setTasks(items=>[...items,{date:taskDate,summary:taskSummary.trim(),learning:taskLearning.trim()}].sort((a,b)=>a.date.localeCompare(b.date)));

setTaskDate('');

setTaskSummary('');

setTaskLearning('');

};

const exportPlan=()=>{const blob=new Blob([JSON.stringify({objectives,tasks,feedback,reflection,exportedAt:new Date().toISOString()},null,2)],{type:'application/json'});

const url=URL.createObjectURL(blob);

const a=document.createElement('a');

a.href=url;

a.download='internship-learning-record.json';

a.click();

URL.revokeObjectURL(url);

};

const clearPlan=()=>{setObjectives('');

setTasks([]);

setFeedback('');

setReflection('');

setTaskDate('');

setTaskSummary('');

setTaskLearning('');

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
  role="note">Confirm the named programme's current instructions before acting.</p></header><CreditPlanner /><section className="card"><h2>Find the relevant step</h2><label htmlFor="guide-search">Search this guide</label><input id="guide-search" className="input-field" type="search" value={query} onChange={e=>setQuery(e.target.value)}/><ol>{visibleSteps.map((step,index)=><li key={index}>{step}</li>)}</ol>{!visibleSteps.length&&<p role="status">No matching steps. Try another search term.</p>}</section><section className="card"><h2>Preparation checklist</h2><p aria-live="polite">{checked.length} of {GUIDE.docs.length} items checked. Selections stay in this page session only.</p><ul>{GUIDE.docs.map(item=><li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={()=>toggle(item)}/> {item}</label></li>)}</ul><button type="button" className="btn btn-secondary no-print" onClick={()=>window.print()}>Print checklist</button></section><section className="card" aria-labelledby="learning-plan-title"><h2 id="learning-plan-title">Learning objectives</h2><p>Write outcomes that can be reviewed with your supervisor. Do not include confidential employer material.</p><label htmlFor="learning-objectives">Objectives and skills to practise</label><textarea id="learning-objectives" className="input-field" rows="3" value={objectives} onChange={e=>setObjectives(e.target.value)} placeholder="Example: Build confidence with accessible form validation."/></section><section className="card" aria-labelledby="task-log-title"><h2 id="task-log-title">Task and learning log</h2><form onSubmit={addTask}><label htmlFor="task-date">Task date</label><input id="task-date" className="input-field" type="date" required value={taskDate} onChange={e=>setTaskDate(e.target.value)}/><label htmlFor="task-summary">Task summary (non-confidential)</label><input id="task-summary" className="input-field" required maxLength="180" value={taskSummary} onChange={e=>setTaskSummary(e.target.value)}/><label htmlFor="task-learning">What did you learn?</label><textarea id="task-learning" className="input-field" rows="2" required maxLength="500" value={taskLearning} onChange={e=>setTaskLearning(e.target.value)}/><button className="btn btn-secondary" type="submit">Add task entry</button></form><ul>{tasks.map((task,i)=><li key={i}><strong>{task.date}</strong>: {task.summary} — {task.learning} <button type="button" className="btn btn-secondary" onClick={()=>setTasks(items=>items.filter((_,index)=>index!==i))} aria-label={`Delete task entry ${i+1}`}>Delete</button></li>)}</ul><label htmlFor="supervisor-feedback">Supervisor feedback and next actions</label><textarea id="supervisor-feedback" className="input-field" rows="3" value={feedback} onChange={e=>setFeedback(e.target.value)}/><label htmlFor="final-reflection">Final reflection</label><textarea id="final-reflection" className="input-field" rows="3" value={reflection} onChange={e=>setReflection(e.target.value)}/><p role="status">{tasks.length} task entries · {objectives.trim()?'Objectives entered':'Objectives incomplete'} · {feedback.trim()?'Feedback entered':'Feedback not entered'} · {reflection.trim()?'Reflection entered':'Reflection incomplete'}.</p><div className="button-row"><button type="button" className="btn btn-secondary" onClick={exportPlan}>Export learning record (.json)</button><button type="button" className="btn btn-secondary" onClick={()=>window.print()}>Print learning record</button><button type="button" className="btn btn-secondary" onClick={clearPlan}>Clear all entries</button></div><p role="note">Offline in-page state only. Export a copy before leaving; refreshing clears the draft.</p></section><section className="card"><h2>Official starting points</h2><p>Use the issuing authority's current notice as the source of truth. Portal links do not establish eligibility or availability.</p>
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
<CareerHandoff />
<aside
  className="card"
  role="note">
<h2>Important safeguards</h2>
<p>{GUIDE.note}
</p>
</aside>
</main>;

}
