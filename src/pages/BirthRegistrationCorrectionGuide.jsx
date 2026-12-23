import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4785';

export default function BirthRegistrationCorrectionGuide() {
  const [done, setDone] = useState({});
  const [state, setState] = useState('');
  const [registrar, setRegistrar] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');

  const count = guide.checklist.filter((x) => done[x.id]).length;

  const exportNote = () => {
    const text = [
      guide.title,
      'Issue #4785',
      'State/UT: ' + state,
      'Registrar: ' + registrar,
      'Official source: ' + source,
      '',
      ...guide.checklist.map(
        (x) => (done[x.id] ? '[x] ' : '[ ] ') + x.label + ' — ' + x.detail
      ),
      'Notes: ' + notes,
    ].join('\n');

    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birth-registration-correction-checklist.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main
      style={{
        maxWidth: 1000,
        margin: '0 auto',
        padding: 24,
        color: 'var(--text-primary)',
      }}
    >
      <p>
        <a href="/nsoc26-guides">← Public service guides</a>
      </p>

      <header>
        <small>NSOC26 · Issue #4785 · Level 2</small>
        <h1>Birth Registration Delayed Entry &amp; Certificate Correction</h1>
        <p>{guide.summary}</p>
        <p>{guide.jurisdictionNote}</p>
      </header>

      <section>
        <h2>Application checklist</h2>
        <p>
          {count}/{guide.checklist.length} completed
        </p>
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
        <h2>Step-by-step route</h2>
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
        <h2>Common exceptions</h2>
        {guide.scenarios.map((x) => (
          <article key={x.title}>
            <h3>{x.title}</h3>
            <p>{x.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Verify the competent authority</h2>
        <p>
          Requirements and delayed-registration powers vary by State/UT and local
          registrar. Confirm the current route before submitting documents.
        </p>
        <p>
          <a
            href="https://crsorgi.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            Civil Registration System portal
          </a>
        </p>

        <label>
          State / UT{' '}
          <input value={state} onChange={(e) => setState(e.target.value)} />
        </label>
        <br />

        <label>
          Registrar / municipal authority{' '}
          <input
            value={registrar}
            onChange={(e) => setRegistrar(e.target.value)}
          />
        </label>
        <br />

        <label>
          Official source URL{' '}
          <input
            type="url"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        </label>
        <br />

        <label>
          Private notes{' '}
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1500}
          />
        </label>

        <p>
          <button type="button" onClick={exportNote}>
            Download checklist
          </button>
        </p>

        <small>
          This is a preparation tool, not an application submission service. Do
          not enter Aadhaar numbers, OTPs or passwords.
        </small>
      </section>
    </main>
  );
}
