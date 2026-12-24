import JourneyAnalytics from '../components/studentJourney/JourneyAnalytics';
import { useMemo, useState } from 'react';

const STEPS = [
  'Select the correct state and scheme from the current official notice; distinguish student submission from institution and department verification.',
  'Compare each requested document with the portal checklist, including validity dates, legibility, name consistency and institution certification.',
  'Follow the published institution and bank-validation process. Never share passwords, OTPs or full banking credentials.',
  'Save the official acknowledgement privately and check status only on the issuing portal.',
  "For delayed verification or returned claims, use the scheme's published helpdesk or grievance route."
];
const DOCUMENTS = [
  'Current state or department scheme notice',
  'Admission or enrolment proof if requested',
  'Fee receipt for the relevant academic period',
  'Institution verification or bonafide record if requested',
  'Other state-specific documents only where the notice asks'
];
const SOURCES = [
  ['National Scholarship Portal', 'https://scholarships.gov.in/'],
  ['myScheme', 'https://www.myscheme.gov.in/'],
  ['National Government Services Portal', 'https://services.india.gov.in/']
];

export default function StudentFeeReimbursementGuidePage() {
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState([]);
  const filtered = useMemo(() => STEPS.filter(step => step.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const toggle = item => setChecked(current => current.includes(item) ? current.filter(value => value !== item) : [...current, item]);

  return (
    <main className="container section" aria-labelledby="fee-guide-title">
      <header>
        <p className="page-header-badge">Student support guide</p>
        <h1 id="fee-guide-title" className="page-header-title">Student State Fee-Reimbursement Claim Checklist and Missing-Document Resolver</h1>
        <p className="page-header-subtitle">A claim-readiness workflow for post-admission fee reimbursement. This guide does not determine eligibility or guarantee payment.</p>
        <p role="note">General guidance only. Confirm current rules, dates and availability with the issuing authority.</p>
      </header>
      <section className="card">
        <h2>Resolve your next step</h2>
        <label htmlFor="fee-guide-search">Search claim guidance</label>
        <input id="fee-guide-search" className="input-field" type="search" value={query} onChange={event => setQuery(event.target.value)} />
        <ol>{filtered.map((step, index) => <li key={index}>{step}</li>)}</ol>
        {filtered.length === 0 && <p role="status">No matching guidance. Try another term.</p>}
      </section>
      <section className="card">
        <h2>Document readiness checklist</h2>
        <p aria-live="polite">{checked.length} of {DOCUMENTS.length} items ready. Selections stay in this page session only.</p>
        <ul>{DOCUMENTS.map(item => <li key={item}><label><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /> {item}</label></li>)}</ul>
        <button type="button" className="btn btn-secondary no-print" onClick={() => window.print()}>Print checklist</button>
      </section>
      <section className="card">
        <h2>Official starting points</h2>
        <p>Use the selected state's current notice as the source of truth. These portals are starting points, not confirmation that a particular scheme is open.</p>
        <ul>{SOURCES.map(([name, url]) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul>
        <p>Scheme-specific source review date: not yet recorded. Verify the current notice before acting.</p>
      </section>
      <JourneyAnalytics />
      <aside className="card" role="note">
        <h2>Privacy and eligibility</h2>
        <p>Do not enter Aadhaar, bank account numbers, passwords or OTPs here. The exact checklist must come from the selected state's current notice; no payment or eligibility guarantee is made.</p>
      </aside>
    </main>
  );
}
