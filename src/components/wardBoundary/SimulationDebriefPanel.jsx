import { Award, RotateCcw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  NON_DETERMINATION_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  SERVICE_DOMAINS,
  computeSimulationSummary,
} from '../../services/wardBoundarySimulatorService';

export default function SimulationDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onRestart,
  onReflectionChange,
}) {
  const summary = computeSimulationSummary(session, scenario);

  return (
    <section className="wb-card wb-debrief-panel" aria-labelledby="wb-debrief-heading">
      <div className="wb-debrief-header">
        <div>
          <span className="wb-badge">Untimed Practice Complete</span>
          <h2 id="wb-debrief-heading" className="wb-section-heading">
            <Award size={20} aria-hidden="true" />
            {isPlainLanguage ? summary.plainContinuityBand : summary.continuityBand}
          </h2>
        </div>
        <div className="wb-score-box" aria-label="Practice alignment score">
          <span className="wb-score-value">{summary.alignmentPercent}%</span>
          <span className="wb-muted-sm">
            {summary.alignmentScore} / {summary.maxAlignmentScore} alignment points
          </span>
        </div>
      </div>

      <div className="wb-alert wb-alert-info" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>Non-Determination Policy:</strong>{' '}
          {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
        </div>
      </div>

      <div className="wb-summary-metrics">
        <div className="wb-metric-card">
          <span className="wb-muted-sm">Blocks Reassigned</span>
          <strong>
            {summary.boundaryDiff.changedBlocks} / {summary.boundaryDiff.totalBlocks}
          </strong>
        </div>
        <div className="wb-metric-card">
          <span className="wb-muted-sm">Affected Households</span>
          <strong>{summary.boundaryDiff.affectedHouseholds.toLocaleString()}</strong>
        </div>
        <div className="wb-metric-card">
          <span className="wb-muted-sm">Pending Grievances Tracked</span>
          <strong>{summary.boundaryDiff.affectedOpenGrievances}</strong>
        </div>
        <div className="wb-metric-card">
          <span className="wb-muted-sm">Hints Used (No Penalty)</span>
          <strong>{summary.hintsUsedCount}</strong>
        </div>
      </div>

      <div className="wb-domain-summary">
        <h3>Service Continuity Impact by Domain</h3>
        <div className="wb-domain-summary-grid">
          {SERVICE_DOMAINS.map((dom) => (
            <div key={dom.id} className="wb-domain-stat">
              <span>{isPlainLanguage ? dom.plainLabel : dom.label}</span>
              <strong>{summary.boundaryDiff.domainChanges[dom.id]} block shifts</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="wb-trace-section">
        <h3>Decision & Evidence Trace</h3>
        <ul className="wb-outcome-list">
          {summary.decisionTrace.map((dec) => (
            <li key={dec.stageId} className="wb-outcome-item">
              <div className="wb-outcome-item-top">
                <strong>{isPlainLanguage ? dec.plainStageTitle : dec.stageTitle}</strong>
                <span className="wb-status-tag tag-verified">+{dec.alignmentDelta} pts</span>
              </div>
              <p>
                <strong>Choice:</strong>{' '}
                {isPlainLanguage ? dec.plainOptionLabel : dec.optionLabel}
              </p>
              <p>{isPlainLanguage ? dec.plainExplanation : dec.explanation}</p>
              {(dec.citedSources || []).map((src) => (
                <p key={src.id} className="wb-citation">
                  Source: [{src.referenceCode || src.id}] {src.title} ({src.sourceVersion},{' '}
                  {src.effectiveDate})
                </p>
              ))}
            </li>
          ))}
          {summary.impactTrace.map((imp) => (
            <li key={imp.stageId} className="wb-outcome-item">
              <div className="wb-outcome-item-top">
                <strong>Service Impact Mapping</strong>
                <span className="wb-status-tag tag-verified">
                  {imp.correctCount}/{imp.totalCount} matched (+{imp.pointsEarned} pts)
                </span>
              </div>
              <p>
                Mapped affected blocks across Service Jurisdictions, Polling Locations, Waste Routes, and Grievance Ownership.
              </p>
            </li>
          ))}
        </ul>
      </div>

      <div className="wb-reflection-box">
        <label htmlFor="wb-reflection-note" className="wb-mapping-label">
          Optional Practice Note (do not enter real names, IDs, phone numbers, or Aadhaar)
        </label>
        <textarea
          id="wb-reflection-note"
          className="wb-textarea"
          rows={2}
          value={session.reflectionNote || ''}
          onChange={(e) => onReflectionChange(e.target.value)}
          placeholder="Write a quick takeaway about how boundary changes affect local services..."
        />
      </div>

      <div className="wb-stage-actions">
        <button type="button" className="wb-btn-primary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Restart & Try Another Branch
        </button>
        <Link to="/learn/ward-boundary-simulator" className="wb-btn-secondary">
          Choose Another Municipality Scenario
        </Link>
      </div>
    </section>
  );
}
