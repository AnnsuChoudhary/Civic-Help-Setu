import { AlertTriangle, CheckCircle2, Clock, IndianRupee, Route, ShieldAlert } from 'lucide-react';
import { selectPlainOrStandard } from '../../services/transitDisruptionGameService.js';

export default function TransitReroutePlannerStage({
  scenario,
  selectedRouteId = '',
  selectedBackupId = '',
  onSelectRoute,
  onSelectBackup,
  evaluation,
  isPlainLanguage = false,
  onBack,
  onContinue,
}) {
  const baseline = scenario?.baselineJourney || {};
  const routeOptions = scenario?.routeOptions || [];
  const backups = scenario?.backupContingencies || [];
  const impact = evaluation?.impact;
  const ready = Boolean(selectedRouteId && selectedBackupId);

  return (
    <section className="tdg-card" aria-labelledby="tdg-reroute-heading">
      <h2 id="tdg-reroute-heading" className="tdg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 2: Pick an Accessible Route & Protect Fares'
          : 'Stage 2: Accessible Reroute, Fare Impact & Connection Buffer Planner'}
      </h2>
      <p className="tdg-muted">
        {isPlainLanguage
          ? 'Compare steps, bus ramps, ticket costs, and time between transfers. Then pick a backup plan.'
          : 'Evaluate each detour for step-free access, fare/concession impact, and missed-connection buffers, then select a contingency safeguard.'}
      </p>

      <div className="tdg-banner tdg-banner--info">
        <Route size={18} aria-hidden="true" />
        <div>
          <strong>Baseline Journey:</strong> {baseline.origin} → {baseline.destination} ({baseline.scheduledMinutes} min · Standard Fare INR {baseline.standardFareInr}).{' '}
          <span>
            {selectPlainOrStandard(
              baseline.concessionPassNote,
              baseline.plainConcessionPassNote,
              isPlainLanguage
            )}
          </span>
        </div>
      </div>

      <fieldset className="tdg-fieldset">
        <legend className="tdg-legend">
          {isPlainLanguage ? 'Choose primary detour route:' : 'Select primary reroute option:'}
        </legend>
        <div className="tdg-stack">
          {routeOptions.map((opt) => {
            const active = selectedRouteId === opt.id;
            return (
              <div
                key={opt.id}
                className={`tdg-subcard tdg-selectable ${active ? 'is-selected' : ''}`}
              >
                <div className="tdg-route-header">
                  <button
                    type="button"
                    className={`tdg-choice-btn ${active ? 'is-selected' : ''}`}
                    aria-pressed={active}
                    onClick={() => onSelectRoute(opt.id)}
                  >
                    {active ? 'Selected Route' : 'Choose Route'}
                  </button>
                  <div className="tdg-badge-group">
                    <span
                      className={`tdg-badge ${
                        opt.stepFreeAccessible ? 'tdg-badge--ok' : 'tdg-badge--danger'
                      }`}
                    >
                      {opt.stepFreeAccessible ? 'Step-Free' : 'Has Stairs / Ramp Gap'}
                    </span>
                    <span
                      className={`tdg-badge ${
                        opt.missedConnectionRisk === 'low'
                          ? 'tdg-badge--ok'
                          : opt.missedConnectionRisk === 'moderate'
                            ? 'tdg-badge--warning'
                            : 'tdg-badge--danger'
                      }`}
                    >
                      Connection Risk: {opt.missedConnectionRisk}
                    </span>
                    {opt.isUnverifiedOperator && (
                      <span className="tdg-badge tdg-badge--danger">
                        <ShieldAlert size={14} aria-hidden="true" /> Unverified Operator
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="tdg-card-title">
                  {selectPlainOrStandard(opt.title, opt.plainTitle, isPlainLanguage)}
                </h3>
                <p className="tdg-meta-line">
                  <span>
                    <Clock size={14} aria-hidden="true" /> {opt.estimatedMinutes} min (Buffer: {opt.connectionBufferMinutes} min)
                  </span>{' '}
                  ·{' '}
                  <span>
                    <IndianRupee size={14} aria-hidden="true" /> Fare: INR {opt.fareInr} (Concession: INR {opt.concessionFareInr}, Δ {opt.baselineFareDeltaInr >= 0 ? `+${opt.baselineFareDeltaInr}` : opt.baselineFareDeltaInr})
                  </span>
                </p>

                <p className="tdg-body-text">
                  {selectPlainOrStandard(
                    opt.fareProtectionNote,
                    opt.plainFareProtectionNote,
                    isPlainLanguage
                  )}
                </p>

                {opt.accessibilityFeatures?.length > 0 && (
                  <p className="tdg-block-muted">
                    <strong>Access features:</strong> {opt.accessibilityFeatures.join(' · ')}
                  </p>
                )}
                {opt.accessibilityGaps?.length > 0 && (
                  <p className="tdg-flag-note tdg-flag-note--danger">
                    <AlertTriangle size={14} aria-hidden="true" />{' '}
                    <strong>Accessibility barrier:</strong> {opt.accessibilityGaps.join(' · ')}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="tdg-fieldset">
        <legend className="tdg-legend">
          {isPlainLanguage
            ? 'Choose missed-connection backup plan:'
            : 'Select missed-connection & fare-protection backup:'}
        </legend>
        <div className="tdg-stack">
          {backups.map((b) => {
            const active = selectedBackupId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                className={`tdg-choice-btn tdg-choice-btn--block ${active ? 'is-selected' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectBackup(b.id)}
              >
                <span>
                  <strong>{selectPlainOrStandard(b.label, b.plainLabel, isPlainLanguage)}</strong>
                  <span className="tdg-block-muted">
                    Time impact: +{b.addsMinutes} min · Extra fare: INR {b.fareImpactInr}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {impact?.route && (
        <div className="tdg-subcard tdg-impact-summary" role="status" aria-live="polite">
          <h3 className="tdg-subheading">
            <CheckCircle2 size={18} aria-hidden="true" />
            {isPlainLanguage ? 'Simulated Route Impact' : 'Live Deterministic Impact Preview'}
          </h3>
          <div className="tdg-kpi-grid">
            <div className="tdg-kpi">
              <span className="tdg-kpi-label">Total Time</span>
              <strong className="tdg-kpi-value">{impact.estimatedTotalMinutes} min</strong>
            </div>
            <div className="tdg-kpi">
              <span className="tdg-kpi-label">Effective / Concession Fare</span>
              <strong className="tdg-kpi-value">
                INR {impact.effectiveFareInr} / INR {impact.concessionFareInr}
              </strong>
            </div>
            <div className="tdg-kpi">
              <span className="tdg-kpi-label">Connection Risk</span>
              <strong className="tdg-kpi-value">{impact.missedConnectionRisk}</strong>
            </div>
            <div className="tdg-kpi">
              <span className="tdg-kpi-label">Step-Free Continuity</span>
              <strong className="tdg-kpi-value">{impact.stepFreeAccessible ? 'Yes' : 'No'}</strong>
            </div>
          </div>
          <p className="tdg-body-text">
            <strong>Reasoning:</strong> {evaluation.reasoning}
          </p>
        </div>
      )}

      <div className="tdg-actions-bar">
        <button type="button" className="btn btn-secondary tdg-btn" onClick={onBack}>
          {isPlainLanguage ? 'Back to Alerts' : 'Back to Stage 1'}
        </button>
        <button
          type="button"
          className="btn btn-primary tdg-btn"
          disabled={!ready}
          onClick={onContinue}
        >
          {isPlainLanguage ? 'Next: Handle Twist' : 'Continue to Disruption Twist'}
        </button>
      </div>
    </section>
  );
}
