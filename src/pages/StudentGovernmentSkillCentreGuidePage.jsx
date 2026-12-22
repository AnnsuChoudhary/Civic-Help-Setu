import { useMemo, useState } from 'react';

const GUIDE = {
  "n": 4569,
  "slug": "government-skill-training-centre-enrolment",
  "component": "StudentGovernmentSkillCentreGuidePage",
  "route": "/student-support/government-skill-training-centres",
  "title": "Student Government Skill Training Centre Discovery and Enrolment Guide",
  "subtitle": "Find government-supported skill-training routes, verify centre affiliation and understand enrolment, assessment and certification before committing.",
  "topics": [
    "District and sector search on official training portals",
    "Centre affiliation and course approval verification",
    "Eligibility, course duration and assessment",
    "Certification issuer and recognition scope",
    "Publicly funded versus fee-based course conditions"
  ],
  "steps": [
    "Search the official Skill India Digital or scheme portal using your district and preferred sector.",
    "Verify that the centre and exact course are currently listed or approved; a centre's general affiliation does not prove every course is approved.",
    "Read the eligibility, batch dates, attendance, assessment and certificate conditions from the current course notice.",
    "Confirm whether the course is publicly funded, has a fee, or has separate charges for materials, assessment or certification.",
    "Keep the enrolment acknowledgement and use the scheme or training provider's published grievance channel for missing classes, fee disputes or certificate delays."
  ],
  "checklist": [
    "Exact centre name and official centre identifier",
    "Course title, sector and qualification level",
    "Eligibility and batch dates in the current notice",
    "Fee and publicly funded status in writing",
    "Assessment method and certificate issuing body"
  ],
  "authorities": [
    {
      "name": "Skill India Digital Hub",
      "role": "Official digital platform for skill courses and learner services",
      "url": "https://www.skillindiadigital.gov.in/"
    },
    {
      "name": "National Skill Development Corporation",
      "role": "Skill ecosystem information and approved partner discovery",
      "url": "https://nsdcindia.org/"
    },
    {
      "name": "Ministry of Skill Development and Entrepreneurship",
      "role": "Central skill development policy and programme information",
      "url": "https://www.msde.gov.in/"
    }
  ],
  "warning": "A centre listing is not a guarantee of admission, free training, a job or a particular certificate. Funding and fees depend on the specific scheme, course, batch and learner eligibility.",
  "follow": "If a centre's approval, fee or course claims differ from the official record, keep the public listing and receipt and report it through the scheme's official grievance route. Do not upload identity documents to an unverified centre."
};

export default function StudentGovernmentSkillCentreGuidePage() {
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState([]);
  const [progress, setProgress] = useState('not-started');
  const [reminder, setReminder] = useState('');
  const authorities = useMemo(() => GUIDE.authorities.filter((item) =>
    `${item.name} ${item.role}`.toLowerCase().includes(query.trim().toLowerCase())
  ), [query]);
  const toggle = (item) => setChecked((current) => current.includes(item) ? current.filter((value) => value !== item) : [...current, item]);
  return (
    <main className="container section" aria-labelledby="guide-title">
      <header className="page-header">
        <p className="page-header-badge">Student public-service guide · Issue #4569</p>
        <h1 id="guide-title" className="page-header-title">{GUIDE.title}</h1>
        <p className="page-header-subtitle">{GUIDE.subtitle}</p>
        <p role="note">Official source review: 22 December 2026. Confirm the current notice, course or establishment status before acting.</p>
      </header>
      <section className="card" aria-labelledby="sources-title">
        <h2 id="sources-title">Official discovery portals</h2>
        <label htmlFor="portal-search">Search official sources</label>
        <input id="portal-search" className="input-field" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search portal or service" />
        <p aria-live="polite">{authorities.length} source(s) match your search.</p>
        <div className="card-grid">
          {authorities.map((item) => <article className="card" key={item.name}><h3>{item.name}</h3><p>{item.role}</p><a href={item.url} target="_blank" rel="noopener noreferrer">Open official portal</a></article>)}
        </div>
        {authorities.length === 0 && <p role="status">No source matches. Start from the relevant central or state department website and verify the current service route.</p>}
      </section>
      <section className="card" aria-labelledby="compare-title">
        <h2 id="compare-title">What to compare before applying</h2>
        <ul>{GUIDE.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <h3>Recommended steps</h3>
        <ol>{GUIDE.steps.map((step) => <li key={step}>{step}</li>)}</ol>
      </section>
      <section className="card" aria-labelledby="checklist-title">
        <h2 id="checklist-title">Personal verification checklist</h2>
        <p>Track what you have checked. Selections stay in this page session and are not sent to any portal.</p>
        {GUIDE.checklist.map((item) => <label className="checkbox-row" key={item}><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /><span>{item}</span></label>)}
        <p aria-live="polite">{checked.length} of {GUIDE.checklist.length} checks completed.</p>
      </section>
      <section className="card" aria-labelledby="followup-title">
        <h2 id="followup-title">Follow-up reminder</h2>
        <label htmlFor="progress">Progress status</label>
        <select id="progress" className="input-field" value={progress} onChange={(event) => setProgress(event.target.value)}>
          <option value="not-started">Not started</option><option value="verifying">Verifying official details</option><option value="ready">Ready to apply</option><option value="submitted">Application submitted</option><option value="follow-up">Follow-up required</option>
        </select>
        <label htmlFor="reminder">Private reminder (never enter passwords, OTPs or sensitive identifiers)</label>
        <textarea id="reminder" className="input-field" rows="3" value={reminder} onChange={(event) => setReminder(event.target.value)} placeholder="Record a non-sensitive next step" />
        <p role="status">Current status: {progress.replace('-', ' ')}. This page does not submit applications or store the reminder on a server.</p>
      </section>
      <section className="card" aria-labelledby="safety-title">
        <h2 id="safety-title">Important limitations and grievance route</h2>
        <p>{GUIDE.warning}</p><p>{GUIDE.follow}</p>
        <p>Rules, fees and service standards can vary by scheme, state/UT, provider and current batch. This guide is a starting point, not an eligibility or admission decision.</p>
      </section>
    </main>
  );
}
