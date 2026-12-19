import { CheckCircle2, AlertTriangle, HelpCircle, ShieldAlert } from 'lucide-react';
import { LOG_CLASSIFICATION_LABELS } from '../../data/noiseEvidenceLabScenarios/index.js';
import { LOG_CLASSIFICATIONS, selectPlainOrStandard } from '../../services/noiseEvidenceLabService.js';

export default function NoiseLogScreeningStage({
  scenario,
  classifications,
  checked,
  screeningResult,
  hintsRevealed,
  guidedMode,
  isPlainLanguage,
  onClassify,
  onCheckScreening,
  onRevealHint,
  onProceed,
  headingRef,
}) {
  const entries = scenario?.logEntries || [];
  const hints = scenario?.hints?.['timeline-logging'] || [];
  const visibleHintCount = guidedMode ? hints.length : hintsRevealed;
  const allAnswered = entries.every((e) => Boolean(classifications[e.id]));

  return (
    <section className="nne-card" aria-labelledby="nne-stage-heading">
      <div className="nne-stage-header">
        <div>
          <span className="nne-step-kicker">Step 1 of 5 · Fictional Time-Log Screening</span>
          <h2 id="nne-stage-heading" ref={headingRef} tabIndex={-1} className="nne-stage-title">
            Screen Time Logs for Lawfulness, Safety &amp; Privacy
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
        Inspect each fictional log entry below. Classify whether it is a{' '}
        <strong>Lawful &amp; Safe Time Log</strong>, a{' '}
        <strong>Privacy or Safety Risk</strong> (such as covert filming, trespassing, or doxxing), or{' '}
        <strong>Incomplete Time / Zone Context</strong>.
      </p>

      {visibleHintCount > 0 && (
        <div className="nne-hint-box" role="note" aria-label="Step 1 practice hints">
          <strong>Practice Hint:</strong>
          <ul>
            {hints.slice(0, visibleHintCount).map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="nne-entry-list">
        {entries.map((entry) => {
          const selected = classifications[entry.id] || '';
          const feedback = screeningResult?.itemResults?.find((r) => r.entryId === entry.id);

          return (
            <fieldset key={entry.id} className="nne-entry-card">
              <legend className="nne-entry-legend">
                <span>{entry.timestamp}</span>
                <span className="nne-badge nne-badge--neutral">{entry.evidenceRef}</span>
              </legend>

              <p className="nne-entry-context">
                <strong>Context:</strong> {entry.locationContext}
              </p>
              <p>{selectPlainOrStandard(entry.summary, entry.plainSummary, isPlainLanguage)}</p>

              <div className="nne-radio-row" role="radiogroup" aria-label={`Classification for ${entry.evidenceRef}`}>
                {LOG_CLASSIFICATIONS.map((cls) => (
                  <label
                    key={cls}
                    className={`nne-radio-pill ${selected === cls ? 'nne-radio-pill--active' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`nne-log-${entry.id}`}
                      value={cls}
                      checked={selected === cls}
                      onChange={() => onClassify(entry.id, cls)}
                    />
                    <span>{LOG_CLASSIFICATION_LABELS[cls]}</span>
                  </label>
                ))}
              </div>

              {checked && feedback && (
                <div
                  className={`nne-inline-feedback ${
                    feedback.isCorrect ? 'nne-inline-feedback--ok' : 'nne-inline-feedback--note'
                  }`}
                >
                  <div className="nne-feedback-head">
                    {feedback.isCorrect ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : entry.expectedClassification === 'privacy_or_safety_risk' ? (
                      <ShieldAlert size={16} aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} aria-hidden="true" />
                    )}
                    <strong>
                      {feedback.isCorrect
                        ? `Accurate (+${feedback.points} pts)`
                        : `Expected: ${LOG_CLASSIFICATION_LABELS[feedback.expected]}`}
                    </strong>
                  </div>
                  <p>
                    {selectPlainOrStandard(
                      feedback.explanation,
                      feedback.plainExplanation,
                      isPlainLanguage
                    )}
                  </p>
                  <p className="nne-citation-line">
                    Evidence: <code>{feedback.evidenceRef}</code> · Rule Source:{' '}
                    <code>{feedback.ruleSourceId}</code>
                  </p>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      {checked && screeningResult && (
        <div className="nne-summary-strip" role="status" aria-live="polite">
          <span>
            <strong>Screening Result:</strong> {screeningResult.correctCount} of{' '}
            {screeningResult.totalCount} classified accurately ({screeningResult.earnedPoints}/
            {screeningResult.maxPoints} pts).
          </span>
        </div>
      )}

      <div className="nne-stage-actions">
        <button
          type="button"
          className="nne-btn nne-btn--secondary"
          onClick={onCheckScreening}
          disabled={!allAnswered}
        >
          Check Time-Log Screening
        </button>
        <button
          type="button"
          className="nne-btn nne-btn--primary"
          onClick={onProceed}
          disabled={!allAnswered}
        >
          Continue to Step 2: Rule Lookup
        </button>
      </div>
    </section>
  );
}
