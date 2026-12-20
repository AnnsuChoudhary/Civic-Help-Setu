import { RotateCcw, Award } from 'lucide-react';

export default function BudgetDebriefPanel({
  scenario,
  debrief,
  onRestart,
  onSwitchScenario,
  allScenarios,
  headingRef,
}) {
  if (!debrief) return null;

  return (
    <section className="cb-card" aria-labelledby="cb-stage-heading">
      <div className="cb-stage-header">
        <div>
          <span className="cb-stage-kicker">Assembly Complete · Untimed Non-Competitive Reflection</span>
          <h2 id="cb-stage-heading" ref={headingRef} tabIndex="-1" className="cb-stage-title">
            Ward Budget Practice Reflection &amp; Transparent Decision Log
          </h2>
        </div>
        <div className="cb-score-chip" aria-label={`Practice Index ${debrief.practiceIndex} out of 100`}>
          <Award size={18} aria-hidden="true" />
          <span>Practice Index</span>
          <strong>{debrief.practiceIndex}/100</strong>
        </div>
      </div>

      <dl className="cb-debrief-dimensions">
        <div>
          <dt>Scrutiny Alignment</dt>
          <dd>{debrief.scrutiny.score}/100</dd>
        </div>
        <div>
          <dt>Ward Budget Discipline</dt>
          <dd>
            ₹{debrief.allocation.totalCostLakhs}L / ₹{debrief.allocation.budgetLakhs}L
          </dd>
        </div>
        <div>
          <dt>Avg Equity Impact</dt>
          <dd>{debrief.allocation.avgEquityScore}/100</dd>
        </div>
        <div>
          <dt>Anonymous Ballot Slip</dt>
          <dd>{debrief.ballot.receiptCode || 'Not cast'}</dd>
        </div>
      </dl>

      <div className="cb-takeaway-box">
        <h3 className="cb-subhead">Key Assembly Takeaways</h3>
        <ul>
          {debrief.takeaways.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      <h3 className="cb-subhead">Transparent Decision Log &amp; Evidence Citations</h3>
      <ol className="cb-log-list">
        {debrief.decisionLog.map((entry) => (
          <li key={entry.round} className="cb-log-item">
            <div className="cb-outcome-top">
              <strong>
                Round {entry.round}: {entry.actionLabel}
              </strong>
              <span className="cb-badge cb-badge--neutral">{entry.nonBindingNote}</span>
            </div>
            <p>{entry.summary}</p>
            {entry.evidenceIds.length > 0 && (
              <p className="cb-muted">Supporting evidence IDs: {entry.evidenceIds.join(', ')}</p>
            )}
            {entry.citations.length > 0 && (
              <p className="cb-citation-line">Rule &amp; cost citations: {entry.citations.join(' | ')}</p>
            )}
          </li>
        ))}
      </ol>

      <div className="cb-disclaimer-box" role="note">
        <strong>Non-Determination Notice:</strong> {debrief.nonDeterminationNotice}
      </div>

      <div className="cb-stage-actions">
        <button type="button" className="cb-btn cb-btn--primary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Play {scenario.fictionalWard} Again
        </button>

        {allScenarios
          .filter((s) => s.id !== scenario.id)
          .map((other) => (
            <button
              key={other.id}
              type="button"
              className="cb-btn cb-btn--secondary"
              onClick={() => onSwitchScenario(other.id)}
            >
              Try {other.levelLabel}
            </button>
          ))}
      </div>
    </section>
  );
}
