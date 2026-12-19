import { AlertCircle, CheckCircle2, Radio, Users } from 'lucide-react';
import {
  ALERT_CLASSIFICATIONS,
  selectPlainOrStandard,
} from '../../services/transitDisruptionGameService.js';

export default function TransitAlertsStage({
  scenario,
  alertAnswers = {},
  onClassifyAlert,
  evaluation,
  isPlainLanguage = false,
  isPracticeMode = true,
  onContinue,
}) {
  const alerts = scenario?.serviceAlerts || [];
  const passengers = scenario?.passengerProfiles || [];
  const allClassified = alerts.length > 0 && alerts.every((a) => Boolean(alertAnswers[a.id]));

  return (
    <section className="tdg-card" aria-labelledby="tdg-alerts-heading">
      <h2 id="tdg-alerts-heading" className="tdg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 1: Check Alerts & Vulnerable Rider Needs'
          : 'Stage 1: Fictional Service Alert Triage & Passenger Vulnerability Audit'}
      </h2>
      <p className="tdg-muted">
        {isPlainLanguage
          ? 'Read who needs help today, then mark each alert as Official, Rumor/Overcharge, or Old Sign.'
          : 'Review the fictional commuters you are rerouting, then classify each simulated service alert by verification status and reliability.'}
      </p>

      <div className="tdg-subsection" aria-labelledby="tdg-passengers-subheading">
        <h3 id="tdg-passengers-subheading" className="tdg-subheading">
          <Users size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Riders You Are Helping (Fictional)' : 'Vulnerable Passenger Profiles (Fictional)'}
        </h3>
        <div className="tdg-grid tdg-grid--two">
          {passengers.map((pax) => (
            <article key={pax.id} className="tdg-subcard">
              <h4 className="tdg-card-title">{pax.name}</h4>
              <p className="tdg-body-text">
                <strong>{isPlainLanguage ? 'Access need:' : 'Accessibility constraint:'}</strong>{' '}
                {selectPlainOrStandard(pax.accessibilityNeed, pax.plainAccessibilityNeed, isPlainLanguage)}
              </p>
              <p className="tdg-meta-line">
                <span>Max walk: {pax.maxWalkMeters}m</span> ·{' '}
                <span>Fare budget: INR {pax.maxFareBudgetInr}</span> ·{' '}
                <span>Min buffer: {pax.connectionWindowMinutes} min</span>
              </p>
              <p className="tdg-block-muted">{pax.concessionStatus}</p>
              <p className="tdg-block-muted">{pax.medicalTimeSensitivity}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="tdg-subsection" aria-labelledby="tdg-alert-list-subheading">
        <h3 id="tdg-alert-list-subheading" className="tdg-subheading">
          <Radio size={18} aria-hidden="true" />
          {isPlainLanguage ? 'Simulated Transit Notices' : 'Simulated Service Alerts & Rumor Check'}
        </h3>

        <div className="tdg-stack">
          {alerts.map((alert) => {
            const selected = alertAnswers[alert.id] || '';
            const evalItem = evaluation?.items?.find((i) => i.id === alert.id);

            return (
              <article key={alert.id} className="tdg-subcard">
                <div className="tdg-alert-top">
                  <span className="tdg-pill">
                    {alert.isSimulatedLiveFeed
                      ? 'Simulated Live Board (Not Real Feed)'
                      : 'Simulated Offline / Chat Message'}
                  </span>
                  <span className="tdg-meta-line">{alert.issuedAt}</span>
                </div>

                <h4 className="tdg-card-title">
                  {selectPlainOrStandard(alert.headline, alert.plainHeadline, isPlainLanguage)}
                </h4>
                <p className="tdg-body-text">
                  {selectPlainOrStandard(alert.body, alert.plainBody, isPlainLanguage)}
                </p>
                <p className="tdg-block-muted">
                  <strong>Affected segment:</strong> {alert.affectedSegment}
                </p>

                <fieldset className="tdg-fieldset">
                  <legend className="tdg-legend">
                    {isPlainLanguage ? 'How should you treat this message?' : 'Classify this alert:'}
                  </legend>
                  <div className="tdg-choice-row">
                    {ALERT_CLASSIFICATIONS.map((cls) => {
                      const active = selected === cls.id;
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          className={`tdg-choice-btn ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => onClassifyAlert(alert.id, cls.id)}
                        >
                          {selectPlainOrStandard(cls.label, cls.plainLabel, isPlainLanguage)}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>

                {selected && evalItem && (
                  <div
                    className={`tdg-feedback ${
                      evalItem.isCorrect ? 'tdg-feedback--ok' : 'tdg-feedback--warn'
                    }`}
                    role="status"
                    aria-live="polite"
                  >
                    {evalItem.isCorrect ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <AlertCircle size={16} aria-hidden="true" />
                    )}
                    <div>
                      <strong>
                        {evalItem.isCorrect
                          ? isPlainLanguage
                            ? 'Good check:'
                            : 'Verified assessment:'
                          : isPracticeMode
                            ? 'Practice feedback:'
                            : 'Learning note:'}
                      </strong>{' '}
                      {evalItem.reasoning}
                      {evalItem.evidencePoints?.length > 0 && (
                        <ul className="tdg-evidence-list">
                          {evalItem.evidencePoints.map((pt, idx) => (
                            <li key={idx}>{pt}</li>
                          ))}
                        </ul>
                      )}
                      <p className="tdg-block-muted">
                        <strong>Cited Rule:</strong> {evalItem.ruleSourceId}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      <div className="tdg-actions-bar">
        <span className="tdg-meta-line" aria-live="polite">
          {evaluation?.correctCount || 0} of {alerts.length} alerts matched
          {!allClassified ? ' — classify all alerts to continue.' : ' — ready for route planning.'}
        </span>
        <button
          type="button"
          className="btn btn-primary tdg-btn"
          disabled={!allClassified}
          onClick={onContinue}
        >
          {isPlainLanguage ? 'Next: Pick Safe Route' : 'Continue to Accessible Reroute Planner'}
        </button>
      </div>
    </section>
  );
}
