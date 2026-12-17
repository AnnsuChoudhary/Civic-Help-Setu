import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert, WifiOff } from 'lucide-react';
import { summarizeSourceHealth } from '../../services/volunteerDispatchSimulationService';

/**
 * Displays jurisdiction, source version, effective date, verification status,
 * and visible stale-source or unverified-content warnings.
 */
export default function DispatchProvenancePanel({
  scenario,
  isOnline = true,
  isPlainLanguage = false,
}) {
  const health = summarizeSourceHealth(scenario);

  return (
    <section className="vd-panel vd-provenance" aria-labelledby="vd-provenance-heading">
      <h2 id="vd-provenance-heading" className="vd-panel__title">
        {isPlainLanguage ? 'Rule Sources & Verification Status' : 'Jurisdiction, Source Versions & Provenance'}
      </h2>

      <div className="vd-provenance-meta">
        <span>
          <strong>{isPlainLanguage ? 'Area:' : 'Jurisdiction:'}</strong> {scenario.jurisdiction}
        </span>
        <span>
          <strong>{isPlainLanguage ? 'Version:' : 'Source Version:'}</strong> {scenario.sourceVersion}
        </span>
        <span>
          <strong>{isPlainLanguage ? 'Effective:' : 'Effective Date:'}</strong> {scenario.effectiveDate}
        </span>
        <span>
          <strong>{isPlainLanguage ? 'Last Checked:' : 'Latest Check:'}</strong>{' '}
          {health.latestCheckedOn || scenario.effectiveDate}
        </span>
      </div>

      {health.hasWarnings && (
        <div className="vd-warning-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {health.unverifiedCount > 0 ? 'Unverified Content Flagged' : 'Stale Source Warning'}:
            </strong>{' '}
            {health.unverifiedCount > 0 &&
              `${health.unverifiedCount} reference(s) are unverified drafts and must not be treated as official policy. `}
            {health.staleCount > 0 &&
              `${health.staleCount} reference(s) were checked over 180 days ago and may be outdated.`}
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="vd-offline-banner" role="status">
          <WifiOff size={16} aria-hidden="true" />
          <span>
            Offline Mode: Synthetic simulation gameplay works locally, but external reference links are unavailable while offline.
          </span>
        </div>
      )}

      <ul className="vd-ref-list">
        {health.details.map((ref) => {
          const badgeClass =
            ref.health.status === 'verified'
              ? 'vd-status-badge--ok'
              : ref.health.status === 'stale'
                ? 'vd-status-badge--warn'
                : 'vd-status-badge--danger';

          const badgeLabel =
            ref.health.status === 'verified'
              ? 'Verified'
              : ref.health.status === 'stale'
                ? 'Stale (>180d)'
                : 'Unverified Content';

          return (
            <li key={ref.id} className="vd-ref-item">
              <div className="vd-ref-item__top">
                <span className={`vd-status-badge ${badgeClass}`}>
                  {ref.health.status === 'verified' ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : ref.health.status === 'stale' ? (
                    <AlertTriangle size={13} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={13} aria-hidden="true" />
                  )}{' '}
                  {badgeLabel}
                </span>
                <strong className="vd-ref-title">{ref.title}</strong>
              </div>

              <div className="vd-ref-meta">
                <span>Jurisdiction: {ref.jurisdiction}</span> ·{' '}
                <span>Version: {ref.sourceVersion}</span> ·{' '}
                <span>Effective: {ref.effectiveDate}</span> ·{' '}
                <span>Checked: {ref.checkedOn}</span>
              </div>

              <p className="vd-ref-note">
                {isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note}
              </p>

              {ref.health.warningText && (
                <p className="vd-inline-alert">{ref.health.warningText}</p>
              )}

              {ref.url && (
                isOnline ? (
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="vd-ref-link"
                  >
                    Inspect Reference Source <ExternalLink size={13} aria-hidden="true" />
                  </a>
                ) : (
                  <span className="vd-ref-link vd-ref-link--disabled">
                    External link unavailable while offline
                  </span>
                )
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
