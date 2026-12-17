import { CheckCircle2, HelpCircle, Sliders, Sparkles, Volume2 } from 'lucide-react';
import { calculateProjectedMetrics } from '../../services/kioskUsabilityService';

export default function KioskFixProposalStage({
  scenario,
  stage,
  session,
  isPlainLanguage = false,
  onToggleFix,
  onRevealHint,
  onSpeakText,
  onPrevStage,
  onComplete,
}) {
  const fixes = stage?.fixes || [];
  const selectedIds = new Set(session.selectedFixIds || []);
  const baseline = scenario.baselineMetrics;
  const projected = calculateProjectedMetrics(scenario, session.selectedFixIds);
  const citationMap = Object.fromEntries(
    (scenario.provenance?.citations || []).map((c) => [c.id, c])
  );

  const hintsShown = session.hintsRevealed?.[stage.id] || 0;
  const totalHints = stage.hints?.length || 0;
  const inspectElements = scenario.stages?.[0]?.elements || [];

  return (
    <section className="kiosk-card" aria-labelledby="stage3-heading">
      <div className="kiosk-stage-header">
        <div>
          <span className="kiosk-stage-pill">Stage 3 of 3 · Measurable Fixes</span>
          <h2 id="stage3-heading" className="kiosk-card__title">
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
                  isPlainLanguage && stage.plainInstruction ? stage.plainInstruction : stage.instruction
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

      {/* Live Measurable Before vs After Metrics */}
      <div className="kiosk-metrics-board" role="region" aria-label="Measurable usability impact preview">
        <div className="kiosk-metric-tile">
          <span className="kiosk-metric-tile__label">Touch Target Size</span>
          <strong className="kiosk-metric-tile__val">
            {baseline.tapTargetPx}px → {projected.tapTargetPx}px
          </strong>
          <span className="kiosk-metric-tile__goal">Goal: ≥ 44px</span>
        </div>
        <div className="kiosk-metric-tile">
          <span className="kiosk-metric-tile__label">Text Contrast Ratio</span>
          <strong className="kiosk-metric-tile__val">
            {baseline.contrastRatio}:1 → {projected.contrastRatio}:1
          </strong>
          <span className="kiosk-metric-tile__goal">Goal: ≥ 4.5:1</span>
        </div>
        <div className="kiosk-metric-tile">
          <span className="kiosk-metric-tile__label">Reading Level</span>
          <strong className="kiosk-metric-tile__val">
            Grade {baseline.readingGradeLevel} → Grade {projected.readingGradeLevel}
          </strong>
          <span className="kiosk-metric-tile__goal">Goal: ≤ Grade 6</span>
        </div>
        <div className="kiosk-metric-tile">
          <span className="kiosk-metric-tile__label">Exposed Personal Fields</span>
          <strong className="kiosk-metric-tile__val">
            {baseline.exposedPersonalFields} → {projected.exposedPersonalFields}
          </strong>
          <span className="kiosk-metric-tile__goal">Goal: ≤ 1 masked token</span>
        </div>
        <div className="kiosk-metric-tile kiosk-metric-tile--accent">
          <span className="kiosk-metric-tile__label">Projected Task Completion</span>
          <strong className="kiosk-metric-tile__val">
            {baseline.estimatedCompletionPct}% → {projected.estimatedCompletionPct}%
          </strong>
          <span className="kiosk-metric-tile__goal">Simulated practice estimate</span>
        </div>
      </div>

      {/* Candidate Fix Checklist */}
      <fieldset className="kiosk-fieldset">
        <legend className="kiosk-legend">
          <Sliders size={15} aria-hidden="true" /> Select Usability Fixes to Apply ({selectedIds.size} selected)
        </legend>
        <div className="kiosk-fix-list">
          {fixes.map((fix) => {
            const active = selectedIds.has(fix.id);
            const cit = citationMap[fix.citationId];
            return (
              <label key={fix.id} className={`kiosk-fix-card ${active ? 'is-selected' : ''}`}>
                <input
                  type="checkbox"
                  checked={active}
                  onChange={() => onToggleFix(fix.id)}
                />
                <div className="kiosk-fix-card__body">
                  <strong>
                    {isPlainLanguage && fix.plainTitle ? fix.plainTitle : fix.title}
                  </strong>
                  <p className="kiosk-fix-card__outcome">{fix.measurableOutcome}</p>
                  {active && (
                    <div
                      className={`kiosk-feedback ${
                        fix.recommended ? 'kiosk-feedback--ok' : 'kiosk-feedback--note'
                      }`}
                      role="status"
                    >
                      <CheckCircle2 size={14} aria-hidden="true" />
                      <div>
                        <p>{fix.explanation}</p>
                        {cit && (
                          <p className="kiosk-feedback__cite">
                            Rule Source: {cit.title} ({cit.sourceVersion})
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Live Redesigned Kiosk Preview */}
      {selectedIds.size > 0 && (
        <div className="kiosk-after-preview" role="region" aria-label="Redesigned kiosk screen preview">
          <h3>
            <Sparkles size={16} aria-hidden="true" /> Redesigned Kiosk Preview (Simulated After-Fix State)
          </h3>
          <ul className="kiosk-after-preview__list">
            {inspectElements
              .filter((el) => el.afterFixPreview)
              .map((el) => (
                <li key={el.id}>
                  <span className="kiosk-after-preview__before">Before: {el.previewSnippet}</span>
                  <span className="kiosk-after-preview__after">After: {el.afterFixPreview}</span>
                </li>
              ))}
          </ul>
        </div>
      )}

      <div className="kiosk-stage-footer">
        <button type="button" className="btn-secondary" onClick={onPrevStage}>
          Back to Stage 2
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={onComplete}
          disabled={selectedIds.size === 0}
        >
          Finish & Review Usability Debrief
        </button>
      </div>
    </section>
  );
}
