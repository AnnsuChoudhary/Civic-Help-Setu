import { useState } from 'react';
import sources from './sources.json';
import reviews from './reviews.json';

import { checkLink, compareHash } from './compare';

function CopyCheck({ history }) {
  const [message, setMessage] = useState('');
  async function compare(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 10000000) return setMessage('Choose a notice under 10 MB.');
    const control = event.target;
    control.disabled = true;
    try {
      const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      setMessage(compareHash(hash, history));
    } catch {
      setMessage('Could not compare this file. Check the official source.');
    } finally {
      control.disabled = false;
      control.value = '';
    }
  }
  return (
    <div>
      <label>Compare a saved public notice locally (no upload)
        <input type="file" style={{ maxWidth: '100%' }} onChange={compare} />
      </label>
      <p role="status">{message}</p>
    </div>
  );
}

export default function NoticeWatch() {
  const [id, setId] = useState('mea');
  const [input, setInput] = useState('');
  const source = sources[id];
  const history = reviews.filter(record => record.id === id);
  return (
    <section className="card" aria-labelledby="notice-watch" style={{ overflowWrap: 'anywhere' }}>
      <h2 id="notice-watch">Check an internship notice</h2>
      <p>Compare a public link locally. Leave out personal or application links. No address is opened or saved by this checker.</p>
      <label htmlFor="notice-source">Official programme or repository</label>
      <select id="notice-source" className="input-field" value={id}
        onChange={event => { setId(event.target.value); setInput(''); }}>
        {Object.entries(sources).map(([key, item]) => <option key={key} value={key}>{item.name}</option>)}
      </select>
      <label htmlFor="notice-link">Notice address to compare</label>
      <input id="notice-link" className="input-field" type="url" autoComplete="off" spellCheck={false}
        value={input} onChange={event => setInput(event.target.value)} />
      <p role="status">{checkLink(input, source.url)}</p>
      <a href={source.url} target="_blank" rel="noopener noreferrer">Open {source.name}</a>
      {history.length > 0 && <CopyCheck key={id} history={history} />}
      <h3>Reviewed change alerts</h3>
      <p>Snapshots can become outdated. Check the original for the current call and deadline before applying.</p>
      {!history.length && <p>No reviewed snapshots yet. Changes may still have occurred.</p>}
      {history.map((entry, index) => (
        <article key={entry.retrieved}>
          <h4>{index === 0 ? 'Latest reviewed snapshot' : 'Historical version'}</h4>
          <p>{entry.summary}</p>
          <a href={entry.url} target="_blank" rel="noopener noreferrer">Original source</a>
          <p>Published {entry.published || 'date unknown'} · Retrieved {entry.retrieved} · Reviewed {entry.reviewed} by {entry.reviewer}</p>
          <details><summary>Document fingerprint (SHA-256)</summary><code>{entry.hash}</code></details>
        </article>
      ))}
    </section>
  );
}
