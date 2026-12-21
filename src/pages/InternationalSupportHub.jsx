import { useMemo, useState } from 'react';
import './InternationalSupportHub.css';

const modules = import.meta.glob('../data/international-support/*.js', { eager: true });
const TOPICS = Object.values(modules)
  .map((module) => module.default)
  .filter((topic) => topic && topic.id && topic.title)
  .sort((a, b) => a.issue - b.issue);

const CATEGORIES = ['All topics', ...new Set(TOPICS.map((topic) => topic.category).filter(Boolean))];

const safeUrl = (value) => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
};

const buildPlan = (topic, checked, destination, notes, answers = {}) => {
  const tasks = topic.tasks || [];
  const lines = [
    'CIVIC HELP SETU — INTERNATIONAL SUPPORT PLAN',
    topic.title,
    `Issue: #${topic.issue}`,
    `Category: ${topic.category || 'General'}`,
    `Destination research: ${destination.trim() || 'Not specified'}`,
    '',
    'PREPARATION CHECKLIST',
    ...tasks.map((task) => `${checked.includes(task) ? '[x]' : '[ ]'} ${task}`),
    '',
    'GUIDED INTAKE RESPONSES',
    ...((topic.workflow?.fields || []).map((field) => `- ${field.label}: ${answers[field.id] || 'Not provided'}`)),
    '',
    'DOCUMENTS TO PREPARE',
    ...((topic.workflow?.documents || []).map((item) => `- ${item}`)),
    '',
    'NEXT STEPS',
    ...((topic.workflow?.actions || []).map((item) => `- ${item}`)),
    '',
    'OFFICIAL STARTING POINTS',
    ...(topic.resources || []).map((resource) => `- ${resource.name}: ${resource.url}`),
    '',
    'PERSONAL NOTES',
    notes.trim() || 'No notes added.',
    '',
    'Verify current destination-specific rules with the competent authority.'
  ];
  return lines.join('\n');
};

