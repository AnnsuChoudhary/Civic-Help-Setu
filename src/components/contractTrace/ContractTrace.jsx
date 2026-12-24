import { useState } from 'react';
import { kinds, labels, records, sources, timeline } from './records';
import './trace.css';

const events = timeline(records);
const missing = kinds.filter(kind => !events.some(event => event.kind === kind));
const publisher = 'Ministry of Road Transport and Highways via PIB';
const caution = 'These are dated ministry summaries. Missing records and differences do not establish misconduct or an approved variation.';

export default function ContractTrace() {
  const [reviews, setReviews] = useState({});
  const [error, setError] = useState(false);

  function download() {
    try {
      const bundle = { version: 1, publisher, caution, sources, events, missing,
        localReviewOnly: reviews };
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'zojila-sources.json';
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setError(false);
    } catch {
      setError(true);
    }
  }

  return <section className="contract-trace" aria-labelledby="trace-heading">
    <h2 id="trace-heading">Public contract timeline · Zojila Tunnel</h2>
    <p>Srinagar valley to Leh · <a href={sources.pib1664707.url}>Ministry corridor description</a></p>
    <p>{caution} A scheduled date does not confirm completion.</p>
    <p>Outside this collection · {missing.join(', ')}. The award quote and total project cost have different bases and are not compared.</p>
    <ol>
      {events.map(event => {
        const source = sources[event.source];
        const prior = events.find(item => item.id === event.parent);
        return <li key={event.id} id={event.id}>
          <time>{event.date}</time> · {event.kind}
          <h3>{event.title}</h3>
          {prior && <p>{event.link === 'verified' ? 'Verified sequence in the same release' : 'Inferred from project name and corridor context. Contract identity unconfirmed'} · <a href={'#' + prior.id}>{prior.title}</a></p>}
          {Object.entries(event.fields).map(([key, value]) =>
            <p key={key}><strong>{key === 'amount' ? event.basis + ' (₹ crore)' : labels[key]}</strong> · {value}</p>)}
          <a href={source.url} target="_blank" rel="noreferrer">{publisher} · {event.locator}</a>
          <p>Published {source.published} · Retrieved {source.retrieved}</p>
          <details><summary>Document SHA-256</summary><code>{source.sha256}</code></details>
          {event.changes.map(({ key, before, after }) => <div className="trace-change" key={key}>
            <strong>Reported difference · {labels[key]}</strong>
            <p><a href={sources[prior.source].url}>Earlier</a> · {before}</p>
            <p><a href={source.url}>Later</a> · {after}</p>
            <p>Ask the implementing agency whether the measurement basis changed and request any applicable approval or change order.</p>
            <label>My review of {labels[key]}
              <select value={reviews[event.id + key] || 'Pending'} onChange={e => setReviews({ ...reviews, [event.id + key]: e.target.value })}>
                <option>Pending</option><option>Sources checked</option><option>Clarification needed</option>
              </select>
            </label>
          </div>)}
        </li>;
      })}
    </ol>
    <p>Review choices stay on this page and appear in your export. They do not change official records or send a report.</p>
    <button className="btn btn-secondary" type="button" onClick={download}>Download source bundle (JSON)</button>
    {error && <p role="alert">Download unavailable. Use the individual source links above.</p>}
  </section>;
}
