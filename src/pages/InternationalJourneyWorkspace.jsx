import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import './InternationalJourneyWorkspace.css';

const guideModules = import.meta.glob('../data/international-journey-guides/*.js', { eager: true });
const guides = Object.fromEntries(
  Object.values(guideModules)
    .map((module) => module.default)
    .filter(Boolean)
    .map((guide) => [guide.id, guide]),
);

function getInitialChecks(items) {
  return Object.fromEntries(items.map((item) => [item.id, false]));
}

export default function InternationalJourneyWorkspace() {
  const { guideId } = useParams();
  const navigate = useNavigate();
  const guide = guides[guideId];
  const [checks, setChecks] = useState(() => guide ? getInitialChecks(guide.checklist) : {});
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [caseReference, setCaseReference] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const completed = Object.values(checks).filter(Boolean).length;
  const progress = guide?.checklist.length ? Math.round((completed / guide.checklist.length) * 100) : 0;
  const visibleSteps = useMemo(() => {
    if (!guide) return [];
    return guide.checklist.filter((item) => {
      const matchesFilter = filter === 'all' || (filter === 'done' ? checks[item.id] : !checks[item.id]);
      const query = search.trim().toLowerCase();
      const matchesSearch = !query || `${item.title} ${item.detail}`.toLowerCase().includes(query);
      return matchesFilter && matchesSearch;
    });
  }, [checks, filter, guide, search]);

  if (!guide) {
    return (
      <main className="ijw-shell">
        <div className="ijw-card" role="status">
          <h1>Guide not found</h1>
          <p>This journey may have moved or the link may be incomplete.</p>
          <Link to="/international-services">Browse international services</Link>
        </div>
      </main>
    );
  }

  const toggleStep = (id) => setChecks((current) => ({ ...current, [id]: !current[id] }));
  const resetChecklist = () => setChecks(getInitialChecks(guide.checklist));
  const summary = [
    guide.title,
    '',
    `Progress: ${completed} of ${guide.checklist.length} steps completed (${progress}%)`,
    ...guide.checklist.map((item) => `[${checks[item.id] ? 'x' : ' '}] ${item.title} — ${item.detail}`),
    '',
    caseReference ? `Private reference label: ${caseReference}` : '',
    notes ? `Personal notes: ${notes}` : '',
    '',
    'Verify all current requirements with the linked official authority. This checklist is general guidance, not a decision or legal advice.',
  ].filter(Boolean).join('\n');

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="ijw-shell">
      <nav className="ijw-breadcrumb" aria-label="Breadcrumb">
        <Link to="/international-services">International services</Link>
        <span aria-hidden="true">/</span>
        <span>{guide.shortTitle}</span>
      </nav>

      <header className="ijw-hero">
        <div className="ijw-eyebrow">CIVIC HELP SETU · GUIDED JOURNEY</div>
        <h1>{guide.title}</h1>
        <p>{guide.summary}</p>
        <div className="ijw-meta">
          <span><strong>Jurisdiction:</strong> {guide.jurisdiction}</span>
          <span><strong>Information status:</strong> General guidance</span>
          <span><strong>Review date:</strong> {guide.reviewDate || 'Not yet recorded'}</span>
        </div>
      </header>

      <section className="ijw-grid" aria-label="Journey workspace">
        <div className="ijw-main">
          <section className="ijw-card" aria-labelledby="ijw-checklist-heading">
            <div className="ijw-section-heading">
              <div>
                <div className="ijw-eyebrow">YOUR ACTION PLAN</div>
                <h2 id="ijw-checklist-heading">Preparation checklist</h2>
              </div>
              <button type="button" className="ijw-text-button" onClick={resetChecklist}>Reset progress</button>
            </div>
            <div className="ijw-progress-row">
              <div className="ijw-progress-track" role="progressbar" aria-label="Checklist progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}>
                <span style={{ width: `${progress}%` }} />
              </div>
              <strong>{progress}%</strong>
            </div>
            <p className="ijw-muted">{completed} of {guide.checklist.length} preparation steps completed. Progress stays in this page session and is not sent to a server.</p>

            <div className="ijw-filters">
              <label className="ijw-search-label">
                <span>Find a step</span>
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search checklist" />
              </label>
              <label>
                <span>Show</span>
                <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="all">All steps</option>
                  <option value="todo">To do</option>
                  <option value="done">Completed</option>
                </select>
              </label>
            </div>

            <ul className="ijw-checklist">
              {visibleSteps.map((item) => (
                <li key={item.id} className={checks[item.id] ? 'is-complete' : ''}>
                  <label>
                    <input type="checkbox" checked={Boolean(checks[item.id])} onChange={() => toggleStep(item.id)} />
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.detail}</small>
                      {item.caution && <em>{item.caution}</em>}
                    </span>
                  </label>
                </li>
              ))}
              {visibleSteps.length === 0 && <li className="ijw-empty">No checklist steps match this filter.</li>}
            </ul>
          </section>

          <section className="ijw-card" aria-labelledby="ijw-notes-heading">
            <div className="ijw-eyebrow">PRIVATE WORKING NOTES</div>
            <h2 id="ijw-notes-heading">Organise your next steps</h2>
            <p className="ijw-muted">Use a non-sensitive label only. Do not enter passport numbers, bank details, passwords, medical records, or other confidential identifiers.</p>
            <label className="ijw-field">
              <span>Reference label (optional)</span>
              <input maxLength="80" value={caseReference} onChange={(event) => setCaseReference(event.target.value)} placeholder="e.g. Exam application – spring intake" />
            </label>
            <label className="ijw-field">
              <span>Notes and follow-up questions</span>
              <textarea rows="4" maxLength="1200" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Record questions to ask the relevant authority…" />
            </label>
            <button type="button" className="ijw-primary-button" onClick={copySummary}> {copied ? 'Summary copied' : 'Copy checklist summary'} </button>
            <p className="ijw-muted" aria-live="polite">{copied ? 'The summary was copied to your clipboard.' : 'The summary includes checked steps and your notes; review it before sharing.'}</p>
          </section>
        </div>

        <aside className="ijw-side">
          <section className="ijw-card">
            <div className="ijw-eyebrow">OFFICIAL STARTING POINTS</div>
            <h2>Authority and source links</h2>
            <p className="ijw-muted">Links are provided as starting points. Confirm the correct jurisdiction, service and current instructions before acting.</p>
            <ul className="ijw-sources">
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} target="_blank" rel="noreferrer noopener">{source.name} <span aria-hidden="true">↗</span></a>
                  <span className="ijw-source-tag">{source.jurisdiction} · {source.type}</span>
                  <p>{source.purpose}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="ijw-card ijw-caution">
            <h2>Before you rely on a source</h2>
            <ul>
              <li>Check the issuing authority and whether the page applies to your location and situation.</li>
              <li>Check publication dates, current forms, fees, deadlines and appointment availability.</li>
              <li>Keep copies of submissions and official acknowledgements in a secure place.</li>
              <li>Do not pay an intermediary or share sensitive documents unless the authority confirms it is necessary.</li>
            </ul>
          </section>
          <button type="button" className="ijw-back-button" onClick={() => navigate('/international-services')}>← Back to international services</button>
        </aside>
      </section>
      <footer className="ijw-disclaimer">{guide.disclaimer || 'This tool provides general preparation guidance only. It does not determine eligibility, guarantee approval, replace professional advice, or provide emergency assistance.'}</footer>
    </main>
  );
}
