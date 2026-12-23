import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4739';

export default function PdsInspectionDisclosureViewer() {
  const [done, setDone] = useState({});
  const [place, setPlace] = useState('');
  const [authority, setAuthority] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const count = guide.checklist.filter((item) => done[item.id]).length;

  const download = () => {
    const content = [
      guide.title,
      'Issue #4739',
      'Location: ' + place,
      'Authority: ' + authority,
      'Source: ' + source,
      '',
      ...guide.checklist.map(
        (item) =>
          (done[item.id] ? '[x] ' : '[ ] ') +
          item.label +
          ' — ' +
          item.detail
      ),
      'Notes: ' + notes,
    ].join('\n');

    const url = URL.createObjectURL(
      new Blob([content], { type: 'text/plain' })
    );
    const link = document.createElement('a');

    link.href = url;
    link.download = 'nsoc26-pds-inspection-disclosure.txt';
    link.click();
    URL.revokeObjectURL(url);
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
      <small>NSOC26 · Issue #4739 · Level 2</small>
      <h1>Public Distribution Shop Inspection &amp; Stock Disclosure</h1>
      <p>{guide.summary}</p>
      <p>{guide.jurisdictionNote}</p>

      <section>
        <h2>
          Checklist ({count}/{guide.checklist.length})
        </h2>
        <progress value={count} max={guide.checklist.length} />

        {guide.checklist.map((item) => (
          <label
            key={item.id}
            style={{
              display: 'flex',
              gap: 10,
              padding: 12,
              borderBottom: '1px solid var(--border-main)',
            }}
          >
            <input
              type="checkbox"
              checked={!!done[item.id]}
              onChange={(event) =>
                setDone((current) => ({
                  ...current,
                  [item.id]: event.target.checked,
                }))
              }
            />
            <span>
              <b>{item.label}</b>
              <br />
              <small>{item.detail}</small>
            </span>
          </label>
        ))}
      </section>

      <section>
        <h2>Service workflow</h2>
        <ol>
          {guide.steps.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section>
        <h2>Exceptions and next steps</h2>
        {guide.scenarios.map((scenario) => (
          <article key={scenario.title}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Verify current local process</h2>
        <p>
          Check the latest rules, documents, eligibility and escalation
          authority with the responsible department. This guide does not access
          live government records or submit an application.
        </p>
        <p>
          <a
            href="https://services.india.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            Government Services Portal
          </a>
        </p>

        <p>
          <label>
            Location / State / UT{' '}
            <input
              value={place}
              onChange={(event) => setPlace(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Responsible authority{' '}
            <input
              value={authority}
              onChange={(event) => setAuthority(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Official source URL{' '}
            <input
              type="url"
              value={source}
              onChange={(event) => setSource(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Private notes{' '}
            <textarea
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={1500}
            />
          </label>
        </p>

        <button type="button" onClick={download}>
          Download checklist
        </button>
        <p>
          <small>
            Do not include Aadhaar, OTP, password or sensitive financial
            information.
          </small>
        </p>
      </section>
    </main>
  );
}
