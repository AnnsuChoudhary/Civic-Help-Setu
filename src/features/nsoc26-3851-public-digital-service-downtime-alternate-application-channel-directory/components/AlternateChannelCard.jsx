/**
 * src/features/nsoc26-3851-public-digital-service-downtime-alternate-application-channel-directory/components/AlternateChannelCard.jsx
 *
 * Card component displaying a single verified alternate application channel.
 * Accessible with keyboard support and screen-reader semantics.
 */
import { useMemo } from 'react';
import { safeHttpUrl } from '../../utils/safeContent.js';

const panel = { padding: '1.25rem', marginBottom: '1.25rem' };
const smallBtn = { padding: '0.5rem 1rem', minHeight: '44px', fontSize: '0.9rem' };
const badgeStyle = (color) => ({
  display: 'inline-block', padding: '0.15rem 0.55rem', borderRadius: '999px', fontSize: '0.78rem',
  border: `1px solid ${color}`, color: 'var(--text-primary)',
});

/** Show a badge for channel type. */
const channelTypeBadge = (type) => (
  <span style={badgeStyle('#3b82f6')}> {type} </span>
);

/** Show a badge for verification status. */
const verificationBadge = (status) => (
  <span style={status === 'verified' ? badgeStyle('#10b981') : badgeStyle('#f59e0b')}>
    {status}
  </span>
);

/** Display a single alternate application channel card. */
function AlternateChannelCard({ channel }) {
  const verification = channel.verification;
  const source = safeHttpUrl(channel.sourceUrl);
  const typeBadge = channelTypeBadge(channel.channelType);

  return (
    <li
      className="glass-panel"
      style={{ padding: '1rem', listStyle: 'none' }}
      data-testid="alternate-channel-card"
      role="listitem"
    >
      <div
        style={{
          display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.4rem',
          alignItems: 'baseline',
        }}
      >
        <span style={badgeStyle('#3b82f6')}>Channel</span>
        {channel.synthetic && (
          <span style={badgeStyle('#f59e0b')}>Sample entry</span>
        )}
        {verification !== 'verified' && (
          <span style={badgeStyle('#f59e0b')}>Needs re-verification</span>
        )}
      </div>
      <h3 style={{ margin: '0 0 0.25rem', fontSize: '1.05rem' }}>
        {channel.name}
      </h3>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Type: {typeBadge} {channel.authority}
      </h3>
      <p style={{ margin: '0 0 0.5rem', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
        Jurisdiction: {channel.jurisdiction}
      </p>
      <ul style={{ margin: 0, padding: 0, display: 'grid', gap: '0.35rem' }}>
        {channel.channelUrl && (
          <li style={{ listStyle: 'none' }}>
            <strong>Channel URL:</strong> <a
              href={channel.channelUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: 'var(--accent-main)' }}
            >
              {channel.channelUrl}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        )}
        {channel.lastVerifiedAt && (
          <li style={{ listStyle: 'none' }}>
            <strong>Last verified:</strong> {channel.lastVerifiedAt}
          </li>
        )}
      </ul>
      <p style={{ margin: '0.6rem 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
        {verificationBadge(verification)} {channel.sourceName}
        {verification !== 'verified' && (
          ` This channel was last verified more than ${28} days ago. Check the source before relying on it.`
        )}
      </p>
    </li>
  );
}

/** Display a list of alternate application channels. */
function AlternateChannelList({ channels, noDataText, loading }) {
  if (loading) {
    return (
      <p role="status" aria-live="polite" className="glass-panel" style={panel}>
        Loading the directory...
      </p>
    );
  }

  if (channels.length === 0) {
    return (
      <section className="glass-panel" style={{ ...panel, textAlign: 'center' }}>
        <h2 style={{ marginTop: 0 }}>No verified alternate channels available</h2>
        <p>{noDataText || 'No published alternate channels match your criteria.'}</p>
      </section>
    );
  }

  return (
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
      {channels.map((channel) => (
        <AlternateChannelCard key={channel.id} channel={channel} />
      ))}
    </ul>
  );
}

export default AlternateChannelList;
export { AlternateChannelCard };