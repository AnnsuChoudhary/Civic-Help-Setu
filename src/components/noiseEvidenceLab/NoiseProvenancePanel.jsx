import { AlertTriangle, CheckCircle2, ExternalLink, FileCheck2 } from 'lucide-react';
import { evaluateSourceFreshness } from '../../services/noiseEvidenceLabService.js';

export default function NoiseProvenancePanel({ scenario, isOffline }) {
  if (!scenario) return null;
  const sources = scenario.ruleSources || [];
  const evaluated = sources.map((src) => ({
    src,
    freshness: evaluateSourceFreshness(src),
  }));
  const flaggedCount = evaluated.filter((item) => !item.freshness.isVerified || item.freshness.isStale).length;

  return (
    <section className="nne-card" aria-label="Rule source provenance and verification status">
      <div className="nne-provenance-header">
        <div>
          <h2 className="nne-section-title">
            <FileCheck2 size={17} aria-hidden="true" /> Official-Source Provenance &amp; Data Versioning
          </h2>
          <p className="nne-muted">
            Jurisdiction: <strong>{scenario.jurisdiction}</strong> · Schema{' '}
            <code>v{scenario.schemaVersion}</code> · Data <code>{scenario.dataVersion}</code>
          </p>
        </div>
        {flaggedCount > 0 && (
          <span className="nne-badge nne-badge--warning">
            <AlertTriangle size={14} aria-hidden="true" /> {flaggedCount} Stale or Unverified Reference Flagged
          </span>
        )}
      </div>

      {isOffline && (
        <p className="nne-muted">
          Offline note: external official rule links require connectivity, while all practice scenarios
          work locally.
        </p>
      )}

      <ul className="nne-source-list">
        {evaluated.map(({ src, freshness }) => {
          const isFlagged = !freshness.isVerified || freshness.isStale;
          return (
            <li key={src.id} className="nne-source-item">
              <div className="nne-source-top">
                <strong>{src.title}</strong>
                <span className={`nne-badge ${isFlagged ? 'nne-badge--warning' : 'nne-badge--verified'}`}>
                  {isFlagged ? (
                    <>
                      <AlertTriangle size={13} aria-hidden="true" />{' '}
                      {!freshness.isVerified ? 'Unverified Material' : 'Stale (>180d)'}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={13} aria-hidden="true" /> Verified Official Source
                    </>
                  )}
                </span>
              </div>

              <div className="nne-source-meta">
                <span>Jurisdiction: {src.jurisdiction}</span> ·{' '}
                <span>Version: {src.sourceVersion}</span> ·{' '}
                <span>Effective: {src.effectiveDate}</span> ·{' '}
                <span>Last verified: {src.lastVerifiedOn}</span>
              </div>

              <p>{src.summary}</p>

              {(freshness.flagReason || src.staleNote) && (
                <p className="nne-stale-note">
                  <strong>Verification Flag:</strong> {src.staleNote || freshness.flagReason}
                </p>
              )}

              {src.url && (
                <div className="nne-source-link-row">
                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="nne-inline-link">
                    Official Reference <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
