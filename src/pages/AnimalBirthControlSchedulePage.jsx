import React, { useEffect, useMemo, useState } from 'react';

const DATA = {
  title: 'Animal Birth Control Schedule & Coverage',
  summary:
    'Review official municipal programme areas and published coverage while distinguishing planned activity from completed work and moderated public observations.',
  flow: 'Programme area / published schedule / coverage',
  steps: [
    'Select the local body and ward covered by the official programme notice.',
    "Check the notice's issuing authority, publication date, scheduled period and stated coverage area.",
    'Keep proposed, scheduled, in-progress and completed activity distinct; only label work complete when the authority confirms it.',
    'Submit a factual correction through the official municipal or programme contact route; do not expose private addresses.',
    'Treat resident observations as unverified reports until confirmed by the programme authority.',
  ],
  fields: [
    'Programme / activity type',
    'Ward / locality',
    'Schedule period',
    'Coverage or correction note',
  ],
  warning:
    'No live municipal programme schedule is connected. Do not treat a plan as completed coverage or publish exact private locations of animals.',
};

const STYLES = `
  .civ-page {
    max-width: 1080px;
    margin: auto;
    padding: clamp(16px, 3vw, 32px);
    color: var(--text-primary, #172033);
  }
  .civ-page * {
    box-sizing: border-box;
  }
  .civ-hero {
    padding: 28px;
    border-radius: 16px;
    border: 1px solid #c9dce9;
    background: linear-gradient(135deg, #eaf4fa, #f5f8fb);
    color: #17354a;
  }
  .civ-hero h1 {
    font-size: clamp(1.6rem, 4vw, 2.4rem);
    margin: 10px 0;
  }
  .civ-hero p {
    line-height: 1.6;
  }
  .civ-kicker {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .civ-warning {
    margin: 18px 0;
    padding: 14px;
    border-left: 4px solid #b7791f;
    background: #fff8e8;
    border-radius: 8px;
    line-height: 1.55;
  }
  .civ-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .civ-card {
    margin: 16px 0;
    padding: 20px;
    border: 1px solid var(--border-main, #dce3e9);
    border-radius: 13px;
    background: var(--surface-card, #fff);
  }
  .civ-card h2 {
    font-size: 1.1rem;
    margin: 0 0 14px;
  }
  .civ-muted {
    font-size: 0.88rem;
    color: var(--text-secondary, #5c6875);
    line-height: 1.5;
  }
  .civ-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .civ-field {
    display: grid;
    gap: 6px;
  }
  .civ-field label {
    font-size: 0.9rem;
    font-weight: 650;
  }
  .civ-field input,
  .civ-field select,
  .civ-field textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid #aebbc8;
    border-radius: 8px;
    background: var(--surface-card, #fff);
    color: inherit;
    font: inherit;
  }
  .civ-field textarea {
    min-height: 100px;
  }
  .civ-full {
    grid-column: 1 / -1;
  }
  .civ-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .civ-steps {
    list-style: none;
    padding: 0;
    margin: 14px 0;
    display: grid;
    gap: 12px;
  }
  .civ-steps label {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    line-height: 1.5;
  }
  .civ-steps input {
    margin-top: 4px;
    min-width: 17px;
    min-height: 17px;
    accent-color: #176b9b;
  }
  .civ-button {
    min-height: 44px;
    padding: 11px 16px;
    border: 0;
    border-radius: 8px;
    background: #145b83;
    color: #fff;
    font-weight: 700;
    cursor: pointer;
  }
  .civ-button:focus-visible,
  .civ-field :focus-visible,
  .civ-steps input:focus-visible {
    outline: 3px solid #e2a43b;
    outline-offset: 2px;
  }
  .civ-note {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: #f4f7f9;
    border: 1px solid #dbe2e8;
    border-radius: 8px;
    padding: 14px;
    line-height: 1.5;
  }
  .civ-source {
    padding: 12px 0;
    border-top: 1px solid #e2e7eb;
  }
  .civ-pill {
    display: inline-block;
    padding: 4px 9px;
    background: #eef2f5;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 700;
  }
  @media (max-width: 700px) {
    .civ-grid,
    .civ-fields {
      grid-template-columns: 1fr;
    }
    .civ-full {
      grid-column: auto;
    }
    .civ-card {
      padding: 16px;
    }
  }
`;

