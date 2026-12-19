import { AlertTriangle, CheckCircle2, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { STALE_SOURCE_DAYS, selectPlainOrStandard } from '../../services/supplyChainResilienceService.js';

export default function SupplyChainProvenancePanel({
  scenario,
  sourceHealth,
  isPlainLanguage = false,
  isOnline = true,
}) {
  if (!scenario || !sourceHealth) return null;

  return (
    <section className="scrg-card scrg-provenance" aria-labelledby="scrg-provenance-heading">
      <div className="scrg-provenance-head">
        <div>
          <h2 id="scrg-provenance-heading" className="scrg-section-title">
            {isPlainLanguage
              ? 'Rules, Area & Checked Sources'
              : 'Jurisdiction, Effective Date & Official-Source Provenance'}
          </h2>
          <p className="scrg-meta-line">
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
        <div className="scrg-banner scrg-banner--warning" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Source Verification Notice:</strong>{' '}
            {sourceHealth.unverifiedCount > 0 && (
              <span>
                {sourceHealth.unverifiedCount} unverified/unofficial{' '}
                {sourceHealth.unverifiedCount === 1 ? 'claim is' : 'claims are'} flagged below.{' '}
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
        <div className="scrg-banner scrg-banner--info" role="status">
          <Info size={18} aria-hidden="true" />
          <span>
            Offline mode active: all synthetic scenarios and scoring rules run offline; external official portal links require reconnection.
          </span>
        </div>
      )}

      <ul className="scrg-source-list">
        {sourceHealth.sources.map((src) => (
          <li
            key={src.id}
            className={`scrg-source-item ${
              src.isUnverified
                ? 'scrg-source-item--unverified'
                : src.isStale
                  ? 'scrg-source-item--stale'
                  : ''
            }`}
          >
            <div className="scrg-source-top">
              <strong className="scrg-source-title">{src.title}</strong>
              <span
                className={`scrg-badge ${
                  src.isUnverified
                    ? 'scrg-badge--danger'
                    : src.isStale
                      ? 'scrg-badge--warning'
                      : 'scrg-badge--ok'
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

            <p className="scrg-source-meta">
              <span>Authority: {src.authority}</span> · <span>Jurisdiction: {src.jurisdiction}</span> ·{' '}
              <span>Ref: {src.referenceCode}</span> · <span>Effective: {src.effectiveDate}</span> ·{' '}
              <span>Verified: {src.lastVerifiedOn}</span>
            </p>

            <p className="scrg-source-summary">
              {selectPlainOrStandard(src.summary, src.plainSummary, isPlainLanguage)}
            </p>

            {src.isUnverified && src.unverifiedReason && (
              <p className="scrg-flag-note">
                <strong>Unverified Material Flagged:</strong> {src.unverifiedReason}
              </p>
            )}

            {src.officialUrl && isOnline && (
              <p className="scrg-source-link-row">
                <a href={src.officialUrl} target="_blank" rel="noopener noreferrer">
                  Reference portal <ExternalLink size={13} aria-hidden="true" />
                </a>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
