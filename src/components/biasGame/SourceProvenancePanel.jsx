import { AlertTriangle, ExternalLink, ShieldCheck } from 'lucide-react';
import { summarizeSourceHealth } from '../../services/civicBiasInvestigationService';

export default function SourceProvenancePanel({
  scenario,
  isOnline = true,
  isPlainLanguage = false,
}) {
  const health = summarizeSourceHealth(scenario);

  return (
    <section className="bias-game__card" aria-labelledby="bias-sources-heading">
      <div className="bias-game__header-row">
        <h3 id="bias-sources-heading" className="bias-game__section-title">
          Jurisdiction, Source Version & Reference Verification
        </h3>
        <span className="bias-game__badge">
          {scenario.sourceVersion} · Effective {scenario.effectiveDate}
        </span>
      </div>

      <p className="bias-game__muted">
        <strong>Jurisdiction:</strong> {scenario.jurisdiction}
      </p>

      {health.hasWarnings && (
        <div className="bias-game__banner bias-game__banner--warn" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />{' '}
          <strong>Verification Warning:</strong> This case includes{' '}
          {health.staleCount > 0 ? `${health.staleCount} stale reference(s) (>180 days old)` : ''}
          {health.staleCount > 0 && health.unverifiedCount > 0 ? ' and ' : ''}
          {health.unverifiedCount > 0 ? `${health.unverifiedCount} unverified draft reference(s)` : ''}.
          Always check current official circulars before citing outside this simulation.
        </div>
      )}

      <ul className="bias-game__ref-list">
        {health.items.map((ref) => {
          const note = isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note;
          const badgeClass =
            ref.effectiveStatus === 'verified'
              ? 'bias-game__badge--verified'
              : ref.effectiveStatus === 'stale'
                ? 'bias-game__badge--warn'
                : 'bias-game__badge--unverified';
          const statusText =
            ref.effectiveStatus === 'verified'
              ? 'Verified Official Source'
              : ref.effectiveStatus === 'stale'
                ? 'Stale — Needs Re-Check'
                : 'Unverified Content';

          return (
            <li key={ref.id} className="bias-game__ref-item">
              <div className="bias-game__header-row">
                <strong>{ref.title}</strong>
                <span className={`bias-game__badge ${badgeClass}`}>
                  {ref.effectiveStatus === 'verified' ? (
                    <ShieldCheck size={14} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={14} aria-hidden="true" />
                  )}
                  {statusText}
                </span>
              </div>
              <p className="bias-game__muted">
                Version: {ref.sourceVersion} · Jurisdiction: {ref.jurisdiction} · Effective:{' '}
                {ref.effectiveDate} · Last checked: {ref.checkedOn}
              </p>
              <p>{note}</p>
              {ref.url && (
                <p>
                  {isOnline ? (
                    <a
                      href={ref.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bias-game__ext-link"
                    >
                      <span>Open official portal ({ref.url})</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="bias-game__muted">
                      External link ({ref.url}) is unavailable while offline.
                    </span>
                  )}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
