import React, { useMemo, useState } from 'react';

const SERVICE_STANDARDS = [
  { id: 'notice', title: 'Transparent recruitment notices', expectation: 'Publish role, employer, location, eligibility, compensation range where available, selection stages, deadlines and any student cost in a dated notice.' },
  { id: 'equal', title: 'Consistent and accessible communication', expectation: 'Use an official channel, provide reasonable notice, explain required documents and offer an accessible contact route for questions or accommodation requests.' },
  { id: 'privacy', title: 'Limited and secure student data handling', expectation: 'Collect only information needed for recruitment, explain the purpose and sharing, restrict access and avoid asking students to send credentials or OTPs.' },
  { id: 'fees', title: 'Written fee and refund policy', expectation: 'State whether any charge exists, its authority, amount, purpose, receipt process and refund route. Do not rely on verbal claims.' },
  { id: 'records', title: 'Documented selection and grievance process', expectation: 'Explain selection updates, correction requests, complaint contacts, acknowledgement method and how a student can escalate an unresolved issue.' },
];

const ESCALATION = [
  'Write to the official placement-cell email with the notice or event reference and a clear request.',
  'If there is no response, forward the earlier correspondence to the faculty placement coordinator or head of department.',
  'Use the institution registrar, student grievance redressal mechanism or designated grievance committee described in the current institutional policy.',
  'If the issue remains unresolved, check the applicable university or regulator grievance route and its current eligibility and filing instructions.',
];

export default function PlacementCellServiceTracker() {
  const [checked, setChecked] = useState([]);
  const [issueType, setIssueType] = useState('No response to a query');
  const [reference, setReference] = useState('');
  const [submittedOn, setSubmittedOn] = useState('');
  const [responseDue, setResponseDue] = useState('');
  const [details, setDetails] = useState('');
  const [logDate, setLogDate] = useState('');
  const [logAction, setLogAction] = useState('');
  const [updates, setUpdates] = useState([]);
  const score = useMemo(() => Math.round(checked.length / SERVICE_STANDARDS.length * 100), [checked]);
  const toggle = (id) => setChecked((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const timeline = submittedOn && responseDue ? Math.max(0, Math.ceil((new Date(responseDue + 'T00:00:00') - new Date(submittedOn + 'T00:00:00')) / 86400000)) : null;
  const addUpdate = () => { if (!logDate || !logAction.trim()) return; setUpdates((current) => [...current, { date: logDate, action: logAction.trim() }]); setLogAction(''); };
  const template = ['Subject: Request for placement-cell service clarification / grievance', '', 'Dear Placement Coordinator / Student Grievance Office,', '', 'I am writing about: ' + issueType, 'Recruitment / notice reference: ' + (reference.trim() || '[add reference]'), 'Date first raised: ' + (submittedOn || '[date]'), '', details.trim() || '[Describe the issue factually, including what response or correction is requested.]', '', 'Please acknowledge this request, identify the applicable published policy and share the expected response timeline and escalation contact.', '', 'Regards,', '[Name and student contact through an official channel]'].join('\n');
  const download = () => {
    const blob = new Blob([template + '\n\nStandards reviewed: ' + checked.join(', ') + '\n\nContact log:\n' + updates.map((entry) => entry.date + ' — ' + entry.action).join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'placement-cell-service-request.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <section className="card" aria-labelledby="placement-cell-tracker-title">
    <h2 id="placement-cell-tracker-title">Placement-cell service standards and escalation tracker</h2>
    <p>Use these standards as questions to compare with your institution's published placement policy. They are a student checklist, not a claim that every institution has identical service-level deadlines.</p>
    <p><strong>{score}% reviewed</strong> · {checked.length} of {SERVICE_STANDARDS.length} standards checked</p>
    <progress value={score} max="100" aria-label="Placement standards review progress" style={{ width: '100%' }} />
    {SERVICE_STANDARDS.map((item) => <label key={item.id} style={{ display: 'flex', gap: '.7rem', alignItems: 'flex-start', margin: '.8rem 0' }}>
      <input type="checkbox" checked={checked.includes(item.id)} onChange={() => toggle(item.id)} />
      <span><strong>{item.title}</strong><br />{item.expectation}</span>
    </label>)}
    <h3>Suggested escalation route</h3><ol>{ESCALATION.map((step) => <li key={step}>{step}</li>)}</ol>
    <p>Use the escalation route published by your own institution. Do not assume a regulator or external portal will accept every type of placement complaint.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
      <label>Issue type<select value={issueType} onChange={(event) => setIssueType(event.target.value)}>{['No response to a query', 'Unclear recruitment notice', 'Fee or refund concern', 'Data privacy concern', 'Selection process concern', 'Accessibility or accommodation concern', 'Other service issue'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Notice / ticket reference<input value={reference} maxLength="100" onChange={(event) => setReference(event.target.value)} placeholder="Non-sensitive reference only" /></label>
      <label>Date first raised<input type="date" value={submittedOn} onChange={(event) => setSubmittedOn(event.target.value)} /></label>
      <label>Response date stated by institution (if any)<input type="date" value={responseDue} min={submittedOn || undefined} onChange={(event) => setResponseDue(event.target.value)} /></label>
    </div>
    {timeline !== null && <p role="status">Time between the two dates: {timeline} calendar days. This is a date calculation, not an official service deadline.</p>}
    <h3>Contact and follow-up log</h3>
    <p>Record each contact so that a later escalation can refer to a clear timeline. Avoid adding private identifiers or sensitive documents.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(150px, .5fr) minmax(220px, 1fr) auto', gap: '.75rem', alignItems: 'end' }}>
      <label>Date<input type="date" value={logDate} onChange={(event) => setLogDate(event.target.value)} /></label>
      <label>Action / response<input value={logAction} maxLength="240" onChange={(event) => setLogAction(event.target.value)} placeholder="e.g. emailed placement coordinator" /></label>
      <button type="button" onClick={addUpdate} disabled={!logDate || !logAction.trim()}>Add log entry</button>
    </div>
    {updates.length > 0 && <ol aria-label="Placement grievance contact history">{updates.map((entry, index) => <li key={entry.date + entry.action + index}><strong>{entry.date}</strong> — {entry.action} <button type="button" onClick={() => setUpdates((current) => current.filter((_, itemIndex) => itemIndex !== index))} aria-label={'Remove log entry ' + (index + 1)}>Remove</button></li>)}</ol>}
    <label style={{ display: 'grid', gap: '.4rem' }}>Factual summary<textarea rows="4" maxLength="1200" value={details} onChange={(event) => setDetails(event.target.value)} placeholder="State what happened, when, which policy you checked and the outcome you are requesting." /></label>
    <button type="button" onClick={download}>Download written request</button>
  </section>;
}
