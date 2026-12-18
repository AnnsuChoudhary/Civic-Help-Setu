import { useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, Lightbulb, Scale } from 'lucide-react';
import { SCORING_DIMENSIONS } from '../../services/communityMediationService';

export default function MediationStageCard({
  scenario,
  stage,
  sessionState,
  isPlainLanguage = false,
  headingRef,
  onSelectOption,
  onRevealHint,
  onAdvance,
}) {
  const [selectedOptionId, setSelectedOptionId] = useState('');
  const [prevStageId, setPrevStageId] = useState(stage?.id || '');

  if ((stage?.id || '') !== prevStageId) {
    setPrevStageId(stage?.id || '');
    setSelectedOptionId('');
  }

  if (!scenario || !stage) return null;

  const pending =
    sessionState?.pendingChoice && sessionState.pendingChoice.stageId === stage.id
      ? sessionState.pendingChoice
      : null;

  const hints = Array.isArray(stage.hints) ? stage.hints : [];
  const hintsUsed = sessionState?.hintsUsedByStage?.[stage.id] || 0;
  const visibleHints = hints.slice(0, hintsUsed);

  const speaker = (scenario.parties || []).find((p) => p.id === stage.activeSpeakerId);
  const progressPercent = Math.min(
    100,
    Math.round(((stage.stepNumber || 1) / (stage.totalMainSteps || 4)) * 100)
  );

  const refLookup = new Map((scenario.references || []).map((r) => [r.id, r]));

  const handleLock = () => {
    if (!selectedOptionId || pending) return;
    onSelectOption(selectedOptionId);
  };

  return (
    <section className="cma-card cma-stage-card" aria-labelledby="cma-stage-heading">
      <div className="cma-stage-meta">
        <div className="cma-card-badges">
          <span className={`cma-pill ${stage.kind === 'detour' ? 'cma-pill-warn' : 'cma-pill-accent'}`}>
            {stage.kind === 'detour'
              ? isPlainLanguage
                ? 'Course-Correction Step'
                : 'Process Repair Detour'
              : `Step ${stage.stepNumber} of ${stage.totalMainSteps}`}
          </span>
          <span className="cma-pill cma-pill-neutral">
            {isPlainLanguage ? 'Untimed · Take your time' : 'Untimed Practice Mode'}
          </span>
          {speaker && (
            <span className="cma-pill cma-pill-tag">
              {isPlainLanguage ? `Listening to: ${speaker.name}` : `Focus Party: ${speaker.name}`}
            </span>
          )}
        </div>

        <div
          className="cma-progress-wrap"
          role="progressbar"
          aria-label="Mediation exercise progress"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="cma-progress-fill" style={{ width: `${progressPercent}%` }} />
        </div>
      </div>

      <h2
        id="cma-stage-heading"
        ref={headingRef}
        tabIndex={-1}
        className="cma-h2 cma-focus-heading"
      >
        {isPlainLanguage ? stage.plainLanguageTitle : stage.title}
      </h2>

      <p className="cma-stage-prompt">
        {isPlainLanguage ? stage.plainLanguagePrompt : stage.prompt}
      </p>

      {hints.length > 0 && (
        <div className="cma-hints-box">
          <div className="cma-hints-header">
            <span className="cma-muted">
              <HelpCircle size={15} aria-hidden="true" />{' '}
              {isPlainLanguage
                ? `Practice hints (${hintsUsed}/${hints.length})`
                : `Facilitator hints (${hintsUsed}/${hints.length})`}
            </span>
            <button
              type="button"
              className="btn btn-secondary cma-btn-sm"
              onClick={onRevealHint}
              disabled={hintsUsed >= hints.length || Boolean(pending)}
            >
              <Lightbulb size={14} aria-hidden="true" />
              <span>
                {hintsUsed >= hints.length
                  ? isPlainLanguage
                    ? 'All Hints Shown'
                    : 'All Hints Revealed'
                  : isPlainLanguage
                    ? 'Show Hint'
                    : 'Reveal Hint'}
              </span>
            </button>
          </div>

          {visibleHints.length > 0 && (
            <ul className="cma-hint-list" aria-live="polite">
              {visibleHints.map((hint) => (
                <li key={hint.id} className="cma-hint-item">
                  <p>{isPlainLanguage ? hint.plainLanguageText : hint.text}</p>
                  <span className="cma-muted">
                    <strong>{isPlainLanguage ? 'Check:' : 'Evidence cue:'}</strong>{' '}
                    {hint.evidenceCue}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {!pending ? (
        <fieldset className="cma-options-fieldset">
          <legend className="cma-legend">
            {isPlainLanguage ? 'Choose what the facilitator should do:' : 'Select your mediation response:'}
          </legend>
          <div className="cma-options-list">
            {(stage.options || []).map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              return (
                <label
                  key={opt.id}
                  className={`cma-option-label ${isSelected ? 'is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`stage-option-${stage.id}`}
                    value={opt.id}
                    checked={isSelected}
                    onChange={() => setSelectedOptionId(opt.id)}
                  />
                  <span>{isPlainLanguage ? opt.plainLanguageLabel : opt.label}</span>
                </label>
              );
            })}
          </div>
          <div className="cma-stage-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedOptionId}
              onClick={handleLock}
            >
              <Scale size={16} aria-hidden="true" />
              <span>{isPlainLanguage ? 'Confirm Choice' : 'Lock Mediation Choice'}</span>
            </button>
          </div>
        </fieldset>
      ) : (
        <div
          className={`cma-feedback-box ${pending.isRecommended ? 'is-recommended' : 'is-detour'}`}
          role="status"
          aria-live="polite"
        >
          <div className="cma-feedback-top">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>
              {pending.isRecommended
                ? isPlainLanguage
                  ? 'Strong Mediation Practice'
                  : 'Balanced Process Choice'
                : isPlainLanguage
                  ? 'Let’s Pause & Repair This Step'
                  : 'Process Gap Detected — Detour Ahead'}
            </strong>
            <span className="cma-pill cma-pill-neutral">+{pending.pointsAwarded} practice pts</span>
          </div>

          <p>
            <strong>{isPlainLanguage ? 'Why this matters:' : 'Reasoning:'}</strong>{' '}
            {isPlainLanguage ? pending.plainLanguageReasoning : pending.reasoning}
          </p>

          <div className="cma-evidence-block">
            <strong>{isPlainLanguage ? 'What we noticed:' : 'Decision Evidence:'}</strong>
            <ul>
              {(isPlainLanguage
                ? pending.plainLanguageEvidencePoints
                : pending.evidencePoints
              ).map((pt, i) => (
                <li key={i}>{pt}</li>
              ))}
            </ul>
          </div>

          {Object.keys(pending.rubricImpact || {}).length > 0 && (
            <div className="cma-rubric-chips">
              {Object.entries(pending.rubricImpact).map(([dimKey, delta]) => {
                const dim = SCORING_DIMENSIONS[dimKey];
                return (
                  <span key={dimKey} className="cma-pill cma-pill-tag">
                    {isPlainLanguage ? dim?.plainLanguageLabel : dim?.label}: +{delta}
                  </span>
                );
              })}
            </div>
          )}

          <div className="cma-citations-row">
            {(pending.citationIds || []).map((cid) => {
              const ref = refLookup.get(cid);
              return (
                <span key={cid} className="cma-pill cma-pill-neutral">
                  {ref ? ref.title : cid}
                  {ref?.verificationStatus === 'unverified' ? ' (Unverified)' : ''}
                  {ref?.verificationStatus === 'stale' ? ' (Stale)' : ''}
                </span>
              );
            })}
          </div>

          <div className="cma-stage-actions">
            <button type="button" className="btn btn-primary" onClick={onAdvance}>
              <span>
                {pending.isRecommended
                  ? isPlainLanguage
                    ? 'Go to Next Step'
                    : 'Continue to Next Stage'
                  : isPlainLanguage
                    ? 'Fix This in Detour Step'
                    : 'Enter Repair Detour'}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
