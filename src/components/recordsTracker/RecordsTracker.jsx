import { useState } from 'react';
import { act, addVersion, authorities, buildDraft, categories, checked, eventTypes, likelyAuthorities, splitScope, statuses, suggestStatus } from './records';
import './tracker.css';

function download(bundle) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'records-request-review.json'; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const today = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

export default function RecordsTracker() {
  const [original, setOriginal] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [items, setItems] = useState([]);
  const [draft, setDraft] = useState('');
  const [versions, setVersions] = useState([]);
  const [response, setResponse] = useState('');
  const [matrix, setMatrix] = useState({});
  const [events, setEvents] = useState([]);
  const [eventType, setEventType] = useState(eventTypes[0]);
  const [eventDate, setEventDate] = useState('');
  const [eventAuthority, setEventAuthority] = useState('');
  const [consent, setConsent] = useState(false);
  const [message, setMessage] = useState('');

  function changed() { setConsent(false); setMessage(''); }
  function addItems() {
    const lines = splitScope(original);
    if (!lines.length) { setMessage('Enter one record item per line.'); return; }
    const newItems = lines.filter(line => !items.some(item => item.text === line))
      .filter((line, i, all) => all.indexOf(line) === i)
      .map(text => ({ text, category, authority: '' }));
    const next = [...items, ...newItems];
    if (!newItems.length) { setMessage('These items are already listed.'); return; }
    const generated = buildDraft(next);
    setItems(next); setDraft(generated); setMatrix({});
    if (next.every(item => item.text.trim())) setVersions(addVersion(versions, original, next, generated));
    changed();
    setMessage(newItems.length + ' record items added. Select likely custodians and review the draft.');
  }
  function updateItem(index, patch) {
    const next = items.map((item, i) => i === index ? { ...item, ...patch } : item);
    setItems(next); changed();
  }
  function regenerate() {
    try {
      const generated = buildDraft(items);
      const next = addVersion(versions, original, items, generated);
      setDraft(generated); setVersions(next); changed();
      setMessage('New generated draft version saved.');
    } catch (error) { setMessage(error.message); }
  }
  function save() {
    try {
      setVersions(addVersion(versions, original, items, draft));
      setMessage('Draft version saved in this session.'); setConsent(false);
    } catch (error) { setMessage(error.message); }
  }
  function addEvent(event) {
    event.preventDefault();
    if (!eventDate || eventDate > today()) { setMessage('Choose a real event date up to today.'); return; }
    setEvents(old => [...old, { type: eventType, date: eventDate, authority: eventAuthority || 'Unconfirmed' }]
      .sort((a, b) => a.date.localeCompare(b.date)));
    setEventDate(''); changed(); setMessage('Timeline event added.');
  }
  return <section className="records-tracker" aria-labelledby="records-title">
    <h2 id="records-title">Public records request and response tracker</h2>
    <p>Prepare focused requests for likely record holders. This workspace offers general information, cannot determine legal rights and cannot guarantee disclosure.</p>
    <p>Check the <a href={act} rel="noreferrer">Right to Information Act, sections 6, 7 and 19</a> and the relevant authority’s rules.
      Procedures and time limits can vary with the circumstances. No statutory deadline is calculated here.</p>
    <p>Keep names, identifiers and sensitive third-party details out of drafts and responses.
      Text stays in memory on this page. Review and redact it before exporting.</p>
    <label>Original scope, one record item per line
      <textarea value={original} maxLength={4000} onChange={e => { setOriginal(e.target.value); changed(); }} />
    </label>
    <label>Record category
      <select value={category} onChange={e => { setCategory(e.target.value); changed(); }}>
        {categories.map(c => <option key={c}>{c}</option>)}
      </select>
    </label>
    <button className="btn btn-secondary" onClick={addItems}>Add focused items</button>
    {items.map((item, index) => <fieldset key={index}>
      <legend>Record item {index + 1}</legend>
      <label>Separately answerable record
        <textarea value={item.text} onChange={e => {
          updateItem(index, { text: e.target.value }); setMatrix(old => ({ ...old, [index]: undefined }));
        }} />
      </label>
      <p>Likely custodians for {item.category}. Confirm the responsible office before filing.</p>
      <label>Likely authority
        <select value={item.authority} onChange={e => updateItem(index, { authority: e.target.value })}>
          <option value="">Unconfirmed</option>
          {likelyAuthorities(item.category).map(a => <option key={a.id} value={a.id}>{a.name} · {a.jurisdiction}</option>)}
        </select>
      </label>
      {likelyAuthorities(item.category).map(a => <p key={a.id}><a href={a.source} rel="noreferrer">{a.name} source</a> · Checked {checked} · {a.note}</p>)}
    </fieldset>)}
    {items.length > 0 && <>
      <label>Draft for review<textarea value={draft} onChange={e => { setDraft(e.target.value); changed(); }} /></label>
      <p>After changing items, generate a new version to update the draft. Earlier versions remain available.</p>
      <button className="btn btn-secondary" onClick={regenerate}>Generate new draft version</button>
      <button className="btn btn-secondary" onClick={save}>Save draft version</button>
    </>}
    <h3>Response analysis</h3>
    <label>Response text, with private details removed
      <textarea value={response} maxLength={20000} onChange={e => { setResponse(e.target.value); setMatrix({}); changed(); }} />
    </label>
    <p>Suggestions look for exact item wording. A mention does not establish that a record was disclosed.
      Review each status against the response.</p>
    <ul>{items.map((item, index) => <li key={index}>
      <p>{index + 1}. {item.text}</p>
      <label>Status for item {index + 1}
        <select value={matrix[index] || 'Unanswered'} onChange={e => {
          setMatrix(old => ({ ...old, [index]: e.target.value })); changed();
        }}>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select>
      </label>
      <p>{matrix[index] ? 'User-reviewed status' : 'Awaiting review'} · Text suggestion: {suggestStatus(response, item)}</p>
    </li>)}</ul>
    <h3>Chronology</h3>
    <form onSubmit={addEvent}>
      <label>Event type<select value={eventType} onChange={e => setEventType(e.target.value)}>
        {eventTypes.map(type => <option key={type}>{type}</option>)}
      </select></label>
      <label>Event date<input type="date" required max={today()} value={eventDate} onChange={e => setEventDate(e.target.value)} /></label>
      <label>Office<select value={eventAuthority} onChange={e => setEventAuthority(e.target.value)}>
        <option value="">Unconfirmed</option>
        {authorities.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select></label>
      <button className="btn btn-secondary">Add event</button>
    </form>
    <ol>{events.map((e, index) => <li key={index}>{e.date} · {e.type} · {authorities.find(a => a.id === e.authority)?.name || 'Unconfirmed'}
      <button onClick={() => { setEvents(old => old.filter((_, i) => i !== index)); changed(); }}>Remove</button>
    </li>)}</ol>
    <h3>Draft version history</h3>
    <ol>{versions.map(v => <li key={v.version}>Version {v.version} · {v.savedAt}
      <details><summary>Review preserved original and draft</summary><p>Original scope</p><pre>{v.original}</pre><p>Draft</p><pre>{v.draft}</pre></details>
    </li>)}</ol>
    <p>Exports include the original scope, response and all draft versions. Remove private details from the exported copy before sharing.</p>
    <label><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
      I reviewed the export for third-party details and removed information that should stay private.</label>
    <button className="btn btn-primary" disabled={!consent} onClick={() => {
      download({ schemaVersion: 1, original, items, draft, versions, response,
        matrix: items.map((item, i) => ({ item: item.text, status: matrix[i] || 'Unanswered', reviewed: Boolean(matrix[i]), suggestion: suggestStatus(response, item) })), events });
      setConsent(false);
    }}>Export for review</button>
    <button className="btn btn-secondary" onClick={() => {
      setOriginal(''); setItems([]); setDraft(''); setVersions([]); setResponse(''); setMatrix({});
      setEvents([]); setEventDate(''); setEventAuthority(''); setConsent(false); setMessage('Workspace cleared.');
    }}>Clear workspace</button>
    <p role="status">{message}</p>
  </section>;
}
