import { useState } from 'react';
import { GitBranch, HelpCircle, RotateCcw } from 'lucide-react';

/**
 * Stage 3: Branching decision tree stage with progressive hints,
 * outcome explanations, and evidence/rule citations for every choice.
 */
export default function BranchingDecisionStage({
  branchEvaluation,
  plainLanguage,
  onChooseBranch,
  onUndoLastBranch,
  onContinueToChecklist,
  onUseHint,
}) {
  const [revealedHintsByNode, setRevealedHintsByNode] = useState({});
  const { currentNode, steps, terminalReached } = branchEvaluation;

  if (!currentNode) return null;

  const hints = currentNode.hints || [];
  const hintCount = revealedHintsByNode[currentNode.id] || 0;

  const showNextHint = () => {
    if (hintCount < hints.length) {
      setRevealedHintsByNode((prev) => ({ ...prev, [currentNode.id]: hintCount + 1 }));
      onUseHint?.();
    }
  };

  return (
    <section className="ndp-card" aria-labelledby="ndp-branch-stage-heading">
      <div className="ndp-title-row">
        <h2
          id="ndp-branch-stage-heading"
          tabIndex={-1}
          style={{ margin: 0, fontSize: '1.2rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}
        >
          <GitBranch size={18} aria-hidden="true" />
          Stage 3: Branching Action Decisions
        </h2>
        {steps.length > 0 && (
          <button
            type="button"
            className="btn btn-secondary ndp-btn"
            onClick={onUndoLastBranch}
          >
            <RotateCcw size={15} aria-hidden="true" />
            Try previous branch
          </button>
        )}
      </div>

      {/* Decisions already taken */}
      {steps.length > 0 && (
        <div aria-live="polite" style={{ marginTop: '0.75rem' }}>
          <h3 style={{ fontSize: '1rem', marginBottom: '0.4rem' }}>Decision trail so far</h3>
          <ol style={{ paddingLeft: '1.25rem', margin: 0 }}>
            {steps.map((s) => (
              <li key={s.nodeId} style={{ marginBottom: '0.6rem' }}>
                <div>
                  <strong>{s.nodeTitle}:</strong> {s.choiceLabel}
                </div>
                <div className="ndp-banner ndp-banner--info" style={{ marginTop: '0.35rem' }}>
                  <div>
                    <p style={{ margin: 0 }}>
                      {plainLanguage ? s.plainLanguageOutcome : s.outcomeExplain}
                    </p>
                    <p style={{ margin: '0.35rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      <strong>Supporting evidence:</strong> {s.evidenceRef} ·{' '}
                      <strong>Rule source:</strong> {s.ruleCitation}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Current Node */}
      <div className="ndp-card" style={{ background: 'var(--bg-secondary)' }}>
        <h3 style={{ marginTop: 0, fontSize: '1.05rem' }}>{currentNode.title}</h3>
        <p>{plainLanguage ? currentNode.plainLanguageSituation : currentNode.situation}</p>

        {!terminalReached && hints.length > 0 && (
          <div style={{ marginBottom: '0.75rem' }}>
            <button
              type="button"
              className="btn btn-secondary ndp-btn"
              onClick={showNextHint}
              disabled={hintCount >= hints.length}
              aria-expanded={hintCount > 0}
            >
              <HelpCircle size={16} aria-hidden="true" />
              {hintCount === 0
                ? 'Show hint'
                : hintCount < hints.length
                  ? `Show next hint (${hintCount}/${hints.length})`
                  : 'All hints shown'}
            </button>
            {hintCount > 0 && (
              <div className="ndp-banner ndp-banner--info" role="status" aria-live="polite">
                <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                  {hints.slice(0, hintCount).map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {!terminalReached ? (
          <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 700, marginBottom: '0.45rem' }}>
              Choose your next action
            </legend>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {(currentNode.choices || []).map((choice) => (
                <button
                  key={choice.id}
                  type="button"
                  className="btn btn-secondary ndp-btn"
                  style={{ justifyContent: 'flex-start', textAlign: 'left', borderRadius: 'var(--radius-sm)' }}
                  onClick={() => onChooseBranch(choice.id)}
                >
                  {plainLanguage ? choice.plainLanguageLabel : choice.label}
                </button>
              ))}
            </div>
          </fieldset>
        ) : (
          <div role="status" aria-live="polite">
            <div className={`ndp-banner ${currentNode.pathQuality === 'careful' ? 'ndp-banner--ok' : 'ndp-banner--warning'}`}>
              <div>
                <strong>Branch outcome:</strong> {currentNode.outcomeSummary}
              </div>
            </div>
            <div className="ndp-actions">
              <button
                type="button"
                className="btn btn-primary ndp-btn"
                onClick={onContinueToChecklist}
              >
                Prepare action checklist &amp; timeline summary
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
