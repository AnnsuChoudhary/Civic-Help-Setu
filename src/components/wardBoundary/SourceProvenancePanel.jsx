import { AlertTriangle, CheckCircle2, FileText, ShieldAlert } from 'lucide-react';
import { summarizeSourceHealth } from '../../services/wardBoundarySimulatorService';

export default function SourceProvenancePanel({
  scenario,
  isPlainLanguage = false,
  referenceDate = '2026-12-17',
}) {
  if (!scenario) return null;
  const health = summarizeSourceHealth(scenario, referenceDate);

  return (
    <section className="wb-card wb-provenance-panel" aria-labelledby="wb-sources-heading">
      <div className="wb-provenance-header">
        <div>
          <h2 id="wb-sources-heading" className="wb-section-heading">
            <FileText size={18} aria-hidden="true" />
            {isPlainLanguage
              ? 'Rules & Version Details (Fictional Examples)'
              : 'Jurisdiction, Version & Rule Provenance'}
          </h2>
          <p className="wb-muted-sm">
            <strong>Jurisdiction:</strong> {scenario.jurisdiction} ·{' '}
            <strong>Source Version:</strong> {scenario.sourceVersion} ·{' '}
            <strong>Effective Date:</strong> {scenario.effectiveDate} ·{' '}
            <strong>Last Checked:</strong> {health.latestCheckedOn || scenario.lastReviewedOn}
          </p>
        </div>
        <span className={`wb-status-pill wb-status-${health.overallStatus}`}>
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
        <div className="wb-alert wb-alert-warning" role="status">
          <ShieldAlert size={18} aria-hidden="true" />
          <div>
            <strong>Unverified Content Warning:</strong>{' '}
            {isPlainLanguage
              ? 'Part of this practice scenario uses a draft or unverified notice. Never treat unverified draft lines as final legal boundaries.'
              : 'This scenario includes unverified or draft notification material. Verify against a gazetted municipal order before relying on similar transitions.'}
          </div>
        </div>
      )}

      {health.hasStale && (
        <div className="wb-alert wb-alert-stale" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Stale Source Warning:</strong>{' '}
            {health.staleSources.length > 0
              ? `${health.staleSources.map((s) => s.referenceCode || s.id).join(', ')} has not been verified within 180 days.`
              : 'Scenario review date is older than 180 days and requires re-verification.'}
          </div>
        </div>
      )}

      <ul className="wb-source-list">
        {(scenario.sources || []).map((src) => {
          const isUnverified = src.verificationStatus !== 'verified';
          const isStale = health.staleSources.some((s) => s.id === src.id);
          return (
            <li key={src.id} className="wb-source-item">
              <div className="wb-source-top">
                <strong>
                  {src.referenceCode ? `[${src.referenceCode}] ` : ''}
                  {src.title}
                </strong>
                <div className="wb-source-badges">
                  <span
                    className={`wb-status-tag ${
                      isUnverified ? 'tag-unverified' : 'tag-verified'
                    }`}
                  >
                    {isUnverified ? 'Unverified Draft' : 'Verified'}
                  </span>
                  {isStale && <span className="wb-status-tag tag-stale">Stale (&gt;180d)</span>}
                </div>
              </div>
              <p className="wb-muted-sm">
                Jurisdiction: {src.jurisdiction} · Version: {src.sourceVersion} · Effective:{' '}
                {src.effectiveDate} · Checked: {src.checkedOn}
              </p>
              <p className="wb-source-summary">{src.summary}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
