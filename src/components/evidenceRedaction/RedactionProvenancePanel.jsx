import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import {
  DEFAULT_AS_OF_DATE,
  isReferenceStale,
  latestVerified,
  summarizeSourceHealth,
} from '../../services/evidenceRedactionService';

export default function RedactionProvenancePanel({
  scenario,
  isPlainLanguage = false,
  isOnline = true,
  asOfDate = DEFAULT_AS_OF_DATE,
}) {
  const health = summarizeSourceHealth(scenario, asOfDate);

  return (
    <section aria-labelledby="redaction-provenance-heading" className="redaction-puzzle__card">
      <h2 id="redaction-provenance-heading" style={{ fontSize: '1.12rem', marginTop: 0 }}>
        Jurisdiction &amp; Official-Source Provenance
      </h2>
      <p style={{ margin: '0.25rem 0' }}>
        <strong>Jurisdiction:</strong> {scenario.jurisdiction}
      </p>
      <p style={{ margin: '0.25rem 0' }}>
        <strong>Source Version:</strong> {scenario.sourceVersion} &middot;{' '}
        <strong>Effective Date:</strong> {scenario.effectiveDate} &middot;{' '}
        <strong>Last Verified:</strong> {latestVerified(scenario)}
      </p>

      {health.hasFlaggedSources && (
        <div className="redaction-puzzle__banner redaction-puzzle__banner--warn" role="note">
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <AlertTriangle size={16} aria-hidden="true" />
            Stale or Unverified Reference Flagged ({health.staleCount} stale, {health.unverifiedCount} unverified)
          </strong>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.9rem' }}>
            Flagged sources are included for verification training only. Outbound links are disabled on unverified material.
          </p>
        </div>
      )}

      {!isOnline && (
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Offline mode active: built-in scenario texts work offline, while external official URLs require internet access.
        </p>
      )}

      <ul style={{ listStyle: 'none', padding: 0, margin: '0.75rem 0 0' }}>
        {scenario.officialReferences.map((ref) => {
          const isUnverified = ref.verificationStatus === 'unverified';
          const stale = !isUnverified && isReferenceStale(ref, asOfDate);
          const badgeClass = isUnverified
            ? 'redaction-puzzle__badge redaction-puzzle__badge--unverified'
            : stale
              ? 'redaction-puzzle__badge redaction-puzzle__badge--stale'
              : 'redaction-puzzle__badge redaction-puzzle__badge--verified';

          const statusLabel = isUnverified
            ? 'Unverified Content (Flagged)'
            : stale
              ? 'Stale Reference (Flagged)'
              : 'Verified Official Reference';

          return (
            <li key={ref.id || ref.title} className="redaction-puzzle__card" style={{ margin: '0.6rem 0' }}>
              <div className="redaction-puzzle__header-row">
                <div>
                  {isUnverified || !ref.url ? (
                    <strong>{ref.title}</strong>
                  ) : (
                    <a
                      href={ref.url}
                      rel="noopener noreferrer"
                      target="_blank"
                      style={{ fontWeight: 700, textDecoration: 'underline' }}
                    >
                      {ref.title}{' '}
                      <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                    </a>
                  )}
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Authority: {ref.authority} &middot; Jurisdiction: {ref.jurisdiction} &middot; Version: {ref.sourceVersion}
                  </p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Effective: {ref.effectiveDate} &middot; Checked: {ref.checkedOn}
                  </p>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                    {isPlainLanguage ? ref.plainLanguageNote || ref.note : ref.note}
                  </p>
                  {(stale || isUnverified) && ref.staleNote && (
                    <p style={{ margin: '0.3rem 0 0', fontSize: '0.88rem' }}>
                      <strong>Flag Reason:</strong> {ref.staleNote}
                    </p>
                  )}
                </div>
                <span className={badgeClass}>
                  {isUnverified || stale ? (
                    <AlertTriangle size={13} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  )}
                  {statusLabel}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
