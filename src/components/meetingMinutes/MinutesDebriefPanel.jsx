import { Award, CheckCircle2, Info, RotateCcw } from 'lucide-react';
import { OUTCOME_STATUSES } from '../../services/meetingMinutesSchemas.js';
import { selectPlainOrStandard } from '../../services/meetingMinutesGameService.js';

export default function MinutesDebriefPanel({
  scenario,
  debrief,
  nextScenario,
  isPlainLanguage = false,
  onRestartLevel,
  onSelectScenario,
}) {
  if (!debrief) return null;

  const { reconstruction, branch, verification, auditSummary } = debrief;

  return (
    <div className="mmr-stage-body">
      <div className="mmr-score-hero">
        <div className="mmr-score-badge">
          <Award size={22} aria-hidden="true" />
          <div>
            <strong>
              Practice Score: {debrief.totalScore} / {debrief.maxTotal}
            </strong>
            <p className="mmr-muted">
              Untimed, non-competitive learning feedback • Hints used: {debrief.hintsUsedCount} (0
              point penalty)
            </p>
          </div>
        </div>
        <p className="mmr-muted">{debrief.nonDeterminationNotice}</p>
      </div>

      <div className="mmr-rubric-grid">
        <div className="mmr-rubric-tile">
          <span>Decision Classification</span>
          <strong>
            {reconstruction.statusScore} / {reconstruction.maxStatusScore}
          </strong>
        </div>
        <div className="mmr-rubric-tile">
          <span>Record Citation</span>
          <strong>
            {reconstruction.citationScore} / {reconstruction.maxCitationScore}
          </strong>
        </div>
        <div className="mmr-rubric-tile">
          <span>Follow-Up Branch</span>
          <strong>
            {branch.score} / {branch.maxScore}
          </strong>
        </div>
        <div className="mmr-rubric-tile">
          <span>Source Verification</span>
          <strong>
            {verification.score} / {verification.maxScore}
          </strong>
        </div>
      </div>

      <section className="mmr-debrief-section" aria-labelledby="mmr-debrief-items-heading">
        <h3 id="mmr-debrief-items-heading" className="mmr-section-title">
          Reasoning &amp; Evidence Behind Every Scored Item
        </h3>
        <ul className="mmr-debrief-list">
          {reconstruction.itemResults.map((ir) => (
            <li key={ir.itemId} className="mmr-debrief-item">
              <div className="mmr-debrief-item-top">
                <strong>
                  {selectPlainOrStandard(ir.prompt, ir.plainPrompt, isPlainLanguage)}
                </strong>
                <span
                  className={`mmr-pill ${
                    ir.statusCorrect && ir.exactCitation ? 'mmr-pill--success' : 'mmr-pill--warning'
                  }`}
                >
                  {ir.statusCorrect ? (
                    <CheckCircle2 size={13} aria-hidden="true" />
                  ) : (
                    <Info size={13} aria-hidden="true" />
                  )}
                  <span>
                    {OUTCOME_STATUSES[ir.correctStatus]?.label}
                  </span>
                </span>
              </div>
              <p>
                {selectPlainOrStandard(ir.explanation, ir.plainExplanation, isPlainLanguage)}
              </p>
              <p className="mmr-muted">
                Citation check: {ir.citationFeedback}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mmr-debrief-section" aria-labelledby="mmr-debrief-branch-heading">
        <h3 id="mmr-debrief-branch-heading" className="mmr-section-title">
          Follow-Up &amp; Verification Reasoning
        </h3>
        <p>
          <strong>Branching follow-up:</strong>{' '}
          {selectPlainOrStandard(branch.reasoning, branch.plainReasoning, isPlainLanguage)}
        </p>
        {verification.selectedAction && (
          <p>
            <strong>Verification choice:</strong>{' '}
            {selectPlainOrStandard(
              verification.selectedAction.reasoning,
              verification.selectedAction.plainReasoning,
              isPlainLanguage
            )}
          </p>
        )}
      </section>

      <section className="mmr-debrief-section" aria-labelledby="mmr-audit-summary-heading">
        <h3 id="mmr-audit-summary-heading" className="mmr-section-title">
          Reconstructed Non-Personal Record Summary ({auditSummary.syntheticCaseRef})
        </h3>
        <p className="mmr-muted">
          Body: {auditSummary.fictionalBody} • Decided: {auditSummary.decidedCount} • Pending:{' '}
          {auditSummary.pendingCount} • Flagged unverified/stale sources:{' '}
          {auditSummary.flaggedSourceCount}
        </p>
        <div className="mmr-audit-cols">
          <div>
            <strong>Decided on Record</strong>
            <ul>
              {auditSummary.decidedSummary.map((d) => (
                <li key={d.id}>
                  {d.prompt} (<code>{d.records.join(', ')}</code>)
                </li>
              ))}
            </ul>
          </div>
          <div>
            <strong>Pending / Needs Follow-Up</strong>
            <ul>
              {auditSummary.pendingSummary.map((p) => (
                <li key={p.id}>
                  {p.prompt} (<code>{p.records.join(', ')}</code>)
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <div className="mmr-stage-actions">
        <button type="button" className="mmr-btn mmr-btn--ghost" onClick={onRestartLevel}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Practice {scenario.level.label} Again</span>
        </button>
        {nextScenario && (
          <button
            type="button"
            className="mmr-btn mmr-btn--primary"
            onClick={() => onSelectScenario(nextScenario.id)}
          >
            Next Level: {selectPlainOrStandard(nextScenario.level.label, nextScenario.level.plainLabel, isPlainLanguage)}
          </button>
        )}
      </div>
    </div>
  );
}
