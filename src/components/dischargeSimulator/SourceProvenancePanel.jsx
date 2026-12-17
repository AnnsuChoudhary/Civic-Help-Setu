import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { MAX_SOURCE_AGE_DAYS } from '../../services/dischargeContinuitySimulatorService';

export default function SourceProvenancePanel({
  scenario,
  sourceHealth,
  isPlainLanguage = false,
  isOnline = true,
}) {
  if (!scenario || !sourceHealth) return null;

  return (
    <section className="dcs-card dcs-provenance" aria-labelledby="dcs-provenance-heading">
      <div className="dcs-provenance-header">
        <div>
          <h2 id="dcs-provenance-heading" className="dcs-section-title">
            {isPlainLanguage
              ? 'Rules, Jurisdiction & Source Check'
              : 'Rule Provenance, Jurisdiction & Verification Status'}
          </h2>
          <p className="dcs-meta-line">
            <span>
              <strong>Jurisdiction:</strong> {scenario.jurisdiction}
            </span>
            {' · '}
            <span>
              <strong>Version:</strong> {scenario.sourceVersion}
            </span>
            {' · '}
            <span>
              <strong>Effective Date:</strong> {scenario.effectiveDate}
            </span>
          </p>
        </div>
      </div>

      {sourceHealth.hasWarnings && (
        <div className="dcs-alert dcs-alert--warning" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Source Review Notice:</strong>{' '}
            {sourceHealth.unverifiedCount > 0 && (
              <span>
                {sourceHealth.unverifiedCount} illustrative/unverified local{' '}
                {sourceHealth.unverifiedCount === 1 ? 'note is' : 'notes are'} visibly flagged below.{' '}
              </span>
            )}
            {sourceHealth.staleCount > 0 && (
              <span>
                {sourceHealth.staleCount}{' '}
                {sourceHealth.staleCount === 1 ? 'source was' : 'sources were'} verified more than{' '}
                {MAX_SOURCE_AGE_DAYS} days ago (stale-source warning).
              </span>
            )}
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="dcs-alert dcs-alert--info" role="status">
          <Info size={18} aria-hidden="true" />
          <span>
            Offline mode active: fictional scenarios work offline, while external official reference links are unavailable until reconnected.
          </span>
        </div>
      )}

      <ul className="dcs-source-list">
        {sourceHealth.sources.map((src) => (
          <li
            key={src.id}
            className={`dcs-source-item ${
              src.isUnverified
                ? 'dcs-source-item--unverified'
                : src.isStale
                  ? 'dcs-source-item--stale'
                  : ''
            }`}
          >
            <div className="dcs-source-top">
              <strong className="dcs-source-title">{src.title}</strong>
              <span
                className={`dcs-badge ${
                  src.isUnverified
                    ? 'dcs-badge--danger'
                    : src.isStale
                      ? 'dcs-badge--warning'
                      : 'dcs-badge--ok'
                }`}
              >
                {src.isUnverified ? (
                  <>
                    <ShieldAlert size={14} aria-hidden="true" /> Unverified Content
                  </>
                ) : src.isStale ? (
                  <>
                    <AlertTriangle size={14} aria-hidden="true" /> Stale Source Warning
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" /> Verified
                  </>
                )}
              </span>
            </div>

            <p className="dcs-source-meta">
              <span>Authority: {src.authority}</span> ·{' '}
              <span>Jurisdiction: {src.jurisdiction}</span> ·{' '}
              <span>Version: {src.sourceVersion}</span> ·{' '}
              <span>Effective: {src.effectiveDate}</span> ·{' '}
              <span>Last verified: {src.lastVerified}</span>
            </p>

            <p className="dcs-source-desc">
              {isPlainLanguage && src.plainSummary ? src.plainSummary : src.regulationRef}
            </p>

            {src.isUnverified && src.unverifiedReason && (
              <p className="dcs-unverified-note" role="note">
                <strong>Unverified flag:</strong> {src.unverifiedReason}
              </p>
            )}

            {src.isStale && !src.isUnverified && (
              <p className="dcs-stale-note" role="note">
                <strong>Stale-source warning:</strong> Last verified {src.lastVerified} (over{' '}
                {MAX_SOURCE_AGE_DAYS} days ago). Confirm current circular terms with the facility desk.
              </p>
            )}

            {src.url && (
              <div className="dcs-source-link-row">
                {isOnline ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="dcs-external-link"
                  >
                    Official reference <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="dcs-muted-inline">
                    Official reference ({src.url}) — unavailable offline
                  </span>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
