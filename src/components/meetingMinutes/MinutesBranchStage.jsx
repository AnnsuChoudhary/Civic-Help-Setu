import { CheckCircle2, GitBranch, Info } from 'lucide-react';
import {
  evaluateBranchAction,
  evaluateReconstruction,
  resolveBranchNode,
  selectPlainOrStandard,
} from '../../services/meetingMinutesGameService.js';

export default function MinutesBranchStage({
  scenario,
  itemStatuses = {},
  itemCitations = {},
  branchOptionId = '',
  branchChecked = false,
  isPlainLanguage = false,
  onSelectBranchOption,
  onCheckBranch,
  onPrevStage,
  onNextStage,
}) {
  const reconstructionEval = evaluateReconstruction(scenario, itemStatuses, itemCitations);
  const branchRule = resolveBranchNode(scenario, reconstructionEval);
  const branchEval = evaluateBranchAction(branchRule, branchOptionId);

  return (
    <div className="mmr-stage-body">
      <div className="mmr-branch-banner">
        <GitBranch size={18} aria-hidden="true" />
        <span>
          Branch selected from your reconstruction:{' '}
          <strong>
            {reconstructionEval.allExact
              ? 'Exact Reconstruction Follow-Up'
              : 'Targeted Clarification Branch'}
          </strong>
        </span>
      </div>

      {branchRule && (
        <fieldset className="mmr-fieldset">
          <legend className="mmr-legend-lg">
            {selectPlainOrStandard(branchRule.prompt, branchRule.plainPrompt, isPlainLanguage)}
          </legend>

          <div className="mmr-option-list">
            {branchRule.options.map((opt) => {
              const inputId = `mmr-branch-opt-${opt.id}`;
              const checked = branchOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  htmlFor={inputId}
                  className={`mmr-choice-card${checked ? ' mmr-choice-card--selected' : ''}`}
                >
                  <input
                    id={inputId}
                    type="radio"
                    name="mmr-branch-option"
                    value={opt.id}
                    checked={checked}
                    onChange={() => onSelectBranchOption(opt.id)}
                  />
                  <span>
                    {selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {branchChecked && branchOptionId && (
        <div
          className={`mmr-feedback-box ${
            branchEval.isRecommended ? 'mmr-feedback-box--success' : 'mmr-feedback-box--info'
          }`}
          role="status"
        >
          <p>
            {branchEval.isRecommended ? (
              <CheckCircle2 size={16} aria-hidden="true" className="mmr-inline-icon" />
            ) : (
              <Info size={16} aria-hidden="true" className="mmr-inline-icon" />
            )}
            <strong>
              {branchEval.isRecommended
                ? 'Sound record-based follow-up:'
                : 'Why this step falls short:'}
            </strong>{' '}
            {selectPlainOrStandard(branchEval.reasoning, branchEval.plainReasoning, isPlainLanguage)}
          </p>
          {!branchEval.isRecommended && branchEval.recommendedOption && (
            <p className="mmr-feedback-sub">
              <strong>Recommended step:</strong>{' '}
              {selectPlainOrStandard(
                branchEval.recommendedOption.label,
                branchEval.recommendedOption.plainLabel,
                isPlainLanguage
              )}
            </p>
          )}
        </div>
      )}

      <div className="mmr-stage-actions">
        <button type="button" className="mmr-btn mmr-btn--ghost" onClick={onPrevStage}>
          Back to Reconstruction
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--secondary"
          disabled={!branchOptionId}
          onClick={onCheckBranch}
        >
          Check Next Step Reasoning
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--primary"
          disabled={!branchOptionId}
          onClick={onNextStage}
        >
          Continue to Step 4: Verify &amp; Provenance
        </button>
      </div>
    </div>
  );
}
