import { useMemo, useState } from 'react';

const GUIDE = {
  "n": 4571,
  "slug": "career-fair-registration",
  "component": "StudentCareerFairRegistrationGuidePage",
  "route": "/student-support/career-fair-registration",
  "title": "Student Career Fair and Government Employment Exchange Registration Guide",
  "subtitle": "Discover public employment exchanges and career-fair notices, prepare a profile, and verify participating employers before sharing information.",
  "kind": "directory",
  "topics": [
    "Government employment exchange registration",
    "Career-fair notice verification",
    "Profile update and follow-up"
  ],
  "steps": [
    "Open the National Career Service portal and confirm that the registration route is active for your state or Union Territory.",
    "Create or update a profile only on the official portal; use your own email and mobile number and keep credentials private.",
    "For a career fair, verify the organiser, venue or online platform, date, participating employers and eligibility from the original notice.",
    "Check whether an opportunity is publicly funded, paid, fee-based or employer-led before enrolling or travelling.",
    "Save the acknowledgement number privately and use the portal or published helpdesk for corrections and follow-up."
  ],
  "checklist": [
    "Current CV or education details, if requested by the official registration flow",
    "A working email and phone number that you control",
    "Original career-fair notice and organiser details",
    "Questions about accessibility, language, venue and interview format"
  ],
  "authorities": [
    {
      "name": "National Career Service (NCS)",
      "role": "Central employment-service portal and career-centre directory",
      "url": "https://www.ncs.gov.in/"
    },
    {
      "name": "NCS Career Centre Directory",
      "role": "Verify public career-centre listings and local contact routes",
      "url": "https://www.ncs.gov.in/career-center"
    },
    {
      "name": "Directorate General of Employment",
      "role": "Employment-service policy and official information",
      "url": "https://dge.gov.in/"
    }
  ],
  "warning": "A listing or fair announcement is not a job offer. No vacancy, stipend, interview, placement or admission is guaranteed. Do not pay an unverified recruiter or share OTPs, passwords, bank details or original certificates.",
  "follow": "If a listing is inaccurate or inaccessible, retain its public URL and report the issue through the NCS help or the named organiser's official grievance channel. Do not publish a student profile or private contact details."
};

export default function StudentCareerFairRegistrationGuidePage() {
  const [search, setSearch] = useState('');
  const [checked, setChecked] = useState([]);
  const [stage, setStage] = useState('not-started');
  const [notes, setNotes] = useState('');
  const [noticeUrl, setNoticeUrl] = useState('');

  const matches = useMemo(() => GUIDE.authorities.filter((item) =>
    `${item.name} ${item.role}`.toLowerCase().includes(search.trim().toLowerCase())
  ), [search]);

  const toggleItem = (item) => setChecked((current) =>
    current.includes(item) ? current.filter((entry) => entry !== item) : [...current, item]
  );

  return (
    <main className="container section" aria-labelledby="student-guide-title">
      <header className="page-header">
        <p className="page-header-badge">Student public-service guide · Issue #4571</p>
        <h1 id="student-guide-title" className="page-header-title">{GUIDE.title}</h1>
        <p className="page-header-subtitle">{GUIDE.subtitle}</p>
        <p role="note">Source review date: 22 December 2026. Verify the current notice and jurisdiction before acting; directory entries and service rules can change.</p>
      </header>

      <section className="card" aria-labelledby="directory-title">
        <h2 id="directory-title">Official starting points</h2>
        <label htmlFor="authority-search">Find an authority or portal</label>
        <input id="authority-search" className="input-field" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name or service" />
        <p aria-live="polite">{matches.length} official starting point(s) match.</p>
        <div className="card-grid">
          {matches.map((authority) => (
            <article className="card" key={authority.name}>
              <h3>{authority.name}</h3>
              <p>{authority.role}</p>
              <a href={authority.url} target="_blank" rel="noopener noreferrer">Open official website</a>
            </article>
          ))}
        </div>
        {matches.length === 0 && <p role="status">No matching source. Use the official department directory for your state or Union Territory rather than relying on an unverified third-party listing.</p>}
      </section>

      <section className="card" aria-labelledby="steps-title">
        <h2 id="steps-title">Registration and verification workflow</h2>
        <ol>{GUIDE.steps.map((step) => <li key={step}>{step}</li>)}</ol>
        <h3>Before you begin</h3>
        <ul>{GUIDE.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
        <label htmlFor="notice-url">Public notice or directory URL (optional)</label>
        <input id="notice-url" className="input-field" type="url" value={noticeUrl} onChange={(event) => setNoticeUrl(event.target.value)} placeholder="https://…" />
        <p>Use this field only as a local reference while reviewing a public notice. It is not submitted to Civic Help Setu.</p>
      </section>

      <section className="card" aria-labelledby="checklist-title">
        <h2 id="checklist-title">Preparation checklist</h2>
        <p>Tick items as you prepare. Your selections remain in this page session only.</p>
        {GUIDE.checklist.map((item) => (
          <label className="checkbox-row" key={item}>
            <input type="checkbox" checked={checked.includes(item)} onChange={() => toggleItem(item)} />
            <span>{item}</span>
          </label>
        ))}
        <p aria-live="polite">{checked.length} of {GUIDE.checklist.length} preparation items complete.</p>
      </section>

      <section className="card" aria-labelledby="followup-title">
        <h2 id="followup-title">Follow-up record</h2>
        <label htmlFor="application-stage">Your private progress marker</label>
        <select id="application-stage" className="input-field" value={stage} onChange={(event) => setStage(event.target.value)}>
          <option value="not-started">Not started</option>
          <option value="checking">Checking official details</option>
          <option value="registered">Registered / enquiry sent</option>
          <option value="follow-up">Follow-up needed</option>
          <option value="closed">No further action</option>
        </select>
        <label htmlFor="followup-notes">Private reminder (do not enter passwords, OTPs, identity numbers or sensitive documents)</label>
        <textarea id="followup-notes" className="input-field" rows="4" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="e.g. Verify the organiser's latest notice before travelling" />
        <p role="status">Progress: {stage.replace('-', ' ')}. Notes and checklist are held only in this page session; no application or complaint is submitted.</p>
      </section>

      <section className="card" aria-labelledby="safety-title">
        <h2 id="safety-title">Important safeguards</h2>
        <p>{GUIDE.warning}</p>
        <p>{GUIDE.follow}</p>
        <p>Paid services and publicly funded services may have different eligibility, costs and conditions. Check the original scheme or organiser notice; do not assume a listing is current.</p>
      </section>
    </main>
  );
}
