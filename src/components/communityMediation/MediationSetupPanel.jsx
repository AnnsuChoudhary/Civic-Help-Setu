import { Accessibility, CheckCircle2, MessageSquare, ShieldAlert, Users } from 'lucide-react';

export default function MediationSetupPanel({
  scenario,
  sessionState,
  isPlainLanguage = false,
  onToggleGroundRule,
  onToggleAccessibility,
  onToggleSafeguard,
  onAdvanceTurn,
}) {
  if (!scenario || !sessionState) return null;

  const parties = Array.isArray(scenario.parties) ? scenario.parties : [];
  const activeParty = parties[sessionState.turnIndex || 0] || parties[0];
  const confirmedRules = new Set(sessionState.confirmedGroundRuleIds || []);
  const activeAcc = new Set(sessionState.selectedAccessibilityIds || []);
  const activeSafeguards = new Set(sessionState.activatedSafeguardIds || []);

  return (
    <aside className="cma-side-stack" aria-label="Mediation setup, turn-taking, and safeguards">
      <section className="cma-card" aria-labelledby="cma-turntaking-heading">
        <div className="cma-card-head">
          <h2 id="cma-turntaking-heading" className="cma-h3">
            <Users size={18} aria-hidden="true" />
            <span>
              {isPlainLanguage ? 'Who Is Speaking & Turn Order' : 'Turn-Taking & Party Dossier'}
            </span>
          </h2>
          <button
            type="button"
            className="btn btn-secondary cma-btn-sm"
            onClick={onAdvanceTurn}
          >
            <MessageSquare size={14} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Next Person’s Turn' : 'Rotate Speaker Turn'}</span>
          </button>
        </div>

        <p className="cma-muted">
          <strong>{scenario.fictionalProfile?.caseCode}</strong> · {scenario.fictionalProfile?.venue}
        </p>

        {activeParty && (
          <div className="cma-active-turn-box" role="status" aria-live="polite">
            <span className="cma-pill cma-pill-accent">
              {isPlainLanguage ? 'Current Turn' : 'Active Floor'}
            </span>
            <strong>{activeParty.name}</strong>
            <span className="cma-muted">
              {isPlainLanguage ? activeParty.plainLanguageRole : activeParty.role}
            </span>
          </div>
        )}

        <ul className="cma-dossier-list">
          {parties.map((party, idx) => {
            const isCurrent = idx === (sessionState.turnIndex || 0);
            return (
              <li
                key={party.id}
                className={`cma-dossier-item ${isCurrent ? 'is-current-turn' : ''}`}
              >
                <div className="cma-dossier-top">
                  <strong>{party.name}</strong>
                  {isCurrent && (
                    <span className="cma-pill cma-pill-ok">
                      {isPlainLanguage ? 'Speaking now' : 'Current turn'}
                    </span>
                  )}
                </div>
                <p className="cma-muted">
                  <strong>{isPlainLanguage ? 'Need:' : 'Perspective:'}</strong>{' '}
                  {isPlainLanguage ? party.plainLanguagePerspective : party.perspective}
                </p>
                <p className="cma-muted">
                  <strong>{isPlainLanguage ? 'Power note:' : 'Power context:'}</strong>{' '}
                  {isPlainLanguage ? party.plainLanguagePowerContext : party.powerContext}
                </p>
                <p className="cma-muted">
                  <strong>{isPlainLanguage ? 'Access need:' : 'Accessibility:'}</strong>{' '}
                  {isPlainLanguage
                    ? party.plainLanguageAccessibilityNeeds
                    : party.accessibilityNeeds}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="cma-card" aria-labelledby="cma-ground-rules-heading">
        <h2 id="cma-ground-rules-heading" className="cma-h3">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            {isPlainLanguage ? 'Ground Rules Checklist' : 'Ground Rules'} ({confirmedRules.size}/
            {scenario.groundRules.length})
          </span>
        </h2>
        <ul className="cma-check-list">
          {scenario.groundRules.map((rule) => {
            const checked = confirmedRules.has(rule.id);
            return (
              <li key={rule.id} className="cma-check-item">
                <label className="cma-check-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleGroundRule(rule.id)}
                  />
                  <span>
                    <strong>{isPlainLanguage ? rule.plainLanguageLabel : rule.label}</strong>
                    <span className="cma-check-sub">
                      {isPlainLanguage ? rule.plainLanguageRationale : rule.rationale}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="cma-card" aria-labelledby="cma-accessibility-heading">
        <h2 id="cma-accessibility-heading" className="cma-h3">
          <Accessibility size={18} aria-hidden="true" />
          <span>
            {isPlainLanguage ? 'Accessibility Support' : 'Accessibility Accommodations'} (
            {activeAcc.size}/{scenario.accessibilityAccommodations.length})
          </span>
        </h2>
        <ul className="cma-check-list">
          {scenario.accessibilityAccommodations.map((acc) => {
            const checked = activeAcc.has(acc.id);
            return (
              <li key={acc.id} className="cma-check-item">
                <label className="cma-check-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleAccessibility(acc.id)}
                  />
                  <span>
                    <strong>{isPlainLanguage ? acc.plainLanguageLabel : acc.label}</strong>
                    <span className="cma-check-sub">
                      {acc.category} · {isPlainLanguage ? acc.plainLanguageDetail : acc.detail}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="cma-card" aria-labelledby="cma-safeguards-heading">
        <h2 id="cma-safeguards-heading" className="cma-h3">
          <ShieldAlert size={18} aria-hidden="true" />
          <span>
            {isPlainLanguage ? 'Fairness & Power Safeguards' : 'Power-Imbalance Safeguards'} (
            {activeSafeguards.size}/{scenario.powerImbalanceSafeguards.length})
          </span>
        </h2>
        <ul className="cma-check-list">
          {scenario.powerImbalanceSafeguards.map((sg) => {
            const checked = activeSafeguards.has(sg.id);
            return (
              <li key={sg.id} className="cma-check-item is-safeguard">
                <label className="cma-check-label">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleSafeguard(sg.id)}
                  />
                  <span>
                    <strong>{isPlainLanguage ? sg.plainLanguageTitle : sg.title}</strong>
                    <span className="cma-check-sub">
                      <strong>{isPlainLanguage ? 'Watch out for:' : 'Risk signal:'}</strong>{' '}
                      {isPlainLanguage ? sg.plainLanguageRiskSignal : sg.riskSignal}
                    </span>
                    <span className="cma-check-sub">
                      <strong>{isPlainLanguage ? 'Safe action:' : 'Safeguard:'}</strong>{' '}
                      {isPlainLanguage ? sg.plainLanguageSafeguardAction : sg.safeguardAction}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </section>
    </aside>
  );
}
