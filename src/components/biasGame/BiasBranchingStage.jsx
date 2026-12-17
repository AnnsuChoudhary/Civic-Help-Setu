import { useState } from 'react';
import { HelpCircle, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { GAME_MODES, HYPOTHESIS_VERDICTS } from '../../services/civicBiasInvestigationService';

const VERDICT_LABELS = {
  supported_by_data: 'Supported by data',
  refuted_by_data: 'Refuted by data',
  partially_plausible_needs_data: 'Partially plausible (needs more data)',
};

export default function BiasBranchingStage({
  stage,
  session,
  headingRef,
  isPlainLanguage = false,
  selectedOptionId,
  onSelectOption,
  onRevealHint,
  onSetHypothesisVerdict,
  onToggleLimitation,
  onUpdateAnalystNote,
  noteWarning,
  feedback,
  onSubmitDecision,
  onAdvance,
}) {
  const [validationError, setValidationError] = useState('');
  const locked = Boolean(feedback);
  const revealedIds = session.revealedHints?.[stage.id] || [];
  const hypMap = session.alternativeEvaluations?.[stage.id] || {};
  const selectedLimits = new Set(session.documentedLimitations?.[stage.id] || []);

  const title = isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title;
  const prompt = isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedOptionId) {
      setValidationError('Please choose an answer option before checking your reasoning.');
      return;
    }
    if (Array.isArray(stage.alternativeHypotheses) && stage.alternativeHypotheses.length > 0) {
      const missingHyp = stage.alternativeHypotheses.some((h) => !hypMap[h.id]);
      if (missingHyp) {
        setValidationError('Please evaluate all alternative explanations before checking.');
        return;
      }
    }
    setValidationError('');
    onSubmitDecision();
  };

  return (
    <section className="bias-game__card bias-game__card--highlight" aria-labelledby="active-stage-heading">
      <div className="bias-game__header-row">
        <div>
          {stage.isRemedialBranch && (
            <span className="bias-game__badge bias-game__badge--warn">
              Diagnostic Branch — Quick Check
            </span>
          )}
          <h2
            id="active-stage-heading"
            ref={headingRef}
            tabIndex={-1}
            className="bias-game__stage-title"
          >
            {title}
          </h2>
        </div>
        <span className="bias-game__badge">
          {session.mode === GAME_MODES.PRACTICE ? 'Untimed Practice (0 Hint Cost)' : 'Structured Investigation'}
        </span>
      </div>

      <p className="bias-game__prompt">{prompt}</p>

      {Array.isArray(stage.hints) && stage.hints.length > 0 && (
        <div className="bias-game__hints" aria-label="Investigation hints">
          <div className="bias-game__controls-row">
            {stage.hints.map((hint) => {
              const isRevealed = revealedIds.includes(hint.id);
              const costLabel =
                session.mode === GAME_MODES.PRACTICE || !hint.pointCost
                  ? '0 pt cost'
                  : `-${hint.pointCost} pts`;
              return (
                <button
                  key={hint.id}
                  type="button"
                  className="btn btn-secondary bias-game__btn-sm"
                  disabled={isRevealed || locked}
                  onClick={() => onRevealHint(stage.id, hint.id)}
                >
                  <HelpCircle size={16} aria-hidden="true" />
                  {isRevealed ? `Hint ${hint.tier} shown` : `Show Hint ${hint.tier} (${costLabel})`}
                </button>
              );
            })}
          </div>
          {revealedIds.length > 0 && (
            <ul className="bias-game__hint-list" role="status" aria-live="polite">
              {stage.hints
                .filter((h) => revealedIds.includes(h.id))
                .map((h) => (
                  <li key={h.id}>
                    <strong>Hint {h.tier}:</strong>{' '}
                    {isPlainLanguage ? h.plainLanguageText || h.text : h.text}
                  </li>
                ))}
            </ul>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {Array.isArray(stage.alternativeHypotheses) && stage.alternativeHypotheses.length > 0 && (
          <div className="bias-game__subpanel">
            <h3 className="bias-game__subpanel-title">Test Competing Explanations</h3>
            <p className="bias-game__muted">
              Mark whether each explanation is supported by the synthetic tables, refuted, or needs more data.
            </p>
            <div className="bias-game__hyp-list">
              {stage.alternativeHypotheses.map((hyp) => {
                const hypText = isPlainLanguage
                  ? hyp.plainLanguageStatement || hyp.statement
                  : hyp.statement;
                const currentVal = hypMap[hyp.id] || '';
                return (
                  <fieldset
                    key={hyp.id}
                    className="bias-game__hyp-item"
                    disabled={locked}
                  >
                    <legend className="bias-game__hyp-legend">{hypText}</legend>
                    <div className="bias-game__radio-row">
                      {HYPOTHESIS_VERDICTS.map((verdict) => (
                        <label key={verdict} className="bias-game__radio-chip">
                          <input
                            type="radio"
                            name={`hyp-${stage.id}-${hyp.id}`}
                            value={verdict}
                            checked={currentVal === verdict}
                            onChange={() => onSetHypothesisVerdict(stage.id, hyp.id, verdict)}
                          />
                          <span>{VERDICT_LABELS[verdict]}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </div>
        )}

        {Array.isArray(stage.limitationChecklist) && stage.limitationChecklist.length > 0 && (
          <div className="bias-game__subpanel">
            <fieldset className="bias-game__fieldset" disabled={locked}>
              <legend className="bias-game__subpanel-title">
                Document Dataset Limitations & Safeguards
              </legend>
              <p className="bias-game__muted">
                Check all essential caveats that must be published alongside this civic dataset.
              </p>
              <ul className="bias-game__check-list">
                {stage.limitationChecklist.map((item) => {
                  const label = isPlainLanguage
                    ? item.plainLanguageLabel || item.label
                    : item.label;
                  return (
                    <li key={item.id}>
                      <label className="bias-game__check-label">
                        <input
                          type="checkbox"
                          checked={selectedLimits.has(item.id)}
                          onChange={() => onToggleLimitation(stage.id, item.id)}
                        />
                        <span>{label}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </fieldset>

            <div className="bias-game__note-box">
              <label htmlFor={`analyst-note-${stage.id}`} className="bias-game__note-label">
                Optional Limitations Note (do not enter real IDs, Aadhaar, OTPs, or personal details)
              </label>
              <textarea
                id={`analyst-note-${stage.id}`}
                className="bias-game__textarea"
                rows={2}
                disabled={locked}
                value={session.analystNote || ''}
                onChange={(e) => onUpdateAnalystNote(e.target.value)}
                placeholder="Example: Missing offline household denominator; do not use for individual eligibility."
              />
              {noteWarning && (
                <p role="alert" className="bias-game__warn-text">
                  {noteWarning}
                </p>
              )}
            </div>
          </div>
        )}

        <fieldset className="bias-game__fieldset" disabled={locked}>
          <legend className="bias-game__subpanel-title">Select Your Investigation Decision</legend>
          <div className="bias-game__options-list">
            {stage.options.map((opt) => {
              const label = isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label;
              return (
                <label
                  key={opt.id}
                  className={`bias-game__option ${selectedOptionId === opt.id ? 'bias-game__option--selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`stage-option-${stage.id}`}
                    value={opt.id}
                    checked={selectedOptionId === opt.id}
                    onChange={() => onSelectOption(opt.id)}
                  />
                  <span>{label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {validationError && (
          <p role="alert" className="bias-game__warn-text">
            {validationError}
          </p>
        )}

        {!locked && (
          <div className="bias-game__actions-row">
            <button type="submit" className="btn btn-primary">
              Check Reasoning
            </button>
          </div>
        )}
      </form>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`bias-game__feedback ${feedback.isPreferred ? 'bias-game__feedback--good' : 'bias-game__feedback--review'}`}
        >
          <div className="bias-game__feedback-head">
            {feedback.isPreferred ? (
              <CheckCircle2 size={20} aria-hidden="true" />
            ) : (
              <AlertTriangle size={20} aria-hidden="true" />
            )}
            <strong>
              {feedback.isPreferred
                ? 'Evidence-Aligned Reasoning'
                : 'Constructive Review — Look Closer'}
            </strong>
          </div>

          <p>
            {isPlainLanguage
              ? feedback.plainLanguageFeedback || feedback.feedback
              : feedback.feedback}
          </p>

          <dl className="bias-game__citation-box">
            <div>
              <dt>Supporting Evidence</dt>
              <dd>{feedback.evidenceCitation}</dd>
            </div>
            <div>
              <dt>Methodology / Rule Source</dt>
              <dd>{feedback.ruleSource}</dd>
            </div>
          </dl>

          {feedback.alternativeResults?.length > 0 && (
            <div className="bias-game__breakdown">
              <h4>Alternative Explanation Check</h4>
              <ul>
                {feedback.alternativeResults.map((res) => (
                  <li key={res.id}>
                    <strong>{res.matched ? 'Matched:' : 'Review:'}</strong>{' '}
                    {isPlainLanguage
                      ? res.plainLanguageExplanation || res.explanation
                      : res.explanation}{' '}
                    <span className="bias-game__muted">({res.ruleCitation})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {feedback.limitationResults?.length > 0 && (
            <div className="bias-game__breakdown">
              <h4>Limitations Checklist Review</h4>
              <ul>
                {feedback.limitationResults.map((lim) => (
                  <li key={lim.id}>
                    <strong>
                      {lim.isEssential
                        ? lim.selected
                          ? 'Documented essential caveat:'
                          : 'Missed essential caveat:'
                        : lim.selected
                          ? 'Non-material detail selected:'
                          : 'Correctly skipped non-material detail:'}
                    </strong>{' '}
                    {isPlainLanguage
                      ? lim.plainLanguageRationale || lim.rationale
                      : lim.rationale}{' '}
                    <span className="bias-game__muted">({lim.ruleCitation})</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="bias-game__actions-row">
            <button type="button" className="btn btn-primary" onClick={onAdvance}>
              <span>{feedback.nextStageId ? 'Continue Investigation' : 'View Investigation Debrief'}</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
