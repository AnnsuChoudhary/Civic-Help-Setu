import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, CheckCircle2, ClipboardCheck, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  buildPracticeSummaryText,
  computeMasterySummary,
  EDUCATIONAL_DISCLAIMER,
} from '../../services/civicRightsEscapeService';

export default function EscapeDebriefPanel({
  scenario,
  stage,
  sessionState,
  isPlainLanguage = false,
  headingRef,
  onRestart,
  onUpdateReflectionNote,
}) {
  const [noteInput, setNoteInput] = useState(sessionState?.reflectionNote || '');
  const [noteError, setNoteError] = useState(null);
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => {
    if (headingRef?.current) {
      headingRef.current.focus();
    }
  }, [headingRef]);

  const summary = computeMasterySummary(scenario, sessionState);
  const refMap = Object.fromEntries((scenario?.references || []).map((r) => [r.id, r]));

  const handleSaveNote = (e) => {
    e.preventDefault();
    const res = onUpdateReflectionNote?.(noteInput);
    if (res && !res.accepted) {
      setNoteError(res.blockedReason);
      return;
    }
    setNoteError(null);
  };

  const handleCopySummary = async () => {
    const text = buildPracticeSummaryText(scenario, sessionState);
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyStatus('Plain-text practice summary copied to clipboard.');
      } else {
        setCopyStatus('Practice summary ready below (clipboard API unavailable in this browser).');
      }
    } catch {
      setCopyStatus('Could not access clipboard; you can still review the trail below.');
    }
  };

  return (
    <section className="ecr-card ecr-debrief-card" aria-labelledby="ecr-debrief-heading">
      <div className="ecr-card-badges">
        <span className="ecr-pill ecr-pill-ok">
          <Award size={14} aria-hidden="true" />
          <span>{isPlainLanguage ? 'Room Finished' : 'Escape Room Completed'}</span>
        </span>
        <span className="ecr-pill ecr-pill-neutral">
          {isPlainLanguage ? 'Untimed practice' : 'Non-competitive practice'}
        </span>
      </div>

      <h2 id="ecr-debrief-heading" ref={headingRef} tabIndex={-1} className="ecr-h2 ecr-focus-heading">
        {isPlainLanguage ? stage?.plainLanguageTitle : stage?.title}
      </h2>
      <p className="ecr-stage-prompt">
        {isPlainLanguage ? stage?.plainLanguagePrompt : stage?.prompt}
      </p>

      <div className="ecr-disclaimer-box" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>{isPlainLanguage ? 'Important:' : 'Not a Legal Determination:'}</strong>{' '}
          {EDUCATIONAL_DISCLAIMER}
        </div>
      </div>

      <div className="ecr-summary-grid" aria-label="Practice reflection metrics">
        <div className="ecr-stat-box">
          <span className="ecr-stat-label">
            {isPlainLanguage ? 'First-Try Doors' : 'First-Pass Accuracy'}
          </span>
          <strong className="ecr-stat-value">
            {summary.firstTryOptimalCount}/{summary.mainDoorsTotal} ({summary.accuracyPercent}%)
          </strong>
        </div>
        <div className="ecr-stat-box">
          <span className="ecr-stat-label">
            {isPlainLanguage ? 'Detours Learned' : 'Detour Branches Explored'}
          </span>
          <strong className="ecr-stat-value">{summary.detoursVisited}</strong>
        </div>
        <div className="ecr-stat-box">
          <span className="ecr-stat-label">
            {isPlainLanguage ? 'Clues Checked' : 'Clues Inspected'}
          </span>
          <strong className="ecr-stat-value">
            {summary.cluesInspectedCount}/{summary.cluesTotal}
          </strong>
        </div>
        <div className="ecr-stat-box">
          <span className="ecr-stat-label">
            {isPlainLanguage ? 'Hints Used' : 'Tiered Hints Revealed'}
          </span>
          <strong className="ecr-stat-value">{summary.hintsRevealedCount}</strong>
        </div>
      </div>

      <p className="ecr-reflection-banner">
        <CheckCircle2 size={16} aria-hidden="true" />
        <span>
          {isPlainLanguage ? summary.plainLanguageReflectionLabel : summary.reflectionLabel}
        </span>
      </p>

      <div className="ecr-trail-section">
        <h3 className="ecr-h3">
          {isPlainLanguage ? 'Your Step-by-Step Trail' : 'Decision & Citation Trail'}
        </h3>
        <ol className="ecr-trail-list">
          {(sessionState?.decisionHistory || []).map((item, idx) => (
            <li key={`${item.stageId}-${idx}`} className="ecr-trail-item">
              <div className="ecr-trail-head">
                <strong>{item.stageTitle}</strong>
                <span className={`ecr-pill ${item.isOptimal ? 'ecr-pill-ok' : 'ecr-pill-warn'}`}>
                  {item.isOptimal ? 'Optimal' : 'Detour Explored'}
                </span>
              </div>
              <p>{item.optionLabel}</p>
              <p className="ecr-muted">
                {isPlainLanguage ? item.plainLanguageExplanation : item.explanation}
              </p>
              {item.citationIds?.length > 0 && (
                <p className="ecr-muted">
                  <strong>{isPlainLanguage ? 'Rule source:' : 'Cited:'}</strong>{' '}
                  {item.citationIds.map((cid) => refMap[cid]?.title || cid).join('; ')}
                </p>
              )}
            </li>
          ))}
        </ol>
      </div>

      <form className="ecr-note-form" onSubmit={handleSaveNote}>
        <label htmlFor="ecr-reflection-note" className="ecr-h4">
          {isPlainLanguage
            ? 'Optional Study Note (Never enter real ID, phone, or bank numbers)'
            : 'Optional Personal Takeaway Note (Synthetic practice only — never enter real IDs, OTPs, or financial details)'}
        </label>
        <textarea
          id="ecr-reflection-note"
          rows={3}
          maxLength={400}
          value={noteInput}
          onChange={(e) => {
            setNoteInput(e.target.value);
            if (noteError) setNoteError(null);
          }}
          placeholder={
            isPlainLanguage
              ? 'Write a short reminder of which office to contact...'
              : 'Example: Remember Section 10 severability unlocks public work orders while redacting worker bank data.'
          }
        />
        {noteError && (
          <p className="ecr-error-text" role="alert">
            {noteError}
          </p>
        )}
        <div className="ecr-stage-actions">
          <button type="submit" className="btn btn-secondary">
            {isPlainLanguage ? 'Save Study Note' : 'Save Reflection Note'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleCopySummary}>
            <ClipboardCheck size={16} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Copy Summary' : 'Copy Plain-Text Summary'}</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={onRestart}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Play Room Again' : 'Restart Escape Room'}</span>
          </button>
          <Link to="/learn/civic-rights-escape-room" className="btn btn-secondary">
            {isPlainLanguage ? 'All Escape Rooms' : 'All Rooms'}
          </Link>
        </div>
        {copyStatus && (
          <p className="ecr-muted" role="status" aria-live="polite">
            {copyStatus}
          </p>
        )}
      </form>
    </section>
  );
}
