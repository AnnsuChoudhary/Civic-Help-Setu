import { AlertTriangle, ArrowRight, CheckCircle2, HelpCircle } from 'lucide-react';
import { GAME_MODES } from '../../services/volunteerDispatchSimulationService';

/**
 * Accessible branching decision stage with tiered hints and cited rationale.
 */
export default function DispatchDecisionStage({
  stage,
  decision = null,
  hintsRevealedCount = 0,
  mode = GAME_MODES.PRACTICE,
  isPlainLanguage = false,
  stageHeadingRef = null,
  onSelectOption,
  onRevealHint,
  onContinue,
}) {
  const hints = stage?.hints || [];
  const revealedHints = hints.slice(0, hintsRevealedCount);
  const selectedOption = stage?.options?.find((o) => o.id === decision?.optionId) || null;
  const locked = Boolean(selectedOption && mode === GAME_MODES.GUIDED_AUDIT);

  return (
    <section className="vd-panel" aria-labelledby="vd-stage-heading">
      <div className="vd-stage-header">
        <span className="vd-chip">{stage.ruleRef}</span>
        <h2
          id="vd-stage-heading"
          ref={stageHeadingRef}
          tabIndex={-1}
          className="vd-panel__title"
        >
          {isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title}
        </h2>
        <p className="vd-stage-prompt">
          {isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      <fieldset className="vd-fieldset" disabled={locked}>
        <legend className="vd-legend">
          {isPlainLanguage ? 'Pick the best response:' : 'Choose the dispatch response:'}
        </legend>

        <div className="vd-options-list">
          {(stage.options || []).map((opt) => {
            const checked = decision?.optionId === opt.id;
            const inputId = `vd-opt-${stage.id}-${opt.id}`;
            return (
              <label
                key={opt.id}
                htmlFor={inputId}
                className={`vd-option-card ${checked ? 'vd-option-card--selected' : ''}`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={`stage-${stage.id}`}
                  value={opt.id}
                  checked={checked}
                  onChange={() => onSelectOption(opt.id)}
                />
                <span>
                  {isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {selectedOption && (
        <div
          className={`vd-eval-box ${
            selectedOption.isBestPractice ? 'vd-eval-box--ok' : 'vd-eval-box--warn'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="vd-eval-box__head">
            {selectedOption.isBestPractice ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertTriangle size={16} aria-hidden="true" />
            )}
            <strong>
              {selectedOption.isBestPractice
                ? isPlainLanguage
                  ? 'Aligned with Volunteer Rules'
                  : 'Aligned with Consent & Safeguarding Standards'
                : isPlainLanguage
                  ? 'Caution: Rule Conflict'
                  : 'Caution: Consent, Safeguarding, or Provenance Risk'}
            </strong>
          </div>
          <p className="vd-eval-rationale">
            {isPlainLanguage
              ? selectedOption.plainLanguageRationale || selectedOption.rationale
              : selectedOption.rationale}
          </p>
          <p className="vd-citation">
            <strong>{isPlainLanguage ? 'Supporting Source:' : 'Evidence / Rule Source:'}</strong>{' '}
            {selectedOption.evidenceCitation} ({selectedOption.ruleRef})
          </p>
        </div>
      )}

      {hints.length > 0 && (
        <div className="vd-hints">
          <button
            type="button"
            className="vd-btn vd-btn--secondary"
            onClick={onRevealHint}
            disabled={hintsRevealedCount >= hints.length}
          >
            <HelpCircle size={15} aria-hidden="true" />
            {hintsRevealedCount >= hints.length
              ? isPlainLanguage
                ? 'All hints shown'
                : 'All Stage Hints Revealed'
              : `${isPlainLanguage ? 'Show Hint' : 'Reveal Hint'} (${hintsRevealedCount}/${hints.length})`}
          </button>

          {revealedHints.length > 0 && (
            <ul className="vd-hint-list" aria-live="polite">
              {revealedHints.map((h) => (
                <li key={h.id} className="vd-hint-item">
                  <span className="vd-chip">{h.ruleRef}</span>{' '}
                  {isPlainLanguage ? h.plainLanguageText || h.text : h.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="vd-stage-actions">
        <button
          type="button"
          className="vd-btn vd-btn--accent"
          disabled={!selectedOption}
          onClick={onContinue}
        >
          {selectedOption?.nextStageId
            ? isPlainLanguage
              ? 'Next Step'
              : 'Continue to Next Stage'
            : isPlainLanguage
              ? 'View Practice Summary'
              : 'Complete & Review Audit Trail'}{' '}
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
