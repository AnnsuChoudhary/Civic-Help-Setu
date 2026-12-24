import { useMemo, useState } from 'react';

const STORAGE_KEY = 'civic-guide-source-review-reminders-v1';
const DEFAULT_INTERVAL_DAYS = 90;
const safeDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};
const readReminders = () => {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((item) => item && typeof item.id === 'string') : [];
  } catch { return []; }
};

/** Local maintainer reminder list; it never fetches or certifies source URLs. */
export default function SourceReviewExpiryPanel() {
  const [items, setItems] = useState(readReminders);
  const [title, setTitle] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [lastChecked, setLastChecked] = useState(new Date().toISOString().slice(0, 10));
  const [reviewer, setReviewer] = useState('');
  const [message, setMessage] = useState('');

  const persist = (next) => {
    setItems(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); }
    catch { setMessage('Browser storage is unavailable; this reminder will not persist after closing the page.'); }
  };
  const enriched = useMemo(() => items.map((item) => {
    const checked = safeDate(item.lastChecked);
    const due = checked ? new Date(checked.getTime() + (item.intervalDays || DEFAULT_INTERVAL_DAYS) * 86400000) : null;
    const days = due ? Math.ceil((due.getTime() - Date.now()) / 86400000) : null;
    return { ...item, dueDate: due?.toISOString().slice(0, 10) || 'Unknown', days, status: days == null ? 'date-missing' : days < 0 ? 'overdue' : days <= 14 ? 'due-soon' : 'current' };
  }).sort((a, b) => (a.days ?? -99999) - (b.days ?? -99999)), [items]);

  const addReminder = (event) => {
    event.preventDefault();
    setMessage('');
    if (!title.trim() || !safeDate(lastChecked)) { setMessage('Enter a title and a valid last-checked date.'); return; }
    let parsed;
    try { parsed = new URL(sourceUrl); } catch { setMessage('Enter a complete source URL.'); return; }
    if (!['https:', 'http:'].includes(parsed.protocol)) { setMessage('Only HTTP or HTTPS source links are accepted.'); return; }
    persist([{ id: `source-${Date.now()}`, title: title.trim().slice(0, 100), sourceUrl: parsed.href, lastChecked, reviewer: reviewer.trim().slice(0, 60), intervalDays: DEFAULT_INTERVAL_DAYS, createdAt: new Date().toISOString() }, ...items]);
    setTitle(''); setSourceUrl(''); setReviewer(''); setMessage('Reminder saved locally. A person must still review the source.');
  };
  const remove = (id) => persist(items.filter((item) => item.id !== id));
  const markChecked = (item) => persist(items.map((current) => current.id === item.id ? { ...current, lastChecked: new Date().toISOString().slice(0, 10) } : current));

  return (
    <section aria-labelledby="source-review-reminder-title" style={{ margin: '1.25rem 0', padding: '1rem', border: '1px solid var(--border-main)', borderRadius: '0.85rem' }}>
      <h2 id="source-review-reminder-title">Guide source review and expiry reminders</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5 }}>
        Track a source URL, who last checked it and a 90-day reminder. This local queue does not test links or establish that a source is authoritative.
      </p>
      <form onSubmit={addReminder} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(190px,1fr))', gap: '0.65rem' }}>
        <label>Guide or source title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} required /></label>
        <label>Source URL<input type="url" value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} required placeholder="https://..." /></label>
        <label>Last checked<input type="date" value={lastChecked} onChange={(e) => setLastChecked(e.target.value)} required /></label>
        <label>Reviewer name or team<input value={reviewer} onChange={(e) => setReviewer(e.target.value)} maxLength={60} /></label>
        <button className="btn btn-primary" type="submit">Add review reminder</button>
      </form>
      {message && <p role="status" aria-live="polite">{message}</p>}
      <div style={{ display: 'grid', gap: '0.6rem', marginTop: '1rem' }}>
        {enriched.length === 0 ? <p>No source review reminders have been added.</p> : enriched.map((item) => (
          <article key={item.id} style={{ padding: '0.75rem', border: '1px solid var(--border-light)', borderRadius: '0.65rem' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '0.5rem' }}>
              <strong>{item.title}</strong><span>{item.status === 'overdue' ? 'Review overdue' : item.status === 'due-soon' ? 'Review due soon' : item.status === 'current' ? 'Within reminder interval' : 'Date needs review'}</span>
            </div>
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">{item.sourceUrl}</a>
            <p style={{ margin: '0.35rem 0', fontSize: '0.8rem' }}>Last checked: {item.lastChecked} · Next reminder: {item.dueDate} · Reviewer: {item.reviewer || 'Not recorded'}</p>
            <button type="button" onClick={() => markChecked(item)}>Record a new review date</button>{' '}
            <button type="button" onClick={() => remove(item.id)}>Remove reminder</button>
          </article>
        ))}
      </div>
    </section>
  );
}
