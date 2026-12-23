import React, { useMemo, useState } from 'react';
import guide from '../data/nsoc26-guides/4745';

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

export default function StreetVendorCertificateGuide() {
  const [done, setDone] = useState({});
  const [location, setLocation] = useState('');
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
      guide?.title ?? 'Street Vendor Certificate of Vending Process',
      'Issue #4745',
      `Location: ${location.trim()}`,
      `Office: ${office.trim()}`,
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
    link.download = 'nsoc26-street-vendor-certificate.txt';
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
      <small>NSOC26 · Issue #4745 · Level 2 feature</small>
      <h1>Street Vendor Certificate of Vending Process</h1>
      <p>{guide?.summary}</p>
      <p>{guide?.jurisdictionNote}</p>

      <section aria-labelledby="cov-checklist">
        <h2 id="cov-checklist">
          Action checklist · {completedCount}/{checklist.length}
        </h2>
        <progress
          value={completedCount}
          max={Math.max(checklist.length, 1)}
          aria-label="Action checklist completion"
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

      <section aria-labelledby="cov-steps">
        <h2 id="cov-steps">Process navigator</h2>
        <ol>
          {steps.map((step, index) => (
            <li key={step.id ?? `${step.title}-${index}`}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="cov-scenarios">
        <h2 id="cov-scenarios">Issue handling and escalation</h2>
        {scenarios.map((scenario, index) => (
          <article key={scenario.id ?? `${scenario.title}-${index}`}>
            <h3>{scenario.title}</h3>
            <p>{scenario.response}</p>
          </article>
        ))}
      </section>

      <section aria-labelledby="cov-office">
        <h2 id="cov-office">Official source and local office</h2>
        <p>
          Confirm the current process, eligibility, required evidence and responsible office
          with the competent local authority. No live government records are queried by this
          page.
        </p>
        <a
          href="https://services.india.gov.in/"
          target="_blank"
          rel="noreferrer"
        >
          National Government Services Portal
        </a>

        <div>
          <label htmlFor="cov-location">Town / district</label>
          <input
            id="cov-location"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="cov-office">Responsible office</label>
          <input
            id="cov-office"
            value={office}
            onChange={(e) => setOffice(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="cov-source">Official source URL</label>
          <input
            id="cov-source"
            type="url"
            value={source}
            onChange={handleSourceChange}
            aria-invalid={Boolean(sourceError)}
            aria-describedby={sourceError ? 'cov-source-error' : undefined}
          />
          {sourceError && (
            <p id="cov-source-error" role="alert">
              {sourceError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="cov-notes">Private notes</label>
          <textarea
            id="cov-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={1500}
          />
        </div>

        <button type="button" onClick={handleDownload}>
          Download action plan
        </button>
        <p>
          <small>
            Do not enter passwords, OTPs, Aadhaar numbers or sensitive payment credentials.
          </small>
        </p>
      </section>
    </main>
  );
}
