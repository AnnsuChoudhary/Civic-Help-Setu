/**
 * src/features/nsoc26-3851-public-digital-service-downtime-alternate-application-channel-directory/components/DowntimeEventCard.jsx
 *
 * Card component displaying a single verified digital service downtime event.
 * Accessible with keyboard support and screen-reader semantics.
 */
import { useMemo } from 'react';
import { safeHttpUrl } from '../../utils/safeContent.js';

const EMPTY_DURATION = 'Ongoing';

/** Format a date ISO string for display. */
const formatDateDisplay = (iso) => {
  if (!iso) return 'Unknown date';
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  }).format(d);
};

/** Calculate human-readable duration. */
const calculateDurationDisplay = (startedAt, endedAt) => {
  if (!startedAt) return EMPTY_DURATION;
  const start = new Date(`${startedAt}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return EMPTY_DURATION;
  if (endedAt) {
    const end = new Date(`${endedAt}T00:00:00Z`);
    if (Number.isNaN(end.getTime())) return EMPTY_DURATION;
    const ms = Math.max(0, end.getTime() - start.getTime());
    const mins = Math.ceil(ms / 60000);
    if (mins < 60) return `${mins} minute${mins !== 1 ? 's' : ''}`;
    const hours = Math.ceil(mins / 60);
    if (hours < 24) return `${hours} hour${hours !== 1 ? 's' : ''}`;
    const days = Math.ceil(hours / 24);
    return `${days} day${days !== 1 ? 's' : ''}`;
  }
  // Ongoing
  const now = new Date();
  const ms = Math.max(0, now.getTime() - start.getTime());
  const days = Math.ceil(ms / 86400000);
  return `${days}+ days ongoing`;
};

const panel = { padding: '1.25rem', marginBottom: '1.25rem' };
const smallBtn = { padding: '0.5rem 1rem', minHeight: '44px', fontSize: '0.9rem' };
const badgeStyle = (color) => ({
  display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: '999px', fontSize: '0.78rem',
  border: `1px solid ${color}`, color: 'var(--text-primary)',
});

/** Show a badge for verification status. */
const verificationBadge = (status) => (
  <span style={badgeStyle('#60a5fa')}> {status} </span>
);

/** Show a badge for channel/stale status. */
const statusBadge = (status) => (
  <span style={status === 'stale' ? badgeStyle('#f59e0b') : badgeStyle('#10b981')}>
    {status}
  </span>
);

/** Display a single downtime event card. */
function DowntimeEventCard({ event }) {
  const duration = calculateDurationDisplay(event.startedAt, event.endedAt);
  const verification = event.verification;
  const source = safeHttpUrl(event.sourceUrl);
  const stale = verification !== 'verified';

  return (
    <li
      className="glass-panel"
      style={{ padding: '1rem', listStyle: 'none' }}
      data-testid="downtime-event-card"
      role="listitem"
    >
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.4rem',
          alignItems: 'baseline',
        }}
      >
        <span style={badgeStyle('#3b82f6')}>Service</span>
        {event.synthetic && (
          <span style={badgeStyle('#f59e0b')}>Sample entry</span>
        )}
        {stale && (
          <span style={badgeStyle('#f59e0b')}>Needs re-verification</span>
        )}
      </div>
      <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>
        {event.serviceUrl}
      </h3>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Authority: {event.authority}
      </p>
      <ul style={{ margin: 0, padding: 0, display: 'grid', gap: '0.35rem' }}>
        {event.impact && (
          <li style={{ listStyle: 'none' }}>
            <strong>Impact:</strong> {event.impact}
          </li>
        )}
        {event.startedAt && (
          <li style={{ listStyle: 'none' }}>
            <strong>From:</strong> {formatDateDisplay(event.startedAt)}
          </li>
        )}
        {event.endedAt && (
          <li style={{ listStyle: 'none' }}>
            <strong>To:</strong> {formatDateDisplay(event.endedAt)}
          </li>
        )}
        {event.durationMinutes !== undefined && event.durationMinutes !== null && (
          <li style={{ listStyle: 'none' }}>
            <strong>Duration:</strong> {duration}
          </li>
        )}
      </ul>
      {event.note && (
        <p style={{ margin: '0.5rem 0 0', fontSize: '0.9rem' }}>{event.note}</p>
      )}
      <p style={{ margin: '0.6rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        Verified on {formatDateDisplay(event.lastVerifiedAt)}. Source:
        {source ? (
          <a
            href={source}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--accent-main)' }}
          >
            {event.sourceName}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : event.sourceName}
        {stale && (
          ` This entry was last verified more than ${28} days ago. Check the source before relying on it.`
        )}
      </p>
    </li>
  );
}

/** Display a list of downtime events. */
function DowntimeEventList({ events, noDataText, loading }) {
  if (loading) {
    return (
      <p role="status" aria-live="polite" className="glass-panel" style={panel}>
        Loading the directory...
      </p>
    );
  }

  if (events.length === 0) {
    return (
      <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>No verified downtime events available</h2>
        <p>{noDataText || 'No published downtime events match your criteria.'}</p>
        {noDataText && (
          <button
            type="button"
            className="btn btn-secondary"
            style={smallBtn}
            onClick={() => {}}
            aria-label="Clear filters"
          >
            Clear filters
          </button>
        )}
      </section>
    );
  }

  return (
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
      {events.map((event) => (
        <DowntimeEventCard key={event.id} event={event} />
      ))}
    </ul>
  );
}

export default DowntimeEventList;
export { DowntimeEventCard };