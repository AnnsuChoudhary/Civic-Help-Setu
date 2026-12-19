import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Copy, RotateCcw, Shield } from 'lucide-react';
import {
  buildReproduciblePlainTextReport,
  computeLearningSummary,
  DESIGN_METHOD_CATALOG,
  EDUCATIONAL_DISCLAIMER,
  roundTo,
} from '../../services/civicImpactEvaluationService';

function formatSigned(val) {
  const num = roundTo(val, 2);
  return num > 0 ? `+${num}` : `${num}`;
}

export default function ImpactDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  headingRef,
  onRestart,
}) {
  const [copiedMsg, setCopiedMsg] = useState('');
  const summary = computeLearningSummary(session, scenario);
  const designMeta = DESIGN_METHOD_CATALOG.find((d) => d.id === session.selectedDesign);
  const takeaways = isPlainLanguage ? scenario.debrief.plainLanguageKeyTakeaways : scenario.debrief.keyTakeaways;

  const handleCopyReport = async () => {
    const report = buildReproduciblePlainTextReport(session, scenario);
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setCopiedMsg('Reproducible plain-text evaluation summary copied to clipboard.');
      } else {
        setCopiedMsg('Clipboard is unavailable in this environment.');
      }
    } catch {
      setCopiedMsg('Unable to copy automatically in this browser.');
    }
  };

  return (
    <section className="iel-card" aria-labelledby="debrief-heading">
      <div className="iel-debrief-header">
        <Award size={22} aria-hidden="true" />
        <h2 id="debrief-heading" ref={headingRef} tabIndex={-1} className="iel-h2">
          Evaluation Debrief & Learning Reflection
        </h2>
      </div>

      <p className="iel-stage-prompt">
        {isPlainLanguage ? scenario.debrief.plainLanguageSummary : scenario.debrief.summary}
      </p>

      <div className="iel-metrics-strip">
        <div className="iel-metric-box">
          <span className="iel-metric-label">Final Design</span>
          <strong>{designMeta?.shortCode || session.selectedDesign}</strong>
        </div>
        <div className="iel-metric-box">
          <span className="iel-metric-label">Reproducible Estimate</span>
          <strong>{formatSigned(summary.calculations.activeEstimate)} {summary.calculations.unit}</strong>
        </div>
        <div className="iel-metric-box">
          <span className="iel-metric-label">Confounders Caught</span>
          <strong>{summary.identifiedActiveConfounders} / {summary.totalActiveConfounders}</strong>
        </div>
        <div className="iel-metric-box">
          <span className="iel-metric-label">Required Caveats</span>
          <strong>{summary.includedRequiredLimitations} / {summary.totalRequiredLimitations}</strong>
        </div>
      </div>

      {summary.strengths.length > 0 && (
        <div className="iel-debrief-block">
          <h3 className="iel-h3">What Worked Well</h3>
          <ul className="iel-bullet-list">
            {summary.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
      )}

      {summary.nextPracticePrompts.length > 0 && (
        <div className="iel-debrief-block">
          <h3 className="iel-h3">Things to Explore on Another Pass</h3>
          <ul className="iel-bullet-list">
            {summary.nextPracticePrompts.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="iel-debrief-block">
        <h3 className="iel-h3">Key Evaluation Takeaways</h3>
        <ul className="iel-bullet-list">
          {takeaways.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>

      <div className="iel-disclaimer-box" role="note">
        <Shield size={16} aria-hidden="true" />
        <span>{EDUCATIONAL_DISCLAIMER}</span>
      </div>

      <div className="iel-actions-row">
        <button type="button" className="iel-btn-primary" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Restart Evaluation</span>
        </button>
        <button type="button" className="iel-btn-secondary" onClick={handleCopyReport}>
          <Copy size={15} aria-hidden="true" />
          <span>Copy Reproducible Summary</span>
        </button>
        <Link to="/learn/impact-evaluation-lab" className="iel-btn-secondary">
          All Evaluation Scenarios
        </Link>
      </div>

      {copiedMsg && (
        <p className="iel-muted" role="status" aria-live="polite" style={{ marginTop: '0.5rem' }}>
          {copiedMsg}
        </p>
      )}
    </section>
  );
}
