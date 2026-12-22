import React, { useMemo, useState } from 'react';

const RECORD_FIELDS = [
  { id: 'name', label: 'Name or spelling', owner: 'Candidate profile / employer record', proof: 'A supporting identity or education record, shared only through the official portal.' },
  { id: 'education', label: 'Education, qualification or passing year', owner: 'Candidate profile / institute verification', proof: 'The relevant marksheet, certificate or institute confirmation.' },
  { id: 'bank', label: 'Bank account or payment details', owner: 'Candidate profile / bank validation', proof: 'A bank-issued proof with unrelated balances and transactions hidden where permitted. Never share PIN, CVV or OTP.' },
  { id: 'contract', label: 'Contract, establishment or training details', owner: 'Employer / establishment and portal workflow', proof: 'The contract or offer reference and written confirmation from the employer.' },
  { id: 'attendance', label: 'Training dates, attendance or stipend record', owner: 'Employer / training establishment', proof: 'Attendance or stipend records and the month or period in dispute.' },
  { id: 'other', label: 'Other profile or application field', owner: 'Confirm with portal helpdesk', proof: 'A screenshot with personal identifiers masked and the exact field name.' },
];

const PORTALS = [
  { name: 'Apprenticeship India (NAPS)', url: 'https://www.apprenticeshipindia.gov.in/', note: 'Check current candidate and establishment workflows and helpdesk instructions.' },
  { name: 'National Apprenticeship Training Scheme (NATS)', url: 'https://nats.education.gov.in/', note: 'Check the current student portal and regional board guidance.' },
];

export default function ApprenticeshipCorrectionPlanner() {
  const [portal, setPortal] = useState('Apprenticeship India (NAPS)');
  const [field, setField] = useState('name');
  const [recordOwner, setRecordOwner] = useState('Not sure yet');
  const [reference, setReference] = useState('');
  const [status, setStatus] = useState('Not submitted');
  const [notes, setNotes] = useState('');
  const selected = useMemo(() => RECORD_FIELDS.find((item) => item.id === field) || RECORD_FIELDS[0], [field]);
  const correctionRoute = useMemo(() => ({
    name: 'Start with the candidate profile and official portal correction option. If the field is locked, request employer or institute verification.',
    education: 'Ask the institute to verify the qualification record if the portal requires institutional confirmation; then follow the candidate correction workflow.',
    bank: 'Check the portal bank-validation status and ask the bank / portal helpdesk which proof is accepted. Never send full credentials to an intermediary.',
    contract: 'Contact the employer or establishment authorised signatory first; ask whether the contract must be amended or re-submitted in the portal.',
    attendance: 'Request a period-wise attendance or stipend reconciliation from the establishment and retain the acknowledgement.',
    other: 'Use the portal helpdesk to identify the data owner before uploading documents or requesting a change.',
  })[field] || 'Confirm the record owner with the portal helpdesk.');
  const steps = [
    'Sign in only through the official portal and identify the exact field and record status.',
    'Check whether the field is editable by the candidate or locked after employer / institute verification.',
    'Ask the responsible record owner to initiate or approve the correction if the field is locked.',
    'Prepare the supporting proof listed below and mask unrelated personal information.',
    'Submit the correction through the official workflow and save its acknowledgement or ticket number.',
    'Recheck the profile and contract after approval; retain the before-and-after references securely.',
  ];
  const request = ['Subject: Request to correct apprenticeship portal record', '', 'Portal: ' + portal, 'Field requiring correction: ' + selected.label, 'Likely record owner: ' + (recordOwner === 'Not sure yet' ? selected.owner : recordOwner), 'Application / contract reference: ' + (reference.trim() || '[add reference]'), 'Current status: ' + status, '', 'I request guidance on the official correction workflow and the supporting document required. Please confirm whether the candidate, employer / establishment or institute must initiate the correction, and provide a ticket or acknowledgement reference.', '', 'Regards,', '[Candidate name and official portal contact]'].join('\n');
  const download = () => {
    const text = ['APPRENTICESHIP RECORD CORRECTION PLAN', 'Portal: ' + portal, 'Field: ' + selected.label, 'Record owner: ' + recordOwner, 'Reference: ' + reference, 'Status: ' + status, '', 'Suggested evidence: ' + selected.proof, 'Recommended route: ' + correctionRoute, '', ...steps.map((step, index) => (index + 1) + '. ' + step), '', 'Notes: ' + notes, '', request].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apprenticeship-record-correction-plan.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <section className="card" aria-labelledby="apprenticeship-correction-planner-title">
    <h2 id="apprenticeship-correction-planner-title">Apprenticeship profile and contract correction planner</h2>
    <p>Choose the portal and field first. The candidate, employer, establishment or institute may control different records; confirm the current workflow before submitting documents.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
      <label>Portal<select value={portal} onChange={(event) => setPortal(event.target.value)}>{PORTALS.map((item) => <option key={item.name}>{item.name}</option>)}</select></label>
      <label>Field to correct<select value={field} onChange={(event) => setField(event.target.value)}>{RECORD_FIELDS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label>Who controls the record?<select value={recordOwner} onChange={(event) => setRecordOwner(event.target.value)}>{['Not sure yet', 'Candidate', 'Employer / establishment', 'Institute / training provider', 'Portal helpdesk'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>Application / contract reference<input value={reference} maxLength="100" onChange={(event) => setReference(event.target.value)} placeholder="Do not enter Aadhaar or bank numbers" /></label>
      <label>Correction status<select value={status} onChange={(event) => setStatus(event.target.value)}>{['Not submitted', 'Evidence prepared', 'Submitted', 'Awaiting employer / institute', 'Awaiting portal response', 'Resolved', 'Rejected / needs clarification'].map((value) => <option key={value}>{value}</option>)}</select></label>
    </div>
    <h3>Evidence to prepare</h3><p>{selected.proof}</p><p><strong>Likely record owner:</strong> {selected.owner}</p>
    <h3>Recommended correction route for this field</h3><p>{correctionRoute}</p>
    <p>Before submitting, check that the portal is the genuine government domain, the field name matches the correction request and every uploaded document is relevant. Keep a copy of the acknowledgement and avoid duplicate submissions unless the helpdesk advises it.</p>
    <h3>Correction workflow</h3><ol>{steps.map((step) => <li key={step}>{step}</li>)}</ol>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.75rem' }}>{PORTALS.map((item) => <a key={item.name} href={item.url} target="_blank" rel="noreferrer">{item.name} ↗</a>)}</div>
    <label style={{ display: 'grid', gap: '.4rem', marginTop: '1rem' }}>Non-sensitive notes<textarea rows="3" maxLength="800" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record the date, ticket number and next action; do not paste identity documents." /></label>
    <button type="button" onClick={download}>Download correction plan and enquiry</button>
    <p><strong>Security:</strong> Never share your portal password, OTP, UPI PIN, CVV or full bank credentials with an intermediary.</p>
  </section>;
}
