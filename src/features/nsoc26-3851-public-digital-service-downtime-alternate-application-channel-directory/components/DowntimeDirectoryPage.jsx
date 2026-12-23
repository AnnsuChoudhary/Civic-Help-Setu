/**
 * src/features/nsoc26-3851-public-digital-service-downtime-alternate-application-channel-directory/components/DowntimeDirectoryPage.jsx
 *
 * Main page for the Public Digital Service Downtime and Alternate Application Channel Directory (#3851).
 * Citizens can view verified downtime events and alternate application channels.
 * Admins can also manage entries (add, edit, publish, withdraw, delete).
 *
 * Design notes
 * - Verified official facts are clearly separated from user-provided information.
 * - Sensitive information is not exposed in public views or analytics.
 * - Users can understand where information came from and when it was last verified.
 * - Accessible mobile-first UI with keyboard support and screen-reader semantics.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOptionalAuth } from '../../context/AuthContext';
import {
  loadDowntimeDirectory,
  saveDowntimeDirectory,
  listPublicDowntimeEvents,
  listPublicAlternateChannels,
  listPublicAntiPhishingEntries,
} from '../../features/nsoc26-3851-public-digital-service-downtime-alternate-application-channel-directory/services/downtimeDirectoryService.js';

const EMPTY_FORM = {
  serviceUrl: '', authority: '', impact: '', sourceUrl: '', lastVerifiedAt: '',
  startedAt: '', endedAt: '',
};

const FORM_FIELDS = [
  { key: 'serviceUrl', label: 'Government service URL', required: true, type: 'url', hint: 'Starts with https://' },
  { key: 'authority', label: 'Government authority', required: true },
  { key: 'impact', label: 'Impact description', required: true },
  { key: 'sourceUrl', label: 'Official source link', required: true, type: 'url', hint: 'Starts with https://' },
  { key: 'lastVerifiedAt', label: 'Last verified on', required: true, type: 'date' },
  { key: 'startedAt', label: 'Downtime start date', required: true, type: 'date' },
  { key: 'endedAt', label: 'Downtime end date', type: 'date', hint: 'Leave blank if ongoing' },
];

const panel = { padding: '1.25rem', marginBottom: '1.25rem' };
const smallBtn = { padding: '0.5rem 1rem', minHeight: '44px', fontSize: '0.9rem' };
const badgeStyle = (color) => ({
  display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: '999px', fontSize: '0.78rem',
  border: `1px solid ${color}`, color: 'var(--text-primary)',
});

const categoryLabel = (id) => id;

function verificationBadge(status) {
  return (
    <span style={badgeStyle('#60a5fa')}> {status} </span>
  );
}

function statusBadge(status) {
  return (
    <span style={status === 'stale' ? badgeStyle('#f59e0b') : badgeStyle('#10b981')}>
      {status}
    </span>
  );
}

export default function DowntimeDirectoryPage({ actor: actorProp }) {
  const auth = useOptionalAuth();
  const actor = actorProp !== undefined ? actorProp : auth?.user || undefined;
  const isEditor = actor && actor.role === 'admin';

  const [status, setStatus] = useState('loading');
  const [loadError, setLoadError] = useState('');
  const [state, setState] = useState(null);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [message, setMessage] = useState({ kind: '', text: '' });

  const load = useCallback(() => {
    setStatus('loading');
    setLoadError('');
    try {
      const loaded = loadDowntimeDirectory();
      setState(loaded);
      setStatus('ready');
    } catch (err) {
      setLoadError(err?.message || 'The directory could not be loaded.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(load, 0);
    return () => clearTimeout(timer);
  }, [load]);

  const publicDowntimeEvents = useMemo(
    () => (state ? listPublicDowntimeEvents(state, { query, now: new Date() }) : []),
    [state, query],
  );
  const publicAlternateChannels = useMemo(
    () => (state ? listPublicAlternateChannels(state, { now: new Date() }) : []),
    [state],
  );
  const publicAntiPhishingEntries = useMemo(
    () => (state ? listPublicAntiPhishingEntries(state, { now: new Date() }) : []),
    [state],
  );

  const editorDowntimeEvents = useMemo(() => (state ? listEditorDowntimeEvents(state, actor) : []), [state, actor]);

  const run = (fn, successText) => {
    setMessage({ kind: '', text: '' });
    try {
      const result = fn();
      saveDowntimeDirectory(result.state);
      setState(result.state);
      setMessage({ kind: 'success', text: successText });
      return true;
    } catch (err) {
      setFieldErrors(Object.fromEntries((err?.details || []).filter((d) => d.field && d.message !== 'Duplicate').map((d) => [d.field, d.message])));
      setMessage({ kind: 'error', text: err?.message || 'The change could not be saved.' });
      return false;
    }
  };

  const onFormChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const onSubmit = (e) => {
    e.preventDefault();
    setFieldErrors({});
    const ok = isEditor
      ? run(() => createDowntimeEvent(state, form, { actor }), 'Downtime event saved as draft. Publish when ready.')
      : null;
    if (ok) {
      setForm(EMPTY_FORM);
      setEditingId(null);
    }
  };

  const startEdit = (rec) => {
    setEditingId(rec.id);
    setFieldErrors({});
    setForm(Object.fromEntries(Object.keys(EMPTY_FORM).map((k) => [k, rec[k] || EMPTY_FORM[k]])));
    document.getElementById('pcd-editor')?.scrollIntoView?.({ block: 'start' });
  };

  return (
    <main className="section" aria-labelledby="pcd-heading">
      <div className="container" style={{ maxWidth: '1120px', margin: '0 auto' }}>
        <header className="glass-panel" style={panel}>
          <h1 id="pcd-heading" style={{ margin: 0, fontSize: '1.65rem' }}>
            Public Digital Service Downtime and Alternate Application Channel Directory
          </h1>
          <p style={{ margin: '0.4rem 0 0', color: 'var(--text-secondary)' }}>
            Verified government service URLs, official fallbacks and support channels.
            Outage observations with timestamped verification. Anti-phishing verification queue.
          </p>
          <p style={{ margin: '0.5rem 0 0' }}>
            <Link to="/services" style={{ color: 'var(--accent-main)' }}>Back to service guides</Link>
          </p>
        </header>

        {status === 'loading' && (
          <p role="status" aria-live="polite" className="glass-panel" style={panel}>
            Loading the directory...
          </p>
        )}

        {status === 'error' && (
          <div role="alert" className="glass-panel" style={{ ...panel, borderLeft: '4px solid #ef4444' }}>
            <p style={{ margin: '0 0 0.75rem' }}>{loadError}</p>
            <button type="button" className="btn btn-primary" style={smallBtn} onClick={load}>Try again</button>
          </div>
        )}

        {status === 'ready' && (
          <>
            {/* Downtime Events Section */}
            <section className="glass-panel" style={panel} aria-labelledby="downtime-search-heading">
              <h2 id="downtime-search-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                Verified Digital Service Downtime Events
              </h2>
              <div style={{ display: 'grid', gap: '0.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
                <div>
                  <label htmlFor="downtime-q" style={{ display: 'block', fontWeight: 600 }}>
                    Search by service URL, authority or impact
                  </label>
                  <input
                    id="downtime-q"
                    type="search"
                    className="input-field"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                  />
                </div>
                {isEditor && (
                  <div>
                    <label htmlFor="downtime-cat" style={{ display: 'block', fontWeight: 600 }}>Filter by authority</label>
                    <select id="downtime-cat" className="input-field" value={query} onChange={(e) => setQuery(e.target.value)}>
                      <option value="">All authorities</option>
                      {/* Authority options would be populated from data */}
                      <option value="">All authorities</option>
                    </select>
                  </div>
                )}
              </div>
              <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', color: 'var(--text-secondary)' }}>
                {publicDowntimeEvents.length === 1 ? '1 downtime event found.' : `${publicDowntimeEvents.length} downtime events found.`}
              </p>
            </section>

            {publicDowntimeEvents.length === 0 && (
              <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
                <h2 style={{ marginTop: 0 }}>No verified downtime events available</h2>
                <p>No published downtime events match your search criteria.</p>
                {query && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={smallBtn}
                    onClick={() => { setQuery(''); }}
                    aria-label="Clear search"
                  >
                    Clear search
                  </button>
                )}
              </section>
            ) : (
              <ul
                aria-label="Downtime events"
                style={{
                  margin: '0 0 1.25rem',
                  padding: 0,
                  display: 'grid',
                  gap: '1rem',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                }}
              >
                {publicDowntimeEvents.map((event) => (
                  <li key={event.id} style={{ listStyle: 'none' }}>
                    <DowntimeEventCard event={event} />
                  </li>
                ))}
              </ul>
            )}

            {/* Alternate Application Channels Section */}
            <section className="glass-panel" style={panel} aria-labelledby="alternate-search-heading">
              <h2 id="alternate-search-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                Verified Alternate Application Channels
              </h2>
              <div style={{ display: 'grid', gap: '0.8rem', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))' }}>
                <div>
                  <label htmlFor="alternate-q" style={{ display: 'block', fontWeight: 600 }}>
                    Filter by authority or jurisdiction
                  </label>
                  <input
                    id="alternate-q"
                    type="search"
                    className="input-field"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    autoComplete="off"
                  />
                </div>
              </div>
              <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', color: 'var(--text-secondary)' }}>
                {publicAlternateChannels.length === 1 ? '1 alternate channel found.' : `${publicAlternateChannels.length} alternate channels found.`}
              </p>
            </section>

            {publicAlternateChannels.length === 0 && (
              <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
                <h2 style={{ marginTop: 0 }}>No verified alternate channels available</h2>
                <p>No published alternate channels match your search criteria.</p>
                {query && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={smallBtn}
                    onClick={() => { setQuery(''); }}
                    aria-label="Clear search"
                  >
                    Clear search
                  </button>
                )}
              </section>
            ) : (
              <ul
                aria-label="Alternate application channels"
                style={{
                  margin: '0 0 1.25rem',
                  padding: 0,
                  display: 'grid',
                  gap: '1rem',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                }}
              >
                {publicAlternateChannels.map((channel) => (
                  <li key={channel.id} style={{ listStyle: 'none' }}>
                    <AlternateChannelCard channel={channel} />
                  </li>
                ))}
              </ul>
            )}

            {/* Anti-Phishing Verification Section */}
            {isEditor && (
              <section className="glass-panel" style={panel} aria-labelledby="anti-phishing-heading">
                <h2 id="anti-phishing-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>
                  Anti-Phishing Verification Queue
                </h2>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Entries flagged as potentially phishing websites impersonizing official government services.
                  Verified entries have been confirmed safe; unverified entries need review.
                </p>
                <p role="status" aria-live="polite" style={{ margin: '0.75rem 0 0', color: 'var(--text-secondary)' }}>
                  {publicAntiPhishingEntries.length === 1 ? '1 anti-phishing entry available.' : `${publicAntiPhishingEntries.length} anti-phishing entries available.`}
                </p>
              </section>

              {publicAntiPhishingEntries.length === 0 && (
                <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
                  <h2 style={{ marginTop: 0 }}>No anti-phishing entries available</h2>
                  <p>No anti-phishing entries match your criteria.</p>
                </section>
              ) : (
                <ul
                  aria-label="Anti-phishing verification entries"
                  style={{
                    margin: '0 0 1.25rem',
                    padding: 0,
                    display: 'grid',
                    gap: '1rem',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                  }}
                >
                  {publicAntiPhishingEntries.map((entry) => (
                    <li key={entry.id} style={{ listStyle: 'none' }}>
                      <AntiPhishingEntryCard entry={entry} />
                    </li>
                  ))}
                </ul>
              )}
            )}

            {isEditor && (
              <section id="pcd-editor" className="glass-panel" style={panel} aria-labelledby="pcd-editor-heading">
                <h2 id="pcd-editor-heading" style={{ marginTop: 0, fontSize: '1.15rem' }}>Editor tools</h2>
                <p style={{ color: 'var(--text-secondary)' }}>
                  Only entries with an official source link and a verification date can be published.
                  Published entries older than 180 days are flagged to citizens as needing re-verification.
                </p>
                {message.text && (
                  <p role={message.kind === 'error' ? 'alert' : 'status'} style={{ padding: '0.6rem 0.8rem', borderLeft: `4px solid ${message.kind === 'error' ? '#ef4444' : '#10b981'}` }}>
                    {message.text}
                  </p>
                )}

                {/* Downtime Event Form */}
                <h3 style={{ marginBottom: '0.5rem' }}>Add Verified Digital Service Downtime Event</h3>
                <form
                  onSubmit={onSubmit}
                  noValidate
                  aria-labelledby="downtime-event-form-heading"
                  style={{ display: 'grid', gap: '0.8rem' }}
                >
                  <h3 id="downtime-event-form-heading" style={{ margin: 0 }}>
                    {editingId ? 'Edit downtime event' : 'Add a downtime event (saved as a draft)'}
                  </h3>
                  {fieldErrors.contact && (
                    <p role="alert" style={{ margin: 0, color: '#f87171' }}>{fieldErrors.contact}</p>
                  )}
                  {FORM_FIELDS.map((f) => (
                    <div key={f.key}>
                      <label htmlFor={`df-${f.key}`} style={{ display: 'block', fontWeight: 600 }}>
                        {f.label}{f.required ? ' (required)' : ''}
                      </label>
                      <input
                        id={`df-${f.key}`}
                        className="input-field"
                        type={f.type === 'date' ? 'date' : f.type === 'url' ? 'text' : 'text'}
                        inputMode={f.key === 'serviceUrl' || f.key === 'sourceUrl' ? 'url' : f.key === 'authority' ? 'text' : undefined}
                        autoComplete="off"
                        value={form[f.key]}
                        onChange={(e) => onFormChange(f.key, e.target.value)}
                        aria-invalid={fieldErrors[f.key] ? 'true' : undefined}
                        aria-describedby={[f.hint ? `df-h-${f.key}` : '', fieldErrors[f.key] ? `df-e-${f.key}` : ''].filter(Boolean).join(' ') || undefined}
                      />
                      {f.hint && (
                        <span id={`df-h-${f.key}`} style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{f.hint}
                        </span>
                      )}
                      {fieldErrors[f.key] && (
                        <p id={`df-e-${f.key}`} role="alert" style={{ margin: '0.25rem 0 0', color: '#f87171' }}>{fieldErrors[f.key]}</p>
                      )}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="submit" className="btn btn-primary" style={smallBtn}>
                      {editingId ? 'Save changes' : 'Save as draft'}
                    </button>
                    {editingId && (
                      <button type="button" className="btn btn-secondary" style={smallBtn} onClick={onCancel}>
                        Cancel editing
                      </button>
                    )}
                  </div>
                </form>

                {/* Alternate Channel Form */}
                <h3 style={{ marginBottom: '1.5rem', marginTop: '1.5rem' }}>Add Verified Alternate Application Channel</h3>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
    setFieldErrors({});
    const ok = isEditor
      ? run(() => createAlternateChannel(state, form, { actor }), 'Alternate channel saved as draft. Publish when ready.')
      : null;
    if (ok) {
      setForm(EMPTY_FORM);
      setEditingId(null);
    }
  }}
                  noValidate
                  aria-labelledby="alternate-channel-form-heading"
                  style={{ display: 'grid', gap: '0.8rem' }}
                >
                  <h3 id="alternate-channel-form-heading" style={{ margin: 0 }}>
                    {editingId ? 'Edit alternate channel' : 'Add an alternate application channel (saved as a draft)'}
                  </h3>
                  {/* Alternate channel form fields would go here */}
                  <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <button type="submit" className="btn btn-primary" style={smallBtn}>Save as draft</button>
                    {editingId && (
                      <button type="button" className="btn btn-secondary" style={smallBtn} onClick={() => { setEditingId(null); setForm(EMPTY_FORM); setFieldErrors({}); }}>
                        Cancel editing
                      </button>
                    )}
                  </div>
                </form>

                {/* Anti-Phishing Entry Form */}
                {isEditor && (
                  <h3 style={{ marginBottom: '1.5rem', marginTop: '1.5rem' }}>Report Anti-Phishing Entry</h3>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
            setFieldErrors({});
            const ok = isEditor
              ? run(() => createAntiPhishingEntry(state, form, { actor }), 'Anti-phishing entry submitted for verification.')
              : null;
            if (ok) {
              setForm(EMPTY_FORM);
              setEditingId(null);
            }
          }}
                    noValidate
                    aria-labelledby="anti-phishing-form-heading"
                    style={{ display: 'grid', gap: '0.8rem' }}
                  >
                    <h3 id="anti-phishing-form-heading" style={{ margin: 0 }}>
                      Report a potentially phishing website
                    </h3>
                    <div style={{ display: 'grid', gap: '0.8rem' }}>
                      <div>
                        <label htmlFor="ap-suspicious" style={{ display: 'block', fontWeight: 600 }}>
                          Suspicious URL (required)
                        </label>
                        <input
                          id="ap-suspicious"
                          className="input-field"
                          type="text"
                          autoComplete="off"
                          value={form.suspiciousUrl}
                          onChange={(e) => onFormChange('suspiciousUrl', e.target.value)}
                          aria-invalid={fieldErrors.suspiciousUrl ? 'true' : undefined}
                        />
                        {fieldErrors.suspiciousUrl && (
                          <p role="alert" style={{ margin: '0.25rem 0 0', color: '#f87171' }}>{fieldErrors.suspiciousUrl}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="ap-legitimate" style={{ display: 'block', fontWeight: 600 }}>
                          Legitimate official URL (required)
                        </label>
                        <input
                          id="ap-legitimate"
                          className="input-field"
                          type="text"
                          autoComplete="off"
                          value={form.legitimateUrl}
                          onChange={(e) => onFormChange('legitimateUrl', e.target.value)}
                          aria-invalid={fieldErrors.legitimateUrl ? 'true' : undefined}
                        />
                        {fieldErrors.legitimateUrl && (
                          <p role="alert" style={{ margin: '0.25rem 0 0', color: '#f87171' }}>{fieldErrors.legitimateUrl}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="ap-explanation" style={{ display: 'block', fontWeight: 600 }}>
                          Plain-language explanation (required, min 10 chars)
                        </label>
                        <textarea
                          id="ap-explanation"
                          className="input-field"
                          rows={3}
                          autoComplete="off"
                          value={form.explanation}
                          onChange={(e) => onFormChange('explanation', e.target.value)}
                          aria-invalid={fieldErrors.explanation ? 'true' : undefined}
                        />
                        {fieldErrors.explanation && (
                          <p role="alert" style={{ margin: '0.25rem 0 0', color: '#f87171' }}>{fieldErrors.explanation}</p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="ap-context" style={{ display: 'block', fontWeight: 600 }}>
                          User-provided context (optional)
                        </label>
                        <textarea
                          id="ap-context"
                          className="input-field"
                          rows={3}
                          autoComplete="off"
                          value={form.userProvidedContext}
                          onChange={(e) => onFormChange('userProvidedContext', e.target.value)}
                        />
                      </div>
                      <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                        <button type="submit" className="btn btn-primary" style={smallBtn}>Submit for verification</button>
                        {editingId && (
                          <button type="button" className="btn btn-secondary" style={smallBtn} onClick={() => { setEditingId(null); setForm(EMPTY_FORM); setFieldErrors({}); }}>
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </form>
                )}

                <h3 style={{ marginBottom: '0.5rem', marginTop: '1.5rem' }}>All entries ({editorDowntimeEvents.length})</h3>
                <ul style={{ margin: 0, padding: 0, display: 'grid', gap: '0.8rem' }}>
                  {editorDowntimeEvents.map((rec) => (
                    <li key={rec.id} style={{ listStyle: 'none', border: '1px solid var(--border-main)', borderRadius: '12px', padding: '0.9rem' }}>
                      <p style={{ margin: 0, fontWeight: 600 }}>
                        {rec.name || rec.serviceUrl} <span style={badgeStyle('var(--border-light, #888)')}>{rec.state}</span>
                      </p>
                      <p style={{ margin: '0.25rem 0 0.6rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                        version {rec.version}, verified {rec.lastVerifiedAt}
                      </p>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <button type="button" className="btn btn-secondary" style={smallBtn} onClick={() => startEdit(rec)} aria-label={`Edit ${rec.name || rec.serviceUrl}`}>Edit</button>
                        {rec.state !== 'published' && (
                          <button type="button" className="btn btn-secondary" style={smallBtn} aria-label={`Publish ${rec.name || rec.serviceUrl}`}
                            onClick={() => run(() => changeDowntimeState(state, rec.id, 'publish', { actor }), `${rec.name || rec.serviceUrl} is now public.`)}>Publish</button>
                        )}
                        {rec.state === 'published' && (
                          <button type="button" className="btn btn-secondary" style={smallBtn} aria-label={`Withdraw ${rec.name || rec.serviceUrl}`}
                            onClick={() => run(() => changeDowntimeState(state, rec.id, 'withdraw', { actor }), `${rec.name || rec.serviceUrl} was withdrawn from public view.`)}>Withdraw</button>
                        )}
                        {rec.state !== 'published' && (
                          <button type="button" className="btn btn-secondary" style={smallBtn} aria-label={`Delete ${rec.name || rec.serviceUrl}`}
                            onClick={() => { if (window.confirm(`Delete ${rec.name || rec.serviceUrl} permanently?`)) run(() => deleteDowntimeEvent(state, rec.id, { actor }), `${rec.name || rec.serviceUrl} was deleted.`); }}>Delete</button>
                        )}
                      </div>
                      <details style={{ marginTop: '0.6rem' }}>
                        <summary style={{ cursor: 'pointer', minHeight: '44px', display: 'flex', alignItems: 'center' }}>Change history ({rec.history.length})</summary>
                        <ol style={{ margin: '0.4rem 0 0', paddingLeft: '1.25rem' }}>
                          {rec.history.map((h) => (
                            <li key={`${h.version}-${h.at}`} style={{ marginBottom: '0.35rem', fontSize: '0.88rem' }}>
                              Version {h.version}, {h.action} by {h.by} on {h.at.slice(0, 10)}
                              {h.changes.length > 0 && (
                                <ul style={{ margin: '0.2rem 0 0' }}>
                                  {h.changes.map((c) => (
                                    <li key={c.field}>{c.field}: {c.from || 'empty'} to {c.to || 'empty'}</li>
                                  ))}
                                </ul>
                              )}
                            </li>
                          ))}
                        </ol>
                      </details>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}

/* Helper: cancel edit */
function onCancel() {
  setEditingId(null);
  setForm(EMPTY_FORM);
  setFieldErrors({});
}