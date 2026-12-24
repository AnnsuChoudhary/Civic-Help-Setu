import { useRef, useState } from 'react';
import './directory.css';

const loadCatalog = () => import('./catalog');
const translations = {
  en: {
    title: 'Gharaunda group homes for adults',
    state: 'Group-home state or Union territory',
    area: 'Published locality',
    all: 'All',
    age: 'Age guidance (optional)',
  },
};

export default function GharaundaDirectory({
  language = 'en',
  offline = false,
  load = loadCatalog,
}) {
  const [phase, setPhase] = useState('closed');
  const [catalog, setCatalog] = useState(null);
  const copy = translations[language] || translations.en;
  async function toggle() {
    if (phase === 'loading') return;
    if (phase === 'open') {
      setPhase('closed');
      return;
    }
    setPhase('loading');
    try {
      const data = await load();
      if (!Array.isArray(data?.centres) || !data.scheme || !data.status || !data.filter)
        throw Error();
      setCatalog(data);
      setPhase('open');
    } catch {
      setPhase('failed');
    }
  }
  return (
    <section
      id="gharaunda"
      className="sn-panel gh-guide"
      aria-labelledby="gh-title"
      tabIndex={-1}
      lang="en"
    >
      <h2 id="gh-title">{copy.title}</h2>
      {language !== 'en' && (
        <p>English fallback. Official documents retain their original wording.</p>
      )}
      <p>
        This separate guide covers Gharaunda only. Check availability before travelling. Nothing
        here reserves a place.
      </p>
      <button
        className="sn-btn"
        aria-controls="gh-body"
        aria-expanded={phase !== 'closed'}
        aria-disabled={phase === 'loading'}
        onClick={toggle}
      >
        {phase === 'open'
          ? 'Close and clear guide'
          : phase === 'failed'
            ? 'Retry directory'
            : 'Open group-home directory'}
      </button>
      <p role="status">
        {phase === 'loading'
          ? 'Loading directory…'
          : offline
            ? 'Offline. Loaded information remains readable. Reconnect to confirm availability.'
            : ''}
      </p>
      <div id="gh-body" aria-busy={phase === 'loading'} hidden={phase === 'closed'}>
        {phase === 'failed' && (
          <p role="alert">
            Directory unavailable. Reconnect and retry or visit the{' '}
            <a href="https://nationaltrust.nic.in/gharaunda-scheme/" rel="noreferrer">
              National Trust scheme page
            </a>
            .
          </p>
        )}
        {phase === 'open' && <Directory c={catalog} copy={copy} />}
      </div>
    </section>
  );
}

function Citation({ c, record }) {
  const status = c.status(record);
  if (status === 'unavailable') return <p>Source unavailable. Check the official register.</p>;
  return (
    <p className="gh-source">
      <a href={record.officialSourceUrl} target="_blank" rel="noreferrer">
        {record.row
          ? 'Annexure A · Gharaunda row ' + record.row
          : 'Gharaunda admission and funding guidance'}
      </a>
      <br />
      {record.issuingAuthority} · {record.jurisdiction}
      <br />
      {record.dateLabel} {record.publicationDate} · Last verified{' '}
      {record.lastVerifiedDate || 'unknown'} · {c.labels[status]}
    </p>
  );
}

