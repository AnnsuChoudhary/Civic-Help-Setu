import { Link } from 'react-router-dom';
import { Award, RotateCcw, ShieldCheck } from 'lucide-react';
import {
  computeOutcomeScore,
  EDUCATIONAL_DISCLAIMER,
} from '../../services/heatEquityDetectiveService';

export default function HeatEquityDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  headingRef,
  onRestart,
}) {
  const outcome = computeOutcomeScore(session, scenario);
  const decisions = Object.values(session?.decisions || {});
  const missingBullets =
    isPlainLanguage && scenario.debrief?.plainLanguageWhoWasMissing
      ? scenario.debrief.plainLanguageWhoWasMissing
      : scenario.debrief?.whoWasMissing || [];

  return (
    <section
      className="he-card he-debrief-card"
      aria-labelledby="debrief-heading"
    >
      <div className="he-debrief-card__head">
        <span className="he-badge-subtle">
          <Award size={14} aria-hidden="true" />
          {isPlainLanguage ? outcome.plainLanguageBand : outcome.masteryBand}
        </span>
        <h2 id="debrief-heading" ref={headingRef} tabIndex={-1} className="he-stage-title">
          {isPlainLanguage ? 'Investigation Complete: Case Summary' : 'Spatial Heat Equity Debrief'}
        </h2>
        <p>
          {isPlainLanguage ? scenario.debrief?.plainLanguageSummary : scenario.debrief?.summary}
        </p>
      </div>

      {/* Non-Competitive Scores */}
      <div className="he-aggregate-strip" aria-label="Practice audit summary metrics">
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">Equity & Detection</span>
          <strong className="he-aggregate-stat__value">{outcome.equityScore} pts</strong>
          <span className="he-aggregate-stat__sub">Untimed practice points</span>
        </div>
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">Privacy Safeguards</span>
          <strong className="he-aggregate-stat__value">{outcome.privacyScore} pts</strong>
          <span className="he-aggregate-stat__sub">Zero-ID / k-anon checks</span>
        </div>
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">Missing Residents Reached</span>
          <strong className="he-aggregate-stat__value">{outcome.outreachCoveragePct}%</strong>
          <span className="he-aggregate-stat__sub">
            ~{outcome.coveredMissingResidents.toLocaleString()} synthetic residents
          </span>
        </div>
      </div>

      <div className="he-debrief-columns">
        <div>
          <h3>{isPlainLanguage ? 'Who Was Missing From the Map' : 'Residents Masked by Aggregation'}</h3>
          <ul className="he-bullet-list">
            {missingBullets.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>{isPlainLanguage ? 'Safe Outreach Steps' : 'Privacy-Safe Outreach Takeaways'}</h3>
          <ul className="he-bullet-list">
            {(scenario.debrief?.safeOutreachTakeaways || []).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      {/* Decision & Citation Trail */}
      <div>
        <h3>{isPlainLanguage ? 'Your Decisions & Evidence' : 'Decision Trace & Cited Rules'}</h3>
        <ul className="he-trace-list">
          {decisions.map((dec) => (
            <li key={dec.stageId} className="he-trace-item">
              <strong>
                {isPlainLanguage ? dec.plainLanguageOutcomeTitle : dec.outcomeTitle}
              </strong>
              <p>{isPlainLanguage ? dec.plainLanguageExplanation : dec.explanation}</p>
              <span className="he-evidence-citation">Source: {dec.evidenceCitation}</span>
            </li>
          ))}
        </ul>
      </div>

      {session?.investigatorNote && (
        <div className="he-inspector-box">
          <strong>Saved Investigator Note:</strong>
          <p>{session.investigatorNote}</p>
        </div>
      )}

      <div className="he-alert he-alert--info">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>{EDUCATIONAL_DISCLAIMER}</span>
      </div>

      <div className="he-stage-actions">
        <button type="button" className="he-btn he-btn--secondary" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>{isPlainLanguage ? 'Play This Case Again' : 'Restart Investigation'}</span>
        </button>
        <Link to="/learn/heat-equity-detective" className="he-btn he-btn--primary">
          <span>{isPlainLanguage ? 'Try Another Ward Case' : 'All Heat Equity Cases'}</span>
        </Link>
      </div>
    </section>
  );
}
