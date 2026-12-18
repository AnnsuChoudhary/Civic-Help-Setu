import { AlertTriangle, BookOpenCheck, ExternalLink, ShieldCheck } from 'lucide-react';
import {
  isReferenceStale,
  isReferenceUnverified,
  latestVerified,
  summarizeSourceHealth,
} from '../../services/communityMediationService';

export default function MediationProvenancePanel({
  scenario,
  isPlainLanguage = false,
  referenceDate,
}) {
  if (!scenario) return null;

  const now = referenceDate || new Date();
  const health = summarizeSourceHealth(scenario, now);
  const refs = Array.isArray(scenario.references) ? scenario.references : [];

  return (
    <section className="cma-card" aria-labelledby="cma-provenance-heading">
      <h2 id="cma-provenance-heading" className="cma-h3">
        <BookOpenCheck size={18} aria-hidden="true" />
        <span>
          {isPlainLanguage ? 'Official Rules & Source Checks' : 'Jurisdiction & Official-Source Provenance'}
        </span>
      </h2>

      <dl className="cma-provenance-meta">
        <div>
          <dt>{isPlainLanguage ? 'Area Covered' : 'Jurisdiction'}</dt>
          <dd>{scenario.jurisdiction}</dd>
        </div>
        <div>
          <dt>{isPlainLanguage ? 'Rule Version' : 'Source Version'}</dt>
          <dd>{scenario.sourceVersion}</dd>
        </div>
        <div>
          <dt>{isPlainLanguage ? 'Start Date' : 'Effective Date'}</dt>
          <dd>{scenario.effectiveDate}</dd>
        </div>
        <div>
          <dt>{isPlainLanguage ? 'Last Checked' : 'Last Verified'}</dt>
          <dd>{latestVerified(scenario)}</dd>
        </div>
      </dl>

      {health.hasWarnings && (
        <div className="cma-alert-banner is-warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {isPlainLanguage
                ? 'Source Check Alert:'
                : 'Stale or Unverified Material Flagged:'}
            </strong>{' '}
            {health.unverifiedCount > 0 &&
              `${health.unverifiedCount} reference(s) are flagged as unverified material. `}
            {health.staleCount > 0 &&
              `${health.staleCount} reference(s) were checked over 180 days ago and need re-verification. `}
            Never treat unverified flyers or stale rules as binding law.
          </div>
        </div>
      )}

      <ul className="cma-ref-list">
        {refs.map((ref) => {
          const unverified = isReferenceUnverified(ref);
          const stale = !unverified && isReferenceStale(ref, now);

          return (
            <li key={ref.id} className="cma-ref-item">
              <div className="cma-ref-top">
                <strong>{ref.title}</strong>
                {unverified ? (
                  <span className="cma-pill cma-pill-danger">Unverified Material</span>
                ) : stale ? (
                  <span className="cma-pill cma-pill-warn">Stale (&gt;180d)</span>
                ) : (
                  <span className="cma-pill cma-pill-ok">
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Verified</span>
                  </span>
                )}
              </div>
              <p className="cma-muted">
                {ref.authority} · {ref.citation}
              </p>
              <p className="cma-muted">
                Jurisdiction: {ref.jurisdiction} · Version: {ref.sourceVersion} · Effective:{' '}
                {ref.effectiveDate} · Checked: {ref.checkedOn || 'Not checked'}
              </p>
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cma-ext-link"
                >
                  <span>{isPlainLanguage ? 'Open official website' : 'Official reference portal'}</span>
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
