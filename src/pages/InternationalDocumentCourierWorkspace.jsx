import { useMemo, useState } from 'react';
import {
  DESTINATION_SOURCES,
  SERVICE_TYPES,
  DOCUMENT_CHECKLIST,
  INTERNATIONAL_COURIER_LAST_VERIFIED,
  getChecklistProgress,
  getDestinationSource,
  buildDocumentInventorySummary,
  getSourceFreshness,
  isSafeOfficialSourceUrl,
} from '../services/internationalDocumentCourierService';

const panelStyle = { border: '1px solid var(--color-border, #dbe3ec)', borderRadius: '0.85rem', padding: '1rem', background: 'var(--color-surface, #fff)' };
const fieldStyle = { width: '100%', maxWidth: '100%', padding: '0.65rem', borderRadius: '0.45rem', border: '1px solid var(--color-border, #cbd5e1)', background: 'var(--color-background, #fff)', color: 'inherit' };

export default function InternationalDocumentCourierWorkspace() {
  const [country, setCountry] = useState('United Kingdom');
  const [service, setService] = useState('embassy');
  const [completed, setCompleted] = useState([]);
  const [inventory, setInventory] = useState([{ title: '', pages: '1' }]);
  const [status, setStatus] = useState('idle');
  const [tracking, setTracking] = useState('');
  const [dispatchDate, setDispatchDate] = useState('');
  const source = getDestinationSource(country);
  const progress = useMemo(() => getChecklistProgress(DOCUMENT_CHECKLIST, completed), [completed]);
  const inventorySummary = useMemo(() => buildDocumentInventorySummary(inventory), [inventory]);
  const groups = [...new Set(DOCUMENT_CHECKLIST.map((item) => item.group))];

  const toggle = (id) => setCompleted((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  const updateInventory = (index, key, value) => setInventory((rows) => rows.map((row, i) => i === index ? { ...row, [key]: value } : row));

  return (
    <main className="page-container" style={{ maxWidth: 1050, margin: '0 auto', padding: '1.25rem', display: 'grid', gap: '1rem' }}>
      <header>
        <p style={{ color: 'var(--color-text-secondary, #64748b)', fontWeight: 600, marginBottom: '.35rem' }}>INTERNATIONAL DOCUMENTS</p>
        <h1 style={{ fontSize: 'clamp(1.55rem, 4vw, 2.1rem)', margin: '0 0 .5rem' }}>Document courier &amp; submission checklist</h1>
        <p style={{ color: 'var(--color-text-secondary, #64748b)', maxWidth: 760 }}>Prepare, send and track original documents for a foreign authority, university or mission. This guide helps organise evidence; it does not determine eligibility or replace the recipient’s instructions.</p>
      </header>

      <section style={panelStyle} aria-labelledby="journey-heading">
        <h2 id="journey-heading" style={{ marginTop: 0 }}>1. Choose your destination and service</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))', gap: '.8rem' }}>
          <label>Destination country
            <select value={country} onChange={(event) => setCountry(event.target.value)} style={fieldStyle}>
              {DESTINATION_SOURCES.map((item) => <option key={item.country} value={item.country}>{item.country}</option>)}
            </select>
          </label>
          <label>Submission type
            <select value={service} onChange={(event) => setService(event.target.value)} style={fieldStyle}>
              {SERVICE_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </label>
        </div>
        <p style={{ marginBottom: 0, color: 'var(--color-text-secondary, #64748b)' }}>The correct authority may depend on the document’s country of issue, destination, document type and receiving organisation—not destination alone.</p>
      </section>

      <section style={panelStyle} aria-labelledby="source-heading">
        <h2 id="source-heading" style={{ marginTop: 0 }}>2. Official destination starting point</h2>
        {source && isSafeOfficialSourceUrl(source.url) ? <>
          <p><strong>{source.authority}</strong></p>
          <p style={{ margin: '.35rem 0' }}>Jurisdiction: {source.jurisdiction}</p>
          <p>{source.note}</p>
          <p><a href={source.url} target="_blank" rel="noopener noreferrer">Open official source (opens in a new tab)</a></p>
          <p style={{ fontSize: '.85rem', color: 'var(--color-text-secondary, #64748b)' }}>Directory entry last reviewed: {INTERNATIONAL_COURIER_LAST_VERIFIED}. This is not a guarantee that the authority’s page or rules have not changed. Confirm the live page before dispatch.</p>
          {getSourceFreshness(INTERNATIONAL_COURIER_LAST_VERIFIED) !== 'recently-reviewed' && <p role="status">Please recheck this source before relying on it.</p>}
        </> : <p role="alert">The official source is unavailable. Search the destination government’s official website and verify the correct authority before sending originals.</p>}
        <p style={{ fontSize: '.9rem' }}>For embassy, consulate and university submissions, also use the recipient institution’s own official website for its address, appointment, packaging and return-mail rules. The directory above is a starting point, not a complete list of receiving authorities.</p>
      </section>

      <section style={panelStyle} aria-labelledby="checklist-heading">
        <h2 id="checklist-heading" style={{ marginTop: 0 }}>3. Your preparation checklist</h2>
        <div aria-live="polite" style={{ marginBottom: '.8rem' }}>
          <strong>{progress.done} of {progress.total} completed</strong>
          <div role="progressbar" aria-label="Checklist completion" aria-valuemin="0" aria-valuemax={progress.total} aria-valuenow={progress.done} style={{ height: 8, background: 'var(--color-border, #e2e8f0)', borderRadius: 10, marginTop: '.4rem' }}>
            <div style={{ width: `${progress.percent}%`, height: '100%', background: 'var(--color-primary, #2563eb)', borderRadius: 10 }} />
          </div>
        </div>
        {groups.map((group) => <fieldset key={group} style={{ border: 0, borderTop: '1px solid var(--color-border, #e2e8f0)', padding: '.75rem 0' }}>
          <legend style={{ fontWeight: 700, padding: '.35rem 0' }}>{group}</legend>
          {DOCUMENT_CHECKLIST.filter((item) => item.group === group).map((item) => <label key={item.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '.65rem', padding: '.55rem 0' }}>
            <input type="checkbox" checked={completed.includes(item.id)} onChange={() => toggle(item.id)} style={{ marginTop: '.25rem' }} />
            <span><strong>{item.label}</strong><span style={{ display: 'block', color: 'var(--color-text-secondary, #64748b)', fontSize: '.9rem' }}>{item.detail}</span></span>
          </label>)}
        </fieldset>)}
      </section>

      <section style={panelStyle} aria-labelledby="inventory-heading">
        <h2 id="inventory-heading" style={{ marginTop: 0 }}>4. Original-document inventory</h2>
        <p style={{ color: 'var(--color-text-secondary, #64748b)' }}>Enter generic document titles and page counts only. Do not enter names, document numbers, dates of birth, addresses or upload scans.</p>
        {inventory.map((row, index) => <div key={index} style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(5rem, .6fr) auto', gap: '.5rem', marginBottom: '.55rem', alignItems: 'end' }}>
          <label style={{ minWidth: 0 }}>Document title
            <input value={row.title} maxLength={80} onChange={(event) => updateInventory(index, 'title', event.target.value)} placeholder="e.g. Degree certificate" style={fieldStyle} />
          </label>
          <label>Pages
            <input type="number" min="1" max="500" value={row.pages} onChange={(event) => updateInventory(index, 'pages', event.target.value)} style={fieldStyle} />
          </label>
          <button type="button" onClick={() => setInventory((rows) => rows.filter((_, i) => i !== index))} disabled={inventory.length === 1} aria-label={`Remove document row ${index + 1}`}>Remove</button>
        </div>)}
        <button type="button" onClick={() => setInventory((rows) => [...rows, { title: '', pages: '1' }])}>Add document</button>
        <p role="status">{inventorySummary.length} valid inventory item(s) · {inventorySummary.reduce((sum, item) => sum + item.pages, 0)} total pages</p>
      </section>

      <section style={panelStyle} aria-labelledby="proof-heading">
        <h2 id="proof-heading" style={{ marginTop: 0 }}>5. Courier and delivery evidence</h2>
        <p>Keep these records in your own secure files. This page does not transmit or save tracking information.</p>
        <label style={{ display: 'block', marginBottom: '.7rem' }}>Courier tracking reference (optional; kept only in this page session)
          <input value={tracking} onChange={(event) => setTracking(event.target.value.slice(0, 80))} autoComplete="off" placeholder="Enter only if needed for your own checklist" style={fieldStyle} />
        </label>
        <label style={{ display: 'block', marginBottom: '.7rem' }}>Dispatch date
          <input type="date" value={dispatchDate} onChange={(event) => setDispatchDate(event.target.value)} style={fieldStyle} />
        </label>
        <button type="button" onClick={() => setStatus('ready')}>Mark evidence checklist reviewed</button>
        {status === 'ready' && <p role="status">Evidence reminder marked reviewed. Keep the original booking receipt, acceptance proof, tracking history and delivery confirmation securely.</p>}
        {tracking && <p style={{ fontSize: '.85rem', color: 'var(--color-text-secondary, #64748b)' }}>Tracking reference is visible only in this active page session. Clear it before leaving a shared device.</p>}
      </section>

      <section style={{ ...panelStyle, borderLeft: '4px solid var(--color-primary, #2563eb)' }}>
        <h2 style={{ marginTop: 0 }}>Important safeguards</h2>
        <ul>
          <li>Never send an original until the receiving authority confirms it is required and explains how it will be returned.</li>
          <li>Use a courier that explicitly accepts the document type and destination; review insurance, declared-value and claims exclusions.</li>
          <li>Never share passwords, full payment credentials or unnecessary identity numbers in this tool or in public issue comments.</li>
          <li>Delivery confirmation does not guarantee that the authority has accepted, processed or approved an application.</li>
          <li>This checklist is general information, not legal advice, a courier booking, an emergency service or a promise of eligibility or outcome.</li>
        </ul>
      </section>
    </main>
  );
}
