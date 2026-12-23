import React, { useMemo, useState } from 'react';
import guide from '../data/nsoc26-guides/4743';

function isSafeHttpUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export default function DomesticWorkerWelfareFinder() {
  const [done, setDone] = useState({});
  const [state, setState] = useState('');
  const [office, setOffice] = useState('');
  const [source, setSource] = useState('');
  const [notes, setNotes] = useState('');
  const [sourceError, setSourceError] = useState('');

  const checklist = guide?.checklist ?? [];
  const steps = guide?.steps ?? [];
  const scenarios = guide?.scenarios ?? [];

  const completedCount = useMemo(
    () => checklist.filter((item) => Boolean(done[item.id])).length,
    [checklist, done]
  );

  const toggleItem = (id) => {
    setDone((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSourceChange = (e) => {
    const nextValue = e.target.value;
    setSource(nextValue);
    if (sourceError && isSafeHttpUrl(nextValue)) {
      setSourceError('');
    }
  };

  const handleDownload = () => {
    if (!isSafeHttpUrl(source)) {
      setSourceError('Enter a valid http:// or https:// URL before downloading.');
      return;
    }

    const lines = [
      guide?.title ?? 'Domestic Worker Welfare & Complaint Authority Finder',
      'Issue #4743',
      `State/UT: ${state.trim()}`,
      `Office: ${office.trim()}`,
      `Official source: ${source.trim()}`,
      '',
      ...checklist.map(
        (item) => `${done[item.id] ? '[x]' : '[ ]'} ${item.label} — ${item.detail}`
      ),
      '',
      `Notes: ${notes}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'nsoc26-domestic-worker-welfare.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main
      style={{
        maxWidth: 1000,
        margin: 'auto',
        padding: 24,
        color: 'var(--text-primary, inherit)',
      }}
    >
      <small>NSOC26 · Issue #4743 · Level 2</small>
      <h1>Domestic Worker Welfare &amp; Complaint Authority Finder</h1>
      <p>{guide?.summary}</p>
      <p>{guide?.jurisdictionNote}</p>

      <section aria-labelledby="welfare-checklist">
        <h2 id="welfare-checklist">
          Continuity checklist ({completedCount}/{checklist.length})
        </h2>
        <progress
          value={completedCount}
          max={Math.max(checklist.length, 1)}
          aria-label="Continuity checklist completion"
        />
        {checklist.map((item) => (
          <label
            key={item.id}
            style={{
              display: 'flex',
              gap: 10,
              padding: 12,
              borderBottom: '1px solid var(--border-main, #d0d7de)',
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(done[item.id])}
              onChange={() => toggleItem(item.id)}
            />
            <span>
              <b>{item.label}</b>
              <br />
              <small>{item.detail}</small>
            </span>
          </label>
        ))}
      </section>

      <section aria-labelledby="welfare-steps">
        <h2 id="welfare-steps">Recommended steps</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.id ?? `${step.title}-${index}`}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="welfare-scenarios">
        <h2 id="welfare-scenarios">Problem scenarios &amp; next actions</h2>
        {scenarios.map((scenario, index) => (
          <article key={scenario.id ?? `${scenario.title}-${index}`}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="welfare-verify">
        <h2 id="welfare-verify">Verify scheme and authority details</h2>
        <p>
          Eligibility, portability and complaint jurisdiction can vary by scheme and
          State/UT. Confirm the responsible department and current rules from official
          sources before relying on them.
        </p>
        <a href="https://eshram.gov.in/" target="_blank" rel="noreferrer">
          e-Shram official portal
        </a>{' '}
        ·{' '}
        <a href="https://services.india.gov.in/" target="_blank" rel="noreferrer">
          Government Services Portal
        </a>

        <div>
          <label htmlFor="welfare-state">State / UT</label>
          <input
            id="welfare-state"
            value={state}
            onChange={(e) => setState(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="welfare-office">Department / authority</label>
          <input
            id="welfare-office"
            value={office}
            onChange={(e) => setOffice(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="welfare-source">Official source URL</label>
          <input
            id="welfare-source"
            type="url"
            value={source}
            onChange={handleSourceChange}
            aria-invalid={Boolean(sourceError)}
            aria-describedby={sourceError ? 'welfare-source-error' : undefined}
          />
          {sourceError && (
            <p id="welfare-source-error" role="alert">
              {sourceError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="welfare-notes">Private notes</label>
          <textarea
            id="welfare-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1500}
          />
        </div>

        <button type="button" onClick={handleDownload}>
          Download continuity plan
        </button>
        <p>
          <small>
            Do not enter Aadhaar numbers, OTPs, passwords or full financial identifiers.
          </small>
        </p>
      </section>
    </main>
  );
}
