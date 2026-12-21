import { useMemo, useState } from 'react';
import './InternationalSupportHub.css';

const modules = import.meta.glob('../data/international-support/*.js', { eager: true });
const TOPICS = Object.values(modules).map((module) => module.default).filter(Boolean).sort((a, b) => a.issue - b.issue);
const CATEGORIES = ['All topics', ...new Set(TOPICS.map((topic) => topic.category))];

export default function InternationalSupportHub() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All topics');
  const [destination, setDestination] = useState('');
  const [selectedId, setSelectedId] = useState(TOPICS[0].id);
  const [completed, setCompleted] = useState({});
  const [notes, setNotes] = useState('');

  const filteredTopics = useMemo(() => TOPICS.filter((topic) => {
    const matchesCategory = category === 'All topics' || topic.category === category;
    const text = `${topic.title} ${topic.summary} ${topic.category}`.toLowerCase();
    return matchesCategory && text.includes(query.trim().toLowerCase());
  }), [category, query]);

  const selected = TOPICS.find((topic) => topic.id === selectedId) || TOPICS[0];
  if (!selected) return <main className="ish-page"><h1>International support journeys are being added</h1><p>Please check back after the topic contributions are merged.</p></main>;
  const selectedTasks = selected.tasks || [];
  const checked = completed[selected.id] || [];
  const progress = selectedTasks.length ? Math.round((checked.length / selectedTasks.length) * 100) : 0;
  const resources = selected.resources || [];

  const toggleTask = (task) => {
    setCompleted((current) => {
      const existing = current[selected.id] || [];
      const next = existing.includes(task) ? existing.filter((item) => item !== task) : [...existing, task];
      return { ...current, [selected.id]: next };
    });
  };

  const selectTopic = (id) => {
    setSelectedId(id);
    setNotes('');
  };

  return (
    <main className="ish-page">
      <header className="ish-hero">
        <div className="ish-eyebrow">CIVIC HELP SETU · INTERNATIONAL SUPPORT</div>
        <h1>International support navigator</h1>
        <p>Find official starting points and prepare the next steps for common cross-border situations. Choose a topic to open its guided checklist.</p>
        <div className="ish-hero-meta"><span>25 guided journeys</span><span>Mobile-friendly</span><span>No account details required</span></div>
      </header>

      <section className="ish-search-panel" aria-label="Find a support journey">
        <label htmlFor="ish-search">Search journeys</label>
        <input id="ish-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try: transcript, legal aid, bank, child travel…" />
        <label htmlFor="ish-category">Filter by service</label>
        <select id="ish-category" value={category} onChange={(event) => setCategory(event.target.value)}>
          {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <label htmlFor="ish-destination">Destination country or region (optional)</label>
        <input id="ish-destination" value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="Enter a country or region to guide your own research" />
        <p className="ish-hint">The destination field helps you organise your research; it does not automatically verify country-specific rules.</p>
      </section>

      <div className="ish-layout">
        <aside className="ish-topic-list" aria-label="Available support journeys">
          <div className="ish-list-heading"><h2>Journeys</h2><span>{filteredTopics.length} found</span></div>
          {filteredTopics.length === 0 ? <p className="ish-empty">No journeys match. Try another search or service filter.</p> : filteredTopics.map((topic) => (
            <button type="button" key={topic.id} className={topic.id === selected.id ? 'ish-topic-button is-selected' : 'ish-topic-button'} onClick={() => selectTopic(topic.id)} aria-pressed={topic.id === selected.id}>
              <span className="ish-topic-category">{topic.category} · #{topic.issue}</span>
              <strong>{topic.title}</strong>
              <span className="ish-topic-summary">{topic.summary}</span>
            </button>
          ))}
        </aside>

        <section className="ish-workspace" aria-live="polite">
          <div className="ish-workspace-top">
            <div><span className="ish-topic-category">ISSUE #{selected.issue} · {selected.category}</span><h2>{selected.title}</h2><p>{selected.summary}</p></div>
            <div className="ish-progress" aria-label={`${progress}% checklist complete`}><strong>{progress}%</strong><span>prepared</span></div>
          </div>

          <label className="ish-destination-label" htmlFor="ish-active-destination">Destination being researched</label>
          <input id="ish-active-destination" value={destination} onChange={(event) => setDestination(event.target.value)} placeholder="Country or region" />

          <div className="ish-checklist-heading"><h3>Preparation checklist</h3><span>{checked.length} of {selectedTasks.length} completed</span></div>
          <div className="ish-progress-track"><span style={{ width: `${progress}%` }} /></div>
          <ul className="ish-checklist">
            {selectedTasks.map((task) => <li key={task}><label><input type="checkbox" checked={checked.includes(task)} onChange={() => toggleTask(task)} /><span>{task}</span></label></li>)}
          </ul>

          <div className="ish-source-section">
            <div className="ish-checklist-heading"><h3>Official starting points</h3><span>Confirm destination applicability</span></div>
            <p className="ish-source-warning">These are general official or intergovernmental entry points, not a verified list of the competent authority for your destination. Check the relevant country, agency and current procedure before acting.</p>
            <div className="ish-resource-list">
              {resources.map((resource) => <a key={resource.url} href={resource.url} target="_blank" rel="noopener noreferrer"><strong>{resource.name}</strong><span>{resource.jurisdiction} · {resource.note}</span></a>)}
            </div>
            <p className="ish-verification">Source verification: destination-specific applicability has not yet been verified. Check the source’s current page and record the date of your own verification before relying on it.</p>
          </div>

          <div className="ish-notes-section">
            <label htmlFor="ish-notes">Private preparation notes (this session only)</label>
            <textarea id="ish-notes" rows="4" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Write non-sensitive questions or next steps. Do not enter identity numbers, passwords, account details or medical records." />
            <p>Notes and checklist progress remain in this browser session and are not submitted to a server.</p>
          </div>

          <div className="ish-caution"><strong>Important boundary</strong><p>{selected.caution}</p><p>This navigator provides general information only. It does not determine eligibility, guarantee approval, provide legal or tax advice, or replace instructions from an official authority. For urgent danger, contact local emergency services.</p></div>
        </section>
      </div>
    </main>
  );
}
