import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import {
  latestVerified,
  summarizeSourceHealth,
} from '../../services/translationTournamentService.js';

export default function SourceProvenancePanel({
  scenario,
  isPlainLanguage = false,
  isOnline = true,
}) {
  if (!scenario) return null;

  const health = summarizeSourceHealth(scenario.officialReferences || []);
  const latest = latestVerified(scenario);

  return (
    <section className="tqt-card tqt-provenance" aria-labelledby="tqt-provenance-heading">
      <h2 id="tqt-provenance-heading" className="tqt-section-title">
        Jurisdiction, Source Versions & Verification Status
      </h2>

      <div className="tqt-provenance-meta">
        <span>
          <strong>Jurisdiction:</strong> {scenario.jurisdiction}
        </span>
        <span>
          <strong>Source Version:</strong> {scenario.sourceVersion} (Effective{' '}
          {scenario.effectiveDate})
        </span>
        <span>
          <strong>Latest Verified Reference:</strong> {latest}
        </span>
      </div>

      {health.hasStaleWarning && (
        <div className="tqt-alert tqt-alert--warn" role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>
            <strong>Stale-Source Warning:</strong> {health.staleCount} reference(s) in this
            scenario are flagged as stale or older than 12 months. Verify current official notices
            before relying on them.
          </span>
        </div>
      )}

      {health.hasUnverifiedWarning && (
        <div className="tqt-alert tqt-alert--danger" role="status">
          <ShieldAlert size={17} aria-hidden="true" />
          <span>
            <strong>Unverified Content Flagged:</strong> {health.unverifiedCount} item(s) below are
            unverified claims shown strictly as negative examples—never treat them as verified
            official guidance.
          </span>
        </div>
      )}

      <ul className="tqt-ref-list">
        {health.items.map((ref) => {
          const noteText = isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note;
          const badgeClass =
            ref.effectiveStatus === 'verified'
              ? 'tqt-badge--ok'
              : ref.effectiveStatus === 'stale'
                ? 'tqt-badge--warn'
                : 'tqt-badge--danger';
          const badgeLabel =
            ref.effectiveStatus === 'verified'
              ? 'Verified'
              : ref.effectiveStatus === 'stale'
                ? 'Stale — Re-verify'
                : 'UNVERIFIED CONTENT';

          return (
            <li key={ref.id} className={`tqt-ref-card is-${ref.effectiveStatus}`}>
              <div className="tqt-ref-top">
                <strong>{ref.title}</strong>
                <span className={`tqt-badge ${badgeClass}`}>
                  {ref.effectiveStatus === 'verified' ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} aria-hidden="true" />
                  )}
                  {badgeLabel}
                </span>
              </div>
              <div className="tqt-ref-meta">
                <span>Jurisdiction: {ref.jurisdiction}</span>
                <span>Version: {ref.sourceVersion}</span>
                <span>Effective: {ref.effectiveDate}</span>
                <span>Checked: {ref.checkedOn}</span>
              </div>
              <p className="tqt-ref-note">{noteText}</p>
              {ref.effectiveStatus === 'verified' && ref.url && !ref.url.includes('example.invalid') && (
                <div className="tqt-ref-link-row">
                  {isOnline ? (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="tqt-ext-link"
                    >
                      <span>Open official reference</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="tqt-offline-note">
                      External reference link unavailable while offline.
                    </span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
