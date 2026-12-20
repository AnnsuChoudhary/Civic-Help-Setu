import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import {
  evaluateSourceFreshness,
  getUnverifiedEvidenceItems,
} from '../../services/facilityMaintenanceGameService.js';

/**
 * Displays jurisdiction, source version, effective date, last verified date,
 * stale-source warnings, and visible flags for unverified scenario content.
 */
export default function FacilityProvenancePanel({
  scenario,
  referenceDate = '2026-12-17',
  isOffline = false,
}) {
  if (!scenario) return null;

  const sources = evaluateSourceFreshness(scenario.ruleSources || [], referenceDate);
  const staleOrUnverifiedSources = sources.filter((s) => s.needsWarning);
  const unverifiedEvidence = getUnverifiedEvidenceItems(scenario);

  return (
    <section
      className="fm-card fm-provenance-panel"
      aria-labelledby="fm-provenance-heading"
    >
      <div className="fm-provenance-header">
        <div>
          <h2 id="fm-provenance-heading" className="fm-section-title">
            Rule Sources, Jurisdiction &amp; Content Verification
          </h2>
          <p className="fm-muted">
            Jurisdiction scope: <strong>{scenario.jurisdiction}</strong>
          </p>
        </div>
        <span className="fm-badge fm-badge--synthetic">
          Synthetic Ward: {scenario.fictionalWard}
        </span>
      </div>

      {(staleOrUnverifiedSources.length > 0 || unverifiedEvidence.length > 0) && (
        <div
          className="fm-warning-banner"
          role="status"
          aria-live="polite"
        >
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Stale or Unverified Content Flagged:</strong>{' '}
            {staleOrUnverifiedSources.length > 0 && (
              <span>
                {staleOrUnverifiedSources.length} reference source
                {staleOrUnverifiedSources.length === 1 ? ' is' : 's are'} unverified or older than 180 days.{' '}
              </span>
            )}
            {unverifiedEvidence.length > 0 && (
              <span>
                {unverifiedEvidence.length} field evidence item
                {unverifiedEvidence.length === 1 ? ' is' : 's are'} marked unverified or stale inside this scenario so you can practise spotting them.
              </span>
            )}
          </div>
        </div>
      )}

      <ul className="fm-source-list">
        {sources.map((src) => (
          <li key={src.id} className="fm-source-item">
            <div className="fm-source-top">
              <strong>{src.title}</strong>
              {src.needsWarning ? (
                <span className="fm-badge fm-badge--warning">
                  <ShieldAlert size={13} aria-hidden="true" />
                  {src.isUnverified ? 'Unverified' : 'Stale (>180d)'}
                </span>
              ) : (
                <span className="fm-badge fm-badge--verified">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  Verified
                </span>
              )}
            </div>
            <p className="fm-source-meta">
              Jurisdiction: {src.jurisdiction} · Version: <code>{src.sourceVersion}</code> · Effective:{' '}
              <time dateTime={src.effectiveDate}>{src.effectiveDate}</time> · Last checked:{' '}
              <time dateTime={src.lastVerifiedOn}>{src.lastVerifiedOn}</time>
            </p>
            <p className="fm-muted">{src.summary}</p>
            {src.staleNote && (
              <p className="fm-stale-note">
                <strong>Verification warning:</strong> {src.staleNote}
              </p>
            )}
            {src.url && (
              <p className="fm-source-link-row">
                {isOffline ? (
                  <span className="fm-muted">
                    External reference ({src.url}) unavailable while offline.
                  </span>
                ) : (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="fm-inline-link"
                  >
                    Official portal reference <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
