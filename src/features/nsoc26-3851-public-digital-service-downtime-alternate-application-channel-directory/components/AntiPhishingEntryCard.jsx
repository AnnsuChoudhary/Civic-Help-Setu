/**
 * src/features/nsoc26-3851-public-digital-service-downtime-alternate-application-channel-directory/components/AntiPhishingEntryCard.jsx
 *
 * Card component displaying a single anti-phishing verification entry.
 * Accessible with keyboard support and screen-reader semantics.
 * Clearly separates user-provided information from verified official facts.
 */
import { useMemo } from 'react';
import { safeHttpUrl } from '../../utils/safeContent.js';

const panel = { padding: '1.25rem', marginBottom: '1.25rem' };
const smallBtn = { padding: '0.5rem 1rem', minHeight: '44px', fontSize: '0.9rem' };
const badgeStyle = (color) => ({
  display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: '999px', fontSize: '0.78rem',
  border: `1px solid ${color}`, color: 'var(--text-primary)',
});

/** Show a badge for verification status. */
const verificationStatusBadge = (status) => (
  <span style={status === 'verified' ? badgeStyle('#10b981') : badgeStyle('#f59e0b')}>
    {status}
  </span>
);

/** Display a single anti-phishing entry card. */
function AntiPhishingEntryCard({ entry }) {
  const suspiciousSource = safeHttpUrl(entry.suspiciousUrl);
  const legitimateSource = safeHttpUrl(entry.legitimateUrl);
  const verification = entry.verificationStatus;

  return (
    <li
      className="glass-panel"
      style={{ padding: '1rem', listStyle: 'none' }}
      data-testid="anti-phishing-entry-card"
      role="listitem"
    >
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.4rem',
          alignItems: 'baseline',
        }}
      >
        <span style={badgeStyle('#dc2626')}>Anti-phishing</span>
        {entry.synthetic && (
          <span style={badgeStyle('#f59e0b')}>Sample entry</span>
        )}
      </div>
      <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>
        Suspicious: {entry.suspiciousUrl}
      </h3>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Impersonating: {entry.legitimateUrl}
      </p>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <strong>Reported by:</strong> {entry.reportedBy === 'user' ? 'Citizen' : entry.reportedBy === 'system' ? 'System' : 'Reviewer'}
      </p>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <strong>Verification status:</strong> {verificationStatusBadge(verification)}
      </p>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        <strong>Explanation:</strong> {entry.explanation}
      </p>
      {entry.userProvidedContext && (
        <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
          <strong>User context:</strong> {entry.userProvidedContext}
        </p>
      )}
      <p style={{ margin: '0.6rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        Last checked: {entry.lastVerifiedAt}
        {verification !== 'verified' && (
          ` This entry is not yet verified. `}
        )}
      </p>
    </li>
  );
}

/** Display a list of anti-phishing entries. */
function AntiPhishingEntryList({ entries, noDataText, loading }) {
  if (loading) {
    return (
      <p role="status" aria-live="polite" className="glass-panel" style={panel}>
        Loading the directory...
      </p>
    );
  }

  if (entries.length === 0) {
    return (
      <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>No anti-phishing entries available</h2>
        <p>{noDataText || 'No anti-phishing entries match your criteria.'}</p>
      </section>
    );
  }

  return (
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
      {entries.map((entry) => (
        <AntiPhishingEntryCard key={entry.id} entry={entry} />
      ))}
    </ul>
  );
}

export default AntiPhishingEntryList;
export { AntiPhishingEntryCard };