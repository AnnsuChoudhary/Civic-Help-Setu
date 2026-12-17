import { ArrowLeft, Award, CheckCircle2, FileCheck2, RotateCcw } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  EDUCATIONAL_DISCLAIMER,
  getNonCompetitiveTier,
  getStageById,
} from '../../services/translationTournamentService.js';

export default function TournamentDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  debriefHeadingRef,
  onBack,
  onRestart,
}) {
  if (!scenario || !session) return null;

  const tier = getNonCompetitiveTier(session.score, session.maxScore);
  const summaryText = isPlainLanguage
    ? scenario.debrief?.plainLanguageSummary || scenario.debrief?.summary
    : scenario.debrief?.summary;
  const packet = session.humanReviewPacket;

  return (
    <section className="tqt-card tqt-debrief" aria-labelledby="tqt-debrief-heading">
      <div className="tqt-debrief-header">
        <span className="tqt-pill tqt-pill--ok">
          <Award size={15} aria-hidden="true" />
          <span>{tier.label} · Untimed Review Complete</span>
        </span>
        <span className="tqt-score-pill">
          Practice Score: <strong>{session.score}</strong> / {session.maxScore} ({tier.pct}%)
        </span>
      </div>

      <h2
        id="tqt-debrief-heading"
        ref={debriefHeadingRef}
        tabIndex={-1}
        className="tqt-stage-title"
      >
        Translation Audit Debrief & Human-Review Summary
      </h2>

      <p className="tqt-stage-prompt">{summaryText}</p>
      <p className="tqt-muted">{tier.feedback}</p>

      <div className="tqt-notice tqt-notice--policy" role="note">
        <strong>Non-Determination Reminder:</strong> {EDUCATIONAL_DISCLAIMER}
      </div>

      {packet && (
        <div className="tqt-subpanel tqt-packet-box">
          <h3 className="tqt-subpanel-title">
            <FileCheck2 size={16} aria-hidden="true" />
            <span>Simulated Human-Review Correction Packet ({packet.packetId})</span>
          </h3>
          <div className="tqt-packet-meta">
            <span>
              <strong>Status:</strong> Local Practice Queue (Not Sent to Live Server)
            </span>
            <span>
              <strong>Jurisdiction:</strong> {packet.jurisdiction}
            </span>
            <span>
              <strong>Source Version:</strong> {packet.sourceVersion} (Effective{' '}
              {packet.effectiveDate})
            </span>
          </div>
          <ul className="tqt-packet-list">
            {(packet.proposedChanges || []).map((chg) => (
              <li key={chg.clauseId} className="tqt-packet-item">
                <div className="tqt-packet-item-top">
                  <strong>{chg.clauseRef}</strong>
                  <span
                    className={`tqt-badge ${
                      chg.isAccurate ? 'tqt-badge--ok' : 'tqt-badge--warn'
                    }`}
                  >
                    {chg.isAccurate ? 'Accurate Replacement' : 'Needs Further Revision'}
                  </span>
                </div>
                <p>
                  <strong>Selected Fix:</strong> {chg.selectedLabel}
                </p>
                {chg.proposedText && <p className="tqt-muted">{chg.proposedText}</p>}
              </li>
            ))}
          </ul>
          {packet.reviewerNote && (
            <p className="tqt-reviewer-note-preview">
              <strong>Sanitized Reviewer Note:</strong> {packet.reviewerNote}
            </p>
          )}
        </div>
      )}

      <div className="tqt-debrief-grid">
        <div className="tqt-subpanel">
          <h3 className="tqt-subpanel-title">Key Meaning-Loss Takeaways</h3>
          <ul className="tqt-bullet-list">
            {(scenario.debrief?.keyTakeaways || []).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="tqt-subpanel">
          <h3 className="tqt-subpanel-title">Human Bilingual Review Protocol</h3>
          <ul className="tqt-bullet-list">
            {(scenario.debrief?.humanReviewProtocol || []).map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="tqt-subpanel">
        <h3 className="tqt-subpanel-title">Your Decision Trace & Cited Evidence</h3>
        <ul className="tqt-trace-list">
          {(session.stageHistory || []).map((stId) => {
            const st = getStageById(scenario, stId);
            const dec = session.decisions?.[stId];
            const opt = st?.options?.find((o) => o.id === dec?.optionId);
            if (!st || !opt) return null;
            return (
              <li key={stId} className="tqt-trace-item">
                <div className="tqt-trace-head">
                  <strong>{isPlainLanguage ? st.plainLanguageTitle || st.title : st.title}</strong>
                  <span
                    className={`tqt-badge ${
                      opt.isRecommended ? 'tqt-badge--ok' : 'tqt-badge--warn'
                    }`}
                  >
                    <CheckCircle2 size={13} aria-hidden="true" />
                    {opt.points} pts
                  </span>
                </div>
                <p>
                  <strong>Decision:</strong>{' '}
                  {isPlainLanguage ? opt.plainLanguageLabel || opt.label : opt.label}
                </p>
                <p>
                  <strong>Explanation:</strong>{' '}
                  {isPlainLanguage ? opt.plainLanguageExplanation || opt.explanation : opt.explanation}
                </p>
                <p className="tqt-citation">
                  <strong>Citation:</strong> {opt.citation}
                </p>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="tqt-stage-actions">
        <button type="button" className="tqt-btn tqt-btn--secondary" onClick={onBack}>
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Back to Last Stage</span>
        </button>

        <div className="tqt-stage-actions-right">
          <button type="button" className="tqt-btn tqt-btn--secondary" onClick={onRestart}>
            <RotateCcw size={15} aria-hidden="true" />
            <span>Restart Scenario</span>
          </button>
          <Link to="/learn/translation-quality-tournament" className="tqt-btn tqt-btn--primary">
            <span>All Tournament Scenarios</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
