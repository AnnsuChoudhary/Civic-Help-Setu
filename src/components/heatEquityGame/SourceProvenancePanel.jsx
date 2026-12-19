import { AlertTriangle, BookOpen, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  isReferenceStale,
  latestVerified,
  summarizeSourceHealth,
} from '../../services/heatEquityDetectiveService';

export default function SourceProvenancePanel({ scenario, isPlainLanguage = false }) {
  if (!scenario) return null;
  const health = summarizeSourceHealth(scenario);
  const lastCheck = latestVerified(scenario);

  return (
    <section
      className="he-card he-provenance-card"
      aria-labelledby="provenance-heading"
    >
      <div className="he-provenance-head">
        <h2 id="provenance-heading" className="he-section-title">
          <BookOpen size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Where These Rules & Maps Come From' : 'Jurisdiction, Versioning & Source Provenance'}
        </h2>
      </div>

      <dl className="he-provenance-meta">
        <div>
          <dt>Jurisdiction</dt>
          <dd>{scenario.jurisdiction}</dd>
        </div>
        <div>
          <dt>Source Version</dt>
          <dd>{scenario.sourceVersion}</dd>
        </div>
        <div>
          <dt>Effective Date</dt>
          <dd>{scenario.effectiveDate}</dd>
        </div>
        <div>
          <dt>Last Checked</dt>
          <dd>{lastCheck}</dd>
        </div>
      </dl>

      <p className="he-muted">{scenario.fictionalNotice}</p>

      {health.hasWarnings && (
        <div className="he-alert he-alert--warning" role="alert">
          <AlertTriangle size={16} aria-hidden="true" />
          <span>
            Source notice: {health.unverifiedCount} unverified and {health.staleCount} stale reference(s) (&gt;180 days since check). Confirm real local circulars before operational decisions.
          </span>
        </div>
      )}

      <ul className="he-ref-list">
        {(scenario.officialReferences || []).map((ref) => {
          const stale = isReferenceStale(ref);
          const status =
            ref.verificationStatus === 'unverified'
              ? 'unverified'
              : stale
                ? 'stale'
                : 'verified';

          return (
            <li key={ref.id} className="he-ref-item">
              <div className="he-ref-item__top">
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="he-ref-link"
                >
                  <span>{ref.title}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>

                <span className={`he-status-badge he-status-badge--${status}`}>
                  {status === 'verified' ? (
                    <CheckCircle2 size={12} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={12} aria-hidden="true" />
                  )}
                  <span>
                    {status === 'verified'
                      ? 'Verified Reference'
                      : status === 'unverified'
                        ? 'Unverified Content'
                        : 'Stale (>180d)'}
                  </span>
                </span>
              </div>

              <div className="he-ref-item__meta">
                <span>Jurisdiction: {ref.jurisdiction}</span>
                <span>Version: {ref.sourceVersion}</span>
                <span>Effective: {ref.effectiveDate}</span>
                <span>Checked: {ref.checkedOn}</span>
              </div>

              <p className="he-muted">
                {isPlainLanguage && ref.plainLanguageNote ? ref.plainLanguageNote : ref.note}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
