import { useState } from 'react';
import { GitBranch, HelpCircle, Info } from 'lucide-react';

export default function BranchingHandoffStage({
  stage,
  scenario,
  session,
  isPlainLanguage = false,
  onRevealHint,
  onChooseOption,
  onContinueToDebrief,
}) {
  const [selectedOptionId, setSelectedOptionId] = useState('');

  if (!stage) return null;

  const activeNode =
    !session.branchCompleted && session.currentBranchNodeId
      ? stage.nodes?.[session.currentBranchNodeId]
      : null;

  const hintKey = activeNode ? `branch-${activeNode.id}` : 'branch-general';
  const hintVisible = Boolean(session.hintsRevealed?.[hintKey]);
  const sourceById = Object.fromEntries((scenario?.sources || []).map((s) => [s.id, s]));

  const handleConfirmChoice = () => {
    if (!selectedOptionId) return;
    onChooseOption(selectedOptionId);
    setSelectedOptionId('');
  };

  return (
    <section className="dcs-card" aria-labelledby="dcs-stage2-heading">
      <div className="dcs-stage-header">
        <h2 id="dcs-stage2-heading" className="dcs-section-title">
          <GitBranch size={18} aria-hidden="true" />{' '}
          {isPlainLanguage && stage.plainTitle ? stage.plainTitle : stage.title}
        </h2>
        {activeNode && (
          <button
            type="button"
            className="btn btn-secondary dcs-btn-compact"
            aria-expanded={hintVisible}
            aria-controls={`dcs-branch-hint-${activeNode.id}`}
            onClick={() => onRevealHint(hintKey)}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {hintVisible ? 'Hint shown' : 'Show hint'}
          </button>
        )}
      </div>

      {session.branchHistory?.length > 0 && (
        <div className="dcs-history-block" aria-label="Completed decision steps">
          <h3 className="dcs-subsection-title">Decisions Taken So Far</h3>
          <ol className="dcs-history-list">
            {session.branchHistory.map((entry, idx) => (
              <li key={`${entry.nodeId}-${idx}`} className={`dcs-history-item dcs-tone--${entry.outcomeTone}`}>
                <p className="dcs-history-title">
                  <strong>{isPlainLanguage ? entry.plainNodeTitle : entry.nodeTitle}:</strong>{' '}
                  {entry.outcomeTitle}
                </p>
                <p className="dcs-history-choice">
                  Choice: {isPlainLanguage ? entry.plainOptionLabel : entry.optionLabel}
                </p>
                <p className="dcs-history-explain">
                  {isPlainLanguage ? entry.plainOutcomeExplanation : entry.outcomeExplanation}
                </p>
                <p className="dcs-citation-line">
                  <strong>Evidence / Rule:</strong> {entry.evidenceRule}{' '}
                  {entry.sourceIds?.length > 0 && (
                    <span>
                      ({entry.sourceIds.map((id) => sourceById[id]?.title || id).join('; ')})
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {activeNode ? (
        <div className="dcs-branch-node">
          <h3 className="dcs-subsection-title">
            {isPlainLanguage && activeNode.plainTitle ? activeNode.plainTitle : activeNode.title}
          </h3>
          <p className="dcs-stage-prompt">
            {isPlainLanguage && activeNode.plainContext
              ? activeNode.plainContext
              : activeNode.context}
          </p>

          {hintVisible && (
            <div
              id={`dcs-branch-hint-${activeNode.id}`}
              className="dcs-alert dcs-alert--info"
              role="status"
            >
              <Info size={18} aria-hidden="true" />
              <div>
                <strong>Hint (no penalty):</strong>{' '}
                {isPlainLanguage && activeNode.plainHint ? activeNode.plainHint : activeNode.hint}
              </div>
            </div>
          )}

          <fieldset className="dcs-fieldset">
            <legend className="dcs-legend">Choose your next civic coordination action:</legend>
            <div className="dcs-option-list">
              {activeNode.options.map((opt) => (
                <label
                  key={opt.id}
                  className={`dcs-option-card ${
                    selectedOptionId === opt.id ? 'dcs-option-card--selected' : ''
                  }`}
                >
                  <input
                    type="radio"
                    name={`branch-node-${activeNode.id}`}
                    value={opt.id}
                    checked={selectedOptionId === opt.id}
                    onChange={() => setSelectedOptionId(opt.id)}
                  />
                  <span>{isPlainLanguage && opt.plainLabel ? opt.plainLabel : opt.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="dcs-stage-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedOptionId}
              onClick={handleConfirmChoice}
            >
              Confirm Decision
            </button>
          </div>
        </div>
      ) : (
        <div className="dcs-stage-actions">
          <p className="dcs-noncomp-summary" role="status">
            All branching decisions in this scenario are complete.
          </p>
          <button type="button" className="btn btn-primary" onClick={onContinueToDebrief}>
            View Continuity Action Plan & Debrief
          </button>
        </div>
      )}
    </section>
  );
}
