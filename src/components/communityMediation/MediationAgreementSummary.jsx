import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  Check,
  Copy,
  FileText,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  buildNonBindingAgreementSummary,
  buildPlainTextAgreementSummary,
  computeMediationFeedback,
  EDUCATIONAL_DISCLAIMER,
  NON_INFERENCE_NOTICE,
} from '../../services/communityMediationService';

export default function MediationAgreementSummary({
  scenario,
  stage,
  sessionState,
  isPlainLanguage = false,
  headingRef,
  onToggleClause,
  onUpdateNote,
  onRestart,
}) {
  const [noteInput, setNoteInput] = useState(sessionState?.agreementNote || '');
  const [noteError, setNoteError] = useState('');
  const [noteSavedMsg, setNoteSavedMsg] = useState('');
  const [copied, setCopied] = useState(false);

  const [prevNote, setPrevNote] = useState(sessionState?.agreementNote || '');
  if ((sessionState?.agreementNote || '') !== prevNote) {
    setPrevNote(sessionState?.agreementNote || '');
    setNoteInput(sessionState?.agreementNote || '');
  }

  if (!scenario || !sessionState) return null;

  const feedback = computeMediationFeedback(scenario, sessionState);
  const summary = buildNonBindingAgreementSummary(scenario, sessionState);
  const candidateClauses = scenario.agreementTemplate?.candidateClauses || [];
  const selectedIds = new Set(sessionState.selectedClauseIds || []);

  const handleSaveNote = () => {
    const res = onUpdateNote(noteInput);
    if (!res.accepted) {
      setNoteError(res.blockedReason || 'Note blocked by privacy guard.');
      setNoteSavedMsg('');
    } else {
      setNoteError('');
      setNoteSavedMsg(
        isPlainLanguage ? 'Saved safely for this practice.' : 'Local facilitator note saved.'
      );
    }
  };

  const handleCopy = async () => {
    const text = buildPlainTextAgreementSummary(scenario, sessionState);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="cma-card cma-summary-card" aria-labelledby="cma-summary-heading">
      <div className="cma-card-badges">
        <span className="cma-pill cma-pill-ok">
          <Award size={14} aria-hidden="true" />
          <span>{isPlainLanguage ? 'Practice Complete' : 'Mediation Exercise Completed'}</span>
        </span>
        <span className="cma-pill cma-pill-warn">
          {isPlainLanguage ? 'NON-BINDING PLAN' : 'NON-BINDING LOCAL SUMMARY'}
        </span>
        <span className="cma-pill cma-pill-neutral">Untimed · Non-Competitive</span>
      </div>

      <h2
        id="cma-summary-heading"
        ref={headingRef}
        tabIndex={-1}
        className="cma-h2 cma-focus-heading"
      >
        {isPlainLanguage ? summary.plainLanguageTitle : summary.title}
      </h2>

      {stage && (
        <p className="cma-muted">
          {isPlainLanguage ? stage.plainLanguagePrompt : stage.prompt}
        </p>
      )}

      <div className="cma-alert-banner is-warning" role="note">
        <AlertTriangle size={18} aria-hidden="true" />
        <div>
          <strong>
            {isPlainLanguage ? 'Important Non-Binding Rule:' : 'Non-Binding Status & Boundary:'}
          </strong>{' '}
          {isPlainLanguage ? summary.plainLanguageNonBindingNotice : summary.nonBindingNotice}{' '}
          {EDUCATIONAL_DISCLAIMER}
        </div>
      </div>

      <div className="cma-feedback-band">
        <div className="cma-band-head">
          <div>
            <h3 className="cma-h3">
              <ShieldCheck size={17} aria-hidden="true" />
              <span>{isPlainLanguage ? feedback.plainLanguageBandLabel : feedback.bandLabel}</span>
            </h3>
            <p className="cma-muted">{feedback.bandGuidance}</p>
            <p className="cma-muted">
              <strong>{isPlainLanguage ? 'Score rule:' : 'Non-Inference Guarantee:'}</strong>{' '}
              {NON_INFERENCE_NOTICE}
            </p>
          </div>
          <div className="cma-score-pill">
            <strong>
              {feedback.totalScore}/{feedback.maxScore}
            </strong>
            <span>{feedback.scorePercent}% process</span>
          </div>
        </div>

        <div className="cma-dimensions-grid">
          {feedback.dimensionBreakdown.map((dim) => (
            <div key={dim.id} className="cma-dimension-card">
              <div className="cma-dim-top">
                <strong>{isPlainLanguage ? dim.plainLanguageLabel : dim.label}</strong>
                <span>
                  {dim.score}/{dim.maxPoints}
                </span>
              </div>
              <div className="cma-progress-wrap" aria-hidden="true">
                <div className="cma-progress-fill" style={{ width: `${dim.percent}%` }} />
              </div>
              <p className="cma-muted">{dim.description}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="cma-clauses-section">
        <h3 className="cma-h3">
          <FileText size={17} aria-hidden="true" />
          <span>
            {isPlainLanguage
              ? 'Build Your Non-Binding Action Plan'
              : 'Documented Non-Binding Local Agreement Clauses'}
          </span>
        </h3>
        <p className="cma-muted">
          {isPlainLanguage
            ? 'Check only fair, voluntary steps. Watch out for illegal fines or bans!'
            : 'Toggle candidate clauses to test balanced voluntary commitments vs. improper coercive terms.'}
        </p>

        {summary.hasUnbalancedClauses && (
          <div className="cma-alert-banner is-danger" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>
              <strong>
                {isPlainLanguage ? 'Unfair / Improper Item Selected:' : 'Safeguard Warning:'}
              </strong>{' '}
              {summary.flaggedUnbalancedClauses
                .map((c) => (isPlainLanguage ? c.plainLanguageRationale : c.rationale))
                .join(' ')}
            </div>
          </div>
        )}

        <ul className="cma-check-list">
          {candidateClauses.map((clause) => {
            const checked = selectedIds.has(clause.id);
            return (
              <li
                key={clause.id}
                className={`cma-check-item ${!clause.isBalanced && checked ? 'is-flagged' : ''}`}
              >
                <label className="cma-check-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleClause(clause.id)}
                  />
                  <span>
                    <strong>{isPlainLanguage ? clause.plainLanguageText : clause.text}</strong>
                    <span className="cma-check-sub">
                      Owner: {clause.ownerRole} · When: {clause.timelineLabel} ·{' '}
                      {isPlainLanguage ? clause.plainLanguageRationale : clause.rationale}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="cma-referral-box">
        <h3 className="cma-h3">
          {isPlainLanguage
            ? `Review in ${summary.reviewWindowDays} Days & Official Help Links`
            : `Review Window (${summary.reviewWindowDays} Days) & Statutory Referral Paths`}
        </h3>
        <ul>
          {summary.escalationChannels.map((ch) => (
            <li key={ch}>{ch}</li>
          ))}
        </ul>
      </div>

      <div className="cma-trail-section">
        <h3 className="cma-h3">
          {isPlainLanguage ? 'Why Each Choice Was Scored' : 'Decision Reasoning & Evidence Trail'}
        </h3>
        <ol className="cma-trail-list">
          {feedback.scoredDecisions.map((item, idx) => (
            <li key={`${item.stageId}-${idx}`} className="cma-trail-item">
              <div className="cma-trail-top">
                <strong>
                  {isPlainLanguage ? item.plainLanguageStageTitle : item.stageTitle}
                </strong>
                <span className={`cma-pill ${item.isRecommended ? 'cma-pill-ok' : 'cma-pill-warn'}`}>
                  +{item.pointsAwarded} pts · {item.isRecommended ? 'Balanced' : 'Detour'}
                </span>
              </div>
              <p className="cma-muted">
                <strong>Choice:</strong>{' '}
                {isPlainLanguage ? item.plainLanguageOptionLabel : item.optionLabel}
              </p>
              <p>
                <strong>{isPlainLanguage ? 'Why:' : 'Reasoning:'}</strong>{' '}
                {isPlainLanguage ? item.plainLanguageReasoning : item.reasoning}
              </p>
              <p className="cma-muted">
                <strong>Evidence:</strong>{' '}
                {(isPlainLanguage ? item.plainLanguageEvidencePoints : item.evidencePoints).join(' • ')}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div className="cma-note-section">
        <label htmlFor="cma-agreement-note" className="cma-h4">
          {isPlainLanguage
            ? 'Optional Practice Note (Never enter Aadhaar, bank details, OTPs, or passwords)'
            : 'Optional Facilitator Reflection Note (Fictional / Non-PII Only)'}
        </label>
        <textarea
          id="cma-agreement-note"
          className="cma-textarea"
          rows={3}
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Example: Remember to verify water pressure timings before locking any schedule..."
        />
        {noteError && (
          <p className="cma-error-text" role="alert">
            {noteError}
          </p>
        )}
        {noteSavedMsg && (
          <p className="cma-status-msg" role="status" aria-live="polite">
            {noteSavedMsg}
          </p>
        )}
        <div className="cma-stage-actions">
          <button type="button" className="btn btn-secondary" onClick={handleSaveNote}>
            <span>{isPlainLanguage ? 'Save Practice Note' : 'Save Reflection Note'}</span>
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleCopy}>
            {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            <span>{copied ? 'Summary Copied' : 'Copy Non-Binding Summary'}</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={onRestart}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Practice Again' : 'Restart Exercise'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
