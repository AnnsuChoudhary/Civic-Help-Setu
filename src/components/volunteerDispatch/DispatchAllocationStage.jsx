import { AlertTriangle, CheckCircle2, HelpCircle, ArrowRight } from 'lucide-react';
import { GAME_MODES } from '../../services/volunteerDispatchSimulationService';

/**
 * Interactive task-to-volunteer allocation stage using keyboard-accessible select controls.
 */
export default function DispatchAllocationStage({
  stage,
  tasks = [],
  volunteers = [],
  assignments = {},
  evaluation = null,
  hintsRevealedCount = 0,
  mode = GAME_MODES.PRACTICE,
  isPlainLanguage = false,
  stageHeadingRef = null,
  onAssign,
  onRevealHint,
  onSubmitAllocation,
  onContinue,
}) {
  const hints = stage?.hints || [];
  const revealedHints = hints.slice(0, hintsRevealedCount);
  const allSelected = tasks.length > 0 && tasks.every((t) => Boolean(assignments[t.id]));
  const resultByTaskId = new Map((evaluation?.taskResults || []).map((r) => [r.taskId, r]));

  return (
    <section className="vd-panel" aria-labelledby="vd-stage-heading">
      <div className="vd-stage-header">
        <h2
          id="vd-stage-heading"
          ref={stageHeadingRef}
          tabIndex={-1}
          className="vd-panel__title"
        >
          {isPlainLanguage ? stage.plainLanguageTitle || stage.title : stage.title}
        </h2>
        <p className="vd-stage-prompt">
          {isPlainLanguage ? stage.plainLanguagePrompt || stage.prompt : stage.prompt}
        </p>
      </div>

      <fieldset className="vd-fieldset" disabled={Boolean(evaluation && mode === GAME_MODES.GUIDED_AUDIT)}>
        <legend className="vd-legend">
          {isPlainLanguage
            ? 'Choose one volunteer for each community drive station'
            : 'Assign one fictional volunteer per non-emergency community drive station'}
        </legend>

        <div className="vd-task-grid">
          {tasks.map((task) => {
            const selectedVolId = assignments[task.id] || '';
            const evalRow = resultByTaskId.get(task.id);
            const selectId = `vd-assign-${task.id}`;

            return (
              <div key={task.id} className="vd-task-card">
                <div className="vd-task-card__top">
                  <h3 className="vd-task-card__title">{task.title}</h3>
                  <span className="vd-chip">{task.estimatedHours}h shift</span>
                </div>
                <p className="vd-task-card__desc">
                  {isPlainLanguage
                    ? task.plainLanguageDescription || task.description
                    : task.description}
                </p>
                <ul className="vd-task-req-list">
                  <li>
                    <strong>{isPlainLanguage ? 'Needs skills:' : 'Required skills:'}</strong>{' '}
                    {(task.requiredSkills || []).join(', ')}
                  </li>
                  <li>
                    <strong>{isPlainLanguage ? 'Needs consent:' : 'Required consent:'}</strong>{' '}
                    {task.requiredConsentLabel || task.requiredConsentScope}
                  </li>
                  <li>
                    <strong>{isPlainLanguage ? 'Language:' : 'Preferred language:'}</strong>{' '}
                    {task.preferredLanguage || 'Any'}
                  </li>
                  <li>
                    <strong>{isPlainLanguage ? 'Safety rule:' : 'Safeguarding:'}</strong>{' '}
                    {task.safeguardingRule}
                  </li>
                </ul>

                <div className="vd-field">
                  <label htmlFor={selectId} className="vd-field__label">
                    {isPlainLanguage ? `Pick volunteer for ${task.title}` : `Assign volunteer to ${task.title}`}
                  </label>
                  <select
                    id={selectId}
                    className="vd-select"
                    value={selectedVolId}
                    onChange={(e) => onAssign(task.id, e.target.value)}
                  >
                    <option value="">
                      {isPlainLanguage ? '-- Select a volunteer --' : '-- Choose fictional volunteer --'}
                    </option>
                    {volunteers.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.assignedHoursBeforeDrive}h used / {v.maxShiftHours}h max)
                      </option>
                    ))}
                  </select>
                </div>

                {evalRow && (
                  <div
                    className={`vd-eval-box ${
                      evalRow.consentOk && evalRow.safeguardingOk && evalRow.capacityOk
                        ? 'vd-eval-box--ok'
                        : 'vd-eval-box--warn'
                    }`}
                    role="status"
                  >
                    <div className="vd-eval-box__head">
                      {evalRow.consentOk && evalRow.safeguardingOk && evalRow.capacityOk ? (
                        <CheckCircle2 size={15} aria-hidden="true" />
                      ) : (
                        <AlertTriangle size={15} aria-hidden="true" />
                      )}
                      <span>
                        Skill match: <strong>{evalRow.skillMatchPct}%</strong> · Consent:{' '}
                        <strong>{evalRow.consentOk ? 'Verified' : 'Missing'}</strong> · Safeguarding:{' '}
                        <strong>{evalRow.safeguardingOk ? 'Verified' : 'Blocked'}</strong> · Load:{' '}
                        <strong>{evalRow.capacityOk ? 'Within cap' : 'Over cap'}</strong>
                      </span>
                    </div>
                    {evalRow.issues.length > 0 && (
                      <ul className="vd-eval-issues">
                        {evalRow.issues.map((iss, idx) => (
                          <li key={idx}>{iss}</li>
                        ))}
                      </ul>
                    )}
                    <p className="vd-citation">
                      <strong>{isPlainLanguage ? 'Rule note:' : 'Rule Citation:'}</strong>{' '}
                      {evalRow.evidenceCitations.join(' | ')}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      {hints.length > 0 && (
        <div className="vd-hints">
          <button
            type="button"
            className="vd-btn vd-btn--secondary"
            onClick={onRevealHint}
            disabled={hintsRevealedCount >= hints.length}
          >
            <HelpCircle size={15} aria-hidden="true" />
            {hintsRevealedCount >= hints.length
              ? isPlainLanguage
                ? 'All hints shown'
                : 'All Stage Hints Revealed'
              : `${isPlainLanguage ? 'Show Hint' : 'Reveal Hint'} (${hintsRevealedCount}/${hints.length})`}
          </button>

          {revealedHints.length > 0 && (
            <ul className="vd-hint-list" aria-live="polite">
              {revealedHints.map((h) => (
                <li key={h.id} className="vd-hint-item">
                  <span className="vd-chip">{h.ruleRef}</span>{' '}
                  {isPlainLanguage ? h.plainLanguageText || h.text : h.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="vd-stage-actions">
        <button
          type="button"
          className="vd-btn vd-btn--primary"
          disabled={!allSelected}
          onClick={onSubmitAllocation}
        >
          {evaluation
            ? isPlainLanguage
              ? 'Re-check Allocation'
              : 'Re-evaluate Dispatch Matrix'
            : isPlainLanguage
              ? 'Check Volunteer Matches'
              : 'Evaluate Dispatch & Record Audit'}
        </button>

        {!allSelected && (
          <span className="vd-helper-text">
            {isPlainLanguage
              ? 'Pick a volunteer for all stations before checking.'
              : 'Assign all stations to run the consent, safeguarding, and fairness check.'}
          </span>
        )}

        {evaluation && (
          <button type="button" className="vd-btn vd-btn--accent" onClick={onContinue}>
            {evaluation.needsRemediation
              ? isPlainLanguage
                ? 'Continue to Fix Warning'
                : 'Continue to Remediation Branch'
              : isPlainLanguage
                ? 'Continue to Next Step'
                : 'Continue to Next Stage'}{' '}
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {evaluation && (
        <div className="vd-summary-banner" role="status" aria-live="polite">
          <strong>
            {isPlainLanguage ? 'Practice Check Summary:' : 'Allocation Check Result:'}
          </strong>{' '}
          Skill Match {evaluation.avgSkillMatch}% · Consent {evaluation.consentScore}% · Safeguarding{' '}
          {evaluation.safeguardingScore}% · Fairness {evaluation.fairnessScore}/100.
          {evaluation.needsRemediation
            ? ' Branching to remediation stage to address flagged items (you can also adjust choices above in Practice mode).'
            : ' All consent, safeguarding, and shift-cap gates cleared.'}
        </div>
      )}
    </section>
  );
}
