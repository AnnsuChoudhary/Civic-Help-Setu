import { ArrowRight, CheckCircle2, HelpCircle, Volume2 } from 'lucide-react';

export default function KioskBranchingStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onSelectBranchOption,
  onRevealHint,
  onSpeakText,
  onPrevStage,
  onNextStage,
}) {
  const nodes = stage?.nodes || {};
  const history = session.branchHistory || [];
  const currentNode = session.currentBranchNodeId ? nodes[session.currentBranchNodeId] : null;
  const branchComplete = session.currentBranchNodeId === null && history.length > 0;

  const citationMap = Object.fromEntries(
    (scenario.provenance?.citations || []).map((c) => [c.id, c])
  );

  const hintsShown = session.hintsRevealed?.[stage.id] || 0;
  const totalHints = stage.hints?.length || 0;

  return (
    <section className="kiosk-card" aria-labelledby="stage2-heading">
      <div className="kiosk-stage-header">
        <div>
          <span className="kiosk-stage-pill">Stage 2 of 3 · Branching Decision</span>
          <h2 id="stage2-heading" className="kiosk-card__title">
            {isPlainLanguage && stage.plainTitle ? stage.plainTitle : stage.title}
          </h2>
          <p className="kiosk-card__muted">
            {isPlainLanguage && stage.plainInstruction ? stage.plainInstruction : stage.instruction}
          </p>
        </div>
        <div className="kiosk-stage-actions">
          {onSpeakText && currentNode && (
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={() =>
                onSpeakText(
                  isPlainLanguage && currentNode.plainPrompt
                    ? currentNode.plainPrompt
                    : currentNode.prompt
                )
              }
            >
              <Volume2 size={15} aria-hidden="true" /> Read Aloud
            </button>
          )}
          {totalHints > 0 && (
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={() => onRevealHint(stage.id)}
              disabled={hintsShown >= totalHints}
            >
              <HelpCircle size={15} aria-hidden="true" />
              {hintsShown >= totalHints ? 'All Hints Shown' : `Hint (${hintsShown}/${totalHints})`}
            </button>
          )}
        </div>
      </div>

      {hintsShown > 0 && (
        <div className="kiosk-hint-box" role="status" aria-live="polite">
          <strong>Practice Hints:</strong>
          <ul>
            {stage.hints.slice(0, hintsShown).map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {/* History trail of earlier branching choices */}
      {history.length > 0 && (
        <div className="kiosk-branch-trail" aria-label="Decision path taken so far">
          <h3>Your Branching Path</h3>
          <ol className="kiosk-branch-trail__list">
            {history.map((step, idx) => {
              const node = nodes[step.nodeId];
              const opt = node?.options?.find((o) => o.id === step.optionId);
              const cit = opt ? citationMap[opt.citationId] : null;
              return (
                <li key={`${step.nodeId}-${idx}`} className="kiosk-branch-trail__item">
                  <div className="kiosk-branch-trail__q">
                    Step {idx + 1}: {isPlainLanguage && node?.plainPrompt ? node.plainPrompt : node?.prompt}
                  </div>
                  <div className="kiosk-branch-trail__a">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>
                      <strong>Chosen:</strong>{' '}
                      {isPlainLanguage && opt?.plainLabel ? opt.plainLabel : opt?.label}
                    </span>
                  </div>
                  {opt?.feedback && (
                    <p className="kiosk-branch-trail__fb">
                      {opt.feedback}{' '}
                      {cit && (
                        <span className="kiosk-feedback__cite">
                          (Source: {cit.title} · {cit.sourceVersion})
                        </span>
                      )}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* Active decision node */}
      {currentNode && (
        <div className="kiosk-branch-active" aria-live="polite">
          <fieldset className="kiosk-fieldset">
            <legend className="kiosk-legend kiosk-legend--lg">
              {isPlainLanguage && currentNode.plainPrompt
                ? currentNode.plainPrompt
                : currentNode.prompt}
            </legend>
            <div className="kiosk-branch-options">
              {currentNode.options.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className="kiosk-branch-option"
                  onClick={() => onSelectBranchOption(opt.id)}
                >
                  <span>
                    {isPlainLanguage && opt.plainLabel ? opt.plainLabel : opt.label}
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {branchComplete && (
        <div className="kiosk-feedback kiosk-feedback--ok" role="status" aria-live="polite">
          <CheckCircle2 size={16} aria-hidden="true" />
          <strong>
            Branching journey complete! Next, propose measurable fixes on the kiosk screen.
          </strong>
        </div>
      )}

      <div className="kiosk-stage-footer">
        <button type="button" className="btn-secondary" onClick={onPrevStage}>
          Back to Stage 1
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={onNextStage}
          disabled={!branchComplete}
        >
          Continue to Stage 3: Measurable Fixes
        </button>
      </div>
    </section>
  );
}
