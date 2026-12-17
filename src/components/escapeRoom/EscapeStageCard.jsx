import { useEffect, useState } from 'react';
import { ArrowRight, BookMarked, CheckCircle2, Compass, HelpCircle, Info } from 'lucide-react';

export default function EscapeStageCard({
  scenario,
  stage,
  sessionState,
  isPlainLanguage = false,
  headingRef,
  onSelectOption,
  onRevealHint,
  onAdvance,
}) {
  const [selectedId, setSelectedId] = useState('');
  const [prevStageId, setPrevStageId] = useState(stage?.id);

  if (prevStageId !== stage?.id) {
    setPrevStageId(stage?.id);
    setSelectedId('');
  }

  useEffect(() => {
    if (headingRef?.current) {
      headingRef.current.focus();
    }
  }, [stage?.id, headingRef]);

  if (!stage) return null;

  const pendingChoice = sessionState?.pendingChoice;
  const isLocked = Boolean(pendingChoice && pendingChoice.stageId === stage.id);
  const hints = isPlainLanguage ? stage.plainLanguageHints || stage.hints || [] : stage.hints || [];
  const hintsUsed = sessionState?.hintsUsedByStage?.[stage.id] || 0;
  const visibleHints = hints.slice(0, hintsUsed);

  const stageTitle = isPlainLanguage ? stage.plainLanguageTitle : stage.title;
  const stagePrompt = isPlainLanguage ? stage.plainLanguagePrompt : stage.prompt;

  const refMap = Object.fromEntries((scenario?.references || []).map((r) => [r.id, r]));

  const handleConfirm = () => {
    if (!selectedId || isLocked) return;
    onSelectOption?.(selectedId);
  };

  return (
    <section className="ecr-card ecr-stage-card" aria-labelledby="ecr-stage-heading">
      <div className="ecr-stage-topbar">
        <div className="ecr-card-badges">
          <span className={`ecr-pill ${stage.kind === 'detour' ? 'ecr-pill-warn' : 'ecr-pill-accent'}`}>
            {stage.kind === 'detour'
              ? isPlainLanguage
                ? 'Detour Check'
                : 'Course-Correction Detour'
              : `${isPlainLanguage ? 'Door' : 'Stage'} ${stage.stepNumber} of ${stage.totalMainSteps}`}
          </span>
          <span className="ecr-pill ecr-pill-neutral">
            <Compass size={14} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Untimed practice' : 'Untimed · Non-competitive'}</span>
          </span>
        </div>
      </div>

      <h2 id="ecr-stage-heading" ref={headingRef} tabIndex={-1} className="ecr-h2 ecr-focus-heading">
        {stageTitle}
      </h2>
      <p className="ecr-stage-prompt">{stagePrompt}</p>

      {hints.length > 0 && (
        <div className="ecr-hint-block">
          <div className="ecr-hint-controls">
            <button
              type="button"
              className="btn btn-secondary ecr-btn-sm"
              onClick={onRevealHint}
              disabled={hintsUsed >= hints.length || isLocked}
            >
              <HelpCircle size={15} aria-hidden="true" />
              <span>
                {hintsUsed >= hints.length
                  ? isPlainLanguage
                    ? 'All hints shown'
                    : 'All stage hints revealed'
                  : `${isPlainLanguage ? 'Show Hint' : 'Reveal Hint'} (${hintsUsed}/${hints.length})`}
              </span>
            </button>
          </div>
          {visibleHints.length > 0 && (
            <div className="ecr-hint-list" role="status" aria-live="polite">
              <strong>{isPlainLanguage ? 'Hints:' : 'Tiered Hints:'}</strong>
              <ol>
                {visibleHints.map((hint, idx) => (
                  <li key={idx}>{hint}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      <fieldset className="ecr-options-fieldset" disabled={isLocked}>
        <legend className="ecr-legend">
          {isPlainLanguage ? 'Pick the best office and rule:' : 'Select the competent authority and remedy:'}
        </legend>
        <div className="ecr-options-list">
          {(stage.options || []).map((option) => {
            const label = isPlainLanguage ? option.plainLanguageLabel : option.label;
            const activeValue = isLocked ? pendingChoice.optionId : selectedId;
            const isChecked = activeValue === option.id;

            return (
              <label
                key={option.id}
                className={`ecr-option-card ${isChecked ? 'is-selected' : ''} ${
                  isLocked && isChecked
                    ? pendingChoice.isOptimal
                      ? 'is-optimal'
                      : 'is-detour'
                    : ''
                }`}
              >
                <input
                  type="radio"
                  name={`escape-stage-${stage.id}`}
                  value={option.id}
                  checked={isChecked}
                  onChange={() => setSelectedId(option.id)}
                />
                <span>{label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!isLocked && (
        <div className="ecr-stage-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleConfirm}
            disabled={!selectedId}
          >
            {isPlainLanguage ? 'Check My Choice' : 'Lock Decision & Check Remedy'}
          </button>
          {!selectedId && (
            <span className="ecr-muted">
              {isPlainLanguage ? 'Choose one option above first.' : 'Select one option to inspect its statutory outcome.'}
            </span>
          )}
        </div>
      )}

      {isLocked && pendingChoice && (
        <div
          className={`ecr-outcome-box ${pendingChoice.isOptimal ? 'is-optimal' : 'is-detour'}`}
          role="status"
          aria-live="polite"
        >
          <div className="ecr-outcome-title">
            {pendingChoice.isOptimal ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <Info size={18} aria-hidden="true" />
            )}
            <strong>
              {pendingChoice.isOptimal
                ? isPlainLanguage
                  ? 'Right Path Unlocked'
                  : 'Optimal Institutional Path'
                : isPlainLanguage
                  ? 'Detour Ahead — Read Why'
                  : 'Course-Correction Branch'}
            </strong>
          </div>
          <p>
            {isPlainLanguage
              ? pendingChoice.plainLanguageExplanation
              : pendingChoice.explanation}
          </p>
          {pendingChoice.citationIds?.length > 0 && (
            <div className="ecr-citations">
              <p className="ecr-citations-label">
                <BookMarked size={15} aria-hidden="true" />
                <span>{isPlainLanguage ? 'Supporting Rules:' : 'Supporting Evidence & Rule Citations:'}</span>
              </p>
              <ul>
                {pendingChoice.citationIds.map((cid) => {
                  const ref = refMap[cid];
                  if (!ref) return null;
                  return (
                    <li key={cid}>
                      <strong>{ref.title}</strong> — {ref.citation} ({ref.jurisdiction}; effective {ref.effectiveDate})
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          <div className="ecr-stage-actions">
            <button type="button" className="btn btn-primary" onClick={onAdvance}>
              <span>
                {pendingChoice.isOptimal
                  ? isPlainLanguage
                    ? 'Go to Next Door'
                    : 'Continue to Next Stage'
                  : isPlainLanguage
                    ? 'Enter Detour to Fix Route'
                    : 'Inspect Detour & Recover'}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
