import { CheckCircle2, AlertTriangle, HelpCircle, ShieldCheck } from 'lucide-react';
import { evaluateBranchDecision, selectPlainOrStandard } from '../../services/noiseEvidenceLabService.js';

export default function NoiseBranchStage({
  scenario,
  branchNode,
  selectedOptionId,
  hintsRevealed,
  guidedMode,
  isPlainLanguage,
  onSelectOption,
  onRevealHint,
  onBack,
  onProceed,
  headingRef,
}) {
  const hints = scenario?.hints?.['branching-response'] || [];
  const visibleHintCount = guidedMode ? hints.length : hintsRevealed;
  const preview = selectedOptionId ? evaluateBranchDecision(branchNode, selectedOptionId) : null;

  return (
    <section className="nne-card" aria-labelledby="nne-stage-heading">
      <div className="nne-stage-header">
        <div>
          <span className="nne-step-kicker">Step 3 of 5 · Branching Safety &amp; Escalation</span>
          <h2 id="nne-stage-heading" ref={headingRef} tabIndex={-1} className="nne-stage-title">
            {selectPlainOrStandard(branchNode?.title, branchNode?.plainTitle, isPlainLanguage)}
          </h2>
        </div>
        <button
          type="button"
          className="nne-btn nne-btn--secondary"
          onClick={onRevealHint}
          disabled={guidedMode || hintsRevealed >= hints.length}
        >
          <HelpCircle size={16} aria-hidden="true" />
          Hint ({visibleHintCount}/{hints.length})
        </button>
      </div>

      <p className="nne-muted">
        This branch reflects your Step 1 &amp; Step 2 evidence status. Choose a safe, lawful, and
        non-confrontational action.
      </p>

      {visibleHintCount > 0 && (
        <div className="nne-hint-box" role="note" aria-label="Step 3 practice hints">
          <strong>Practice Hint:</strong>
          <ul>
            {hints.slice(0, visibleHintCount).map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="nne-entry-card">
        <legend className="nne-entry-legend">
          <span>{selectPlainOrStandard(branchNode?.prompt, branchNode?.plainPrompt, isPlainLanguage)}</span>
        </legend>

        <div className="nne-branch-list">
          {(branchNode?.options || []).map((opt) => (
            <label
              key={opt.id}
              className={`nne-branch-option ${
                selectedOptionId === opt.id ? 'nne-branch-option--active' : ''
              }`}
            >
              <input
                type="radio"
                name={`nne-branch-${branchNode?.id}`}
                value={opt.id}
                checked={selectedOptionId === opt.id}
                onChange={() => onSelectOption(opt.id)}
              />
              <span>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</span>
            </label>
          ))}
        </div>

        {preview && (
          <div
            className={`nne-inline-feedback ${
              preview.isOptimal ? 'nne-inline-feedback--ok' : 'nne-inline-feedback--note'
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="nne-feedback-head">
              {preview.isOptimal ? (
                <ShieldCheck size={16} aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} aria-hidden="true" />
              )}
              <strong>
                {preview.safetyTag} ({preview.points}/{preview.maxPoints} pts)
              </strong>
            </div>
            <p>
              {selectPlainOrStandard(
                preview.explanation,
                preview.plainExplanation,
                isPlainLanguage
              )}
            </p>
            <p className="nne-citation-line">
              Evidence: {preview.evidenceIds.join(', ') || 'Scenario Context'} · Citation:{' '}
              {preview.citation}
            </p>
          </div>
        )}
      </fieldset>

      <div className="nne-stage-actions">
        <button type="button" className="nne-btn nne-btn--secondary" onClick={onBack}>
          Back to Step 2
        </button>
        <button
          type="button"
          className="nne-btn nne-btn--primary"
          onClick={onProceed}
          disabled={!selectedOptionId}
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          Continue to Step 4: Build Timeline
        </button>
      </div>
    </section>
  );
}
