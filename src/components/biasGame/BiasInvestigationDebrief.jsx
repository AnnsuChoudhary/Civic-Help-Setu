import { Link } from 'react-router-dom';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { computeFinalDebrief } from '../../services/civicBiasInvestigationService';

export default function BiasInvestigationDebrief({
  scenario,
  session,
  headingRef,
  isPlainLanguage = false,
  onRestart,
}) {
  const debrief = computeFinalDebrief(scenario, session);
  const summary = isPlainLanguage
    ? scenario.debrief.plainLanguageSummary || scenario.debrief.summary
    : scenario.debrief.summary;
  const mechanism = isPlainLanguage
    ? scenario.debrief.plainLanguageBiasMechanismExplanation ||
      scenario.debrief.biasMechanismExplanation
    : scenario.debrief.biasMechanismExplanation;
  const underrep = isPlainLanguage
    ? scenario.debrief.plainLanguageWhoIsUnderrepresented ||
      scenario.debrief.whoIsUnderrepresented
    : scenario.debrief.whoIsUnderrepresented;

  return (
    <section className="bias-game__card bias-game__card--highlight" aria-labelledby="debrief-heading">
      <div className="bias-game__header-row">
        <div>
          <span className="bias-game__badge bias-game__badge--verified">
            <ShieldCheck size={14} aria-hidden="true" />
            Investigation Complete
          </span>
          <h2 id="debrief-heading" ref={headingRef} tabIndex={-1} className="bias-game__stage-title">
            Debrief: Who Was Underrepresented & Why
          </h2>
        </div>
        <span className="bias-game__badge">
          Learning Check: {debrief.masteryPct}% ({debrief.preferredDecisions}/{debrief.totalDecisions} steps aligned)
        </span>
      </div>

      <p>{summary}</p>
      <p className="bias-game__muted">{debrief.reflectionNote}</p>

      <div className="bias-game__banner bias-game__banner--warn" role="note">
        <strong>Educational Non-Determination Notice:</strong> {debrief.disclaimer}
      </div>

      <div className="bias-game__debrief-grid">
        <div className="bias-game__subpanel">
          <h3>Who Was Underrepresented</h3>
          <ul>
            {(underrep || []).map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="bias-game__subpanel">
          <h3>Bias Mechanism ({scenario.primaryBiasType})</h3>
          <p>{mechanism}</p>
        </div>
      </div>

      {session.analystNote && (
        <div className="bias-game__subpanel">
          <h3>Your Recorded Limitations Note</h3>
          <p>{session.analystNote}</p>
        </div>
      )}

      <div className="bias-game__subpanel">
        <h3>Safe Data-Practice Takeaways</h3>
        <ul>
          {(scenario.debrief.safePolicyTakeaways || []).map((takeaway) => (
            <li key={takeaway}>{takeaway}</li>
          ))}
        </ul>
      </div>

      {debrief.citations.length > 0 && (
        <div className="bias-game__subpanel">
          <h3>Evidence & Methodology Sources Cited</h3>
          <ul>
            {debrief.citations.map((cite) => (
              <li key={cite}>{cite}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="bias-game__actions-row">
        <button type="button" className="btn btn-primary" onClick={onRestart}>
          <RotateCcw size={16} aria-hidden="true" />
          <span>Restart Case</span>
        </button>
        <Link to="/learn/bias-investigation" className="btn btn-secondary">
          Explore Other Bias Cases
        </Link>
      </div>
    </section>
  );
}
