import NoiseCases from '../components/noiseCases/NoiseCases';
import { useEffect, useMemo, useState } from 'react';

const CONFIG = {
  title: 'Noise Permission & Public Notice Viewer',
  summary:
    'Review public noise-permission notices and exemptions by jurisdiction while distinguishing missing records from proof that no permission exists.',
  flow: 'Public notice / permission / exemption',
  steps: [
    'Identify the local authority and the relevant public area or event category.',
    "Check the official notice's issuing authority, date, effective period and geographic scope.",
    'Read the applicable noise-control rules and exemptions from the official regulator or government source.',
    'Treat an unavailable or unlisted notice as unknown; absence from this viewer is not proof of no permission.',
    'Use the official grievance or enforcement channel for a factual concern and retain its acknowledgement.',
  ],
  fields: [
    'Notice or event category',
    'Jurisdiction',
    'Notice date / effective period',
    'Public concern',
  ],
  warning:
    'Do not infer that an event is permitted or prohibited from an absent record. This page does not contain a complete or live permission register.',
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

export default function NoisePermissionInformationPage() {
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

  const [openedAt] = useState(Date.now);
  const freshness = useMemo(() => {
    const parsed = parseDateLocal(verified);
    if (!parsed) return 'not recorded';
    return parsed.getTime() > openedAt || openedAt - parsed.getTime() > 90 * 86400000
      ? 'potentially stale'
      : 'date entered; not independently verified';
  }, [verified, openedAt]);

  const note = useMemo(
    () =>
      [
        CONFIG.title.toUpperCase(),
        `Location: ${[location.state, location.city, location.ward].filter(Boolean).join(', ')}`,
        `Category: ${category}`,
        `Name: ${name || 'Not entered'}`,
        `Public reference: ${identifier || 'Not entered'}`,
        `Notes: ${notes || 'Not entered'}`,
        `Regulator / publisher: ${publisher || 'Not entered'}`,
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
        <span className="ew-kicker">Public information tool · Issue #4762</span>
        <h1>{CONFIG.title}</h1>
        <p>{CONFIG.summary}</p>
      </header>

      <div className="ew-alert" role="note">
        <strong>Data limitation:</strong> {CONFIG.warning} The page does not connect to an
        official live registry or inventory feed.
      </div>

      <NoiseCases />

      <div className="ew-grid">
        <section className="ew-card">
          <h2>1. Choose jurisdiction</h2>
          <p className="ew-muted">
            Enter the state and local area relevant to the public register or collection
            service. These fields do not automatically identify an authority.
          </p>
          <div className="ew-fields">
            <div className="ew-field">
              <label htmlFor="noise-permission-information-state">State / UT</label>
              <input
                id="noise-permission-information-state"
                value={location.state}
                onChange={(e) => change('state', e.target.value)}
              />
            </div>
            <div className="ew-field">
              <label htmlFor="noise-permission-information-city">City / district</label>
              <input
                id="noise-permission-information-city"
                value={location.city}
                onChange={(e) => change('city', e.target.value)}
              />
            </div>
            <div className="ew-field ew-full">
              <label htmlFor="noise-permission-information-ward">
                Ward / area (optional)
              </label>
              <input
                id="noise-permission-information-ward"
                value={location.ward}
                onChange={(e) => change('ward', e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="ew-card">
          <h2>2. Search or record a public listing</h2>
          <div className="ew-field">
            <label htmlFor="noise-permission-information-category">Category</label>
            <select
              id="noise-permission-information-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>{CONFIG.flow}</option>
              <option>Notice or event category</option>
              <option>Jurisdiction</option>
              <option>Notice date / effective period</option>
              <option>Public concern</option>
              <option>Other / correction request</option>
            </select>
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="noise-permission-information-name">
              Public facility / provider name
            </label>
            <input
              id="noise-permission-information-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Use public-facing name only"
            />
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="noise-permission-information-id">
              Public record identifier (optional)
            </label>
            <input
              id="noise-permission-information-id"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Do not enter personal or patient IDs"
            />
          </div>
          <div className="ew-field" style={{ marginTop: 12 }}>
            <label htmlFor="noise-permission-information-notes">
              Notes / correction details
            </label>
            <textarea
              id="noise-permission-information-notes"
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
            <label htmlFor="noise-permission-information-publisher">
              Regulator / provider / publisher
            </label>
            <input
              id="noise-permission-information-publisher"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
            />
          </div>
          <div className="ew-field">
            <label htmlFor="noise-permission-information-url">Official source URL</label>
            <input
              id="noise-permission-information-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="ew-field">
            <label htmlFor="noise-permission-information-published">
              Publication / validity date
            </label>
            <input
              id="noise-permission-information-published"
              type="date"
              value={published}
              onChange={(e) => setPublished(e.target.value)}
            />
          </div>
          <div className="ew-field">
            <label htmlFor="noise-permission-information-verified">
              Last checked date
            </label>
            <input
              id="noise-permission-information-verified"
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
