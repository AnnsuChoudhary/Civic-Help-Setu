import NoticeWatch from '../components/noticeWatch/NoticeWatch';
import CalendarPlanner from '../components/internshipCalendar/CalendarPlanner';
import { useMemo, useState } from 'react';

const GUIDE = {
  title: 'Student Public Internship Programme Application Calendar and Deadline Reminder Guide',
  intro:
    'Plan applications to public-sector internships using official notices and reminders you enter yourself. This page does not invent deadlines or submit applications.',
  steps: [
    "Use the ministry, department or public institution's own opportunity page and confirm the notice publication date, application window and contact details.",
    'Record the discipline, education stage, location, duration, eligibility and documents exactly as stated by the organiser.',
    'Enter a deadline in your own calendar only after checking the official notice. This guide does not send notifications or store personal data.',
    'When a published window closes, mark the opportunity expired and retain its notice link for reference; do not display it as open.',
  ],
  docs: [
    'Official internship notice and URL',
    'Published opening and closing dates',
    'Eligibility and selection instructions',
    'Required documents and submission method',
    'Personal calendar reminder entered from the official notice',
  ],
  sources: [
    ['Council of Scientific and Industrial Research', 'https://www.csir.res.in/'],
    ['Defence Research and Development Organisation', 'https://www.drdo.gov.in/'],
    ['Department of Science and Technology', 'https://dst.gov.in/'],
    ['Indian Council of Medical Research', 'https://www.icmr.gov.in/'],
  ],
  note: "This guide excludes PM Internship Scheme-specific material. Deadlines are not pre-filled; confirm every date on the issuing institution's current notice.",
};

export default function StudentInternshipCalendarGuidePage() {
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

      <CalendarPlanner />
      <NoticeWatch />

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
          a particular opportunity is available.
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