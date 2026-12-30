import { useMemo, useState } from 'react';
import './scheme-application-fraud-awareness.css';
import { intermediaryFraudCases, searchIntermediaryFraudCases } from './intermediary-fraud-case-library.js';
import { classifyIntermediaryClaim, assessExposure, buildFraudReportOutline } from './intermediary-fraud-triage.js';

const STATUS = ['Draft', 'Ready for review', 'Submitted', 'Acknowledged', 'Resolved'];
const EMPTY = { title: '', topic: '', jurisdiction: '', authority: '', reference: '', sourceUrl: '', details: '' };
const validUrl = (value) => { try { const url = new URL(value); return ['http:', 'https:'].includes(url.protocol); } catch { return false; } };

export default function SchemeApplicationFraudAwareness({ guide }) {
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState(EMPTY);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');
  const [selected, setSelected] = useState('');
  const [completed, setCompleted] = useState([]);
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [events, setEvents] = useState([]);
  const [activeTab, setActiveTab] = useState('workspace');
  const [fraudQuery, setFraudQuery] = useState('');
  const [fraudPattern, setFraudPattern] = useState('All');
  const [fraudSelection, setFraudSelection] = useState('');
  const [claimText, setClaimText] = useState('');
  const [exposure, setExposure] = useState({ sharedOtp:false, sharedPassword:false, installedRemoteAccess:false, madePayment:false, sharedBankDetails:false });
  const [reportOutline, setReportOutline] = useState('');
  const config = guide.workspaceConfig || { topics: [], evidence: [], stages: [] };

  const visible = useMemo(() => items.filter((item) => {
    const text = [item.title, item.topic, item.jurisdiction, item.authority, item.details].join(' ').toLowerCase();
    return (!query || text.includes(query.toLowerCase())) && (filter === 'All' || item.status === filter);
  }), [items, query, filter]);
  const progress = Math.round(completed.length / Math.max(guide.checklist.length, 1) * 100);
  const current = items.find((item) => item.id === selected) || null;
  const fraudResults = useMemo(() => searchIntermediaryFraudCases(fraudQuery, fraudPattern), [fraudQuery, fraudPattern]);
  const selectedFraudCase = intermediaryFraudCases.find((item) => item.id === fraudSelection) || null;
  const claimClassification = classifyIntermediaryClaim(claimText);
  const exposureActions = assessExposure(exposure);

  function updateDraft(key, value) { setDraft((old) => ({ ...old, [key]: value })); }
  function recordEvent(item, action) {
    setEvents((old) => [{ id: crypto.randomUUID(), itemId: item.id, title: item.title, action, at: new Date().toISOString() }, ...old]);
  }
  function addItem(event) {
    event.preventDefault();
    if (!draft.title.trim() || !draft.topic || !draft.jurisdiction.trim()) {
      setNotice('Add a title, select a category and specify the relevant jurisdiction.');
      return;
    }
    if (draft.sourceUrl && !validUrl(draft.sourceUrl)) {
      setNotice('Enter a valid http(s) source URL or leave the field blank.');
      return;
    }
    const item = { ...draft, id: crypto.randomUUID(), status: 'Draft', createdAt: new Date().toISOString() };
    setItems((old) => [item, ...old]);
    setSelected(item.id);
    setDraft(EMPTY);
    setShowForm(false);
    setNotice('A local preparation record was created. It has not been submitted.');
    recordEvent(item, 'Preparation record created');
  }
  function changeStatus(item, status) {
    const updated = { ...item, status };
    setItems((old) => old.map((entry) => entry.id === item.id ? updated : entry));
    recordEvent(updated, 'Status changed to ' + status);
    setNotice('Local status updated. This does not change an official case status.');
  }
  function toggleTask(id) {
    setCompleted((old) => old.includes(id) ? old.filter((value) => value !== id) : [...old, id]);
  }
  function exportData() {
    const payload = { title: guide.title, exportedAt: new Date().toISOString(), records: items, checklist: guide.checklist.map((task) => ({ ...task, complete: completed.includes(task.id) })), activity: events, disclaimer: 'Local preparation record only. Not an official application or case status.' };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'scheme-application-fraud-awareness-preparation.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    setNotice('Preparation data exported to this device.');
  }
  function saveSession() {
    try {
      sessionStorage.setItem('scheme-application-fraud-awareness', JSON.stringify({ items, completed, events }));
      setNotice('Saved in this browser session only.');
    } catch {
      setNotice('Browser session storage is unavailable. Export a copy instead.');
    }
  }
  function restoreSession() {
    try {
      const saved = JSON.parse(sessionStorage.getItem('scheme-application-fraud-awareness') || 'null');
      if (!saved) return setNotice('No saved session was found in this browser tab.');
      setItems(saved.items || []);
      setCompleted(saved.completed || []);
      setEvents(saved.events || []);
      setNotice('The saved browser-session draft has been restored.');
    } catch {
      setNotice('The saved session could not be read.');
    }
  }
  function resetWorkspace() {
    setItems([]); setDraft(EMPTY); setCompleted([]); setEvents([]); setSelected('');
    setNotice('Workspace cleared. No information was transmitted.');
  }

  return <main className="scheme-application-fraud-awareness-workspace">
    <header className="civic-hero">
      <div className="civic-hero-copy">
        <span className="civic-eyebrow">Public service preparation workspace</span>
        <h2>{guide.title}</h2>
        <p>{guide.summary}</p>
        <div className="civic-hero-actions">
          <button type="button" onClick={() => { setShowForm(true); setActiveTab('workspace'); }}>Create a preparation record</button>
          <button type="button" className="civic-button-outline" onClick={exportData}>Export records</button>
        </div>
      </div>
      <div className="civic-progress-card">
        <span>Checklist progress</span><strong>{progress}%</strong>
        <div className="civic-progress-track" role="progressbar" aria-label="Checklist progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}><span style={{ width: progress + '%' }} /></div>
        <small>{completed.length} of {guide.checklist.length} preparation tasks complete</small>
      </div>
    </header>
    <aside className="civic-disclaimer" role="note"><strong>Important:</strong> {guide.jurisdictionNote} Do not enter OTPs, passwords, full identity numbers, bank credentials or unnecessary personal data. This tool does not contact an authority.</aside>
    <nav className="civic-tabs" aria-label="Workspace sections">
      <button type="button" className={activeTab === 'workspace' ? 'active' : ''} onClick={() => setActiveTab('workspace')}>Workspace</button>
      <button type="button" className={activeTab === 'checklist' ? 'active' : ''} onClick={() => setActiveTab('checklist')}>Preparation checklist</button>
      <button type="button" className={activeTab === 'guidance' ? 'active' : ''} onClick={() => setActiveTab('guidance')}>Guidance and sources</button>
      <button type="button" className={activeTab === 'activity' ? 'active' : ''} onClick={() => setActiveTab('activity')}>Activity history</button>
      <button type="button" className={activeTab === 'fraud-cases' ? 'active' : ''} onClick={() => setActiveTab('fraud-cases')}>Fraud pattern library</button>
    </nav>
    {activeTab === 'workspace' && <section className="civic-panel">
      <div className="civic-panel-heading"><div><span className="civic-kicker">01 / Records</span><h3>Preparation records</h3></div><button type="button" onClick={() => setShowForm((value) => !value)}>{showForm ? 'Close form' : 'Add record'}</button></div>
      <div className="civic-filters"><label>Search records<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, category or jurisdiction" /></label><label>Filter by status<select value={filter} onChange={(event) => setFilter(event.target.value)}>{['All', ...STATUS].map((value) => <option key={value}>{value}</option>)}</select></label></div>
      {showForm && <form className="civic-form" onSubmit={addItem}>
        <h4>New preparation record</h4>
        <div className="civic-form-grid">
          <label>Record title<input value={draft.title} maxLength={120} onChange={(event) => updateDraft('title', event.target.value)} required /></label>
          <label>Issue category<select value={draft.topic} onChange={(event) => updateDraft('topic', event.target.value)} required><option value="">Select a category</option>{config.topics.map((topic) => <option key={topic}>{topic}</option>)}</select></label>
          <label>State / district / locality<input value={draft.jurisdiction} maxLength={120} onChange={(event) => updateDraft('jurisdiction', event.target.value)} required /></label>
          <label>Responsible office<input value={draft.authority} maxLength={120} onChange={(event) => updateDraft('authority', event.target.value)} placeholder="Confirm from an official source" /></label>
          <label>Masked reference<input value={draft.reference} maxLength={40} onChange={(event) => updateDraft('reference', event.target.value)} placeholder="Optional; no full identity number" /></label>
          <label>Official source URL<input type="url" value={draft.sourceUrl} onChange={(event) => updateDraft('sourceUrl', event.target.value)} placeholder="https://..." /></label>
          <label className="civic-full">Factual description<textarea value={draft.details} maxLength={1000} onChange={(event) => updateDraft('details', event.target.value)} placeholder="Describe the issue without sensitive personal details." /></label>
        </div>
        <div className="civic-form-actions"><button type="submit">Save local record</button><button type="button" className="civic-button-outline" onClick={() => setShowForm(false)}>Cancel</button></div>
      </form>}
      {visible.length === 0 ? <div className="civic-empty"><span aria-hidden="true">◎</span><h4>No preparation records yet</h4><p>Create a local record to organise a concern, source and next action. Nothing is sent to a public authority.</p><button type="button" onClick={() => setShowForm(true)}>Create first record</button></div> :
      <div className="civic-record-layout"><div className="civic-record-list">{visible.map((item) => <button type="button" key={item.id} className={'civic-record-row ' + (selected === item.id ? 'selected' : '')} onClick={() => setSelected(item.id)}><span className="civic-record-icon">↗</span><span className="civic-record-copy"><strong>{item.title}</strong><small>{item.topic} · {item.jurisdiction}</small></span><span className="civic-status">{item.status}</span></button>)}</div>
      {current && <article className="civic-record-detail"><span className="civic-kicker">Selected record</span><h4>{current.title}</h4><p>{current.details || 'No additional description supplied.'}</p><dl><dt>Category</dt><dd>{current.topic}</dd><dt>Jurisdiction</dt><dd>{current.jurisdiction}</dd><dt>Authority</dt><dd>{current.authority || 'To be verified'}</dd><dt>Masked reference</dt><dd>{current.reference || 'Not supplied'}</dd></dl>{current.sourceUrl && validUrl(current.sourceUrl) && <a href={current.sourceUrl} target="_blank" rel="noreferrer">Review entered source ↗</a>}<label className="civic-status-control">Local preparation status<select value={current.status} onChange={(event) => changeStatus(current, event.target.value)}>{STATUS.map((status) => <option key={status}>{status}</option>)}</select></label><small className="civic-local-note">Status is local to this workspace and is not an official case update.</small></article>}</div>}
    </section>}
    {activeTab === 'checklist' && <section className="civic-panel"><span className="civic-kicker">02 / Readiness</span><h3>Preparation checklist</h3><p className="civic-muted">Complete these steps after checking the current instructions for your jurisdiction.</p><div className="civic-checklist">{guide.checklist.map((task) => <label key={task.id} className={completed.includes(task.id) ? 'is-complete' : ''}><input type="checkbox" checked={completed.includes(task.id)} onChange={() => toggleTask(task.id)} /><span>{task.label}</span></label>)}</div><div className="civic-toolbar"><button type="button" onClick={saveSession}>Save session</button><button type="button" className="civic-button-outline" onClick={restoreSession}>Restore session</button></div></section>}
    {activeTab === 'guidance' && <section className="civic-panel"><span className="civic-kicker">03 / Guidance</span><h3>Recommended process</h3><div className="civic-steps">{guide.steps.map((step, index) => <article key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><div><h4>{step.title}</h4><p>{step.detail}</p></div></article>)}</div><h3>Common situations</h3><div className="civic-scenarios">{guide.scenarios.map((scenario) => <details key={scenario.title}><summary>{scenario.title}</summary><p>{scenario.detail}</p></details>)}</div><h3>Evidence to prepare</h3><ul className="civic-source-list">{config.evidence.map((item) => <li key={item}>{item}</li>)}</ul><h3>Official source discovery</h3><ul className="civic-source-list"><li><a href="https://services.india.gov.in/" target="_blank" rel="noreferrer">National Government Services Portal</a></li><li><a href="https://www.india.gov.in/" target="_blank" rel="noreferrer">National Portal of India</a></li>{guide.sourceHints.map((hint) => <li key={hint}>{hint}</li>)}</ul></section>}
    {activeTab === 'fraud-cases' && <section className="civic-panel">
      <span className="civic-kicker">05 / Safety intelligence</span><h3>Intermediary fraud pattern library</h3>
      <p className="civic-muted">Use these patterns to pause, verify and report safely. A pattern is not proof of wrongdoing by any named person.</p>
      <div className="civic-filters"><label>Search warning patterns<input value={fraudQuery} onChange={(event) => setFraudQuery(event.target.value)} placeholder="Search fees, OTP, fake portal or impersonation" /></label><label>Pattern type<select value={fraudPattern} onChange={(event) => setFraudPattern(event.target.value)}><option>All</option>{[...new Set(intermediaryFraudCases.map((item) => item.warningPattern))].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      <p className="civic-muted" aria-live="polite">Showing {fraudResults.length} of {intermediaryFraudCases.length} patterns.</p>
      <div className="fraud-pattern-grid">{fraudResults.map((item) => <button type="button" key={item.id} className={'fraud-pattern-card '+(fraudSelection===item.id?'selected':'')} onClick={()=>setFraudSelection(item.id)}><strong>{item.warningPattern}</strong><span>{item.contactRoute}</span><p>{item.description}</p></button>)}</div>
      {selectedFraudCase && <article className="fraud-pattern-detail"><span className="civic-kicker">Selected pattern / {selectedFraudCase.id}</span><h4>{selectedFraudCase.warningPattern}</h4><p>{selectedFraudCase.immediateSafetyAction}</p><h5>Verification steps</h5><ol>{selectedFraudCase.verificationSteps.map((step)=> <li key={step}>{step}</li>)}</ol><h5>Evidence to preserve safely</h5><ul>{selectedFraudCase.evidenceToPreserve.map((item)=> <li key={item}>{item}</li>)}</ul><p><strong>Privacy:</strong> {selectedFraudCase.privacySafeguard}</p><p><strong>Follow-up:</strong> {selectedFraudCase.followUp}</p><small>{selectedFraudCase.caution}</small></article>}
      <div className="fraud-triage-tool"><h4>Classify a suspicious claim</h4><label>Describe only what happened<textarea value={claimText} onChange={(event)=>setClaimText(event.target.value)} maxLength={600} placeholder="Example: caller demanded an urgent fee and promised guaranteed approval..." /></label><div className="fraud-classification"><strong>{claimClassification.primary}</strong><span>{claimClassification.confidence}</span><p>{claimClassification.warning}</p>{claimClassification.alternatives.length>0 && <small>Other possible patterns: {claimClassification.alternatives.join(', ')}</small>}</div></div>
      <div className="fraud-triage-tool"><h4>Immediate exposure checklist</h4><p>Choose only what has already happened to see general protective next steps.</p>{Object.entries({sharedOtp:'An OTP was shared',sharedPassword:'A password or PIN was shared',installedRemoteAccess:'Remote-access software was installed',madePayment:'A payment was made',sharedBankDetails:'Bank details were shared'}).map(([key,label])=><label className="fraud-check" key={key}><input type="checkbox" checked={exposure[key]} onChange={(event)=>setExposure((old)=>({...old,[key]:event.target.checked}))}/>{label}</label>)}<ul>{exposureActions.map((action)=><li key={action}>{action}</li>)}</ul></div>
      <div className="fraud-triage-tool"><h4>Prepare a factual report outline</h4><button type="button" onClick={()=>setReportOutline(buildFraudReportOutline({scheme:guide.title,observedFacts:claimText}))}>Generate report outline</button>{reportOutline && <pre>{reportOutline}</pre>}</div>
    </section>}
    {activeTab === 'activity' && <section className="civic-panel"><span className="civic-kicker">04 / Audit trail</span><h3>Local activity history</h3>{events.length ? <ol className="civic-events">{events.map((event) => <li key={event.id}><strong>{event.action}</strong><span>{event.title}</span><time>{new Date(event.at).toLocaleString()}</time></li>)}</ol> : <div className="civic-empty"><span aria-hidden="true">◷</span><h4>No activity recorded</h4><p>Actions taken in this workspace will appear here.</p></div>}</section>}
    <footer className="civic-footer"><button type="button" className="civic-danger" onClick={resetWorkspace}>Clear workspace</button><p aria-live="polite" role="status">{notice || 'Your preparation data stays in this page session unless you choose to save or export it.'}</p></footer>
  </main>;
}
