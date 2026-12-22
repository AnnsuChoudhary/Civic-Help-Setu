import React, { useMemo, useState } from 'react';

// Issue #4534: Student Voter Registration and Electoral Literacy Guide for First-Time Voters
// The workspace is client-side only; it does not submit or persist personal data.
const GUIDE = {
  title: "Student Voter Registration and Electoral Literacy Guide for First-Time Voters",
  summary: "A non-partisan guide to checking eligibility, registration status and voting information.",
  officialSourceHint: "Election Commission of India and the relevant Chief Electoral Officer",
  tasks: [
  {
    id: 'task-1',
    phase: 'Before you start',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Important',
  },
  {
    id: 'task-2',
    phase: 'Verify information',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-3',
    phase: 'Prepare documents',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-4',
    phase: 'Submit safely',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-5',
    phase: 'Track progress',
    title: "Prepare documents currently required by the Election Commission",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-6',
    phase: 'Resolve issues',
    title: "Submit personal details only through official election channels",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-7',
    phase: 'Close the loop',
    title: "Keep the application reference number privately",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-8',
    phase: 'Protect your information',
    title: "Use official channels to track application status",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Important',
  },
  {
    id: 'task-9',
    phase: 'Before you start',
    title: "Check the final electoral roll before assuming registration is complete",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-10',
    phase: 'Verify information',
    title: "Verify polling station and permitted identification before polling day",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-11',
    phase: 'Prepare documents',
    title: "Learn to identify misinformation about dates, eligibility and polling",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-12',
    phase: 'Submit safely',
    title: "Respect the secret ballot and make an independent voting choice",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-13',
    phase: 'Track progress',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-14',
    phase: 'Resolve issues',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-15',
    phase: 'Close the loop',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Important',
  },
  {
    id: 'task-16',
    phase: 'Protect your information',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-17',
    phase: 'Before you start',
    title: "Prepare documents currently required by the Election Commission",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-18',
    phase: 'Verify information',
    title: "Submit personal details only through official election channels",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-19',
    phase: 'Prepare documents',
    title: "Keep the application reference number privately",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-20',
    phase: 'Submit safely',
    title: "Use official channels to track application status",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-21',
    phase: 'Track progress',
    title: "Check the final electoral roll before assuming registration is complete",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-22',
    phase: 'Resolve issues',
    title: "Verify polling station and permitted identification before polling day",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Important',
  },
  {
    id: 'task-23',
    phase: 'Close the loop',
    title: "Learn to identify misinformation about dates, eligibility and polling",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-24',
    phase: 'Protect your information',
    title: "Respect the secret ballot and make an independent voting choice",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-25',
    phase: 'Before you start',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-26',
    phase: 'Verify information',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-27',
    phase: 'Prepare documents',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-28',
    phase: 'Submit safely',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-29',
    phase: 'Track progress',
    title: "Prepare documents currently required by the Election Commission",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Important',
  },
  {
    id: 'task-30',
    phase: 'Resolve issues',
    title: "Submit personal details only through official election channels",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-31',
    phase: 'Close the loop',
    title: "Keep the application reference number privately",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-32',
    phase: 'Protect your information',
    title: "Use official channels to track application status",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-33',
    phase: 'Before you start',
    title: "Check the final electoral roll before assuming registration is complete",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-34',
    phase: 'Verify information',
    title: "Verify polling station and permitted identification before polling day",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-35',
    phase: 'Prepare documents',
    title: "Learn to identify misinformation about dates, eligibility and polling",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-36',
    phase: 'Submit safely',
    title: "Respect the secret ballot and make an independent voting choice",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Important',
  },
  {
    id: 'task-37',
    phase: 'Track progress',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-38',
    phase: 'Resolve issues',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-39',
    phase: 'Close the loop',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-40',
    phase: 'Protect your information',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-41',
    phase: 'Before you start',
    title: "Prepare documents currently required by the Election Commission",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-42',
    phase: 'Verify information',
    title: "Submit personal details only through official election channels",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-43',
    phase: 'Prepare documents',
    title: "Keep the application reference number privately",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Important',
  },
  {
    id: 'task-44',
    phase: 'Submit safely',
    title: "Use official channels to track application status",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-45',
    phase: 'Track progress',
    title: "Check the final electoral roll before assuming registration is complete",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-46',
    phase: 'Resolve issues',
    title: "Verify polling station and permitted identification before polling day",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-47',
    phase: 'Close the loop',
    title: "Learn to identify misinformation about dates, eligibility and polling",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-48',
    phase: 'Protect your information',
    title: "Respect the secret ballot and make an independent voting choice",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-49',
    phase: 'Before you start',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-50',
    phase: 'Verify information',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Important',
  },
  {
    id: 'task-51',
    phase: 'Prepare documents',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-52',
    phase: 'Submit safely',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-53',
    phase: 'Track progress',
    title: "Prepare documents currently required by the Election Commission",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-54',
    phase: 'Resolve issues',
    title: "Submit personal details only through official election channels",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-55',
    phase: 'Close the loop',
    title: "Keep the application reference number privately",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-56',
    phase: 'Protect your information',
    title: "Use official channels to track application status",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-57',
    phase: 'Before you start',
    title: "Check the final electoral roll before assuming registration is complete",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Important',
  },
  {
    id: 'task-58',
    phase: 'Verify information',
    title: "Verify polling station and permitted identification before polling day",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Standard',
  },
  {
    id: 'task-59',
    phase: 'Prepare documents',
    title: "Learn to identify misinformation about dates, eligibility and polling",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Relevant supporting record",
    priority: 'Standard',
  },
  {
    id: 'task-60',
    phase: 'Submit safely',
    title: "Respect the secret ballot and make an independent voting choice",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Written status update",
    priority: 'Standard',
  },
  {
    id: 'task-61',
    phase: 'Track progress',
    title: "Check eligibility using current Election Commission guidance",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Official notice or policy",
    priority: 'Standard',
  },
  {
    id: 'task-62',
    phase: 'Resolve issues',
    title: "Use the official electoral search to check whether you are already enrolled",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Dated correspondence",
    priority: 'Standard',
  },
  {
    id: 'task-63',
    phase: 'Close the loop',
    title: "Verify the correct constituency and polling part using official records",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Application or service reference",
    priority: 'Standard',
  },
  {
    id: 'task-64',
    phase: 'Protect your information',
    title: "Review the official Form 6 process for new voter registration",
    guidance: "Use the relevant official notice or published process for this step. Requirements can change, so verify the current instructions before acting.",
    evidence: "Receipt or acknowledgement",
    priority: 'Important',
  },
  ],
  sections: [
  { title: "Start with the official source", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Confirm eligibility and scope", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Prepare a clear record", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Protect personal information", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Use the designated channel", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Keep proof of submission", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Track the published timeline", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Ask for written clarification", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Use the correction process", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Escalate proportionately", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Check accessibility needs", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Avoid unofficial intermediaries", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Preserve original records", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Separate facts from assumptions", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Record the outcome", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Review the final document", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Close the request securely", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  { title: "Seek qualified help when needed", body: "Check the current instructions published by the responsible authority. Save the page title and date checked, and confirm that the process applies to your specific situation before submitting information." },
  ],
};

const STORAGE_NOTICE = 'This page does not send information to a server. Avoid entering sensitive identifiers, passwords, OTPs, full account numbers, or unnecessary personal details.';

function makeTextFile(filename, text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export function summariseChecklist(completed, total) {
  const safeTotal = Math.max(0, Number(total) || 0);
  const safeCompleted = Math.min(safeTotal, Math.max(0, Number(completed) || 0));
  return { completed: safeCompleted, total: safeTotal, remaining: safeTotal - safeCompleted, percent: safeTotal ? Math.round((safeCompleted / safeTotal) * 100) : 0 };
}

export default function StudentGuide4534() {
  const [checked, setChecked] = useState({});
  const [search, setSearch] = useState('');
  const [phase, setPhase] = useState('All');
  const [notes, setNotes] = useState('');
  const [expanded, setExpanded] = useState('Start with the official source');
  const [showTemplate, setShowTemplate] = useState(false);
  const [status, setStatus] = useState('Preparing');
  const done = GUIDE.tasks.filter((task) => checked[task.id]).length;
  const progress = summariseChecklist(done, GUIDE.tasks.length);
  const phases = ['All', ...new Set(GUIDE.tasks.map((task) => task.phase))];
  const visibleTasks = useMemo(() => GUIDE.tasks.filter((task) => {
    const matchesPhase = phase === 'All' || task.phase === phase;
    const matchesSearch = [task.title, task.phase, task.guidance, task.evidence].join(' ').toLowerCase().includes(search.toLowerCase());
    return matchesPhase && matchesSearch;
  }), [phase, search]);
  const toggleTask = (id) => setChecked((current) => ({ ...current, [id]: !current[id] }));
  const reset = () => { setChecked({}); setSearch(''); setPhase('All'); setNotes(''); setStatus('Preparing'); };
  const template = [
    'Subject: Request for guidance on Student Voter Registration and Electoral Literacy Guide for First-Time Voters', '',
    'Dear [designated office / helpdesk],', '',
    'I am seeking information about the published process for this matter. Please confirm the applicable procedure, current document requirements, official submission channel, expected timeline, and how I can track the request. Please also let me know whether any correction or accessibility support is available.', '',
    'I can provide relevant details through the verified official channel if required. Please share an acknowledgement or reference for this enquiry.', '',
    'Regards,', '[Name / preferred contact method]'
  ].join('\\n');
  const exportPlan = () => makeTextFile('student-guide-4534-checklist.txt', [
    GUIDE.title, GUIDE.summary, 'Status: ' + status, 'Progress: ' + progress.completed + '/' + progress.total, '',
    ...GUIDE.tasks.map((task) => (checked[task.id] ? '[x] ' : '[ ] ') + task.phase + ': ' + task.title),
    '', 'Notes (review before sharing):', notes, '', STORAGE_NOTICE
  ].join('\\n'));

  return (
    <main className="container student-guide" style={{ maxWidth: 1080, margin: '0 auto', padding: '2rem 1rem' }}>
      <header className="page-header">
        <p className="eyebrow">Student services and civic support · Issue #4534</p>
        <h1>{GUIDE.title}</h1>
        <p>{GUIDE.summary}</p>
      </header>
      <section className="card" role="note">
        <h2>Before using this guide</h2>
        <p>{STORAGE_NOTICE}</p>
        <p>Use the latest official instructions. This guide is an organisational aid, not an official application, legal opinion, eligibility decision or guarantee of an outcome. It does not contact an authority or submit a complaint for you.</p>
        <p><strong>Official starting point:</strong> {GUIDE.officialSourceHint}. Find the current page independently through the authority's verified website rather than relying on forwarded links.</p>
      </section>
      <section className="card">
        <h2>My preparation status</h2>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'1rem'}}>
          <label>Current status<select value={status} onChange={(event)=>setStatus(event.target.value)}><option>Preparing</option><option>Checking requirements</option><option>Documents ready</option><option>Submitted</option><option>Awaiting response</option><option>Resolved</option><option>Paused</option></select></label>
          <div><strong>{progress.completed} of {progress.total} steps complete</strong><progress value={progress.completed} max={progress.total} style={{width:'100%'}} aria-label="Checklist progress"/><span>{progress.percent}% · {progress.remaining} remaining</span></div>
        </div>
      </section>
      <section className="card">
        <h2>Guided checklist</h2>
        <p>Mark only the steps that you have actually completed. You can skip any item that does not apply.</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:'1rem'}}>
          <label>Search steps<input type="search" value={search} onChange={(event)=>setSearch(event.target.value)} placeholder="Search the checklist"/></label>
          <label>Filter by stage<select value={phase} onChange={(event)=>setPhase(event.target.value)}>{phases.map((value)=><option key={value}>{value}</option>)}</select></label>
        </div>
        <div style={{display:'grid',gap:'.75rem',marginTop:'1rem'}}>
          {visibleTasks.map((task)=><article key={task.id} className="card" style={{padding:'1rem'}}>
            <label style={{display:'flex',alignItems:'flex-start',gap:'.75rem'}}><input type="checkbox" checked={Boolean(checked[task.id])} onChange={()=>toggleTask(task.id)}/><span><strong>{task.phase}: {task.title}</strong><br/><span>{task.guidance}</span><br/><small>Keep: {task.evidence} · {task.priority}</small></span></label>
          </article>)}
          {!visibleTasks.length&&<p role="status">No checklist items match this filter.</p>}
        </div>
      </section>
      <section className="card">
        <h2>Process checkpoints</h2>
        <div style={{display:'grid',gap:'.5rem'}}>
          {GUIDE.sections.map((section)=><article key={section.title} style={{border:'1px solid var(--border-main, #ddd)',borderRadius:'.6rem',padding:'.85rem'}}>
            <button type="button" aria-expanded={expanded===section.title} onClick={()=>setExpanded(expanded===section.title?'':section.title)} style={{width:'100%',textAlign:'left',fontWeight:700}}>{section.title}</button>
            {expanded===section.title&&<p>{section.body}</p>}
          </article>)}
        </div>
      </section>
      <section className="card">
        <h2>Prepare a written enquiry</h2>
        <p>Ask the designated office to confirm the current procedure, required documents, submission channel and expected timeline. Do not include sensitive identifiers in an initial enquiry unless the official process requires them.</p>
        <button type="button" onClick={()=>setShowTemplate((value)=>!value)} aria-expanded={showTemplate}>{showTemplate?'Hide':'Show'} enquiry template</button>
        {showTemplate&&<pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{template}</pre>}
        <button type="button" onClick={()=>makeTextFile('student-guide-4534-enquiry.txt',template)}>Download enquiry template</button>
      </section>
      <section className="card">
        <h2>Private working notes</h2>
        <p>Notes remain in this page's current browser session and are not uploaded. Avoid sensitive personal data.</p>
        <label htmlFor="guide-notes-4534">Optional notes</label>
        <textarea id="guide-notes-4534" rows={5} maxLength={2500} value={notes} onChange={(event)=>setNotes(event.target.value)} style={{width:'100%'}} placeholder="Record non-sensitive reminders or questions."/>
        <small>{notes.length}/2500 characters</small>
      </section>
      <section className="card">
        <h2>Keep a reliable record</h2>
        <ul>
          <li>Save the official notice or policy version and the date you checked it.</li>
          <li>Keep a copy of the submitted request and its acknowledgement.</li>
          <li>Record the date, channel and reference number for each follow-up.</li>
          <li>Use verified contact details published by the responsible authority.</li>
          <li>Do not publish identity documents, private correspondence or another person's data.</li>
          <li>If an issue is urgent or safety-related, use the appropriate emergency or immediate support channel rather than waiting for a routine ticket.</li>
        </ul>
      </section>
      <section className="card">
        <h2>Export or reset this checklist</h2>
        <p>The export is generated locally. Review the file before saving or sharing it, especially if you added notes.</p>
        <button type="button" onClick={exportPlan}>Download preparation plan</button>
        <button type="button" onClick={reset}>Clear checklist and notes</button>
      </section>
    </main>
  );
}
