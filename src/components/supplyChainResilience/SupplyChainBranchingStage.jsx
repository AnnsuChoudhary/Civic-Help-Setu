import { AlertTriangle, CheckCircle2, GitBranch, ShieldAlert } from 'lucide-react';
import {
  GAME_MODES,
  PRIVACY_NOTICE,
  selectPlainOrStandard,
} from '../../services/supplyChainResilienceService.js';

export default function SupplyChainBranchingStage({
  scenario,
  activeBranch,
  branchChoiceId = '',
  branchEval,
  checklistState = {},
  checklistEval,
  reflectionNote = '',
  noteValidationError = '',
  mode = GAME_MODES.PRACTICE,
  isPlainLanguage = false,
  onSelectBranchChoice,
  onToggleChecklist,
  onChangeReflectionNote,
  onBack,
  onContinue,
}) {
  if (!scenario || !activeBranch) return null;

  const canProceed = Boolean(branchChoiceId) && Boolean(checklistEval?.allRequiredChecked) && !noteValidationError;

  return (
    <section className="scrg-card" aria-labelledby="scrg-branching-heading">
      <h2 id="scrg-branching-heading" className="scrg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 3: Handle a Surprise & Check Safeguards'
          : 'Stage 3: Branching Disruption Twist & Safeguard Checklist'}
      </h2>

      <div className="scrg-subcard scrg-branch-banner">
        <div className="scrg-context-head">
          <GitBranch size={18} aria-hidden="true" />
          <strong>
            {selectPlainOrStandard(
              activeBranch.twistHeadline,
              activeBranch.plainTwistHeadline,
              isPlainLanguage
            )}
          </strong>
        </div>
        <p className="scrg-body-text">
          {selectPlainOrStandard(
            activeBranch.twistDetail,
            activeBranch.plainTwistDetail,
            isPlainLanguage
          )}
        </p>
      </div>

      <div className="scrg-subsection">
        <h3 className="scrg-subheading">
          {isPlainLanguage ? 'How Will You Respond?' : 'Select Branching Response'}
        </h3>
        <div className="scrg-stack">
          {activeBranch.options.map((opt) => {
            const active = branchChoiceId === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                className={`scrg-option-card ${active ? 'scrg-option-card--selected' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectBranchChoice(opt.id)}
              >
                <strong>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</strong>
              </button>
            );
          })}
        </div>

        {mode === GAME_MODES.PRACTICE && branchEval?.isAnswered && (
          <div
            className={`scrg-feedback ${
              branchEval.isOptimal ? 'scrg-feedback--ok' : 'scrg-feedback--warn'
            }`}
            role="status"
          >
            {branchEval.isOptimal ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertTriangle size={16} aria-hidden="true" />
            )}
            <div>
              <strong>{branchEval.isOptimal ? 'Resilient Choice:' : 'Trade-off Note:'}</strong>{' '}
              {branchEval.reasoning}
            </div>
          </div>
        )}
      </div>

      <div className="scrg-subsection">
        <h3 className="scrg-subheading">
          {isPlainLanguage
            ? 'Before Sending Supplies: Check All 3 Boxes'
            : 'Pre-Dispatch Non-Clinical & Zero-PII Safeguards'}
        </h3>
        <div className="scrg-stack">
          {scenario.coordinationChecklist.map((item) => {
            const checked = Boolean(checklistState[item.id]);
            return (
              <label key={item.id} className="scrg-check-row">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onToggleChecklist(item.id, e.target.checked)}
                />
                <span>
                  {selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage)}
                </span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="scrg-subsection">
        <label htmlFor="scrg-reflection-note" className="scrg-subheading">
          {isPlainLanguage
            ? 'Optional Practice Note (Do Not Enter IDs or Phone/Bank Details)'
            : 'Optional Logistics Reflection Note (Zero PII)'}
        </label>
        <p className="scrg-meta-line">{PRIVACY_NOTICE}</p>
        <textarea
          id="scrg-reflection-note"
          className="scrg-textarea"
          rows={3}
          maxLength={320}
          value={reflectionNote}
          onChange={(e) => onChangeReflectionNote(e.target.value)}
          placeholder={
            isPlainLanguage
              ? 'Write a short logistics reminder (no Aadhaar, OTPs, or bank details)...'
              : 'Optional note on supply-chain bottleneck or mutual-aid handoff (fictional details only)...'
          }
        />
        {noteValidationError && (
          <div className="scrg-banner scrg-banner--error" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <span>{noteValidationError}</span>
          </div>
        )}
      </div>

      <div className="scrg-actions">
        <button type="button" className="btn btn-secondary scrg-btn" onClick={onBack}>
          Back to Stage 2
        </button>
        <button
          type="button"
          className="btn btn-primary scrg-btn"
          disabled={!canProceed}
          onClick={onContinue}
        >
          {canProceed
            ? isPlainLanguage
              ? 'See Practice Results'
              : 'Review Learning Debrief & Evidence'
            : 'Choose a twist response and check all required safeguards'}
        </button>
      </div>
    </section>
  );
}
