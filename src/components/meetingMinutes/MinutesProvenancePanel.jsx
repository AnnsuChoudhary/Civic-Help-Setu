import { AlertTriangle, CheckCircle2, ExternalLink, Info } from 'lucide-react';
import { evaluateSourceFreshness } from '../../services/meetingMinutesSchemas.js';

export default function MinutesProvenancePanel({
  scenario,
  isPlainLanguage = false,
  referenceDate = new Date(),
  title = 'Source Provenance & Verification Status',
}) {
  const sources = Array.isArray(scenario?.officialSources) ? scenario.officialSources : [];
  const audited = sources.map((src) => ({
    ...src,
    freshness: evaluateSourceFreshness(src, referenceDate),
  }));
  const flaggedCount = audited.filter((s) => s.freshness.isFlagged).length;

  return (
    <section className="mmr-card mmr-provenance" aria-labelledby="mmr-provenance-heading">
      <div className="mmr-provenance-header">
        <h2 id="mmr-provenance-heading" className="mmr-section-title">
          {title}
        </h2>
        <span className="mmr-pill mmr-pill--neutral">
          Schema v{scenario?.schemaVersion || '1.0.0'}
        </span>
      </div>

      <p className="mmr-muted">
        <strong>Jurisdiction:</strong> {scenario?.jurisdiction || 'Not specified'}{' '}
        • <strong>Sitting date:</strong> {scenario?.scenarioDate || 'Not specified'}{' '}
        • <strong>Synthetic Ref:</strong> <code>{scenario?.syntheticCaseRef || 'DEMO-MIN'}</code>
      </p>

      {flaggedCount > 0 && (
        <div className="mmr-banner mmr-banner--warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" className="mmr-banner-icon" />
          <div>
            <strong>
              Stale or unverified material flagged ({flaggedCount} of {audited.length})
            </strong>
            <p className="mmr-banner-text">
              {isPlainLanguage
                ? 'Some papers in this level are fictional practice files or have not been checked recently. Always check real decisions with official offices.'
                : 'One or more sources are fictional extracts, unsigned drafts, unverified, or older than the 180-day review window. Confirm real records with official public bodies.'}
            </p>
          </div>
        </div>
      )}

      <ul className="mmr-source-list">
        {audited.map((src) => {
          const isFlagged = src.freshness.isFlagged;
          const statusLabel =
            src.freshness.status === 'verified'
              ? 'Verified'
              : src.freshness.status === 'stale'
                ? `Stale (${src.freshness.daysSinceVerified}d old)`
                : src.freshness.status === 'missing_date'
                  ? 'Missing Date'
                  : 'Unverified / Synthetic';

          return (
            <li
              key={src.id}
              className={`mmr-source-item${isFlagged ? ' mmr-source-item--flagged' : ''}`}
            >
              <div className="mmr-source-top">
                <strong className="mmr-source-title">{src.title}</strong>
                <span
                  className={`mmr-pill ${isFlagged ? 'mmr-pill--warning' : 'mmr-pill--success'}`}
                >
                  {isFlagged ? (
                    <AlertTriangle size={13} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  )}
                  <span>{statusLabel}</span>
                </span>
              </div>

              <p className="mmr-source-meta">
                <span>Publisher: {src.publisher}</span> •{' '}
                <span>Jurisdiction: {src.jurisdiction}</span> •{' '}
                <span>Version: {src.sourceVersion}</span>
              </p>
              <p className="mmr-source-meta">
                <span>Effective: {src.effectiveDate}</span> •{' '}
                <span>Last verified: {src.lastVerifiedOn}</span>
              </p>

              {(src.verificationNote || src.staleNote || src.freshness.reason) && (
                <p className="mmr-source-note">
                  <Info size={14} aria-hidden="true" className="mmr-inline-icon" />
                  <span>{src.staleNote || src.verificationNote || src.freshness.reason}</span>
                </p>
              )}

              {src.url ? (
                <p className="mmr-source-link-row">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mmr-inline-link"
                  >
                    <span>Open external reference</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </p>
              ) : (
                <p className="mmr-source-meta">
                  <em>No live portal URL attached (synthetic practice reference only).</em>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