function parseDateLocal(dateStr) {
  if (!dateStr) return null;
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function Steps({ items }) {
  const [done, setDone] = useState([]);

  const toggleStep = (index) => {
    setDone((s) =>
      s.includes(index) ? s.filter((n) => n !== index) : [...s, index]
    );
  };

  return (
    <div>
      <div className="civ-head">
        <h2>Practical checklist</h2>
        <span>
          {done.length}/{items.length}
        </span>
      </div>
      <ul className="civ-steps">
        {items.map((v, i) => (
          <li key={v}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() => toggleStep(i)}
              />
              <span>{v}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AnimalBirthControlSchedulePage() {
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [kind, setKind] = useState(DATA.flow);
  const [subject, setSubject] = useState('');
  const [period, setPeriod] = useState('');
  const [observation, setObservation] = useState('');
  const [authority, setAuthority] = useState('');
  const [source, setSource] = useState('');
  const [published, setPublished] = useState('');
  const [verified, setVerified] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const note = useMemo(
    () =>
      [
        DATA.title.toUpperCase(),
        `State / UT: ${state || 'Not entered'}`,
        `District / city: ${district || 'Not entered'}`,
        `Ward / area: ${ward || 'Not entered'}`,
        `Category: ${kind}`,
        `Public entity / subject: ${subject || 'Not entered'}`,
        `Period: ${period || 'Not entered'}`,
        `Observation: ${observation || 'Not entered'}`,
        `Authority / publisher: ${authority || 'Not entered'}`,
        `Official URL: ${source || 'Not entered'}`,
        `Publication date: ${published || 'Not entered'}`,
        `Last checked date: ${verified || 'Not entered'}`,
        'Confirm the relevant official rule and reporting period before relying on the record.',
      ].join('\n'),
    [state, district, ward, kind, subject, period, observation, authority, source, published, verified]
  );

  const stale = useMemo(() => {
    const parsed = parseDateLocal(verified);
    if (!parsed) return true;
    return Date.now() - parsed.getTime() > 90 * 86400000;
  }, [verified]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="civ-page">
      <style>{STYLES}</style>

      <header className="civ-hero">
        <span className="civ-kicker">Public information guide · Issue #4767</span>
        <h1>{DATA.title}</h1>
        <p>{DATA.summary}</p>
      </header>

      <div className="civ-warning" role="note">
        <strong>Scope and data note:</strong> {DATA.warning} This page is not a live
        official registry.
      </div>

      <div className="civ-grid">
        <section className="civ-card">
          <h2>1. Select jurisdiction</h2>
          <p className="civ-muted">
            Use the jurisdiction stated by the relevant government or regulator source. Do not
            guess missing coverage.
          </p>
          <div className="civ-fields">
            <div className="civ-field">
              <label htmlFor="animal-birth-control-schedule-state">State / UT</label>
              <input
                id="animal-birth-control-schedule-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="civ-field">
              <label htmlFor="animal-birth-control-schedule-district">District / city</label>
              <input
                id="animal-birth-control-schedule-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </div>
            <div className="civ-field civ-full">
              <label htmlFor="animal-birth-control-schedule-ward">
                Ward / programme area (optional)
              </label>
              <input
                id="animal-birth-control-schedule-ward"
                value={ward}
                onChange={(e) => setWard(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="civ-card">
          <h2>2. Select a record category</h2>
          <div className="civ-field">
            <label htmlFor="animal-birth-control-schedule-kind">Category</label>
            <select
              id="animal-birth-control-schedule-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option>{DATA.flow}</option>
              <option>Programme / activity type</option>
              <option>Ward / locality</option>
              <option>Schedule period</option>
              <option>Coverage or correction note</option>
              <option>Correction / public enquiry</option>
            </select>
          </div>
          <div className="civ-field" style={{ marginTop: 12 }}>
            <label htmlFor="animal-birth-control-schedule-subject">
              Public entity / subject
            </label>
            <input
              id="animal-birth-control-schedule-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Use public-facing information only"
            />
          </div>
          <div className="civ-field" style={{ marginTop: 12 }}>
            <label htmlFor="animal-birth-control-schedule-period">
              Relevant period / date
            </label>
            <input
              id="animal-birth-control-schedule-period"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              placeholder="If stated in official source"
            />
          </div>
          <div className="civ-field" style={{ marginTop: 12 }}>
            <label htmlFor="animal-birth-control-schedule-observation">
              Observation / question
            </label>
            <textarea
              id="animal-birth-control-schedule-observation"
              maxLength={1000}
              value={observation}
              onChange={(e) => setObservation(e.target.value)}
              placeholder="Keep this factual and avoid personal or sensitive information."
            />
          </div>
        </section>
      </div>

      <section className="civ-card">
        <Steps items={DATA.steps} />
      </section>

      <section className="civ-card">
        <h2>3. Official source record</h2>
        <p className="civ-muted">
          Add an official source after checking its publisher, applicable jurisdiction,
          publication date and scope. This tool does not authenticate URLs or fetch records.
        </p>
        <div className="civ-fields">
          <div className="civ-field">
            <label htmlFor="animal-birth-control-schedule-authority">
              Authority / publisher
            </label>
            <input
              id="animal-birth-control-schedule-authority"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          </div>
          <div className="civ-field">
            <label htmlFor="animal-birth-control-schedule-source">Official URL</label>
            <input
              id="animal-birth-control-schedule-source"
              type="url"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="civ-field">
            <label htmlFor="animal-birth-control-schedule-published">
              Publication date
            </label>
            <input
              id="animal-birth-control-schedule-published"
              type="date"
              value={published}
              onChange={(e) => setPublished(e.target.value)}
            />
          </div>
          <div className="civ-field">
            <label htmlFor="animal-birth-control-schedule-verified">
              Last checked date
            </label>
            <input
              id="animal-birth-control-schedule-verified"
              type="date"
              value={verified}
              onChange={(e) => setVerified(e.target.value)}
            />
          </div>
        </div>
        <div className="civ-source">
          <span className="civ-pill">
            {!authority || !source
              ? 'Source incomplete'
              : stale
                ? 'Potentially stale — re-check'
                : 'Date entered; not independently verified'}
          </span>
          <p className="civ-muted">
            No source entered is not proof that no official record exists. A date entered by a
            user is not an authority verification.
          </p>
        </div>
      </section>

      <section className="civ-card">
        <h2>4. Copy a private review note</h2>
        <div className="civ-note" aria-live="polite">
          {note}
        </div>
        <p>
          <button className="civ-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="civ-muted">
          This page does not make a compliance finding, confirm an incident or submit an
          external request. Keep personal details and sensitive locations out of public
          reports.
        </p>
      </section>
    </main>
  );
}
