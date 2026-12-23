import DisclosurePortal from '../components/internshipDisclosures/DisclosurePortal';
import { useMemo, useState } from 'react';

const WORKFLOW = [
  {
    id: 'step-1',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (1)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-2',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (2)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-3',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (3)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-4',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (4)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-5',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (5)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-6',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (6)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-7',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (7)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-8',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (8)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-9',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (9)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-10',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (10)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-11',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (11)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-12',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (12)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-13',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (13)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-14',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (14)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-15',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (15)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-16',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (16)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-17',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (17)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-18',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (18)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-19',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (19)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-20',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (20)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-21',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (21)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-22',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (22)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-23',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (23)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-24',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (24)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-25',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (25)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-26',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (26)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-27',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (27)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-28',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (28)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-29',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (29)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-30',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (30)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-31',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (31)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-32',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (32)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-33',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (33)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-34',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (34)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-35',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (35)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-36',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (36)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-37',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (37)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-38',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (38)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-39',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (39)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-40',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (40)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-41',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (41)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-42',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (42)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-43',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (43)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-44',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (44)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-45',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (45)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-46',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (46)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-47',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (47)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-48',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (48)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-49',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (49)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-50',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (50)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-51',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (51)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-52',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (52)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-53',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (53)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-54',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (54)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-55',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (55)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-56',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (56)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
  {
    id: 'step-57',
    phase: 'Record',
    title: 'Document overtime, breaks and changes without recording confidential data (57)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Personal timesheet with dates and total hours',
    done: false,
  },
  {
    id: 'step-58',
    phase: 'Communicate',
    title: 'Review leave, attendance and absence notification rules (58)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Leave request and approval trail',
    done: false,
  },
  {
    id: 'step-59',
    phase: 'Escalate',
    title: 'Identify the designated safety contact and emergency procedure (59)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Workplace safety induction and reporting procedure',
    done: false,
  },
  {
    id: 'step-60',
    phase: 'Close out',
    title: 'Report a concern through an official channel and retain acknowledgement (60)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Incident reference number or written acknowledgement',
    done: false,
  },
  {
    id: 'step-61',
    phase: 'Prepare',
    title: 'Record the schedule communicated at the start of the internship (61)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Offer letter and internship agreement',
    done: false,
  },
  {
    id: 'step-62',
    phase: 'Review',
    title: 'Compare actual hours with written terms and applicable policy (62)',
    detail: 'Use a dated record and check the current written policy. Do not assume a statutory deadline, payment entitlement or workplace rule without verifying the applicable jurisdiction and terms.',
    evidence: 'Published working-hours and leave policy',
    done: false,
  },
];

const RECORDS = [
  { id: 'record-1', label: 'Offer letter and internship agreement', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
  { id: 'record-2', label: 'Published working-hours and leave policy', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
  { id: 'record-3', label: 'Personal timesheet with dates and total hours', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
  { id: 'record-4', label: 'Leave request and approval trail', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
  { id: 'record-5', label: 'Workplace safety induction and reporting procedure', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
  { id: 'record-6', label: 'Incident reference number or written acknowledgement', note: 'Retain the original securely and share only a necessary redacted copy through an official channel.' },
];

const EMAIL = [
  'Subject: Request for clarification regarding internship working hours / leave / safety concern',
  '', 'Dear [Coordinator / HR Team],', '',
  'I am writing about my internship with [organisation/team] during [dates]. I would appreciate clarification on [briefly describe the issue] and the applicable policy or next step.',
  'For ease of reference, the relevant dates are [dates] and the related communication/reference is [reference, if any]. Please confirm receipt and let me know if any additional information is required.', '',
  'Regards,', '[Your name]'
].join('\\n');

function downloadText(name, value) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

export default function InternshipWorkHoursSafetyPage() {
  const [done, setDone] = useState({}); const [filter, setFilter] = useState('');
  const [organisation, setOrganisation] = useState(''); const [period, setPeriod] = useState('');
  const [contact, setContact] = useState(''); const [status, setStatus] = useState('review');
  const [notes, setNotes] = useState(''); const [templateOpen, setTemplateOpen] = useState(false);
  const items = useMemo(() => WORKFLOW.filter((x) => [x.phase,x.title,x.detail,x.evidence].join(' ').toLowerCase().includes(filter.toLowerCase())), [filter]);
  const count = Object.values(done).filter(Boolean).length;
  const toggle = (id) => setDone((old) => ({ ...old, [id]: !old[id] }));
  const exportPlan = () => downloadText('internship-4540-preparation-plan.txt', [
    '[NSOC26][level2][feature] Internship Work-Hours, Leave and Safety Concern Guide', 'Organisation: ' + (organisation || 'Not entered'), 'Period: ' + (period || 'Not entered'),
    'Contact role: ' + (contact || 'Not entered'), 'Status: ' + status, 'Progress: ' + count + '/' + WORKFLOW.length, '',
    ...WORKFLOW.map((x) => (done[x.id] ? '[x] ' : '[ ] ') + x.phase + ': ' + x.title), '', 'Notes:', notes,
    '', 'Verify current policies and seek qualified advice where appropriate.'
  ].join('\\n'));
  return (
    <main className="container" style={{ maxWidth: 1080, padding: '2rem 1rem' }}>
      <header className="page-header"><p className="eyebrow">Student and intern support</p><h1>Internship Work-Hours, Leave and Safety Guide</h1><p>A practical planner for recording working hours, leave requests, workplace safety concerns and escalation steps.</p></header>
      <DisclosurePortal />
      <section className="card"><h2>Scope and safe use</h2><p>This workspace organises facts and communications; it does not decide legal rights, calculate a final entitlement or replace a qualified adviser. Rules differ by jurisdiction, role, agreement and institution.</p><p>Do not enter account credentials, full bank details, government identity numbers, private health details or confidential workplace records. Keep originals in secure personal storage.</p></section>
      <section className="card"><h2>Case details</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem'}}>
        <label>Organisation<input value={organisation} maxLength={120} onChange={(e)=>setOrganisation(e.target.value)}/></label>
        <label>Relevant period<input value={period} maxLength={100} placeholder="e.g. May–July 2026" onChange={(e)=>setPeriod(e.target.value)}/></label>
        <label>Contact role<input value={contact} maxLength={100} placeholder="e.g. internship coordinator" onChange={(e)=>setContact(e.target.value)}/></label>
        <label>Current status<select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="review">Reviewing terms</option><option value="preparing">Preparing records</option><option value="sent">Request sent</option><option value="waiting">Awaiting response</option><option value="escalated">Escalated</option><option value="resolved">Resolved</option></select></label>
      </div></section>
      <section className="card"><div style={{display:'flex',justifyContent:'space-between',gap:'1rem',flexWrap:'wrap'}}><h2>Action checklist</h2><strong>{Math.round(count/WORKFLOW.length*100)}% complete</strong></div><progress value={count} max={WORKFLOW.length} style={{width:'100%'}} aria-label="Checklist progress"/><p>{count} of {WORKFLOW.length} steps complete.</p><label htmlFor="task-filter">Search checklist</label><input id="task-filter" type="search" value={filter} onChange={(e)=>setFilter(e.target.value)} placeholder="Filter by phase, action or record"/>
        {items.map((item)=><article key={item.id} className="card" style={{padding:'1rem',margin:'0.75rem 0'}}><label style={{display:'flex',gap:'.75rem',alignItems:'flex-start'}}><input type="checkbox" checked={Boolean(done[item.id])} onChange={()=>toggle(item.id)}/><span><strong>{item.phase}: {item.title}</strong><br/>{item.detail}<br/><small>Related record: {item.evidence}</small></span></label></article>)}
        {items.length===0&&<p role="status">No matching actions.</p>}
      </section>
      <section className="card"><h2>Records to review</h2><ul>{RECORDS.map((r)=><li key={r.id}><strong>{r.label}.</strong> {r.note}</li>)}</ul></section>
      <section className="card"><h2>Write a clear follow-up</h2><p>Keep the message factual, respectful and limited to the information needed. Verify the correct official recipient before sending.</p><button type="button" className="btn btn-secondary" onClick={()=>setTemplateOpen((v)=>!v)} aria-expanded={templateOpen}>{templateOpen?'Hide':'Show'} email template</button>{templateOpen&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{EMAIL}</pre>}<button type="button" className="btn btn-secondary" onClick={()=>downloadText('internship-follow-up-template.txt',EMAIL)}>Download template</button></section>
      <section className="card"><h2>Working notes</h2><label htmlFor="case-notes">Private notes (not transmitted)</label><textarea id="case-notes" rows={5} maxLength={4000} value={notes} onChange={(e)=>setNotes(e.target.value)} style={{width:'100%'}} placeholder="Record dates, communication references and next steps; avoid sensitive details."/><p>{notes.length}/4000 characters</p></section>
      <section className="card"><h2>Escalation pathway</h2><ol><li>Review the written agreement, policy and official grievance contact.</li><li>Ask for clarification in writing and retain the acknowledgement.</li><li>If arranged through a college or university, contact the placement cell or student grievance office and ask which procedure applies.</li><li>If there is an immediate safety risk, use the workplace emergency process and local emergency services.</li><li>For a legal dispute, seek qualified local advice or contact the relevant official authority.</li></ol></section>
      <section className="card"><h2>Export or reset</h2><p>The plan is assembled locally in your browser; it is not submitted to the organisation or the app.</p><button type="button" className="btn btn-primary" onClick={exportPlan}>Download preparation plan</button><button type="button" className="btn btn-secondary" onClick={()=>{setDone({});setNotes('');setFilter('');setStatus('review');}}>Reset checklist</button></section>
    </main>
  );
}
