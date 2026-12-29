import { useState } from 'react';
import { INDIAN_STATES_AND_UTS } from '../../data/jurisdictions';
import { authorities } from './catalog';
import { request, useRegisterFeed } from './client';
import {
  categories, categoryLabels, emptyObservation, emptyOfficial, flagReasons, jurisdiction, kinds, measures,
  observationSummary, recordStates, today, validObservation, validObservationDraft, validOfficial,
} from './model';

const draftKey = 'civic-contractor-safety-observation-v1';
function Options({ options }) {
  return Object.entries(options).map(([value, label]) => <option key={value} value={value}>{label}</option>);
}
export function LocationFields({ value, change }) {
  return <>
    <label>State or territory<select value={value.state} onChange={e => change({ state: e.target.value, district: '', municipality: '' })}>
      <option value="">Choose a state</option>{INDIAN_STATES_AND_UTS.map(s => <option key={s}>{s}</option>)}
    </select></label>
    <label>District<input value={value.district} maxLength={60} disabled={!value.state} onChange={e => change({ district: e.target.value, municipality: '' })} /></label>
    <label>Municipality (optional)<input value={value.municipality} maxLength={60} disabled={!value.district} onChange={e => change({ municipality: e.target.value })} /></label>
    <small>Use public administrative areas only. Never enter a home address or a person's name.</small>
  </>;
}
export function ObservationForm() {
  const [form, setForm] = useState(emptyObservation);
  const [step, setStep] = useState(0);
  const [remember, setRemember] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  function save(next) {
    if (!validObservationDraft(next)) return;
    try { sessionStorage.setItem(draftKey, JSON.stringify({ ...next, consent: false })); }
    catch { setMessage('Session storage unavailable. Keep this page open to retain your draft.'); }
  }
  function change(patch) {
    const next = { ...form, ...patch, consent: false };
    setForm(next); setMessage(''); setSent(false);
    if (remember) save(next);
  }
  function clear() {
    try { sessionStorage.removeItem(draftKey); } catch { /* unavailable */ }
    setRemember(false); setForm(emptyObservation()); setStep(0); setSent(false);
  }
  function restore() {
    try {
      const saved = JSON.parse(sessionStorage.getItem(draftKey) || 'null');
      if (!validObservationDraft(saved)) throw Error('invalid');
      setForm({ ...saved, consent: false }); setRemember(true); setStep(0); setSent(false);
      setMessage('Session draft restored.');
    } catch { setMessage('No valid session draft is available.'); }
  }
  async function submit() {
    if (!validObservation(form)) return;
    setBusy(true); setMessage('Sending for review…');
    try {
      const result = await request(null, { body: { action: 'submit', observation: form } });
      if (!result.id) throw Error('invalid response');
      clear(); setSent(true);
      setMessage(result.duplicate ? 'An identical observation already exists. It remains a community report.' :
        'Observation received for site review. No official complaint was filed.');
    } catch { setMessage('Submission unconfirmed. Retry safely or check your connection.'); }
    finally { setBusy(false); }
  }
  const locationReady = !!form.state && !!form.district && validObservationDraft(form);
  const dateReady = !!form.observedOn && validObservationDraft(form);
  return <section>
    <h2>Prepare a community observation</h2>
    <p>Record only what you can safely observe from a public place. Do not identify workers, contractors or reporters. For immediate danger, move to safety and contact local emergency services.</p>
    <label><input type="checkbox" checked={remember} onChange={e => {
      if (e.target.checked) { setRemember(true); save(form); }
      else { try { sessionStorage.removeItem(draftKey); } catch { /* unavailable */ } setRemember(false); }
    }} /> Keep a draft in this browser tab session</label>
    <p>Someone using this browser may see a saved draft.</p>
    <button onClick={restore}>Restore draft</button> <button onClick={() => { clear(); setMessage('Draft cleared.'); }}>Clear draft</button>
    <h3 aria-live="polite">Step {step + 1} of 3 · {['Location', 'Observation', 'Review'][step]}</h3>
    <ol className="csr-progress" aria-label="Observation progress">{['Location', 'Observation', 'Review'].map((s, i) =>
      <li key={s} aria-current={step === i ? 'step' : undefined}>{s}</li>)}</ol>
    {step === 0 && <div className="csr-grid"><LocationFields value={form} change={change} /></div>}
    {!validObservationDraft(form) && <p role="alert">Check the location and date. Use broad area names without extra spaces or personal details.</p>}
    {step === 1 && <div className="csr-grid">
      <label>Visible concern<select value={form.category} onChange={e => change({ category: e.target.value })}>
        {categories.map(c => <option key={c} value={c}>{categoryLabels[c]}</option>)}
      </select></label>
      <label>Observed date<input type="date" max={today()} value={form.observedOn} onChange={e => change({ observedOn: e.target.value })} /></label>
    </div>}
    {step === 2 && <>
      <p>{observationSummary(form)}</p>
      <p>Only this broad location, date and category are sent for site review. Publication does not establish a violation.</p>
      <label><input type="checkbox" checked={form.consent} onChange={e => setForm(f => ({ ...f, consent: e.target.checked }))} /> I agree this observation may be published after review</label>
      <button disabled={busy || !validObservation(form)} onClick={submit}>Submit for site review</button>
      <button onClick={() => window.print()}>Print this draft</button>
      <div className="csr-print"><h2>Private observation draft</h2><p>{observationSummary(form)}</p>
        <p>User preparation only. No official report or finding has been made.</p></div>
    </>}
    {!sent && <div>
      {step > 0 && <button disabled={busy} onClick={() => setStep(step - 1)}>Previous step</button>}
      {step < 2 && <button disabled={step === 0 ? !locationReady : !dateReady} onClick={() => { setStep(step + 1); setMessage(''); }}>Next step</button>}
    </div>}
    <p role="status">{message}</p>
  </section>;
}

