import React, { useMemo, useState } from 'react';

const safetySteps = [
  'Keep away from fast-moving or deep floodwater; never enter a drain, manhole or flooded underpass.',
  'Do not touch fallen electrical wires, exposed cables or electrical equipment in standing water.',
  'Keep children and animals away from open drains and damaged covers.',
  'If there is immediate danger to life, use the locally verified emergency channel rather than waiting for a civic complaint.',
  'Do not approach a blockage if doing so would require standing in traffic or entering a hazardous area.'
];

const evidenceSteps = [
  'Capture the location from a safe, dry public area without putting yourself or others at risk.',
  'Record the nearest landmark, road name or public asset identifier; avoid publishing a home address.',
  'Photograph the obstruction or damaged cover only when it is safe and lawful to do so.',
  'Note the date and approximate time observed.',
  'Do not include faces, vehicle registration numbers, phone numbers or other personal details unless the official channel specifically requires them.'
];

const followUpSteps = [
  'Save the complaint acknowledgement or reference number privately.',
  'Record the official channel used and the date of submission.',
  'Check the authority website or acknowledgement for its stated follow-up process.',
  'If no response is received, use the escalation route published by the responsible local body.',
  'Do not treat a community post or an unverified status update as confirmation that work is complete.'
];

const checklistGroups = [
  { title: 'Safety before reporting', items: safetySteps },
  { title: 'Evidence to prepare', items: evidenceSteps },
  { title: 'After submitting a complaint', items: followUpSteps }
];