function Directory({ c, copy }) {
  const [state, setState] = useState('');
  const [area, setArea] = useState('');
  const [age, setAge] = useState('');
  const [done, setDone] = useState([]);
  const first = useRef(null);
  const localities = [
    ...new Set(c.centres.filter((r) => r.state === state).map((r) => r.locality)),
  ].sort();
  const rows = c.filter(state, area);
  const current = c.status(c.scheme) === 'active';
  function reset() {
    setState('');
    setArea('');
    setAge('');
    setDone([]);
    first.current.focus();
  }
  return (
    <>
      <p>
        Only selections and check marks are kept in memory here. Closing clears them. Do not enter
        names, health records or identity numbers in the separate Samarth notes.
      </p>
      <h3>Plan an admission enquiry</h3>
      <Citation c={c} record={c.scheme} />
      {current ? (
        <>
          <label>
            {copy.age}
            <select value={age} onChange={(e) => setAge(e.target.value)}>
              <option value="">Choose an age range</option>
              {Object.entries(c.ageOptions).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <p role="status">{age ? c.guidance(age) || 'Choose a listed range.' : ''}</p>
          <ol>
            {c.steps.map(([title, body], i) => (
              <li key={title}>
                <label>
                  <input
                    type="checkbox"
                    checked={done.includes(i)}
                    onChange={(e) =>
                      setDone(e.target.checked ? [...done, i] : done.filter((k) => k !== i))
                    }
                  />{' '}
                  {title}
                </label>
                <p>{body}</p>
              </li>
            ))}
          </ol>
          <p role="status">
            {done.length} of {c.steps.length} topics reviewed. No application submitted.
          </p>
        </>
      ) : (
        <p role="alert">
          The scheme reference needs review. Confirm admission and fee details with the National
          Trust.
        </p>
      )}
      <h3>Find a listed centre</h3>
      <p>
        The{' '}
        <a href={c.release} target="_blank" rel="noreferrer">
          Ministry’s 6 August 2024 release
        </a>{' '}
        lists centres operated through registered organisations. Active reference means recently
        checked evidence only. Current registration and vacancies remain unverified. We exclude
        unofficial suggestions.
      </p>
      <p>
        <a href={c.register} rel="noreferrer" target="_blank">
          Check the live National Trust register
        </a>{' '}
        and select Gharaunda. Use the latest official contact to confirm the site and ask when
        availability was last updated. If the register is unavailable, try again later or ask the{' '}
        <a href="https://nationaltrust.nic.in/contact-us/" target="_blank" rel="noreferrer">
          National Trust
        </a>
        .
      </p>
      <div className="gh-fields">
        <label>
          {copy.state}
          <select
            ref={first}
            value={state}
            onChange={(e) => {
              setState(e.target.value);
              setArea('');
            }}
          >
            <option value="">{copy.all}</option>
            {Object.entries(c.states).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          {copy.area}
          <select value={area} disabled={!state} onChange={(e) => setArea(e.target.value)}>
            <option value="">{state ? copy.all : 'Choose a state first'}</option>
            {localities.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <button className="sn-btn" onClick={reset}>
        Clear guide and filters
      </button>
      <p role="status" aria-atomic="true">
        {!rows
          ? 'Invalid combination. Clear filters.'
          : rows.length
            ? rows.length + ' historical entries.'
            : 'No matching entries in this snapshot. Check the register for newer listings.'}
      </p>
      <div className="gh-fields">
        {rows?.map((r) => (
          <article key={[state, area, r.row].join(':')} aria-labelledby={'gh-' + r.row}>
            <h4 id={'gh-' + r.row}>{r.name}</h4>
            {c.status(r) === 'active' ? (
              <p>{r.jurisdiction} · Historical listing only</p>
            ) : (
              <p>Listing needs rechecking. Confirm directly.</p>
            )}
            <Citation c={c} record={r} />
            <Correction c={c} record={r} />
          </article>
        ))}
      </div>
    </>
  );
}

function Correction({ c, record }) {
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const text = c.reasons.includes(reason) ? c.report(record.row, reason) : '';
  function download() {
    try {
      const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'listing-review.txt';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage('Download requested. Nothing sent.');
    } catch {
      setMessage('Download unavailable. Copy the preview manually.');
    }
  }
  return (
    <details>
      <summary>Report a listing issue · row {record.row}</summary>
      <label>
        What needs review?
        <select
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setMessage('');
          }}
        >
          <option value="">Choose an issue</option>
          {c.reasons.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {text && (
        <>
          <pre>{text}</pre>
          <button className="sn-btn" onClick={download}>
            Download public details
          </button>
          <p role="status">{message}</p>
          <p>
            Review the draft and send it yourself through{' '}
            <a href="https://nationaltrust.nic.in/feedback/" rel="noreferrer" target="_blank">
              National Trust feedback
            </a>{' '}
            or <a href="/structured-feedback">site feedback</a>. For access barriers, explore the{' '}
            <a href="/disability-grievance-navigator">grievance navigator</a>. Omit personal
            information.
          </p>
        </>
      )}
    </details>
  );
}
