import { useState } from 'react';

const REPORT_TYPES = [
  ['broken-link', 'Broken official link'],
  ['outdated-step', 'Outdated application step'],
  ['unclear-language', 'Unclear wording'],
  ['jurisdiction', 'Possible jurisdiction mismatch'],
];
const hasSensitiveText = (value) => /(?:\b\d{10,12}\b|\b[A-Z]{5}\d{4}[A-Z]\b|[\w.+-]+@[\w.-]+\.[A-Za-z]{2,})/i.test(value);

/** Creates a local moderation draft; it does not silently publish user reports. */
export default function GuideCorrectionReportPanel({ serviceName = 'this guide' }) {
  const [type, setType] = useState('broken-link');
  const [url, setUrl] = useState('');
  const [details, setDetails] = useState('');
  const [drafts, setDrafts] = useState(() => {
    try { const value = JSON.parse(localStorage.getItem('civic-guide-correction-drafts') || '[]'); return Array.isArray(value) ? value : []; }
    catch { return []; }
  });
  const [message, setMessage] = useState('');

  const save = (event) => {
    event.preventDefault();
    setMessage('');
    if (hasSensitiveText(details)) { setMessage('Remove phone numbers, email addresses and identity numbers before saving.'); return; }
    let safeUrl = '';
    if (url.trim()) {
      try { const parsed = new URL(url); if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error(); safeUrl = parsed.href; }
      catch { setMessage('Enter a valid HTTP or HTTPS URL, or leave the URL blank.'); return; }
    }
    if (details.trim().length < 12) { setMessage('Add a short explanation of at least 12 characters.'); return; }
    const entry = { id: `guide-report-${Date.now()}`, type, url: safeUrl, details: details.trim().slice(0, 500), serviceName, status: 'local-draft', createdAt: new Date().toISOString() };
    const next = [entry, ...drafts];
    setDrafts(next);
    try { localStorage.setItem('civic-guide-correction-drafts', JSON.stringify(next)); }
    catch { setMessage('Draft is visible for this session but browser storage was unavailable.'); }
    setUrl(''); setDetails('');
    setMessage('Correction draft saved locally. It has not been sent to the site team.');
  };
  const remove = (id) => {
    const next = drafts.filter((item) => item.id !== id);
    setDrafts(next);
    try { localStorage.setItem('civic-guide-correction-drafts', JSON.stringify(next)); } catch { /* session state remains */ }
  };

  return (
    <section aria-labelledby="guide-correction-report-title" style={{ margin: '1.5rem 0', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '0.8rem' }}>
      <h2 id="guide-correction-report-title">Report a guide issue</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Report a broken link, unclear step or possible mismatch. Do not include personal details or upload identity documents. Reports remain local drafts until a supported submission channel is provided.</p>
      <form onSubmit={save} style={{ display: 'grid', gap: '0.65rem' }}>
        <label>Issue type<select value={type} onChange={(e) => setType(e.target.value)}>{REPORT_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label>Problem URL (optional)<input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." /></label>
        <label>What should be reviewed?<textarea value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} minLength={12} required rows={3} /></label>
        <button type="submit" className="btn btn-primary">Save correction draft</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
      <h3>Local drafts ({drafts.length})</h3>
      {drafts.map((item) => <article key={item.id} style={{ borderTop: '1px solid var(--border-light)', padding: '0.65rem 0' }}><strong>{REPORT_TYPES.find(([value]) => value === item.type)?.[1]}</strong><span> · {item.status}</span><p>{item.details}</p>{item.url && <a href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a>}<p><button type="button" onClick={() => remove(item.id)}>Delete draft</button></p></article>)}
    </section>
  );
}
