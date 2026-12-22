import React, { useMemo, useState } from 'react';

const WARNING_SIGNS = [
  { id: 'fee', label: 'A fee is demanded to secure an interview, offer letter or guaranteed job', level: 'high', advice: 'Pause before paying. Ask for the written policy, legal entity name, invoice and independently verifiable employer contact.' },
  { id: 'personal', label: 'The recruiter asks for OTPs, passwords, UPI PINs or remote access', level: 'critical', advice: 'Do not share credentials or install remote-access software. A legitimate hiring process does not need your banking PIN or OTP.' },
  { id: 'pressure', label: 'You are pressured to pay immediately or lose the offer', level: 'high', advice: 'Treat urgency as a warning sign. Verify the vacancy using the employer website and a contact number found independently.' },
  { id: 'domain', label: 'Email domain, website, job description or recruiter identity cannot be verified', level: 'medium', advice: 'Check spelling and domain ownership clues, company registration details and the employer careers page; do not rely on links supplied in the message.' },
  { id: 'documents', label: 'Original certificates or unnecessary identity/bank details are requested', level: 'high', advice: 'Ask why each document is needed, how it will be protected and whether a redacted copy is acceptable.' },
  { id: 'offer', label: 'Offer letter has no verifiable role, location, salary, reporting contact or terms', level: 'medium', advice: 'Request a complete written offer and confirm it directly with the employer through independently sourced channels.' },
  { id: 'campus', label: 'A campus intermediary claims the college has approved a payment but provides no notice', level: 'high', advice: 'Confirm the policy with the official placement-cell email and the institution grievance office, not a personal messaging account.' },
];

const SEVERITY = { critical: 4, high: 3, medium: 2 };
const EVIDENCE_ITEMS = [
  'Original recruitment message, email or job-post URL saved',
  'Employer and recruiter checked through an independently found contact',
  'Payment receipt, UPI transaction reference or bank complaint number saved (if applicable)',
  'Date, time, platform and contact details recorded',
  'Institution placement office notified through an official channel',
];

export default function PlacementFraudRiskChecker() {
  const [selected, setSelected] = useState([]);
  const [incident, setIncident] = useState('Not paid');
  const [notes, setNotes] = useState('');
  const [evidence, setEvidence] = useState([]);
  const [stage, setStage] = useState('Before payment');
  const assessment = useMemo(() => {
    const score = selected.reduce((sum, id) => {
      const item = WARNING_SIGNS.find((entry) => entry.id === id);
      return sum + (item ? SEVERITY[item.level] : 0);
    }, 0);
    const critical = selected.some((id) => WARNING_SIGNS.find((entry) => entry.id === id)?.level === 'critical');
    return { score, critical, count: selected.length, level: critical || score >= 7 ? 'High' : score >= 3 ? 'Elevated' : selected.length ? 'Caution' : 'No flags selected' };
  }, [selected]);
  const toggle = (id) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const nextSteps = incident === 'Money or data already shared'
    ? ['Contact your bank or payment provider immediately using its official app or number and ask about blocking or disputing the transaction.', 'If a cyber financial fraud occurred in India, promptly use the official cybercrime reporting channel and verify the current reporting instructions.', 'Preserve transaction IDs, messages, email headers, URLs and call details; do not delete the original evidence.', 'Inform the institution placement office in writing and ask for an incident reference.']
    : ['Do not pay or share credentials while the claim is unverified.', 'Verify the vacancy and recruiter through the employer website or a contact you locate independently.', 'Ask the placement cell for its written fee policy and approved recruitment notice.', 'Keep a copy of the message and record the date, channel and person contacted.'];
  const exportReport = () => {
    const lines = ['PLACEMENT RECRUITMENT SAFETY NOTES', 'Stage: ' + stage, 'Incident: ' + incident, 'Selected warning signs:', ...WARNING_SIGNS.filter((item) => selected.includes(item.id)).map((item) => '- ' + item.label), 'Risk indicator: ' + assessment.level, '', 'Evidence record:', ...EVIDENCE_ITEMS.map((item) => (evidence.includes(item) ? '[x] ' : '[ ] ') + item), '', 'Suggested next steps:', ...nextSteps.map((item, index) => (index + 1) + '. ' + item), '', 'Notes: ' + notes, '', 'This is a screening aid, not a legal finding. Verify reporting channels and preserve evidence.'];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'placement-recruitment-safety-notes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <section className="card" aria-labelledby="placement-fraud-checker-title">
    <h2 id="placement-fraud-checker-title">Recruitment fee and fraud risk check</h2>
    <p>Select only the warning signs you have actually encountered. The result is a precautionary indicator, not a conclusion that a person or company committed fraud.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
      <label>Current stage<select value={stage} onChange={(event) => setStage(event.target.value)}>{['Before payment', 'Offer received', 'Payment requested', 'Incident reported'].map((value) => <option key={value}>{value}</option>)}</select></label>
      <label>What has happened?<select value={incident} onChange={(event) => setIncident(event.target.value)}>{['Not paid', 'Money or data already shared', 'Unsure / still checking'].map((value) => <option key={value}>{value}</option>)}</select></label>
    </div>
    <fieldset style={{ border: 0, padding: 0, margin: '1rem 0' }}>
      <legend><strong>Warning signs observed</strong></legend>
      {WARNING_SIGNS.map((item) => <label key={item.id} style={{ display: 'flex', gap: '.65rem', alignItems: 'flex-start', margin: '.7rem 0' }}>
        <input type="checkbox" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
        <span>{item.label}</span>
      </label>)}
    </fieldset>
    <p role="status"><strong>Precaution level: {assessment.level}</strong> · {assessment.count} warning signs selected</p>
    {selected.length > 0 && <ul>{WARNING_SIGNS.filter((item) => selected.includes(item.id)).map((item) => <li key={item.id}>{item.advice}</li>)}</ul>}
    <h3>Recommended next steps</h3><ol>{nextSteps.map((step) => <li key={step}>{step}</li>)}</ol>
    <p><strong>India reporting:</strong> For suspected online financial fraud, contact your bank/payment provider immediately and use the official National Cyber Crime Reporting Portal. Confirm current helpline and reporting instructions on <a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">cybercrime.gov.in</a>. For a non-cyber consumer grievance, check the <a href="https://consumerhelpline.gov.in/" target="_blank" rel="noreferrer">National Consumer Helpline</a> process. Whether a channel applies depends on the facts.</p>
    <fieldset style={{ border: 0, padding: 0, margin: '1rem 0' }}>
      <legend><strong>Evidence preservation checklist</strong></legend>
      <p>Keep original files where safe. Do not edit screenshots or publish another person's private information.</p>
      {EVIDENCE_ITEMS.map((item) => <label key={item} style={{ display: 'flex', gap: '.6rem', margin: '.55rem 0' }}>
        <input type="checkbox" checked={evidence.includes(item)} onChange={() => setEvidence((current) => current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item])} />
        <span>{item}</span>
      </label>)}
    </fieldset>
    <label style={{ display: 'grid', gap: '.4rem' }}>Non-sensitive incident notes<textarea rows="3" maxLength="1000" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record dates and reference numbers only; do not paste account numbers or identity documents." /></label>
    <button type="button" onClick={exportReport}>Download safety notes</button>
  </section>;
}
