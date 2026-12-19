import { BookOpen, CheckCircle2, RotateCcw, Shield, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { selectPlainOrStandard } from '../../services/supplyChainResilienceService.js';

export default function SupplyChainDebriefPanel({
  debrief,
  nextScenario,
  hintsViewed = 0,
  isPlainLanguage = false,
  onRestart,
}) {
  if (!debrief) return null;

  const pillarCards = [
    {
      key: 'inventoryResilience',
      label: isPlainLanguage ? 'Backup Stock' : 'Inventory Resilience',
      value: debrief.pillars.inventoryResilience,
    },
    {
      key: 'distributionEquity',
      label: isPlainLanguage ? 'Fair Sharing' : 'Distribution Equity',
      value: debrief.pillars.distributionEquity,
    },
    {
      key: 'escalationTiming',
      label: isPlainLanguage ? 'Backup Timing' : 'Escalation & Safeguards',
      value: debrief.pillars.escalationTiming,
    },
    {
      key: 'signalVerification',
      label: isPlainLanguage ? 'Alert Checking' : 'Signal Verification',
      value: debrief.pillars.signalVerification,
    },
  ];

  return (
    <section className="scrg-card" aria-labelledby="scrg-debrief-heading">
      <h2 id="scrg-debrief-heading" className="scrg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 4: Practice Results & Evidence'
          : 'Stage 4: Untimed Learning Debrief & Evidence Review'}
      </h2>

      <div className="scrg-banner scrg-banner--info" role="note">
        <Shield size={18} aria-hidden="true" />
        <div>
          <strong>Non-Competitive Learning Feedback:</strong> {debrief.nonDeterminationNotice}
        </div>
      </div>

      <div className="scrg-banner scrg-banner--warning" role="note">
        <ShieldCheck size={18} aria-hidden="true" />
        <div>
          <strong>Non-Clinical Boundary:</strong> {debrief.nonClinicalNotice}
        </div>
      </div>

      <div className="scrg-subcard">
        <div className="scrg-debrief-hero">
          <div>
            <span className="scrg-muted">Practice Indicator (Untimed)</span>
            <h3 className="scrg-score-heading">{debrief.overallScore} / 100</h3>
            <p className="scrg-block-muted">Hints explored: {hintsViewed}</p>
          </div>
          <p className="scrg-body-text">{debrief.learningSummary}</p>
        </div>

        <div className="scrg-kpi-grid">
          {pillarCards.map((p) => (
            <div key={p.key} className="scrg-kpi">
              <span className="scrg-kpi-label">{p.label}</span>
              <strong className="scrg-kpi-value">{p.value}%</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="scrg-subsection">
        <h3 className="scrg-subheading">
          <CheckCircle2 size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Why Each Decision Matters' : 'Decision Reasoning & Evidence Trace'}
        </h3>
        <div className="scrg-stack">
          <article className="scrg-subcard">
            <h4 className="scrg-card-title">1. Supply Signal & Rumor Audit</h4>
            <ul className="scrg-evidence-list">
              {debrief.signalsEval.items.map((item) => (
                <li key={item.id}>
                  <strong>{item.headline}:</strong> {item.isCorrect ? 'Matched' : 'Review'} —{' '}
                  {item.reasoning} <em>(Ref: {item.ruleSourceId})</em>
                </li>
              ))}
            </ul>
          </article>

          <article className="scrg-subcard">
            <h4 className="scrg-card-title">2. Inventory Reserve, Equity & Escalation</h4>
            <p className="scrg-body-text">{debrief.distributionEval.reasoning}</p>
            <p className="scrg-meta-line">
              Dispatched: {debrief.distributionEval.metrics.totalAllocated} /{' '}
              {debrief.distributionEval.metrics.availableUnits} · Remaining reserve:{' '}
              {debrief.distributionEval.metrics.remainingReserve} · Escalation unlocked:{' '}
              +{debrief.distributionEval.metrics.unlockedReserveUnits} · Days of cover:{' '}
              {debrief.distributionEval.metrics.daysOfCover} · Weighted equity:{' '}
              {debrief.distributionEval.metrics.weightedCoveragePct}%
            </p>
          </article>

          <article className="scrg-subcard">
            <h4 className="scrg-card-title">3. Branching Disruption Twist</h4>
            <p className="scrg-body-text">{debrief.branchEval.reasoning}</p>
            {debrief.branchEval.evidencePoints?.length > 0 && (
              <ul className="scrg-evidence-list">
                {debrief.branchEval.evidencePoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>

      <div className="scrg-subsection">
        <h3 className="scrg-subheading">
          <BookOpen size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Rules Used in This Practice' : 'Cited Rule Sources & Provenance'}
        </h3>
        <ul className="scrg-evidence-list">
          {debrief.sourceHealth.sources.map((src) => (
            <li key={src.id}>
              <strong>{src.title}</strong> ({src.jurisdiction} · Effective {src.effectiveDate} ·{' '}
              {src.badgeText}):{' '}
              {selectPlainOrStandard(src.summary, src.plainSummary, isPlainLanguage)}
            </li>
          ))}
        </ul>
      </div>

      <div className="scrg-actions">
        <button type="button" className="btn btn-secondary scrg-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" /> Play Level Again
        </button>
        {nextScenario ? (
          <Link
            to={`/learn/supply-chain-resilience-game/${nextScenario.slug}`}
            className="btn btn-primary scrg-btn"
          >
            Next Level: {selectPlainOrStandard(nextScenario.levelLabel, nextScenario.plainLevelLabel, isPlainLanguage)}
          </Link>
        ) : (
          <Link to="/learn/supply-chain-resilience-game" className="btn btn-primary scrg-btn">
            Back to All Supply Chain Levels
          </Link>
        )}
      </div>
    </section>
  );
}
