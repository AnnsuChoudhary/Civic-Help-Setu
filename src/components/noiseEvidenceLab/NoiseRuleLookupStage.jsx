import { BookOpen, CheckCircle2, AlertTriangle, HelpCircle } from 'lucide-react';
import {
  NOISE_RULE_LOOKUP_TABLE,
  TIME_WINDOW_DEFINITIONS,
  selectPlainOrStandard,
} from '../../services/noiseEvidenceLabService.js';

export default function NoiseRuleLookupStage({
  scenario,
  ruleState,
  checked,
  ruleResult,
  hintsRevealed,
  guidedMode,
  isPlainLanguage,
  onSelectZone,
  onSelectWindow,
  onSelectCurfew,
  onAnswerQuestion,
  onCheckRules,
  onRevealHint,
  onBack,
  onProceed,
  headingRef,
}) {
  const lookup = scenario?.ruleLookup;
  const hints = scenario?.hints?.['rule-lookup'] || [];
  const visibleHintCount = guidedMode ? hints.length : hintsRevealed;
  const questions = lookup?.questions || [];

  const allReady =
    Boolean(ruleState.selectedZoneKey) &&
    Boolean(ruleState.selectedTimeWindow) &&
    typeof ruleState.selectedCurfewApplies === 'boolean' &&
    questions.every((q) => Boolean(ruleState.ruleQuestionAnswers?.[q.id]));

  return (
    <section className="nne-card" aria-labelledby="nne-stage-heading">
      <div className="nne-stage-header">
        <div>
          <span className="nne-step-kicker">Step 2 of 5 · Location &amp; Rule Lookup</span>
          <h2 id="nne-stage-heading" ref={headingRef} tabIndex={-1} className="nne-stage-title">
            Check Location Context &amp; Applicable Noise Rules
          </h2>
        </div>
        <button
          type="button"
          className="nne-btn nne-btn--secondary"
          onClick={onRevealHint}
          disabled={guidedMode || hintsRevealed >= hints.length}
        >
          <HelpCircle size={16} aria-hidden="true" />
          Hint ({visibleHintCount}/{hints.length})
        </button>
      </div>

      <p className="nne-muted">
        {selectPlainOrStandard(lookup?.prompt, lookup?.plainPrompt, isPlainLanguage)}
      </p>

      {visibleHintCount > 0 && (
        <div className="nne-hint-box" role="note" aria-label="Step 2 practice hints">
          <strong>Practice Hint:</strong>
          <ul>
            {hints.slice(0, visibleHintCount).map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Scenario Context Clues */}
      <div className="nne-clue-box">
        <strong>Location &amp; Clock Clues for {scenario.fictionalLocation}:</strong>
        <ul>
          {(lookup?.contextClues || []).map((clue, idx) => (
            <li key={idx}>{clue}</li>
          ))}
        </ul>
      </div>

      {/* Applicable Rule Lookup Table */}
      <div className="nne-lookup-panel" role="region" aria-label="Applicable Noise Rules 2000 reference table">
        <div className="nne-lookup-title">
          <BookOpen size={16} aria-hidden="true" />
          <strong>Applicable Rule Lookup Reference (Noise Rules 2000 Schedule &amp; Rule 5)</strong>
        </div>
        <div className="nne-table-scroll">
          <table className="nne-rule-table">
            <thead>
              <tr>
                <th scope="col">Zone Category</th>
                <th scope="col">Day (06:00–22:00)</th>
                <th scope="col">Night (22:00–06:00)</th>
                <th scope="col">Rule Context</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(NOISE_RULE_LOOKUP_TABLE).map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.label}</strong>
                  </td>
                  <td>{row.dayLimitDbA} dB(A)</td>
                  <td>{row.nightLimitDbA} dB(A)</td>
                  <td>{row.rule5CurfewNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Selectors */}
      <div className="nne-lookup-controls">
        <div className="nne-control-field">
          <label htmlFor="nne-zone-select">1. Applicable Zone Category</label>
          <select
            id="nne-zone-select"
            value={ruleState.selectedZoneKey}
            onChange={(e) => onSelectZone(e.target.value)}
          >
            <option value="">-- Select zone --</option>
            {Object.values(NOISE_RULE_LOOKUP_TABLE).map((z) => (
              <option key={z.id} value={z.id}>
                {z.label} (Day {z.dayLimitDbA} / Night {z.nightLimitDbA} dB(A))
              </option>
            ))}
          </select>
        </div>

        <div className="nne-control-field">
          <label htmlFor="nne-window-select">2. Observation Time Window</label>
          <select
            id="nne-window-select"
            value={ruleState.selectedTimeWindow}
            onChange={(e) => onSelectWindow(e.target.value)}
          >
            <option value="">-- Select time window --</option>
            {Object.values(TIME_WINDOW_DEFINITIONS).map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className="nne-control-field nne-inline-fieldset">
          <legend>3. Does Rule 5 night loudspeaker curfew apply?</legend>
          <div className="nne-radio-row">
            <label
              className={`nne-radio-pill ${
                ruleState.selectedCurfewApplies === true ? 'nne-radio-pill--active' : ''
              }`}
            >
              <input
                type="radio"
                name="nne-curfew-applies"
                checked={ruleState.selectedCurfewApplies === true}
                onChange={() => onSelectCurfew(true)}
              />
              <span>Yes — Night PA/Loudspeaker curfew applies</span>
            </label>
            <label
              className={`nne-radio-pill ${
                ruleState.selectedCurfewApplies === false ? 'nne-radio-pill--active' : ''
              }`}
            >
              <input
                type="radio"
                name="nne-curfew-applies"
                checked={ruleState.selectedCurfewApplies === false}
                onChange={() => onSelectCurfew(false)}
              />
              <span>No — Daytime or non-PA DG enclosure rule applies</span>
            </label>
          </div>
        </fieldset>
      </div>

      {checked && ruleResult && (
        <div
          className={`nne-inline-feedback ${
            ruleResult.zoneCorrect && ruleResult.windowCorrect && ruleResult.curfewCorrect
              ? 'nne-inline-feedback--ok'
              : 'nne-inline-feedback--note'
          }`}
        >
          <div className="nne-feedback-head">
            {ruleResult.zoneCorrect && ruleResult.windowCorrect && ruleResult.curfewCorrect ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertTriangle size={16} aria-hidden="true" />
            )}
            <strong>
              Lookup Match: Zone {ruleResult.zoneCorrect ? 'Matched' : 'Check Needed'} · Window{' '}
              {ruleResult.windowCorrect ? 'Matched' : 'Check Needed'} · Curfew Rule{' '}
              {ruleResult.curfewCorrect ? 'Matched' : 'Check Needed'} ({ruleResult.corePoints}/
              {ruleResult.coreMax} pts)
            </strong>
          </div>
          <p>
            Expected lookup for this scenario:{' '}
            <strong>{NOISE_RULE_LOOKUP_TABLE[lookup.expectedZoneKey]?.label}</strong> during{' '}
            <strong>{TIME_WINDOW_DEFINITIONS[lookup.expectedTimeWindow]?.label}</strong>.
          </p>
        </div>
      )}

      {/* Scenario-Specific Rule & Unverified Source Questions */}
      <div className="nne-entry-list">
        {questions.map((q) => {
          const selectedOpt = ruleState.ruleQuestionAnswers?.[q.id] || '';
          const qFeedback = ruleResult?.questionResults?.find((r) => r.questionId === q.id);

          return (
            <fieldset key={q.id} className="nne-entry-card">
              <legend className="nne-entry-legend">
                <span>{selectPlainOrStandard(q.prompt, q.plainPrompt, isPlainLanguage)}</span>
              </legend>
              <div className="nne-branch-list">
                {q.options.map((opt) => (
                  <label
                    key={opt.id}
                    className={`nne-branch-option ${
                      selectedOpt === opt.id ? 'nne-branch-option--active' : ''
                    }`}
                  >
                    <input
                      type="radio"
                      name={`nne-rq-${q.id}`}
                      value={opt.id}
                      checked={selectedOpt === opt.id}
                      onChange={() => onAnswerQuestion(q.id, opt.id)}
                    />
                    <span>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</span>
                  </label>
                ))}
              </div>

              {checked && qFeedback && (
                <div
                  className={`nne-inline-feedback ${
                    qFeedback.isCorrect ? 'nne-inline-feedback--ok' : 'nne-inline-feedback--note'
                  }`}
                >
                  <div className="nne-feedback-head">
                    {qFeedback.isCorrect ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} aria-hidden="true" />
                    )}
                    <strong>
                      {qFeedback.isCorrect
                        ? `Verified Reasoning (+${qFeedback.points} pts)`
                        : 'Review Rule Reasoning (0 pts)'}
                    </strong>
                  </div>
                  <p>
                    {selectPlainOrStandard(
                      qFeedback.explanation,
                      qFeedback.plainExplanation,
                      isPlainLanguage
                    )}
                  </p>
                  <p className="nne-citation-line">
                    Rule Source: <code>{qFeedback.ruleSourceId}</code>
                  </p>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="nne-stage-actions">
        <button type="button" className="nne-btn nne-btn--secondary" onClick={onBack}>
          Back to Step 1
        </button>
        <button
          type="button"
          className="nne-btn nne-btn--secondary"
          onClick={onCheckRules}
          disabled={!allReady}
        >
          Check Rule Lookup
        </button>
        <button
          type="button"
          className="nne-btn nne-btn--primary"
          onClick={onProceed}
          disabled={!allReady}
        >
          Continue to Step 3: Branching Decision
        </button>
      </div>
    </section>
  );
}
