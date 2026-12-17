import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  ShieldAlert,
} from 'lucide-react';

export default function HeatEquityBranchingStage({
  stage,
  stageIndex,
  totalMainStages,
  session,
  isPlainLanguage = false,
  headingRef,
  onSelectDecision,
  onAdvance,
  onRevealHint,
  onToggleLimitation,
  onNoteChange,
}) {
  const existingDecision = session?.decisions?.[stage.id] || null;
  const [selectedOptionId, setSelectedOptionId] = useState(existingDecision?.optionId || '');
  const [prevStageKey, setPrevStageKey] = useState(`${stage.id}:${existingDecision?.optionId || ''}`);

  const stageKey = `${stage.id}:${existingDecision?.optionId || ''}`;
  if (prevStageKey !== stageKey) {
    setPrevStageKey(stageKey);
    setSelectedOptionId(existingDecision?.optionId || '');
  }

  const hintsShownCount = Number(session?.hintsRevealed?.[stage.id]) || 0;
  const hintTexts = isPlainLanguage && stage.plainLanguageHints ? stage.plainLanguageHints : stage.hints || [];
  const visibleHints = hintTexts.slice(0, hintsShownCount);
  const selectedLimitations = session?.limitationSelections?.[stage.id] || [];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedOptionId) return;
    onSelectDecision?.(stage.id, selectedOptionId);
  };

  return (
    <section
      className="he-card he-stage-card"
      aria-labelledby={`stage-heading-${stage.id}`}
    >
      <div className="he-stage-card__meta">
        <span className="he-badge-subtle">
          {stage.isRemedial
            ? isPlainLanguage
              ? 'Quick Verification Branch'
              : 'Remedial Spatial Check'
            : `Stage ${Math.min(stageIndex + 1, totalMainStages)} of ${totalMainStages}`}
        </span>
        <span className="he-badge-subtle">
          {isPlainLanguage ? 'Untimed Practice' : 'Untimed · Non-Competitive'}
        </span>
      </div>

      <h2
        id={`stage-heading-${stage.id}`}
        ref={headingRef}
        tabIndex={-1}
        className="he-stage-title"
      >
        {isPlainLanguage ? stage.plainLanguageTitle : stage.title}
      </h2>

      <p className="he-stage-prompt">
        {isPlainLanguage ? stage.plainLanguagePrompt : stage.prompt}
      </p>

      {/* Tiered Hints */}
      {hintTexts.length > 0 && (
        <div className="he-hints-box">
          <button
            type="button"
            className="he-btn he-btn--secondary he-btn--small"
            onClick={() => onRevealHint?.(stage.id)}
            disabled={hintsShownCount >= hintTexts.length}
          >
            <Lightbulb size={14} aria-hidden="true" />
            <span>
              {hintsShownCount >= hintTexts.length
                ? `All Hints Shown (${hintsShownCount}/${hintTexts.length})`
                : `Show Hint (${hintsShownCount}/${hintTexts.length})`}
            </span>
          </button>

          {visibleHints.length > 0 && (
            <ul className="he-hint-list" aria-live="polite">
              {visibleHints.map((hint, idx) => (
                <li key={idx}>
                  <HelpCircle size={14} aria-hidden="true" />
                  <span>{hint}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Optional Limitation Checklist */}
      {Array.isArray(stage.limitationChecklist) && stage.limitationChecklist.length > 0 && (
        <fieldset className="he-checklist-fieldset" disabled={Boolean(existingDecision)}>
          <legend className="he-fieldset-legend">
            {isPlainLanguage
              ? 'Check all true map limits:'
              : 'Select every valid evidence limitation:'}
          </legend>
          <div className="he-checklist-list">
            {stage.limitationChecklist.map((item) => {
              const checked = selectedLimitations.includes(item.id);
              return (
                <label key={item.id} className="he-checkbox-option">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleLimitation?.(stage.id, item.id)}
                  />
                  <span>{isPlainLanguage ? item.plainLanguageLabel : item.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Optional Sanitized Investigator Note */}
      {stage.kind === 'evidence_limits' && (
        <div className="he-note-box">
          <label htmlFor="he-investigator-note" className="he-fieldset-legend">
            {isPlainLanguage
              ? 'Optional practice note (never enter Aadhaar, phone, OTP, or real addresses):'
              : 'Optional Audit Note (synthetic observations only — no Aadhaar, PAN, OTP, or addresses):'}
          </label>
          <textarea
            id="he-investigator-note"
            className="he-textarea"
            rows={3}
            maxLength={400}
            value={session?.investigatorNote || ''}
            onChange={(e) => onNoteChange?.(e.target.value)}
            placeholder={
              isPlainLanguage
                ? 'Write a short reminder about what the map missed...'
                : 'Summarize spatial evidence limits or field verification priorities...'
            }
          />
          {session?.noteRedactedCount > 0 && (
            <p className="he-alert he-alert--warning" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>
                Sensitive ID/credential pattern detected and cleared automatically to protect privacy.
              </span>
            </p>
          )}
        </div>
      )}

      {/* Branching Decision Options */}
      <form onSubmit={handleSubmit}>
        <fieldset className="he-options-fieldset" disabled={Boolean(existingDecision)}>
          <legend className="he-fieldset-legend">
            {isPlainLanguage ? 'Choose your answer:' : 'Select your investigation decision:'}
          </legend>
          <div className="he-options-list">
            {(stage.options || []).map((opt) => {
              const checked = selectedOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`he-radio-card ${checked ? 'is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`decision-${stage.id}`}
                    value={opt.id}
                    checked={checked}
                    onChange={() => setSelectedOptionId(opt.id)}
                  />
                  <span>{isPlainLanguage ? opt.plainLanguageLabel : opt.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {!existingDecision && (
          <div className="he-stage-actions">
            <button
              type="submit"
              className="he-btn he-btn--primary"
              disabled={!selectedOptionId}
            >
              <span>{isPlainLanguage ? 'Check Answer' : 'Confirm Decision'}</span>
            </button>
          </div>
        )}
      </form>

      {/* Immediate Outcome Explanation & Evidence Citation */}
      {existingDecision && (
        <div
          className={`he-outcome-box ${
            existingDecision.isOptimal ? 'he-outcome-box--good' : 'he-outcome-box--review'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="he-outcome-box__title">
            {existingDecision.isOptimal ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertCircle size={18} aria-hidden="true" />
            )}
            <strong>
              {isPlainLanguage
                ? existingDecision.plainLanguageOutcomeTitle
                : existingDecision.outcomeTitle}
            </strong>
          </div>
          <p>
            {isPlainLanguage
              ? existingDecision.plainLanguageExplanation
              : existingDecision.explanation}
          </p>
          <p className="he-evidence-citation">
            <strong>{isPlainLanguage ? 'Evidence:' : 'Cited Evidence / Rule:'}</strong>{' '}
            {existingDecision.evidenceCitation}
          </p>
          <div className="he-stage-actions">
            <button
              type="button"
              className="he-btn he-btn--primary"
              onClick={onAdvance}
            >
              <span>
                {existingDecision.nextStageId
                  ? isPlainLanguage
                    ? 'Continue Investigation'
                    : 'Next Stage'
                  : isPlainLanguage
                    ? 'See Case Summary'
                    : 'View Investigation Debrief'}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
