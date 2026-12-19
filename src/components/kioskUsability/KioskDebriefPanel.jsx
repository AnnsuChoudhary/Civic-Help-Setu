import { Award, CheckCircle2, Info, RotateCcw, ShieldAlert } from 'lucide-react';
import { computeUsabilityScore, ISSUE_CATEGORY_MAP } from '../../services/kioskUsabilityService';

export default function KioskDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onRestart,
  onBrowseScenarios,
}) {
  const result = computeUsabilityScore(session, scenario);
  const citationMap = Object.fromEntries(
    (scenario.provenance?.citations || []).map((c) => [c.id, c])
  );

  return (
    <section className="kiosk-card kiosk-debrief" aria-labelledby="debrief-heading">
      <div className="kiosk-debrief__hero">
        <div className="kiosk-debrief__band">
          <Award size={20} aria-hidden="true" />
          <span>Untimed Practice Readiness: {result.practiceBand}</span>
        </div>
        <h2 id="debrief-heading" className="kiosk-card__title">
          Kiosk Usability Lab Debrief — {isPlainLanguage && scenario.plainTitle ? scenario.plainTitle : scenario.title}
        </h2>
        <p className="kiosk-card__muted">{result.constructiveSummary}</p>
      </div>

      {/* Non-determination guardrail */}
      <div className="kiosk-alert kiosk-alert--info" role="note">
        <ShieldAlert size={16} aria-hidden="true" />
        <p>{result.nonDeterminationNotice}</p>
      </div>

      {/* Constructive Score Breakdown (Non-competitive) */}
      <div className="kiosk-debrief__stats" role="region" aria-label="Practice score breakdown">
        <div className="kiosk-stat-box">
          <span>Overall Practice Index</span>
          <strong>
            {result.totalScore} / {result.maxScore}
          </strong>
        </div>
        <div className="kiosk-stat-box">
          <span>Stage 1: Barrier Inspection</span>
          <strong>
            {result.breakdown.inspectCorrectCount}/{result.breakdown.inspectTotal} controls ({result.breakdown.inspectPoints}/{result.breakdown.inspectMax} pts)
          </strong>
        </div>
        <div className="kiosk-stat-box">
          <span>Stage 2: Resident Branching</span>
          <strong>
            {result.breakdown.branchPoints}/{result.breakdown.branchMax} pts
          </strong>
        </div>
        <div className="kiosk-stat-box">
          <span>Stage 3: Measurable Fixes</span>
          <strong>
            {result.breakdown.chosenRecommended}/{result.breakdown.recommendedTotal} recommended ({result.breakdown.fixPoints}/{result.breakdown.fixMax} pts)
          </strong>
        </div>
      </div>

      {/* Measurable Before / After Summary */}
      <div className="kiosk-debrief__metrics">
        <h3>Measurable Resident Impact (Simulated)</h3>
        <ul>
          <li>
            Tap Target Size: {result.baselineMetrics.tapTargetPx}px →{' '}
            <strong>{result.projectedMetrics.tapTargetPx}px</strong>
          </li>
          <li>
            Text Contrast: {result.baselineMetrics.contrastRatio}:1 →{' '}
            <strong>{result.projectedMetrics.contrastRatio}:1</strong>
          </li>
          <li>
            Reading Grade Level: Grade {result.baselineMetrics.readingGradeLevel} →{' '}
            <strong>Grade {result.projectedMetrics.readingGradeLevel}</strong>
          </li>
          <li>
            Exposed Personal Fields: {result.baselineMetrics.exposedPersonalFields} →{' '}
            <strong>{result.projectedMetrics.exposedPersonalFields}</strong>
          </li>
          <li>
            Projected Resident Completion: {result.baselineMetrics.estimatedCompletionPct}% →{' '}
            <strong>{result.projectedMetrics.estimatedCompletionPct}%</strong>
          </li>
        </ul>
      </div>

      {/* Full Evidence-Backed Explanation Trail */}
      <div className="kiosk-debrief__trail">
        <h3>Evidence-Backed Review Trail</h3>
        <ul className="kiosk-review-list">
          {result.inspectResults.map((item) => {
            const cit = citationMap[item.citationId];
            return (
              <li key={item.elementId} className="kiosk-review-list__item">
                <div className="kiosk-review-list__top">
                  <CheckCircle2
                    size={15}
                    aria-hidden="true"
                    className={item.correct ? 'icon-ok' : 'icon-warn'}
                  />
                  <strong>{item.label}</strong>
                  <span className="kiosk-badge">
                    Expected: {ISSUE_CATEGORY_MAP[item.expectedCategory]?.label}
                  </span>
                </div>
                <p>{item.explanation}</p>
                {cit && (
                  <p className="kiosk-feedback__cite">
                    <Info size={12} aria-hidden="true" /> Cited Rule: {cit.title} ({cit.sourceVersion})
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="kiosk-stage-footer">
        <button type="button" className="btn-secondary" onClick={onBrowseScenarios}>
          Try Another Fictional Kiosk
        </button>
        <button type="button" className="btn-primary" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" /> Restart This Scenario
        </button>
      </div>
    </section>
  );
}
