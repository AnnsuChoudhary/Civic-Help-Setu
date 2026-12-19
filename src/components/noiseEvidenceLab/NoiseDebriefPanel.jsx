import { Award, CheckCircle2, AlertTriangle, RotateCcw, ShieldCheck } from 'lucide-react';
import { selectPlainOrStandard } from '../../services/noiseEvidenceLabService.js';

export default function NoiseDebriefPanel({
  scenario,
  debrief,
  isPlainLanguage,
  allScenarios,
  onRestart,
  onSwitchScenario,
  headingRef,
}) {
  if (!debrief) return null;

  return (
    <section className="nne-card" aria-labelledby="nne-stage-heading">
      <div className="nne-stage-header">
        <div>
          <span className="nne-step-kicker">Step 5 of 5 · Non-Competitive Learning Feedback</span>
          <h2 id="nne-stage-heading" ref={headingRef} tabIndex={-1} className="nne-stage-title">
            {debrief.learningBand}
          </h2>
        </div>
        <div className="nne-score-chip" aria-label={`Practice score ${debrief.totalScore} out of ${debrief.maxScore}`}>
          <Award size={18} aria-hidden="true" />
          <strong>
            {debrief.totalScore} / {debrief.maxScore}
          </strong>
          <span>{debrief.percent}% practice alignment</span>
        </div>
      </div>

      <p>{debrief.learningSummary}</p>

      <div className="nne-disclaimer-box" role="note">
        <strong>Non-Determination Guarantee:</strong> {debrief.nonDeterminationNotice}
      </div>

      {/* Dimension Breakdown */}
      <dl className="nne-debrief-dimensions">
        <div>
          <dt>Privacy &amp; Safety Screening</dt>
          <dd>
            {debrief.dimensions.privacySafety.earned} / {debrief.dimensions.privacySafety.max}
          </dd>
        </div>
        <div>
          <dt>Rule &amp; Zone Lookup</dt>
          <dd>
            {debrief.dimensions.ruleLookup.earned} / {debrief.dimensions.ruleLookup.max}
          </dd>
        </div>
        <div>
          <dt>Branching Decision</dt>
          <dd>
            {debrief.dimensions.branchingResponse.earned} / {debrief.dimensions.branchingResponse.max}
          </dd>
        </div>
        <div>
          <dt>Timeline Filtering &amp; Order</dt>
          <dd>
            {debrief.dimensions.timelineAssembly.earned} / {debrief.dimensions.timelineAssembly.max}
          </dd>
        </div>
      </dl>

      {/* Transparent Evidence & Reasoning Log */}
      <h3 className="nne-subhead">Decision-by-Decision Reasoning &amp; Evidence</h3>
      <ul className="nne-log-list">
        {debrief.decisionLog.map((entry, idx) => (
          <li key={idx} className="nne-log-item">
            <div className="nne-outcome-top">
              <strong>{entry.stage}</strong>
              <span className="nne-badge nne-badge--neutral">{entry.evidenceIds.join(', ')}</span>
            </div>
            <p>
              <strong>Outcome:</strong> {entry.decision}
            </p>
            <p className="nne-muted">{entry.reasoning}</p>
            {entry.citations.length > 0 && (
              <p className="nne-citation-line">Sources: {entry.citations.join(' · ')}</p>
            )}
          </li>
        ))}
      </ul>

      {/* Timeline Item-by-Item Reasoning */}
      <h3 className="nne-subhead">Timeline Entry Explanations</h3>
      <ul className="nne-log-list">
        {debrief.timelineEval.itemFeedback.map((item) => (
          <li key={item.eventId} className="nne-log-item">
            <div className="nne-outcome-top">
              <strong>
                {item.matchedInclusion ? (
                  <CheckCircle2 size={15} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={15} aria-hidden="true" />
                )}{' '}
                {item.timestamp} ({item.shouldInclude ? 'Include' : 'Exclude'})
              </strong>
              <span className="nne-badge nne-badge--neutral">{item.evidenceRef}</span>
            </div>
            <p>{selectPlainOrStandard(item.reason, item.plainReason, isPlainLanguage)}</p>
          </li>
        ))}
      </ul>

      {/* Safety & Privacy Takeaways */}
      <div className="nne-takeaway-box">
        <strong>
          <ShieldCheck size={16} aria-hidden="true" /> Key Responsible Documentation Takeaways:
        </strong>
        <ul>
          {(scenario?.safetyChecklist || []).map((tip, idx) => (
            <li key={idx}>{tip}</li>
          ))}
        </ul>
      </div>

      <div className="nne-stage-actions">
        <button type="button" className="nne-btn nne-btn--secondary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          Practice This Level Again
        </button>
        {allScenarios
          .filter((sc) => sc.id !== scenario.id)
          .map((sc) => (
            <button
              key={sc.id}
              type="button"
              className="nne-btn nne-btn--primary"
              onClick={() => onSwitchScenario(sc.id)}
            >
              Try {sc.levelLabel}
            </button>
          ))}
      </div>
    </section>
  );
}
