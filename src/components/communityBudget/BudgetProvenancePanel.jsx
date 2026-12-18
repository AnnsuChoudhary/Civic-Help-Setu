import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import {
  evaluateSourceFreshness,
  getUnverifiedEvidenceItems,
} from '../../services/communityBudgetGameService.js';

export default function BudgetProvenancePanel({ scenario, isOffline = false }) {
  const freshness = evaluateSourceFreshness(scenario?.ruleSources || []);
  const unverifiedEvidence = getUnverifiedEvidenceItems(scenario);
  const flaggedSources = freshness.filter((s) => s.needsWarning);

  return (
    <section className="cb-card cb-provenance-panel" aria-label="Rule provenance and source freshness">
      <div className="cb-provenance-header">
        <h2 className="cb-section-title">Rule Provenance, Jurisdiction &amp; Content Freshness</h2>
        <span className="cb-badge cb-badge--neutral">Synthetic Ward Model</span>
      </div>

      <p className="cb-muted">
        <strong>Practice Jurisdiction:</strong> {scenario?.jurisdiction}
      </p>

      {(flaggedSources.length > 0 || unverifiedEvidence.length > 0) && (
        <div className="cb-warning-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Stale or Unverified Content Flagged:</strong>{' '}
            {flaggedSources.length > 0 && (
              <span>
                {flaggedSources.length} reference source(s) are unverified or last checked over 180 days ago.{' '}
              </span>
            )}
            {unverifiedEvidence.length > 0 && (
              <span>
                {unverifiedEvidence.length} proposal claim(s) in this scenario represent unverified or stale cost items
                for practice scrutiny.
              </span>
            )}
          </div>
        </div>
      )}

      <ul className="cb-source-list">
        {freshness.map((src) => (
          <li key={src.id} className="cb-source-item">
            <div className="cb-source-top">
              <strong>{src.title}</strong>
              <span className={`cb-badge ${src.needsWarning ? 'cb-badge--warning' : 'cb-badge--verified'}`}>
                {src.needsWarning ? (
                  <>
                    <ShieldAlert size={13} aria-hidden="true" /> Unverified / Stale (&gt;180d)
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={13} aria-hidden="true" /> Verified Reference
                  </>
                )}
              </span>
            </div>
            <div className="cb-source-meta">
              <span>Jurisdiction: {src.jurisdiction}</span> · <span>Version: {src.sourceVersion}</span> ·{' '}
              <span>Effective: {src.effectiveDate}</span> · <span>Last Verified: {src.lastVerifiedOn}</span>
            </div>
            <p className="cb-muted">{src.summary}</p>
            {src.needsWarning && src.staleNote && <p className="cb-stale-note">{src.staleNote}</p>}
            {src.url && (
              <div className="cb-source-link-row">
                {isOffline ? (
                  <span className="cb-muted">External reference link unavailable offline ({src.url})</span>
                ) : (
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="cb-inline-link">
                    Official Reference Portal <ExternalLink size={13} aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
