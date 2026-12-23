import React, { useMemo, useState } from 'react';

const steps = [
  'Identify the distribution licensee printed on the bill and use its official portal.',
  'Keep bills, meter-reading dates and payment acknowledgements privately available.',
  'Record a visible meter reading only if safe; never open, alter or break seals on equipment.',
  "Check the licensee's published meter-testing process, applicable charges and grievance stages.",
  'If unresolved, use the consumer grievance forum or regulator route published for that licensee.',
];

function Checklist() {
  const [done, setDone] = useState([]);

  return (
    <section className="mt-card">
      <h2>
        Action checklist{' '}
        <small>
          {done.length}/{steps.length} completed
        </small>
      </h2>
      <ul>
        {steps.map((s, i) => (
          <li key={s}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() =>
                  setDone((a) =>
                    a.includes(i) ? a.filter((n) => n !== i) : [...a, i]
                  )
                }
              />{' '}
              {s}
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ElectricityMeterTestingGuidePage() {
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [provider, setProvider] = useState('');
  const [kind, setKind] = useState('');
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
        'ELECTRICITY METER TESTING / BILLING DISPUTE',
        'State / UT: ' + state,
        'City / area: ' + city,
        'Distribution licensee: ' + provider,
        'Request: ' + kind,
        'Date / billing period: ' + date,
        'Notes: ' + notes,
        'Confirm current requirements with the official licensee before submission.',
      ].join('\n'),
    [state, city, provider, kind, date, notes]
  );

  const stale =
    !checked || Date.now() - new Date(checked).getTime() > 90 * 86400000;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="mt-page">
      <style>{`
        .mt-page{max-width:1050px;margin:auto;padding:clamp(16px,3vw,32px);color:var(--text-primary,#172033)}
        .mt-page *{box-sizing:border-box}
        .mt-hero{padding:28px;border:1px solid #c9dce9;border-radius:16px;background:#edf5fa;color:#17354a}
        .mt-hero h1{font-size:clamp(1.6rem,4vw,2.3rem);margin:10px 0}
        .mt-alert{padding:14px;margin:18px 0;background:#fff8e8;border-left:4px solid #b7791f;border-radius:8px;line-height:1.5}
        .mt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
        .mt-card{margin:16px 0;padding:20px;border:1px solid var(--border-main,#dce3e9);border-radius:13px;background:var(--surface-card,#fff)}
        .mt-card h2{font-size:1.1rem}
        .mt-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
        .mt-field{display:grid;gap:6px}
        .mt-field label{font-weight:650;font-size:.9rem}
        .mt-field input,.mt-field select,.mt-field textarea{width:100%;min-height:44px;padding:10px;border:1px solid #aebbc8;border-radius:8px;background:var(--surface-card,#fff);color:inherit;font:inherit}
        .mt-field textarea{min-height:90px}
        .mt-full{grid-column:1/-1}
        .mt-card ul{list-style:none;padding:0;display:grid;gap:12px}
        .mt-card li label{display:flex;gap:10px;align-items:flex-start;line-height:1.5}
        .mt-card li input{min-width:17px;min-height:17px}
        .mt-note{white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;background:#f4f7f9;border:1px solid #dbe2e8;border-radius:8px}
        .mt-button{min-height:44px;padding:10px 16px;border:0;border-radius:8px;background:#145b83;color:white;font-weight:700}
        .mt-pill{display:inline-block;padding:4px 9px;background:#eef2f5;border-radius:99px;font-size:.8rem}
        .mt-muted{font-size:.88rem;color:var(--text-secondary,#5c6875);line-height:1.5}
        .mt-page :focus-visible{outline:3px solid #e2a43b;outline-offset:2px}
        @media(max-width:700px){
          .mt-grid,.mt-fields{grid-template-columns:1fr}
          .mt-full{grid-column:auto}
          .mt-card{padding:16px}
        }
      `}</style>

      <header className="mt-hero">
        <small>Public utility guide · Issue #4773</small>
        <h1>Electricity Meter Testing &amp; Billing Dispute Guide</h1>
        <p>
          Prepare a meter-testing request, review abnormal or estimated billing
          and identify consumer grievance escalation.
        </p>
      </header>

      <div className="mt-alert">
        <strong>Safety and privacy:</strong> Do not share account numbers, OTPs,
        payment credentials or full bills publicly. Charges and timelines vary by
        licensee. Never open or tamper with metering equipment.
      </div>

      <div className="mt-grid">
        <section className="mt-card">
          <h2>Jurisdiction and licensee</h2>
          <div className="mt-fields">
            <div className="mt-field">
              <label htmlFor="mt-state">State / UT</label>
              <input
                id="mt-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
              />
            </div>
            <div className="mt-field">
              <label htmlFor="mt-city">City / district</label>
              <input
                id="mt-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <div className="mt-field mt-full">
              <label htmlFor="mt-provider">Distribution licensee</label>
              <input
                id="mt-provider"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="mt-card">
          <h2>Request details</h2>
          <div className="mt-field">
            <label htmlFor="mt-kind">Request type</label>
            <select
              id="mt-kind"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="">Select request</option>
              <option>Meter testing</option>
              <option>Estimated bill dispute</option>
              <option>Abnormal consumption</option>
              <option>Billing grievance</option>
            </select>
          </div>
          <div className="mt-field">
            <label htmlFor="mt-date">Date / billing period</label>
            <input
              id="mt-date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <div className="mt-field">
            <label htmlFor="mt-notes">Non-sensitive notes</label>
            <textarea
              id="mt-notes"
              maxLength={900}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Do not enter account numbers or credentials."
            />
          </div>
        </section>
      </div>

      <Checklist />

      <section className="mt-card">
        <h2>Official source and freshness</h2>
        <p className="mt-muted">
          Enter the regulator or licensee source after checking jurisdiction.
          User-entered URLs and dates are not authenticated.
        </p>
        <div className="mt-fields">
          <div className="mt-field">
            <label htmlFor="mt-authority">Authority / publisher</label>
            <input
              id="mt-authority"
              value={authority}
              onChange={(e) => setAuthority(e.target.value)}
            />
          </div>
          <div className="mt-field">
            <label htmlFor="mt-url">Official source URL</label>
            <input
              id="mt-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </div>
          <div className="mt-field">
            <label htmlFor="mt-pub">Publication date</label>
            <input
              id="mt-pub"
              type="date"
              value={pub}
              onChange={(e) => setPub(e.target.value)}
            />
          </div>
          <div className="mt-field">
            <label htmlFor="mt-checked">Last checked</label>
            <input
              id="mt-checked"
              type="date"
              value={checked}
              onChange={(e) => setChecked(e.target.value)}
            />
          </div>
        </div>
        <p>
          <span className="mt-pill">
            {!authority || !url
              ? 'Source incomplete'
              : stale
                ? 'Potentially stale — re-check'
                : 'Date entered; not verified'}
          </span>
        </p>
        <p className="mt-muted">
          No fees, deadlines, eligibility or account status are asserted. Confirm
          them directly with the official licensee.
        </p>
      </section>

      <section className="mt-card">
        <h2>Copy a follow-up note</h2>
        <div className="mt-note" aria-live="polite">
          {draft}
        </div>
        <p>
          <button className="mt-button" type="button" onClick={copy}>
            {copied ? 'Copied' : 'Copy note'}
          </button>
        </p>
        <p className="mt-muted">
          No application, payment or complaint is submitted.
        </p>
      </section>
    </main>
  );
}
