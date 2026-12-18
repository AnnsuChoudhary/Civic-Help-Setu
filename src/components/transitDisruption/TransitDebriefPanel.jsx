import { BookOpen, CheckCircle2, RotateCcw, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { selectPlainOrStandard } from '../../services/transitDisruptionGameService.js';

export default function TransitDebriefPanel({
  debrief,
  nextScenario,
  hintsViewed = 0,
  isPlainLanguage = false,
  onRestart,
}) {
  if (!debrief) return null;

  const pillarCards = [
    {
      key: 'accessibility',
      label: isPlainLanguage ? 'Step-Free Access' : 'Passenger Accessibility',
      value: debrief.pillars.accessibility,
    },
    {
      key: 'connections',
      label: isPlainLanguage ? 'Safe Connections' : 'Connection Reliability',
      value: debrief.pillars.connections,
    },
    {
      key: 'fareProtection',
      label: isPlainLanguage ? 'Fare Protection' : 'Fare & Concession Protection',
      value: debrief.pillars.fareProtection,
    },
    {
      key: 'alertVerification',
      label: isPlainLanguage ? 'Alert Checking' : 'Alert & Source Verification',
      value: debrief.pillars.alertVerification,
    },
  ];

  return (
    <section className="tdg-card" aria-labelledby="tdg-debrief-heading">
      <h2 id="tdg-debrief-heading" className="tdg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 4: Practice Results & Evidence'
          : 'Stage 4: Untimed Learning Debrief & Evidence Review'}
      </h2>

      <div className="tdg-banner tdg-banner--info" role="note">
        <Shield size={18} aria-hidden="true" />
        <div>
          <strong>Non-Competitive Learning Feedback:</strong> {debrief.nonDeterminationNotice}
        </div>
      </div>

      <div className="tdg-subcard">
        <div className="tdg-debrief-hero">
          <div>
            <span className="tdg-muted">Practice Indicator (Untimed)</span>
            <h3 className="tdg-score-heading">{debrief.overallScore} / 100</h3>
            <p className="tdg-block-muted">Hints explored: {hintsViewed}</p>
          </div>
          <p className="tdg-body-text">{debrief.learningSummary}</p>
        </div>

        <div className="tdg-kpi-grid">
          {pillarCards.map((p) => (
            <div key={p.key} className="tdg-kpi">
              <span className="tdg-kpi-label">{p.label}</span>
              <strong className="tdg-kpi-value">{p.value}%</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="tdg-subsection">
        <h3 className="tdg-subheading">
          <CheckCircle2 size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Why Each Decision Matters' : 'Decision Reasoning & Evidence Trace'}
        </h3>
        <div className="tdg-stack">
          <article className="tdg-subcard">
            <h4 className="tdg-card-title">1. Service Alert Verification</h4>
            <ul className="tdg-evidence-list">
              {debrief.alertsEval.items.map((item) => (
                <li key={item.id}>
                  <strong>{item.headline}:</strong> {item.isCorrect ? 'Matched' : 'Review'} — {item.reasoning}{' '}
                  <em>(Ref: {item.ruleSourceId})</em>
                </li>
              ))}
            </ul>
          </article>

          <article className="tdg-subcard">
            <h4 className="tdg-card-title">2. Reroute, Fare & Connection Outcome</h4>
            <p className="tdg-body-text">{debrief.rerouteEval.reasoning}</p>
            <p className="tdg-meta-line">
              Effective fare: INR {debrief.rerouteEval.impact.effectiveFareInr} · Concession fare: INR{' '}
              {debrief.rerouteEval.impact.concessionFareInr} · Estimated time:{' '}
              {debrief.rerouteEval.impact.estimatedTotalMinutes} min · Buffer:{' '}
              {debrief.rerouteEval.impact.connectionBufferMinutes} min
            </p>
          </article>

          <article className="tdg-subcard">
            <h4 className="tdg-card-title">3. Branching Disruption Twist</h4>
            <p className="tdg-body-text">{debrief.branchEval.reasoning}</p>
            {debrief.branchEval.evidencePoints?.length > 0 && (
              <ul className="tdg-evidence-list">
                {debrief.branchEval.evidencePoints.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            )}
          </article>
        </div>
      </div>

      <div className="tdg-subsection">
        <h3 className="tdg-subheading">
          <BookOpen size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Rules Used in This Practice' : 'Cited Rule Sources & Provenance'}
        </h3>
        <ul className="tdg-evidence-list">
          {debrief.citedSources.map((src) => (
            <li key={src.id}>
              <strong>{src.title}</strong> ({src.jurisdiction} · Effective {src.effectiveDate} ·{' '}
              {src.badgeText}):{' '}
              {selectPlainOrStandard(src.summary, src.plainSummary, isPlainLanguage)}
            </li>
          ))}
        </ul>
      </div>

      <div className="tdg-actions-bar">
        <button type="button" className="btn btn-secondary tdg-btn" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          {isPlainLanguage ? 'Play This Level Again' : 'Restart Scenario'}
        </button>

        <div className="tdg-btn-group">
          <Link to="/learn/transit-disruption-game" className="btn btn-secondary tdg-btn">
            {isPlainLanguage ? 'All Levels' : 'All Disruption Levels'}
          </Link>
          {nextScenario && (
            <Link
              to={`/learn/transit-disruption-game/${nextScenario.slug}`}
              className="btn btn-primary tdg-btn"
            >
              {isPlainLanguage
                ? `Try Level ${nextScenario.level}`
                : `Next: Level ${nextScenario.level}`}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
