import { BookOpen, CheckCircle2, RotateCcw, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EDUCATIONAL_DISCLAIMER } from '../../services/pollutionEvidenceQuestService.js';

export default function QuestDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  headingRef,
  onRestart,
}) {
  if (!scenario || !session) return null;
  const debrief = scenario.debrief;
  const summary = isPlainLanguage ? debrief.plainLanguageSummary || debrief.summary : debrief.summary;
  const gaps = isPlainLanguage
    ? debrief.plainLanguageKeyGapsFound || debrief.keyGapsFound
    : debrief.keyGapsFound;
  const takeaways = isPlainLanguage
    ? debrief.plainLanguageSafeTakeaways || debrief.safeTakeaways
    : debrief.safeTakeaways;

  const decisionEntries = Object.entries(session.decisions || {});

  return (
    <section className="peq-card peq-debrief" aria-labelledby="peq-debrief-heading">
      <div className="peq-debrief-header">
        <div>
          <span className="peq-pill peq-pill--ok">Untimed Practice Complete · Non-Competitive</span>
          <h2 id="peq-debrief-heading" ref={headingRef} tabIndex={-1} className="peq-section-title">
            Evidence Validation Debrief
          </h2>
        </div>
        <div className="peq-score-badge" aria-label="Practice reasoning reflection score">
          <span>Practice Points</span>
          <strong>
            {session.score} / {session.maxPossibleScore}
          </strong>
        </div>
      </div>

      <p className="peq-debrief-summary">{summary}</p>

      <div className="peq-policy-banner" role="note">
        <ShieldCheck size={18} aria-hidden="true" />
        <span>{EDUCATIONAL_DISCLAIMER}</span>
      </div>

      <div className="peq-debrief-grid">
        <div className="peq-debrief-box">
          <h3>Key Evidence & Method Gaps Identified</h3>
          <ul>
            {gaps.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="peq-debrief-box">
          <h3>Pre-Report Validation Checklist</h3>
          <ul>
            {debrief.responsibleReportChecklist.map((item) => (
              <li key={item}>
                <CheckCircle2 size={14} aria-hidden="true" className="peq-inline-icon" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {decisionEntries.length > 0 && (
        <div className="peq-debrief-box">
          <h3>Your Stage Decisions & Rule Citations</h3>
          <ul className="peq-citation-review">
            {decisionEntries.map(([stId, dec]) => (
              <li key={stId}>
                <strong>{dec.outcomeTitle}</strong> ({dec.points} pts) — {dec.explanation}{' '}
                <span className="peq-citation-tag">
                  <BookOpen size={13} aria-hidden="true" className="peq-inline-icon" />
                  {dec.citation}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="peq-debrief-box">
        <h3>Safe Takeaways</h3>
        <ul>
          {takeaways.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="peq-debrief-actions">
        <button type="button" className="peq-btn peq-btn--secondary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Restart This Quest</span>
        </button>
        <Link to="/learn/pollution-evidence-quest" className="peq-btn peq-btn--primary">
          <span>All Pollution Evidence Quests</span>
        </Link>
      </div>
    </section>
  );
}
