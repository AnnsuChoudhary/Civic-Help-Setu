import { useMemo, useState } from 'react';
import './EmergencyResponseDirectoryAuditWorkspace.css';

const SAMPLE = [
  { id: 'demo-01', service: 'District emergency control room', category: 'Control room', jurisdiction: 'Example district', owner: 'District disaster management authority', source: 'https://example.gov.in/control-room', verifiedAt: '2026-12-10', expiresAt: '2027-01-10', status: 'published' },
  { id: 'demo-02', service: 'Temporary relief shelter directory', category: 'Shelter', jurisdiction: 'Example district', owner: '', source: 'https://example.gov.in/shelters', verifiedAt: '2026-10-01', expiresAt: '2026-11-01', status: 'published' },
  { id: 'demo-03', service: 'Public emergency transport desk', category: 'Transport', jurisdiction: 'Example block', owner: 'District transport office', source: 'http://invalid.example/desk', verifiedAt: '', expiresAt: '', status: 'draft' },
  { id: 'demo-04', service: 'District emergency control room', category: 'Control room', jurisdiction: 'Example district', owner: 'District disaster management authority', source: 'https://example.gov.in/control-room', verifiedAt: '2026-12-10', expiresAt: '2027-01-10', status: 'published' }
];
const today = () => new Date().toISOString().slice(0, 10);
const validSource = (value) => { try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; } };

export function auditEmergencyDirectory(records, asOf = today()) {
  const seen = new Set();
  return records.map((record) => {
    const key = [record.service, record.jurisdiction, record.source].map((value) => String(value || '').trim().toLowerCase()).join('|');
    const duplicate = seen.has(key);
    seen.add(key);
    const findings = [];
    if (!record.owner?.trim()) findings.push('Missing source owner');
    if (!validSource(record.source)) findings.push('Source URL is not a verified HTTPS address');
    if (!record.verifiedAt || Number.isNaN(Date.parse(record.verifiedAt))) findings.push('Missing or invalid verification date');
    else if (record.verifiedAt > asOf) findings.push('Verification date is in the future');
    if (!record.expiresAt || Number.isNaN(Date.parse(record.expiresAt))) findings.push('Missing or invalid review expiry');
    else if (record.expiresAt < asOf) findings.push('Review period has expired');
    if (duplicate) findings.push('Possible duplicate record');
    return { ...record, findings, quality: findings.length ? 'needs-review' : 'reviewed' };
  });
}

function exportCsv(records) {
  const keys = ['id', 'service', 'category', 'jurisdiction', 'owner', 'source', 'verifiedAt', 'expiresAt', 'status', 'quality', 'findings'];
  const cell = (value) => { const text = String(value ?? '').replace(/[\r\n]+/g, ' ').replace(/"/g, '""'); return '"' + (/^[=+@\-]/.test(text) ? "'" + text : text) + '"'; };
  const csv = [keys.join(','), ...records.map((record) => keys.map((key) => cell(Array.isArray(record[key]) ? record[key].join('; ') : record[key])).join(','))].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'emergency-directory-audit.csv'; anchor.click(); URL.revokeObjectURL(url);
}

export default function EmergencyResponseDirectoryAuditWorkspace() {
  const [records, setRecords] = useState(SAMPLE);
  const [query, setQuery] = useState('');
  const [quality, setQuality] = useState('all');
  const [category, setCategory] = useState('all');
  const [activity, setActivity] = useState([]);
  const audited = useMemo(() => auditEmergencyDirectory(records), [records]);
  const categories = [...new Set(records.map((record) => record.category))];
  const visible = audited.filter((record) => [record.service, record.category, record.jurisdiction, record.owner].join(' ').toLowerCase().includes(query.toLowerCase()) && (quality === 'all' || record.quality === quality) && (category === 'all' || record.category === category));
  const findings = audited.reduce((count, record) => count + record.findings.length, 0);
  function markReviewed(record) {
    setActivity((current) => [{ id: current.length + 1, record: record.id, at: new Date().toLocaleString(), action: 'Local review marker added; independent source confirmation remains required.' }, ...current]);
  }
  return <main className="erda-shell">
    <header className="erda-header"><p className="erda-kicker">Emergency response · data governance</p><h2>Service directory data quality audit</h2><p>Review source ownership, verification freshness, expiry, URL hygiene and duplicate records before emergency service information is published.</p>
      <aside className="erda-warning" role="note"><strong>Demonstration only.</strong> All bundled records are synthetic fixtures, not real contacts or service availability. This front-end preview is not connected to an authority database and does not enforce server-side roles or retain an official audit log.</aside>
    </header>
    <section className="erda-metrics" aria-label="Audit summary"><article><span>Records</span><strong>{audited.length}</strong></article><article><span>Needs review</span><strong>{audited.filter((r) => r.quality === 'needs-review').length}</strong></article><article><span>Quality findings</span><strong>{findings}</strong></article><article><span>Clean sample records</span><strong>{audited.length - audited.filter((r) => r.quality === 'needs-review').length}</strong></article></section>
    <section className="erda-panel"><div className="erda-panel-title"><div><h3>Directory records</h3><p>Search, filter and inspect the sample quality findings.</p></div><button type="button" onClick={() => exportCsv(visible)}>Export CSV</button></div>
      <div className="erda-filters"><label>Search<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Service, source owner or area" /></label><label>Quality<select value={quality} onChange={(e) => setQuality(e.target.value)}><option value="all">All records</option><option value="needs-review">Needs review</option><option value="reviewed">No findings</option></select></label><label>Category<select value={category} onChange={(e) => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label></div>
      {visible.length === 0 ? <p className="erda-empty" role="status">No records match the selected filters.</p> : <div className="erda-grid">{visible.map((record) => <article className="erda-record" key={record.id}><div className="erda-record-head"><div><span>{record.category}</span><h4>{record.service}</h4><small>{record.jurisdiction} · {record.id}</small></div><b className={record.findings.length ? 'erda-pill erda-pill-warn' : 'erda-pill'}>{record.findings.length ? 'Needs review' : 'No findings'}</b></div>
        <dl><div><dt>Source owner</dt><dd>{record.owner || 'Not recorded'}</dd></div><div><dt>Source URL</dt><dd>{record.source}</dd></div><div><dt>Last verified</dt><dd>{record.verifiedAt || 'Not recorded'}</dd></div><div><dt>Review expiry</dt><dd>{record.expiresAt || 'Not recorded'}</dd></div></dl>
        {record.findings.length > 0 && <ul className="erda-findings">{record.findings.map((item) => <li key={item}>{item}</li>)}</ul>}
        <button className="erda-secondary" type="button" onClick={() => markReviewed(record)}>Add local review activity</button></article>)}</div>}
    </section>
    <section className="erda-panel"><h3>Review activity preview</h3><p>These actions are held in page memory only. Production audit history needs authenticated roles, server-side authorization, durable storage and tamper-evident events.</p>{activity.length ? <ol className="erda-activity">{activity.map((event) => <li key={event.id}><strong>{event.record}</strong> — {event.action}<time>{event.at}</time></li>)}</ol> : <p className="erda-empty">No local review activity yet.</p>}</section>
  </main>;
}
