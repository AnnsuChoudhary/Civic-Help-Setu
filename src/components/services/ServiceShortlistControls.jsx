import { useEffect, useState } from 'react';
import { BookmarkPlus, BookmarkCheck, Trash2, ShieldCheck } from 'lucide-react';
import {
  addServiceToShortlist,
  readServiceShortlist,
  removeShortlistService,
  updateShortlistNote,
  writeServiceShortlist,
} from '../../services/savedServiceShortlist';

export default function ServiceShortlistControls({ service }) {
  const [entries, setEntries] = useState(() => readServiceShortlist());
  const [notice, setNotice] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    const saved = entries.find((entry) => entry.id === service?.id);
    setNote(saved?.note || '');
  }, [entries, service?.id]);

  if (!service?.id || !service?.name) return null;

  const isSaved = entries.some((entry) => entry.id === service.id);
  const persist = (next) => {
    const result = writeServiceShortlist(next);
    if (!result.success) {
      setNotice('Browser storage is unavailable. This shortlist change was not saved.');
      return false;
    }
    setEntries(result.entries);
    setNotice('Shortlist updated on this device.');
    return true;
  };

  const toggleService = () => {
    if (isSaved) {
      persist(removeShortlistService(entries, service.id));
      return;
    }
    const result = addServiceToShortlist(entries, service);
    if (!result.success) {
      setNotice(result.reason === 'limit-reached'
        ? 'The shortlist is full. Remove a service before adding another.'
        : 'This service could not be added.');
      return;
    }
    persist(result.entries);
  };

  const saveNote = (value) => {
    setNote(value);
    const result = updateShortlistNote(entries, service.id, value);
    if (!result.success) {
      setNotice('Notes cannot contain phone numbers, email addresses or government ID numbers.');
      return;
    }
    if (isSaved) persist(result.entries);
  };

  return (
    <section
      aria-labelledby="service-shortlist-heading"
      style={{
        marginTop: '1rem',
        padding: '1rem',
        border: '1px solid var(--border-main)',
        borderRadius: '0.75rem',
        background: 'var(--bg-surface)',
        display: 'grid',
        gap: '0.75rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <BookmarkCheck size={18} aria-hidden="true" />
        <h3 id="service-shortlist-heading" style={{ margin: 0, fontSize: '1rem' }}>My service shortlist</h3>
      </div>
      <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
        Keep up to 12 services together while you compare requirements. Notes are private to this browser and are not sent to the government or the site.
      </p>
      <button type="button" className="btn btn-secondary" onClick={toggleService} aria-pressed={isSaved}>
        {isSaved ? <BookmarkCheck size={16} aria-hidden="true" /> : <BookmarkPlus size={16} aria-hidden="true" />}
        {isSaved ? 'Remove from shortlist' : 'Add to shortlist'}
      </button>
      {isSaved && (
        <label style={{ display: 'grid', gap: '0.35rem', fontSize: '0.875rem', fontWeight: 600 }}>
          Comparison note for this service
          <textarea
            value={note}
            maxLength={240}
            rows={3}
            onChange={(event) => saveNote(event.target.value)}
            placeholder="Example: Check the current fee on the official portal."
            aria-describedby="shortlist-note-help"
            style={{ width: '100%', resize: 'vertical', padding: '0.65rem', border: '1px solid var(--border-main)', borderRadius: '0.5rem' }}
          />
          <span id="shortlist-note-help" style={{ color: 'var(--text-secondary)', fontWeight: 400 }}>
            {note.length}/240 characters. Avoid entering personal or application details.
          </span>
        </label>
      )}
      {entries.length > 0 && (
        <div>
          <p style={{ margin: '0 0 0.4rem', fontSize: '0.85rem', fontWeight: 700 }}>Saved services ({entries.length}/12)</p>
          <ul style={{ margin: 0, paddingLeft: '1.25rem' }}>
            {entries.map((entry) => (
              <li key={entry.id} style={{ marginBottom: '0.25rem' }}>
                <a href={`/services/${encodeURIComponent(entry.id)}`}>{entry.name}</a>
                {entry.note ? <span> — {entry.note}</span> : null}
                <button
                  type="button"
                  onClick={() => persist(removeShortlistService(entries, entry.id))}
                  aria-label={`Remove ${entry.name} from shortlist`}
                  style={{ marginLeft: '0.5rem', border: 0, background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}
                >
                  <Trash2 size={13} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'flex-start', color: 'var(--text-secondary)', fontSize: '0.78rem' }}>
        <ShieldCheck size={15} aria-hidden="true" />
        <span>Stored only in local browser storage. Clearing browser data removes this list; it does not sync across devices.</span>
      </div>
      <p role="status" aria-live="polite" style={{ margin: 0, fontSize: '0.82rem' }}>{notice}</p>
    </section>
  );
}
