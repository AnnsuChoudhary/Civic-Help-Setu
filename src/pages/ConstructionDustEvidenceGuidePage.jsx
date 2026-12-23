import React, { useEffect, useMemo, useState } from 'react';

const CONFIG = {
  title: 'Construction Dust Complaint Evidence Guide',
  summary:
    'Prepare safe, factual evidence about visible construction dust or uncovered material and route a complaint to the competent civic or pollution-control authority.',
  flow: 'Construction dust / uncovered material / site concern',
  steps: [
    'Observe from a safe public place; do not enter a construction site or obstruct traffic.',
    'Record the date, approximate time, public location and visible condition such as uncovered material or dust leaving the site.',
    'Photograph only when safe and lawful; avoid faces, number plates and private property interiors.',
    'Describe observable facts rather than guessing the site operator, permit status or cause of pollution.',
    'Check whether the municipal body, pollution-control board or another authority owns the complaint route for that location.',
  ],
  fields: [
    'Observed dust concern',
    'Locality / ward',
    'Nearest public landmark',
    'Observation date and time',
  ],
  warning:
    'Do not approach machinery, enter a worksite or expose yourself to dust to collect evidence. A photograph alone does not establish a regulatory violation.',
};

const STYLES = `
  .civic-feature {
    max-width: 1080px;
    margin: auto;
    padding: clamp(16px, 3vw, 32px);
    color: var(--text-primary, #172033);
  }
  .civic-feature * {
    box-sizing: border-box;
  }
  .civic-hero {
    padding: 28px;
    border: 1px solid #c9dce9;
    border-radius: 16px;
    background: linear-gradient(135deg, #eaf4fa, #f5f8fb);
    color: #17354a;
  }
  .civic-hero h1 {
    font-size: clamp(1.6rem, 4vw, 2.4rem);
    margin: 10px 0;
  }
  .civic-hero p {
    line-height: 1.6;
  }
  .civic-kicker {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .civic-alert {
    margin: 18px 0;
    padding: 14px;
    border-left: 4px solid #b7791f;
    background: #fff8e8;
    border-radius: 8px;
    line-height: 1.55;
  }
  .civic-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .civic-card {
    padding: 20px;
    border: 1px solid var(--border-main, #dce3e9);
    border-radius: 13px;
    background: var(--surface-card, #fff);
    margin: 16px 0;
  }
  .civic-card h2 {
    font-size: 1.1rem;
    margin: 0 0 14px;
  }
  .civic-heading {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .civic-muted,
  .civic-heading span {
    color: var(--text-secondary, #5c6875);
    font-size: 0.88rem;
    line-height: 1.5;
  }
  .civic-progress {
    height: 6px;
    background: #e8edf2;
    border-radius: 8px;
    overflow: hidden;
    margin: 12px 0;
  }
  .civic-progress span {
    display: block;
    height: 100%;
    background: #2874a6;
  }
  .civic-checks {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 12px;
  }
  .civic-checks label {
    display: flex;
    gap: 10px;
    line-height: 1.5;
    cursor: pointer;
  }
  .civic-checks input {
    margin-top: 4px;
    min-width: 17px;
    min-height: 17px;
    accent-color: #176b9b;
  }
  .civic-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .civic-field {
    display: grid;
    gap: 6px;
  }
  .civic-field label {
    font-size: 0.9rem;
    font-weight: 650;
  }
  .civic-field input,
  .civic-field select,
  .civic-field textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid #aebbc8;
    border-radius: 8px;
    background: var(--surface-card, #fff);
    color: inherit;
    font: inherit;
  }
  .civic-field textarea {
    min-height: 100px;
  }
  .civic-full {
    grid-column: 1 / -1;
  }
  .civic-button {
    padding: 11px 16px;
    min-height: 44px;
    border: 0;
    border-radius: 8px;
    background: #145b83;
    color: #fff;
    font-weight: 700;
    cursor: pointer;
  }
  .civic-button:focus-visible,
  .civic-field :focus-visible,
  .civic-checks input:focus-visible {
    outline: 3px solid #e2a43b;
    outline-offset: 2px;
  }
  .civic-draft {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    background: #f4f7f9;
    border: 1px solid #dbe2e8;
    border-radius: 8px;
    padding: 14px;
    line-height: 1.5;
  }
  .civic-source {
    border-top: 1px solid #e2e7eb;
    padding: 12px 0;
  }
  .civic-pill {
    display: inline-block;
    background: #eef2f5;
    padding: 4px 9px;
    border-radius: 99px;
    font-size: 0.75rem;
    font-weight: 700;
  }
  @media (max-width: 700px) {
    .civic-grid,
    .civic-fields {
      grid-template-columns: 1fr;
    }
    .civic-full {
      grid-column: auto;
    }
    .civic-card {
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

function Checklist({ items }) {
  const [checked, setChecked] = useState([]);
  const progress = items.length ? (checked.length / items.length) * 100 : 0;

  const toggleItem = (index) => {
    setChecked((old) =>
      old.includes(index) ? old.filter((v) => v !== index) : [...old, index]
    );
  };

  return (
    <div>
      <div className="civic-heading">
        <h2>Preparation checklist</h2>
        <span>
          {checked.length}/{items.length}
        </span>
      </div>
      <div className="civic-progress">
        <span style={{ width: `${progress}%` }} />
      </div>
      <ul className="civic-checks">
        {items.map((item, i) => (
          <li key={item}>
            <label>
              <input
                type="checkbox"
                checked={checked.includes(i)}
                onChange={() => toggleItem(i)}
              />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ConstructionDustEvidenceGuidePage() {
  const [area, setArea] = useState({ state: '', city: '', ward: '' });
  const [kind, setKind] = useState(CONFIG.flow);
  const [landmark, setLandmark] = useState('');
  const [date, setDate] = useState('');
  const [details, setDetails] = useState('');
  const [reference, setReference] = useState('');
  const [publisher, setPublisher] = useState('');
  const [url, setUrl] = useState('');
  const [published, setPublished] = useState('');
  const [checkedOn, setCheckedOn] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const stale = useMemo(() => {
    const parsed = parseDateLocal(checkedOn);
    if (!parsed) return true;
    return Date.now() - parsed.getTime() > 90 * 86400000;
  }, [checkedOn]);

  const note = useMemo(
    () =>
      [
        'CONSTRUCTION DUST COMPLAINT EVIDENCE GUIDE — PERSONAL REPORT NOTE',
        `State / UT: ${area.state || 'Not entered'}`,
        `City / local body: ${area.city || 'Not entered'}`,
        `Ward / zone: ${area.ward || 'Not entered'}`,
        `Category: ${kind}`,
        `Landmark: ${landmark || 'Not entered'}`,
        `Observed / scheduled date: ${date || 'Not entered'}`,
        `Details: ${details || 'Not entered'}`,
        `Authority / publisher: ${publisher || 'Not entered'}`,
        `Official source URL: ${url || 'Not entered'}`,
        `Publication date: ${published || 'Not entered'}`,
        `Last checked: ${checkedOn || 'Not entered'}`,
        `Reference: ${reference || 'Not entered'}`,
        'Verify the current official authority and channel before submitting.',
      ].join('\n'),
    [area, kind, landmark, date, details, publisher, url, published, checkedOn, reference]
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const field = (key, value) => {
    setArea((old) => ({ ...old, [key]: value }));
  };

  return (
    <main className="civic-feature">
      <style>{STYLES}</style>

      <header className="civic-hero">
        <span className="civic-kicker">Public service guide · Issue #4761</span>
        <h1>{CONFIG.title}</h1>
        <p>{CONFIG.summary}</p>
      </header>

      <div className="civic-alert" role="note">
        <strong>Important:</strong> {CONFIG.warning} No live municipal or regulator feed is
        connected.
      </div>

      <div className="civic-grid">
        <section className="civic-card">
          <h2>1. Jurisdiction</h2>
          <p className="civic-muted">
            Select the area shown by the responsible authority. Do not infer a ward or land
            owner from an incomplete record.
          </p>
          <div className="civic-fields">
            <div className="civic-field">
              <label htmlFor="construction-dust-complaint-guide-state">State / UT</label>
              <input
                id="construction-dust-complaint-guide-state"
                value={area.state}
                onChange={(e) => field('state', e.target.value)}
              />
            </div>
            <div className="civic-field">
              <label htmlFor="construction-dust-complaint-guide-city">City / local body</label>
              <input
                id="construction-dust-complaint-guide-city"
                value={area.city}
                onChange={(e) => field('city', e.target.value)}
              />
            </div>
            <div className="civic-field civic-full">
              <label htmlFor="construction-dust-complaint-guide-ward">
                Ward / zone (optional)
              </label>
              <input
                id="construction-dust-complaint-guide-ward"
                value={area.ward}
                onChange={(e) => field('ward', e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="civic-card">
          <h2>2. Observation details</h2>
          <div className="civic-field">
            <label htmlFor="construction-dust-complaint-guide-kind">Category</label>
            <select
              id="construction-dust-complaint-guide-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option>{CONFIG.flow}</option>
              <option>Observed dust concern</option>
              <option>Locality / ward</option>
              <option>Nearest public landmark</option>
              <option>Observation date and time</option>
              <option>General enquiry / follow-up</option>
            </select>
          </div>
          <div className="civic-field" style={{ marginTop: 12 }}>
            <label htmlFor="construction-dust-complaint-guide-landmark">
              Public landmark / area
            </label>
            <input
              id="construction-dust-complaint-guide-landmark"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Avoid private address details"
            />
          </div>
          <div className="civic-field" style={{ marginTop: 12 }}>
            <label htmlFor="construction-dust-complaint-guide-date">Date / time</label>
            <input
              id="construction-dust-complaint-guide-date"
              type="datetime-local"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="civic-field" style={{ marginTop: 12 }}>
            <label htmlFor="construction-dust-complaint-guide-details">
              Factual description
            </label>
            <textarea
              id="construction-dust-complaint-guide-details"
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Describe what you observed; avoid speculation and personal data."
            />
          </div>
        </section>
      </div>

      <section className="civic-card">
        <h2>3. Action checklist</h2>
        <Checklist items={CONFIG.steps} />
      </section>

      <section className="civic-card">
        <h2>4. Source provenance</h2>
        <p className="civic-muted">
          Add a source only after verifying its official publisher and relevance to this
          jurisdiction. Dates are user-entered; the page does not crawl or authenticate links.
        </p>
        <div className="civic-fields">
          <div className="civic-field">
            <label htmlFor="construction-dust-complaint-guide-publisher">
              Authority / publisher
            </label>
            <input
              id="construction-dust-complaint-guide-publisher"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
            />
          </div>
          <div className="civic-field">
            <label htmlFor="construction-dust-complaint-guide-url">
              Official source URL
            </label>
            <input
              id="construction-dust-complaint-guide-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="civic-field">
            <label htmlFor="construction-dust-complaint-guide-published">
              Publication / effective date
            </label>
            <input
              id="construction-dust-complaint-guide-published"
              type="date"
              value={published}
              onChange={(e) => setPublished(e.target.value)}
            />
          </div>
          <div className="civic-field">
            <label htmlFor="construction-dust-complaint-guide-checked">
              Last checked by you
            </label>
            <input
              id="construction-dust-complaint-guide-checked"
              type="date"
              value={checkedOn}
              onChange={(e) => setCheckedOn(e.target.value)}
            />
          </div>
        </div>
        <div className="civic-source">
          <span className="civic-pill">
            {!publisher || !url
              ? 'Incomplete source details'
              : stale
                ? 'Potentially stale / re-check'
                : 'Date entered; source not independently verified'}
          </span>
          <p className="civic-muted">
            A missing source is not evidence that no official rule, schedule or permission
            exists.
          </p>
        </div>
      </section>

      <section className="civic-card">
        <h2>5. Prepare a follow-up note</h2>
        <div className="civic-draft" aria-live="polite">
          {note}
        </div>
        <p>
          <button className="civic-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <div className="civic-field">
          <label htmlFor="construction-dust-complaint-guide-reference">
            Acknowledgement reference (private)
          </label>
          <input
            id="construction-dust-complaint-guide-reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="Optional; kept only in this page state"
          />
        </div>
        <p className="civic-muted">
          This page does not submit a complaint, verify completion, or display live status.
          Follow the authority&apos;s published escalation channel and keep the reference
          private.
        </p>
      </section>
    </main>
  );
}
