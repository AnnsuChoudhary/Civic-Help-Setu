import { useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, HelpCircle, Info } from 'lucide-react';
import { GAME_MODES, getAvailableHintsForStage } from '../../services/wardBoundarySimulatorService';

export default function BranchingDecisionStage({
  stage,
  scenario,
  session,
  isPlainLanguage = false,
  onConfirmDecision,
  onRevealHint,
  onAdvance,
}) {
  const existingDecision = session.decisions?.[stage.id] || null;
  const [selectedOptionId, setSelectedOptionId] = useState(existingDecision?.optionId || '');
  const hints = getAvailableHintsForStage(scenario, stage.id);

  const conditionalNote = stage.conditionalIntro
    ? (session.branchTags || []).map((tag) => stage.conditionalIntro[tag]).find(Boolean)
    : null;

  const activeChoiceId = existingDecision?.optionId || selectedOptionId;

  return (
    <section className="wb-card wb-stage-card" aria-labelledby={`wb-stage-${stage.id}`}>
      <div className="wb-stage-header">
        <h2 id={`wb-stage-${stage.id}`} className="wb-section-heading">
          {isPlainLanguage ? stage.plainTitle || stage.title : stage.title}
        </h2>
        {conditionalNote && (
          <div className="wb-branch-context" role="note">
            <Info size={16} aria-hidden="true" />
            <span>
              <strong>Branch Context:</strong> {conditionalNote}
            </span>
          </div>
        )}
        <p className="wb-stage-prompt">
          {isPlainLanguage ? stage.plainPrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      {session.mode === GAME_MODES.GUIDED && hints.length > 0 && (
        <div className="wb-guided-tip" role="note">
          <Info size={16} aria-hidden="true" />
          <span>Guided Mode: Hints cite the fictional rule code and stay penalty-free.</span>
        </div>
      )}

      {hints.length > 0 && (
        <div className="wb-hint-box">
          {hints.map((hint) => {
            const isOpen = session.revealedHintIds.includes(hint.id);
            return (
              <div key={hint.id}>
                {!isOpen ? (
                  <button
                    type="button"
                    className="wb-btn-secondary"
                    onClick={() => onRevealHint(hint.id)}
                  >
                    <HelpCircle size={15} aria-hidden="true" />
                    Reveal Practice Hint ({hint.ruleRef})
                  </button>
                ) : (
                  <div className="wb-hint-revealed" role="status">
                    <strong>Hint ({hint.ruleRef}):</strong>{' '}
                    {isPlainLanguage ? hint.plainText || hint.text : hint.text}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <fieldset className="wb-fieldset" disabled={Boolean(existingDecision)}>
        <legend className="wb-legend">Choose how to handle this transition step</legend>
        <div className="wb-option-list">
          {(stage.options || []).map((opt) => {
            const checked = activeChoiceId === opt.id;
            return (
              <label
                key={opt.id}
                className={`wb-option-card ${checked ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name={`stage-${stage.id}`}
                  value={opt.id}
                  checked={checked}
                  onChange={() => setSelectedOptionId(opt.id)}
                />
                <span className="wb-option-text">
                  {isPlainLanguage ? opt.plainLabel || opt.label : opt.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {!existingDecision ? (
        <div className="wb-stage-actions">
          <button
            type="button"
            className="wb-btn-primary"
            disabled={!selectedOptionId}
            onClick={() => onConfirmDecision(stage.id, selectedOptionId)}
          >
            Confirm Decision
          </button>
        </div>
      ) : (
        <div className="wb-outcome-panel" role="status" aria-live="polite">
          <div className="wb-outcome-head">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              Outcome Recorded (+{existingDecision.alignmentDelta} alignment points)
            </strong>
          </div>
          <p className="wb-outcome-body">
            {isPlainLanguage
              ? existingDecision.plainExplanation || existingDecision.explanation
              : existingDecision.explanation}
          </p>

          {existingDecision.citedEvidence?.length > 0 && (
            <div className="wb-citation-block">
              <h3>
                <BookOpen size={15} aria-hidden="true" /> Supporting Evidence & Rule Citations
              </h3>
              <ul className="wb-outcome-list">
                {existingDecision.citedEvidence.map((ev) => (
                  <li key={ev.id} className="wb-evidence-item">
                    <strong>{isPlainLanguage ? ev.plainTitle || ev.title : ev.title}:</strong>{' '}
                    {isPlainLanguage ? ev.plainDetail || ev.detail : ev.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {existingDecision.citedSources?.length > 0 && (
            <div className="wb-source-citations">
              {existingDecision.citedSources.map((src) => (
                <p key={src.id} className="wb-citation">
                  Cited Source: [{src.referenceCode || src.id}] {src.title} · Jurisdiction:{' '}
                  {src.jurisdiction} · Version {src.sourceVersion} (Effective {src.effectiveDate} ·{' '}
                  {src.verificationStatus === 'verified' ? 'Verified' : 'Unverified Draft'})
                </p>
              ))}
            </div>
          )}

          <div className="wb-stage-actions">
            <button type="button" className="wb-btn-primary" onClick={onAdvance}>
              Continue to Next Step <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
