import React, { useEffect, useMemo, useState } from 'react';

const CONFIG = {
  title: 'Biomedical Waste Facility Authorisation Guide',
  summary:
    'Prepare a lookup of regulator-published authorisation details and validity periods without treating missing data as proof of non-compliance.',
  flow: 'Facility authorisation / validity / record correction',
  steps: [
    "Select the state pollution-control board or other competent regulator for the facility's jurisdiction.",
    "Search the regulator's official register using the facility name or public registration identifier, if available.",
    'Compare the authorisation category, validity dates and issuing authority shown in the original record.',
    'If a result is missing or unclear, contact the regulator through its published channel rather than assuming the facility is unauthorised.',
    "Use the regulator's complaint process for a specific, factual concern; avoid public allegations based only on missing records.",
  ],
  fields: [
    'Facility name (public name only)',
    'State / regulator',
    'Authorisation category',
    'Record correction or enquiry',
  ],
  warning:
    'A missing search result is not proof of non-compliance. Do not publish private patient, staff or facility security information.',
};

const STYLES = `
  .ew-page {
    max-width: 1080px;
    margin: auto;
    padding: clamp(16px, 3vw, 32px);
    color: var(--text-primary, #172033);
  }
  .ew-page * {
    box-sizing: border-box;
  }
  .ew-hero {
    padding: 28px;
    border-radius: 16px;
    border: 1px solid #c9dce9;
    background: linear-gradient(135deg, #eaf4fa, #f5f8fb);
    color: #17354a;
  }
  .ew-hero h1 {
    font-size: clamp(1.6rem, 4vw, 2.4rem);
    margin: 10px 0;
  }
  .ew-hero p {
    line-height: 1.6;
  }
  .ew-kicker {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .ew-alert {
    margin: 18px 0;
    padding: 14px;
    border-left: 4px solid #b7791f;
    background: #fff8e8;
    border-radius: 8px;
    line-height: 1.55;
  }
  .ew-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .ew-card {
    margin: 16px 0;
    padding: 20px;
    border: 1px solid var(--border-main, #dce3e9);
    border-radius: 13px;
    background: var(--surface-card, #fff);
  }
  .ew-card h2 {
    font-size: 1.1rem;
    margin: 0 0 14px;
  }
  .ew-muted {
    color: var(--text-secondary, #5c6875);
    font-size: 0.88rem;
    line-height: 1.5;
  }
  .ew-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .ew-field {
    display: grid;
    gap: 6px;
  }
  .ew-field label {
    font-size: 0.9rem;
    font-weight: 650;
  }
  .ew-field input,
  .ew-field select,
  .ew-field textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid #aebbc8;
    border-radius: 8px;
    background: var(--surface-card, #fff);
    color: inherit;
    font: inherit;
  }
  .ew-field textarea {
    min-height: 100px;
  }
  .ew-full {
    grid-column: 1 / -1;
  }
  .ew-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }
  .ew-head h2 {
    margin: 0;
  }
  .ew-track {
    height: 6px;
    background: #e8edf2;
    border-radius: 8px;
    overflow: hidden;
    margin: 12px 0;
  }
  .ew-track span {
    display: block;
    height: 100%;
    background: #2874a6;
  }
  .ew-list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 12px;
  }
  .ew-list label {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    line-height: 1.5;
  }
  .ew-list input {
    margin-top: 4px;
    min-width: 17px;
    min-height: 17px;
    accent-color: #176b9b;
  }
  .ew-status {
    display: inline-block;
    background: #eef2f5;
    border-radius: 99px;
    padding: 4px 9px;
    font-size: 0.75rem;
    font-weight: 700;
  }
  .ew-draft {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 14px;
    border: 1px solid #dbe2e8;
    border-radius: 8px;
    background: #f4f7f9;
    line-height: 1.5;
  }
  .ew-button {
    min-height: 44px;
    padding: 11px 16px;
    border: 0;
    border-radius: 8px;
    background: #145b83;
    color: white;
    font-weight: 700;
    cursor: pointer;
  }
  .ew-button:focus-visible,
  .ew-field :focus-visible,
  .ew-list input:focus-visible {
    outline: 3px solid #e2a43b;
    outline-offset: 2px;
  }
  .ew-row {
    padding: 12px 0;
    border-top: 1px solid #e2e7eb;
  }
  @media (max-width: 700px) {
    .ew-grid,
    .ew-fields {
      grid-template-columns: 1fr;
    }
    .ew-full {
      grid-column: auto;
    }
    .ew-card {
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

function ActionList({ items }) {
  const [done, setDone] = useState([]);
  const progress = items.length ? (done.length / items.length) * 100 : 0;

  const toggleItem = (index) => {
    setDone((old) =>
      old.includes(index) ? old.filter((n) => n !== index) : [...old, index]
    );
  };

  return (
    <div>
      <div className="ew-head">
        <h2>Action checklist</h2>
        <span>
          {done.length} of {items.length}
        </span>
      </div>
      <div className="ew-track">
        <span style={{ width: `${progress}%` }} />
      </div>
      <ul className="ew-list">
        {items.map((v, i) => (
          <li key={v}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() => toggleItem(i)}
              />
              {v}
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function BiomedicalWasteAuthorisationGuidePage() {
  const [location, setLocation] = useState({ state: '', city: '', ward: '' });
  const [category, setCategory] = useState(CONFIG.flow);
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [publisher, setPublisher] = useState('');
  const [url, setUrl] = useState('');
  const [published, setPublished] = useState('');
  const [verified, setVerified] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const freshness = useMemo(() => {
    const parsed = parseDateLocal(verified);
    if (!parsed) return 'not recorded';
    return Date.now() - parsed.getTime() > 90 * 86400000
      ? 'potentially stale'
      : 'date entered; not independently verified';
  }, [verified]);

  const note = useMemo(
    () =>
      [
        CONFIG.title.toUpperCase(),
        `Location: ${[location.state, location.city, location.ward].filter(Boolean).join(', ')}`,
        `Category: ${category}`,
        `Name: ${name || 'Not entered'}`,
        `Public reference: ${identifier || 'Not entered'}`,
        `Notes: ${notes || 'Not entered'}`,
        `Regulator / provider / publisher: ${publisher || 'Not entered'}`,
        `Official source URL: ${url || 'Not entered'}`,
        `Publication date: ${published || 'Not entered'}`,
        `Last checked date: ${verified || 'Not entered'}`,
        'Verify the original official register or collection provider before relying on this information.',
      ].join('\n'),
    [location, category, name, identifier, notes, publisher, url, published, verified]
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const change = (key, value) => {
    setLocation((old) => ({ ...old, [key]: value }));
  };

  return (
    <main className="ew-page">
      <style>{STYLES}</style>

      <header className="ew-hero">
        <span className="ew-kicker">Public information tool · Issue #4763</span>
        <h1>{CONFIG.title}</h1>
        <p>{CONFIG.summary}</p>
      </header>

      <div className="ew-alert" role="note">
        <strong>Data limitation:</strong> {CONFIG.warning} The page does not connect to an
        official live registry or inventory feed.
      </div>

      <div className="ew-grid">
        <section className="ew-card">
          <h2>1. Choose jurisdiction</h2>
          <p className="ew-muted">
            Enter the state and local area relevant to the public register or collection
            service. These fields do not automatically identify an authority.
          </p>
          <div className="ew-fields">
            <div className="ew-field">
              <label htmlFor="biomedical-waste-authorisation-state">State / UT</label>
              <input
                id="biomedical-waste-authorisation-state"
                value={location.state}
                onChange={(e) => change('state', e.target.value)}
              />
            </div>
            <div className="ew-field">
              <label htmlFor="biomedical-waste-authorisation-city">City / district</label>
              <input
                id="biomedical-waste-authorisation-city"
                value={location.city}
                onChange={(e) => change('city', e.target.value)}
              />
            </div>
            <div className="ew-field ew-full">
              <label htmlFor="biomedical-waste-authorisation-ward">
                Ward / area (optional)
              </label>
              <input
                id="biomedical-waste-authorisation-ward"
                value={location.ward}
                onChange={(e) => change('ward', e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="ew-card">
          <h2>2. Search or record a public listing</h2>
          <div className="ew-field">
            <label htmlFor="biomedical-waste-authorisation-category">Category</label>
            <select
              id="biomedical-waste-authorisation-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>{CONFIG.flow}</option>
              <option>Facility name (public name only)</option>
              <option>State / regulator</option>
              <option>Authorisation category</option>
              <option>Record correction or enquiry</option>
              <option>Other / correction request</option>
            </select>
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="biomedical-waste-authorisation-name">
              Public facility / provider name
            </label>
            <input
              id="biomedical-waste-authorisation-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Use public-facing name only"
            />
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="biomedical-waste-authorisation-id">
              Public record identifier (optional)
            </label>
            <input
              id="biomedical-waste-authorisation-id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Do not enter personal or patient IDs"
            />
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="biomedical-waste-authorisation-notes">
              Notes / correction details
            </label>
            <textarea
              id="biomedical-waste-authorisation-notes"
              maxLength={1000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Describe the public listing or missing information factually."
            />
          </div>
        </section>
      </div>

      <section className="ew-card">
        <ActionList items={CONFIG.steps} />
      </section>

      <section className="ew-card">
        <h2>3. Official source provenance</h2>
        <p className="ew-muted">
          Enter the source only after confirming the publisher and jurisdiction. This is a
          user-maintained reference, not an authenticated lookup.
        </p>
        <div className="ew-fields">
          <div className="ew-field">
            <label htmlFor="biomedical-waste-authorisation-publisher">
              Regulator / provider / publisher
            </label>
            <input
              id="biomedical-waste-authorisation-publisher"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
            />
          </div>
          <div className="ew-field">
            <label htmlFor="biomedical-waste-authorisation-url">Official source URL</label>
            <input
              id="biomedical-waste-authorisation-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="ew-field">
            <label htmlFor="biomedical-waste-authorisation-published">
              Publication / validity date
            </label>
            <input
              id="biomedical-waste-authorisation-published"
              type="date"
              value={published}
              onChange={(e) => setPublished(e.target.value)}
            />
          </div>
          <div className="ew-field">
            <label htmlFor="biomedical-waste-authorisation-verified">
              Last checked date
            </label>
            <input
              id="biomedical-waste-authorisation-verified"
              type="date"
              value={verified}
              onChange={(e) => setVerified(e.target.value)}
            />
          </div>
        </div>
        <div className="ew-row">
          <span className="ew-status">
            {!publisher || !url ? 'Incomplete source record' : freshness}
          </span>
          <p className="ew-muted">
            An empty result or missing source does not establish that a facility,
            authorisation or collection option does not exist.
          </p>
        </div>
      </section>

      <section className="ew-card">
        <h2>4. Private follow-up note</h2>
        <div className="ew-draft" aria-live="polite">
          {note}
        </div>
        <p>
          <button className="ew-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="ew-muted">
          No application, collection booking or complaint is submitted. Keep acknowledgements
          and personal identifiers private. Confirm current availability directly with the
          official provider.
        </p>
      </section>
    </main>
  );
}
