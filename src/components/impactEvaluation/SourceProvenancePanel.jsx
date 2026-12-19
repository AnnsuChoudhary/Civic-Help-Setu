import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  isReferenceStale,
  latestVerified,
  summarizeSourceHealth,
} from '../../services/civicImpactEvaluationService';

export default function SourceProvenancePanel({ scenario, isPlainLanguage = false }) {
  const health = summarizeSourceHealth(scenario);
  const refs = scenario.officialReferences || [];

  return (
    <section className="iel-card" aria-labelledby="provenance-heading">
      <h2 id="provenance-heading" className="iel-h2">
        Source Provenance, Jurisdiction & Freshness
      </h2>
      <p className="iel-muted">
        <strong>Jurisdiction:</strong> {scenario.jurisdiction} ·{' '}
        <strong>Source Version:</strong> {scenario.sourceVersion} ·{' '}
        <strong>Effective Date:</strong> {scenario.effectiveDate} ·{' '}
        <strong>Last Checked:</strong> {latestVerified(scenario)}
      </p>

      {health.hasWarnings && (
        <div className="iel-alert-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Source Verification Warning:</strong>{' '}
            {health.staleCount > 0 && `${health.staleCount} stale reference(s) (>180 days old). `}
            {health.unverifiedCount > 0 && `${health.unverifiedCount} unverified local note(s) flagged below. `}
            Always check current official portals before citing rules in real life.
          </div>
        </div>
      )}

      <ul className="iel-ref-list">
        {refs.map((ref) => {
          const stale = isReferenceStale(ref);
          const statusLabel = ref.verificationStatus === 'unverified'
            ? 'Unverified Content'
            : stale
              ? 'Stale — Needs Re-check'
              : 'Verified Reference';
          const badgeClass = ref.verificationStatus === 'unverified'
            ? 'iel-badge-unverified'
            : stale
              ? 'iel-badge-warn'
              : 'iel-badge-verified';

          return (
            <li key={ref.id} className="iel-ref-item">
              <div className="iel-ref-top">
                <strong>{ref.title}</strong>
                <span className={badgeClass}>
                  {ref.verificationStatus === 'verified' && !stale ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={13} aria-hidden="true" />
                  )}{' '}
                  {statusLabel}
                </span>
              </div>
              <p className="iel-muted">
                Jurisdiction: {ref.jurisdiction} · Version: {ref.sourceVersion} · Effective: {ref.effectiveDate} · Checked: {ref.checkedOn}
              </p>
              <p>{isPlainLanguage ? ref.plainLanguageNote : ref.note}</p>
              {ref.url && (
                <a href={ref.url} target="_blank" rel="noopener noreferrer" className="iel-ext-link">
                  <span>Open reference portal</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
