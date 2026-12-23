import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4738';

export default function RationPortabilityTroubleshooter() {
  const [done, setDone] = useState({});
  const [jurisdiction, setJurisdiction] = useState('');
  const [authority, setAuthority] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const count = guide.checklist.filter((item) => done[item.id]).length;

  const download = () => {
    const content = [
      guide.title,
      'Issue #4738',
      'Jurisdiction: ' + jurisdiction,
      'Authority: ' + authority,
      'Official source: ' + source,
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
    link.download = 'nsoc26-ration-portability-troubleshooter.txt';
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
      <small>NSOC26 · Issue #4738 · Level 2</small>
      <h1>One Nation One Ration Card Portability Troubleshooter</h1>
      <p>{guide.summary}</p>
      <p>{guide.jurisdictionNote}</p>

      <section>
        <h2>
          Preparation checklist ({count}/{guide.checklist.length})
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
        <h2>Step-by-step service route</h2>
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
        <h2>Exceptions and escalation paths</h2>
        {guide.scenarios.map((scenario) => (
          <article key={scenario.title}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Authority and source verification</h2>
        <p>
          Confirm the exact scheme, authority, submission channel and current
          rules before acting. Processes may differ across States/UTs and
          pension or ration administration arrangements.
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
            State / UT / district{' '}
            <input
              value={jurisdiction}
              onChange={(event) => setJurisdiction(event.target.value)}
            />
          </label>
        </p>
        <p>
          <label>
            Responsible office{' '}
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
          Download preparation note
        </button>
        <p>
          <small>
            This page does not access personal records or submit government
            applications. Never enter Aadhaar numbers, OTPs or passwords.
          </small>
        </p>
      </section>
    </main>
  );
}
