import { HelpCircle, GitBranch, ShieldAlert } from 'lucide-react';
import {
  detectSensitiveInput,
  getStageHints,
  selectPlainOrStandard,
} from '../../services/facilityMaintenanceGameService.js';

export function FacilityBranchDecisionStage({
  scenario,
  branchNode,
  selectedOptionId,
  hintsRevealed,
  isPlainLanguage,
  onSelectOption,
  onRevealHint,
  onBack,
  onProceed,
  headingRef,
}) {
  if (!branchNode) return null;
  const hintsState = getStageHints(scenario, 'branch-decision', hintsRevealed);
  const ruleMap = Object.fromEntries((scenario.ruleSources || []).map((r) => [r.id, r]));
  const citedRules = (branchNode.ruleSourceIds || []).map((id) => ruleMap[id]).filter(Boolean);

  return (
    <section className="fm-card fm-stage" aria-labelledby="fm-stage-heading">
      <div className="fm-stage-head">
        <div>
          <p className="fm-stage-kicker">
            Stage 3 of 4 · Branching Field Consequence
          </p>
          <h2 id="fm-stage-heading" ref={headingRef} tabIndex={-1} className="fm-stage-title">
            <GitBranch size={20} aria-hidden="true" />{' '}
            {selectPlainOrStandard(branchNode.title, branchNode.plainTitle, isPlainLanguage)}
          </h2>
        </div>
        <button
          type="button"
          className="fm-btn fm-btn--secondary"
          onClick={onRevealHint}
          disabled={!hintsState.hasMore}
        >
          <HelpCircle size={16} aria-hidden="true" />
          {hintsState.hasMore
            ? `Hint (${hintsState.revealedCount}/${hintsState.totalHints})`
            : 'All hints shown'}
        </button>
      </div>

      <div className="fm-branch-callout">
        <p>
          {selectPlainOrStandard(branchNode.situation, branchNode.plainSituation, isPlainLanguage)}
        </p>
        {citedRules.length > 0 && (
          <p className="fm-citation-line">
            Applicable guidance:{' '}
            {citedRules.map((r) => `${r.title} (${r.sourceVersion}, ${r.effectiveDate})`).join(' · ')}
          </p>
        )}
      </div>

      {hintsState.visibleHints.length > 0 && (
        <div className="fm-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {hintsState.visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="fm-fieldset">
        <legend className="fm-legend">Choose your operational response:</legend>
        <div className="fm-radio-group">
          {(branchNode.options || []).map((opt) => (
            <label
              key={opt.id}
              className={`fm-branch-option ${selectedOptionId === opt.id ? 'fm-branch-option--selected' : ''}`}
            >
              <input
                type="radio"
                name={`branch-${branchNode.id}`}
                value={opt.id}
                checked={selectedOptionId === opt.id}
                onChange={() => onSelectOption(opt.id)}
              />
              <span>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="fm-stage-actions">
        <button type="button" className="fm-btn fm-btn--secondary" onClick={onBack}>
          Back to Stage 2
        </button>
        <button
          type="button"
          className="fm-btn fm-btn--primary"
          onClick={onProceed}
          disabled={!selectedOptionId}
        >
          Continue to Stage 4: Explain Prioritisation
        </button>
      </div>
    </section>
  );
}

export function FacilityExplainStage({
  scenario,
  selectedPillars,
  rationaleText,
  hintsRevealed,
  isPlainLanguage,
  onTogglePillar,
  onChangeRationale,
  onRevealHint,
  onBack,
  onSubmit,
  headingRef,
}) {
  const hintsState = getStageHints(scenario, 'explain-prioritisation', hintsRevealed);
  const sensitiveCheck = detectSensitiveInput(rationaleText);
  const trimmedLen = (rationaleText || '').trim().length;
  const canSubmit = !sensitiveCheck.hasSensitiveData && selectedPillars.length >= 1 && trimmedLen >= 25;

  return (
    <section className="fm-card fm-stage" aria-labelledby="fm-stage-heading">
      <div className="fm-stage-head">
        <div>
          <p className="fm-stage-kicker">Stage 4 of 4 · Prioritisation Rationale</p>
          <h2 id="fm-stage-heading" ref={headingRef} tabIndex={-1} className="fm-stage-title">
            {isPlainLanguage
              ? 'Explain why you ranked and funded these repairs'
              : 'Explain Your Prioritisation & Evidence Trade-offs'}
          </h2>
        </div>
        <button
          type="button"
          className="fm-btn fm-btn--secondary"
          onClick={onRevealHint}
          disabled={!hintsState.hasMore}
        >
          <HelpCircle size={16} aria-hidden="true" />
          {hintsState.hasMore
            ? `Hint (${hintsState.revealedCount}/${hintsState.totalHints})`
            : 'All hints shown'}
        </button>
      </div>

      <p className="fm-stage-intro">
        {isPlainLanguage
          ? 'Tick the reasons that mattered most, then write a short plain explanation (at least 25 letters). Never type real IDs, passwords, OTPs, or bank numbers.'
          : 'Select the core reasoning pillars behind your ranking and write a brief justification explaining how you balanced severity, safety, accessibility, population reach, budget, and evidence quality.'}
      </p>

      {hintsState.visibleHints.length > 0 && (
        <div className="fm-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {hintsState.visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <fieldset className="fm-fieldset">
        <legend className="fm-legend">Select at least one key reasoning pillar:</legend>
        <div className="fm-pillar-grid">
          {(scenario.justificationPillars || []).map((pillar) => (
            <label key={pillar.id} className="fm-pillar-option">
              <input
                type="checkbox"
                checked={selectedPillars.includes(pillar.id)}
                onChange={() => onTogglePillar(pillar.id)}
              />
              <span>{pillar.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="fm-textarea-block">
        <label htmlFor="fm-rationale-input" className="fm-legend">
          Your prioritisation explanation (synthetic practice only — no real personal data):
        </label>
        <textarea
          id="fm-rationale-input"
          rows={4}
          className="fm-textarea"
          value={rationaleText}
          onChange={(e) => onChangeRationale(e.target.value)}
          placeholder="Example: We funded the blocked drain and health centre ramp first because verified inspections showed immediate flood and wheelchair access risks within the ₹24L budget, while holding unverified claims for checking."
          aria-describedby="fm-rationale-help"
        />
        <p id="fm-rationale-help" className="fm-muted">
          {trimmedLen}/25 minimum characters. Do not include real Aadhaar, PAN, OTP, password, or bank details.
        </p>

        {sensitiveCheck.hasSensitiveData && (
          <div className="fm-warning-banner" role="alert">
            <ShieldAlert size={18} aria-hidden="true" />
            <span>
              Blocked sensitive pattern detected ({sensitiveCheck.matches.map((m) => m.label).join(', ')}). Remove real identity numbers, credentials, OTPs, or financial details before continuing.
            </span>
          </div>
        )}
      </div>

      <div className="fm-stage-actions">
        <button type="button" className="fm-btn fm-btn--secondary" onClick={onBack}>
          Back to Stage 3
        </button>
        <button
          type="button"
          className="fm-btn fm-btn--primary"
          onClick={onSubmit}
          disabled={!canSubmit}
        >
          View Practice Reflection &amp; Evidence Debrief
        </button>
      </div>
    </section>
  );
}
