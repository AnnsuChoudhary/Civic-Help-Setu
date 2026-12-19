import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  evaluateCorrectionStage,
  GAME_MODES,
  getOrderedMainStages,
  getStageById,
} from '../../services/translationTournamentService.js';

export default function TournamentBranchingStage({
  scenario,
  session,
  isPlainLanguage = false,
  stageHeadingRef,
  onSelectMode,
  onRevealHint,
  onSelectClauseCorrection,
  onToggleChecklist,
  onToggleUnsafeShortcut,
  onUpdateReviewerNote,
  onSelectOption,
  onAdvance,
  onBack,
  onRestart,
}) {
  const [noteWarning, setNoteWarning] = useState('');

  const stage = getStageById(scenario, session?.currentStageId);
  if (!scenario || !session || !stage) return null;

  const mainStages = getOrderedMainStages(scenario);
  const currentMainIdx = mainStages.findIndex((s) => s.id === stage.id);
  const progressStep = stage.isBranchOnly
    ? mainStages.findIndex((s) => s.order >= Math.floor(stage.order || 1)) + 1
    : currentMainIdx + 1;
  const totalMain = mainStages.length;

  const currentDecision = session.decisions?.[stage.id];
  const selectedOption = stage.options?.find((o) => o.id === currentDecision?.optionId) || null;
  const revealedCount = Number(session.hintsRevealed?.[stage.id]) || 0;
  const hints = Array.isArray(stage.hints) ? stage.hints : [];
  const visibleHints = hints.slice(0, revealedCount);

  const stageTitle = isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title;
  const stagePrompt = isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt;

  const isCorrectionBuilder = stage.stageType === 'correction_builder';
  const correctableClauses = (scenario.clausePairs || []).filter(
    (c) => Array.isArray(c.correctionOptions) && c.correctionOptions.length > 0
  );
  const checklistSelection = session.checklistSelections?.[stage.id] || [];
  const rejectedShortcuts = session.unsafeShortcutFlags?.[stage.id] || [];
  const correctionEval = isCorrectionBuilder
    ? evaluateCorrectionStage(
        scenario,
        stage,
        session.clauseCorrections,
        checklistSelection,
        rejectedShortcuts
      )
    : null;

  const handleNoteChange = (e) => {
    const res = onUpdateReviewerNote?.(e.target.value);
    if (res?.blocked) {
      setNoteWarning(res.reason);
    } else {
      setNoteWarning('');
    }
  };

  return (
    <section className="tqt-card tqt-stage" aria-labelledby="tqt-stage-heading">
      <div className="tqt-stage-top">
        <div className="tqt-stage-progress">
          <span className="tqt-pill tqt-pill--accent">
            {stage.isBranchOnly
              ? 'Branch Remediation Checkpoint'
              : `Stage ${Math.max(1, progressStep)} of ${totalMain}`}
          </span>
          <span className="tqt-score-pill">
            Practice Points: <strong>{session.score}</strong> / {session.maxScore} (Untimed)
          </span>
        </div>

        <div className="tqt-mode-switch" role="group" aria-label="Gameplay mode">
          <button
            type="button"
            className={`tqt-btn tqt-btn--sm ${
              session.mode === GAME_MODES.PRACTICE ? 'tqt-btn--primary' : 'tqt-btn--secondary'
            }`}
            onClick={() => onSelectMode?.(GAME_MODES.PRACTICE)}
            aria-pressed={session.mode === GAME_MODES.PRACTICE}
          >
            Untimed Practice
          </button>
          <button
            type="button"
            className={`tqt-btn tqt-btn--sm ${
              session.mode === GAME_MODES.GUIDED_REVIEW ? 'tqt-btn--primary' : 'tqt-btn--secondary'
            }`}
            onClick={() => onSelectMode?.(GAME_MODES.GUIDED_REVIEW)}
            aria-pressed={session.mode === GAME_MODES.GUIDED_REVIEW}
          >
            Guided Quality Review
          </button>
        </div>
      </div>

      {session.mode === GAME_MODES.GUIDED_REVIEW && (
        <div className="tqt-guided-banner" role="note">
          <strong>Guided Review Tip:</strong> Verify every modal verb, negation, date anchor, and
          authority name against the Approved Source column before selecting an outcome.
        </div>
      )}

      <h2
        id="tqt-stage-heading"
        ref={stageHeadingRef}
        tabIndex={-1}
        className="tqt-stage-title"
      >
        {stageTitle}
      </h2>

      <p className="tqt-stage-prompt">{stagePrompt}</p>

      <div className="tqt-hints-box">
        <div className="tqt-hints-header">
          <button
            type="button"
            className="tqt-btn tqt-btn--secondary tqt-btn--sm"
            onClick={() => onRevealHint?.(stage.id)}
            disabled={revealedCount >= hints.length}
          >
            <HelpCircle size={14} aria-hidden="true" />
            <span>
              {revealedCount >= hints.length
                ? `All Hints Shown (${hints.length}/${hints.length})`
                : `Show Hint (${revealedCount}/${hints.length})`}
            </span>
          </button>
        </div>
        {visibleHints.length > 0 && (
          <ul className="tqt-hints-list" aria-live="polite">
            {visibleHints.map((hint, idx) => (
              <li key={idx}>
                <strong>Hint {idx + 1}:</strong> {hint}
              </li>
            ))}
          </ul>
        )}
      </div>

      {isCorrectionBuilder && (
        <div className="tqt-correction-builder">
          <div className="tqt-subpanel">
            <h3 className="tqt-subpanel-title">
              1. Select Verified Replacement Wording for Hazardous Clauses
            </h3>
            <p className="tqt-muted">
              Pick the accurate, plain-language replacement for each flagged clause below.
            </p>
            {correctableClauses.map((clause) => {
              const chosenId = session.clauseCorrections?.[clause.id] || '';
              const chosenOpt = clause.correctionOptions.find((o) => o.id === chosenId);
              return (
                <div key={clause.id} className="tqt-clause-fix-box">
                  <label htmlFor={`fix-${clause.id}`} className="tqt-fix-label">
                    <strong>{clause.clauseRef}</strong>
                  </label>
                  <select
                    id={`fix-${clause.id}`}
                    className="tqt-select"
                    value={chosenId}
                    onChange={(e) => onSelectClauseCorrection?.(clause.id, e.target.value)}
                  >
                    <option value="">-- Choose replacement wording --</option>
                    {clause.correctionOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  {chosenOpt && (
                    <div
                      className={`tqt-fix-feedback ${
                        chosenOpt.isAccurate ? 'is-ok' : 'is-warn'
                      }`}
                      role="status"
                    >
                      <p>
                        <strong>Proposed text:</strong> {chosenOpt.proposedText}
                      </p>
                      <p>
                        <strong>Review check:</strong> {chosenOpt.rationale}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="tqt-subpanel">
            <h3 className="tqt-subpanel-title">2. Bilingual Human-Review Checklist</h3>
            <ul className="tqt-check-list">
              {(stage.humanReviewChecklist || []).map((item) => {
                const checked = checklistSelection.includes(item.id);
                return (
                  <li key={item.id}>
                    <label className="tqt-check-item">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleChecklist?.(stage.id, item.id)}
                      />
                      <span>{item.label}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="tqt-subpanel tqt-subpanel--guard">
            <h3 className="tqt-subpanel-title">
              <ShieldAlert size={16} aria-hidden="true" />
              <span>3. Block Unsafe Machine-Translation Shortcuts</span>
            </h3>
            <p className="tqt-muted">
              Explicitly mark each unsafe shortcut below as rejected before sending to human review.
            </p>
            <ul className="tqt-check-list">
              {(stage.unsafeShortcutsGuard || []).map((guard) => {
                const rejected = rejectedShortcuts.includes(guard.id);
                return (
                  <li key={guard.id}>
                    <label className="tqt-check-item">
                      <input
                        type="checkbox"
                        checked={rejected}
                        onChange={() => onToggleUnsafeShortcut?.(stage.id, guard.id)}
                      />
                      <span>Reject: {guard.label}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="tqt-subpanel">
            <label htmlFor="tqt-reviewer-note" className="tqt-subpanel-title">
              4. Optional Reviewer Note for Human Sign-Off (No Real IDs or Secrets)
            </label>
            <textarea
              id="tqt-reviewer-note"
              className="tqt-textarea"
              rows={3}
              value={session.reviewerNote || ''}
              onChange={handleNoteChange}
              placeholder="Summarize why the clause meaning shifted (synthetic note only; never enter Aadhaar, PAN, OTPs, or passwords)..."
            />
            {noteWarning && (
              <div className="tqt-alert tqt-alert--danger" role="alert">
                <AlertTriangle size={16} aria-hidden="true" />
                <span>{noteWarning}</span>
              </div>
            )}
          </div>

          {correctionEval && (
            <div className="tqt-correction-summary" role="status">
              <strong>Correction Packet Readiness:</strong>{' '}
              {correctionEval.accurateCorrections}/{correctionEval.totalCorrectableClauses} accurate
              clause fixes · {correctionEval.requiredChecksMet}/
              {correctionEval.totalRequiredChecks} checklist checks ·{' '}
              {correctionEval.shortcutsRejected}/{correctionEval.totalShortcuts} unsafe shortcuts
              blocked.
            </div>
          )}
        </div>
      )}

      <fieldset className="tqt-options-fieldset">
        <legend className="tqt-options-legend">
          {isCorrectionBuilder ? 'Submit Human-Review Packet' : 'Select Your Review Decision'}
        </legend>
        <div className="tqt-options-list">
          {(stage.options || []).map((opt) => {
            const labelText = isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label;
            const isSelected = currentDecision?.optionId === opt.id;
            return (
              <label
                key={opt.id}
                className={`tqt-option-card ${isSelected ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name={`stage-${stage.id}`}
                  value={opt.id}
                  checked={isSelected}
                  onChange={() => onSelectOption?.(stage.id, opt.id)}
                />
                <span>{labelText}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {selectedOption && (
        <div
          className={`tqt-outcome-box ${
            selectedOption.isRecommended ? 'is-recommended' : 'is-remediation'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="tqt-outcome-head">
            {selectedOption.isRecommended ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertTriangle size={18} aria-hidden="true" />
            )}
            <strong>
              {selectedOption.isRecommended
                ? 'Outcome Explained'
                : 'Course Correction Needed — Remediation Next'}
            </strong>
          </div>
          <p>
            {isPlainLanguage
              ? selectedOption.plainLanguageExplanation || selectedOption.explanation
              : selectedOption.explanation}
          </p>
          <p className="tqt-citation">
            <strong>Supporting Evidence / Rule Citation:</strong> {selectedOption.citation}
          </p>
        </div>
      )}

      <div className="tqt-stage-actions">
        <button
          type="button"
          className="tqt-btn tqt-btn--secondary"
          onClick={onBack}
          disabled={!session.stageHistory || session.stageHistory.length <= 1}
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Previous Stage</span>
        </button>

        <div className="tqt-stage-actions-right">
          <button
            type="button"
            className="tqt-btn tqt-btn--secondary"
            onClick={onRestart}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Restart Scenario</span>
          </button>

          <button
            type="button"
            className="tqt-btn tqt-btn--primary"
            onClick={onAdvance}
            disabled={!selectedOption}
          >
            <span>
              {selectedOption?.nextStageId === 'debrief'
                ? 'Complete & View Debrief'
                : 'Continue'}
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
