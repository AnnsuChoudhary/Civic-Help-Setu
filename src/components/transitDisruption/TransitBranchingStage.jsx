import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import {
  PRIVACY_NOTICE,
  detectSensitiveInput,
  selectPlainOrStandard,
} from '../../services/transitDisruptionGameService.js';

export default function TransitBranchingStage({
  scenario,
  activeBranch,
  branchChoiceId = '',
  onSelectBranchChoice,
  branchEvaluation,
  checklistState = {},
  onToggleChecklist,
  reflectionNote = '',
  onChangeReflectionNote,
  isPlainLanguage = false,
  onBack,
  onComplete,
}) {
  const checklist = scenario?.coordinationChecklist || [];
  const sensitiveCheck = detectSensitiveInput(reflectionNote);
  const allChecklistChecked =
    checklist.length > 0 && checklist.every((item) => Boolean(checklistState[item.id]));
  const canFinish = Boolean(branchChoiceId) && allChecklistChecked && !sensitiveCheck.hasSensitive;

  return (
    <section className="tdg-card" aria-labelledby="tdg-branch-heading">
      <h2 id="tdg-branch-heading" className="tdg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 3: Handle a Route Twist & Final Safety Check'
          : 'Stage 3: Dynamic Disruption Twist & Vulnerable Handoff Checklist'}
      </h2>

      {activeBranch && (
        <div className="tdg-subcard">
          <div className="tdg-banner tdg-banner--warning">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>
                {selectPlainOrStandard(
                  activeBranch.twistTitle,
                  activeBranch.plainTwistTitle,
                  isPlainLanguage
                )}
              </strong>
              <p className="tdg-body-text">
                {selectPlainOrStandard(
                  activeBranch.twistSituation,
                  activeBranch.plainTwistSituation,
                  isPlainLanguage
                )}
              </p>
            </div>
          </div>

          <fieldset className="tdg-fieldset">
            <legend className="tdg-legend">
              {isPlainLanguage ? 'What do you do next?' : 'Select your response to this twist:'}
            </legend>
            <div className="tdg-stack">
              {(activeBranch.options || []).map((opt) => {
                const active = branchChoiceId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    className={`tdg-choice-btn tdg-choice-btn--block ${active ? 'is-selected' : ''}`}
                    aria-pressed={active}
                    onClick={() => onSelectBranchChoice(opt.id)}
                  >
                    {selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {branchEvaluation?.selectedOption && (
            <div
              className={`tdg-feedback ${
                branchEvaluation.selectedOption.isOptimal
                  ? 'tdg-feedback--ok'
                  : 'tdg-feedback--warn'
              }`}
              role="status"
              aria-live="polite"
            >
              <CheckCircle2 size={16} aria-hidden="true" />
              <div>
                <strong>Decision Reasoning:</strong> {branchEvaluation.reasoning}
                {branchEvaluation.evidencePoints?.length > 0 && (
                  <ul className="tdg-evidence-list">
                    {branchEvaluation.evidencePoints.map((pt, idx) => (
                      <li key={idx}>{pt}</li>
                    ))}
                  </ul>
                )}
                <p className="tdg-block-muted">
                  <strong>Cited Rule:</strong> {branchEvaluation.ruleSourceId}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="tdg-subsection">
        <h3 className="tdg-subheading">
          {isPlainLanguage
            ? 'Final Rider Safety & Privacy Checklist'
            : 'Pre-Dispatch Accessibility & Privacy Checklist'}
        </h3>
        <div className="tdg-stack">
          {checklist.map((item) => (
            <label key={item.id} className="tdg-checkbox-row">
              <input
                type="checkbox"
                checked={Boolean(checklistState[item.id])}
                onChange={(e) => onToggleChecklist(item.id, e.target.checked)}
              />
              <span>
                <strong>
                  {selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage)}
                </strong>
                <span className="tdg-block-muted">
                  {selectPlainOrStandard(item.reasoning, item.plainReasoning, isPlainLanguage)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </div>

      <div className="tdg-subsection">
        <label htmlFor="tdg-reflection-note" className="tdg-label">
          {isPlainLanguage
            ? 'Optional Practice Note (never enter Aadhaar, phone PIN, OTP, or bank details)'
            : 'Optional Dispatch Learning Note (synthetic practice only — zero PII allowed)'}
        </label>
        <p className="tdg-block-muted">{PRIVACY_NOTICE}</p>
        <textarea
          id="tdg-reflection-note"
          className="tdg-textarea"
          rows={3}
          maxLength={320}
          value={reflectionNote}
          onChange={(e) => onChangeReflectionNote(e.target.value)}
          placeholder={
            isPlainLanguage
              ? 'Write a short reminder for station staff (no Aadhaar or bank details)...'
              : 'Summarize the step-free handoff plan or fare voucher reminder (do not enter real IDs)...'
          }
        />
        {sensitiveCheck.hasSensitive && (
          <div className="tdg-banner tdg-banner--error" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <div>
              <strong>Sensitive Data Blocked:</strong>{' '}
              {sensitiveCheck.matches.map((m) => m.message).join(' ')}
            </div>
          </div>
        )}
      </div>

      <div className="tdg-actions-bar">
        <button type="button" className="btn btn-secondary tdg-btn" onClick={onBack}>
          {isPlainLanguage ? 'Back to Route Plan' : 'Back to Stage 2'}
        </button>
        <button
          type="button"
          className="btn btn-primary tdg-btn"
          disabled={!canFinish}
          onClick={onComplete}
        >
          {isPlainLanguage ? 'See Results & Why' : 'View Learning Debrief & Evidence'}
        </button>
      </div>
    </section>
  );
}
