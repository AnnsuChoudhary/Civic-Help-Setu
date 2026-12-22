import React, { useMemo, useState } from 'react';

const WORKFLOW = [
  {
    id: 'step-1',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (1)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-2',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (2)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-3',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (3)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-4',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (4)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-5',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (5)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-6',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (6)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-7',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (7)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-8',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (8)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-9',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (9)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-10',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (10)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-11',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (11)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-12',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (12)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-13',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (13)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-14',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (14)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-15',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (15)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-16',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (16)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-17',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (17)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-18',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (18)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-19',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (19)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-20',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (20)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-21',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (21)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-22',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (22)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-23',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (23)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-24',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (24)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-25',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (25)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-26',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (26)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-27',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (27)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-28',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (28)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-29',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (29)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-30',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (30)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-31',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (31)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-32',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (32)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-33',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (33)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-34',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (34)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-35',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (35)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-36',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (36)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-37',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (37)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-38',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (38)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-39',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (39)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-40',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (40)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-41',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (41)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-42',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (42)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-43',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (43)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-44',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (44)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-45',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (45)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-46',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (46)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-47',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (47)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-48',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (48)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-49',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (49)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-50',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (50)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-51',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (51)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-52',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (52)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-53',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (53)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-54',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (54)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-55',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (55)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-56',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (56)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
  {
    id: 'step-57',
    phase: 'Compare',
    title: 'Review enrolment, cancellation, refund and grievance terms (57)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Advertisement, brochure or course description',
    done: false,
  },
  {
    id: 'step-58',
    phase: 'Document',
    title: 'Create a timeline of payments, classes and service issues (58)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Class schedule, attendance or service delivery record',
    done: false,
  },
  {
    id: 'step-59',
    phase: 'Resolve',
    title: 'Send a factual complaint to the provider\'s designated channel (59)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Email, chat and complaint acknowledgement',
    done: false,
  },
  {
    id: 'step-60',
    phase: 'Escalate',
    title: 'Check the current official consumer grievance route if unresolved (60)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Provider grievance policy and official consumer portal',
    done: false,
  },
  {
    id: 'step-61',
    phase: 'Identify',
    title: 'Identify the provider, service purchased and contracting party (61)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Enrolment form and terms accepted',
    done: false,
  },
  {
    id: 'step-62',
    phase: 'Verify',
    title: 'Collect advertisement, brochure and written promises (62)',
    detail: 'Use independent sources and dated records. Avoid relying only on links or phone numbers supplied in an unsolicited message; verify the current official process before sharing information or taking action.',
    evidence: 'Fee receipts and payment references',
    done: false,
  },
];

const RECORDS = [
  { id: 'record-1', label: 'Enrolment form and terms accepted', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
  { id: 'record-2', label: 'Fee receipts and payment references', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
  { id: 'record-3', label: 'Advertisement, brochure or course description', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
  { id: 'record-4', label: 'Class schedule, attendance or service delivery record', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
  { id: 'record-5', label: 'Email, chat and complaint acknowledgement', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
  { id: 'record-6', label: 'Provider grievance policy and official consumer portal', note: 'Keep a dated copy. Redact account numbers, addresses and unrelated personal information before sharing.' },
];

const EMAIL = [
  'Subject: Request for clarification / resolution regarding [service or offer]', '',
  'Dear [Provider / Organisation],', '',
  'I am contacting you regarding [course / internship / service] purchased or offered on [date]. The specific issue is [brief factual description]. The relevant written term or representation is [quote or reference, if applicable].',
  'I request [specific practical resolution] and would appreciate a written response through this official channel. Please acknowledge receipt and advise the reference number for this request.', '',
  'Regards,', '[Your name]'
].join('\\n');

function downloadText(name, value) {
  const url = URL.createObjectURL(new Blob([value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click(); URL.revokeObjectURL(url);
}

export default function CoachingEdtechComplaintGuidePage() {
  const [done, setDone] = useState({}); const [filter, setFilter] = useState('');
  const [provider, setProvider] = useState(''); const [service, setService] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(''); const [contact, setContact] = useState('');
  const [status, setStatus] = useState('review'); const [notes, setNotes] = useState('');
  const [templateOpen, setTemplateOpen] = useState(false);
  const items = useMemo(() => WORKFLOW.filter((x) => [x.phase,x.title,x.detail,x.evidence].join(' ').toLowerCase().includes(filter.toLowerCase())), [filter]);
  const count = Object.values(done).filter(Boolean).length;
  const toggle = (id) => setDone((old) => ({ ...old, [id]: !old[id] }));
  const exportPlan = () => downloadText('student-4537-case-plan.txt', [
    '[NSOC26][level2][feature] Student Consumer Complaint Guide for Coaching and Ed-Tech Services', 'Provider: ' + (provider || 'Not entered'), 'Service / offer: ' + (service || 'Not entered'),
    'Date: ' + (purchaseDate || 'Not entered'), 'Contact channel: ' + (contact || 'Not entered'), 'Status: ' + status,
    'Progress: ' + count + '/' + WORKFLOW.length, '', ...WORKFLOW.map((x) => (done[x.id] ? '[x] ' : '[ ] ') + x.phase + ': ' + x.title), '', 'Notes:', notes,
    '', 'This is an organisation aid, not a legal conclusion. Verify official guidance.'
  ].join('\\n'));
  return (
    <main className="container" style={{ maxWidth: 1080, padding: '2rem 1rem' }}>
      <header className="page-header"><p className="eyebrow">Student and family support</p><h1>Coaching and Ed-Tech Consumer Complaint Guide</h1><p>A guided workspace for students and families to organise service promises, fee records, cancellation terms and complaint evidence.</p></header>
      <section className="card"><h2>Safety and scope</h2><p>This guide supports careful verification and complaint preparation. It does not certify an organisation, determine whether a crime or consumer-law violation occurred, or guarantee a refund or other outcome. Laws and official complaint routes can change.</p><p>Never pay a fee merely to verify an offer. Do not share passwords, one-time codes, full bank credentials or unnecessary identity documents. Verify contact details independently before responding.</p></section>
      <section className="card"><h2>Case details</h2><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(220px,1fr))',gap:'1rem'}}>
        <label>Provider / organisation<input value={provider} maxLength={140} onChange={(e)=>setProvider(e.target.value)}/></label>
        <label>Service or offer<input value={service} maxLength={160} onChange={(e)=>setService(e.target.value)}/></label>
        <label>Relevant date<input type="date" value={purchaseDate} onChange={(e)=>setPurchaseDate(e.target.value)}/></label>
        <label>Official contact channel<input value={contact} maxLength={120} onChange={(e)=>setContact(e.target.value)} placeholder="e.g. provider grievance email"/></label>
        <label>Current status<select value={status} onChange={(e)=>setStatus(e.target.value)}><option value="review">Reviewing information</option><option value="evidence">Collecting evidence</option><option value="sent">Complaint sent</option><option value="waiting">Awaiting response</option><option value="escalated">Escalated</option><option value="resolved">Resolved</option></select></label>
      </div></section>
      <section className="card"><div style={{display:'flex',justifyContent:'space-between',gap:'1rem',flexWrap:'wrap'}}><h2>Verification and resolution checklist</h2><strong>{Math.round(count/WORKFLOW.length*100)}% complete</strong></div><progress value={count} max={WORKFLOW.length} style={{width:'100%'}} aria-label="Checklist progress"/><p>{count} of {WORKFLOW.length} steps complete.</p><label htmlFor="task-filter">Search checklist</label><input id="task-filter" type="search" value={filter} onChange={(e)=>setFilter(e.target.value)} placeholder="Filter actions, phases or evidence"/>
        {items.map((item)=><article key={item.id} className="card" style={{padding:'1rem',margin:'0.75rem 0'}}><label style={{display:'flex',gap:'.75rem',alignItems:'flex-start'}}><input type="checkbox" checked={Boolean(done[item.id])} onChange={()=>toggle(item.id)}/><span><strong>{item.phase}: {item.title}</strong><br/>{item.detail}<br/><small>Relevant record: {item.evidence}</small></span></label></article>)}{items.length===0&&<p role="status">No matching actions.</p>}
      </section>
      <section className="card"><h2>Evidence to organise</h2><ul>{RECORDS.map((r)=><li key={r.id}><strong>{r.label}.</strong> {r.note}</li>)}</ul></section>
      <section className="card"><h2>Prepare a clear written complaint or enquiry</h2><p>Describe what was represented, what happened, the date and the practical resolution requested. Avoid accusations that you cannot support with records.</p><button type="button" className="btn btn-secondary" onClick={()=>setTemplateOpen((v)=>!v)} aria-expanded={templateOpen}>{templateOpen?'Hide':'Show'} message template</button>{templateOpen&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{EMAIL}</pre>}<button type="button" className="btn btn-secondary" onClick={()=>downloadText('student-complaint-template.txt',EMAIL)}>Download template</button></section>
      <section className="card"><h2>Private notes</h2><label htmlFor="case-notes">Notes for your own use (not transmitted)</label><textarea id="case-notes" rows={5} maxLength={4000} value={notes} onChange={(e)=>setNotes(e.target.value)} style={{width:'100%'}} placeholder="Record dates, receipt references and next steps; do not enter credentials or full account details."/><p>{notes.length}/4000 characters</p></section>
      <section className="card"><h2>Where to go next</h2><ol><li>Use the provider's published grievance channel and keep the ticket or acknowledgement.</li><li>For an education-related issue, ask the relevant institution's designated student support or grievance office which route applies.</li><li>For consumer disputes in India, verify the current official National Consumer Helpline and consumer commission procedures using government sources before filing.</li><li>If you suspect fraud or an immediate threat, contact the appropriate official cybercrime or law-enforcement channel; do not confront a suspected scammer.</li></ol></section>
      <section className="card"><h2>Export or reset</h2><p>Your preparation plan is generated locally in the browser and is not submitted to the provider or app.</p><button type="button" className="btn btn-primary" onClick={exportPlan}>Download case plan</button><button type="button" className="btn btn-secondary" onClick={()=>{setDone({});setNotes('');setFilter('');setStatus('review');}}>Reset checklist</button></section>
    </main>
  );
}
