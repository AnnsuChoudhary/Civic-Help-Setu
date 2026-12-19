import { AlertTriangle, CheckCircle2, FileText, ShieldAlert } from 'lucide-react';
import { summarizeSourceHealth } from '../../services/schemeChangeImpactService';

export default function SourceProvenancePanel({
  scenario,
  isPlainLanguage = false,
  referenceDate = '2026-12-18',
}) {
  if (!scenario) return null;
  const health = summarizeSourceHealth(scenario, referenceDate);

  return (
    <section className="sci-card sci-provenance-panel" aria-labelledby="sci-sources-heading">
      <div className="sci-provenance-header">
        <div>
          <h2 id="sci-sources-heading" className="sci-section-heading">
            <FileText size={18} aria-hidden="true" />
            {isPlainLanguage
              ? 'Jurisdiction, Rule Version & Freshness Check'
              : 'Jurisdiction, Version & Rule Source Provenance'}
          </h2>
          <p className="sci-muted-sm">
            <strong>Jurisdiction:</strong> {scenario.jurisdiction} ·{' '}
            <strong>Source Version:</strong> {scenario.sourceVersion} ·{' '}
            <strong>Effective Date:</strong> {scenario.effectiveDate} ·{' '}
            <strong>Last Checked:</strong> {health.latestCheckedOn || scenario.lastReviewedOn}
          </p>
        </div>
        <span className={`sci-status-pill sci-status-${health.overallStatus}`}>
          {health.overallStatus === 'verified' ? (
            <>
              <CheckCircle2 size={14} aria-hidden="true" /> Verified Model Rules
            </>
          ) : health.overallStatus === 'unverified' ? (
            <>
              <ShieldAlert size={14} aria-hidden="true" /> Unverified / Draft Content
            </>
          ) : (
            <>
              <AlertTriangle size={14} aria-hidden="true" /> Stale Reference Warning
            </>
          )}
        </span>
      </div>

      {health.hasUnverified && (
        <div className="sci-alert sci-alert-warning" role="status">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Unverified Content Warning:</strong>{' '}
            {isPlainLanguage
              ? 'Part of this practice scenario uses a draft or unverified circular. Do not treat unverified draft text as a final scheme rule.'
              : 'This scenario contains unverified draft amendment text. Always verify against an officially gazetted scheme notification before advising citizens.'}
          </div>
        </div>
      )}

      {health.hasStale && (
        <div className="sci-alert sci-alert-stale" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Stale Source Warning:</strong>{' '}
            {health.staleSources.length > 0
              ? `${health.staleSources.map((s) => s.referenceCode || s.id).join(', ')} has not been re-verified within 180 days.`
              : 'Scenario review timestamp is older than 180 days and requires re-verification.'}
          </div>
        </div>
      )}

      <ul className="sci-source-list">
        {(scenario.sources || []).map((src) => {
          const isUnverified = src.verificationStatus !== 'verified';
          const isStale = health.staleSources.some((s) => s.id === src.id);
          return (
            <li key={src.id} className="sci-source-item">
              <div className="sci-source-top">
                <strong>
                  {src.referenceCode ? `[${src.referenceCode}] ` : ''}
                  {src.title}
                </strong>
                <div className="sci-source-badges">
                  <span
                    className={`sci-status-tag ${
                      isUnverified ? 'tag-unverified' : 'tag-verified'
                    }`}
                  >
                    {isUnverified ? 'Unverified Draft' : 'Verified'}
                  </span>
                  {isStale && <span className="sci-status-tag tag-stale">Stale (&gt;180d)</span>}
                </div>
              </div>
              <p className="sci-muted-sm">
                Jurisdiction: {src.jurisdiction} · Version: {src.sourceVersion} · Effective:{' '}
                {src.effectiveDate} · Checked: {src.checkedOn}
              </p>
              <p className="sci-source-summary">{src.summary}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
