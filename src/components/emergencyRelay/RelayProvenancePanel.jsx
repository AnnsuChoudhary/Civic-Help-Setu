import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  evaluateSourceFreshness,
  selectPlainOrStandard,
} from '../../services/emergencyRelayGameService.js';

export default function RelayProvenancePanel({
  scenario,
  referenceDate,
  isPlainLanguage = false,
}) {
  if (!scenario) return null;

  return (
    <section
      className="erg-card"
      aria-labelledby="erg-provenance-heading"
    >
      <h2 id="erg-provenance-heading" className="erg-section-title">
        Rule Sources, Jurisdiction &amp; Freshness
      </h2>

      <div className="erg-meta-row" style={{ marginBottom: '0.75rem' }}>
        <span>
          <strong>Jurisdiction:</strong> {scenario.jurisdiction}
        </span>
        <span>
          <strong>Source Version:</strong> <code>{scenario.sourceVersion}</code>
        </span>
        <span>
          <strong>Effective Date:</strong> {scenario.effectiveDate}
        </span>
        <span>
          <strong>Last Verified:</strong> {scenario.lastVerifiedOn}
        </span>
      </div>

      <ul className="erg-source-list">
        {(scenario.ruleSources || []).map((src) => {
          const freshness = evaluateSourceFreshness(src, referenceDate);
          return (
            <li key={src.id} className="erg-source-item">
              <div className="erg-source-header">
                <strong>
                  {selectPlainOrStandard(src.title, src.plainTitle, isPlainLanguage)}
                </strong>
                <div className="erg-badge-group">
                  {freshness.isUnverified ? (
                    <span className="erg-badge erg-badge--unverified">
                      <ShieldAlert size={14} aria-hidden="true" />
                      Unverified Content
                    </span>
                  ) : (
                    <span className="erg-badge erg-badge--verified">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Verified Drill Reference
                    </span>
                  )}
                  {freshness.isStale && (
                    <span className="erg-badge erg-badge--stale">
                      <AlertTriangle size={14} aria-hidden="true" />
                      Stale Source Warning
                    </span>
                  )}
                </div>
              </div>

              <div className="erg-meta-row" style={{ margin: '0.35rem 0' }}>
                <span>Jurisdiction: {src.jurisdiction}</span>
                <span>Version: <code>{src.sourceVersion}</code></span>
                <span>Effective: {src.effectiveDate}</span>
                <span>Verified: {src.lastVerifiedOn}</span>
              </div>

              <p style={{ margin: '0.35rem 0 0' }}>
                {selectPlainOrStandard(src.summary, src.plainSummary, isPlainLanguage)}
              </p>

              {(freshness.isUnverified || freshness.isStale) && freshness.warning && (
                <p className="erg-warning-note" role="note">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>{freshness.warning}</span>
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
