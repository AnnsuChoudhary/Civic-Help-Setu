import { Award, CheckCircle2, RotateCcw, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  EDUCATIONAL_DISCLAIMER,
  getStageById,
} from '../../services/publicAssetMysteryService.js';

export default function MysteryDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  headingRef = null,
  onRestart,
  onBackToLastStage,
}) {
  if (!scenario) return null;

  const debrief = scenario.debrief || {};
  const summaryText = isPlainLanguage
    ? debrief.plainLanguageSummary || debrief.summary
    : debrief.summary;
  const conflicts =
    isPlainLanguage && Array.isArray(debrief.plainLanguageConflictsReconciled)
      ? debrief.plainLanguageConflictsReconciled
      : debrief.conflictsReconciled || [];
  const takeaways =
    isPlainLanguage && Array.isArray(debrief.plainLanguageSafeTakeaways)
      ? debrief.plainLanguageSafeTakeaways
      : debrief.safeTakeaways || [];

  const decisionEntries = Object.entries(session.decisions || {});

  return (
    <section className="pam-card pam-debrief" aria-labelledby="pam-debrief-heading">
      <div className="pam-debrief-head">
        <span className="pam-pill">
          <Award size={15} aria-hidden="true" />
          <span>Untimed Practice Complete · Non-Competitive Reflection</span>
        </span>
        <span className="pam-score-badge" role="status">
          Practice Points: {session.score} / {session.maxPossibleScore}
        </span>
      </div>

      <h2 id="pam-debrief-heading" ref={headingRef} tabIndex={-1} className="pam-stage-title">
        {isPlainLanguage
          ? 'Case Summary & Responsible Next Steps'
          : 'Reconciliation Debrief, Uncertainty & Responsible Referral'}
      </h2>

      <p className="pam-debrief-summary">{summaryText}</p>

      <div className="pam-notice pam-notice--policy" role="note">
        <Shield size={17} aria-hidden="true" />
        <span>
          <strong>Important Non-Determination Policy:</strong> {EDUCATIONAL_DISCLAIMER}
        </span>
      </div>

      <div className="pam-debrief-grid">
        <div className="pam-subcard">
          <h3>Record Conflicts & Provenance Gaps Identified</h3>
          <ul className="pam-bullet-list">
            {conflicts.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="pam-subcard">
          <h3>Responsible Referral Packet Checklist</h3>
          <ul className="pam-bullet-list">
            {(debrief.responsibleReferralChecklist || []).map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="pam-subcard">
        <h3>Key Civic Record-Linkage Takeaways</h3>
        <ul className="pam-bullet-list">
          {takeaways.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>

      {decisionEntries.length > 0 && (
        <div className="pam-subcard">
          <h3>Your Cited Decision Trail</h3>
          <ul className="pam-trace-list">
            {decisionEntries.map(([stageId, dec]) => {
              const st = getStageById(scenario, stageId);
              const opt = st?.options?.find((o) => o.id === dec.optionId);
              if (!st || !opt) return null;
              return (
                <li key={stageId} className="pam-trace-item">
                  <div className="pam-trace-top">
                    <strong>
                      <CheckCircle2 size={14} aria-hidden="true" />{' '}
                      {isPlainLanguage ? st.plainLanguageTitle || st.title : st.title}
                    </strong>
                    <span>+{opt.points} pts</span>
                  </div>
                  <p>{opt.outcomeTitle}</p>
                  <small className="pam-citation">Citation: {opt.citation}</small>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {session.fieldNote && (
        <div className="pam-subcard">
          <h3>Your Practice Scratchpad Note</h3>
          <p>{session.fieldNote}</p>
        </div>
      )}

      <div className="pam-stage-actions">
        <button type="button" className="pam-btn pam-btn--secondary" onClick={onBackToLastStage}>
          Review Previous Stage
        </button>
        <button type="button" className="pam-btn pam-btn--secondary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Restart Mystery</span>
        </button>
        <Link to="/learn/public-asset-mystery" className="pam-btn pam-btn--primary">
          Browse All Public Asset Mysteries
        </Link>
      </div>
    </section>
  );
}
