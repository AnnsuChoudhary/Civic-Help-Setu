import { useMemo, useState } from 'react';
import {
  CONTRACT_STATUSES,
  FEE_TYPES,
  buildClarificationDraft,
  compareFeeNotice,
  contractStatus,
  filterContracts,
  sourceFreshness,
  summarizeContracts,
  validateContract,
} from './model.js';
import './parking-transparency.css';

const emptyContract = {
  municipality: '', region: '', location: '', operator: '', contractReference: '',
  startDate: '', endDate: '', sourceUrl: '', lastVerified: '', notes: '',
};

const statusLabel = {
  current: 'Current dates entered',
  expiring: 'Ending within 90 days',
  expired: 'Expired',
  undated: 'No end date',
  unverified: 'Needs verification',
};

function Metric({ label, value, tone = 'neutral' }) {
  return <div className={`pt-metric pt-${tone}`}><strong>{value}</strong><span>{label}</span></div>;
}

function SourceBadge({ source }) {
  const status = sourceFreshness(source);
  return <span className={`pt-source pt-source-${status}`}>{status.replace('-', ' ')}</span>;
}

export default function ParkingTransparencyExplorer() {
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState('');
  const [region, setRegion] = useState('');
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyContract);
  const [formErrors, setFormErrors] = useState([]);
  const [fee, setFee] = useState({ municipality: '', location: '', feeType: FEE_TYPES[0], publishedFee: '', displayedFee: '', contractReference: '', date: '', evidence: '' });
  const [draft, setDraft] = useState('');

  const filtered = useMemo(() => filterContracts(records, { query, region, status }), [records, query, region, status]);
  const summary = useMemo(() => summarizeContracts(records), [records]);
  const regions = useMemo(() => [...new Set(records.map((item) => item.region).filter(Boolean))].sort(), [records]);
  const comparison = useMemo(() => compareFeeNotice({ ...fee }), [fee]);

  function addContract(event) {
    event.preventDefault();
    const errors = validateContract(form);
    setFormErrors(errors);
    if (errors.length) return;
    const record = {
      ...form,
      id: `parking-${Date.now()}`,
      sourceState: form.sourceUrl ? 'unverified' : 'unavailable',
      createdAt: new Date().toISOString(),
    };
    setRecords((current) => [record, ...current]);
    setSelected(record.id);
    setForm(emptyContract);
    setShowForm(false);
    setFormErrors([]);
  }

  function makeDraft(event) {
    event.preventDefault();
    setDraft(buildClarificationDraft(fee));
  }

  function updateFee(key, value) {
    setFee((current) => ({ ...current, [key]: value }));
  }

  return (
    <main className="pt-page">
      <header className="pt-hero">
        <div className="pt-eyebrow">CIVIC TRANSPARENCY TOOL</div>
        <h1>Municipal parking contracts &amp; fee explorer</h1>
        <p>Organise publicly disclosed contract details, compare a fee notice with a published schedule, and prepare a factual request for clarification.</p>
        <div className="pt-notice" role="note">
          <strong>Important:</strong> This workspace does not certify a contract, decide whether a fee is lawful, or verify a municipal record. Entries you add stay in this browser session and are marked unverified until checked against the issuing authority.
        </div>
      </header>

      <section className="pt-metrics" aria-label="Contract record summary">
        <Metric label="Records in this session" value={summary.total} />
        <Metric label="Current dates entered" value={summary.current} tone="good" />
        <Metric label="Ending soon" value={summary.expiring} tone="warn" />
        <Metric label="Expired references" value={summary.expired} tone="danger" />
        <Metric label="Need verification" value={summary.undated + summary.unverified} />
      </section>

      <section className="pt-panel">
        <div className="pt-section-heading">
          <div><span className="pt-kicker">01 / CONTRACT REGISTER</span><h2>Disclosed contract records</h2></div>
          <button type="button" className="pt-primary" onClick={() => setShowForm((value) => !value)}>{showForm ? 'Close form' : 'Add a record'}</button>
        </div>
        {showForm && <form className="pt-form" onSubmit={addContract} noValidate>
          <p className="pt-muted">Enter details from a public tender, contract, council disclosure or official fee notice. Do not enter personal or payment-card information.</p>
          <div className="pt-grid">
            <label>Municipality / local body<input value={form.municipality} onChange={(e) => setForm({ ...form, municipality: e.target.value })} /></label>
            <label>State / region<input value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></label>
            <label>Parking location / zone<input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></label>
            <label>Operator name<input value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })} placeholder="Or enter Not disclosed" /></label>
            <label>Contract / tender reference<input value={form.contractReference} onChange={(e) => setForm({ ...form, contractReference: e.target.value })} /></label>
            <label>Official source URL<input type="url" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://" /></label>
            <label>Contract start date<input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></label>
            <label>Contract end date<input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></label>
            <label>Last checked date<input type="date" value={form.lastVerified} onChange={(e) => setForm({ ...form, lastVerified: e.target.value })} /></label>
            <label className="pt-wide">Notes<textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} rows="2" placeholder="Record document title, page number, fee schedule version, or what remains unclear." /></label>
          </div>
          {formErrors.length > 0 && <ul className="pt-errors" role="alert">{formErrors.map((error) => <li key={error}>{error}</li>)}</ul>}
          <button className="pt-primary" type="submit">Save session record</button>
        </form>}

        <div className="pt-filters">
          <label>Search records<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Municipality, zone, operator or tender reference" /></label>
          <label>Region<select value={region} onChange={(e) => setRegion(e.target.value)}><option value="">All regions</option>{regions.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label>Contract status<select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(statusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        </div>
        {filtered.length === 0 ? <div className="pt-empty"><strong>No contract records yet</strong><p>Add a public record above. This explorer deliberately does not invent municipal contracts, operators or fee amounts.</p></div> : (
          <div className="pt-record-list">{filtered.map((record) => {
            const recordStatus = contractStatus(record);
            return <article className="pt-record" key={record.id}>
              <div className="pt-record-main"><div className="pt-record-top"><span className={`pt-status pt-status-${recordStatus}`}>{statusLabel[recordStatus]}</span><span className="pt-muted">{record.region || 'Region not stated'}</span></div>
                <h3>{record.location}</h3><p>{record.municipality} · Operator: {record.operator}</p>
                <small>Reference: {record.contractReference} · Period: {record.startDate || 'Unknown'} to {record.endDate || 'No end date entered'}</small>
              </div>
              <button type="button" className="pt-secondary" onClick={() => setSelected(selected === record.id ? null : record.id)}>{selected === record.id ? 'Hide details' : 'View details'}</button>
              {selected === record.id && <div className="pt-record-detail"><p>{record.notes || 'No additional notes entered.'}</p><p>Source: {record.sourceUrl || 'No source URL recorded'}</p><p>Last checked: {record.lastVerified || 'Not recorded'} · <SourceBadge source={{ lastVerified: record.lastVerified, state: record.sourceState }} /></p></div>}
            </article>;
          })}</div>
        )}
      </section>

      <section className="pt-panel">
        <span className="pt-kicker">02 / FEE NOTICE REVIEW</span><h2>Compare two fee amounts</h2>
        <p className="pt-muted">Compare only like-for-like categories, vehicle classes, time bands and effective dates. A difference is a prompt to ask for clarification, not proof of overcharging.</p>
        <form className="pt-form" onSubmit={makeDraft}>
          <div className="pt-grid">
            <label>Municipality / authority<input value={fee.municipality} onChange={(e) => updateFee('municipality', e.target.value)} /></label>
            <label>Parking location<input value={fee.location} onChange={(e) => updateFee('location', e.target.value)} /></label>
            <label>Fee category<select value={fee.feeType} onChange={(e) => updateFee('feeType', e.target.value)}>{FEE_TYPES.map((type) => <option key={type}>{type}</option>)}</select></label>
            <label>Observation date<input type="date" value={fee.date} onChange={(e) => updateFee('date', e.target.value)} /></label>
            <label>Published fee (₹)<input inputMode="decimal" value={fee.publishedFee} onChange={(e) => updateFee('publishedFee', e.target.value)} placeholder="e.g. 20" /></label>
            <label>Displayed / collected fee (₹)<input inputMode="decimal" value={fee.displayedFee} onChange={(e) => updateFee('displayedFee', e.target.value)} placeholder="e.g. 30" /></label>
            <label>Contract reference<input value={fee.contractReference} onChange={(e) => updateFee('contractReference', e.target.value)} /></label>
            <label>Evidence available<input value={fee.evidence} onChange={(e) => updateFee('evidence', e.target.value)} placeholder="Dated sign, receipt, notice photo" /></label>
          </div>
          <div className={`pt-comparison pt-comparison-${comparison.result}`} aria-live="polite">
            <strong>{comparison.result === 'match' ? 'Amounts match' : comparison.result === 'difference' ? 'Fee difference entered' : 'Comparison incomplete'}</strong>
            <p>{comparison.message}</p>
            {comparison.difference !== null && <span>Difference: ₹{Math.abs(comparison.difference).toFixed(2)} {comparison.difference > 0 ? 'higher' : comparison.difference < 0 ? 'lower' : ''}</span>}
          </div>
          <button type="submit" className="pt-primary">Prepare clarification draft</button>
        </form>
        {draft && <div className="pt-draft"><div className="pt-section-heading"><h3>Draft request</h3><button type="button" className="pt-secondary" onClick={() => setDraft('')}>Clear draft</button></div><textarea value={draft} readOnly rows="17" aria-label="Clarification request draft" /><p className="pt-muted">Review and personalise this draft. Attach copies of records yourself; redact personal identifiers and payment details.</p></div>}
      </section>

      <section className="pt-panel pt-guidance">
        <span className="pt-kicker">03 / EVIDENCE &amp; ESCALATION</span><h2>What to check before disputing a charge</h2>
        <div className="pt-check-grid">
          <div><h3>Confirm the source</h3><ul><li>Municipal tender / contract and amendments</li><li>Fee schedule with order number and effective date</li><li>Operator name and contract period</li><li>Location, vehicle class and time band</li></ul></div>
          <div><h3>Preserve useful evidence</h3><ul><li>Dated photograph of the fee board, where lawful</li><li>Receipt or digital payment confirmation with sensitive details redacted</li><li>Exact location, date and time of observation</li><li>Earlier and revised notices, if both are available</li></ul></div>
          <div><h3>Route the request</h3><ul><li>Start with the municipal parking / transport department</li><li>Ask for the public contract and current fee order</li><li>Use the authority's official grievance channel</li><li>For records, check the applicable RTI process and exemptions</li></ul></div>
        </div>
        <p className="pt-notice">Do not confront parking staff or obstruct vehicles. If a vehicle is being towed or an immediate safety issue exists, use the locally published official assistance channel. This tool does not provide legal advice or emergency response.</p>
      </section>
      <footer className="pt-footer">Civic Help Setu · Independent information tool · Verify every record with the issuing local authority before relying on it.</footer>
    </main>
  );
}
