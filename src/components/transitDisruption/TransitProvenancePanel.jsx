import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { STALE_SOURCE_DAYS, selectPlainOrStandard } from '../../services/transitDisruptionGameService.js';

export default function TransitProvenancePanel({
  scenario,
  sourceHealth,
  isPlainLanguage = false,
  isOnline = true,
}) {
  if (!scenario || !sourceHealth) return null;

  return (
    <section className="tdg-card tdg-provenance" aria-labelledby="tdg-provenance-heading">
      <div className="tdg-provenance-head">
        <div>
          <h2 id="tdg-provenance-heading" className="tdg-section-title">
            {isPlainLanguage
              ? 'Rules, Jurisdiction & Checked Sources'
              : 'Jurisdiction, Effective Date & Official-Source Provenance'}
          </h2>
          <p className="tdg-meta-line">
            <span>
              <strong>Jurisdiction:</strong> {scenario.jurisdiction}
            </span>
            {' · '}
            <span>
              <strong>Effective Date:</strong> {scenario.effectiveDate}
            </span>
            {' · '}
            <span>
              <strong>Source Version:</strong> {scenario.sourceVersion}
            </span>
            {' · '}
            <span>
              <strong>Last Verified:</strong> {scenario.lastVerifiedOn}
            </span>
          </p>
        </div>
      </div>

      {sourceHealth.hasWarnings && (
        <div className="tdg-banner tdg-banner--warning" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Source Verification Notice:</strong>{' '}
            {sourceHealth.unverifiedCount > 0 && (
              <span>
                {sourceHealth.unverifiedCount} unverified/unofficial{' '}
                {sourceHealth.unverifiedCount === 1 ? 'item is' : 'items are'} flagged below.{' '}
              </span>
            )}
            {sourceHealth.staleCount > 0 && (
              <span>
                {sourceHealth.staleCount}{' '}
                {sourceHealth.staleCount === 1 ? 'record is' : 'records are'} older than{' '}
                {STALE_SOURCE_DAYS} days (stale advisory warning).
              </span>
            )}
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="tdg-banner tdg-banner--info" role="status">
          <Info size={18} aria-hidden="true" />
          <span>
            Offline fallback active: all scenario rules work offline, while external government portal links require reconnection.
          </span>
        </div>
      )}

      <ul className="tdg-source-list">
        {sourceHealth.sources.map((src) => (
          <li
            key={src.id}
            className={`tdg-source-item ${
              src.isUnverified
                ? 'tdg-source-item--unverified'
                : src.isStale
                  ? 'tdg-source-item--stale'
                  : ''
            }`}
          >
            <div className="tdg-source-top">
              <strong className="tdg-source-title">{src.title}</strong>
              <span
                className={`tdg-badge ${
                  src.isUnverified
                    ? 'tdg-badge--danger'
                    : src.isStale
                      ? 'tdg-badge--warning'
                      : 'tdg-badge--ok'
                }`}
              >
                {src.isUnverified ? (
                  <>
                    <ShieldAlert size={14} aria-hidden="true" /> {src.badgeText}
                  </>
                ) : src.isStale ? (
                  <>
                    <AlertTriangle size={14} aria-hidden="true" /> {src.badgeText}
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={14} aria-hidden="true" /> {src.badgeText}
                  </>
                )}
              </span>
            </div>

            <p className="tdg-source-meta">
              <span>Authority: {src.authority}</span> · <span>Jurisdiction: {src.jurisdiction}</span> ·{' '}
              <span>Ref: {src.referenceCode}</span> · <span>Effective: {src.effectiveDate}</span> ·{' '}
              <span>Verified: {src.lastVerifiedOn}</span>
            </p>

            <p className="tdg-source-summary">
              {selectPlainOrStandard(src.summary, src.plainSummary, isPlainLanguage)}
            </p>

            {src.isUnverified && src.unverifiedReason && (
              <p className="tdg-flag-note tdg-flag-note--danger" role="note">
                <strong>Unverified Material Flag:</strong> {src.unverifiedReason}
              </p>
            )}

            {src.isStale && !src.isUnverified && (
              <p className="tdg-flag-note tdg-flag-note--warning" role="note">
                <strong>Stale Source Warning:</strong>{' '}
                {src.staleNote || `Last verified ${src.lastVerifiedOn} (over ${STALE_SOURCE_DAYS} days ago).`}
              </p>
            )}

            {src.url && (
              <div className="tdg-source-link-row">
                {isOnline ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tdg-external-link"
                  >
                    Official portal reference <ExternalLink size={14} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="tdg-muted-inline">
                    Official reference ({src.url}) — unavailable while offline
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
