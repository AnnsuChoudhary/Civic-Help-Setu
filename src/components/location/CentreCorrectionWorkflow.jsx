import { useState } from 'react';

const CORRECTION_TYPES = ['Address', 'Opening hours', 'Contact details', 'Service category', 'Accessibility information'];
const STORAGE_KEY = 'nearby-centre-correction-drafts-v1';
const containsSensitiveData = (text) => /(?:\b\d{10,12}\b|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/.test(text);

/** Keeps a proposed correction as an unverified local draft for human review. */
export default function CentreCorrectionWorkflow({ officeName = '' }) {
  const [centre, setCentre] = useState(officeName);
  const [field, setField] = useState(CORRECTION_TYPES[0]);
  const [proposed, setProposed] = useState('');
  const [source, setSource] = useState('');
  const [reason, setReason] = useState('');
  const [drafts, setDrafts] = useState(() => {
    try { const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); return Array.isArray(saved) ? saved : []; }
    catch { return []; }
  });
  const [message, setMessage] = useState('');

  const saveDraft = (event) => {
    event.preventDefault();
    setMessage('');
    if (!centre.trim() || proposed.trim().length < 3 || reason.trim().length < 10) {
      setMessage('Enter the centre, proposed correction and a short explanation.'); return;
    }
    if (containsSensitiveData(`${proposed} ${reason}`)) {
      setMessage('Remove personal phone numbers, email addresses and identity numbers. Use the centre’s public contact details only.'); return;
    }
    let safeSource = '';
    try { const parsed = new URL(source); if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error(); safeSource = parsed.href; }
    catch { setMessage('Provide a valid public source URL to support the proposed correction.'); return; }
    const item = { id: `centre-correction-${Date.now()}`, centre: centre.trim().slice(0, 100), field, proposed: proposed.trim().slice(0, 240), source: safeSource, reason: reason.trim().slice(0, 400), status: 'unverified-user-report', createdAt: new Date().toISOString() };
    const next = [item, ...drafts]; setDrafts(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { setMessage('Saved for this session only; browser storage is unavailable.'); }
    setProposed(''); setSource(''); setReason('');
    setMessage('Correction draft saved. The public centre listing has not been changed or verified.');
  };
  const remove = (id) => {
    const next = drafts.filter((item) => item.id !== id); setDrafts(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* keep session state */ }
  };

  return (
    <section aria-labelledby="centre-correction-title" style={{ margin: '1.2rem 0', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '0.8rem' }}>
      <h2 id="centre-correction-title">Suggest a public centre information correction</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.84rem' }}>Proposals are unverified reports. Only an authorised reviewer can confirm and update a public listing.</p>
      <form onSubmit={saveDraft} style={{ display: 'grid', gap: '0.65rem' }}>
        <label>Centre name<input value={centre} onChange={(e) => setCentre(e.target.value)} maxLength={100} required /></label>
        <label>Information to correct<select value={field} onChange={(e) => setField(e.target.value)}>{CORRECTION_TYPES.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label>Proposed public information<input value={proposed} onChange={(e) => setProposed(e.target.value)} maxLength={240} required /></label>
        <label>Public source URL<input type="url" value={source} onChange={(e) => setSource(e.target.value)} required placeholder="Official centre or department page" /></label>
        <label>Why should this be reviewed?<textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={400} minLength={10} rows={3} required /></label>
        <button type="submit" className="btn btn-primary">Save correction proposal</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
      <h3>Unverified proposals ({drafts.length})</h3>
      {drafts.map((item) => <article key={item.id} style={{ padding: '0.7rem 0', borderTop: '1px solid var(--border-light)' }}><strong>{item.centre} · {item.field}</strong><p>{item.proposed}</p><a href={item.source} target="_blank" rel="noopener noreferrer">Review supporting source</a><p><small>Status: {item.status} · {new Date(item.createdAt).toLocaleDateString()}</small></p><button type="button" onClick={() => remove(item.id)}>Remove draft</button></article>)}
    </section>
  );
}
