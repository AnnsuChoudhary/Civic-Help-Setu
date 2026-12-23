import React, { useEffect, useMemo, useState } from 'react';

const MODEL = {
  title: 'Clinical Establishment Registration Lookup Guide',
  summary:
    'Guide users to official clinical-establishment registers, explain registration record categories and route record corrections without rating clinical quality.',
  flow: 'Registration record / category / correction',
  steps: [
    'Identify the state or authority that maintains the applicable clinical-establishment register.',
    "Search the regulator's official register using the public facility name or published registration identifier.",
    'Compare the facility name, registration category, address area and validity dates with the original register entry.',
    'If the record is absent or ambiguous, contact the register owner for clarification; do not infer that the establishment is unregistered.',
    "Use the regulator's official complaint route for a specific administrative concern; registration status is not a clinical-quality rating.",
  ],
  fields: [
    'Establishment public name',
    'State / registering authority',
    'Registration category',
    'Record correction enquiry',
  ],
  warning:
    'A missing or outdated search result is not proof of non-registration. This guide does not assess treatment quality or endorse a provider.',
};

const STYLES = `
  .ph-page {
    max-width: 1080px;
    margin: auto;
    padding: clamp(16px, 3vw, 32px);
    color: var(--text-primary, #172033);
  }
  .ph-page * {
    box-sizing: border-box;
  }
  .ph-hero {
    padding: 28px;
    border: 1px solid #c9dce9;
    border-radius: 16px;
    background: linear-gradient(135deg, #eaf4fa, #f5f8fb);
    color: #17354a;
  }
  .ph-hero h1 {
    font-size: clamp(1.65rem, 4vw, 2.4rem);
    line-height: 1.15;
    margin: 10px 0;
  }
  .ph-hero p {
    line-height: 1.6;
  }
  .ph-kicker {
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.75rem;
    font-weight: 800;
  }
  .ph-alert {
    margin: 18px 0;
    padding: 14px 16px;
    border-left: 4px solid #b7791f;
    background: #fff8e8;
    border-radius: 8px;
    line-height: 1.55;
  }
  .ph-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .ph-card {
    margin: 16px 0;
    padding: 20px;
    border: 1px solid var(--border-main, #dce3e9);
    border-radius: 13px;
    background: var(--surface-card, #fff);
  }
  .ph-card h2 {
    font-size: 1.1rem;
    margin: 0 0 14px;
  }
  .ph-muted {
    font-size: 0.88rem;
    line-height: 1.5;
    color: var(--text-secondary, #5c6875);
  }
  .ph-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .ph-field {
    display: grid;
    gap: 6px;
  }
  .ph-field label {
    font-size: 0.9rem;
    font-weight: 650;
  }
  .ph-field input,
  .ph-field select,
  .ph-field textarea {
    width: 100%;
    min-height: 44px;
    padding: 10px 12px;
    border: 1px solid #aebbc8;
    border-radius: 8px;
    background: var(--surface-card, #fff);
    color: inherit;
    font: inherit;
  }
  .ph-field textarea {
    min-height: 100px;
  }
  .ph-full {
    grid-column: 1 / -1;
  }
  .ph-heading {
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  .ph-checks {
    list-style: none;
    padding: 0;
    margin: 14px 0;
    display: grid;
    gap: 12px;
  }
  .ph-checks label {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    line-height: 1.5;
  }
  .ph-checks input {
    margin-top: 4px;
    min-width: 17px;
    min-height: 17px;
    accent-color: #176b9b;
  }
  .ph-pill {
    display: inline-block;
    padding: 4px 9px;
    border-radius: 99px;
    background: #eef2f5;
    font-size: 0.75rem;
    font-weight: 700;
  }
  .ph-note {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    padding: 14px;
    background: #f4f7f9;
    border: 1px solid #dbe2e8;
    border-radius: 8px;
    line-height: 1.5;
  }
  .ph-button {
    min-height: 44px;
    padding: 11px 16px;
    border: 0;
    border-radius: 8px;
    background: #145b83;
    color: #fff;
    font-weight: 700;
    cursor: pointer;
  }
  .ph-button:focus-visible,
  .ph-field :focus-visible,
  .ph-checks input:focus-visible {
    outline: 3px solid #e2a43b;
    outline-offset: 2px;
  }
  .ph-row {
    padding: 12px 0;
    border-top: 1px solid #e2e7eb;
  }
  @media (max-width: 700px) {
    .ph-grid,
    .ph-fields {
      grid-template-columns: 1fr;
    }
    .ph-full {
      grid-column: auto;
    }
    .ph-card {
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

function Checklist({ steps }) {
  const [marked, setMarked] = useState([]);

  const toggleStep = (index) => {
    setMarked((old) =>
      old.includes(index) ? old.filter((n) => n !== index) : [...old, index]
    );
  };

  return (
    <div>
      <div className="ph-heading">
        <h2>Preparation steps</h2>
        <span>
          {marked.length}/{steps.length}
        </span>
      </div>
      <ul className="ph-checks">
        {steps.map((s, i) => (
          <li key={s}>
            <label>
              <input
                type="checkbox"
                checked={marked.includes(i)}
                onChange={() => toggleStep(i)}
              />
              <span>{s}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ClinicalEstablishmentLookupGuidePage() {
  const [state, setState] = useState('');
  const [district, setDistrict] = useState('');
  const [facility, setFacility] = useState('');
  const [category, setCategory] = useState(MODEL.flow);
  const [date, setDate] = useState('');
  const [details, setDetails] = useState('');
  const [reference, setReference] = useState('');
  const [authority, setAuthority] = useState('');
  const [url, setUrl] = useState('');
  const [published, setPublished] = useState('');
  const [checked, setChecked] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const note = useMemo(
    () =>
      [
        MODEL.title.toUpperCase(),
        `State / UT: ${state || 'Not entered'}`,
        `District / area: ${district || 'Not entered'}`,
        `Facility: ${facility || 'Not entered'}`,
        `Category: ${category}`,
        `Request / observation date: ${date || 'Not entered'}`,
        `Notes: ${details || 'Not entered'}`,
        `Authority / publisher: ${authority || 'Not entered'}`,
        `Official source URL: ${url || 'Not entered'}`,
        `Publication date: ${published || 'Not entered'}`,
        `Last checked date: ${checked || 'Not entered'}`,
        `Reference: ${reference || 'Not entered'}`,
        'Confirm all details with the official facility or authority before acting.',
      ].join('\n'),
    [state, district, facility, category, date, details, authority, url, published, checked, reference]
  );

  const isStale = useMemo(() => {
    const parsed = parseDateLocal(checked);
    if (!parsed) return true;
    return Date.now() - parsed.getTime() > 90 * 86400000;
  }, [checked]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(note);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="ph-page">
      <style>{STYLES}</style>

      <header className="ph-hero">
        <span className="ph-kicker">Public service guide · Issue #4769</span>
        <h1>{MODEL.title}</h1>
        <p>{MODEL.summary}</p>
      </header>

      <div className="ph-alert" role="note">
        <strong>Important:</strong> {MODEL.warning} No patient records or personal documents
        are stored by this page.
      </div>

      <div className="ph-grid">
        <section className="ph-card">
          <h2>1. Facility and jurisdiction</h2>
          <p className="ph-muted">
            Enter a public-facing facility name and general location. Do not include patient
            identifiers or private health information.
          </p>
          <div className="ph-fields">
            <div className="ph-field">
              <label htmlFor="clinical-establishment-lookup-state">State / UT</label>
              <input
                id="clinical-establishment-lookup-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="ph-field">
              <label htmlFor="clinical-establishment-lookup-district">District / city</label>
              <input
                id="clinical-establishment-lookup-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
              />
            </div>
            <div className="ph-field ph-full">
              <label htmlFor="clinical-establishment-lookup-facility">
                Facility public name
              </label>
              <input
                id="clinical-establishment-lookup-facility"
                value={facility}
                onChange={(e) => setFacility(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="ph-card">
          <h2>2. Request or record details</h2>
          <div className="ph-field">
            <label htmlFor="clinical-establishment-lookup-category">Category</label>
            <select
              id="clinical-establishment-lookup-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option>{MODEL.flow}</option>
              <option>Establishment public name</option>
              <option>State / registering authority</option>
              <option>Registration category</option>
              <option>Record correction enquiry</option>
              <option>General enquiry / correction</option>
            </select>
          </div>
          <div className="ph-field" style={{ marginTop: 12 }}>
            <label htmlFor="clinical-establishment-lookup-date">
              Request / observation date
            </label>
            <input
              id="clinical-establishment-lookup-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="ph-field" style={{ marginTop: 12 }}>
            <label htmlFor="clinical-establishment-lookup-details">Non-sensitive notes</label>
            <textarea
              id="clinical-establishment-lookup-details"
              maxLength={900}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Do not enter diagnoses, medical records, identity numbers or credentials."
            />
          </div>
          <div className="ph-field" style={{ marginTop: 12 }}>
            <label htmlFor="clinical-establishment-lookup-reference">
              Acknowledgement reference (private)
            </label>
            <input
              id="clinical-establishment-lookup-reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Optional; do not share publicly"
            />
          </div>
        </section>
      </div>

      <section className="ph-card">
        <Checklist steps={MODEL.steps} />
      </section>

      <section className="ph-card">
        <h2>3. Official source details</h2>
        <p className="ph-muted">
          Record the relevant official provider or authority source. This page does not query
          a live facility register or authenticate a URL.
        </p>
        <div className="ph-fields">
          <div className="ph-field">
            <label htmlFor="clinical-establishment-lookup-authority">
              Authority / publisher
            </label>
            <input
              id="clinical-establishment-lookup-authority"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          </div>
          <div className="ph-field">
            <label htmlFor="clinical-establishment-lookup-url">Official source URL</label>
            <input
              id="clinical-establishment-lookup-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
          <div className="ph-field">
            <label htmlFor="clinical-establishment-lookup-published">Publication date</label>
            <input
              id="clinical-establishment-lookup-published"
              type="date"
              value={published}
              onChange={(e) => setPublished(e.target.value)}
            />
          </div>
          <div className="ph-field">
            <label htmlFor="clinical-establishment-lookup-checked">Last checked date</label>
            <input
              id="clinical-establishment-lookup-checked"
              type="date"
              value={checked}
              onChange={(e) => setChecked(e.target.value)}
            />
          </div>
        </div>
        <div className="ph-row">
          <span className="ph-pill">
            {!authority || !url
              ? 'Source details incomplete'
              : isStale
                ? 'Potentially stale — verify again'
                : 'Date entered; not independently verified'}
          </span>
          <p className="ph-muted">
            An empty result is not proof that a facility or record does not exist. Verify with
            the register owner.
          </p>
        </div>
      </section>

      <section className="ph-card">
        <h2>4. Copy a private follow-up note</h2>
        <div className="ph-note" aria-live="polite">
          {note}
        </div>
        <p>
          <button className="ph-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="ph-muted">
          No request is submitted and no live service availability is displayed. Keep medical
          and identity information within the provider&apos;s verified secure process.
        </p>
      </section>
    </main>
  );
}
