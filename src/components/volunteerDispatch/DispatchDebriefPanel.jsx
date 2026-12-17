import { CheckCircle2, ClipboardList, RotateCcw, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

/**
 * Non-competitive debrief and immutable simulation audit trail review.
 */
export default function DispatchDebriefPanel({
  scenario,
  session,
  isPlainLanguage = false,
  onUpdateReflectionNote,
  onRestart,
}) {
  const alloc = session?.allocationEvaluation;
  const breakdown = session?.scoreBreakdown || {};
  const auditTrail = session?.auditTrail || [];
  const debrief = scenario?.debrief || {};

  return (
    <section className="vd-panel" aria-labelledby="vd-debrief-heading">
      <div className="vd-stage-header">
        <span className="vd-chip">
          <CheckCircle2 size={13} aria-hidden="true" />{' '}
          {isPlainLanguage ? 'Practice Complete' : 'Simulation Practice Reflection'}
        </span>
        <h2 id="vd-debrief-heading" className="vd-panel__title" tabIndex={-1}>
          {isPlainLanguage ? 'Your Practice Summary & Audit Log' : 'Dispatch Practice Reflection & Audit Trail'}
        </h2>
        <p className="vd-stage-prompt">
          {isPlainLanguage ? debrief.plainLanguageSummary || debrief.summary : debrief.summary}
        </p>
      </div>

      <div className="vd-non-det-callout" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <div>
          <strong>{isPlainLanguage ? 'Practice Only — Not a Clearance:' : 'Non-Determination Notice:'}</strong>{' '}
          {debrief.nonDeterminationNote ||
            'Practice scores reflect scenario alignment only and are never a legal determination, eligibility decision, or risk assessment.'}
        </div>
      </div>

      <div className="vd-metrics-grid" aria-label="Non-competitive learning metrics">
        <div className="vd-metric-card">
          <div className="vd-metric-card__label">
            {isPlainLanguage ? 'Skill Match' : 'Skill & Language Match'}
          </div>
          <div className="vd-metric-card__val">{alloc?.avgSkillMatch ?? 0}%</div>
        </div>
        <div className="vd-metric-card">
          <div className="vd-metric-card__label">
            {isPlainLanguage ? 'Consent Followed' : 'Consent Compliance'}
          </div>
          <div className="vd-metric-card__val">{alloc?.consentScore ?? 0}%</div>
        </div>
        <div className="vd-metric-card">
          <div className="vd-metric-card__label">
            {isPlainLanguage ? 'Safety Rules' : 'Safeguarding Gates'}
          </div>
          <div className="vd-metric-card__val">{alloc?.safeguardingScore ?? 0}%</div>
        </div>
        <div className="vd-metric-card">
          <div className="vd-metric-card__label">
            {isPlainLanguage ? 'Fair Hours' : 'Workload Fairness'}
          </div>
          <div className="vd-metric-card__val">{alloc?.fairnessScore ?? 0}/100</div>
        </div>
        <div className="vd-metric-card">
          <div className="vd-metric-card__label">
            {isPlainLanguage ? 'Overall Practice' : 'Practice Alignment'}
          </div>
          <div className="vd-metric-card__val">{breakdown.totalScore ?? 0}%</div>
        </div>
      </div>

      <div className="vd-takeaways">
        <h3>{isPlainLanguage ? 'Key Reminders' : 'Evidence-Backed Dispatch Takeaways'}</h3>
        <ul>
          {(isPlainLanguage && debrief.plainLanguageKeyTakeaways?.length
            ? debrief.plainLanguageKeyTakeaways
            : debrief.keyTakeaways || []
          ).map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </div>

      <div className="vd-field">
        <label htmlFor="vd-reflection-note" className="vd-field__label">
          {isPlainLanguage
            ? 'Optional personal study note (do not enter real names, IDs, or phone numbers):'
            : 'Optional coordinator reflection note (synthetic/general notes only — never enter real IDs, OTPs, or personal details):'}
        </label>
        <textarea
          id="vd-reflection-note"
          className="vd-textarea"
          rows={3}
          value={session?.reflectionNote || ''}
          onChange={(e) => onUpdateReflectionNote(e.target.value)}
          placeholder="Example: Double-check morning shift hours before assigning 2h afternoon desks."
        />
      </div>

      <div className="vd-audit-section">
        <h3 className="vd-panel__subtitle">
          <ClipboardList size={16} aria-hidden="true" />{' '}
          {isPlainLanguage ? 'Step-by-Step Audit Log' : 'Immutable Simulation Audit Trail'}
        </h3>
        <div className="vd-table-wrap">
          <table className="vd-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Action</th>
                <th scope="col">Summary</th>
                <th scope="col">Rule / Reference</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {auditTrail.map((entry) => (
                <tr key={entry.seq}>
                  <th scope="row">{entry.seq}</th>
                  <td><code>{entry.action}</code></td>
                  <td>{entry.summary}</td>
                  <td>{entry.ruleRef}</td>
                  <td>
                    <span
                      className={`vd-status-badge ${
                        entry.outcome === 'flagged'
                          ? 'vd-status-badge--warn'
                          : 'vd-status-badge--ok'
                      }`}
                    >
                      {entry.outcome}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="vd-stage-actions">
        <button type="button" className="vd-btn vd-btn--primary" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" />{' '}
          {isPlainLanguage ? 'Try This Scenario Again' : 'Restart Scenario'}
        </button>
        <Link to="/learn/volunteer-dispatch" className="vd-btn vd-btn--secondary">
          {isPlainLanguage ? 'All Practice Scenarios' : 'Back to Scenario Directory'}
        </Link>
      </div>
    </section>
  );
}
