import { ArrowRight, CheckCircle2, Info, RotateCcw, ShieldAlert } from 'lucide-react';
import { selectPlainOrStandard } from '../../services/serviceReliabilityQuestService.js';

export default function QuestDebriefPanel({
  scenario,
  debrief,
  isPlainLanguage = false,
  nextScenario = null,
  onRestartLevel,
  onSelectScenario,
}) {
  return (
    <div className="srq-stage-body">
      <div className="srq-debrief-hero">
        <div className="srq-row-between">
          <div>
            <span className="srq-pill srq-pill--neutral">
              Untimed Practice • Non-Competitive Debrief
            </span>
            <h3 className="srq-debrief-score">
              {debrief.totalScore} / {debrief.maxTotal} learning points
            </h3>
            <p className="srq-muted">
              Hints viewed: {debrief.hintsUsedCount} ({debrief.hintPolicyNote}) • Rubric v{debrief.rubricVersion}
            </p>
          </div>
          <CheckCircle2 size={32} aria-hidden="true" className="srq-debrief-icon" />
        </div>

        <div className="srq-banner srq-banner--info" role="note">
          <Info size={18} aria-hidden="true" className="srq-banner-icon" />
          <p className="srq-banner-text">
            <strong>Non-determination notice:</strong> {debrief.nonDeterminationNotice}
          </p>
        </div>
      </div>

      <section aria-labelledby="srq-takeaways-heading" className="srq-subsection">
        <h3 id="srq-takeaways-heading" className="srq-section-title">
          Key Learning Takeaways
        </h3>
        <ul className="srq-takeaway-list">
          {debrief.learningTakeaways.map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="srq-safe-plan-heading" className="srq-subsection srq-two-col">
        <div className="srq-plan-card">
          <h3 id="srq-safe-plan-heading" className="srq-subhead">
            Safe Retry Plan ({debrief.correctCategoryMeta ? selectPlainOrStandard(debrief.correctCategoryMeta.label, debrief.correctCategoryMeta.plainLabel, isPlainLanguage) : 'Reference'})
          </h3>
          <ul>
            {debrief.safeRetryPlan.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
          <p className="srq-muted">
            <strong>Official support route:</strong> {debrief.officialSupportPath}
          </p>
        </div>

        <div className="srq-plan-card srq-plan-card--warn">
          <h3 className="srq-subhead">
            <ShieldAlert size={16} aria-hidden="true" className="srq-inline-icon" />
            <span>What to Avoid</span>
          </h3>
          <ul>
            {debrief.neverDoList.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="srq-log-heading" className="srq-subsection">
        <h3 id="srq-log-heading" className="srq-section-title">
          Transparent Decision Log
        </h3>
        <p className="srq-muted">
          Every scored choice below cites its reasoning and evidence clues for {scenario.title}.
        </p>

        <ol className="srq-log-list">
          {debrief.decisionLog.map((entry) => (
            <li key={entry.stage} className="srq-log-item">
              <div className="srq-row-between">
                <strong>{entry.stageTitle}</strong>
                {entry.maxPoints !== null && (
                  <span className="srq-pill srq-pill--neutral">
                    {entry.points} / {entry.maxPoints} pts
                  </span>
                )}
              </div>
              <p className="srq-log-decision">
                <strong>Choice:</strong> {entry.decision}
              </p>
              <p className="srq-muted">
                <strong>Reasoning:</strong> {entry.reasoning}
              </p>
              {entry.evidenceIds.length > 0 && (
                <p className="srq-muted">
                  <strong>Evidence cited:</strong> {entry.evidenceIds.join(', ')}
                </p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <div className="srq-actions-row srq-actions-split">
        <button type="button" className="srq-btn srq-btn--secondary" onClick={onRestartLevel}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Practice This Level Again</span>
        </button>

        {nextScenario && (
          <button
            type="button"
            className="srq-btn srq-btn--primary"
            onClick={() => onSelectScenario(nextScenario.id)}
          >
            <span>
              Next Level: {selectPlainOrStandard(nextScenario.level.label, nextScenario.level.plainLabel, isPlainLanguage)}
            </span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
