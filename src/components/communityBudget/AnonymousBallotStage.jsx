import { HelpCircle, Lock, ShieldAlert, Vote } from 'lucide-react';
import {
  MAX_BALLOT_SELECTIONS,
  buildTransparentDecisionLog,
  detectSensitiveInput,
  evaluateAnonymousBallot,
  selectPlainOrStandard,
} from '../../services/communityBudgetGameService.js';

export default function AnonymousBallotStage({
  scenario,
  runState,
  hintsRevealed,
  isPlainLanguage,
  onToggleBallotChoice,
  onCastBallot,
  onToggleReasonTag,
  onChangeRationale,
  onRevealHint,
  onBack,
  onSubmit,
  headingRef,
}) {
  const hints = scenario?.hints?.['anonymous-ballot'] || [];
  const visibleHints = hints.slice(0, hintsRevealed);
  const proposals = scenario?.proposals || [];
  const reasonTags = scenario?.reasonTags || [];

  const ballotChoices = runState.ballotChoices || [];
  const selectedReasonTags = runState.selectedReasonTags || [];
  const rationaleText = runState.rationaleText || '';

  const sensitiveCheck = detectSensitiveInput(rationaleText);
  const ballotEval = evaluateAnonymousBallot(scenario, ballotChoices, selectedReasonTags, rationaleText);
  const decisionLogPreview = buildTransparentDecisionLog(scenario, runState);

  return (
    <section className="cb-card" aria-labelledby="cb-stage-heading">
      <div className="cb-stage-header">
        <div>
          <span className="cb-stage-kicker">Round 4 of 4 · Anonymous Voting &amp; Decision Log</span>
          <h2 id="cb-stage-heading" ref={headingRef} tabIndex="-1" className="cb-stage-title">
            {isPlainLanguage
              ? 'Cast Your Anonymous Practice Vote & Save Assembly Notes'
              : 'Anonymous Practice Ballot & Transparent Decision Log'}
          </h2>
        </div>
        {hints.length > 0 && (
          <button
            type="button"
            className="cb-btn cb-btn--secondary"
            onClick={onRevealHint}
            disabled={hintsRevealed >= hints.length}
          >
            <HelpCircle size={16} aria-hidden="true" />
            Hint ({Math.min(hintsRevealed, hints.length)}/{hints.length})
          </button>
        )}
      </div>

      <div className="cb-privacy-pill" role="note">
        <Lock size={16} aria-hidden="true" />
        <span>
          <strong>Anonymous Slip Protection:</strong> No name, phone, Aadhaar, OTP, or user account is linked to your
          practice ballot. You may pick up to {MAX_BALLOT_SELECTIONS} priority proposals.
        </span>
      </div>

      {visibleHints.length > 0 && (
        <div className="cb-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Anonymous Ballot Selection */}
      <fieldset className="cb-ballot-fieldset">
        <legend className="cb-subhead">
          1. Select up to {MAX_BALLOT_SELECTIONS} Proposals on Your Anonymous Ballot ({ballotChoices.length}/
          {MAX_BALLOT_SELECTIONS} selected)
        </legend>
        <div className="cb-ballot-grid">
          {proposals.map((prop) => {
            const checked = ballotChoices.includes(prop.id);
            const atLimit = !checked && ballotChoices.length >= MAX_BALLOT_SELECTIONS;
            const inputId = `ballot-${prop.id}`;
            return (
              <label
                key={prop.id}
                htmlFor={inputId}
                className={`cb-ballot-option ${checked ? 'cb-ballot-option--active' : ''}`}
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={checked}
                  disabled={atLimit}
                  onChange={() => onToggleBallotChoice(prop.id)}
                />
                <div>
                  <strong>{selectPlainOrStandard(prop.title, prop.plainTitle, isPlainLanguage)}</strong>
                  <span className="cb-muted">
                    {' '}
                    (₹{prop.estimatedCostLakhs}L · {prop.beneficiaryHouseholds} households)
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="cb-ballot-confirm-row">
        <button
          type="button"
          className="cb-btn cb-btn--secondary"
          onClick={onCastBallot}
          disabled={ballotChoices.length === 0}
        >
          <Vote size={16} aria-hidden="true" />
          Generate Anonymous Practice Ballot Slip
        </button>

        {runState.ballotCast && ballotEval.receiptCode && (
          <div className="cb-receipt-chip" role="status" aria-live="polite">
            <strong>Anonymous Slip Receipt:</strong> <code>{ballotEval.receiptCode}</code> (no personal ID stored)
          </div>
        )}
      </div>

      {/* Decision Log Reason Tags */}
      <fieldset className="cb-ballot-fieldset">
        <legend className="cb-subhead">2. Select Transparent Decision-Log Reason Tags (at least 1)</legend>
        <div className="cb-pillar-grid">
          {reasonTags.map((tag) => {
            const checked = selectedReasonTags.includes(tag.id);
            const tagId = `tag-${tag.id}`;
            return (
              <label
                key={tag.id}
                htmlFor={tagId}
                className={`cb-pillar-option ${checked ? 'cb-pillar-option--active' : ''}`}
              >
                <input
                  id={tagId}
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleReasonTag(tag.id)}
                />
                <span>{tag.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Public Rationale Note with PII/Credential Guard */}
      <div className="cb-rationale-wrap">
        <label htmlFor="cb-rationale-input" className="cb-subhead">
          3. Optional Assembly Rationale Note (Synthetic only — no real personal details)
        </label>
        <textarea
          id="cb-rationale-input"
          className="cb-textarea"
          rows={3}
          value={rationaleText}
          onChange={(e) => onChangeRationale(e.target.value)}
          placeholder="Example: Prioritised verified Lower Basti drainage and clinic accessibility within the ₹30L ceiling."
        />
        {sensitiveCheck.hasSensitiveData && (
          <div className="cb-error-inline" role="alert">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>
              Blocked sensitive pattern detected ({sensitiveCheck.matches.map((m) => m.label).join(', ')}). Remove real
              identity numbers, OTPs, credentials, or bank/UPI details before continuing.
            </span>
          </div>
        )}
      </div>

      {/* Live Transparent Decision Log Preview */}
      <div className="cb-decision-preview" aria-label="Transparent decision log preview">
        <h3 className="cb-subhead">Live Transparent Decision Log Preview</h3>
        <ul className="cb-log-list">
          {decisionLogPreview.map((entry) => (
            <li key={entry.round} className="cb-log-item">
              <strong>
                Round {entry.round}: {entry.actionLabel}
              </strong>
              <p>{entry.summary}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="cb-stage-actions">
        <button type="button" className="cb-btn cb-btn--secondary" onClick={onBack}>
          Back to Round 3
        </button>
        <button
          type="button"
          className="cb-btn cb-btn--primary"
          onClick={onSubmit}
          disabled={!ballotEval.valid || sensitiveCheck.hasSensitiveData}
        >
          View Assembly Outcome &amp; Full Decision Log
        </button>
      </div>
    </section>
  );
}
