import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, RotateCcw, ShieldAlert } from 'lucide-react';
import {
  NON_DETERMINATION_NOTICE,
  PLAIN_NON_DETERMINATION_NOTICE,
  computeProgressMetrics,
} from '../../services/schemeChangeImpactService';

export default function SimulationDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onSaveNote,
  onRestart,
}) {
  const [noteInput, setNoteInput] = useState(session?.reflectionNote || '');
  const [noteStatus, setNoteStatus] = useState('');
  const [noteError, setNoteError] = useState('');

  if (!scenario || !session) return null;

  const metrics = computeProgressMetrics(scenario, session);
  const decisions = Object.values(session.decisions || {});
  const sourceById = new Map((scenario.sources || []).map((s) => [s.id, s]));

  const handleNoteSubmit = (e) => {
    e.preventDefault();
    const res = onSaveNote(noteInput);
    if (res?.ok) {
      setNoteError('');
      setNoteStatus('Reflection note updated for this practice session.');
    } else {
      setNoteStatus('');
      setNoteError(res?.error || 'Could not save reflection note.');
    }
  };

  return (
    <section className="sci-card sci-debrief-panel" aria-labelledby="sci-stage-heading">
      <div className="sci-debrief-header">
        <div className="sci-debrief-badge">
          <Award size={20} aria-hidden="true" />
          <span>{metrics.learningBand}</span>
        </div>
        <h2 id="sci-stage-heading" tabIndex={-1} className="sci-stage-title">
          {isPlainLanguage
            ? 'Practice Complete — Review What Changed & Why'
            : 'Untimed Practice Debrief & Rule Citation Log'}
        </h2>
        <p className="sci-muted-sm">
          Practice Alignment Score: <strong>{metrics.currentScore}</strong> / {metrics.maxScore} (
          {metrics.percentComplete}% completed · untimed &amp; non-competitive)
        </p>
      </div>

      <div className="sci-alert sci-alert-warning" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>Non-Determination Policy:</strong>{' '}
          {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
        </div>
      </div>

      <div className="sci-debrief-trail">
        <h3 className="sci-subheading">
          <BookOpen size={16} aria-hidden="true" /> Your Decisions &amp; Supporting Rule Sources
        </h3>
        <ul className="sci-trail-list">
          {decisions.map((dec) => (
            <li key={dec.stageId} className="sci-trail-item">
              <div className="sci-trail-top">
                <strong>{dec.stageTitle}</strong>
                <span className="sci-score-chip">+{dec.scoreDelta} pts</span>
              </div>
              <p className="sci-trail-choice">
                Choice: {isPlainLanguage ? dec.plainOptionLabel || dec.optionLabel : dec.optionLabel}
              </p>
              <p className="sci-muted-sm">
                {isPlainLanguage ? dec.plainExplanation || dec.explanation : dec.explanation}
              </p>
              {dec.sourceIds?.length > 0 && (
                <p className="sci-cite-line">
                  Sources:{' '}
                  {dec.sourceIds
                    .map((sid) => {
                      const s = sourceById.get(sid);
                      return s
                        ? `${s.referenceCode || s.id} (${s.sourceVersion}, Eff. ${s.effectiveDate})`
                        : sid;
                    })
                    .join(' · ')}
                </p>
              )}
            </li>
          ))}
          {session.impactSubmitted && (
            <li className="sci-trail-item">
              <div className="sci-trail-top">
                <strong>Household Case Impact Mapping</strong>
                <span className="sci-score-chip">+{session.impactScore || 0} pts</span>
              </div>
              <p className="sci-muted-sm">
                Evaluated synthetic household cases across eligibility, documents, deadlines, and pending queues.
              </p>
            </li>
          )}
        </ul>
      </div>

      <form className="sci-reflection-form" onSubmit={handleNoteSubmit}>
        <label htmlFor="sci-reflection-note" className="sci-label">
          Optional Practice Takeaway Note (Do not enter personal IDs, OTPs, or bank details)
        </label>
        <textarea
          id="sci-reflection-note"
          className="sci-textarea"
          rows={3}
          maxLength={500}
          value={noteInput}
          onChange={(e) => setNoteInput(e.target.value)}
          placeholder="Example: Always check pre-effective-date pending queue protections before advising re-application."
        />
        <div className="sci-stage-actions">
          <button type="submit" className="sci-btn-secondary">
            Save Reflection Note
          </button>
          <button type="button" className="sci-btn-primary" onClick={onRestart}>
            <RotateCcw size={16} aria-hidden="true" /> Restart Scenario
          </button>
          <Link to="/learn/scheme-change-impact-simulator" className="sci-btn-secondary">
            Explore Other Amendments
          </Link>
        </div>
        {noteError && (
          <p className="sci-error-text" role="alert">
            {noteError}
          </p>
        )}
        {noteStatus && (
          <p className="sci-status-note" role="status" aria-live="polite">
            {noteStatus}
          </p>
        )}
      </form>
    </section>
  );
}
