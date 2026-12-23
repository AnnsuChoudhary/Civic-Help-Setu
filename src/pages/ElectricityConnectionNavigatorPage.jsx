import React, { useEffect, useMemo, useState } from 'react';

const DATA = {
  title: 'Electricity Connection, Load & Name Transfer Navigator',
  desc: 'Organise new-connection, sanctioned-load enhancement and consumer-name transfer requirements by distribution licensee.',
  steps: [
    'Identify the distribution licensee serving the premises using an official service-area source.',
    'Select the correct request type: new connection, load enhancement or name transfer.',
    "Check the licensee's current checklist for ownership/occupancy proof and any technical documents.",
    "Submit documents only through the licensee's official secure portal or office channel.",
    "Retain the application acknowledgement and track status through the licensee's official reference system.",
  ],
  warning:
    'Do not upload ownership deeds, identity documents or account credentials to this guide. Requirements, fees and timelines are licensee-specific.',
};

const STYLES = `
  .el-page {
    max-width: 1050px;
    margin: auto;
    padding: clamp(16px, 3vw, 32px);
    color: var(--text-primary, #172033);
  }
  .el-page * {
    box-sizing: border-box;
  }
  .el-hero {
    padding: 28px;
    border: 1px solid #c9dce9;
    border-radius: 16px;
    background: linear-gradient(135deg, #eaf4fa, #f5f8fb);
    color: #17354a;
  }
  .el-hero h1 {
    font-size: clamp(1.6rem, 4vw, 2.35rem);
    margin: 10px 0;
  }
  .el-hero p {
    line-height: 1.6;
  }
  .el-kicker {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .el-alert {
    margin: 18px 0;
    padding: 14px;
    border-left: 4px solid #b7791f;
    background: #fff8e8;
    border-radius: 8px;
    line-height: 1.55;
  }
  .el-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .el-card {
    margin: 16px 0;
    padding: 20px;
    border: 1px solid var(--border-main, #dce3e9);
    border-radius: 13px;
    background: var(--surface-card, #fff);
  }
  .el-card h2 {
    font-size: 1.1rem;
    margin: 0 0 14px;
  }
  .el-muted {
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--text-secondary, #5c6875);
  }
  .el-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .el-field {
    display: grid;
    gap: 6px;
  }
  .el-field label {
    font-size: 0.9rem;
    font-weight: 650;
  }
  .el-field input,
  .el-field select,
  .el-field textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid #aebbc8;
    border-radius: 8px;
    background: var(--surface-card, #fff);
    color: inherit;
    font: inherit;
  }
  .el-field textarea {
    min-height: 100px;
  }
  .el-full {
    grid-column: 1 / -1;
  }
  .el-title {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .el-list {
    list-style: none;
    padding: 0;
    margin: 14px 0;
    display: grid;
    gap: 12px;
  }
  .el-list label {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    line-height: 1.5;
  }
  .el-list input {
    margin-top: 4px;
    min-width: 17px;
    min-height: 17px;
    accent-color: #176b9b;
  }
  .el-pill {
    display: inline-block;
    padding: 4px 9px;
    border-radius: 99px;
    background: #eef2f5;
    font-size: 0.75rem;
    font-weight: 700;
  }
  .el-draft {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 14px;
    border: 1px solid #dbe2e8;
    border-radius: 8px;
    background: #f4f7f9;
    line-height: 1.5;
  }
  .el-button {
    min-height: 44px;
    padding: 11px 16px;
    border: 0;
    border-radius: 8px;
    background: #145b83;
    color: white;
    font-weight: 700;
    cursor: pointer;
  }
  .el-button:focus-visible,
  .el-field :focus-visible,
  .el-list input:focus-visible {
    outline: 3px solid #e2a43b;
    outline-offset: 2px;
  }
  .el-source {
    padding: 12px 0;
    border-top: 1px solid #e2e7eb;
  }
  @media (max-width: 700px) {
    .el-grid,
    .el-fields {
      grid-template-columns: 1fr;
    }
    .el-full {
      grid-column: auto;
    }
    .el-card {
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

function TaskList({ items }) {
  const [done, setDone] = useState([]);

  const toggleItem = (index) => {
    setDone((prev) =>
      prev.includes(index) ? prev.filter((item) => item !== index) : [...prev, index]
    );
  };

  return (
    <>
      <div className="el-title">
        <h2>Action checklist</h2>
        <span>
          {done.length}/{items.length} completed
        </span>
      </div>
      <ul className="el-list">
        {items.map((step, index) => (
          <li key={step}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(index)}
                onChange={() => toggleItem(index)}
              />
              <span>{step}</span>
            </label>
          </li>
        ))}
      </ul>
    </>
  );
}

export default function ElectricityConnectionNavigatorPage() {
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [provider, setProvider] = useState('');
  const [type, setType] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [authority, setAuthority] = useState('');
  const [url, setUrl] = useState('');
  const [pub, setPub] = useState('');
  const [checked, setChecked] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const draft = useMemo(
    () =>
      [
        DATA.title.toUpperCase(),
        `State / UT: ${state || 'Not entered'}`,
        `City / area: ${city || 'Not entered'}`,
        `Utility / provider: ${provider || 'Not entered'}`,
        `Request: ${type || 'Not selected'}`,
        `Date / period: ${date || 'Not entered'}`,
        `Notes: ${notes || 'Not entered'}`,
        `Authority / publisher: ${authority || 'Not entered'}`,
        `Official source URL: ${url || 'Not entered'}`,
        `Publication date: ${pub || 'Not entered'}`,
        `Last checked date: ${checked || 'Not entered'}`,
        'Verify current requirements with the official provider before submission.',
      ].join('\n'),
    [state, city, provider, type, date, notes, authority, url, pub, checked]
  );

  const stale = useMemo(() => {
    const parsed = parseDateLocal(checked);
    if (!parsed) return true;
    return Date.now() - parsed.getTime() > 90 * 86400000;
  }, [checked]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="el-page">
      <style>{STYLES}</style>

      <header className="el-hero">
        <span className="el-kicker">Public utility guide · Issue #4774</span>
        <h1>{DATA.title}</h1>
        <p>{DATA.desc}</p>
      </header>

      <div className="el-alert" role="note">
        <strong>Important:</strong> {DATA.warning} This tool does not connect to utility
        account systems.
      </div>

      <div className="el-grid">
        <section className="el-card">
          <h2>1. Utility and jurisdiction</h2>
          <div className="el-fields">
            <div className="el-field">
              <label htmlFor="electricity-connection-navigator-state">State / UT</label>
              <input
                id="electricity-connection-navigator-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="el-field">
              <label htmlFor="electricity-connection-navigator-city">City / district</label>
              <input
                id="electricity-connection-navigator-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="el-field el-full">
              <label htmlFor="electricity-connection-navigator-provider">
                Utility / provider
              </label>
              <input
                id="electricity-connection-navigator-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="el-card">
          <h2>2. Request details</h2>
          <div className="el-field">
            <label htmlFor="electricity-connection-navigator-type">Request type</label>
            <select
              id="electricity-connection-navigator-type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">Select request</option>
              <option>New connection</option>
              <option>Sanctioned load enhancement</option>
              <option>Consumer name transfer</option>
              <option>Other service request</option>
            </select>
          </div>
          <div className="el-field" style={{ marginTop: 12 }}>
            <label htmlFor="electricity-connection-navigator-date">
              Relevant date / billing period
            </label>
            <input
              id="electricity-connection-navigator-date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="Enter if applicable"
            />
          </div>
          <div className="el-field" style={{ marginTop: 12 }}>
            <label htmlFor="electricity-connection-navigator-notes">
              Non-sensitive notes
            </label>
            <textarea
              id="electricity-connection-navigator-notes"
              maxLength={900}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Do not enter account numbers, OTPs, credentials or identity documents."
            />
          </div>
        </section>
      </div>

      <section className="el-card">
        <TaskList items={DATA.steps} />
      </section>

      <section className="el-card">
        <h2>3. Official source and freshness</h2>
        <p className="el-muted">
          Enter the relevant utility, regulator or provider source after checking its
          jurisdiction. Dates are user-entered and the source is not independently
          authenticated.
        </p>
        <div className="el-fields">
          <div className="el-field">
            <label htmlFor="electricity-connection-navigator-authority">
              Authority / publisher
            </label>
            <input
              id="electricity-connection-navigator-authority"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          </div>
          <div className="el-field">
            <label htmlFor="electricity-connection-navigator-url">Official source URL</label>
            <input
              id="electricity-connection-navigator-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="el-field">
            <label htmlFor="electricity-connection-navigator-pub">Publication date</label>
            <input
              id="electricity-connection-navigator-pub"
              type="date"
              value={pub}
              onChange={(e) => setPub(e.target.value)}
            />
          </div>
          <div className="el-field">
            <label htmlFor="electricity-connection-navigator-checked">
              Last checked date
            </label>
            <input
              id="electricity-connection-navigator-checked"
              type="date"
              value={checked}
              onChange={(e) => setChecked(e.target.value)}
            />
          </div>
        </div>
        <div className="el-source">
          <span className="el-pill">
            {!authority || !url
              ? 'Source details incomplete'
              : stale
                ? 'Potentially stale — re-check'
                : 'Date entered; not independently verified'}
          </span>
          <p className="el-muted">
            No live status, fee, eligibility or deadline is asserted here. Confirm directly
            with the official provider.
          </p>
        </div>
      </section>

      <section className="el-card">
        <h2>4. Copy a follow-up note</h2>
        <div className="el-draft" aria-live="polite">
          {draft}
        </div>
        <p>
          <button className="el-button" onClick={copy} type="button">
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="el-muted">
          The note is prepared locally in the page. No application or payment is submitted.
        </p>
      </section>
    </main>
  );
}