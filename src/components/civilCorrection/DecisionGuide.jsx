import { useState } from 'react';
import { useOptionalAuth } from '../../context/AuthContext';
import { categories, conflictingClaims, evidence, regions, relationships, reviewPacket, route, sources } from './rules';
import './guide.css';

function Source({ id }) {
  const s = sources[id];
  return <p><a href={s.url} rel="noreferrer">{s.authority}</a> · {s.scope}
    <small>{s.effective} · Checked {s.checked}</small></p>;
}

function download(packet) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a'); link.href = url; link.download = 'civil-source-review.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DecisionGuide() {
  const [values, setValues] = useState({ recordType: 'birth', event: '', registration: '', residence: '', relationship: '', category: '', hospital: false, conflict: false });
  const [pair, setPair] = useState(['act', 'delhi']);
  const [queued, setQueued] = useState([]);
  const [message, setMessage] = useState('');
  const [print, setPrint] = useState(false);
  const auth = useOptionalAuth();
  const [busy, setBusy] = useState(false);
  const [editorItems, setEditorItems] = useState(null);
  const [claims, setClaims] = useState(['unclear', 'unclear']);
  const [checks, setChecks] = useState([]);
  const reportedConflict = conflictingClaims(
    { jurisdiction: values.registration, category: values.category, scope: 'reported requirement', claim: claims[0] },
    { jurisdiction: values.registration, category: values.category, scope: 'reported requirement', claim: claims[1] }
  );
  const needsReview = values.conflict || reportedConflict;
  const result = route({ ...values, conflict: needsReview });
  const packet = reviewPacket(values.category, pair, claims, values.registration, values.recordType);
  function change(key, value) {
    setValues(old => ({ ...old, [key]: value }));
    setPrint(false); setMessage('');
  }
  async function reviewRequest(method, body) {
    setBusy(true); setMessage('');
    try {
      const token = method === 'POST' ? null : await auth?.getSessionToken?.();
      const response = await fetch('/api/civil-source-review', {
        method, cache: 'no-store', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok) throw new Error(response.status === 403 || response.status === 401
        ? 'Editor sign-in is required.' : 'Review service unavailable. Export the review packet instead.');
      const data = await response.json();
      if (method === 'GET') setEditorItems(data.items);
      else if (method === 'PATCH') setEditorItems(old => old.filter(item => item.id !== body.id));
      setMessage(method === 'POST' ? 'Source references queued for editorial review.' : 'Review updated.');
    } catch (error) { setMessage(error.message || 'Review service unavailable.'); }
    finally { setBusy(false); }
  }

  return <section className="civil-guide" aria-labelledby="civil-guide-title">
    <h2 id="civil-guide-title">Find the correction route</h2>
    <p>Choose locations independently. Use broad categories only. Do not enter names, certificate numbers or medical details.</p>
    <label>Record type<select value={values.recordType} onChange={e => change('recordType', e.target.value)}>
      <option value="birth">Birth</option><option value="death">Death</option>
    </select></label>
    {[['event', 'State of event'], ['registration', 'State holding original registration'], ['residence', 'Current residence']].map(([key, label]) =>
      <label key={key}>{label}<select value={values[key]} onChange={e => change(key, e.target.value)}>
        <option value="">Choose location</option>{regions.map(r => <option key={r}>{r}</option>)}
      </select></label>)}
    <label>Applicant relationship<select value={values.relationship} onChange={e => change('relationship', e.target.value)}>
      <option value="">Choose relationship</option>{relationships.map(r => <option key={r}>{r}</option>)}
    </select></label>
    <label>Correction category<select value={values.category} onChange={e => change('category', e.target.value)}>
      <option value="">Choose category</option>{Object.entries(categories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
    </select></label>
    <label><input type="checkbox" checked={values.hospital} onChange={e => change('hospital', e.target.checked)} />
      Event at Lok Nayak Hospital, Delhi</label>
    <label><input type="checkbox" checked={values.conflict} onChange={e => change('conflict', e.target.checked)} />
      Official instructions appear to conflict</label>
    <div aria-live="polite">
      {result.state === 'incomplete' ? <p>Complete the location and category choices to see a route.</p> :
        result.state === 'review' ? <p>Guidance needs editorial review. Confirm the applicable rule with the registrar.</p> :
          result.state === 'confirm' ? <><p>Ask the office holding the original entry to confirm jurisdiction and local rules. The locations or applicant role need further confirmation.</p><Source id="act" /></> :
            <><p>{result.reason}</p><Source id="delhi" /></>}
    </div>
    {result.state === 'confirm' && values.recordType === 'death' && values.hospital && values.event === 'Delhi' &&
      values.registration === 'Delhi' && <><p>Lok Nayak Hospital lists a separate verification process for deaths at that hospital. Confirm it with the hospital and municipal registrar.</p><Source id="hospital" /></>}
    {result.state === 'scoped' && <section>
      <h3>Evidence preparation</h3>
      <p>{evidence[values.category]}</p>
      <p>The Delhi charter for birth corrections describes declarations from two knowledgeable people for substantive errors.
        Ask the registrar whether this applies to your case.</p>
      <Source id="delhi" />
      {result.hospital && <><p>For a Lok Nayak Hospital verification request, its published process asks for the hospital document and identity/residence evidence.
        An attested affidavit is listed for medico-legal cases. The municipal authority issues the final corrected certificate.</p><Source id="hospital" /></>}
      <p>For date or place changes, the registrar may need further evidence. A court order is not assumed here.</p>
    </section>}
    <Source id="act" />
    {needsReview && <section>
      <h3>Send conflicting guidance for editorial review</h3>
      <p>Select the two sources. Different scopes may explain an apparent conflict. No personal records are included.</p>
      <p>Compare your readings of the same requirement in the same jurisdiction. These readings are unverified.</p>
      {claims.map((claim, index) => <label key={index}>Reading {index + 1}
        <select value={claim} onChange={e => setClaims(old => old.map((v, i) => i === index ? e.target.value : v))}>
          {['unclear', 'required', 'not required'].map(v => <option key={v}>{v}</option>)}
        </select>
      </label>)}
      {pair.map((id, index) => <label key={index}>Source {index + 1}<select value={id} onChange={e => {
        setPair(old => old.map((v, i) => i === index ? e.target.value : v));
      }}>{Object.entries(sources).map(([key, s]) => <option key={key} value={key}>{s.authority}</option>)}</select></label>)}
      <button className="btn btn-secondary" disabled={!packet || busy} onClick={() => {
        setQueued(old => [...old, packet]); reviewRequest('POST', { category: values.category, sourceIds: pair, readings: claims, jurisdiction: values.registration, recordType: values.recordType });
      }}>Send source references for editorial review</button>
      {queued.length > 0 && <button className="btn btn-secondary" onClick={() => download(queued)}>Export review queue for editors</button>}
      <p>The local packet can also be exported if the review service is unavailable.</p>
    </section>}
    {result.state !== 'incomplete' && <section>
      <h3>Preparation checklist</h3>
      {['Identify the office holding the original entry', 'Ask which supporting records and declarations apply',
        'Prepare a request describing the error and the correction sought', 'Confirm the submission method and retain an acknowledgement'].map(s =>
        <label key={s}><input type="checkbox" checked={checks.includes(s)} onChange={() =>
          setChecks(old => old.includes(s) ? old.filter(v => v !== s) : [...old, s])} /> {s}</label>)}
      <button className="btn btn-secondary" onClick={() => { setPrint(true); setTimeout(() => window.print(), 0); }}>Print preparation summary</button>
      {print && <div className="civil-print"><h3>Request preparation summary</h3>
        <p>Event: {values.event} · Registration: {values.registration} · Residence: {values.residence}</p>
        <p>Record: {values.recordType} · Relationship: {values.relationship} · Category: {categories[values.category]}</p>
        <p>Completed preparation: {checks.join('; ') || 'None marked'}</p>
        <p>Route: {result.state === 'scoped' ? result.reason : 'Confirm with original registrar'}</p>
        <p>Source: {sources[result.source || 'act'].url} · Checked {sources[result.source || 'act'].checked}</p>
        {result.state === 'scoped' && <p>Evidence preparation: {evidence[values.category]}</p>}
        {result.state === 'scoped' && result.hospital && <p>Hospital source: {sources.hospital.url} · Checked {sources.hospital.checked}</p>}
      </div>}
    </section>}
    {auth?.user && <details>
      <summary>Editorial review console</summary>
      <button className="btn btn-secondary" disabled={busy} onClick={() => reviewRequest('GET')}>Load pending reviews</button>
      {editorItems?.map(item => <article key={item.id}>
        <p>{categories[item.category]} · {item.jurisdiction} · {item.recordType} · {item.readings?.join(' / ')} · {item.sourceIds.map(id => sources[id]?.authority).join(' / ')}</p>
        {item.sourceIds.map(id => sources[id] && <Source key={id} id={id} />)}
        {['confirmed', 'different scope', 'needs follow-up'].map(decision => <button key={decision}
          className="btn btn-secondary" disabled={busy} onClick={() => reviewRequest('PATCH', { id: item.id, decision })}>{decision}</button>)}
      </article>)}
    </details>}
    <p role="status">{message}</p>
    <p>Guidance only. The registrar decides corrections. This guide cannot change a civil register.</p>
  </section>;
}
