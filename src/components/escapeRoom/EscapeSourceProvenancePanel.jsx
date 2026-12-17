import { AlertTriangle, BookOpenCheck, ExternalLink, ShieldCheck } from 'lucide-react';
import {
  isReferenceStale,
  isReferenceUnverified,
  latestVerified,
  summarizeSourceHealth,
} from '../../services/civicRightsEscapeService';

export default function EscapeSourceProvenancePanel({
  scenario,
  isPlainLanguage = false,
  referenceDate,
}) {
  if (!scenario) return null;
  const now = referenceDate || new Date();
  const health = summarizeSourceHealth(scenario, now);
  const refs = Array.isArray(scenario.references) ? scenario.references : [];

  return (
    <section className="ecr-card" aria-labelledby="ecr-sources-heading">
      <h2 id="ecr-sources-heading" className="ecr-h3">
        <BookOpenCheck size={18} aria-hidden="true" />
        <span>
          {isPlainLanguage ? 'Where These Rules Come From' : 'Verified Legal & Scheme Provenance'}
        </span>
      </h2>

      <dl className="ecr-provenance-meta">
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
        <div className="ecr-alert-banner is-warning" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>
              {isPlainLanguage
                ? 'Source Needs Review:'
                : 'Stale or Unverified Reference Warning:'}
            </strong>{' '}
            {health.unverifiedCount > 0 &&
              `${health.unverifiedCount} reference(s) are marked unverified. `}
            {health.staleCount > 0 &&
              `${health.staleCount} reference(s) have not been re-checked within 180 days. `}
            Always confirm current statutory rules on official government portals before acting.
          </div>
        </div>
      )}

      <ul className="ecr-ref-list">
        {refs.map((ref) => {
          const unverified = isReferenceUnverified(ref);
          const stale = !unverified && isReferenceStale(ref, now);

          return (
            <li key={ref.id} className="ecr-ref-item">
              <div className="ecr-ref-top">
                <strong>{ref.title}</strong>
                {unverified ? (
                  <span className="ecr-pill ecr-pill-danger">Unverified Content</span>
                ) : stale ? (
                  <span className="ecr-pill ecr-pill-warn">Stale (&gt;180d)</span>
                ) : (
                  <span className="ecr-pill ecr-pill-ok">
                    <ShieldCheck size={13} aria-hidden="true" />
                    <span>Verified</span>
                  </span>
                )}
              </div>
              <p className="ecr-muted">
                {ref.authority} · {ref.citation}
              </p>
              <p className="ecr-muted">
                Jurisdiction: {ref.jurisdiction} · Version: {ref.sourceVersion} · Effective:{' '}
                {ref.effectiveDate} · Checked: {ref.checkedOn || 'Not checked'}
              </p>
              {ref.url && (
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ecr-ext-link"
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