export function SourcePublisher({ getToken, onPublished }) {
  const [form, setForm] = useState(emptyOfficial);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const change = patch => { setForm(old => ({ ...old, ...patch, confirmed: false })); setMessage(''); };
  const field = (key, label, props = {}) => <label>{label}<input value={form[key]} {...props}
    onChange={e => change({ [key]: props.type === 'date' || key === 'sourceUrl' || key.endsWith('Id') ?
      e.target.value : e.target.value.toUpperCase() })} /></label>;
  async function publish(e) {
    e.preventDefault();
    if (!validOfficial(form)) { setMessage('Check the jurisdiction, public references, dates and source confirmation.'); return; }
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw Error('sign-in');
      const result = await request(null, { token, body: { action: 'publish-record', record: form } });
      setMessage('Source record ' + result.status + ' · ' + result.id);
      setForm(emptyOfficial()); onPublished();
    } catch { setMessage('Publication unconfirmed. Check your scope and linked versions, then retry.'); }
    finally { setBusy(false); }
  }
  return <section>
    <h2>Publish a source record</h2>
    <p>Site administrators must inspect the actual public document. Use only published reference codes, never names or personal identifiers. A repeat violation requires an explicit authority finding and a linked earlier finding.</p>
    <form onSubmit={publish}>
      <div className="csr-grid">
        <label>Issuing authority<select value={form.authority} onChange={e => change({ authority: e.target.value })}>
          <Options options={Object.fromEntries(Object.entries(authorities).map(([k, a]) => [k, a.name]))} />
        </select></label>
        <LocationFields value={form} change={change} />
        <label>Record type<select value={form.kind} onChange={e => change({ kind: e.target.value })}><Options options={kinds} /></select></label>
        <label>Published concern category<select value={form.category} onChange={e => change({ category: e.target.value })}>
          <Options options={categoryLabels} />
        </select></label>
        <label>Published corrective measure<select value={form.measure} onChange={e => change({ measure: e.target.value })}><Options options={measures} /></select></label>
        {field('documentRef', 'Public document reference', { maxLength: 32 })}
        {field('contractRef', 'Public contract reference', { maxLength: 32 })}
        {field('contractorRef', 'Public contractor code (optional)', { maxLength: 32 })}
        {field('incidentRef', 'Public incident reference', { maxLength: 32 })}
        {field('sourceUrl', 'Official document HTTPS URL', { type: 'url', maxLength: 500 })}
        {field('published', 'Publication date', { type: 'date', max: today() })}
        {field('effective', 'Effective date (if published)', { type: 'date' })}
        <label>Source status<select value={form.recordState} onChange={e => change({ recordState: e.target.value })}>
          {recordStates.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <label>Version<input type="number" min="1" max="100" value={form.version} onChange={e => change({ version: Number(e.target.value) })} /></label>
        {field('previousId', 'Previous record ID for a new version', { maxLength: 64 })}
        {field('relatedId', 'Related record ID for action, closure or repeat finding', { maxLength: 64 })}
      </div>
      <p>Reference codes must contain a digit and use letters, digits, /, _ or -. Linked record IDs are shown in the register.</p>
      <label><input type="checkbox" checked={form.confirmed} onChange={e => setForm(f => ({ ...f, confirmed: e.target.checked }))} />
        I checked that the source explicitly supports these fields and the selected finding</label>
      <button disabled={busy} type="submit">Publish checked record</button>
      <p role="status">{message}</p>
    </form>
  </section>;
}

export function ReviewQueue({ getToken }) {
  const feed = useRegisterFeed('queue', getToken);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function review(id, decision) {
    setBusy(true);
    try {
      const token = await getToken();
      if (!token) throw Error('sign-in');
      await request(null, { token, body: { action: 'review', id, decision } });
      setMessage('Review recorded. Published observations remain unverified community reports.');
      feed.refresh();
    } catch { setMessage('Review unconfirmed. Refresh the queue before retrying.'); }
    finally { setBusy(false); }
  }
  return <section>
    <h2>Scoped review queue</h2>
    <p>Review broad, privacy-safe observations. Publishing does not establish an official violation.</p>
    <p role="status">{message || feed.status}</p>
    {feed.status === 'ready' && !feed.rows.length && <p>No pending observations on the loaded pages.</p>}
    {feed.rows.map(row => <article className="csr-card" key={row.id}>
      {row.type === 'source-flag' ? <>
        <p>Source flag · {flagReasons[row.reason]} · record <code>{row.recordId}</code></p>
        <p>Correct the source by publishing a new version if needed. Closing this flag does not change the record.</p>
        <button disabled={busy} onClick={() => review(row.id, 'resolved')}>Mark reviewed</button>
      </> : <>
        <p>{observationSummary(row)}</p>
        <button disabled={busy} onClick={() => review(row.id, 'published')}>Publish as community observation</button>
      </>}
      <p>{jurisdiction(row)} · pending site review</p>
      <button disabled={busy} onClick={() => review(row.id, 'rejected')}>Reject</button>
    </article>)}
    <button onClick={feed.refresh}>Refresh queue</button>
    {feed.next && <button disabled={feed.status === 'loading'} onClick={feed.more}>Load more</button>}
  </section>;
}
