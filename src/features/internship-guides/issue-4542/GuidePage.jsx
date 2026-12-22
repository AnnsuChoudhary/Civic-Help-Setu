import { useMemo, useState } from 'react';
import guide from './config';
import ClauseReviewMatrix from './ClauseReviewMatrix';
import './guide.css';

export function getProgress(items, completed) {
  const done = items.filter((item) => completed.includes(item.id)).length;
  return { total: items.length, done, percent: items.length ? Math.round(done / items.length * 100) : 0 };
}

export function buildFollowUpDraft({ role, dates, reference, request }) {
  return [
    'Subject: Written clarification request — ' + guide.title, '',
    'Hello,', '',
    'I am requesting a written update about the following matter.',
    'Role / programme: ' + (role.trim() || 'Not specified'),
    'Relevant dates: ' + (dates.trim() || 'Not specified'),
    'Reference: ' + (reference.trim() || 'Not available'), '',
    request.trim() || 'Please confirm the applicable policy, next step and appropriate contact.',
    '', 'Please acknowledge receipt and let me know whether further information is required.',
    '', 'Regards,', 'Student'
  ].join('\n');
}

function safeOfficialUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export default function InternshipAgreementBondGuide() {
  const [jurisdiction, setJurisdiction] = useState('India');
  const [arrangement, setArrangement] = useState('Internship');
  const [completed, setCompleted] = useState([]);
  const [query, setQuery] = useState('');
  const [role, setRole] = useState('');
  const [dates, setDates] = useState('');
  const [reference, setReference] = useState('');
  const [request, setRequest] = useState('');
  const [draftVisible, setDraftVisible] = useState(false);
  const [activePanel, setActivePanel] = useState('checklist');
  const [notice, setNotice] = useState('');
  const progress = useMemo(() => getProgress(guide.steps, completed), [completed]);
  const visibleSteps = useMemo(() => guide.steps.filter((step) =>
    step.title.toLowerCase().includes(query.trim().toLowerCase())), [query]);
  const draft = useMemo(() => buildFollowUpDraft({ role, dates, reference, request }),
    [role, dates, reference, request]);

  const toggleStep = (id) => setCompleted((current) => current.includes(id)
    ? current.filter((item) => item !== id) : [...current, id]);
  const markAll = () => {
    setCompleted(guide.steps.map((step) => step.id));
    setNotice('All steps marked reviewed. Confirm each item applies before proceeding.');
  };
  const clearProgress = () => {
    setCompleted([]);
    setNotice('Checklist progress cleared.');
  };
  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setNotice('Draft copied. Review it before sending.');
    } catch {
      setDraftVisible(true);
      setNotice('Clipboard unavailable. The draft is displayed for manual copying.');
    }
  };
  const exportPlan = () => {
    const lines = [
      guide.title, 'Jurisdiction: ' + jurisdiction, 'Arrangement: ' + arrangement, '',
      'CHECKLIST', ...guide.steps.map((step) =>
        (completed.includes(step.id) ? '[x] ' : '[ ] ') + step.title),
      '', 'EVIDENCE TO KEEP PRIVATELY', ...guide.evidence.map((item) => '- ' + item),
      '', 'QUESTIONS TO ASK', ...guide.questions.map((item) => '- ' + item),
      '', 'FOLLOW-UP DRAFT', draft, '', 'OFFICIAL STARTING POINTS',
      ...guide.sources.map((source) => source.name + ': ' + source.url),
      '', 'Preparation aid only. Verify current official instructions.'
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = guide.filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
    setNotice('Preparation plan downloaded locally.');
  };
  const togglePanel = (panel) => setActivePanel((current) => current === panel ? '' : panel);

  return (
    <main className="internship-guide" aria-labelledby="internship-guide-title">
      <header className="ig-hero">
        <p className="ig-kicker">CIVIC HELP SETU · STUDENT SUPPORT · ISSUE #{guide.issue}</p>
        <h1 id="internship-guide-title">{guide.title}</h1>
        <p>{guide.intro}</p>
        <div className="ig-tags"><span>India starting points</span><span>Private in-session checklist</span><span>Reviewed 22 Dec 2026</span></div>
      </header>
      <aside className="ig-notice" role="note"><strong>Important:</strong> This is an educational preparation aid, not legal advice or a legal determination. It does not submit complaints or guarantee outcomes. Verify rules with the responsible institution or competent authority.</aside>
      <section className="ig-card" aria-labelledby="ig-context">
        <h2 id="ig-context">1. Confirm your arrangement</h2>
        <div className="ig-grid">
          <label>Jurisdiction
            <select value={jurisdiction} onChange={(event) => setJurisdiction(event.target.value)}>
              <option>India</option><option>Other / not sure</option>
            </select>
          </label>
          <label>Arrangement type
            <select value={arrangement} onChange={(event) => setArrangement(event.target.value)}>
              <option>Internship</option><option>Apprenticeship</option><option>Employment</option><option>Academic-credit placement</option><option>Not sure</option>
            </select>
          </label>
        </div>
        <p className="ig-muted">The applicable policy can depend on the actual arrangement and jurisdiction, not just the title in an offer letter.</p>
        {jurisdiction !== 'India' && <p className="ig-warning" role="status">The listed resources are India-specific starting points. Locate the equivalent official authority for your jurisdiction.</p>}
      </section>
      <section className="ig-card" aria-labelledby="ig-checklist">
        <div className="ig-heading-row"><div><h2 id="ig-checklist">2. Guided action checklist</h2><p className="ig-muted">Tick each step when you have completed or reviewed it.</p></div><strong>{progress.done}/{progress.total}</strong></div>
        <div className="ig-progress" role="progressbar" aria-label="Checklist completion" aria-valuemin="0" aria-valuemax={progress.total} aria-valuenow={progress.done}><span style={{ width: progress.percent + '%' }} /></div>
        <label className="ig-search">Search checklist steps<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Type to filter steps" /></label>
        <div className="ig-steps">
          {visibleSteps.map((step) => <label className="ig-step" key={step.id}><input type="checkbox" checked={completed.includes(step.id)} onChange={() => toggleStep(step.id)} /><span><b>{step.title}</b></span></label>)}
          {!visibleSteps.length && <p className="ig-muted">No checklist steps match this search.</p>}
        </div>
        <div className="ig-actions"><button type="button" onClick={markAll}>Mark all reviewed</button><button type="button" className="ig-secondary" onClick={clearProgress}>Clear progress</button></div>
      </section>
      <ClauseReviewMatrix />
      <section className="ig-card">
        <button type="button" className="ig-panel-toggle" aria-expanded={activePanel === 'evidence'} onClick={() => togglePanel('evidence')}>3. Evidence and records to keep <span>{activePanel === 'evidence' ? '−' : '+'}</span></button>
        {activePanel === 'evidence' && <div><p className="ig-muted">Keep records privately and share only what the responsible office requires.</p><ul>{guide.evidence.map((item) => <li key={item}>{item}</li>)}</ul></div>}
      </section>
      <section className="ig-card">
        <button type="button" className="ig-panel-toggle" aria-expanded={activePanel === 'questions'} onClick={() => togglePanel('questions')}>4. Questions to ask <span>{activePanel === 'questions' ? '−' : '+'}</span></button>
        {activePanel === 'questions' && <ol>{guide.questions.map((item) => <li key={item}>{item}</li>)}</ol>}
      </section>
      <section className="ig-card">
        <button type="button" className="ig-panel-toggle" aria-expanded={activePanel === 'cautions'} onClick={() => togglePanel('cautions')}>5. Important cautions <span>{activePanel === 'cautions' ? '−' : '+'}</span></button>
        {activePanel === 'cautions' && <ul>{guide.cautions.map((item) => <li key={item}>{item}</li>)}</ul>}
      </section>
      <section className="ig-card" aria-labelledby="ig-draft">
        <h2 id="ig-draft">6. Prepare a written follow-up</h2>
        <p className="ig-muted">Use generic context only. Do not enter passwords, identity numbers, private incident narratives or financial credentials.</p>
        <div className="ig-form">
          <label>Role or programme (optional)<input value={role} maxLength={100} onChange={(event) => setRole(event.target.value)} /></label>
          <label>Relevant dates (optional)<input value={dates} maxLength={120} onChange={(event) => setDates(event.target.value)} placeholder="e.g. placement period" /></label>
          <label>Reference or ticket (optional)<input value={reference} maxLength={80} onChange={(event) => setReference(event.target.value)} /></label>
          <label>Clarification or update requested<textarea rows="4" maxLength={1200} value={request} onChange={(event) => setRequest(event.target.value)} placeholder="Describe the next action you need without sensitive details." /></label>
        </div>
        <div className="ig-actions"><button type="button" onClick={() => setDraftVisible((value) => !value)}>{draftVisible ? 'Hide draft' : 'Preview draft'}</button><button type="button" className="ig-secondary" onClick={copyDraft}>Copy draft</button></div>
        {draftVisible && <pre className="ig-draft">{draft}</pre>}
      </section>
      <section className="ig-card" aria-labelledby="ig-next"><h2 id="ig-next">7. Suggested next actions</h2><ol>{guide.actions.map((item) => <li key={item}>{item}</li>)}</ol><p className="ig-muted">Request an acknowledgement or reference number and retain it privately.</p></section>
      <section className="ig-card" aria-labelledby="ig-sources"><h2 id="ig-sources">8. Official starting points</h2><p className="ig-muted">These resources are starting points, not confirmation that a particular rule applies to your situation.</p>
        <ul className="ig-source-list">{guide.sources.map((source) => { const href = safeOfficialUrl(source.url); return <li key={source.url}><div><strong>{source.name}</strong><small>{source.scope}</small></div>{href ? <a href={href} target="_blank" rel="noopener noreferrer">Open official site ↗</a> : <span>Verify official website</span>}</li>; })}</ul>
        <p className="ig-muted">Resource directory checked 22 December 2026. Verify current instructions on the official website.</p>
      </section>
      <section className="ig-card" aria-labelledby="ig-export"><h2 id="ig-export">9. Save your preparation plan</h2><p className="ig-muted">The file is generated in your browser. It is not submitted to Civic Help Setu or stored on a server.</p><button type="button" onClick={exportPlan}>Download preparation plan</button></section>
      <footer className="ig-footer"><p>Contact the responsible institution, programme administrator or competent authority using independently verified details.</p><p>This tool does not collect submissions, investigate allegations or replace professional advice.</p></footer>
      <p className="ig-live" role="status" aria-live="polite">{notice}</p>
    </main>
  );
}
