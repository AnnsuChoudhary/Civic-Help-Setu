import { ArrowLeft, ArrowRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  evaluateBranchAction,
  evaluateDiagnosis,
  resolveBranchNode,
  selectPlainOrStandard,
} from '../../services/serviceReliabilityQuestService.js';

export default function QuestBranchStage({
  scenario,
  runState,
  isPlainLanguage = false,
  onSelectBranchOption,
  onCheckBranch,
  onPrevStage,
  onNextStage,
}) {
  const diagnosisEval = evaluateDiagnosis(
    scenario,
    runState.selectedCategory,
    runState.citedEvidenceIds
  );
  const branchNode = resolveBranchNode(scenario, diagnosisEval);
  const branchEval = runState.branchChecked
    ? evaluateBranchAction(scenario, branchNode, runState.branchOptionId)
    : null;

  if (!branchNode) {
    return (
      <p className="srq-muted">
        No branching step is configured for this scenario.
      </p>
    );
  }

  return (
    <div className="srq-stage-body">
      <div className="srq-branch-banner">
        <span className="srq-pill srq-pill--neutral">
          Branch: {diagnosisEval.isCorrect ? 'Direct Safe-Action Path' : 'Diagnostic Recovery Path'}
        </span>
        {branchNode.contextNote && (
          <p className="srq-muted">{branchNode.contextNote}</p>
        )}
      </div>

      <fieldset className="srq-fieldset">
        <legend className="srq-legend">
          {selectPlainOrStandard(branchNode.prompt, branchNode.plainPrompt, isPlainLanguage)}
        </legend>

        <div className="srq-option-list">
          {branchNode.options.map((option) => {
            const selected = runState.branchOptionId === option.id;
            return (
              <label
                key={option.id}
                htmlFor={`srq-branch-${option.id}`}
                className={`srq-option-card${selected ? ' srq-option-card--selected' : ''}`}
              >
                <input
                  id={`srq-branch-${option.id}`}
                  type="radio"
                  name="srq-branch-option"
                  value={option.id}
                  checked={selected}
                  onChange={() => onSelectBranchOption(option.id)}
                />
                <span className="srq-option-content">
                  <strong>
                    {selectPlainOrStandard(option.label, option.plainLabel, isPlainLanguage)}
                  </strong>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="srq-actions-row">
        <button
          type="button"
          className="srq-btn srq-btn--secondary"
          onClick={onCheckBranch}
          disabled={!runState.branchOptionId}
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>Check Safe Next Step</span>
        </button>
      </div>

      {branchEval && branchEval.isComplete && (
        <div
          className={`srq-feedback-panel ${branchEval.isSafe ? 'srq-feedback-panel--good' : 'srq-feedback-panel--warn'}`}
          role="status"
          aria-live="polite"
        >
          <div className="srq-row-between">
            <h3 className="srq-feedback-title">
              {branchEval.isSafe ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <ShieldAlert size={18} aria-hidden="true" />
              )}
              <span>
                {selectPlainOrStandard(
                  branchEval.outcomeTitle,
                  branchEval.plainOutcomeTitle,
                  isPlainLanguage
                )}
              </span>
            </h3>
            <span className="srq-pill srq-pill--neutral">
              {branchEval.points} / {branchEval.maxPoints} learning pts
            </span>
          </div>

          <p className="srq-feedback-text">
            {selectPlainOrStandard(
              branchEval.reasoning,
              branchEval.plainReasoning,
              isPlainLanguage
            )}
          </p>

          {branchEval.evidenceIds.length > 0 && (
            <p className="srq-muted">
              <strong>Supporting clues:</strong> {branchEval.evidenceIds.join(', ')}
            </p>
          )}

          {branchEval.safeRetrySteps.length > 0 && (
            <div className="srq-sublist">
              <strong>Safe retry steps:</strong>
              <ul>
                {branchEval.safeRetrySteps.map((step, idx) => (
                  <li key={idx}>{step}</li>
                ))}
              </ul>
            </div>
          )}

          {branchEval.risksAvoided.length > 0 && (
            <div className="srq-sublist">
              <strong>Risks avoided:</strong>
              <ul>
                {branchEval.risksAvoided.map((risk, idx) => (
                  <li key={idx}>{risk}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="srq-actions-row srq-actions-split">
        <button type="button" className="srq-btn srq-btn--ghost" onClick={onPrevStage}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Diagnosis</span>
        </button>
        <button
          type="button"
          className="srq-btn srq-btn--primary"
          onClick={onNextStage}
          disabled={!runState.branchOptionId}
        >
          <span>Continue to Retry &amp; Support</span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
