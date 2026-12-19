import { Link } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, RotateCcw } from 'lucide-react';
import {
  EDUCATIONAL_DISCLAIMER,
  evaluateRecordMatches,
  evaluateSchemaMappings,
  getStageById,
} from '../../services/dataInteropQuestService.js';

export default function InteropDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  headingRef,
  onRestart,
}) {
  if (!scenario || !session) return null;

  const matchEval = evaluateRecordMatches(scenario, session.matchSelections || {});
  const schemaEval = evaluateSchemaMappings(scenario, session.schemaSelections || {});
  const debrief = scenario.debrief || {};
  const summaryText = isPlainLanguage
    ? debrief.plainLanguageSummary || debrief.summary
    : debrief.summary;
  const takeaways = isPlainLanguage
    ? debrief.plainLanguageTakeaways || debrief.keyPrinciples || []
    : debrief.keyPrinciples || [];

  const decisionEntries = Object.entries(session.decisions || {});

  return (
    <section className="diq-card diq-debrief" aria-labelledby="diq-debrief-heading">
      <div className="diq-debrief-head">
        <span className="diq-pill diq-pill--ok">
          <Award size={15} aria-hidden="true" />
          <span>Non-Competitive Practice Debrief</span>
        </span>
        <h2 id="diq-debrief-heading" ref={headingRef} tabIndex={-1} className="diq-section-title">
          Interoperability Learning Summary — {session.score} / {session.maxPossibleScore} Practice
          Points
        </h2>
      </div>

      <p className="diq-debrief-summary">{summaryText}</p>

      <div className="diq-notice diq-notice--policy" role="note">
        <strong>Learning Feedback Only:</strong> {EDUCATIONAL_DISCLAIMER}
      </div>

      <div className="diq-debrief-metrics">
        <div className="diq-metric-tile">
          <span className="diq-metric-label">Record Matching</span>
          <strong className="diq-metric-val">
            {matchEval.correctCount}/{matchEval.totalTargets} ({matchEval.earnedPoints}/
            {matchEval.maxPoints} pts)
          </strong>
        </div>
        <div className="diq-metric-tile">
          <span className="diq-metric-label">Schema Mapping</span>
          <strong className="diq-metric-val">
            {schemaEval.correctCount}/{schemaEval.totalMappings} ({schemaEval.earnedPoints}/
            {schemaEval.maxPoints} pts)
          </strong>
        </div>
        <div className="diq-metric-tile">
          <span className="diq-metric-label">Branch Decisions</span>
          <strong className="diq-metric-val">{decisionEntries.length} completed</strong>
        </div>
      </div>

      <div className="diq-debrief-section">
        <h3 className="diq-subsection-title">Evidence &amp; Reasoning Audit Trail</h3>
        <ul className="diq-audit-list">
          {matchEval.items.map((item) => (
            <li key={item.leftId} className="diq-audit-item">
              <div className="diq-audit-top">
                <code>{item.leftId}</code>
                <span className={`diq-badge ${item.isCorrect ? 'diq-badge--ok' : 'diq-badge--warn'}`}>
                  {item.isCorrect ? `+${item.points} pts` : 'Needs review'}
                </span>
              </div>
              <p>{item.explanation}</p>
              <p className="diq-citation">
                <BookOpen size={13} aria-hidden="true" />
                <span>{item.citation}</span>
              </p>
            </li>
          ))}
          {decisionEntries.map(([stageId, dec]) => {
            const st = getStageById(scenario, stageId);
            return (
              <li key={stageId} className="diq-audit-item">
                <div className="diq-audit-top">
                  <strong>{st?.title || stageId}: {dec.outcomeTitle}</strong>
                  <span className={`diq-badge ${dec.isOptimal ? 'diq-badge--ok' : 'diq-badge--warn'}`}>
                    +{dec.points} pts
                  </span>
                </div>
                <p>{dec.explanation}</p>
                <p className="diq-citation">
                  <BookOpen size={13} aria-hidden="true" />
                  <span>{dec.citation}</span>
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      {takeaways.length > 0 && (
        <div className="diq-debrief-section">
          <h3 className="diq-subsection-title">Key Interoperability Takeaways</h3>
          <ul className="diq-takeaway-list">
            {takeaways.map((tip, idx) => (
              <li key={idx}>
                <CheckCircle2 size={15} aria-hidden="true" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="diq-debrief-actions">
        <button type="button" className="diq-btn diq-btn--secondary" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>Replay Scenario</span>
        </button>
        <Link to="/learn/data-interoperability-quest" className="diq-btn diq-btn--primary">
          Back to All Interoperability Levels
        </Link>
      </div>
    </section>
  );
}
