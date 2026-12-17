import { CheckCircle2, Eye, HelpCircle, Volume2, AlertCircle } from 'lucide-react';
import { ISSUE_CATEGORIES, ISSUE_CATEGORY_MAP } from '../../services/kioskUsabilityService';

export default function KioskScreenSimulator({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onSelectElement,
  onClassifyElement,
  onRevealHint,
  onSpeakText,
  onNextStage,
}) {
  const elements = stage?.elements || [];
  const activeId = session.activeElementId || elements[0]?.id;
  const activeEl = elements.find((el) => el.id === activeId) || elements[0];
  const inspectedAnswers = session.inspectedAnswers || {};
  const inspectedCount = Object.keys(inspectedAnswers).length;
  const citationMap = Object.fromEntries(
    (scenario.provenance?.citations || []).map((c) => [c.id, c])
  );

  const hintsShown = session.hintsRevealed?.[stage.id] || 0;
  const totalHints = stage.hints?.length || 0;

  const activeAnswer = activeEl ? inspectedAnswers[activeEl.id] : null;
  const isCorrect = activeEl && activeAnswer === activeEl.expectedCategory;
  const activeCitation = activeEl ? citationMap[activeEl.citationId] : null;

  return (
    <section className="kiosk-card" aria-labelledby="stage1-heading">
      <div className="kiosk-stage-header">
        <div>
          <span className="kiosk-stage-pill">Stage 1 of 3 · Screen Inspection</span>
          <h2 id="stage1-heading" className="kiosk-card__title">
            {isPlainLanguage && stage.plainTitle ? stage.plainTitle : stage.title}
          </h2>
          <p className="kiosk-card__muted">
            {isPlainLanguage && stage.plainInstruction ? stage.plainInstruction : stage.instruction}
          </p>
        </div>
        <div className="kiosk-stage-actions">
          {onSpeakText && (
            <button
              type="button"
              className="btn-secondary kiosk-btn-sm"
              onClick={() =>
                onSpeakText(
                  `${isPlainLanguage && stage.plainTitle ? stage.plainTitle : stage.title}. ${
                    isPlainLanguage && stage.plainInstruction ? stage.plainInstruction : stage.instruction
                  }`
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

      <div className="kiosk-sim-layout">
        {/* Simulated Fictional Public Kiosk Bezel */}
        <div
          className="kiosk-bezel"
          role="region"
          aria-label={`Simulated kiosk screen for ${scenario.kioskMeta.kioskId}`}
        >
          <div className="kiosk-bezel__topbar">
            <span>{scenario.kioskMeta.kioskId} · FICTIONAL SIMULATOR</span>
            <span>{scenario.kioskMeta.locationLabel}</span>
          </div>

          <div className="kiosk-bezel__screen">
            <p className="kiosk-bezel__task">
              <Eye size={14} aria-hidden="true" /> Simulated Resident Goal:{' '}
              {scenario.kioskMeta.taskGoal}
            </p>

            <div className="kiosk-bezel__elements" role="list" aria-label="Interactive fictional kiosk controls">
              {elements.map((el, idx) => {
                const picked = inspectedAnswers[el.id];
                const isSelected = el.id === activeEl?.id;
                const statusText = picked
                  ? picked === el.expectedCategory
                    ? 'Matched'
                    : 'Reviewed'
                  : 'Not inspected';

                return (
                  <button
                    key={el.id}
                    type="button"
                    role="listitem"
                    className={`kiosk-sim-el kiosk-sim-el--${el.simulatedType} ${
                      isSelected ? 'is-selected' : ''
                    } ${picked ? 'is-inspected' : ''}`}
                    aria-pressed={isSelected}
                    onClick={() => onSelectElement(el.id)}
                  >
                    <span className="kiosk-sim-el__index">#{idx + 1}</span>
                    <span className="kiosk-sim-el__text">
                      {el.previewSnippet}
                    </span>
                    <span className="kiosk-sim-el__status">
                      {picked ? (
                        <>
                          <CheckCircle2 size={13} aria-hidden="true" /> {statusText}
                        </>
                      ) : (
                        'Inspect'
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Inspector Panel */}
        {activeEl && (
          <div className="kiosk-inspector" aria-live="polite">
            <h3 className="kiosk-inspector__title">
              Selected Control:{' '}
              {isPlainLanguage && activeEl.plainLabel ? activeEl.plainLabel : activeEl.label}
            </h3>

            <fieldset className="kiosk-fieldset">
              <legend className="kiosk-legend">
                What usability, language, accessibility, or privacy pattern does this control show?
              </legend>
              <div className="kiosk-category-grid">
                {ISSUE_CATEGORIES.map((cat) => {
                  const checked = activeAnswer === cat.id;
                  return (
                    <label
                      key={cat.id}
                      className={`kiosk-choice-card ${checked ? 'is-checked' : ''}`}
                    >
                      <input
                        type="radio"
                        name={`inspect-${activeEl.id}`}
                        value={cat.id}
                        checked={checked}
                        onChange={() => onClassifyElement(activeEl.id, cat.id)}
                      />
                      <div>
                        <strong>
                          {isPlainLanguage ? cat.plainLabel : cat.label}
                        </strong>
                        <span>{cat.description}</span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {activeAnswer && (
              <div
                className={`kiosk-feedback ${
                  isCorrect ? 'kiosk-feedback--ok' : 'kiosk-feedback--note'
                }`}
                role="status"
              >
                <div className="kiosk-feedback__head">
                  {isCorrect ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <AlertCircle size={16} aria-hidden="true" />
                  )}
                  <strong>
                    {isCorrect
                      ? `Spot on: ${ISSUE_CATEGORY_MAP[activeEl.expectedCategory]?.label}`
                      : `You picked ${ISSUE_CATEGORY_MAP[activeAnswer]?.label} — Expected: ${
                          ISSUE_CATEGORY_MAP[activeEl.expectedCategory]?.label
                        }`}
                  </strong>
                </div>
                <p>
                  {isPlainLanguage && activeEl.plainExplanation
                    ? activeEl.plainExplanation
                    : activeEl.explanation}
                </p>
                {activeCitation && (
                  <p className="kiosk-feedback__cite">
                    Evidence Source: <strong>{activeCitation.title}</strong> ({activeCitation.sourceVersion})
                    {activeCitation.verificationStatus === 'unverified' && (
                      <span className="kiosk-inline-flag"> [Unverified Draft Note]</span>
                    )}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="kiosk-stage-footer">
        <span className="kiosk-progress-text">
          Inspected {inspectedCount} of {elements.length} simulated kiosk controls
        </span>
        <button
          type="button"
          className="btn-primary"
          onClick={onNextStage}
          disabled={inspectedCount === 0}
        >
          Continue to Stage 2: Branching Decision
        </button>
      </div>
    </section>
  );
}
