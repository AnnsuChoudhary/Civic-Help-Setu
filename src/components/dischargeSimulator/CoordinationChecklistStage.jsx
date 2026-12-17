import { CheckCircle2, HelpCircle, Info } from 'lucide-react';

export default function CoordinationChecklistStage({
  stage,
  scenario,
  session,
  isPlainLanguage = false,
  onSelectTarget,
  onRevealHint,
  onSubmitAudit,
  onContinue,
}) {
  if (!stage) return null;

  const answers = session.auditAnswers || {};
  const allAnswered = stage.items.every((item) => Boolean(answers[item.id]));
  const hintKey = `${stage.id}-hint`;
  const hintVisible = Boolean(session.hintsRevealed?.[hintKey]);
  const sourceById = Object.fromEntries((scenario?.sources || []).map((s) => [s.id, s]));

  return (
    <section className="dcs-card" aria-labelledby="dcs-stage1-heading">
      <div className="dcs-stage-header">
        <h2 id="dcs-stage1-heading" className="dcs-section-title">
          {isPlainLanguage && stage.plainTitle ? stage.plainTitle : stage.title}
        </h2>
        <button
          type="button"
          className="btn btn-secondary dcs-btn-compact"
          aria-expanded={hintVisible}
          aria-controls="dcs-stage1-hint-box"
          onClick={() => onRevealHint(hintKey)}
        >
          <HelpCircle size={16} aria-hidden="true" />
          {hintVisible ? 'Hint shown' : 'Show hint'}
        </button>
      </div>

      <p className="dcs-stage-prompt">
        {isPlainLanguage && stage.plainPrompt ? stage.plainPrompt : stage.prompt}
      </p>

      {hintVisible && (
        <div id="dcs-stage1-hint-box" className="dcs-alert dcs-alert--info" role="status">
          <Info size={18} aria-hidden="true" />
          <div>
            <strong>Hint (no penalty):</strong>{' '}
            {isPlainLanguage && stage.plainHint ? stage.plainHint : stage.hint}
          </div>
        </div>
      )}

      <div className="dcs-audit-list">
        {stage.items.map((item, idx) => {
          const selectId = `dcs-audit-select-${item.id}`;
          const selected = answers[item.id] || '';
          const feedback = session.auditResult?.perItem?.find((row) => row.id === item.id);

          return (
            <div key={item.id} className="dcs-audit-item">
              <div className="dcs-audit-item-main">
                <label htmlFor={selectId} className="dcs-audit-label">
                  <span className="dcs-step-num">{idx + 1}.</span>{' '}
                  {isPlainLanguage && item.plainLabel ? item.plainLabel : item.label}
                </label>

                <select
                  id={selectId}
                  className="dcs-select"
                  value={selected}
                  disabled={session.auditSubmitted}
                  onChange={(e) => onSelectTarget(item.id, e.target.value)}
                >
                  <option value="">Choose responsible desk...</option>
                  {stage.targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.label}
                    </option>
                  ))}
                </select>
              </div>

              {session.auditSubmitted && feedback && (
                <div
                  className={`dcs-feedback-box ${
                    feedback.isCorrect ? 'dcs-feedback-box--ok' : 'dcs-feedback-box--review'
                  }`}
                  role="status"
                >
                  <p className="dcs-feedback-heading">
                    {feedback.isCorrect ? (
                      <>
                        <CheckCircle2 size={16} aria-hidden="true" /> Matched:{' '}
                        {feedback.recommendedTargetLabel}
                      </>
                    ) : (
                      <>
                        Recommended desk: <strong>{feedback.recommendedTargetLabel}</strong>
                      </>
                    )}
                  </p>
                  <p className="dcs-feedback-text">{feedback.explanation}</p>
                  {feedback.sourceIds?.length > 0 && (
                    <p className="dcs-citation-line">
                      <strong>Cited rules:</strong>{' '}
                      {feedback.sourceIds
                        .map((id) => sourceById[id]?.title || id)
                        .join(' · ')}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="dcs-stage-actions">
        {!session.auditSubmitted ? (
          <button
            type="button"
            className="btn btn-primary"
            disabled={!allAnswered}
            onClick={onSubmitAudit}
          >
            Check Desk Coordination
          </button>
        ) : (
          <div className="dcs-submitted-row">
            <p className="dcs-noncomp-summary" role="status">
              Stage 1 complete: {session.auditResult?.matchedCount} of {session.auditResult?.total}{' '}
              desk routes aligned (practice check — no grades or penalties).
            </p>
            <button type="button" className="btn btn-primary" onClick={onContinue}>
              Continue to Stage 2: Branching Decisions
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
