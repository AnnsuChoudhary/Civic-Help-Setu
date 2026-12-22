import React, { useMemo, useState } from 'react';

const WORKFLOW = [
  {
    id: 'step-1',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (1)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-2',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (2)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-3',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (3)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-4',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (4)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-5',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (5)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-6',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (6)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-7',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (7)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-8',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (8)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-9',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (9)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-10',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (10)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-11',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (11)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-12',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (12)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-13',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (13)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-14',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (14)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-15',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (15)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-16',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (16)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-17',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (17)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-18',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (18)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-19',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (19)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-20',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (20)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-21',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (21)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-22',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (22)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-23',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (23)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-24',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (24)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-25',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (25)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-26',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (26)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-27',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (27)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-28',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (28)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-29',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (29)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-30',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (30)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-31',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (31)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-32',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (32)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-33',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (33)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-34',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (34)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-35',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (35)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-36',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (36)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-37',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (37)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-38',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (38)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-39',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (39)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-40',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (40)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-41',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (41)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-42',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (42)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-43',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (43)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-44',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (44)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-45',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (45)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-46',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (46)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-47',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (47)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-48',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (48)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-49',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (49)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-50',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (50)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-51',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (51)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-52',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (52)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-53',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (53)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-54',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (54)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-55',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (55)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-56',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (56)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
  {
    id: 'step-57',
    phase: 'Document',
    title: 'Prepare a dated request to the supervisor or HR contact (57)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Attendance, timesheet or approved leave record',
    done: false,
  },
  {
    id: 'step-58',
    phase: 'Follow up',
    title: 'Preserve attendance, work submissions and completion evidence (58)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Task completion, project handover or supervisor feedback',
    done: false,
  },
  {
    id: 'step-59',
    phase: 'Escalate',
    title: 'Escalate through the institution or organisation\'s published process (59)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Email or ticket trail showing follow-up attempts',
    done: false,
  },
  {
    id: 'step-60',
    phase: 'Close out',
    title: 'Track responses and keep a copy of every submission (60)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Institutional placement-cell or grievance policy',
    done: false,
  },
  {
    id: 'step-61',
    phase: 'Prepare',
    title: 'Confirm the promised document and eligibility criteria (61)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Internship offer or appointment communication',
    done: false,
  },
  {
    id: 'step-62',
    phase: 'Request',
    title: 'Review the internship offer, policy and completion requirements (62)',
    detail: 'Check the relevant written policy and retain a dated copy. Do not assume a particular deadline or entitlement unless it is stated in an applicable policy or law.',
    evidence: 'Published internship or HR policy',
    done: false,
  },
];

const RESOURCE_GUIDANCE = [
  { id: 'resource-1', label: 'Internship offer or appointment communication', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
  { id: 'resource-2', label: 'Published internship or HR policy', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
  { id: 'resource-3', label: 'Attendance, timesheet or approved leave record', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
  { id: 'resource-4', label: 'Task completion, project handover or supervisor feedback', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
  { id: 'resource-5', label: 'Email or ticket trail showing follow-up attempts', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
  { id: 'resource-6', label: 'Institutional placement-cell or grievance policy', note: 'Keep the original in a secure place and share only the minimum necessary copy.' },
];

const MESSAGE_TEMPLATE = [
  'Subject: Request for internship completion certificate / experience letter',
  '', 'Dear [Name / HR Team],', '',
  'I completed the internship with [organisation/team] during [dates]. I am writing to request the completion certificate and/or experience letter, as applicable under the internship terms or published policy.',
  'Please let me know whether any handover, clearance, or documentation step remains pending and the expected process for issuance.', '',
  'I can provide relevant completion details if required. Please acknowledge this request and advise the appropriate contact if this is not the correct channel.', '',
  'Regards,', '[Your name]'
].join('\\n');

function saveText(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export default function InternshipCertificateLetterPage() {
  const [completed, setCompleted] = useState({});
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [contact, setContact] = useState('');
  const [status, setStatus] = useState('not-started');
  const [showTemplate, setShowTemplate] = useState(false);
  const visible = useMemo(() => WORKFLOW.filter((item) => [item.phase,item.title,item.detail,item.evidence].join(' ').toLowerCase().includes(query.toLowerCase())), [query]);
  const doneCount = Object.values(completed).filter(Boolean).length;
  const progress = Math.round((doneCount / WORKFLOW.length) * 100);
  const toggle = (id) => setCompleted((current) => ({ ...current, [id]: !current[id] }));
  const exportPlan = () => {
    const lines = ['[NSOC26][level2][feature] Internship Certificate and Experience Letter Non-Issuance Resolution','Organisation: ' + (organisation || 'Not entered'),'Internship dates: ' + (startDate || 'Not entered') + ' to ' + (endDate || 'Not entered'),'Contact: ' + (contact || 'Not entered'),'Status: ' + status,'Progress: ' + doneCount + ' / ' + WORKFLOW.length,'',...WORKFLOW.map((item) => (completed[item.id] ? '[x] ' : '[ ] ') + item.phase + ': ' + item.title),'','Private notes:',notes,'','This preparation record is user-controlled. Verify current policies and seek qualified advice where needed.'];
    saveText('internship-certificate-resolution-plan.txt', lines.join('\\n'));
  };
  return (
    <main className="container" style={{ maxWidth: 1100, padding: '2rem 1rem' }}>
      <header className="page-header"><p className="eyebrow">Student and intern support</p><h1>Internship Certificate Resolution</h1><p>A structured resolution workspace for interns who have not received a completion certificate, experience letter, or service record.</p></header>
      <section className="card"><h2>Before you begin</h2><p>This guide helps organise a respectful request and an evidence trail. It does not decide whether a certificate is legally owed, replace the internship agreement, or guarantee an outcome. Requirements vary by employer, institution, location and accepted terms.</p><p>Do not enter identity documents, bank details, passwords, private health information or confidential employer material here. Keep sensitive records in your own secure storage.</p></section>
      <section className="card"><h2>Your preparation details</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem'}}>
        <label>Organisation<input value={organisation} onChange={(e)=>setOrganisation(e.target.value)} maxLength={120}/></label>
        <label>Start date<input type="date" value={startDate} onChange={(e)=>setStartDate(e.target.value)}/></label>
        <label>End date<input type="date" value={endDate} onChange={(e)=>setEndDate(e.target.value)}/></label>
        <label>Contact role<input value={contact} onChange={(e)=>setContact(e.target.value)} maxLength={100} placeholder="e.g. HR / coordinator"/></label>
        <label>Current status<select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="not-started">Not started</option><option value="request-prepared">Request prepared</option><option value="request-sent">Request sent</option><option value="awaiting-response">Awaiting response</option><option value="escalated">Escalated</option><option value="resolved">Resolved</option></select></label>
      </div></section>
      <section className="card"><div style={{display:'flex',justifyContent:'space-between',gap:'1rem',flexWrap:'wrap'}}><h2>Resolution checklist</h2><strong>{progress}% complete</strong></div><progress value={doneCount} max={WORKFLOW.length} style={{width:'100%'}} aria-label="Checklist completion"/><label htmlFor="workflow-search">Filter checklist</label><input id="workflow-search" type="search" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search steps, phases or evidence"/><p>{doneCount} of {WORKFLOW.length} preparation steps marked complete.</p>
        <div>{visible.map((item)=><article key={item.id} className="card" style={{margin:'0.75rem 0',padding:'1rem'}}><label style={{display:'flex',gap:'0.75rem',alignItems:'flex-start'}}><input type="checkbox" checked={Boolean(completed[item.id])} onChange={()=>toggle(item.id)}/><span><strong>{item.phase}: {item.title}</strong><br/><span>{item.detail}</span><br/><small>Useful record: {item.evidence}</small></span></label></article>)}{visible.length===0&&<p role="status">No checklist steps match that search.</p>}</div>
      </section>
      <section className="card"><h2>Records to review</h2><ul>{RESOURCE_GUIDANCE.map((item)=><li key={item.id}><strong>{item.label}.</strong> {item.note}</li>)}</ul></section>
      <section className="card"><h2>Prepare a neutral written request</h2><p>Use this as a starting point. Replace placeholders, remove anything that does not apply, and check the recipient and policy before sending.</p><button type="button" className="btn btn-secondary" onClick={()=>setShowTemplate((v)=>!v)} aria-expanded={showTemplate}>{showTemplate?'Hide':'Show'} request template</button>{showTemplate&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{MESSAGE_TEMPLATE}</pre>}<button type="button" className="btn btn-secondary" onClick={()=>saveText('internship-request-template.txt',MESSAGE_TEMPLATE)}>Download template</button></section>
      <section className="card"><h2>Private working notes</h2><label htmlFor="private-notes">Notes for your own use (not transmitted)</label><textarea id="private-notes" rows={5} maxLength={4000} value={notes} onChange={(e)=>setNotes(e.target.value)} style={{width:'100%'}} placeholder="Record dates, reference numbers and next steps. Avoid sensitive information."/><p>{notes.length}/4000 characters</p></section>
      <section className="card"><h2>If the request is not resolved</h2><ol><li>Check the organisation's written escalation or grievance process and any stated response window.</li><li>Send a concise follow-up through the official channel and retain its acknowledgement.</li><li>If the internship was arranged through an educational institution, ask the placement cell or designated student grievance office which process applies.</li><li>For a potential legal or employment dispute, consult a qualified local adviser or appropriate official authority before taking formal action.</li></ol></section>
      <section className="card"><h2>Export your preparation record</h2><p>The export is generated in your browser and is not sent to Civic Help Setu. Review it before sharing or storing it.</p><button type="button" className="btn btn-primary" onClick={exportPlan}>Download preparation plan</button><button type="button" className="btn btn-secondary" onClick={()=>{setCompleted({});setNotes('');setQuery('');setStatus('not-started');}}>Reset checklist and notes</button></section>
    </main>
  );
}
