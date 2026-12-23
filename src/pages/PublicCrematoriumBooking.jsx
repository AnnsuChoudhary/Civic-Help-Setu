import React, { useState } from 'react';
import guide from '../data/nsoc26-guides/4784';

export default function PublicCrematoriumBooking() {
  const [done, setDone] = useState({});
  const [area, setArea] = useState('');
  const [authority, setAuthority] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');

  const completed = guide.checklist.filter((x) => done[x.id]).length;

  const save = () => {
    const content = [
      guide.title,
      'Issue #4784',
      'Area: ' + area,
      'Authority: ' + authority,
      'Source: ' + url,
      '',
      ...guide.checklist.map(
        (x) => (done[x.id] ? '[x] ' : '[ ] ') + x.label + ' — ' + x.detail
      ),
      'Notes: ' + notes,
    ].join('\n');

    const u = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = u;
    a.download = 'nsoc26-public-crematorium-booking-checklist.txt';
    a.click();
    URL.revokeObjectURL(u);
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
      <small>NSOC26 · Issue #4784 · Level 2 feature</small>
      <h1>Public Crematorium &amp; Burial Ground Booking</h1>
      <p>{guide.summary}</p>
      <p>{guide.jurisdictionNote}</p>

      <section>
        <h2>
          Preparation checklist ({completed}/{guide.checklist.length})
        </h2>
        <progress value={completed} max={guide.checklist.length} />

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
        <h2>Service journey</h2>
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
        <h2>Exceptions and escalation</h2>
        {guide.scenarios.map((x) => (
          <article key={x.title}>
            <h3>{x.title}</h3>
            <p>{x.response}</p>
          </article>
        ))}
      </section>

      <section>
        <h2>Local verification</h2>
        <p>
          Confirm current eligibility, fees, documents, timelines and
          responsible office directly with the competent local authority. This
          guide does not submit requests or verify live availability.
        </p>
        <p>
          <a
            href="https://services.india.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            National Government Services Portal
          </a>{' '}
          ·{' '}
          <a
            href="https://www.india.gov.in/"
            target="_blank"
            rel="noreferrer"
          >
            National Portal of India
          </a>
        </p>

        <label>
          District / city / area{' '}
          <input value={area} onChange={(e) => setArea(e.target.value)} />
        </label>
        <br />

        <label>
          Responsible authority{' '}
          <input
            value={authority}
            onChange={(e) => setAuthority(e.target.value)}
          />
        </label>
        <br />

        <label>
          Official source URL{' '}
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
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
          <button type="button" onClick={save}>
            Download preparation checklist
          </button>
        </p>

        <small>
          Do not enter Aadhaar numbers, OTPs, passwords or sensitive personal
          identifiers.
        </small>
      </section>
    </main>
  );
}
