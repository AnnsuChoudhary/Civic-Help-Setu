import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4736';

export default function SeniorPensionLifeCertificateGuide() {
  const [done, setDone] = useState({});
  const [authority, setAuthority] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const count = guide.checklist.filter((item) => done[item.id]).length;

  const download = () => {
    const text = [
      guide.title,
      'Issue #4736',
      'Pension authority: ' + authority,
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
      new Blob([text], { type: 'text/plain' })
    );
    const link = document.createElement('a');

    link.href = url;
    link.download = 'senior-pension-life-certificate-checklist.txt';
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
      <small>NSOC26 · Issue #4736 · Level 2</small>
      <h1>
        Senior Citizen Pension Life-Certificate Submission Route &amp;
        Exceptions
      </h1>
      <p>{guide.summary}</p>
      <p>{guide.jurisdictionNote}</p>

      <section>
        <h2>
          Submission checklist ({count}/{guide.checklist.length})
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
        <h2>Submission journey</h2>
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
        <h2>Exceptions and follow-up</h2>
        {guide.scenarios.map((scenario) => (
          <article key={scenario.title}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Confirm pension authority instructions</h2>
        <p>
          Different pension arrangements may have different channels and
          submission windows. Confirm the latest instructions with the actual
          pension disbursing authority.
        </p>
        <p>
          <a
            href="https://jeevanpramaan.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            Jeevan Pramaan official portal
          </a>
        </p>

        <p>
          <label>
            Disbursing authority{' '}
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
            Do not enter Aadhaar numbers, biometrics, OTPs, passwords or bank
            credentials.
          </small>
        </p>
      </section>
    </main>
  );
}
