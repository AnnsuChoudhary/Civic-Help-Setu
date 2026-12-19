import { AlertTriangle, CheckCircle2, RotateCcw, Shield } from 'lucide-react';
import {
  CONTINUITY_PILLARS,
  NON_DETERMINATION_NOTICE,
  PILLAR_LABELS,
  PLAIN_NON_DETERMINATION_NOTICE,
  PRIVACY_GUARD_NOTICE,
} from '../../services/dischargeContinuitySimulatorService';

export default function ContinuityDebriefPanel({
  stage,
  scenario,
  session,
  metrics,
  isPlainLanguage = false,
  onChangeReflection,
  onRestart,
}) {
  if (!scenario || !metrics) return null;
  const sourceById = Object.fromEntries((scenario?.sources || []).map((s) => [s.id, s]));

  return (
    <section className="dcs-card" aria-labelledby="dcs-stage3-heading">
      <div className="dcs-stage-header">
        <h2 id="dcs-stage3-heading" className="dcs-section-title">
          {isPlainLanguage && stage?.plainTitle ? stage.plainTitle : stage?.title || 'Stage 3: Continuity Action Plan'}
        </h2>
        <button type="button" className="btn btn-secondary dcs-btn-compact" onClick={onRestart}>
          <RotateCcw size={15} aria-hidden="true" /> Restart Scenario
        </button>
      </div>

      <p className="dcs-stage-prompt">
        {isPlainLanguage && stage?.plainPrompt ? stage.plainPrompt : stage?.prompt}
      </p>

      <div className="dcs-alert dcs-alert--warning" role="note">
        <Shield size={18} aria-hidden="true" />
        <div>
          <strong>Non-Determination Policy:</strong>{' '}
          {isPlainLanguage ? PLAIN_NON_DETERMINATION_NOTICE : NON_DETERMINATION_NOTICE}
        </div>
      </div>

      <div className="dcs-pillars-grid" aria-label="Civic continuity readiness indicators">
        {CONTINUITY_PILLARS.map((pillar) => {
          const val = metrics.pillarReadiness[pillar];
          const label = isPlainLanguage
            ? PILLAR_LABELS[pillar].plainLabel
            : PILLAR_LABELS[pillar].label;
          return (
            <div key={pillar} className="dcs-pillar-card">
              <div className="dcs-pillar-top">
                <span>{label}</span>
                <strong>{val}%</strong>
              </div>
              <div
                className="dcs-meter"
                role="progressbar"
                aria-label={`${label} practice indicator`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={val}
              >
                <div className="dcs-meter-fill" style={{ width: `${val}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <p className="dcs-noncomp-summary">
        Practice Summary: <strong>{metrics.readinessBand}</strong> ({metrics.overallReadiness}%
        overall civic alignment · {metrics.hintsUsedCount} hints viewed · {metrics.citationsCount}{' '}
        rules cited · Untimed & non-competitive).
      </p>

      {session.branchHistory?.length > 0 && (
        <div className="dcs-history-block">
          <h3 className="dcs-subsection-title">Outcome Explanations & Rule Citations</h3>
          <ol className="dcs-history-list">
            {session.branchHistory.map((entry, idx) => (
              <li key={`${entry.nodeId}-${idx}`} className={`dcs-history-item dcs-tone--${entry.outcomeTone}`}>
                <p className="dcs-history-title">
                  <strong>{isPlainLanguage ? entry.plainNodeTitle : entry.nodeTitle}:</strong>{' '}
                  {entry.outcomeTitle}
                </p>
                <p className="dcs-history-explain">
                  {isPlainLanguage ? entry.plainOutcomeExplanation : entry.outcomeExplanation}
                </p>
                <p className="dcs-citation-line">
                  <strong>Supporting Rule / Evidence:</strong> {entry.evidenceRule}{' '}
                  {entry.sourceIds?.length > 0 && (
                    <span>
                      — {entry.sourceIds.map((id) => sourceById[id]?.title || id).join('; ')}
                    </span>
                  )}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}

      {Array.isArray(stage?.checklistReminders) && stage.checklistReminders.length > 0 && (
        <div className="dcs-checklist-block">
          <h3 className="dcs-subsection-title">Civic Discharge Handoff Checklist</h3>
          <ul className="dcs-reminder-list">
            {stage.checklistReminders.map((line) => (
              <li key={line}>
                <CheckCircle2 size={16} aria-hidden="true" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="dcs-reflection-block">
        <label htmlFor="dcs-reflection-input" className="dcs-audit-label">
          Optional Anonymized Practice Note (Saved locally only if consent is enabled)
        </label>
        <p className="dcs-muted-note">{PRIVACY_GUARD_NOTICE}</p>
        <textarea
          id="dcs-reflection-input"
          className="dcs-textarea"
          rows={3}
          maxLength={500}
          placeholder="Example: Check Ward B interim slip before boarding Gate 2 ramp transport."
          value={session.reflectionNote || ''}
          onChange={(e) => onChangeReflection(e.target.value)}
        />
        {session.reflectionError && (
          <div className="dcs-alert dcs-alert--danger" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{session.reflectionError}</span>
          </div>
        )}
      </div>
    </section>
  );
}
