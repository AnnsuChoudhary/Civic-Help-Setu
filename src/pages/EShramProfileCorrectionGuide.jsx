import React, { useMemo, useState } from 'react';
import guide from '../data/nsoc26-guides/4741';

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

export default function EShramProfileCorrectionGuide() {
  const [done, setDone] = useState({});
  const [place, setPlace] = useState('');
  const [authority, setAuthority] = useState('');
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
      guide?.title ?? 'e-Shram Profile Correction & Service Handoff',
      'Issue #4741',
      `Location: ${place.trim()}`,
      `Authority: ${authority.trim()}`,
      `Source: ${source.trim()}`,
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
    link.download = 'nsoc26-eshram-profile-correction.txt';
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
      <small>NSOC26 · Issue #4741 · Level 2</small>
      <h1>e-Shram Profile Correction &amp; Service Handoff</h1>
      <p>{guide?.summary}</p>
      <p>{guide?.jurisdictionNote}</p>

      <section aria-labelledby="eshram-checklist">
        <h2 id="eshram-checklist">
          Checklist ({completedCount}/{checklist.length})
        </h2>
        <progress
          value={completedCount}
          max={Math.max(checklist.length, 1)}
          aria-label="Checklist completion"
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

      <section aria-labelledby="eshram-workflow">
        <h2 id="eshram-workflow">Service workflow</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.id ?? `${step.title}-${index}`}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="eshram-exceptions">
        <h2 id="eshram-exceptions">Exceptions and next steps</h2>
        {scenarios.map((scenario, index) => (
          <article key={scenario.id ?? `${scenario.title}-${index}`}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="eshram-verify">
        <h2 id="eshram-verify">Verify current local process</h2>
        <p>
          Check the latest rules, documents, eligibility and escalation authority with the
          responsible department. This guide does not access live government records or submit
          an application.
        </p>
        <a
          href="https://services.india.gov.in/"
          target="_blank"
          rel="noreferrer"
        >
          Government Services Portal
        </a>

        <div>
          <label htmlFor="eshram-place">Location / State / UT</label>
          <input
            id="eshram-place"
            value={place}
            onChange={(e) => setPlace(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="eshram-authority">Responsible authority</label>
          <input
            id="eshram-authority"
            value={authority}
            onChange={(e) => setAuthority(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="eshram-source">Official source URL</label>
          <input
            id="eshram-source"
            type="url"
            value={source}
            onChange={handleSourceChange}
            aria-invalid={Boolean(sourceError)}
            aria-describedby={sourceError ? 'eshram-source-error' : undefined}
          />
          {sourceError && (
            <p id="eshram-source-error" role="alert">
              {sourceError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="eshram-notes">Private notes</label>
          <textarea
            id="eshram-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1500}
          />
        </div>

        <button type="button" onClick={handleDownload}>
          Download checklist
        </button>
        <p>
          <small>
            Do not include Aadhaar, OTP, password or sensitive financial information.
          </small>
        </p>
      </section>
    </main>
  );
}
