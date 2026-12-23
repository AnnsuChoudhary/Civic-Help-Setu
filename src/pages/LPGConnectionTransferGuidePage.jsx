import React, { useMemo, useState } from 'react';

const tasks = [
  "Identify the LPG oil-marketing company and authorised distributor shown in official records.",
  "Choose transfer, surrender or deposit-refund enquiry; these are different requests.",
  "Check the provider's current official checklist and conditions for cylinders, regulator and connection documents.",
  "Use the authenticated provider portal or authorised distributor for consumer-specific transactions.",
  "Retain the transfer/surrender acknowledgement and official deposit settlement statement."
];

function Checklist() {
  const [done, setDone] = useState([]);

  return (
    <section className="lp-card">
      <h2>Service checklist ({done.length}/{tasks.length})</h2>
      <ul>
        {tasks.map((task, index) => (
          <li key={task}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(index)}
                onChange={() =>
                  setDone((current) =>
                    current.includes(index)
                      ? current.filter((item) => item !== index)
                      : [...current, index]
                  )
                }
              />
              {' '}{task}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function LPGConnectionTransferGuidePage() {
  const [company, setCompany] = useState('');
  const [distributor, setDistributor] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [request, setRequest] = useState('');
  const [date, setDate] = useState('');
  const [notes, setNotes] = useState('');
  const [authority, setAuthority] = useState('');
  const [url, setUrl] = useState('');
  const [pub, setPub] = useState('');
  const [checked, setChecked] = useState('');
  const [copied, setCopied] = useState(false);

  const draft = useMemo(
    () =>
      [
        'LPG CONNECTION SERVICE PREPARATION',
        'Oil marketing company: ' + company,
        'Authorised distributor: ' + distributor,
        'State / UT: ' + state,
        'City / area: ' + city,
        'Request: ' + request,
        'Date: ' + date,
        'Notes: ' + notes,
        'Verify provider-specific requirements through its official secure channel.'
      ].join('\\n'),
    [company, distributor, state, city, request, date, notes]
  );

  const stale =
    !checked ||
    Date.now() - new Date(checked).getTime() > 90 * 86400000;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="lp-page">
      <style>
        {`.lp-page{max-width:1050px;margin:auto;padding:clamp(16px,3vw,32px);color:var(--text-primary,#172033)}.lp-page *{box-sizing:border-box}.lp-hero{padding:28px;border:1px solid #c9dce9;border-radius:16px;background:#edf5fa;color:#17354a}.lp-hero h1{font-size:clamp(1.6rem,4vw,2.3rem);margin:10px 0}.lp-alert{padding:14px;margin:18px 0;background:#fff8e8;border-left:4px solid #b7791f;border-radius:8px;line-height:1.5}.lp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.lp-card{margin:16px 0;padding:20px;border:1px solid var(--border-main,#dce3e9);border-radius:13px;background:var(--surface-card,#fff)}.lp-card h2{font-size:1.1rem}.lp-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.lp-field{display:grid;gap:6px}.lp-field label{font-weight:650;font-size:.9rem}.lp-field input,.lp-field select,.lp-field textarea{width:100%;min-height:44px;padding:10px;border:1px solid #aebbc8;border-radius:8px;background:var(--surface-card,#fff);color:inherit;font:inherit}.lp-field textarea{min-height:90px}.lp-full{grid-column:1/-1}.lp-card ul{list-style:none;padding:0;display:grid;gap:12px}.lp-card li label{display:flex;gap:10px;align-items:flex-start;line-height:1.5}.lp-card li input{min-width:17px;min-height:17px}.lp-note{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;background:#f4f7f9;border:1px solid #dbe2e8;border-radius:8px}.lp-button{min-height:44px;padding:10px 16px;border:0;border-radius:8px;background:#145b83;color:white;font-weight:700}.lp-pill{display:inline-block;padding:4px 9px;background:#eef2f5;border-radius:99px;font-size:.8rem}.lp-muted{font-size:.88rem;color:var(--text-secondary,#5c6875);line-height:1.5}.lp-page :focus-visible{outline:3px solid #e2a43b;outline-offset:2px}@media(max-width:700px){.lp-grid,.lp-fields{grid-template-columns:1fr}.lp-full{grid-column:auto}.lp-card{padding:16px}}`}
      </style>

      <header className="lp-hero">
        <small>Public utility guide · Issue #4776</small>
        <h1>LPG Connection Transfer &amp; Surrender Guide</h1>
        <p>
          Compare the official distributor process for domestic LPG transfer,
          surrender and security-deposit queries.
        </p>
      </header>

      <div className="lp-alert">
        <strong>Privacy and safety:</strong> Never share LPG consumer IDs, OTPs,
        payment details or address proof publicly. Refund terms and conditions
        depend on provider and connection type.
      </div>

      <div className="lp-grid">
        <section className="lp-card">
          <h2>Provider and jurisdiction</h2>
          <div className="lp-fields">
            <div className="lp-field">
              <label htmlFor="lp-company">Oil marketing company</label>
              <input
                id="lp-company"
                value={company}
                onChange={(event) => setCompany(event.target.value)}
              />
            </div>
            <div className="lp-field">
              <label htmlFor="lp-distributor">Authorised distributor</label>
              <input
                id="lp-distributor"
                value={distributor}
                onChange={(event) => setDistributor(event.target.value)}
              />
            </div>
            <div className="lp-field">
              <label htmlFor="lp-state">State / UT</label>
              <input
                id="lp-state"
                value={state}
                onChange={(event) => setState(event.target.value)}
              />
            </div>
            <div className="lp-field">
              <label htmlFor="lp-city">City / area</label>
              <input
                id="lp-city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="lp-card">
          <h2>Service request</h2>
          <div className="lp-field">
            <label htmlFor="lp-request">Request type</label>
            <select
              id="lp-request"
              value={request}
              onChange={(event) => setRequest(event.target.value)}
            >
              <option value="">Select request</option>
              <option>Connection transfer</option>
              <option>Connection surrender</option>
              <option>Security deposit refund enquiry</option>
              <option>Other distributor service</option>
            </select>
          </div>
          <div className="lp-field">
            <label htmlFor="lp-date">Relevant date</label>
            <input
              id="lp-date"
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
          <div className="lp-field">
            <label htmlFor="lp-notes">Non-sensitive notes</label>
            <textarea
              id="lp-notes"
              maxLength={900}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Do not enter consumer numbers, OTPs or identity details."
            />
          </div>
        </section>
      </div>

      <Checklist />

      <section className="lp-card">
        <h2>Official source and freshness</h2>
        <p className="lp-muted">
          Record the provider's official policy or service page after verifying
          it. User-entered source details are not authenticated.
        </p>
        <div className="lp-fields">
          <div className="lp-field">
            <label htmlFor="lp-authority">Provider / publisher</label>
            <input
              id="lp-authority"
              value={authority}
              onChange={(event) => setAuthority(event.target.value)}
            />
          </div>
          <div className="lp-field">
            <label htmlFor="lp-url">Official source URL</label>
            <input
              id="lp-url"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </div>
          <div className="lp-field">
            <label htmlFor="lp-pub">Publication date</label>
            <input
              id="lp-pub"
              type="date"
              value={pub}
              onChange={(event) => setPub(event.target.value)}
            />
          </div>
          <div className="lp-field">
            <label htmlFor="lp-checked">Last checked</label>
            <input
              id="lp-checked"
              type="date"
              value={checked}
              onChange={(event) => setChecked(event.target.value)}
            />
          </div>
        </div>
        <p>
          <span className="lp-pill">
            {!authority || !url
              ? 'Source incomplete'
              : stale
                ? 'Potentially stale — re-check'
                : 'Date entered; not verified'}
          </span>
        </p>
        <p className="lp-muted">
          No refund amount, deadline or provider status is asserted. Confirm
          terms directly with the authorised distributor.
        </p>
      </section>

      <section className="lp-card">
        <h2>Copy a service note</h2>
        <div className="lp-note" aria-live="polite">
          {draft}
        </div>
        <p>
          <button className="lp-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="lp-muted">
          This page does not access LPG accounts or submit transfer/surrender
          requests.
        </p>
      </section>
    </main>
  );
}
