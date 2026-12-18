import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Info, Lightbulb } from 'lucide-react';
import {
  GAME_MODES,
  getAvailableHintsForStage,
  resolveBranchContext,
} from '../../services/schemeChangeImpactService';

export default function BranchingDecisionStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onSelectDecision,
  onRevealHint,
  onAdvance,
}) {
  const existingDecision = session?.decisions?.[stage?.id] || null;
  const [draftOptionId, setDraftOptionId] = useState(existingDecision?.optionId || '');

  if (!stage || (stage.kind !== 'diff_audit' && stage.kind !== 'branching_decision')) {
    return null;
  }

  const branchContext = resolveBranchContext(stage, session);
  const visibleHints = getAvailableHintsForStage(scenario, stage.id, session);
  const hasMoreHints =
    session.mode !== GAME_MODES.GUIDED &&
    Array.isArray(stage.hints) &&
    visibleHints.length < stage.hints.length;
  const sourceById = new Map((scenario?.sources || []).map((s) => [s.id, s]));

  const activeChoice = existingDecision?.optionId || draftOptionId;

  return (
    <section className="sci-card sci-stage-card" aria-labelledby="sci-stage-heading">
      <div className="sci-stage-header">
        <h2 id="sci-stage-heading" tabIndex={-1} className="sci-stage-title">
          {isPlainLanguage ? stage.plainTitle || stage.title : stage.title}
        </h2>
        <p className="sci-stage-prompt">
          {isPlainLanguage ? stage.plainPrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      {branchContext && (
        <div className="sci-alert sci-alert-info" role="note">
          <Info size={18} aria-hidden="true" />
          <div>
            <strong>Branch Context:</strong> {branchContext}
          </div>
        </div>
      )}

      {(visibleHints.length > 0 || hasMoreHints) && (
        <div className="sci-hints-box">
          <div className="sci-hints-header">
            <span className="sci-hints-title">
              <Lightbulb size={15} aria-hidden="true" />
              {session.mode === GAME_MODES.GUIDED ? 'Guided Rule Hints' : 'Optional Practice Hints'}
            </span>
            {hasMoreHints && (
              <button
                type="button"
                className="sci-btn-secondary sci-btn-sm"
                onClick={() => onRevealHint(stage.id)}
              >
                <HelpCircle size={14} aria-hidden="true" /> Reveal Practice Hint
              </button>
            )}
          </div>
          {visibleHints.length > 0 && (
            <ul className="sci-hint-list">
              {visibleHints.map((h) => (
                <li key={h.id}>{isPlainLanguage ? h.plainText || h.text : h.text}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <fieldset className="sci-options-fieldset">
        <legend className="sci-sr-only">Choose one response for {stage.title}</legend>
        <div className="sci-options-grid">
          {(stage.options || []).map((opt) => {
            const isSelected = activeChoice === opt.id;
            const inputId = `sci-opt-${stage.id}-${opt.id}`;
            return (
              <label
                key={opt.id}
                htmlFor={inputId}
                className={`sci-option-card ${isSelected ? 'is-selected' : ''}`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={`stage-${stage.id}`}
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => setDraftOptionId(opt.id)}
                />
                <span className="sci-option-text">
                  {isPlainLanguage ? opt.plainLabel || opt.label : opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="sci-stage-actions">
        <button
          type="button"
          className="sci-btn-primary"
          disabled={!draftOptionId}
          onClick={() => onSelectDecision(stage.id, draftOptionId)}
        >
          Confirm Decision
        </button>

        {existingDecision && (
          <button type="button" className="sci-btn-secondary" onClick={onAdvance}>
            Continue to Next Step <ArrowRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      {existingDecision && (
        <div className="sci-outcome-banner" role="status" aria-live="polite">
          <div className="sci-outcome-top">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              Outcome Recorded (+{existingDecision.scoreDelta} alignment points) ·{' '}
              {existingDecision.outcomeTitle}
            </strong>
          </div>
          <p>
            {isPlainLanguage
              ? existingDecision.plainExplanation || existingDecision.explanation
              : existingDecision.explanation}
          </p>
          {existingDecision.sourceIds?.length > 0 && (
            <p className="sci-cite-line">
              Supporting Rule Sources:{' '}
              {existingDecision.sourceIds
                .map((sid) => {
                  const s = sourceById.get(sid);
                  return s
                    ? `${s.referenceCode || s.id} (${s.sourceVersion}, Eff. ${s.effectiveDate})`
                    : sid;
                })
                .join(' · ')}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
