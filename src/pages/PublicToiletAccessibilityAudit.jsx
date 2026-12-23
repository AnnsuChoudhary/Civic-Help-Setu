import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4754';

export default function PublicToiletAccessibilityAudit() {
  const [done, setDone] = useState({});
  const [area, setArea] = useState('');
  const [authority, setAuthority] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const count = guide.checklist.filter((x) => done[x.id]).length;

  const download = () => {
    const t = [
      guide.title,
      'Issue #4754',
      'Location: ' + area,
      'Authority: ' + authority,
      'Source: ' + source,
      '',
      ...guide.checklist.map(
        (x) => (done[x.id] ? '[x] ' : '[ ] ') + x.label + ' — ' + x.detail
      ),
      'Notes: ' + notes,
    ].join('\n');

    const u = URL.createObjectURL(new Blob([t], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = u;
    a.download = 'nsoc26-public-toilet-accessibility-audit.txt';
    a.click();
    URL.revokeObjectURL(u);
  };

  return (
    <main
      style={{
        maxWidth: 1000,
        margin: 'auto',
        padding: 24,
        color: 'var(--text-primary)',
      }}
    >
      <small>NSOC26 · Issue #4754 · Level 2</small>
      <h1>Public Toilet Accessibility Audit Reporter</h1>
      <p>{guide.summary}</p>
      <p>{guide.jurisdictionNote}</p>

      <section>
        <h2>
          Checklist · {count}/{guide.checklist.length}
        </h2>
        <progress value={count} max={guide.checklist.length} />

        {guide.checklist.map((x) => (
          <label
            key={x.id}
            style={{
              display: 'flex',
              gap: 10,
              padding: 12,
              borderBottom: '1px solid var(--border-main)',
            }}
          >
            <input
              type="checkbox"
              checked={!!done[x.id]}
              onChange={(e) =>
                setDone((v) => ({ ...v, [x.id]: e.target.checked }))
              }
            />
            <span>
              <b>{x.label}</b>
              <br />
              <small>{x.detail}</small>
            </span>
          </label>
        ))}
      </section>

      <section>
        <h2>Step-by-step process</h2>
        <ol>
          {guide.steps.map((x) => (
            <li key={x.title}>
              <h3>{x.title}</h3>
              <p>{x.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Exceptions &amp; escalation</h2>
        {guide.scenarios.map((x) => (
          <article key={x.title}>
            <h3>{x.title}</h3>
            <p>{x.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Official verification</h2>
        <p>
          Confirm current rules, fees, availability and competent authority with
          the relevant local body. This tool is a preparation aid and does not
          submit a request.
        </p>
        <a
          href="https://services.india.gov.in/"
          target="_blank"
          rel="noreferrer"
        >
          Government Services Portal
        </a>
        <p>
          <label>
            City / district{' '}
            <input value={area} onChange={(e) => setArea(e.target.value)} />
          </label>
        </p>
        <p>
          <label>
            Responsible authority{' '}
            <input
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Official source URL{' '}
            <input
              type="url"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Private notes{' '}
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={1500}
            />
          </label>
        </p>
        <button type="button" onClick={download}>
          Download checklist
        </button>
        <p>
          <small>
            Do not enter Aadhaar, OTP, password or other sensitive identifiers.
          </small>
        </p>
      </section>
    </main>
  );
}
