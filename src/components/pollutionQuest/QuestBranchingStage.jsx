import { AlertCircle, ArrowRight, BookOpen, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import {
  evaluateHealthClaimGuard,
  evaluateMetadataChecklist,
} from '../../services/pollutionEvidenceQuestService.js';

export default function QuestBranchingStage({
  stage,
  session,
  isPlainLanguage = false,
  headingRef,
  onSelectOption,
  onAdvance,
  onRevealHint,
  onToggleMetadata,
  onToggleHealthGuard,
  onUpdateFieldNote,
}) {
  if (!stage || !session) return null;

  const decision = session.decisions?.[stage.id] || null;
  const hintsRevealedCount = Number(session.hintsRevealed?.[stage.id]) || 0;
  const totalHints = stage.hints?.length || 0;
  const visibleHints = (stage.hints || []).slice(0, hintsRevealedCount);

  const selectedMetadata = session.metadataSelections?.[stage.id] || [];
  const metaEval = evaluateMetadataChecklist(stage, selectedMetadata);

  const flaggedClaims = session.healthGuardFlags?.[stage.id] || [];
  const guardEval = evaluateHealthClaimGuard(stage, flaggedClaims);

  const stageTitle = isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title;
  const stagePrompt = isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt;

  return (
    <section className="peq-card peq-stage" aria-labelledby="peq-stage-heading">
      <div className="peq-stage-header">
        <div>
          <span className="peq-pill">
            {stage.isBranchOnly ? 'Follow-up Branch Check' : `Stage ${stage.order}`}
          </span>
          <h2 id="peq-stage-heading" ref={headingRef} tabIndex={-1} className="peq-section-title">
            {stageTitle}
          </h2>
        </div>

        <button
          type="button"
          className="peq-btn peq-btn--secondary"
          onClick={() => onRevealHint(stage.id)}
          disabled={hintsRevealedCount >= totalHints}
          aria-expanded={hintsRevealedCount > 0}
          aria-controls={`peq-hints-${stage.id}`}
        >
          <HelpCircle size={16} aria-hidden="true" />
          <span>
            {hintsRevealedCount >= totalHints
              ? `All Hints Shown (${totalHints}/${totalHints})`
              : `Show Hint (${hintsRevealedCount}/${totalHints})`}
          </span>
        </button>
      </div>

      <p className="peq-stage-prompt">{stagePrompt}</p>

      {visibleHints.length > 0 && (
        <div
          id={`peq-hints-${stage.id}`}
          className="peq-hint-box"
          role="region"
          aria-label="Practice hints"
        >
          <strong>Practice Hints (Untimed, no score penalty):</strong>
          <ul>
            {visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {Array.isArray(stage.metadataChecklist) && stage.metadataChecklist.length > 0 && (
        <fieldset className="peq-subcheck-fieldset">
          <legend className="peq-subcheck-legend">
            Metadata Audit Checklist — select every missing field:
          </legend>
          <div className="peq-check-grid">
            {stage.metadataChecklist.map((item) => {
              const checked = selectedMetadata.includes(item.id);
              return (
                <label key={item.id} className={`peq-check-option ${checked ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleMetadata(stage.id, item.id)}
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
          {metaEval && selectedMetadata.length > 0 && (
            <div className="peq-inline-eval" role="status" aria-live="polite">
              {metaEval.allMissingIdentified
                ? `All ${metaEval.totalMissingCount} missing metadata fields identified.`
                : `Identified ${metaEval.caughtCount} of ${metaEval.totalMissingCount} missing fields (${metaEval.falsePositiveCount} already present item selected).`}
            </div>
          )}
        </fieldset>
      )}

      {Array.isArray(stage.healthClaimsGuard) && stage.healthClaimsGuard.length > 0 && (
        <fieldset className="peq-subcheck-fieldset">
          <legend className="peq-subcheck-legend">
            Health Conclusion Guardrail — flag any unsupported health or medical claim:
          </legend>
          <div className="peq-check-grid">
            {stage.healthClaimsGuard.map((claim) => {
              const checked = flaggedClaims.includes(claim.id);
              return (
                <label key={claim.id} className={`peq-check-option ${checked ? 'is-selected' : ''}`}>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleHealthGuard(stage.id, claim.id)}
                  />
                  <span>{claim.text}</span>
                </label>
              );
            })}
          </div>
          {guardEval && flaggedClaims.length > 0 && (
            <div className="peq-inline-eval" role="status" aria-live="polite">
              {guardEval.allUnsupportedCaught
                ? `Correctly flagged unsupported health conclusion (${guardEval.caughtUnsupportedCount}/${guardEval.totalUnsupportedCount}).`
                : `Flagged ${guardEval.caughtUnsupportedCount}/${guardEval.totalUnsupportedCount} unsupported claim(s); ${guardEval.overFlaggedCount} evidence-bounded statement(s) marked.`}
            </div>
          )}
        </fieldset>
      )}

      <fieldset className="peq-options-fieldset">
        <legend className="peq-subcheck-legend">Choose your validation decision:</legend>
        <div className="peq-options-list">
          {stage.options.map((opt) => {
            const labelText = isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label;
            const checked = decision?.optionId === opt.id;
            return (
              <label key={opt.id} className={`peq-option-card ${checked ? 'is-selected' : ''}`}>
                <input
                  type="radio"
                  name={`stage-decision-${stage.id}`}
                  value={opt.id}
                  checked={checked}
                  onChange={() => onSelectOption(stage.id, opt.id)}
                />
                <span className="peq-option-text">{labelText}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="peq-note-field">
        <label htmlFor={`peq-note-${stage.id}`} className="peq-note-label">
          Optional Practice Field Note (synthetic notes only — never enter real IDs, phone numbers, OTPs, or financial data)
        </label>
        <textarea
          id={`peq-note-${stage.id}`}
          rows={2}
          className="peq-textarea"
          value={session.fieldNote || ''}
          onChange={(e) => onUpdateFieldNote(e.target.value)}
          placeholder="Example: Request co-location calibration and dry-weather comparison before escalating."
        />
        {session.fieldNoteWarning && (
          <div className="peq-warning-inline" role="alert">
            <ShieldAlert size={15} aria-hidden="true" />
            <span>{session.fieldNoteWarning}</span>
          </div>
        )}
      </div>

      {decision && (
        <div
          className={`peq-outcome-box ${decision.isOptimal ? 'peq-outcome-box--good' : 'peq-outcome-box--info'}`}
          role="status"
          aria-live="polite"
        >
          <div className="peq-outcome-title">
            {decision.isOptimal ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertCircle size={18} aria-hidden="true" />
            )}
            <strong>{decision.outcomeTitle}</strong>
            <span className="peq-points-chip">+{decision.points} practice pts</span>
          </div>
          <p className="peq-outcome-explanation">{decision.explanation}</p>
          <p className="peq-outcome-citation">
            <BookOpen size={14} aria-hidden="true" className="peq-inline-icon" />
            <strong>Supporting rule / evidence:</strong> {decision.citation}
          </p>
          <div className="peq-stage-actions">
            <button
              type="button"
              className="peq-btn peq-btn--primary"
              onClick={onAdvance}
            >
              <span>
                {decision.nextStageId === 'debrief'
                  ? 'View Validation Debrief'
                  : 'Continue to Next Stage'}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
