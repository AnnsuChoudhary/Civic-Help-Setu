import { useEffect, useRef } from 'react';
import { CheckCircle2, HelpCircle, Shield } from 'lucide-react';

export default function RedactionBranchingStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onSelectOption,
  onRevealHint,
  onAdvanceStage,
}) {
  const stageHeadingRef = useRef(null);

  useEffect(() => {
    stageHeadingRef.current?.focus();
  }, [stage?.id]);

  if (!stage) return null;

  const existingDecision = (session.decisions || []).find((d) => d.stageId === stage.id);
  const revealedCount = session.hintsRevealed?.[stage.id] || 0;
  const visibleHints = (stage.hints || []).slice(0, revealedCount);
  const hasMoreHints = revealedCount < (stage.hints?.length || 0);

  return (
    <section aria-labelledby={`stage-heading-${stage.id}`} className="redaction-puzzle__card">
      <div className="redaction-puzzle__header-row">
        <div>
          <span className="redaction-puzzle__badge">
            <Shield size={14} aria-hidden="true" />
            {stage.isBranchOnly ? 'Remedial Review Branch' : `Decision Stage ${stage.order}`}
          </span>
          <h2
            id={`stage-heading-${stage.id}`}
            ref={stageHeadingRef}
            tabIndex={-1}
            style={{ margin: '0.45rem 0 0.25rem', fontSize: '1.15rem' }}
          >
            {isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title}
          </h2>
        </div>
      </div>

      <p style={{ margin: '0.25rem 0 0.85rem' }}>
        {isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt}
      </p>

      <div className="redaction-puzzle__controls-row">
        <button
          type="button"
          className="btn btn-secondary redaction-puzzle__btn-sm"
          disabled={!hasMoreHints}
          onClick={() => onRevealHint(stage.id)}
        >
          <HelpCircle size={15} aria-hidden="true" />
          {hasMoreHints ? `Show Hint (${revealedCount}/${stage.hints.length})` : 'All Hints Shown'}
        </button>
      </div>

      {visibleHints.length > 0 && (
        <div className="redaction-puzzle__banner" role="status" aria-live="polite">
          <strong>Learning Hints (No Score Penalty):</strong>
          <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.2rem' }}>
            {visibleHints.map((hint) => (
              <li key={hint}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="redaction-puzzle__fieldset">
        <legend className="redaction-puzzle__legend">Choose the strongest civic disclosure decision</legend>
        {stage.options.map((opt) => {
          const isSelected = existingDecision?.optionId === opt.id;
          return (
            <label key={opt.id} className="redaction-puzzle__option-label">
              <input
                type="radio"
                name={`stage-${scenario.slug}-${stage.id}`}
                value={opt.id}
                checked={isSelected}
                onChange={() => onSelectOption(stage.id, opt.id)}
              />
              <span>{isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label}</span>
            </label>
          );
        })}
      </fieldset>

      {existingDecision && (
        <div
          className={`redaction-puzzle__banner ${
            existingDecision.isOptimal ? 'redaction-puzzle__banner--ok' : 'redaction-puzzle__banner--warn'
          }`}
          role="status"
          aria-live="polite"
        >
          <p style={{ margin: '0 0 0.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <CheckCircle2 size={16} aria-hidden="true" />
            {existingDecision.outcomeTitle}
          </p>
          <p style={{ margin: '0 0 0.25rem' }}>
            {isPlainLanguage ? existingDecision.plainLanguageExplanation : existingDecision.explanation}
          </p>
          <p style={{ margin: '0 0 0.65rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
            <strong>Evidence Citation:</strong> {existingDecision.citation}
          </p>

          <button
            type="button"
            className="btn btn-primary redaction-puzzle__btn"
            onClick={() => onAdvanceStage(stage.id)}
          >
            {existingDecision.nextStageId === null ? 'Complete & View Learning Debrief' : 'Continue to Next Stage'}
          </button>
        </div>
      )}
    </section>
  );
}
