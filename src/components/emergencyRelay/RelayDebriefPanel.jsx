import { AlertTriangle, BookOpen, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import { selectPlainOrStandard } from '../../services/emergencyRelayGameService.js';

export default function RelayDebriefPanel({
  scenario,
  debrief,
  reflectionNote,
  onRestart,
  onBackToIndex,
  isPlainLanguage = false,
}) {
  if (!debrief) return null;
  const { metrics, practiceBand, evidenceCitations, sourceWarnings, nonDeterminationNotice } = debrief;

  return (
    <section className="erg-card" aria-labelledby="erg-debrief-heading">
      <h2 id="erg-debrief-heading" className="erg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 4: Practice Results & Rule Explanations'
          : 'Stage 4: Simulation Debrief, Outcomes & Cited Rules'}
      </h2>

      <div className="erg-banner erg-banner--info" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>Untimed Non-Competitive Practice:</strong> {nonDeterminationNotice}
        </div>
      </div>

      <div className="erg-subcard">
        <h3 className="erg-subheading" style={{ marginTop: 0 }}>
          {selectPlainOrStandard(practiceBand.label, practiceBand.plainLabel, isPlainLanguage)}
        </h3>
        <p style={{ margin: '0.35rem 0 0.75rem' }}>{practiceBand.summary}</p>

        <div className="erg-metrics-grid" role="region" aria-label="Simulation practice indicators">
          <div className="erg-metric-box">
            <span className="erg-metric-label">Simulated Reach</span>
            <strong className="erg-metric-value">{metrics.reach}%</strong>
          </div>
          <div className="erg-metric-box">
            <span className="erg-metric-label">Clarity</span>
            <strong className="erg-metric-value">{metrics.clarity}%</strong>
          </div>
          <div className="erg-metric-box">
            <span className="erg-metric-label">Timing</span>
            <strong className="erg-metric-value">{metrics.timing}%</strong>
          </div>
          <div className="erg-metric-box">
            <span className="erg-metric-label">Misinformation Resilience</span>
            <strong className="erg-metric-value">{metrics.misinformationResilience}%</strong>
          </div>
        </div>
      </div>

      {reflectionNote && (
        <div className="erg-subcard" style={{ marginTop: '0.75rem' }}>
          <h3 className="erg-subheading" style={{ marginTop: 0 }}>Your Practice Note</h3>
          <p style={{ margin: 0 }}>{reflectionNote}</p>
        </div>
      )}

      {sourceWarnings.length > 0 && (
        <div className="erg-banner erg-banner--warning" role="note">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Unverified or Stale References Flagged in This Scenario:</strong>
            <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
              {sourceWarnings.map(({ source, freshness }) => (
                <li key={source.id}>
                  <strong>{selectPlainOrStandard(source.title, source.plainTitle, isPlainLanguage)}</strong>{' '}
                  ({source.jurisdiction} · <code>{source.sourceVersion}</code> · Verified {source.lastVerifiedOn}):{' '}
                  {freshness.warning}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <div className="erg-subcard" style={{ marginTop: '0.75rem' }}>
        <h3 className="erg-subheading" style={{ marginTop: 0 }}>
          <BookOpen size={16} aria-hidden="true" />
          Every Outcome Explained With Rule Citations
        </h3>
        <ul className="erg-list-plain">
          {evidenceCitations.map((entry, index) => (
            <li key={`${entry.stage}-${entry.label}-${index}`} className="erg-citation-item">
              <div className="erg-meta-row">
                <span className="erg-badge">{entry.stage}</span>
                <span className="erg-badge erg-badge--verified">
                  <CheckCircle2 size={12} aria-hidden="true" />
                  {entry.outcome}
                </span>
                {entry.freshness?.isUnverified && (
                  <span className="erg-badge erg-badge--unverified">Unverified Content</span>
                )}
                {entry.freshness?.isStale && (
                  <span className="erg-badge erg-badge--stale">Stale Source</span>
                )}
              </div>
              <p style={{ margin: '0.4rem 0 0.25rem' }}>
                {selectPlainOrStandard(entry.explanation, entry.plainExplanation, isPlainLanguage)}
              </p>
              {entry.ruleSource && (
                <p className="erg-citation" style={{ margin: 0 }}>
                  Rule Source: {selectPlainOrStandard(entry.ruleSource.title, entry.ruleSource.plainTitle, isPlainLanguage)} ·{' '}
                  {entry.ruleSource.jurisdiction} · Version <code>{entry.ruleSource.sourceVersion}</code> · Effective{' '}
                  {entry.ruleSource.effectiveDate}
                </p>
              )}
            </li>
          ))}
        </ul>
      </div>

      <div className="erg-actions">
        <button type="button" className="btn btn-primary erg-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Restart {scenario?.title}
        </button>
        <button type="button" className="btn btn-secondary erg-btn" onClick={onBackToIndex}>
          Choose another scenario
        </button>
      </div>
    </section>
  );
}
