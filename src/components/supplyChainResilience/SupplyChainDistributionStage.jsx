import { AlertTriangle, CheckCircle2, Minus, Plus, Scale } from 'lucide-react';
import {
  GAME_MODES,
  selectPlainOrStandard,
} from '../../services/supplyChainResilienceService.js';

export default function SupplyChainDistributionStage({
  scenario,
  allocations = {},
  selectedEscalationId = '',
  distributionEval,
  mode = GAME_MODES.PRACTICE,
  isPlainLanguage = false,
  onAdjustZone,
  onApplyPreset,
  onSelectEscalation,
  onBack,
  onContinue,
}) {
  if (!scenario || !distributionEval) return null;

  const { metrics } = distributionEval;
  const inv = scenario.inventoryProfile;

  return (
    <section className="scrg-card" aria-labelledby="scrg-distribution-heading">
      <h2 id="scrg-distribution-heading" className="scrg-section-title" tabIndex={-1}>
        {isPlainLanguage
          ? 'Stage 2: Share Supplies Fairly & Call Backup'
          : 'Stage 2: Distribution Equity & Escalation Planner'}
      </h2>

      <p className="scrg-muted">
        {isPlainLanguage
          ? `Adjust how many units go to each area (out of ${inv.availableUnits} ready units), keep at least ${inv.minimumSafeReserveUnits} in backup, and choose when to call for extra supplies.`
          : `Allocate up to ${inv.availableUnits} ready units across fictional demand zones while protecting the ${inv.minimumSafeReserveUnits}-unit safe reserve floor and selecting an escalation protocol.`}
      </p>

      {scenario.allocationPresets?.length > 0 && (
        <div className="scrg-preset-row" aria-label="Quick allocation templates">
          <span className="scrg-muted-inline">
            {isPlainLanguage ? 'Quick fill:' : 'Practice presets:'}
          </span>
          {scenario.allocationPresets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="btn btn-secondary scrg-btn scrg-btn--sm"
              onClick={() => onApplyPreset(preset.allocations)}
            >
              {selectPlainOrStandard(preset.label, preset.plainLabel, isPlainLanguage)}
            </button>
          ))}
        </div>
      )}

      <div className="scrg-kpi-grid" aria-live="polite">
        <div className="scrg-kpi">
          <span className="scrg-kpi-label">
            {isPlainLanguage ? 'Sent Out / Ready' : 'Dispatched / Available'}
          </span>
          <strong className="scrg-kpi-value">
            {metrics.totalAllocated} / {metrics.availableUnits}
          </strong>
        </div>
        <div className="scrg-kpi">
          <span className="scrg-kpi-label">
            {isPlainLanguage ? 'Backup Kept Safe' : 'Depot Reserve Buffer'}
          </span>
          <strong className="scrg-kpi-value">
            {metrics.remainingReserve} (min {metrics.minimumSafeReserveUnits})
          </strong>
        </div>
        <div className="scrg-kpi">
          <span className="scrg-kpi-label">
            {isPlainLanguage ? 'Fair Share Score' : 'Weighted Equity Coverage'}
          </span>
          <strong className="scrg-kpi-value">{metrics.weightedCoveragePct}%</strong>
        </div>
        <div className="scrg-kpi">
          <span className="scrg-kpi-label">
            {isPlainLanguage ? 'Supply Days Covered' : 'Effective Days of Cover'}
          </span>
          <strong className="scrg-kpi-value">{metrics.daysOfCover} days</strong>
        </div>
      </div>

      {metrics.overAllocatedUnits > 0 && (
        <div className="scrg-banner scrg-banner--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            Allocation exceeds ready stock by {metrics.overAllocatedUnits} unit(s). Reduce zone amounts to continue.
          </span>
        </div>
      )}

      <div className="scrg-stack">
        {metrics.zoneBreakdown.map((zone) => {
          const val = allocations[zone.id] ?? zone.allocated;
          return (
            <div key={zone.id} className="scrg-subcard scrg-zone-card">
              <div className="scrg-zone-head">
                <div>
                  <h3 className="scrg-card-title">
                    {selectPlainOrStandard(zone.name, zone.plainName, isPlainLanguage)}
                  </h3>
                  <span
                    className={`scrg-badge ${
                      zone.vulnerabilityTier === 'high' ? 'scrg-badge--warning' : 'scrg-badge--ok'
                    }`}
                  >
                    <Scale size={13} aria-hidden="true" />{' '}
                    {zone.vulnerabilityTier === 'high' ? 'High-Priority Need' : 'Standard Buffer Zone'}
                  </span>
                </div>
                <div className="scrg-stepper" role="group" aria-label={`Units for ${zone.name}`}>
                  <button
                    type="button"
                    className="scrg-step-adjust"
                    aria-label={`Decrease units for ${zone.name}`}
                    disabled={val <= 0}
                    onClick={() => onAdjustZone(zone.id, val - 1)}
                  >
                    <Minus size={16} aria-hidden="true" />
                  </button>
                  <span className="scrg-stepper-val" aria-live="polite">
                    {val} / {zone.requiredUnits}
                  </span>
                  <button
                    type="button"
                    className="scrg-step-adjust"
                    aria-label={`Increase units for ${zone.name}`}
                    disabled={val >= inv.availableUnits}
                    onClick={() => onAdjustZone(zone.id, val + 1)}
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              <p className="scrg-meta-line">
                {selectPlainOrStandard(zone.vulnerabilityNote, zone.plainVulnerabilityNote, isPlainLanguage)}
              </p>
              <p className="scrg-meta-line">
                <strong>Minimum continuity floor:</strong> {zone.minimumFloorUnits} units ·{' '}
                <strong>Status:</strong>{' '}
                {zone.meetsFloor ? 'Meets floor' : `Below floor by ${zone.minimumFloorUnits - val}`} ·{' '}
                <strong>Coverage:</strong> {zone.coveragePct}%
              </p>
            </div>
          );
        })}
      </div>

      <div className="scrg-subsection">
        <h3 className="scrg-subheading">
          {isPlainLanguage
            ? 'Choose Backup & Escalation Plan'
            : 'Select Supply Escalation & Replenishment Protocol'}
        </h3>
        <div className="scrg-stack">
          {scenario.escalationProtocols.map((esc) => {
            const active = selectedEscalationId === esc.id;
            return (
              <button
                key={esc.id}
                type="button"
                className={`scrg-option-card ${active ? 'scrg-option-card--selected' : ''}`}
                aria-pressed={active}
                onClick={() => onSelectEscalation(esc.id)}
              >
                <div className="scrg-option-top">
                  <strong>
                    {selectPlainOrStandard(esc.label, esc.plainLabel, isPlainLanguage)}
                  </strong>
                  <span className="scrg-muted-inline">
                    +{esc.reserveUnlockUnits} backup units · {esc.leadTimeHours}h lead time
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {mode === GAME_MODES.PRACTICE && selectedEscalationId && (
        <div
          className={`scrg-feedback ${
            metrics.reserveHealthy && metrics.highVulnShortfalls === 0
              ? 'scrg-feedback--ok'
              : 'scrg-feedback--warn'
          }`}
          role="status"
        >
          {metrics.reserveHealthy && metrics.highVulnShortfalls === 0 ? (
            <CheckCircle2 size={16} aria-hidden="true" />
          ) : (
            <AlertTriangle size={16} aria-hidden="true" />
          )}
          <div>
            <strong>Simulation Insight:</strong> {distributionEval.reasoning}
          </div>
        </div>
      )}

      <div className="scrg-actions">
        <button type="button" className="btn btn-secondary scrg-btn" onClick={onBack}>
          Back to Stage 1
        </button>
        <button
          type="button"
          className="btn btn-primary scrg-btn"
          disabled={!distributionEval.isComplete}
          onClick={onContinue}
        >
          {distributionEval.isComplete
            ? isPlainLanguage
              ? 'Next: Handle a Surprise'
              : 'Continue to Disruption Twist & Safeguards'
            : metrics.overAllocatedUnits > 0
              ? 'Reduce total units to fit ready stock'
              : 'Select an escalation protocol to continue'}
        </button>
      </div>
    </section>
  );
}
