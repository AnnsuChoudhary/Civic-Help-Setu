import { useState } from 'react';
import { HelpCircle, ShieldAlert, CheckCircle2, ArrowRight, BookOpen } from 'lucide-react';
import {
  runAntiOverclaimCheck,
  sanitizeEvaluationNote,
} from '../../services/civicImpactEvaluationService';

export default function ImpactBranchingStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  headingRef,
  onToggleConfounder,
  onToggleLimitation,
  onUpdateCustomNote,
  onRevealHint,
  onSubmitOption,
  onAdvance,
}) {
  const [selectedOptionId, setSelectedOptionId] = useState(
    () => session.answers?.[stage.id] || ''
  );
  const [prevStageId, setPrevStageId] = useState(stage.id);
  if (prevStageId !== stage.id) {
    setPrevStageId(stage.id);
    setSelectedOptionId(session.answers?.[stage.id] || '');
  }

  const feedback = session.lastFeedback?.stageId === stage.id ? session.lastFeedback : null;
  const hints = isPlainLanguage && stage.plainLanguageHints ? stage.plainLanguageHints : (stage.hints || []);
  const revealedCount = session.revealedHintsByStage?.[stage.id] || 0;
  const visibleHints = hints.slice(0, revealedCount);

  const noteCheck = sanitizeEvaluationNote(session.customNote || '');
  const previewOverclaim = stage.stageType === 'anti_overclaim'
    ? runAntiOverclaimCheck(scenario, {
        designMethod: session.selectedDesign,
        claimedConclusionType:
          stage.options.find((o) => o.id === selectedOptionId)?.claimedConclusionType || 'quasi_experimental_estimate',
        selectedLimitationIds: session.selectedLimitationIds,
        customSummaryNote: session.customNote,
      })
    : null;

  const citedRef = feedback?.ruleSourceId
    ? scenario.officialReferences?.find((r) => r.id === feedback.ruleSourceId)
    : null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedOptionId || feedback) return;
    onSubmitOption(stage.id, selectedOptionId);
  };

  return (
    <section className="iel-card" aria-labelledby="stage-heading">
      <div className="iel-stage-header">
        <div>
          {stage.isRemedialBranch && (
            <span className="iel-badge-warn">Diagnostic Detour</span>
          )}
          <h2 id="stage-heading" ref={headingRef} tabIndex={-1} className="iel-h2">
            {isPlainLanguage ? stage.plainLanguageTitle : stage.title}
          </h2>
        </div>
        {revealedCount < hints.length && !feedback && (
          <button
            type="button"
            className="iel-btn-secondary"
            onClick={() => onRevealHint(stage.id)}
          >
            <HelpCircle size={15} aria-hidden="true" />
            <span>Hint ({revealedCount}/{hints.length})</span>
          </button>
        )}
      </div>

      <p className="iel-stage-prompt">
        {isPlainLanguage ? stage.plainLanguagePrompt : stage.prompt}
      </p>

      {/* Confounder Identification Checkboxes */}
      {stage.stageType === 'confounder_check' && (
        <fieldset className="iel-subpanel" disabled={Boolean(feedback)}>
          <legend className="iel-legend">Confounder Identification Checklist</legend>
          <p className="iel-muted">
            Select only the confounders that actually appear in the synthetic dataset notes above.
          </p>
          <div className="iel-checkbox-list">
            {scenario.confounders.map((conf) => {
              const checked = session.selectedConfounderIds.includes(conf.id);
              return (
                <label key={conf.id} className="iel-check-item">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleConfounder(conf.id)}
                  />
                  <span>{isPlainLanguage ? conf.plainLanguageLabel : conf.label}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      {/* Anti-Overclaim & Limitations Builder */}
      {stage.stageType === 'anti_overclaim' && (
        <div className="iel-subpanel">
          <fieldset className="iel-fieldset-plain" disabled={Boolean(feedback)}>
            <legend className="iel-legend">Required Limitations & Caveats Checklist</legend>
            <div className="iel-checkbox-list">
              {scenario.limitations.map((lim) => {
                const checked = session.selectedLimitationIds.includes(lim.id);
                return (
                  <label key={lim.id} className="iel-check-item">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleLimitation(lim.id)}
                    />
                    <span>{isPlainLanguage ? lim.plainLanguageLabel : lim.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="iel-note-field">
            <label htmlFor="eval-summary-note" className="iel-legend">
              Optional Practice Takeaway Note (auto-checked for overclaims & personal info)
            </label>
            <textarea
              id="eval-summary-note"
              rows={2}
              value={session.customNote || ''}
              disabled={Boolean(feedback)}
              onChange={(e) => onUpdateCustomNote(e.target.value)}
              placeholder="Write a cautious 1-sentence summary (avoid words like 'proves 100%' or 'works everywhere')..."
            />
            {noteCheck.blocked && (
              <p className="iel-inline-error" role="alert">{noteCheck.reason}</p>
            )}
          </div>

          {previewOverclaim && !feedback && (
            <div className="iel-precheck" role="status" aria-live="polite">
              <strong>Live Anti-Overclaim Pre-Check:</strong>{' '}
              {previewOverclaim.passed
                ? 'Ready — no overclaim patterns or missing core caveats detected.'
                : `${previewOverclaim.issues.length} caution(s) to review before submitting.`}
            </div>
          )}
        </div>
      )}

      {/* Tiered Hints */}
      {visibleHints.length > 0 && (
        <div className="iel-hint-box" role="status" aria-live="polite">
          <strong>Guidance Hint{visibleHints.length > 1 ? 's' : ''}:</strong>
          <ul>
            {visibleHints.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Decision Options */}
      <form onSubmit={handleSubmit}>
        <fieldset className="iel-options-fieldset" disabled={Boolean(feedback)}>
          <legend className="iel-legend">Select your decision</legend>
          <div className="iel-options-list">
            {stage.options.map((opt) => (
              <label
                key={opt.id}
                className={`iel-option-card ${selectedOptionId === opt.id ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name={`stage-opt-${stage.id}`}
                  value={opt.id}
                  checked={selectedOptionId === opt.id}
                  onChange={() => setSelectedOptionId(opt.id)}
                />
                <span>{isPlainLanguage ? opt.plainLanguageLabel : opt.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {!feedback && (
          <div className="iel-actions-row">
            <button
              type="submit"
              className="iel-btn-primary"
              disabled={!selectedOptionId || noteCheck.blocked}
            >
              Check Decision & Evidence
            </button>
          </div>
        )}
      </form>

      {/* Stage Outcome Feedback + Evidence Citation */}
      {feedback && (
        <div
          className={`iel-feedback-box ${feedback.isPreferred ? 'is-preferred' : 'is-review'}`}
          role="status"
          aria-live="polite"
        >
          <div className="iel-feedback-title">
            {feedback.isPreferred ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <ShieldAlert size={18} aria-hidden="true" />
            )}
            <strong>
              {feedback.isPreferred ? 'Sound Evaluation Choice' : 'Methodological Caution'}
            </strong>
          </div>

          <p>{isPlainLanguage ? feedback.plainLanguageExplanation : feedback.explanation}</p>

          <p className="iel-citation-line">
            <BookOpen size={14} aria-hidden="true" />{' '}
            <strong>Supporting Evidence:</strong> {feedback.evidenceCitation}
            {citedRef && (
              <span>
                {' '}— Source: <em>{citedRef.title}</em> ({citedRef.sourceVersion}, effective {citedRef.effectiveDate}, status: {citedRef.verificationStatus})
              </span>
            )}
          </p>

          {feedback.confounderCheck && (
            <p className="iel-muted">
              Confounder checklist status:{' '}
              {feedback.confounderCheck.matchedAllActive
                ? 'Matched all active confounders in the synthetic dataset.'
                : `${feedback.confounderCheck.missedCount} active confounder(s) missed, ${feedback.confounderCheck.falsePositiveCount} inactive item(s) ticked.`}
            </p>
          )}

          {feedback.antiOverclaimResult && (
            <div className="iel-overclaim-report">
              <strong>
                Anti-Overclaim Check ({feedback.antiOverclaimResult.verdictLevel}):
              </strong>
              {feedback.antiOverclaimResult.issues.length > 0 ? (
                <ul>
                  {feedback.antiOverclaimResult.issues.map((iss) => (
                    <li key={iss.id}>
                      {isPlainLanguage ? iss.plainLanguageMessage : iss.message}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>Passed: conclusion is bounded and required caveats are included.</p>
              )}
            </div>
          )}

          <div className="iel-actions-row">
            <button
              type="button"
              className="iel-btn-primary"
              onClick={onAdvance}
            >
              <span>{feedback.nextStageId ? 'Continue to Next Step' : 'Open Evaluation Debrief'}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
