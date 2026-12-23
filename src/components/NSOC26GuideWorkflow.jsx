import React, { useMemo, useState } from 'react';
export default function NSOC26GuideWorkflow({ guide }) {
  const config = guide.workflow;
  const initial = useMemo(() => Object.fromEntries(config.fields.map((f) => [f.name, ''])), [config]);
  const [values, setValues] = useState(initial);
  const [result, setResult] = useState('');
  const update = (name, value) => setValues((old) => ({ ...old, [name]: value }));
  function prepare(event) {
    event.preventDefault();
    const missing = config.fields.filter((f) => f.required && !String(values[f.name] || '').trim());
    if (missing.length) { setResult('Please complete: ' + missing.map((f) => f.label).join(', ')); return; }
    setResult(config.fields.map((f) => f.label + ': ' + (values[f.name] || 'Not supplied')).join('\n') + '\n\nNext steps:\n' + config.nextSteps.map((s, i) => (i + 1) + '. ' + s).join('\n') + '\n\nLocal preparation only. No application is submitted and no official status is confirmed.');
  }
  function download() {
    const blob = new Blob([result], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a');
    a.href = url; a.download = 'service-action-plan.txt'; a.click(); URL.revokeObjectURL(url);
  }
  return <section className="ng-panel" aria-labelledby="ng-feature-workflow"><h2 id="ng-feature-workflow">{config.heading}</h2><p className="ng-muted">{config.description}</p><form onSubmit={prepare}><div className="ng-fields">{config.fields.map((f) => <label key={f.name}>{f.label}{f.required ? ' *' : ''}{f.type === 'select' ? <select required={!!f.required} value={values[f.name]} onChange={(e) => update(f.name,e.target.value)}><option value="">Choose</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select> : f.type === 'textarea' ? <textarea required={!!f.required} maxLength={600} value={values[f.name]} onChange={(e) => update(f.name,e.target.value)} placeholder={f.placeholder || ''}/> : <input type={f.type || 'text'} required={!!f.required} maxLength={160} value={values[f.name]} onChange={(e) => update(f.name,e.target.value)} placeholder={f.placeholder || ''}/>}</label>)}</div><div className="ng-actions"><button type="submit">Prepare action plan</button><button type="button" className="ng-secondary" onClick={() => {setValues(initial);setResult('Form cleared.');}}>Clear</button></div></form>{result && <div className="ng-status" role="status" aria-live="polite"><pre style={{whiteSpace:'pre-wrap'}}>{result}</pre><button type="button" onClick={download}>Download plan</button></div>}<h3>Official follow-up steps</h3><ol>{config.nextSteps.map((s) => <li key={s}>{s}</li>)}</ol><p className="ng-privacy">Privacy: data remains in this page session. Do not enter passwords, OTPs, bank credentials or unnecessary personal records.</p></section>;
}