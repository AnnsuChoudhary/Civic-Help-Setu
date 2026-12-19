import { AlertTriangle, CheckCircle2, ExternalLink, ShieldAlert } from 'lucide-react';
import {
  latestVerified,
  summarizeSourceHealth,
} from '../../services/dataInteropQuestService.js';

export default function InteropProvenancePanel({
  scenario,
  isPlainLanguage = false,
  isOnline = true,
  referenceDate,
}) {
  if (!scenario) return null;

  const health = summarizeSourceHealth(scenario.officialReferences || [], referenceDate);
  const latest = latestVerified(scenario);

  return (
    <section className="diq-card diq-provenance" aria-labelledby="diq-provenance-heading">
      <h2 id="diq-provenance-heading" className="diq-section-title">
        Jurisdiction, Source Versions &amp; Provenance Status
      </h2>

      <div className="diq-provenance-meta">
        <span>
          <strong>Jurisdiction:</strong> {scenario.jurisdiction}
        </span>
        <span>
          <strong>Scenario Version:</strong> {scenario.sourceVersion} (Effective {scenario.effectiveDate})
        </span>
        <span>
          <strong>Data Version:</strong> {scenario.dataVersion} · Schema {scenario.schemaVersion}
        </span>
        <span>
          <strong>Latest Verified Reference:</strong> {latest}
        </span>
      </div>

      {Array.isArray(scenario.departments) && scenario.departments.length > 0 && (
        <div className="diq-custodian-strip">
          {scenario.departments.map((dept) => (
            <div key={dept.id} className="diq-custodian-chip">
              <strong>{dept.name}</strong> ({dept.systemVersion}) — {dept.role}
            </div>
          ))}
        </div>
      )}

      {health.hasStaleWarning && (
        <div className="diq-alert diq-alert--warn" role="status">
          <AlertTriangle size={17} aria-hidden="true" />
          <span>
            <strong>Stale-Source Warning:</strong> {health.staleCount} reference(s) in this level
            are marked stale or older than 12 months. Re-verify active department circulars before
            relying on them.
          </span>
        </div>
      )}

      {health.hasUnverifiedWarning && (
        <div className="diq-alert diq-alert--danger" role="status">
          <ShieldAlert size={17} aria-hidden="true" />
          <span>
            <strong>Unverified Content Flagged:</strong> {health.unverifiedCount} item(s) below are
            unverified external posts shown strictly as negative examples—never merge official
            records from unverified claims.
          </span>
        </div>
      )}

      <ul className="diq-ref-list">
        {health.items.map((ref) => {
          const noteText = isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note;
          const badgeClass =
            ref.effectiveStatus === 'verified'
              ? 'diq-badge--ok'
              : ref.effectiveStatus === 'stale'
                ? 'diq-badge--warn'
                : 'diq-badge--danger';
          const badgeLabel =
            ref.effectiveStatus === 'verified'
              ? 'Verified'
              : ref.effectiveStatus === 'stale'
                ? 'Stale — Re-verify'
                : 'UNVERIFIED CONTENT';

          return (
            <li key={ref.id} className={`diq-ref-card is-${ref.effectiveStatus}`}>
              <div className="diq-ref-top">
                <strong>{ref.title}</strong>
                <span className={`diq-badge ${badgeClass}`}>
                  {ref.effectiveStatus === 'verified' ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} aria-hidden="true" />
                  )}
                  {badgeLabel}
                </span>
              </div>
              <div className="diq-ref-meta">
                <span>Jurisdiction: {ref.jurisdiction}</span>
                <span>Version: {ref.sourceVersion}</span>
                <span>Effective: {ref.effectiveDate}</span>
                <span>Checked: {ref.checkedOn}</span>
              </div>
              <p className="diq-ref-note">{noteText}</p>
              {ref.effectiveStatus === 'verified' && ref.url && !ref.url.includes('example.invalid') && (
                <div className="diq-ref-link-row">
                  {isOnline ? (
                    <a href={ref.url} target="_blank" rel="noopener noreferrer" className="diq-ext-link">
                      <span>Open official reference</span>
                      <ExternalLink size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="diq-offline-note">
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
