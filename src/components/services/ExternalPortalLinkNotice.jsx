/**
 * Small, consistent cue shown alongside guide actions that leave Civic Help Setu.
 * It deliberately avoids asserting that a destination is government-operated:
 * the source record and its URL remain the authority for that determination.
 */
import { safeHttpUrl } from '../../utils/safeContent';

export default function ExternalPortalLinkNotice({ serviceName = 'this service', portalUrl = '' }) {
  const safePortalUrl = safeHttpUrl(portalUrl);
  return (
    <aside
      className="external-portal-link-notice"
      role="note"
      aria-label="External website link information"
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: '0.7rem',
        margin: '0.75rem 0',
        padding: '0.85rem 1rem',
        border: '1px solid var(--border-main)',
        borderRadius: '0.7rem',
        background: 'var(--glass-bg-subtle)',
        color: 'var(--text-secondary)',
        fontSize: '0.82rem',
        lineHeight: 1.55,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: '1.05rem' }}>↗</span>
      <span>
        <strong style={{ color: 'var(--text-primary)' }}>External portal link:</strong>{' '}
        An action labelled “Open official portal” takes you away from Civic Help Setu
        to the destination listed for {serviceName}. Check the destination address
        and the responsible authority before entering information.
        External websites have their own privacy, accessibility and security practices.
        {safePortalUrl && (
          <a href={safePortalUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-block', marginLeft: '0.5rem', fontWeight: 700 }}>
            Open official portal ↗
          </a>
        )}
      </span>
    </aside>
  );
}
