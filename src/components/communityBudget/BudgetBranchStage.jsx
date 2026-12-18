import { HelpCircle } from 'lucide-react';
import {
  evaluateBranchDecision,
  selectPlainOrStandard,
} from '../../services/communityBudgetGameService.js';

export default function BudgetBranchStage({
  scenario,
  branchNode,
  selectedOptionId,
  hintsRevealed,
  isPlainLanguage,
  onSelectOption,
  onRevealHint,
  onBack,
  onProceed,
  headingRef,
}) {
  const hints = scenario?.hints?.['branch-deliberation'] || [];
  const visibleHints = hints.slice(0, hintsRevealed);
  const evaluation = evaluateBranchDecision(scenario, branchNode, selectedOptionId);

  return (
    <section className="cb-card" aria-labelledby="cb-stage-heading">
      <div className="cb-stage-header">
        <div>
          <span className="cb-stage-kicker">Round 3 of 4 · Branching Assembly Trade-Off</span>
          <h2 id="cb-stage-heading" ref={headingRef} tabIndex="-1" className="cb-stage-title">
            {selectPlainOrStandard(branchNode?.title, branchNode?.plainTitle, isPlainLanguage)}
          </h2>
        </div>
        {hints.length > 0 && (
          <button
            type="button"
            className="cb-btn cb-btn--secondary"
            onClick={onRevealHint}
            disabled={hintsRevealed >= hints.length}
          >
            <HelpCircle size={16} aria-hidden="true" />
            Hint ({Math.min(hintsRevealed, hints.length)}/{hints.length})
          </button>
        )}
      </div>

      <p>{selectPlainOrStandard(branchNode?.prompt, branchNode?.plainPrompt, isPlainLanguage)}</p>

      {visibleHints.length > 0 && (
        <div className="cb-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="cb-branch-fieldset">
        <legend className="sr-only">Choose how the ward assembly responds</legend>
        <div className="cb-branch-options">
          {(branchNode?.options || []).map((opt) => {
            const inputId = `branch-${opt.id}`;
            return (
              <label
                key={opt.id}
                htmlFor={inputId}
                className={`cb-branch-option ${selectedOptionId === opt.id ? 'cb-branch-option--active' : ''}`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="branch-choice"
                  value={opt.id}
                  checked={selectedOptionId === opt.id}
                  onChange={() => onSelectOption(opt.id)}
                />
                <span>{opt.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {evaluation.completed && evaluation.chosenOption && (
        <div className="cb-inline-feedback cb-inline-feedback--ok" role="status" aria-live="polite">
          <p>
            <strong>Simulated Assembly Outcome:</strong> {evaluation.chosenOption.outcomeSummary}
          </p>
          {evaluation.ruleSource && (
            <p className="cb-citation-line">
              Rule Citation: {evaluation.ruleSource.title} ({evaluation.ruleSource.jurisdiction},{' '}
              {evaluation.ruleSource.sourceVersion}, effective {evaluation.ruleSource.effectiveDate})
            </p>
          )}
        </div>
      )}

      <div className="cb-stage-actions">
        <button type="button" className="cb-btn cb-btn--secondary" onClick={onBack}>
          Back to Round 2
        </button>
        <button
          type="button"
          className="cb-btn cb-btn--primary"
          onClick={onProceed}
          disabled={!selectedOptionId}
        >
          Continue to Round 4 (Anonymous Ballot)
        </button>
      </div>
    </section>
  );
}
