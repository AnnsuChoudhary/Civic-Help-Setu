import {
  ArrowUp,
  ArrowDown,
  HelpCircle,
  ShieldAlert,
  CheckCircle2,
  Users,
  Accessibility,
  AlertTriangle,
} from 'lucide-react';
import {
  computeBudgetAllocation,
  getStageHints,
  selectPlainOrStandard,
} from '../../services/facilityMaintenanceGameService.js';

const ASSET_LABELS = {
  road: 'Road',
  drain: 'Drain',
  streetlight: 'Streetlight',
  public_building: 'Public Building',
};

export default function FacilityPriorityBudgetStage({
  scenario,
  rankOrder,
  fundedIds,
  hintsRevealed,
  isPlainLanguage,
  liveAnnouncement,
  onMoveRank,
  onSetDirectRank,
  onToggleFund,
  onRevealHint,
  onBack,
  onProceed,
  headingRef,
}) {
  const facilityMap = Object.fromEntries((scenario.facilities || []).map((f) => [f.id, f]));
  const orderedFacilities = rankOrder.map((id) => facilityMap[id]).filter(Boolean);
  const fundedSet = new Set(fundedIds);
  const budget = computeBudgetAllocation(scenario, fundedIds);
  const hintsState = getStageHints(scenario, 'priority-budget', hintsRevealed);
  const canProceed = budget.withinBudget && fundedIds.length > 0;

  return (
    <section className="fm-card fm-stage" aria-labelledby="fm-stage-heading">
      <div className="fm-stage-head">
        <div>
          <p className="fm-stage-kicker">Stage 2 of 4 · Weighted Ranking &amp; Budget Allocation</p>
          <h2 id="fm-stage-heading" ref={headingRef} tabIndex={-1} className="fm-stage-title">
            {isPlainLanguage
              ? 'Put the repairs in priority order and choose what fits the ward budget'
              : 'Rank Facilities by Need & Allocate the Ward Budget'}
          </h2>
        </div>
        <button
          type="button"
          className="fm-btn fm-btn--secondary"
          onClick={onRevealHint}
          disabled={!hintsState.hasMore}
        >
          <HelpCircle size={16} aria-hidden="true" />
          {hintsState.hasMore
            ? `Hint (${hintsState.revealedCount}/${hintsState.totalHints})`
            : 'All hints shown'}
        </button>
      </div>

      <p className="fm-stage-intro">
        {isPlainLanguage
          ? 'Use Move up or Move down to rank Priority #1 at the top. Then tick which repairs to fund inside the budget.'
          : 'Rank repairs from Priority #1 (most urgent) downward using keyboard buttons or rank dropdowns, and select which works to fund within your ward budget.'}
      </p>

      <div
        className={`fm-budget-bar ${budget.withinBudget ? 'fm-budget-bar--ok' : 'fm-budget-bar--over'}`}
        role="region"
        aria-label="Ward maintenance budget summary"
      >
        <div>
          <span className="fm-budget-label">Ward Budget:</span>{' '}
          <strong>₹{budget.budgetLakhs} Lakh</strong>
        </div>
        <div>
          <span className="fm-budget-label">Selected Spend:</span>{' '}
          <strong>₹{budget.spentLakhs} Lakh</strong>
        </div>
        <div>
          <span className="fm-budget-label">Remaining:</span>{' '}
          <strong>
            {budget.remainingLakhs >= 0
              ? `₹${budget.remainingLakhs} Lakh`
              : `Over by ₹${Math.abs(budget.remainingLakhs)} Lakh`}
          </strong>
        </div>
      </div>

      {!budget.withinBudget && (
        <div className="fm-warning-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            Selected repairs exceed the ₹{budget.budgetLakhs} Lakh limit. Defer at least one item so your plan stays within budget.
          </span>
        </div>
      )}

      {hintsState.visibleHints.length > 0 && (
        <div className="fm-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {hintsState.visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="sr-only" aria-live="polite">
        {liveAnnouncement}
      </div>

      <ol className="fm-rank-list">
        {orderedFacilities.map((fac, idx) => {
          const isFunded = fundedSet.has(fac.id);
          return (
            <li
              key={fac.id}
              className={`fm-facility-card ${isFunded ? 'fm-facility-card--funded' : ''}`}
            >
              <div className="fm-facility-top">
                <div className="fm-facility-rank-badge">Priority #{idx + 1}</div>
                <span className="fm-badge fm-badge--neutral">
                  {ASSET_LABELS[fac.assetType] || fac.assetType}
                </span>
                <span className="fm-badge fm-badge--accent">
                  Cost: ₹{fac.estimatedCostLakhs}L
                </span>
                {fac.verificationStatus === 'verified' ? (
                  <span className="fm-badge fm-badge--verified">
                    <CheckCircle2 size={12} aria-hidden="true" /> Verified Evidence
                  </span>
                ) : (
                  <span className="fm-badge fm-badge--warning">
                    <ShieldAlert size={12} aria-hidden="true" />{' '}
                    {fac.verificationStatus === 'stale' ? 'Stale Record' : 'Unverified Claim'}
                  </span>
                )}
              </div>

              <h3 className="fm-facility-name">{fac.name}</h3>
              <p className="fm-muted fm-zone-line">{fac.wardZone}</p>
              <p className="fm-facility-summary">
                {selectPlainOrStandard(fac.summary, fac.plainSummary, isPlainLanguage)}
              </p>

              <dl className="fm-metrics-grid">
                <div>
                  <dt>Severity</dt>
                  <dd>{fac.severity} / 5</dd>
                </div>
                <div>
                  <dt>Safety Risk</dt>
                  <dd>{fac.safety} / 5</dd>
                </div>
                <div>
                  <dt>
                    <Accessibility size={13} aria-hidden="true" /> Access Impact
                  </dt>
                  <dd>{fac.accessibility} / 5</dd>
                </div>
                <div>
                  <dt>
                    <Users size={13} aria-hidden="true" /> Population
                  </dt>
                  <dd>{fac.servicePopulation.toLocaleString()}</dd>
                </div>
              </dl>

              <div className="fm-facility-controls">
                <div className="fm-order-buttons">
                  <button
                    type="button"
                    className="fm-btn fm-btn--secondary fm-btn--sm"
                    onClick={() => onMoveRank(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move up ${fac.name}`}
                  >
                    <ArrowUp size={15} aria-hidden="true" /> Move up
                  </button>
                  <button
                    type="button"
                    className="fm-btn fm-btn--secondary fm-btn--sm"
                    onClick={() => onMoveRank(idx, 1)}
                    disabled={idx === orderedFacilities.length - 1}
                    aria-label={`Move down ${fac.name}`}
                  >
                    <ArrowDown size={15} aria-hidden="true" /> Move down
                  </button>
                  <label className="fm-rank-select-label">
                    <span className="sr-only">Set priority position for {fac.name}</span>
                    <select
                      value={idx + 1}
                      onChange={(e) => onSetDirectRank(fac.id, Number(e.target.value) - 1)}
                      aria-label={`Priority position for ${fac.name}`}
                      className="fm-select"
                    >
                      {orderedFacilities.map((_, pos) => (
                        <option key={pos + 1} value={pos + 1}>
                          Rank #{pos + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="fm-fund-toggle">
                  <input
                    type="checkbox"
                    checked={isFunded}
                    onChange={() => onToggleFund(fac.id)}
                  />
                  <span>
                    {isFunded ? `Funded (₹${fac.estimatedCostLakhs}L)` : `Fund this repair (₹${fac.estimatedCostLakhs}L)`}
                  </span>
                </label>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="fm-stage-actions">
        <button type="button" className="fm-btn fm-btn--secondary" onClick={onBack}>
          Back to Stage 1
        </button>
        <button
          type="button"
          className="fm-btn fm-btn--primary"
          onClick={onProceed}
          disabled={!canProceed}
        >
          Lock Plan &amp; Continue to Branch Consequence
        </button>
        {fundedIds.length === 0 && (
          <span className="fm-muted">Select at least one repair to fund within budget.</span>
        )}
      </div>
    </section>
  );
}
