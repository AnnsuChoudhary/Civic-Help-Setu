import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { HeartHandshake, Globe, Lock, ExternalLink } from 'lucide-react';
import {
  VISIBILITY,
  defaultAppreciationService,
  getCategoryLabel,
  isSafeHttpUrl,
} from '../../services/communityAppreciationService';

/**
 * Compact profile section letting recipients choose whether approved
 * thank-you notes appear publicly on their profile or remain private.
 */
export default function AppreciationProfileSection({
  user,
  service = defaultAppreciationService,
}) {
  const [version, setVersion] = useState(0);
  const [feedback, setFeedback] = useState('');

  const settings = useMemo(() => {
    void version;
    if (!user?.id) return null;
    try {
      return service.getRecipientSettings(user);
    } catch {
      return null;
    }
  }, [service, user, version]);

  if (!settings) return null;

  const updateDefault = (visibility) => {
    try {
      service.setDefaultVisibility(visibility, user);
      setFeedback(`Appreciation note visibility set to ${visibility}.`);
      setVersion((v) => v + 1);
    } catch (err) {
      setFeedback(err.message || 'Could not update visibility.');
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '1.75rem', borderRadius: '1rem' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '0.75rem',
        }}
      >
        <h3
          style={{
            fontSize: '1.15rem',
            fontWeight: '800',
            margin: 0,
            color: 'var(--text-primary)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <HeartHandshake size={18} color="var(--accent-main)" aria-hidden="true" />
          <span>Community Appreciation Privacy</span>
        </h3>
        <Link
          to="/open-source#appreciation-wall"
          className="btn btn-secondary"
          style={{
            padding: '0.45rem 0.9rem',
            fontSize: '0.82rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            borderRadius: '99px',
          }}
        >
          <span>Open Wall</span>
          <ExternalLink size={14} aria-hidden="true" />
        </Link>
      </div>

      <p
        style={{
          margin: '0 0 1rem',
          fontSize: '0.88rem',
          color: 'var(--text-secondary)',
          lineHeight: '1.5',
        }}
      >
        Control whether approved contributor thank-you notes addressed to{' '}
        <strong>@{settings.handle}</strong> appear publicly on your profile and the appreciation
        wall, or remain private.
      </p>

      <div
        role="radiogroup"
        aria-label="Profile appreciation note visibility"
        style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '0.75rem' }}
      >
        <button
          type="button"
          role="radio"
          aria-checked={settings.defaultVisibility === VISIBILITY.PUBLIC}
          onClick={() => updateDefault(VISIBILITY.PUBLIC)}
          className={
            settings.defaultVisibility === VISIBILITY.PUBLIC ? 'btn btn-primary' : 'btn btn-secondary'
          }
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minHeight: '42px' }}
        >
          <Globe size={15} aria-hidden="true" />
          <span>Public</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={settings.defaultVisibility === VISIBILITY.PRIVATE}
          onClick={() => updateDefault(VISIBILITY.PRIVATE)}
          className={
            settings.defaultVisibility === VISIBILITY.PRIVATE ? 'btn btn-primary' : 'btn btn-secondary'
          }
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minHeight: '42px' }}
        >
          <Lock size={15} aria-hidden="true" />
          <span>Private</span>
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          aria-live="polite"
          style={{ margin: '0 0 0.75rem', fontSize: '0.84rem', color: 'var(--accent-main)' }}
        >
          {feedback}
        </p>
      )}

      {settings.receivedNotes.length > 0 && (
        <ul style={{ listStyle: 'none', padding: 0, margin: '0.75rem 0 0', display: 'grid', gap: '0.65rem' }}>
          {settings.receivedNotes.slice(0, 3).map((note) => (
            <li
              key={note.id}
              style={{
                padding: '0.75rem 0.9rem',
                borderRadius: '0.75rem',
                border: '1px solid var(--border-light)',
                background: 'var(--glass-bg)',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', marginBottom: '0.25rem' }}>
                <strong>{getCategoryLabel(note.category)}</strong>
                <span style={{ color: 'var(--text-tertiary)', textTransform: 'capitalize' }}>
                  {note.effectiveVisibility}
                </span>
              </div>
              <p style={{ margin: '0 0 0.3rem', color: 'var(--text-primary)' }}>{note.message}</p>
              <span style={{ color: 'var(--text-tertiary)' }}>
                From {note.senderName}
                {isSafeHttpUrl(note.contributionUrl) ? (
                  <>
                    {' · '}
                    <a href={note.contributionUrl} target="_blank" rel="noopener noreferrer">
                      {note.contributionRef}
                    </a>
                  </>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
