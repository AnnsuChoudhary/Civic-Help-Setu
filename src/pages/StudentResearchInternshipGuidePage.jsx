import AccessMap from '../components/internshipAccess/AccessMap';
import ApprovedExplanations from '../components/educationRules/ApprovedExplanations';
import { useMemo, useState } from 'react';

const GUIDE = {
  title: 'Student Research Internship and Public Laboratory Access Discovery',
  intro:
    'Find official research internship notices and understand eligibility, supervisor approval, laboratory safety and research ethics before applying.',
  steps: [
    'Check the official careers, student opportunities or internship page of the public research institution; confirm the notice is current and intended for students.',
    'Read discipline, degree-stage, marks or experience requirements, application documents and whether a faculty or institution recommendation is needed.',
    'Ask about supervisor approval, induction, personal protective equipment, permitted activities, data handling and safety training before laboratory access.',
    'Review institutional rules for human participants, animals, biosafety, data confidentiality, authorship and publication before beginning work.',
  ],
  docs: [
    'Official internship or visitor notice',
    'CV and academic record if requested',
    'Institution recommendation if required',
    'Research interest statement or proposal if requested',
    'Supervisor approval and safety induction record',
  ],
  sources: [
    ['Council of Scientific and Industrial Research', 'https://www.csir.res.in/'],
    ['Defence Research and Development Organisation', 'https://www.drdo.gov.in/'],
    ['Department of Science and Technology', 'https://dst.gov.in/'],
    ['Indian Council of Medical Research', 'https://www.icmr.gov.in/'],
  ],
  note: 'This guide excludes PM Internship Scheme-specific material. Do not assume a laboratory accepts walk-ins or that an old internship notice is still open.',
};

export default function StudentResearchInternshipGuidePage() {
  const [q, setQ] = useState('');
  const [checked, setChecked] = useState([]);
  const steps = useMemo(
    () =>
      GUIDE.steps.filter((s) =>
        s.toLowerCase().includes(q.trim().toLowerCase())
      ),
    [q]
  );
  const toggle = (item) =>
    setChecked((v) =>
      v.includes(item) ? v.filter((x) => x !== item) : [...v, item]
    );

  return (
    <main className="container section" aria-labelledby="student-guide-title">
      <header>
        <p className="page-header-badge">Student support guide</p>
        <h1 id="student-guide-title" className="page-header-title">
          {GUIDE.title}
        </h1>
        <p className="page-header-subtitle">{GUIDE.intro}</p>
        <p role="note">
          General guidance only. Confirm current rules, dates and availability
          with the issuing authority.
        </p>
      </header>
      <AccessMap />
      <ApprovedExplanations />
      <section className="card">
        <h2>Search guidance</h2>
        <label htmlFor="student-guide-search">Filter process steps</label>
        <input
          id="student-guide-search"
          className="input-field"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <ol>
          {steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        {!steps.length && (
          <p role="status">No matching guidance. Try another term.</p>
        )}
      </section>
      <section className="card">
        <h2>Preparation checklist</h2>
        <p aria-live="polite">
          {checked.length} of {GUIDE.docs.length} items ready. Selections stay in
          this page session only.
        </p>
        <ul>
          {GUIDE.docs.map((item) => (
            <li key={item}>
              <label>
                <input
                  type="checkbox"
                  checked={checked.includes(item)}
                  onChange={() => toggle(item)}
                />{' '}
                {item}
              </label>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="btn btn-secondary no-print"
          onClick={() => window.print()}
        >
          Print checklist
        </button>
      </section>
      <section className="card">
        <h2>Official starting points</h2>
        <p>
          Use these sites to locate current notices. A portal link does not prove
          that a specific opportunity or facility is available.
        </p>
        <ul>
          {GUIDE.sources.map(([name, url]) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {name}
              </a>
            </li>
          ))}
        </ul>
        <p>
          Scheme-specific source review date: not yet recorded. Verify the
          current notice before acting.
        </p>
      </section>
      <aside className="card" role="note">
        <h2>Important</h2>
        <p>{GUIDE.note}</p>
      </aside>
    </main>
  );
}