function Checklist({ title, items }) {
  const [done, setDone] = useState([]);
  return (
    <section className="card" aria-label={title}>
      <div className="section-heading">
        <h2>{title}</h2>
        <span className="progress-count">{done.length}/{items.length}</span>
      </div>
      <div className="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax={items.length} aria-valuenow={done.length}>
        <span style={{ width: `${(done.length / items.length) * 100}%` }} />
      </div>
      <ul className="check-list">
        {items.map((item, index) => (
          <li key={item}>
            <label>
              <input type="checkbox" checked={done.includes(index)} onChange={() => setDone(current => current.includes(index) ? current.filter(value => value !== index) : [...current, index])} />
              <span>{item}</span>
            </label>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function MunicipalStormwaterGuidePage() {
  const [stateName, setStateName] = useState('');
  const [city, setCity] = useState('');
  const [ward, setWard] = useState('');
  const [issueType, setIssueType] = useState('Blocked stormwater drain');
  const [landmark, setLandmark] = useState('');
  const [observedAt, setObservedAt] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [copied, setCopied] = useState(false);

  const reportDraft = useMemo(() => [
    'CIVIC REPORT DRAFT — NOT SUBMITTED',
    `State / UT: ${stateName || 'Not entered'}`,
    `City / local body: ${city || 'Not entered'}`,
    `Ward: ${ward || 'Not entered'}`,
    `Issue: ${issueType}`,
    `Nearest public landmark: ${landmark || 'Not entered'}`,
    `Observed date/time: ${observedAt || 'Not entered'}`,
    `Description: ${notes || 'Not entered'}`,
    'Please confirm the competent authority and current reporting channel before submitting.'
  ].join('\n'), [stateName, city, ward, issueType, landmark, observedAt, notes]);

  const copyDraft = async () => {
    try {
      await navigator.clipboard.writeText(reportDraft);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="stormwater-page">
      <style>{`
        .stormwater-page{max-width:1100px;margin:0 auto;padding:clamp(16px,3vw,32px);color:var(--text-primary,#172033)}
        .stormwater-page *{box-sizing:border-box}.stormwater-hero{padding:clamp(22px,4vw,38px);border-radius:18px;background:linear-gradient(135deg,#e8f3ff,#f2f7fb);color:#17324d;border:1px solid #c9dcec}
        .stormwater-hero h1{font-size:clamp(1.7rem,4vw,2.5rem);line-height:1.15;margin:8px 0 12px}.stormwater-hero p{max-width:760px;line-height:1.65;margin:0}
        .eyebrow{font-size:.78rem;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#315d7e}
        .notice{margin:18px 0;padding:14px 16px;border-left:4px solid #b7791f;background:#fff8e8;border-radius:8px;line-height:1.55}
        .grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin:20px 0}.card{background:var(--surface-card,#fff);border:1px solid var(--border-main,#dce3ea);border-radius:14px;padding:20px;box-shadow:0 2px 8px rgba(20,40,60,.04)}
        .card h2{font-size:1.12rem;margin:0 0 14px}.section-heading{display:flex;align-items:center;justify-content:space-between;gap:12px}.progress-count{font-size:.82rem;color:var(--text-secondary,#536273)}
        .progress-track{height:6px;background:#e8edf2;border-radius:8px;overflow:hidden;margin:8px 0 16px}.progress-track span{display:block;height:100%;background:#2874a6;transition:width .2s}
        .check-list{list-style:none;padding:0;margin:0;display:grid;gap:12px}.check-list label{display:flex;align-items:flex-start;gap:10px;line-height:1.5;cursor:pointer}.check-list input{margin-top:4px;accent-color:#176b9b;min-width:16px;min-height:16px}
        .field-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.field{display:grid;gap:6px}.field label{font-size:.9rem;font-weight:650}.field input,.field select,.field textarea{width:100%;padding:11px 12px;border:1px solid #aebbc8;border-radius:8px;background:var(--surface-card,#fff);color:inherit;font:inherit;min-height:44px}.field textarea{min-height:105px;resize:vertical}
        .full{grid-column:1/-1}.primary{border:0;border-radius:9px;background:#145b83;color:#fff;padding:12px 18px;font-weight:700;cursor:pointer;min-height:44px}.primary:focus-visible,.field :focus-visible,.check-list input:focus-visible{outline:3px solid #e2a43b;outline-offset:2px}
        .muted{color:var(--text-secondary,#5b6875);line-height:1.55}.source-row{padding:12px 0;border-top:1px solid var(--border-main,#e1e6eb)}.source-row strong{display:block;margin-bottom:4px}
        .pill{display:inline-block;padding:4px 8px;border-radius:999px;background:#eef2f5;color:#3b4b5a;font-size:.75rem;font-weight:700}.draft{white-space:pre-wrap;background:#f5f7f9;border:1px solid #dbe2e8;border-radius:8px;padding:14px;font-size:.88rem;line-height:1.5;overflow-wrap:anywhere}
        @media(max-width:720px){.grid,.field-grid{grid-template-columns:1fr}.full{grid-column:auto}.card{padding:16px}}
      `}</style>

      <header className="stormwater-hero">
        <span className="eyebrow">Municipal services · Issue #4755</span>
        <h1>Stormwater drain blockage reporting guide</h1>
        <p>Prepare a safer, clearer report about blocked rainwater drains, waterlogging or damaged drain covers. Use this guide to identify what to record and how to follow up with the responsible local body.</p>
      </header>

      <div className="notice" role="note"><strong>Important safety distinction:</strong> stormwater drains carry rain runoff. Sewer networks carry wastewater. If you are unsure which network is affected, describe what you can observe and let the responsible utility classify it. Never open a manhole or enter a drain.</div>

      <div className="grid">
        <section className="card">
          <h2>1. Identify the responsible jurisdiction</h2>
          <p className="muted">Enter the area details to prepare a report. This page does not infer your ward or claim that a particular agency is responsible.</p>
          <div className="field-grid">
            <div className="field"><label htmlFor="sw-state">State / Union Territory</label><input id="sw-state" value={stateName} onChange={event => setStateName(event.target.value)} placeholder="e.g. Delhi" /></div>
            <div className="field"><label htmlFor="sw-city">City / local body</label><input id="sw-city" value={city} onChange={event => setCity(event.target.value)} placeholder="Municipality or corporation" /></div>
            <div className="field full"><label htmlFor="sw-ward">Ward / zone (if known)</label><input id="sw-ward" value={ward} onChange={event => setWard(event.target.value)} placeholder="Optional — do not guess" /></div>
          </div>
        </section>

        <section className="card">
          <h2>2. Describe the observed issue</h2>
          <div className="field-grid">
            <div className="field full"><label htmlFor="sw-type">Issue type</label><select id="sw-type" value={issueType} onChange={event => setIssueType(event.target.value)}><option>Blocked stormwater drain</option><option>Recurring waterlogging</option><option>Damaged or missing drain cover</option><option>Drain overflow — network not confirmed</option><option>Other drainage concern</option></select></div>
            <div className="field full"><label htmlFor="sw-landmark">Nearest public landmark or road</label><input id="sw-landmark" value={landmark} onChange={event => setLandmark(event.target.value)} placeholder="Avoid a private home address" /></div>
            <div className="field full"><label htmlFor="sw-date">Date and approximate time observed</label><input id="sw-date" type="datetime-local" value={observedAt} onChange={event => setObservedAt(event.target.value)} /></div>
            <div className="field full"><label htmlFor="sw-notes">What did you observe?</label><textarea id="sw-notes" value={notes} onChange={event => setNotes(event.target.value)} maxLength={1000} placeholder="Describe the visible obstruction, waterlogging or damaged cover. Do not include personal data." /><span className="muted">{notes.length}/1000 characters</span></div>
          </div>
        </section>
      </div>

      <section className="card">
        <h2>3. Prepare your report</h2>
        <p className="muted">This tool creates text for you to review and copy. It does not send a complaint, upload photographs, contact an authority or create a complaint reference number.</p>
        <div className="draft" aria-live="polite">{reportDraft}</div>
        <p><button className="primary" type="button" onClick={copyDraft}> {copied ? 'Draft copied' : 'Copy report draft'} </button></p>
        <div className="field"><label htmlFor="sw-reference">Existing complaint reference (private note)</label><input id="sw-reference" value={reference} onChange={event => setReference(event.target.value)} placeholder="Enter an acknowledgement number for your own tracking" /></div>
        {reference && <p className="muted">Reference saved only in this page's current state. Keep the official acknowledgement separately; do not post the number publicly.</p>}
      </section>

      <div className="grid">
        {checklistGroups.map(group => <Checklist key={group.title} title={group.title} items={group.items} />)}
      </div>

      <section className="card">
        <h2>4. Find and verify the official channel</h2>
        <p className="muted">The competent authority varies by state, city, ward, road ownership and drainage network. No local helpline, portal, service deadline or live flood status is hard-coded here. Verify the current route on the relevant official website before sharing personal information.</p>
        <div className="source-row"><strong>Municipal corporation / municipality</strong><span className="pill">Jurisdiction-specific</span><p className="muted">Check the local body's official website for its drainage, public works, sanitation or grievance section. Confirm that the selected ward and asset fall within its jurisdiction.</p></div>
        <div className="source-row"><strong>Road-owning authority or development agency</strong><span className="pill">May differ from local body</span><p className="muted">For drains beside highways, major roads, rail premises or planned developments, verify who owns and maintains the road and associated drain.</p></div>
        <div className="source-row"><strong>Official weather and flood advisories</strong><span className="pill">Check current bulletin</span><p className="muted">Use current advisories published by the relevant government meteorological, disaster-management or local administration authority. This page does not display live alerts.</p></div>
        <div className="source-row"><strong>Source verification record</strong><p className="muted">No jurisdiction-specific source has been verified for the location entered above. Add a source only after checking its official publisher, applicable area, publication date and last-verified date.</p></div>
      </section>

      <section className="card">
        <h2>5. Escalation and privacy</h2>
        <ul className="check-list">
          <li>Use the escalation officer or grievance mechanism named on the local body's official portal or in its acknowledgement.</li>
          <li>Quote the complaint reference only in the official follow-up channel; keep a private copy of the acknowledgement.</li>
          <li>Do not assume a report is resolved until the responsible authority confirms the work.</li>
          <li>Do not publish phone numbers, identity documents, exact residential addresses or identifiable images of bystanders.</li>
          <li>Community observations are not official inspection records. Label citizen reports as unverified until the authority confirms them.</li>
        </ul>
      </section>
    </main>
  );
}
