import { useState } from 'react';
import { addRecord, differences, hashDocument, kinds, previousVersion, seed, sourceBundle, validateRecord } from './trace';
import './contractTrace.css';

const fields = { amount: 'Amount (INR crore)', date: 'Event date', scope: 'Scope', contractor: 'Contractor' };

function download(bundle) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'public-project-source-bundle.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ContractTrace() {
  const [records, setRecords] = useState(seed);
  const [reviews, setReviews] = useState([]);
  const [project, setProject] = useState(seed[0].project);
  const [manifest, setManifest] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);
  const [message, setMessage] = useState('');
  const projects = [...new Set(records.map(r => r.project))];
  const selected = records.filter(r => r.project === project).sort((a, b) => a.date.localeCompare(b.date));

  async function ingest(event) {
    event.preventDefault();
    setMessage('');
    try {
      if (!manifest || !documentFile || manifest.size > 65536 || documentFile.size > 20 * 1024 * 1024) {
        throw new Error('Choose a JSON manifest up to 64 KB and a document up to 20 MB.');
      }
      const raw = JSON.parse(await manifest.text());
      const record = validateRecord(raw);
      if (!record) throw new Error('Invalid manifest. Check the required fields and official URL.');
      if (await hashDocument(documentFile) !== record.source.sha256) throw new Error('Document hash does not match the manifest.');
      const next = addRecord(records, record);
      setRecords(next);
      setProject(record.project);
      setMessage('Record added locally for human review. Source origin and relationship remain unverified.');
      setManifest(null);
      setDocumentFile(null);
      event.target.reset();
    } catch (error) {
      setMessage(error instanceof SyntaxError ? 'Invalid JSON manifest.' : error.message || 'Import failed.');
    }
  }

  function review(recordId, decision) {
    setReviews(old => [...old, { recordId, decision, reviewedAt: new Date().toISOString(), origin: 'local reviewer' }]);
    setMessage('Local review decision recorded.');
  }

  return <section className="contract-trace" aria-labelledby="trace-heading">
    <h2 id="trace-heading">Public project record timeline</h2>
    <p>Trace published records and compare versions. Differences may reflect legitimate amendments.
      Missing records are unavailable here and do not establish misconduct.</p>
    <label>Project
      <select value={project} onChange={e => setProject(e.target.value)}>
        {projects.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
    <p>Geographic context · {selected[0]?.state || 'Unknown'}. Only state-level locations are displayed.</p>
    <p>Record types available · {selected.map(r => r.kind.replace('_', ' ')).join(', ') || 'None'}</p>
    <p>Unavailable in this workspace · {kinds.filter(kind => !selected.some(r => r.kind === kind)).map(k => k.replace('_', ' ')).join(', ') || 'None'}</p>
    <ol>{selected.map(record => {
      const previous = previousVersion(selected, record);
      const changes = differences(previous, record);
      const decision = reviews.filter(r => r.recordId === record.id).at(-1)?.decision;
      return <li key={record.id}>
        <h3>{record.kind.replace('_', ' ')} · {record.date}</h3>
        <p>{record.origin === 'curated' ? 'Curated source record · project grouping inferred' : 'Inferred relationship · review required'}</p>
        <dl>{Object.entries(fields).map(([key, label]) => <div key={key}>
          <dt>{label}</dt><dd>{record[key] ?? 'Unavailable'}</dd>
        </div>)}</dl>
        <p><a href={record.source.url} rel="noreferrer">{record.source.authority} · {record.source.locator}</a></p>
        <p>Retrieved {record.source.retrieved} · SHA-256 <code>{record.source.sha256}</code></p>
        {previous && <section>
          <h4>Changes from previous version</h4>
          {changes.length ? <ul>{changes.map(change => <li key={change.field}>
            {fields[change.field]} · {change.before ?? 'Unavailable'} → {change.after ?? 'Unavailable'}
          </li>)}</ul> : <p>No tracked field changes.</p>}
        </section>}
        {record.origin === 'imported' && <div>
          <p>Review status · {decision || 'Pending local review'}</p>
          {decision === 'Relationship checked' && <p>Relationship checked by local reviewer. This is a local assessment.</p>}
          {['Source checked', 'Relationship checked', 'Needs clarification', 'Rejected'].map(value =>
            <button className="btn btn-secondary" key={value} onClick={() => review(record.id, value)}>{value}</button>)}
        </div>}
      </li>;
    })}</ol>
    <details>
      <summary>Import a public record for review</summary>
      <p>Provide a public government document and its JSON manifest. Files stay in this browser.
        Check the source and relationship manually. Use only public, non-sensitive information.</p>
      <form onSubmit={ingest}>
        <label>Record manifest (.json)<input type="file" accept=".json,application/json" required onChange={e => setManifest(e.target.files[0])} /></label>
        <label>Original public document<input type="file" required onChange={e => setDocumentFile(e.target.files[0])} /></label>
        <button className="btn btn-primary">Check hash and add locally</button>
      </form>
      <p>Manifest fields · id, series, project, kind, date, state, relationship, optional amount,
        currency (INR crore), scope and contractor. Source fields · url, authority, locator, sha256 and retrieved.</p>
    </details>
    <button className="btn btn-secondary" onClick={() => download(sourceBundle(selected, reviews))}>Export project source bundle</button>
    <p>Exports include public source references and local review decisions. Local reviews do not verify official relationships.</p>
    <p role="status">{message}</p>
  </section>;
}
