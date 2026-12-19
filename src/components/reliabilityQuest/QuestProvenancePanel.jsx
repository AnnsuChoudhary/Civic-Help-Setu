import { AlertTriangle, CheckCircle2, ExternalLink, Info } from 'lucide-react';
import { evaluateSourceFreshness } from '../../services/serviceReliabilitySchemas.js';

export default function QuestProvenancePanel({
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
    <section className="srq-card srq-provenance" aria-labelledby="srq-provenance-heading">
      <div className="srq-provenance-header">
        <h2 id="srq-provenance-heading" className="srq-section-title">
          {title}
        </h2>
        <span className="srq-pill srq-pill--neutral">
          Schema v{scenario?.schemaVersion || '1.0.0'}
        </span>
      </div>

      <p className="srq-muted">
        <strong>Jurisdiction:</strong> {scenario?.jurisdiction || 'Not specified'}{' '}
        • <strong>Scenario date:</strong> {scenario?.scenarioDate || 'Not specified'}{' '}
        • <strong>Synthetic Ref:</strong> <code>{scenario?.syntheticCaseRef || 'DEMO'}</code>
      </p>

      {flaggedCount > 0 && (
        <div className="srq-banner srq-banner--warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" className="srq-banner-icon" />
          <div>
            <strong>Stale or unverified material flagged ({flaggedCount} of {audited.length})</strong>
            <p className="srq-banner-text">
              {isPlainLanguage
                ? 'Some notes in this practice level are fictional or have not been checked recently. Always confirm real rules on the official portal.'
                : 'One or more references are synthetic drafts, unverified, or older than the 180-day review window. Confirm real timelines and rules with official portals.'}
            </p>
          </div>
        </div>
      )}

      <ul className="srq-source-list">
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
              className={`srq-source-item${isFlagged ? ' srq-source-item--flagged' : ''}`}
            >
              <div className="srq-source-top">
                <strong className="srq-source-title">{src.title}</strong>
                <span
                  className={`srq-pill ${isFlagged ? 'srq-pill--warning' : 'srq-pill--success'}`}
                >
                  {isFlagged ? (
                    <AlertTriangle size={13} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  )}
                  <span>{statusLabel}</span>
                </span>
              </div>

              <p className="srq-source-meta">
                <span>Publisher: {src.publisher}</span> •{' '}
                <span>Jurisdiction: {src.jurisdiction}</span> •{' '}
                <span>Version: {src.sourceVersion}</span>
              </p>
              <p className="srq-source-meta">
                <span>Effective: {src.effectiveDate}</span> •{' '}
                <span>Last verified: {src.lastVerifiedOn}</span>
              </p>

              {(src.verificationNote || src.staleNote || src.freshness.reason) && (
                <p className="srq-source-note">
                  <Info size={14} aria-hidden="true" className="srq-inline-icon" />
                  <span>{src.staleNote || src.verificationNote || src.freshness.reason}</span>
                </p>
              )}

              {src.url ? (
                <p className="srq-source-link-row">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="srq-inline-link"
                  >
                    <span>Open external reference</span>
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </p>
              ) : (
                <p className="srq-source-meta">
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
