import { AlertTriangle, CheckCircle2, ExternalLink } from 'lucide-react';
import { isReferenceStale, latestVerified, summarizeSourceHealth } from '../../services/civicForensicsLabService';

export default function SourceProvenanceSection({ scenario, isOnline = true, asOfDate = '2026-12-17' }) {
  const health = summarizeSourceHealth(scenario, asOfDate);

  return (
    <section aria-labelledby="forensics-sources-heading" className="forensics-lab__card">
      <h2 id="forensics-sources-heading" style={{ fontSize: '1.15rem', marginTop: 0 }}>
        Official-Source References &amp; Provenance
      </h2>
      <p style={{ margin: '0.25rem 0' }}>
        <strong>Jurisdiction:</strong> {scenario.jurisdiction}
      </p>
      <p style={{ margin: '0.25rem 0' }}>
        <strong>Scenario Effective Date:</strong> {scenario.effectiveDate} &middot;{' '}
        <strong>Last Verified:</strong> {latestVerified(scenario)}
      </p>

      {health.hasFlaggedSources && (
        <div className="forensics-lab__banner forensics-lab__banner--warn" role="note">
          <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
            <AlertTriangle size={16} aria-hidden="true" />
            Stale or Unverified References Flagged ({health.staleCount} stale, {health.unverifiedCount} unverified)
          </strong>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
            Flagged sources below are retained for forensic comparison only and must not be relied on as active authority.
          </p>
        </div>
      )}

      {!isOnline && (
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          You are currently offline. External government links require an internet connection to open.
        </p>
      )}

      <ul style={{ listStyle: 'none', padding: 0, margin: '0.75rem 0 0' }}>
        {scenario.officialReferences.map((ref) => {
          const isUnverified = ref.verificationStatus === 'unverified';
          const stale = !isUnverified && isReferenceStale(ref, asOfDate);
          const badgeClass = isUnverified
            ? 'forensics-lab__badge forensics-lab__badge--unverified'
            : stale
              ? 'forensics-lab__badge forensics-lab__badge--stale'
              : 'forensics-lab__badge forensics-lab__badge--verified';

          const statusText = isUnverified
            ? 'Unverified Source (Flagged)'
            : stale
              ? 'Stale Reference (Flagged)'
              : 'Verified Official Reference';

          return (
            <li key={`${ref.label}-${ref.effectiveDate}`} className="forensics-lab__card" style={{ margin: '0.6rem 0' }}>
              <div className="forensics-lab__header-row">
                <div>
                  {isUnverified ? (
                    <strong>{ref.label}</strong>
                  ) : (
                    <a href={ref.url} rel="noopener noreferrer" target="_blank" style={{ fontWeight: 700, textDecoration: 'underline' }}>
                      {ref.label} <ExternalLink size={14} aria-hidden="true" style={{ verticalAlign: 'middle' }} />
                    </a>
                  )}
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Authority: {ref.authority} &middot; Jurisdiction: {ref.jurisdiction}
                  </p>
                  <p style={{ margin: '0.2rem 0 0', fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Effective: {ref.effectiveDate} &middot; Checked: {ref.checkedOn}
                  </p>
                  {(stale || isUnverified) && ref.staleNote && (
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.88rem' }}>
                      <strong>Flag note:</strong> {ref.staleNote}
                    </p>
                  )}
                </div>
                <span className={badgeClass}>
                  {isUnverified || stale ? (
                    <AlertTriangle size={13} aria-hidden="true" />
                  ) : (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  )}
                  {statusText}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
