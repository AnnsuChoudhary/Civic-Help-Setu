import { ArrowLeft, ArrowRight, CheckCircle2, HelpCircle, Lightbulb, ShieldAlert } from 'lucide-react';
import {
  evaluateCorroborationStage,
  GAME_MODES,
} from '../../services/publicAssetMysteryService.js';

export default function MysteryBranchingStage({
  stage,
  stageIndex,
  totalMainStages,
  session,
  isPlainLanguage = false,
  headingRef = null,
  onRevealHint,
  onSelectOption,
  onToggleChecklist,
  onToggleUnsafeGuard,
  onUpdateNote,
  onAdvance,
  onBack,
  canGoBack = false,
}) {
  if (!stage) return null;

  const decision = session.decisions?.[stage.id] || null;
  const selectedOption = stage.options?.find((o) => o.id === decision?.optionId) || null;
  const revealedCount = Number(session.hintsRevealed?.[stage.id]) || 0;
  const hintsList =
    isPlainLanguage && Array.isArray(stage.plainLanguageHints)
      ? stage.plainLanguageHints
      : stage.hints || [];
  const visibleHints = hintsList.slice(0, revealedCount);

  const selectedChecklist = session.checklistSelections?.[stage.id] || [];
  const flaggedGuards = session.unsafeGuardFlags?.[stage.id] || [];
  const hasChecklist =
    Array.isArray(stage.corroborationChecklist) && stage.corroborationChecklist.length > 0;
  const hasGuards = Array.isArray(stage.unsafeClaimsGuard) && stage.unsafeClaimsGuard.length > 0;

  const corroborationEval =
    hasChecklist || hasGuards
      ? evaluateCorroborationStage(stage, selectedChecklist, flaggedGuards)
      : null;

  const stageTitle = isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title;
  const stagePrompt = isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt;

  return (
    <section className="pam-card pam-stage" aria-labelledby="pam-stage-heading">
      <div className="pam-stage-top">
        <span className="pam-pill">
          {stage.isBranchOnly
            ? 'Branch Remediation Check'
            : `Stage ${stageIndex + 1} of ${totalMainStages}`}
        </span>
        {session.mode === GAME_MODES.GUIDED_REVIEW && (
          <span className="pam-pill pam-pill--info">Guided Review Mode · Untimed</span>
        )}
      </div>

      <h2
        id="pam-stage-heading"
        ref={headingRef}
        tabIndex={-1}
        className="pam-stage-title"
      >
        {stageTitle}
      </h2>

      <p className="pam-stage-prompt">{stagePrompt}</p>

      {session.mode === GAME_MODES.GUIDED_REVIEW && (
        <div className="pam-alert pam-alert--info" role="note">
          <HelpCircle size={17} aria-hidden="true" />
          <span>
            <strong>Guided Review Tip:</strong> Focus on separating authoritative land deeds from
            unsigned drafts, stale sketches, and contractor billing tags before choosing a referral.
          </span>
        </div>
      )}

      <div className="pam-hint-block">
        <button
          type="button"
          className="pam-btn pam-btn--secondary"
          onClick={() => onRevealHint(stage.id)}
          disabled={revealedCount >= hintsList.length}
          aria-expanded={revealedCount > 0}
        >
          <Lightbulb size={16} aria-hidden="true" />
          <span>
            {revealedCount >= hintsList.length
              ? `All Hints Shown (${revealedCount}/${hintsList.length})`
              : `Reveal Hint (${revealedCount}/${hintsList.length})`}
          </span>
        </button>

        {visibleHints.length > 0 && (
          <ul className="pam-hint-list" aria-live="polite">
            {visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        )}
      </div>

      {hasChecklist && (
        <fieldset className="pam-fieldset">
          <legend className="pam-legend">
            {isPlainLanguage
              ? '1. Tick Official Checks to Request'
              : '1. Corroborating Verification Records to Request'}
          </legend>
          <div className="pam-check-list">
            {stage.corroborationChecklist.map((item) => {
              const checked = selectedChecklist.includes(item.id);
              return (
                <label key={item.id} className={`pam-check-item ${checked ? 'is-checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(stage.id, item.id)}
                  />
                  <span>
                    <strong>
                      {isPlainLanguage ? item.plainLanguageLabel || item.label : item.label}
                    </strong>
                    <small className="pam-item-reason">{item.reason}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {hasGuards && (
        <fieldset className="pam-fieldset pam-fieldset--guard">
          <legend className="pam-legend">
            <ShieldAlert size={15} aria-hidden="true" />{' '}
            {isPlainLanguage
              ? '2. Tick Unsafe or Fake Claims to Block'
              : '2. Unsafe Requests & Unverified Claims to Reject'}
          </legend>
          <div className="pam-check-list">
            {stage.unsafeClaimsGuard.map((guard) => {
              const rejected = flaggedGuards.includes(guard.id);
              return (
                <label key={guard.id} className={`pam-check-item ${rejected ? 'is-checked' : ''}`}>
                  <input
                    type="checkbox"
                    checked={rejected}
                    onChange={() => onToggleUnsafeGuard(stage.id, guard.id)}
                  />
                  <span>
                    <strong>
                      Reject:{' '}
                      {isPlainLanguage ? guard.plainLanguageLabel || guard.label : guard.label}
                    </strong>
                    <small className="pam-item-reason">{guard.reason}</small>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {corroborationEval && (
        <div className="pam-alert pam-alert--info" role="status" aria-live="polite">
          <span>
            Corroboration readiness: {corroborationEval.requiredMatches}/
            {corroborationEval.totalRequired} official checks selected ·{' '}
            {corroborationEval.guardsRejected}/{corroborationEval.totalGuards} unsafe requests
            rejected (+{corroborationEval.bonusPoints} practice pts).
          </span>
        </div>
      )}

      <fieldset className="pam-fieldset">
        <legend className="pam-legend">
          {isPlainLanguage ? 'Choose Your Decision' : 'Select Your Record-Linkage Decision'}
        </legend>
        <div className="pam-option-list">
          {(stage.options || []).map((opt) => {
            const isSelected = decision?.optionId === opt.id;
            const optLabel = isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label;
            return (
              <label key={opt.id} className={`pam-option-card ${isSelected ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name={`stage-${stage.id}`}
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => onSelectOption(stage.id, opt.id)}
                />
                <span className="pam-option-text">{optLabel}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {selectedOption && (
        <div
          className={`pam-outcome ${selectedOption.isOptimal ? 'is-optimal' : 'is-review'}`}
          role="status"
          aria-live="polite"
        >
          <div className="pam-outcome-head">
            <CheckCircle2 size={18} aria-hidden="true" />
            <strong>{selectedOption.outcomeTitle}</strong>
            <span className="pam-points-pill">+{selectedOption.points} practice pts</span>
          </div>
          <p>
            {isPlainLanguage
              ? selectedOption.plainLanguageExplanation || selectedOption.explanation
              : selectedOption.explanation}
          </p>
          <p className="pam-citation">
            <strong>Supporting Evidence / Rule Citation:</strong> {selectedOption.citation}
          </p>
        </div>
      )}

      <div className="pam-note-box">
        <label htmlFor="pam-scratchpad-note" className="pam-note-label">
          Optional Verification Scratchpad (Synthetic Notes Only — Never enter Aadhaar, PAN, OTPs,
          or bank details)
        </label>
        <textarea
          id="pam-scratchpad-note"
          rows={2}
          className="pam-textarea"
          value={session.fieldNote || ''}
          onChange={(e) => onUpdateNote(e.target.value)}
          placeholder="Jot down parcel ID mismatches or referral questions for your own practice..."
        />
        {session.fieldNoteWarning && (
          <div className="pam-alert pam-alert--danger" role="alert">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>{session.fieldNoteWarning}</span>
          </div>
        )}
      </div>

      <div className="pam-stage-actions">
        <button
          type="button"
          className="pam-btn pam-btn--secondary"
          onClick={onBack}
          disabled={!canGoBack}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Previous Stage</span>
        </button>

        <button
          type="button"
          className="pam-btn pam-btn--primary"
          onClick={() => onAdvance(stage.id)}
          disabled={!selectedOption}
        >
          <span>
            {selectedOption?.nextStageId === 'debrief'
              ? 'Complete & View Debrief'
              : 'Continue to Next Stage'}
          </span>
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
