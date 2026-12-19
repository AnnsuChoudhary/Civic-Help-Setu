import { CheckCircle2, Info } from 'lucide-react';
import {
  evaluateVerificationReadiness,
  selectPlainOrStandard,
} from '../../services/meetingMinutesGameService.js';

export default function MinutesVerifyStage({
  scenario,
  verificationActionId = '',
  checklistIds = [],
  verificationChecked = false,
  isPlainLanguage = false,
  onSelectVerificationAction,
  onToggleChecklist,
  onCheckVerification,
  onPrevStage,
  onCompleteGame,
}) {
  const vStage = scenario?.verificationStage;
  const evalRes = evaluateVerificationReadiness(scenario, verificationActionId, checklistIds);
  const selectedChecklistSet = new Set(checklistIds);

  if (!vStage) return null;

  return (
    <div className="mmr-stage-body">
      <p className="mmr-stage-intro">
        {selectPlainOrStandard(vStage.prompt, vStage.plainPrompt, isPlainLanguage)}
      </p>

      <fieldset className="mmr-fieldset">
        <legend className="mmr-legend-lg">1. Choose the safest public verification step</legend>
        <div className="mmr-option-list">
          {vStage.verificationActions.map((act) => {
            const inputId = `mmr-ver-action-${act.id}`;
            const checked = verificationActionId === act.id;
            return (
              <label
                key={act.id}
                htmlFor={inputId}
                className={`mmr-choice-card${checked ? ' mmr-choice-card--selected' : ''}`}
              >
                <input
                  id={inputId}
                  type="radio"
                  name="mmr-ver-action"
                  value={act.id}
                  checked={checked}
                  onChange={() => onSelectVerificationAction(act.id)}
                />
                <span>{selectPlainOrStandard(act.label, act.plainLabel, isPlainLanguage)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mmr-fieldset">
        <legend className="mmr-legend-lg">
          2. Select all responsible record-handling practices
        </legend>
        <div className="mmr-option-list">
          {vStage.checklist.map((item) => {
            const chkId = `mmr-chk-${item.id}`;
            const checked = selectedChecklistSet.has(item.id);
            return (
              <label
                key={item.id}
                htmlFor={chkId}
                className={`mmr-choice-card${checked ? ' mmr-choice-card--selected' : ''}`}
              >
                <input
                  id={chkId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleChecklist(item.id)}
                />
                <span>{selectPlainOrStandard(item.label, item.plainLabel, isPlainLanguage)}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {verificationChecked && evalRes.selectedAction && (
        <div
          className={`mmr-feedback-box ${
            evalRes.actionRecommended && evalRes.unsafeSelected.length === 0
              ? 'mmr-feedback-box--success'
              : 'mmr-feedback-box--info'
          }`}
          role="status"
        >
          <p>
            {evalRes.actionRecommended ? (
              <CheckCircle2 size={16} aria-hidden="true" className="mmr-inline-icon" />
            ) : (
              <Info size={16} aria-hidden="true" className="mmr-inline-icon" />
            )}
            <strong>Verification feedback:</strong>{' '}
            {selectPlainOrStandard(
              evalRes.selectedAction.reasoning,
              evalRes.selectedAction.plainReasoning,
              isPlainLanguage
            )}
          </p>
          {evalRes.unsafeSelected.length > 0 && (
            <p className="mmr-feedback-sub">
              <strong>Watch out:</strong>{' '}
              {evalRes.unsafeSelected.map((u) => u.reasoning).join(' ')}
            </p>
          )}
        </div>
      )}

      <div className="mmr-stage-actions">
        <button type="button" className="mmr-btn mmr-btn--ghost" onClick={onPrevStage}>
          Back to Branch
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--secondary"
          disabled={!verificationActionId}
          onClick={onCheckVerification}
        >
          Check Verification Choices
        </button>
        <button
          type="button"
          className="mmr-btn mmr-btn--primary"
          disabled={!verificationActionId}
          onClick={onCompleteGame}
        >
          Finish &amp; View Learning Debrief
        </button>
      </div>
    </div>
  );
}
