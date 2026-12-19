import { AlertTriangle, CheckCircle2, PackageCheck, Radio } from 'lucide-react';
import {
  GAME_MODES,
  SIGNAL_CLASSIFICATIONS,
  selectPlainOrStandard,
} from '../../services/supplyChainResilienceService.js';

export default function SupplyChainInventoryStage({
  scenario,
  signalAnswers = {},
  signalsEval,
  mode = GAME_MODES.PRACTICE,
  isPlainLanguage = false,
  onSelectSignal,
  onContinue,
}) {
  if (!scenario) return null;

  const ctx = scenario.disruptionContext;
  const inv = scenario.inventoryProfile;

  return (
    <section className="scrg-card" aria-labelledby="scrg-inventory-heading">
      <h2 id="scrg-inventory-heading" className="scrg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 1: Check Stock & Supply Alerts'
          : 'Stage 1: Inventory Buffer & Supply Signal Audit'}
      </h2>

      <p className="scrg-muted">
        {isPlainLanguage
          ? 'Read what is in the storehouse right now, then sort each message into a real need, an unchecked rumor, or an old list.'
          : 'Review the fictional depot inventory buffer below, then classify each incoming signal as a verified shortage, an unverified rumor/hoarding risk, or a stale ledger.'}
      </p>

      <div className="scrg-subcard scrg-context-box">
        <div className="scrg-context-head">
          <PackageCheck size={18} aria-hidden="true" />
          <strong>
            {isPlainLanguage ? 'Fictional Supply Situation' : 'Synthetic Depot & Disruption Snapshot'}
          </strong>
        </div>
        <p className="scrg-body-text">
          {selectPlainOrStandard(ctx.incidentHeadline, ctx.plainIncidentHeadline, isPlainLanguage)}
        </p>
        <p className="scrg-meta-line">
          <span>
            <strong>Unit:</strong>{' '}
            {selectPlainOrStandard(inv.supplyUnitLabel, inv.plainSupplyUnitLabel, isPlainLanguage)}
          </span>
          {' · '}
          <span>
            <strong>Ready Stock:</strong> {inv.availableUnits}
          </span>
          {' · '}
          <span>
            <strong>Safe Reserve Floor:</strong> {inv.minimumSafeReserveUnits}
          </span>
          {' · '}
          <span>
            <strong>Daily Demand:</strong> {inv.baselineDailyDemandUnits}/day
          </span>
          {' · '}
          <span>
            <strong>Cold Chain:</strong> {inv.coldChainRequired ? 'Required' : 'Not required'}
          </span>
        </p>
        <p className="scrg-meta-line">
          {selectPlainOrStandard(inv.storageNote, inv.plainStorageNote, isPlainLanguage)}
        </p>
        <p className="scrg-meta-line">
          <strong>{isPlainLanguage ? 'Rule:' : 'Operational Constraint:'}</strong>{' '}
          {selectPlainOrStandard(
            ctx.operationalConstraint,
            ctx.plainOperationalConstraint,
            isPlainLanguage
          )}
        </p>
      </div>

      <div className="scrg-stack">
        {scenario.supplySignals.map((sig, idx) => {
          const selected = signalAnswers[sig.id] || '';
          const evalItem = signalsEval?.items?.find((i) => i.id === sig.id);
          const showPracticeFeedback = mode === GAME_MODES.PRACTICE && Boolean(selected);

          return (
            <fieldset key={sig.id} className="scrg-fieldset">
              <legend className="scrg-legend">
                <Radio size={15} aria-hidden="true" /> Signal {idx + 1}:{' '}
                {selectPlainOrStandard(sig.headline, sig.plainHeadline, isPlainLanguage)}
              </legend>
              <p className="scrg-meta-line">
                <strong>Reported by:</strong> {sig.reportedSource} ·{' '}
                <strong>Linked Source ID:</strong> <code>{sig.ruleSourceId}</code>
              </p>

              <div className="scrg-choice-grid" role="group" aria-label={`Classify signal ${idx + 1}`}>
                {SIGNAL_CLASSIFICATIONS.map((cls) => {
                  const active = selected === cls.id;
                  return (
                    <button
                      key={cls.id}
                      type="button"
                      className={`scrg-choice-btn ${active ? 'scrg-choice-btn--selected' : ''}`}
                      aria-pressed={active}
                      onClick={() => onSelectSignal(sig.id, cls.id)}
                    >
                      {selectPlainOrStandard(cls.label, cls.plainLabel, isPlainLanguage)}
                    </button>
                  );
                })}
              </div>

              {showPracticeFeedback && evalItem && (
                <div
                  className={`scrg-feedback ${
                    evalItem.isCorrect ? 'scrg-feedback--ok' : 'scrg-feedback--warn'
                  }`}
                  role="status"
                >
                  {evalItem.isCorrect ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={16} aria-hidden="true" />
                  )}
                  <div>
                    <strong>
                      {evalItem.isCorrect ? 'Good classification.' : 'Review recommended:'}
                    </strong>{' '}
                    {evalItem.reasoning}
                  </div>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="scrg-actions">
        <button
          type="button"
          className="btn btn-primary scrg-btn"
          disabled={!signalsEval?.allAnswered}
          onClick={onContinue}
        >
          {signalsEval?.allAnswered
            ? isPlainLanguage
              ? 'Next: Share Supplies & Call Backup'
              : 'Continue to Equity Allocation & Escalation'
            : `Classify all ${scenario.supplySignals.length} signals to continue`}
        </button>
      </div>
    </section>
  );
}
