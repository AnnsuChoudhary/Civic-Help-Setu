import { useMemo, useState } from 'react';

const GUIDE = {
  title: "Student Nutrition and Public Meal-Support Programme Access Guide",
  intro: "Understand which public authority administers a meal or nutrition service, how local availability is confirmed and where service denial can be raised.",
  sections: [
    { title: "Identify the service setting", body: "School meals, hostel meals, community nutrition services and local-body programmes have different administrators and operating rules." },
    { title: "Separate scheme rules from local delivery", body: "A national or state guideline does not prove that a particular campus, hostel or centre currently provides a service. Confirm with the local administrator." },
    { title: "Raise a service concern", body: "Record the institution or centre, date, type of service issue and the response received. Use the department's published grievance channel." },
    { title: "Residential and remote institutions", body: "Ask the institution and district-level department which delivery arrangement applies, including any published alternative for remote locations." }
  ],
  checklist: [
    "Institution or centre name and responsible department",
    "Date and concise description of the service issue",
    "Relevant public notice or guideline, if available",
    "Acknowledgement number for a submitted grievance"
  ],
  sources: [
    { name: "Ministry of Education", url: "https://www.education.gov.in/" },
    { name: "Ministry of Women and Child Development", url: "https://wcd.gov.in/" },
    { name: "myScheme", url: "https://www.myscheme.gov.in/" }
  ],
  safetyNote: "This guide does not assess health, nutrition status or dietary needs. Local service availability must be confirmed with the responsible institution or department."
};

export default function StudentNutritionSupportGuidePage() {
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState([]);
  const [stateName, setStateName] = useState('');
  const visibleSections = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    if (!term) return GUIDE.sections;
    return GUIDE.sections.filter(({ title, body }) =>
      `${title} ${body}`.toLocaleLowerCase().includes(term)
    );
  }, [query]);

  const toggleItem = (item) => {
    setChecked((current) => current.includes(item)
      ? current.filter((entry) => entry !== item)
      : [...current, item]);
  };

  const printChecklist = () => {
    window.print();
  };

  return (
    <main className="container section student-guide" aria-labelledby="student-guide-title">
      <header className="student-guide__header">
        <p className="page-header-badge">Student support guide</p>
        <h1 id="student-guide-title" className="page-header-title">{GUIDE.title}</h1>
        <p className="page-header-subtitle">{GUIDE.intro}</p>
        <p className="student-guide__notice" role="note">
          Information status: general guidance only. Confirm current rules, dates and availability with the issuing authority.
        </p>
      </header>

      <section className="student-guide__panel" aria-labelledby="guide-filter-title">
        <h2 id="guide-filter-title">Find the guidance you need</h2>
        <label htmlFor="student-guide-search">Search this guide</label>
        <input
          id="student-guide-search"
          className="input-field"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search steps, rules or documents"
        />
        <label htmlFor="student-guide-state">State or union territory (optional)</label>
        <input
          id="student-guide-state"
          className="input-field"
          type="text"
          value={stateName}
          onChange={(event) => setStateName(event.target.value)}
          placeholder="Enter a location to use when contacting the authority"
          autoComplete="off"
        />
        <p className="student-guide__hint">
          {stateName.trim()
            ? `Location noted for your own reference: ${stateName.trim()}. This guide does not infer local availability.`
            : 'Location is optional and is not used to determine eligibility.'}
        </p>
      </section>

      <section aria-labelledby="student-guide-steps-title">
        <div className="student-guide__section-heading">
          <h2 id="student-guide-steps-title">Understand the process</h2>
          <span>{visibleSections.length} of {GUIDE.sections.length} topics</span>
        </div>
        {visibleSections.length ? (
          <div className="grid-2 student-guide__grid">
            {visibleSections.map((section) => (
              <article className="card student-guide__card" key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.body}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="student-guide__empty" role="status">No guidance matches that search. Try a different term or clear the search.</p>
        )}
      </section>

      <section className="student-guide__panel" aria-labelledby="student-guide-checklist-title">
        <div className="student-guide__section-heading">
          <div>
            <h2 id="student-guide-checklist-title">Your preparation checklist</h2>
            <p className="student-guide__hint">Tick items as you prepare. Your selections stay in this page session only.</p>
          </div>
          <span aria-live="polite">{checked.length} / {GUIDE.checklist.length} ready</span>
        </div>
        <ul className="student-guide__checklist">
          {GUIDE.checklist.map((item) => (
            <li key={item}>
              <label>
                <input
                  type="checkbox"
                  checked={checked.includes(item)}
                  onChange={() => toggleItem(item)}
                />
                <span>{item}</span>
              </label>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn-secondary no-print" onClick={printChecklist}>
          Print checklist
        </button>
      </section>

      <section className="student-guide__panel" aria-labelledby="student-guide-sources-title">
        <h2 id="student-guide-sources-title">Official starting points</h2>
        <p>Use these issuing-authority websites to locate the latest programme notice or service instructions. A portal link is not evidence that a specific call or facility is currently available.</p>
        <ul className="student-guide__sources">
          {GUIDE.sources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>
            </li>
          ))}
        </ul>
        <p className="student-guide__hint">Source review date: not yet recorded for a scheme-specific listing. Verify the notice date and status on the source website before acting.</p>
      </section>

      <aside className="student-guide__warning" role="note" aria-label="Important guidance">
        <h2>Important</h2>
        <p>{GUIDE.safetyNote}</p>
      </aside>
    </main>
  );
}
