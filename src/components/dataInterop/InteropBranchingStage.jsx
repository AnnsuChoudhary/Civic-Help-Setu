import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  ShieldAlert,
} from 'lucide-react';
import CrossDepartmentMatcher from './CrossDepartmentMatcher.jsx';

export default function InteropBranchingStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  headingRef,
  onSelectMatch,
  onSelectSchemaMapping,
  onSelectOption,
  onAdvance,
  onRevealHint,
  onUpdatePracticeNote,
}) {
  if (!scenario || !stage || !session) return null;

  const decision = session.decisions?.[stage.id] || null;
  const hintsRevealedCount = Number(session.hintsRevealed?.[stage.id]) || 0;
  const totalHints = stage.hints?.length || 0;
  const visibleHints = (stage.hints || []).slice(0, hintsRevealedCount);

  const stageTitle = isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title;
  const stagePrompt = isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt;

  return (
    <div className="diq-stage-bundle">
      {(stage.hasMatcherTask || stage.hasSchemaMappingTask) && (
        <CrossDepartmentMatcher
          scenario={scenario}
          session={session}
          isPlainLanguage={isPlainLanguage}
          onSelectMatch={onSelectMatch}
          onSelectSchemaMapping={onSelectSchemaMapping}
        />
      )}

      <section className="diq-card diq-stage" aria-labelledby="diq-stage-heading">
        <div className="diq-stage-header">
          <div>
            <span className="diq-pill">
              {stage.isBranchOnly ? 'Follow-up Branch Recovery' : `Stage ${stage.order}`}
            </span>
            <h2 id="diq-stage-heading" ref={headingRef} tabIndex={-1} className="diq-section-title">
              {stageTitle}
            </h2>
          </div>

          <button
            type="button"
            className="diq-btn diq-btn--secondary"
            onClick={() => onRevealHint?.(stage.id)}
            disabled={hintsRevealedCount >= totalHints}
            aria-expanded={hintsRevealedCount > 0}
            aria-controls={`diq-hints-${stage.id}`}
          >
            <HelpCircle size={16} aria-hidden="true" />
            <span>
              {hintsRevealedCount >= totalHints
                ? `All Hints Shown (${totalHints}/${totalHints})`
                : `Show Hint (${hintsRevealedCount}/${totalHints})`}
            </span>
          </button>
        </div>

        <p className="diq-stage-prompt">{stagePrompt}</p>

        {visibleHints.length > 0 && (
          <div
            id={`diq-hints-${stage.id}`}
            className="diq-hint-box"
            role="region"
            aria-label="Practice hints"
          >
            <strong>Practice Hints (Untimed, zero score penalty):</strong>
            <ul>
              {visibleHints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
          </div>
        )}

        <fieldset className="diq-options-fieldset">
          <legend className="diq-subcheck-legend">
            Choose your interoperability &amp; provenance decision:
          </legend>
          <div className="diq-options-list">
            {stage.options.map((opt) => {
              const labelText = isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label;
              const checked = decision?.optionId === opt.id;
              return (
                <label key={opt.id} className={`diq-option-card ${checked ? 'is-selected' : ''}`}>
                  <input
                    type="radio"
                    name={`diq-stage-decision-${stage.id}`}
                    value={opt.id}
                    checked={checked}
                    onChange={() => onSelectOption?.(stage.id, opt.id)}
                  />
                  <span className="diq-option-text">{labelText}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="diq-note-field">
          <label htmlFor={`diq-note-${stage.id}`} className="diq-note-label">
            Optional Synthetic Steward Note (non-personal observations only — never enter Aadhaar,
            bank details, OTPs, or passwords)
          </label>
          <textarea
            id={`diq-note-${stage.id}`}
            rows={2}
            className="diq-textarea"
            value={session.practiceNote || ''}
            onChange={(e) => onUpdatePracticeNote?.(e.target.value)}
            placeholder="Example: Preserve superseded GIS ID in lineageAliases[] and keep Phase-2 row separate."
          />
          {session.practiceNoteWarning && (
            <div className="diq-warning-inline" role="alert">
              <ShieldAlert size={15} aria-hidden="true" />
              <span>{session.practiceNoteWarning}</span>
            </div>
          )}
        </div>

        {decision && (
          <div
            className={`diq-outcome-box ${decision.isOptimal ? 'diq-outcome-box--good' : 'diq-outcome-box--info'}`}
            role="status"
            aria-live="polite"
          >
            <div className="diq-outcome-title">
              {decision.isOptimal ? (
                <CheckCircle2 size={18} aria-hidden="true" />
              ) : (
                <AlertCircle size={18} aria-hidden="true" />
              )}
              <strong>{decision.outcomeTitle}</strong>
              <span className="diq-points-chip">+{decision.points} practice pts</span>
            </div>
            <p className="diq-outcome-explanation">{decision.explanation}</p>
            <p className="diq-outcome-citation">
              <BookOpen size={14} aria-hidden="true" className="diq-inline-icon" />
              <strong>Supporting rule / evidence:</strong> {decision.citation}
            </p>
            <div className="diq-stage-actions">
              <button type="button" className="diq-btn diq-btn--primary" onClick={onAdvance}>
                <span>
                  {decision.nextStageId === 'debrief'
                    ? 'View Interoperability Debrief'
                    : 'Continue to Next Stage'}
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
