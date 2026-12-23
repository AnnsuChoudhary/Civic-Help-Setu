import React, { useMemo, useState } from 'react';

const ACCESS_PATHS = [
  { id: 'membership', title: 'Confirm membership route', detail: 'Find the branch or library authority that serves your address or student institution. Read its current membership categories, age or residency rules, fees, opening hours and renewal policy.' },
  { id: 'documents', title: 'Prepare only requested documents', detail: 'Check the official checklist before visiting. Libraries may ask for proof of identity, address, student status or a photograph; do not assume every branch asks for the same documents.' },
  { id: 'account', title: 'Activate the physical or digital account', detail: 'Keep the membership receipt or application reference. Ask whether a separate catalogue login, institutional single sign-on or library card number is needed.' },
  { id: 'catalogue', title: 'Locate digital resources', detail: 'Search the library catalogue and its e-resource page. Access may depend on membership class, campus network, institutional subscription, publisher licence or remote-access setup.' },
  { id: 'accessibility', title: 'Request accessible formats', detail: 'Tell the library which format or assistive-technology barrier prevents access. Ask for an accessible alternative and a ticket number; do not share medical information that is not required.' },
  { id: 'renewal', title: 'Maintain and renew access', detail: 'Record expiry dates, renewal windows, borrowing limits and return rules. Ask how to recover an account or report a lost card through the official helpdesk.' },
];

const STARTING_POINTS = [
  { name: 'National Digital Library of India', url: 'https://ndl.iitkgp.ac.in/', note: 'A national discovery platform; availability of a particular item or full text can vary.' },
  { name: 'e-PG Pathshala', url: 'https://epgp.inflibnet.ac.in/', note: 'Open postgraduate learning material across subject areas.' },
  { name: 'INFLIBNET', url: 'https://www.inflibnet.ac.in/', note: 'Check current programmes and institutional access arrangements.' },
];

export default function StudentLibraryAccessPlanner() {
  const [libraryType, setLibraryType] = useState('Public library');
  const [accessNeed, setAccessNeed] = useState('New membership');
  const [completed, setCompleted] = useState([]);
  const [question, setQuestion] = useState('');
  const [showResources, setShowResources] = useState(true);
  const steps = useMemo(() => ACCESS_PATHS.filter((step) =>
    accessNeed !== 'Digital access problem' || ['catalogue', 'accessibility', 'account'].includes(step.id)
  ), [accessNeed]);
  const progress = steps.length ? Math.round(steps.filter((step) => completed.includes(step.id)).length / steps.length * 100) : 0;
  const toggle = (id) => setCompleted((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const exportPlan = () => {
    const content = [
      'STUDENT LIBRARY ACCESS PLAN',
      'Library type: ' + libraryType,
      'Need: ' + accessNeed,
      'Progress: ' + progress + '%',
      '',
      ...steps.map((step) => (completed.includes(step.id) ? '[x] ' : '[ ] ') + step.title + '\n' + step.detail),
      '',
      'Question for the library: ' + (question.trim() || 'Not added'),
      '',
      'Verify current membership, fees and e-resource entitlements with the library. Never share passwords or OTPs.',
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'student-library-access-plan.txt';
    link.click();
    URL.revokeObjectURL(url);
  };
  return <section className="card" aria-labelledby="library-access-planner-title">
    <h2 id="library-access-planner-title">Practical library and digital-resource planner</h2>
    <p>Use this planner to prepare a branch visit or resolve an online access issue. Rules and subscriptions differ by library; confirm them with the library itself.</p>
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
      <label>Library type
        <select value={libraryType} onChange={(event) => setLibraryType(event.target.value)}>
          {['Public library', 'University / college library', 'Community or district library', 'Other'].map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label>What do you need?
        <select value={accessNeed} onChange={(event) => { setAccessNeed(event.target.value); setCompleted([]); }}>
          {['New membership', 'Renewal or account recovery', 'Digital access problem', 'Accessible format or assistive technology'].map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
    </div>
    <p><strong>{progress}% prepared</strong> · {steps.filter((step) => completed.includes(step.id)).length} of {steps.length} relevant steps complete</p>
    <progress value={progress} max="100" aria-label="Library access preparation progress" style={{ width: '100%' }} />
    <div style={{ display: 'grid', gap: '.75rem' }}>
      {steps.map((step) => <label key={step.id} style={{ display: 'flex', gap: '.7rem', alignItems: 'flex-start', padding: '.75rem', border: '1px solid var(--border-main,#ddd)', borderRadius: '.5rem' }}>
        <input type="checkbox" checked={completed.includes(step.id)} onChange={() => toggle(step.id)} />
        <span><strong>{step.title}</strong><br />{step.detail}</span>
      </label>)}
    </div>
    <label style={{ display: 'grid', gap: '.4rem', marginTop: '1rem' }}>Question to ask the librarian
      <textarea rows="3" maxLength="700" value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="e.g. Does my membership include remote access to subscribed journals?" />
    </label>
    <button type="button" onClick={() => setShowResources((value) => !value)} aria-expanded={showResources}> {showResources ? 'Hide' : 'Show'} open learning resources</button>
    {showResources && <ul>{STARTING_POINTS.map((resource) => <li key={resource.url}><a href={resource.url} target="_blank" rel="noreferrer">{resource.name}</a> — {resource.note}</li>)}</ul>}
    <p><strong>Account safety:</strong> Never give a helper your password, OTP, library PIN or remote-access credentials. Use only the library's published support channel.</p>
    <button type="button" onClick={exportPlan}>Download my library access plan</button>
  </section>;
}
