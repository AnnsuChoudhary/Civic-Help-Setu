import { RotateCcw, CheckCircle2, ShieldAlert, BookOpen } from 'lucide-react';
import { NOT_DETERMINATION_NOTICE } from '../../services/facilityMaintenanceGameService.js';

export default function FacilityDebriefPanel({
  scenario,
  debrief,
  onRestart,
  onSwitchScenario,
  allScenarios,
  headingRef,
}) {
  if (!debrief) return null;

  return (
    <section className="fm-card fm-stage" aria-labelledby="fm-stage-heading">
      <div className="fm-stage-head">
        <div>
          <p className="fm-stage-kicker">Practice Complete · Untimed Non-Competitive Debrief</p>
          <h2 id="fm-stage-heading" ref={headingRef} tabIndex={-1} className="fm-stage-title">
            {debrief.practiceBand}
          </h2>
        </div>
        <div className="fm-score-chip" aria-label={`Practice reflection index ${debrief.overallPracticePercent} percent`}>
          <span>Practice Index</span>
          <strong>{debrief.overallPracticePercent}%</strong>
        </div>
      </div>

      <div className="fm-disclaimer-box" role="note">
        <strong>Non-Determination Notice:</strong> {NOT_DETERMINATION_NOTICE}
      </div>

      <dl className="fm-debrief-dimensions">
        <div>
          <dt>Evidence Verification</dt>
          <dd>{debrief.dimensions.evidenceVerification}%</dd>
        </div>
        <div>
          <dt>Need &amp; Safety Ranking</dt>
          <dd>{debrief.dimensions.priorityAlignment}%</dd>
        </div>
        <div>
          <dt>Accessibility Equity</dt>
          <dd>{debrief.dimensions.accessibilityEquity}%</dd>
        </div>
        <div>
          <dt>Budget Stewardship</dt>
          <dd>{debrief.dimensions.budgetStewardship}%</dd>
        </div>
        <div>
          <dt>Branch &amp; Explanation</dt>
          <dd>{debrief.dimensions.branchAndReasoning}%</dd>
        </div>
      </dl>

      {debrief.branchEval && (
        <div className="fm-branch-debrief" role="region" aria-labelledby="fm-branch-outcome-heading">
          <h3 id="fm-branch-outcome-heading" className="fm-subhead">
            Branch Consequence Outcome: {debrief.activeBranch?.title}
          </h3>
          <p>
            <strong>Your choice:</strong> {debrief.branchEval.chosenLabel}
          </p>
          <p>{debrief.branchEval.outcome}</p>
          {!debrief.branchEval.isRecommended && debrief.branchEval.recommendedLabel && (
            <p className="fm-muted">
              <strong>Alternative practice option:</strong> {debrief.branchEval.recommendedLabel}
            </p>
          )}
        </div>
      )}

      <h3 className="fm-subhead">Facility-by-Facility Outcome &amp; Evidence Citations</h3>
      <ul className="fm-outcome-list">
        {debrief.facilityOutcomes.map((item) => (
          <li key={item.facilityId} className="fm-outcome-item">
            <div className="fm-outcome-top">
              <strong>
                Your Rank #{item.playerRank} · {item.name}
              </strong>
              <span className={`fm-badge ${item.isFunded ? 'fm-badge--verified' : 'fm-badge--neutral'}`}>
                {item.isFunded ? `Funded (₹${item.estimatedCostLakhs}L)` : `Deferred (₹${item.estimatedCostLakhs}L)`}
              </span>
            </div>
            <p className="fm-muted">
              Reference rubric position: #{item.referenceRank} · Weighted need index: {item.needScore} · Verification status:{' '}
              {item.verificationStatus === 'verified' ? (
                <span>
                  <CheckCircle2 size={13} aria-hidden="true" /> Verified
                </span>
              ) : (
                <span>
                  <ShieldAlert size={13} aria-hidden="true" /> {item.verificationStatus}
                </span>
              )}
            </p>
            <p>{item.outcomeSummary}</p>
            {item.citedEvidence.length > 0 && (
              <p className="fm-citation-line">
                <BookOpen size={13} aria-hidden="true" /> Supporting evidence:{' '}
                {item.citedEvidence.map((e) => `${e.title} (${e.recordedOn})`).join('; ')}
              </p>
            )}
            {item.citedRules.length > 0 && (
              <p className="fm-citation-line">
                Rule citations:{' '}
                {item.citedRules
                  .map(
                    (r) =>
                      `${r.title} [${r.jurisdiction}, ${r.sourceVersion}, effective ${r.effectiveDate}${
                        r.verified ? '' : ' — UNVERIFIED/STALE'
                      }]`
                  )
                  .join('; ')}
              </p>
            )}
          </li>
        ))}
      </ul>

      <div className="fm-stage-actions">
        <button type="button" className="fm-btn fm-btn--primary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" /> Play {scenario.fictionalWard} Again
        </button>
        {allScenarios
          .filter((s) => s.id !== scenario.id)
          .slice(0, 2)
          .map((nextScen) => (
            <button
              key={nextScen.id}
              type="button"
              className="fm-btn fm-btn--secondary"
              onClick={() => onSwitchScenario(nextScen.id)}
            >
              Try {nextScen.levelLabel}
            </button>
          ))}
      </div>
    </section>
  );
}
