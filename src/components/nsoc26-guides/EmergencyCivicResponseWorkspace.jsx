import { useMemo, useState } from 'react';
import {
  validateIncidentFields, validateNoticeRecord, makeLocalIncidentReference,
  classifySourceFreshness, buildLocalIncidentPacket,
  getWorkspaceAvailability, buildLocalExport, isIncidentHttpsUrl,
  findRoadworkIncidentDuplicate, classifyRoadworkNoticeStatus, resolveRoadworkAuthority, classifyRoadworkUrgency,
} from './emergencyCivicResponseEngine';
import './EmergencyCivicResponseWorkspace.css';

function downloadFile(filename, value, type = 'application/json;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([value], { type }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}

function Field({ field, value, onChange, error }) {
  const common = { name: field.name, value: value || '', onChange: (event) => onChange(field.name, event.target.value), maxLength: field.maxLength || 240, required: Boolean(field.required), 'aria-invalid': Boolean(error), 'aria-describedby': error ? field.name + '-error' : undefined };
  return <label className="ecw-field"><span>{field.label}{field.required ? ' *' : ''}</span>
    {field.type === 'select' ? <select {...common}><option value="">Choose an option</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select>
      : field.type === 'textarea' ? <textarea {...common} rows={3} placeholder={field.placeholder || ''} />
        : <input {...common} type={field.type || 'text'} placeholder={field.placeholder || ''} />}
    <small>{String(value || '').length}/{field.maxLength || 240}</small>
    {error && <small id={field.name + '-error'} className="ecw-error" role="alert">{error}</small>}
  </label>;
}

export default function EmergencyCivicResponseWorkspace({ guide }) {
  const config = guide.workspaceConfig;
  const [tab, setTab] = useState('report');
  const [values, setValues] = useState({});
  const [noticeValues, setNoticeValues] = useState({});
  const [notices, setNotices] = useState(config.initialNotices || []);
  const [reports, setReports] = useState([]);
  const [checklist, setChecklist] = useState([]);
  const [errors, setErrors] = useState({});
  const [noticeErrors, setNoticeErrors] = useState({});
  const [message, setMessage] = useState('');
  const [packet, setPacket] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const authorityDecision = resolveRoadworkAuthority({ roadOwner: values.suspectedOwner || '', workType: values.hazardType || '' });
  const urgencyDecision = classifyRoadworkUrgency({ immediateThreat: values.immediateThreat === 'yes' });
  const availability = getWorkspaceAvailability({ ...config, notices });
  const taskCount = config.checklistGroups.reduce((count, group) => count + group.items.length, 0);
  const progress = Math.round(checklist.length / taskCount * 100);
  const visibleNotices = notices.filter((item) => [item.title, item.area, item.authority, item.category].join(' ').toLowerCase().includes(query.toLowerCase()) && (filter === 'all' || item.status === filter || (filter === 'stale' && classifySourceFreshness(item.verifiedAt).state === 'stale')));

  function updateValue(name, value) { setValues((current) => ({ ...current, [name]: value })); setErrors((current) => ({ ...current, [name]: '' })); setPacket(''); }
  function updateNotice(name, value) { setNoticeValues((current) => ({ ...current, [name]: value })); setNoticeErrors((current) => ({ ...current, [name]: '' })); }
  function toggleTask(id) { setChecklist((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]); }
  function prepareReport(event) {
    event.preventDefault();
    if (values.immediateThreat === 'yes') {
      setPacket('');
      setMessage(urgencyDecision.message);
      return;
    }
    const nextErrors = validateIncidentFields(config.reportFields, values);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) { setPacket(''); setMessage('Review the highlighted fields before preparing a local report.'); return; }
    const duplicate = findRoadworkIncidentDuplicate(values, reports);
    const reference = makeLocalIncidentReference(config.issueId);
    const record = { ...values, localReference: reference, createdAt: new Date().toISOString(), localStatus: 'Prepared locally', possibleDuplicate: Boolean(duplicate), duplicateOf: duplicate?.localReference || '' };
    setReports((current) => [...current, record]);
    setPacket(buildLocalIncidentPacket(config, values, checklist, reference, Boolean(duplicate)));
    setMessage(duplicate ? 'A similar local draft exists. Compare them before taking further action.' : 'Local preparation record created. Nothing was submitted.');
    setTab('followup');
  }
  function addNotice(event) {
    event.preventDefault();
    const nextErrors = validateNoticeRecord(config.noticeFields, noticeValues);
    setNoticeErrors(nextErrors);
    if (Object.keys(nextErrors).length) { setMessage('Complete the notice fields and provide an official HTTPS source.'); return; }
    const notice = { ...noticeValues, localId: 'NOTICE-' + Date.now().toString(36).toUpperCase(), status: noticeValues.status || 'unverified', addedAt: new Date().toISOString() };
    setNotices((current) => [...current, notice]);
    setNoticeValues({});
    setMessage('Notice added to this page session only. The source and status still require independent authority confirmation.');
  }
  const summary = useMemo(() => ({
    reports: reports.length,
    possibleDuplicates: reports.filter((item) => item.possibleDuplicate).length,
    notices: notices.length,
    staleNotices: notices.filter((item) => classifySourceFreshness(item.verifiedAt).state === 'stale').length,
  }), [reports, notices]);

  return <main className="ecw-shell">
    <header className="ecw-hero"><p className="ecw-eyebrow">Emergency public service · preparation workspace</p><h2>{config.displayTitle}</h2><p>{config.description}</p><aside role="note"><strong>Safety and privacy:</strong> {config.safetyNotice}</aside></header>
    <section className="ecw-statusbar" aria-label="Source status"><strong>Authority data state:</strong> <span className={'ecw-state ecw-state-' + availability.state}>{availability.label}</span><p>Current source records are not supplied by a live government feed. A user-entered URL is not independently verified by this site.</p></section>
    <section className="ecw-metrics" aria-label="Local session summary"><article><span>Local reports</span><strong>{summary.reports}</strong></article><article><span>Possible duplicates</span><strong>{summary.possibleDuplicates}</strong></article><article><span>Notice records</span><strong>{summary.notices}</strong></article><article><span>Stale notices</span><strong>{summary.staleNotices}</strong></article></section>
    <nav className="ecw-tabs" role="tablist" aria-label="Workspace sections">{[['report','Prepare report'],['directory','Notice and source register'],['guidance','Safety and authority guidance'],['followup','Local follow-up']].map(([id,label]) => <button key={id} type="button" role="tab" id={'ecw-tab-' + id} aria-controls={'ecw-panel-' + id} aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>)}</nav>

    {tab === 'report' && <section className="ecw-panel" role="tabpanel" id="ecw-panel-report" aria-labelledby="ecw-tab-report"><h3>{config.reportHeading}</h3><p>Use approximate location and non-sensitive details only. Do not approach a hazard to collect evidence.</p><form onSubmit={prepareReport} noValidate><div className="ecw-fields">{config.reportFields.map((field) => <Field key={field.name} field={field} value={values[field.name]} onChange={updateValue} error={errors[field.name]} />)}</div><button type="submit">Prepare local report</button><button type="button" className="ecw-secondary" onClick={() => { setValues({}); setErrors({}); setPacket(''); setMessage('Form cleared.'); }}>Clear form</button></form><p role="status" aria-live="polite">{message}</p>{values.hazardType && <aside className="ecw-route-advice"><strong>Authority routing is not automatic.</strong><p>{authorityDecision.state === 'needs-official-confirmation' ? 'Possible responsibility categories to verify: ' + authorityDecision.possibleRoutes.join(', ') + '.' : 'The authority entered by the user remains unverified.'} Confirm the road owner and the competent office through an official source before sending a report.</p></aside>}</section>}

    {tab === 'directory' && <section className="ecw-panel" role="tabpanel" id="ecw-panel-directory" aria-labelledby="ecw-tab-directory"><div className="ecw-panel-heading"><div><h3>Official notice and source register</h3><p>Only add notices that you can trace to an authority-published source.</p></div><button type="button" className="ecw-secondary" onClick={() => downloadFile(config.exportName + '.json', buildLocalExport(notices))}>Export session JSON</button></div>
      <div className="ecw-filters"><label>Search notices<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Notice, area or authority" /></label><label>Notice state<select value={filter} onChange={(event) => setFilter(event.target.value)}><option value="all">All states</option>{['active','suspended','reopened','withdrawn','unverified','unknown','stale'].map((item) => <option key={item}>{item}</option>)}</select></label></div>
      {visibleNotices.length === 0 ? <p className="ecw-empty" role="status">No verified local notices are available in this session. Do not infer that the service is operating or suspended.</p> : <div className="ecw-notices">{visibleNotices.map((item) => <article key={item.localId || item.id}><span className="ecw-notice-state">{item.status || 'unknown'}</span><h4>{item.title || item.service || 'Untitled notice'}</h4><p>{item.area || item.jurisdiction || 'Area not recorded'} · {item.authority || 'Authority not recorded'}</p><p>{item.summary || item.notes || 'No public summary supplied.'}</p>{isIncidentHttpsUrl(item.sourceUrl || item.source) ? <a href={item.sourceUrl || item.source} target="_blank" rel="noreferrer">Open recorded source</a> : <span>Source URL unavailable or invalid</span>}<small>{classifyRoadworkNoticeStatus(item).label}</small></article>)}</div>}
      <details className="ecw-add-notice"><summary>Add a source-backed notice record (session only)</summary><form onSubmit={addNotice}><div className="ecw-fields">{config.noticeFields.map((field) => <Field key={field.name} field={field} value={noticeValues[field.name]} onChange={updateNotice} error={noticeErrors[field.name]} />)}</div><button type="submit">Add local notice</button></form></details>
    </section>}

    {tab === 'guidance' && <section className="ecw-panel" role="tabpanel" id="ecw-panel-guidance" aria-labelledby="ecw-tab-guidance"><h3>Safety-first steps</h3><ol className="ecw-guidance">{config.safetySteps.map((step) => <li key={step}>{step}</li>)}</ol><h3>Authority routing by responsibility</h3><div className="ecw-routes">{config.authorityRoutes.map((route) => <article key={route.role}><h4>{route.role}</h4><p>{route.when}</p><p><strong>Confirm:</strong> {route.confirm}</p></article>)}</div><h3>Common situations</h3><div className="ecw-routes">{config.scenarios.map((scenario) => <article key={scenario.title}><h4>{scenario.title}</h4><p>{scenario.guidance}</p></article>)}</div><h3>Readiness checklist · {progress}%</h3><div className="ecw-progress" role="progressbar" aria-label="Readiness checklist" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}><span style={{ width: progress + '%' }} /></div>{config.checklistGroups.map((group) => <fieldset className="ecw-check-group" key={group.id}><legend>{group.title}</legend>{group.items.map((item,index) => { const id=group.id+':'+index; return <label key={id}><input type="checkbox" checked={checklist.includes(id)} onChange={() => toggleTask(id)} /><span>{item}</span></label>; })}</fieldset>)}<h3>Official starting points</h3><ul>{config.officialStartingPoints.map((source) => <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a> — {source.note}</li>)}</ul></section>}

    {tab === 'followup' && <section className="ecw-panel" role="tabpanel" id="ecw-panel-followup" aria-labelledby="ecw-tab-followup"><div className="ecw-panel-heading"><div><h3>Local report history</h3><p>References created here are not government complaint numbers.</p></div><button type="button" className="ecw-secondary" onClick={() => downloadFile(config.exportName + '-reports.json', buildLocalExport(reports))}>Export local reports</button></div>
      {reports.length === 0 ? <p className="ecw-empty">No local report drafts have been prepared yet.</p> : <div className="ecw-report-list">{reports.map((item) => <article key={item.localReference}><strong>{item.localReference}</strong><span>{item.localStatus}</span><p>{item.category || item.hazardType || item.issueType || 'Report'} · {item.area || item.locality || 'Area not specified'}</p>{item.possibleDuplicate && <p className="ecw-warning">Possible duplicate detected in this session.</p>}<time>{new Date(item.createdAt).toLocaleString()}</time></article>)}</div>}
      {packet && <><h3>Preparation note</h3><pre className="ecw-packet">{packet}</pre><button type="button" onClick={() => downloadFile(config.exportName + '-preparation.txt', packet, 'text/plain;charset=utf-8')}>Download preparation note</button></>}
    </section>}
    <footer className="ecw-footer">Session-only prototype · no live authority feed · no submission endpoint · no emergency dispatch or safety assessment.</footer>
  </main>;
}