export default function InternationalSupportHub() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All topics');
  const [destination, setDestination] = useState('');
  const [selectedId, setSelectedId] = useState(TOPICS[0]?.id || '');
  const [completed, setCompleted] = useState({});
  const [notes, setNotes] = useState('');
  const [workflowAnswers, setWorkflowAnswers] = useState({});
  const [favorites, setFavorites] = useState([]);
  const [showFavorites, setShowFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState('issue');
  const [announcement, setAnnouncement] = useState('');

  const filteredTopics = useMemo(() => {
    const term = query.trim().toLowerCase();
    return TOPICS
      .filter((topic) => category === 'All topics' || topic.category === category)
      .filter((topic) => !showFavorites || favorites.includes(topic.id))
      .filter((topic) => {
        const searchable = [
          topic.title,
          topic.summary,
          topic.category,
          topic.caution,
          ...(topic.tasks || []),
          ...(topic.resources || []).map((item) => item.name)
        ].join(' ').toLowerCase();
        return searchable.includes(term);
      })
      .sort((a, b) => sortOrder === 'title'
        ? a.title.localeCompare(b.title)
        : a.issue - b.issue);
  }, [query, category, showFavorites, favorites, sortOrder]);

  const selected = TOPICS.find((topic) => topic.id === selectedId) || filteredTopics[0] || TOPICS[0];
  const SelectedTool = selected?.tool;
  const selectedTasks = selected?.tasks || [];
  const checked = selected ? completed[selected.id] || [] : [];
  const progress = selectedTasks.length
    ? Math.round((checked.length / selectedTasks.length) * 100)
    : 0;
  const resources = selected?.resources || [];
  const workflow = selected?.workflow || { title: 'Preparation intake', description: 'Use this form to organise your situation.', fields: [], documents: [], actions: [] };
  const updateWorkflowAnswer = (fieldId, value) => setWorkflowAnswers((current) => ({ ...current, [selected.id]: { ...(current[selected.id] || {}), [fieldId]: value } }));
  const answers = selected ? workflowAnswers[selected.id] || {} : {};

  const announce = (message) => {
    setAnnouncement(message);
    window.setTimeout(() => setAnnouncement(''), 2800);
  };

  const toggleTask = (task) => {
    if (!selected) return;
    setCompleted((current) => {
      const existing = current[selected.id] || [];
      const next = existing.includes(task)
        ? existing.filter((item) => item !== task)
        : [...existing, task];
      return { ...current, [selected.id]: next };
    });
  };

  const selectTopic = (id) => {
    setSelectedId(id);
    setNotes('');
  };

  const toggleFavorite = (id) => {
    setFavorites((current) => current.includes(id)
      ? current.filter((item) => item !== id)
      : [...current, id]);
  };

  const markAll = () => {
    if (!selected) return;
    setCompleted((current) => ({ ...current, [selected.id]: [...selectedTasks] }));
    announce('All checklist items marked complete.');
  };

  const clearChecklist = () => {
    if (!selected) return;
    setCompleted((current) => ({ ...current, [selected.id]: [] }));
    announce('Checklist progress cleared for this journey.');
  };

  const copyPlan = async () => {
    if (!selected) return;
    const plan = buildPlan(selected, checked, destination, notes, answers);
    try {
      await navigator.clipboard.writeText(plan);
      announce('Preparation plan copied.');
    } catch {
      announce('Clipboard access is unavailable. Use Download plan instead.');
    }
  };

  const downloadPlan = () => {
    if (!selected) return;
    const file = new Blob([buildPlan(selected, checked, destination, notes, answers)], {
      type: 'text/plain;charset=utf-8'
    });
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `civic-help-plan-${selected.issue}.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    announce('Preparation plan downloaded.');
  };

  const printPlan = () => {
    if (!selected) return;
    window.print();
  };

  if (!selected) {
    return (
      <main className="ish-page">
        <header className="ish-hero">
          <div className="ish-eyebrow">CIVIC HELP SETU · INTERNATIONAL SUPPORT</div>
          <h1>International support navigator</h1>
          <p>Topic journeys will appear here as their individual contributions are merged.</p>
        </header>
        <section className="ish-empty-state">
          <h2>No journeys are available yet</h2>
          <p>When the feature contributions are merged into the repository, they will be discovered automatically.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="ish-page">
      <header className="ish-hero">
        <div className="ish-eyebrow">CIVIC HELP SETU · INTERNATIONAL SUPPORT</div>
        <h1>International support navigator</h1>
        <p>Find a guided journey, prepare the documents and questions you may need, and keep track of your next steps.</p>
        <div className="ish-hero-meta">
          <span>{TOPICS.length} available journeys</span>
          <span>Checklist and plan tools</span>
          <span>Private, in-session workspace</span>
        </div>
      </header>

      <section className="ish-search-panel" aria-label="Find a support journey">
        <div className="ish-field">
          <label htmlFor="ish-search">Search journeys and tasks</label>
          <input
            id="ish-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search transcript, banking, travel, education…"
          />
        </div>
        <div className="ish-field">
          <label htmlFor="ish-category">Service category</label>
          <select id="ish-category" value={category} onChange={(event) => setCategory(event.target.value)}>
            {CATEGORIES.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </div>
        <div className="ish-field">
          <label htmlFor="ish-destination">Destination country or region</label>
          <input
            id="ish-destination"
            value={destination}
            onChange={(event) => setDestination(event.target.value)}
            placeholder="For your own research only"
          />
        </div>
        <div className="ish-field">
          <label htmlFor="ish-sort">Sort journeys</label>
          <select id="ish-sort" value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
            <option value="issue">Issue number</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <div className="ish-filter-actions">
          <button
            type="button"
            className={showFavorites ? 'ish-filter-chip is-active' : 'ish-filter-chip'}
            aria-pressed={showFavorites}
            onClick={() => setShowFavorites((value) => !value)}
          >
            ★ {showFavorites ? 'Showing saved journeys' : 'Show saved journeys'} ({favorites.length})
          </button>
          <button
            type="button"
            className="ish-text-button"
            onClick={() => {
              setQuery('');
              setCategory('All topics');
              setShowFavorites(false);
              setSortOrder('issue');
            }}
          >
            Clear filters
          </button>
        </div>
        <p className="ish-hint">The destination field helps organise your research. It does not verify legal, financial, education or service requirements for a country.</p>
      </section>

      <div className="ish-layout">
        <aside className="ish-topic-list" aria-label="Available support journeys">
          <div className="ish-list-heading">
            <div><h2>Journeys</h2><span>{filteredTopics.length} result(s)</span></div>
            <span className="ish-list-count">{TOPICS.length} total</span>
          </div>
          {filteredTopics.length === 0 ? (
            <div className="ish-empty">
              <strong>No matching journeys</strong>
              <p>Try a different phrase, category, or saved-journey filter.</p>
            </div>
          ) : filteredTopics.map((topic) => {
            const topicDone = completed[topic.id] || [];
            const topicTotal = (topic.tasks || []).length;
            const topicProgress = topicTotal ? Math.round(topicDone.length / topicTotal * 100) : 0;
            return (
              <div className="ish-topic-row" key={topic.id}>
                <button
                  type="button"
                  className={topic.id === selected.id ? 'ish-topic-button is-selected' : 'ish-topic-button'}
                  onClick={() => selectTopic(topic.id)}
                  aria-pressed={topic.id === selected.id}
                >
                  <span className="ish-topic-category">{topic.category} · #{topic.issue}</span>
                  <strong>{topic.title}</strong>
                  <span className="ish-topic-summary">{topic.summary}</span>
                  <span className="ish-mini-progress">
                    <span style={{ width: `${topicProgress}%` }} />
                  </span>
                  <span className="ish-mini-progress-label">{topicDone.length}/{topicTotal} steps complete</span>
                </button>
                <button
                  type="button"
                  className={favorites.includes(topic.id) ? 'ish-save-button is-saved' : 'ish-save-button'}
                  aria-label={favorites.includes(topic.id) ? `Remove ${topic.title} from saved journeys` : `Save ${topic.title}`}
                  aria-pressed={favorites.includes(topic.id)}
                  onClick={() => toggleFavorite(topic.id)}
                >
                  {favorites.includes(topic.id) ? '★' : '☆'}
                </button>
              </div>
            );
          })}
        </aside>

        <section className="ish-workspace" aria-live="polite">
          <div className="ish-workspace-top">
            <div>
              <span className="ish-topic-category">ISSUE #{selected.issue} · {selected.category}</span>
              <h2>{selected.title}</h2>
              <p>{selected.summary}</p>
            </div>
            <div className="ish-progress" aria-label={`${progress}% checklist complete`}>
              <strong>{progress}%</strong><span>prepared</span>
            </div>
          </div>

          <div className="ish-workspace-actions" aria-label="Preparation plan actions">
            <button type="button" onClick={copyPlan}>Copy plan</button>
            <button type="button" onClick={downloadPlan}>Download plan</button>
            <button type="button" onClick={printPlan}>Print</button>
            <button
              type="button"
              className={favorites.includes(selected.id) ? 'is-saved' : ''}
              onClick={() => toggleFavorite(selected.id)}
            >
              {favorites.includes(selected.id) ? '★ Saved' : '☆ Save journey'}
            </button>
          </div>

          <div className="ish-active-context">
            <label className="ish-destination-label" htmlFor="ish-active-destination">Destination being researched</label>
            <input
              id="ish-active-destination"
              value={destination}
              onChange={(event) => setDestination(event.target.value)}
              placeholder="Country or region"
            />
          </div>

          <div className="ish-checklist-heading">
            <div><h3>Preparation checklist</h3><span>{checked.length} of {selectedTasks.length} completed</span></div>
            <div className="ish-checklist-actions">
              <button type="button" onClick={markAll}>Mark all done</button>
              <button type="button" onClick={clearChecklist}>Reset</button>
            </div>
          </div>
          <div className="ish-progress-track" role="progressbar" aria-valuenow={progress} aria-valuemin="0" aria-valuemax="100" aria-label="Checklist completion">
            <span style={{ width: `${progress}%` }} />
          </div>
          <ul className="ish-checklist">
            {selectedTasks.map((task, index) => (
              <li key={task} className={checked.includes(task) ? 'is-complete' : ''}>
                <label>
                  <input type="checkbox" checked={checked.includes(task)} onChange={() => toggleTask(task)} />
                  <span className="ish-task-number">{index + 1}</span>
                  <span>{task}</span>
                </label>
              </li>
            ))}
          </ul>

          <section className="ish-guided-workflow" aria-labelledby="ish-workflow-title">
            <div className="ish-checklist-heading">
              <div>
                <h3 id="ish-workflow-title">{workflow.title || 'Guided preparation intake'}</h3>
                <span>Topic-specific information organiser</span>
              </div>
            </div>
            <p className="ish-workflow-description">{workflow.description}</p>
            <div className="ish-workflow-fields">
              {(workflow.fields || []).map((field) => (
                <div className="ish-workflow-field" key={field.id}>
                  <label htmlFor={`ish-field-${field.id}`}>{field.label}{field.required ? ' *' : ''}</label>
                  {field.type === 'select' ? (
                    <select id={`ish-field-${field.id}`} value={answers[field.id] || ''} onChange={(event) => updateWorkflowAnswer(field.id, event.target.value)}>
                      <option value="">Choose an option</option>
                      {(field.options || []).map((option) => <option key={option} value={option}>{option}</option>)}
                    </select>
                  ) : field.type === 'textarea' ? (
                    <textarea id={`ish-field-${field.id}`} rows="3" value={answers[field.id] || ''} onChange={(event) => updateWorkflowAnswer(field.id, event.target.value)} placeholder="Enter non-sensitive details only" />
                  ) : (
                    <input id={`ish-field-${field.id}`} type={['date','text'].includes(field.type) ? field.type : 'text'} value={answers[field.id] || ''} onChange={(event) => updateWorkflowAnswer(field.id, event.target.value)} placeholder={field.type === 'date' ? undefined : 'Enter non-sensitive details only'} />
                  )}
                </div>
              ))}
            </div>
            {(workflow.documents || []).length > 0 && (
              <div className="ish-workflow-documents">
                <h4>Topic-specific documents to prepare</h4>
                <ul>{workflow.documents.map((item) => <li key={item}>{item}</li>)}</ul>
              </div>
            )}
            {(workflow.actions || []).length > 0 && (
              <div className="ish-workflow-documents">
                <h4>Recommended next steps</h4>
                <ol>{workflow.actions.map((item) => <li key={item}>{item}</li>)}</ol>
              </div>
            )}
            <p className="ish-workflow-privacy">Responses stay in this page session and are included when you copy or download your plan. Do not enter sensitive identifiers or confidential case details.</p>
          </section>

          {SelectedTool ? (
            <div className="ish-feature-tool-panel">
              <div className="ish-feature-tool-heading">
                <span className="ish-topic-category">DEDICATED FEATURE TOOL · ISSUE #{selected.issue}</span>
                <p>This tool is implemented with this issue's own feature contribution.</p>
              </div>
              <SelectedTool />
            </div>
          ) : null}

          <div className="ish-source-section">
            <div className="ish-checklist-heading">
              <div><h3>Official starting points</h3><span>{resources.length} resource(s)</span></div>
              <span>Verify destination applicability</span>
            </div>
            <p className="ish-source-warning">These links are starting points, not a verified list of the competent authority for every destination. Check the current country, agency, eligibility rules, fees and procedure before acting.</p>
            <div className="ish-resource-list">
              {resources.map((resource) => {
                const href = safeUrl(resource.url);
                return (
                  <div className="ish-resource-card" key={resource.url}>
                    <strong>{resource.name}</strong>
                    <span>{resource.jurisdiction} · {resource.note}</span>
                    {href ? <a href={href} target="_blank" rel="noopener noreferrer">Open official starting point ↗</a> : <span className="ish-invalid-link">Link unavailable: invalid URL</span>}
                  </div>
                );
              })}
            </div>
            <p className="ish-verification">Before relying on a source, confirm that it is current and relevant to the destination and record the date you checked it.</p>
          </div>

          <div className="ish-notes-section">
            <label htmlFor="ish-notes">Preparation notes (kept in this session)</label>
            <textarea
              id="ish-notes"
              rows="5"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Record non-sensitive questions, offices to contact, or next steps. Do not enter identity numbers, passwords, bank details, or medical records."
            />
            <p>Notes are held in page memory only and are not sent to a server. They are cleared when you change journeys or reload this page. Downloading or copying a plan includes these notes.</p>
          </div>

          <div className="ish-caution">
            <strong>Important boundary</strong>
            <p>{selected.caution}</p>
            <p>This navigator provides general information and preparation support only. It does not determine eligibility, guarantee approval, or replace instructions from an official authority or qualified professional. For urgent danger, contact local emergency services.</p>
          </div>
        </section>
      </div>
      <p className="ish-announcement" role="status" aria-live="polite">{announcement}</p>
    </main>
  );
}
