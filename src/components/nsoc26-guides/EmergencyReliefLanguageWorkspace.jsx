import { useMemo, useState } from 'react';
import './EmergencyReliefLanguageWorkspace.css';

export const EMERGENCYRELIEFLANGUAGEWORKSPACE_FIELDS = [{"name":"region","label":"State / district","type":"text","required":true},{"name":"reliefType","label":"Relief service or benefit","type":"select","required":true,"options":["Emergency relief assistance","Temporary shelter support","Food or essential supply support","Damage or livelihood assistance","Other / not yet clear"]},{"name":"language","label":"Preferred assistance language","type":"text","required":true},{"name":"formVersion","label":"Official form title / version","type":"text","required":false},{"name":"issue","label":"Non-sensitive question or form difficulty","type":"textarea","required":true}];
export const EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS = ["Locate the relief notice on the responsible State/UT or district website.","Confirm the form title, issuing department, version and publication date.","Check whether an official translation or language-assistance service is listed.","Compare translated guidance with the current official form before relying on it.","List only documents explicitly required by the current authority instructions.","Keep Aadhaar numbers, bank details, OTPs and medical records out of this preparation workspace.","Use the authority's published grievance channel and retain its acknowledgement privately."];
export const EMERGENCYRELIEFLANGUAGEWORKSPACE_SCENARIOS = [["No translated form is published","Do not treat a machine translation or forwarded copy as an official form. Ask the issuing department whether language assistance is available."],["Two form versions appear online","Prefer the current authority notice and ask the department to confirm which version is accepted."],["A portal is inaccessible in the preferred language","Look for an official facilitation centre or published language-support contact; do not share credentials with intermediaries."]];

export function validateEmergencyReliefLanguageWorkspace(values) {
  const errors = {};
  for (const field of EMERGENCYRELIEFLANGUAGEWORKSPACE_FIELDS) {
    if (field.required && !String(values[field.name] || '').trim()) errors[field.name] = 'This field is required.';
    if (String(values[field.name] || '').length > (field.type === 'textarea' ? 500 : 160)) errors[field.name] = 'Please shorten this entry.';
  }
  return errors;
}

export function buildEmergencyReliefLanguageWorkspaceNote(values, completed) {
  const errors = validateEmergencyReliefLanguageWorkspace(values);
  if (Object.keys(errors).length) return { ok: false, errors, text: '' };
  const lines = ['[NSOC26][level3][feature] Public emergency relief grievance language assistance and form preparation workspace', '', ...EMERGENCYRELIEFLANGUAGEWORKSPACE_FIELDS.map((field) => field.label + ': ' + (String(values[field.name] || '').trim() || 'Not supplied')), '', 'Preparation checklist:', ...EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS.map((task, index) => (completed.includes(index) ? '[x] ' : '[ ] ') + task), '', 'This is a locally prepared note only. It has not been submitted to an authority and does not confirm eligibility, service availability or official status.'];
  return { ok: true, errors: {}, text: lines.join('\\n') };
}

function downloadNote(text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = '8140-emergency-relief-grievance-language-assistance-form-preparation.txt'; anchor.click(); URL.revokeObjectURL(url);
}

export default function EmergencyReliefLanguageWorkspace() {
  const [values, setValues] = useState({});
  const [completed, setCompleted] = useState([]);
  const [errors, setErrors] = useState({});
  const [prepared, setPrepared] = useState('');
  const [status, setStatus] = useState('');
  const [showAllTasks, setShowAllTasks] = useState(false);
  const progress = Math.round(completed.length / EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS.length * 100);
  const note = useMemo(() => buildEmergencyReliefLanguageWorkspaceNote(values, completed), [values, completed]);
  function update(name, value) { setValues((current) => ({ ...current, [name]: value })); setErrors((current) => ({ ...current, [name]: '' })); }
  function prepare(event) {
    event.preventDefault();
    const result = buildEmergencyReliefLanguageWorkspaceNote(values, completed);
    setErrors(result.errors);
    if (!result.ok) { setPrepared(''); setStatus('Complete the required fields before preparing the note.'); return; }
    setPrepared(result.text); setStatus('Draft prepared locally. Review every detail and confirm the official process before sharing it.');
  }
  function toggleTask(index) { setCompleted((current) => current.includes(index) ? current.filter((item) => item !== index) : [...current, index]); }
  return <main className="emergencyrelieflanguageworkspace-shell">
    <header className="ecw-header"><p className="ecw-kicker">Emergency relief · language access</p><h2>[NSOC26][level3][feature] Public emergency relief grievance language assistance and form preparation workspace</h2><p>Prepare a plain-language relief grievance brief, identify official language assistance and keep the form version and jurisdiction visible before using an authority\\'s own submission channel.</p><aside role="note">This workspace stores entries only in the current page session. It does not submit relief claims or collect identity, bank, OTP or medical details.</aside></header>
    <section className="ecw-panel"><div className="ecw-title"><div><h3>Prepare a grievance brief</h3><p>Use non-sensitive details only. Required fields are marked.</p></div><span>Session only</span></div>
      <form onSubmit={prepare} noValidate><div className="ecw-fields">{EMERGENCYRELIEFLANGUAGEWORKSPACE_FIELDS.map((field) => <label key={field.name}>{field.label}{field.required ? ' *' : ''}{field.type === 'select' ? <select value={values[field.name] || ''} onChange={(event) => update(field.name, event.target.value)}><option value="">Choose an option</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select> : field.type === 'textarea' ? <textarea rows="3" maxLength="500" value={values[field.name] || ''} onChange={(event) => update(field.name, event.target.value)} /> : <input type="text" maxLength="160" value={values[field.name] || ''} onChange={(event) => update(field.name, event.target.value)} />}{errors[field.name] && <small className="ecw-error">{errors[field.name]}</small>}</label>)}</div><button type="submit">Prepare local note</button></form><p className="ecw-status" role="status" aria-live="polite">{status || 'No information is sent or saved by this workspace.'}</p>
      {prepared && <div className="ecw-preview"><h4>Review your draft</h4><pre>{prepared}</pre><button type="button" onClick={() => downloadNote(prepared)}>Download text note</button></div>}
    </section>
    <section className="ecw-panel"><div className="ecw-title"><div><h3>Readiness checklist</h3><p>Track what you have checked against current official instructions.</p></div><strong>{completed.length}/{EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS.length}</strong></div><div className="ecw-progress" role="progressbar" aria-label="Preparation progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={progress}><span style={{ width: progress + '%' }} /></div><ul className="ecw-checks">{EMERGENCYRELIEFLANGUAGEWORKSPACE_TASKS.map((task, index) => <li key={task}><label><input type="checkbox" checked={completed.includes(index)} onChange={() => toggleTask(index)} /><span>{task}</span></label></li>)}</ul></section>
    <section className="ecw-panel"><h3>Situations to watch for</h3><div className="ecw-scenarios">{EMERGENCYRELIEFLANGUAGEWORKSPACE_SCENARIOS.map(([title, detail]) => <article key={title}><h4>{title}</h4><p>{detail}</p></article>)}</div><button className="ecw-link" type="button" onClick={() => setShowAllTasks((value) => !value)}>{showAllTasks ? 'Hide' : 'Show'} source-check reminders</button>{showAllTasks && <ul><li>National Government Services Portal: https://services.india.gov.in/</li><li>National Portal of India: https://www.india.gov.in/</li><li>Use CPGRAMS only where the matter is within Central Government grievance jurisdiction: https://pgportal.gov.in/</li></ul>}</section>
  </main>;
}
