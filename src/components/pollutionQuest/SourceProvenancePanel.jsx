import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import {
  latestVerified,
  summarizeSourceHealth,
} from '../../services/pollutionEvidenceQuestService.js';

export default function SourceProvenancePanel({
  scenario,
  isPlainLanguage = false,
  isOnline = true,
}) {
  if (!scenario) return null;

  const health = summarizeSourceHealth(scenario.officialReferences || []);
  const latest = latestVerified(scenario);

  return (
    <section className="peq-card peq-provenance" aria-labelledby="peq-provenance-heading">
      <h2 id="peq-provenance-heading" className="peq-section-title">
        Jurisdiction, Source Versions & Verification Status
      </h2>

      <div className="peq-provenance-meta">
        <span>
          <strong>Jurisdiction:</strong> {scenario.jurisdiction}
        </span>
        <span>
          <strong>Scenario Version:</strong> {scenario.sourceVersion} (Effective {scenario.effectiveDate})
        </span>
        <span>
          <strong>Latest Verified Reference:</strong> {latest}
        </span>
      </div>

      {health.hasStaleWarning && (
        <div className="peq-alert peq-alert--warn" role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>
            <strong>Stale-Source Warning:</strong> {health.staleCount} reference(s) in this quest are
            flagged as stale or older than 12 months. Verify current official notifications before citing.
          </span>
        </div>
      )}

      {health.hasUnverifiedWarning && (
        <div className="peq-alert peq-alert--danger" role="status">
          <ShieldAlert size={17} aria-hidden="true" />
          <span>
            <strong>Unverified Content Flagged:</strong> {health.unverifiedCount} item(s) below are
            unverified community posts shown strictly as negative examples—never treat them as verified evidence.
          </span>
        </div>
      )}

      <ul className="peq-ref-list">
        {health.items.map((ref) => {
          const noteText = isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note;
          const badgeClass =
            ref.effectiveStatus === 'verified'
              ? 'peq-badge--ok'
              : ref.effectiveStatus === 'stale'
                ? 'peq-badge--warn'
                : 'peq-badge--danger';
          const badgeLabel =
            ref.effectiveStatus === 'verified'
              ? 'Verified'
              : ref.effectiveStatus === 'stale'
                ? 'Stale — Re-verify'
                : 'UNVERIFIED CONTENT';

          return (
            <li key={ref.id} className={`peq-ref-card is-${ref.effectiveStatus}`}>
              <div className="peq-ref-top">
                <strong>{ref.title}</strong>
                <span className={`peq-badge ${badgeClass}`}>
                  {ref.effectiveStatus === 'verified' ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} aria-hidden="true" />
                  )}
                  {badgeLabel}
                </span>
              </div>
              <div className="peq-ref-meta">
                <span>Jurisdiction: {ref.jurisdiction}</span>
                <span>Version: {ref.sourceVersion}</span>
                <span>Effective: {ref.effectiveDate}</span>
                <span>Checked: {ref.checkedOn}</span>
              </div>
              <p className="peq-ref-note">{noteText}</p>
              {ref.effectiveStatus === 'verified' && ref.url && !ref.url.includes('example.invalid') && (
                <div className="peq-ref-link-row">
                  {isOnline ? (
                    <a href={ref.url} target="_blank" rel="noopener noreferrer" className="peq-ext-link">
                      <span>Open external reference</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="peq-offline-note">External reference link unavailable while offline.</span>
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
