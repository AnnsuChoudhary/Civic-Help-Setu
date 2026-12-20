import { ArrowDown, ArrowUp, HelpCircle, AlertTriangle } from 'lucide-react';
import {
  computeBudgetAllocation,
  computeProposalEquityScore,
  selectPlainOrStandard,
} from '../../services/communityBudgetGameService.js';
import { PROPOSAL_CATEGORY_LABELS } from '../../data/communityBudgetScenarios/index.js';

export default function BudgetAllocationStage({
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
  const hints = scenario?.hints?.['budget-allocation'] || [];
  const visibleHints = hints.slice(0, hintsRevealed);
  const propMap = Object.fromEntries((scenario?.proposals || []).map((p) => [p.id, p]));
  const orderedProposals = rankOrder.map((id) => propMap[id]).filter(Boolean);
  const allocation = computeBudgetAllocation(scenario, fundedIds, rankOrder);

  return (
    <section className="cb-card" aria-labelledby="cb-stage-heading">
      <div className="cb-stage-header">
        <div>
          <span className="cb-stage-kicker">Round 2 of 4 · Limited Funds &amp; Equity Balance</span>
          <h2 id="cb-stage-heading" ref={headingRef} tabIndex="-1" className="cb-stage-title">
            {isPlainLanguage
              ? 'Rank Projects and Fit Your Picks Inside the Ward Budget'
              : 'Prioritise Proposals & Allocate Limited Ward Funds'}
          </h2>
        </div>
        {hints.length > 0 && (
          <button
            type="button"
            className="cb-btn cb-btn--secondary"
            onClick={onRevealHint}
            disabled={hintsRevealed >= hints.length}
          >
            <HelpCircle size={16} aria-hidden="true" />
            Hint ({Math.min(hintsRevealed, hints.length)}/{hints.length})
          </button>
        )}
      </div>

      <p className="cb-muted">
        {isPlainLanguage
          ? 'Use Move up, Move down, or the rank dropdown to order projects. Tick the boxes to include projects within your ward budget.'
          : 'Reorder fictional proposals using keyboard controls (Move up / Move down or priority select), then toggle which proposals to fund within the ward ceiling.'}
      </p>

      {visibleHints.length > 0 && (
        <div className="cb-hint-box" role="status" aria-live="polite">
          <strong>Practice Hint:</strong>
          <ul>
            {visibleHints.map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Budget & Equity Meter */}
      <div
        className={`cb-budget-bar ${allocation.withinBudget ? '' : 'cb-budget-bar--over'}`}
        role="status"
        aria-live="polite"
      >
        <div>
          <strong>Ward Ceiling: ₹{allocation.budgetLakhs} Lakh</strong> ·{' '}
          <span>Allocated: ₹{allocation.totalCostLakhs} Lakh</span> ·{' '}
          <span>
            {allocation.withinBudget
              ? `Remaining: ₹${allocation.remainingLakhs} Lakh`
              : `Over budget by ₹${Math.abs(allocation.remainingLakhs)} Lakh`}
          </span>
        </div>
        <div className="cb-budget-metrics">
          <span>Selected: {allocation.selectedCount}</span> ·{' '}
          <span>Households Reached: {allocation.totalBeneficiaries}</span> ·{' '}
          <span>Avg Equity Index: {allocation.avgEquityScore}/100</span>
        </div>
      </div>

      {allocation.unverifiedOrStaleFunded.length > 0 && (
        <div className="cb-warning-banner" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>
            Caution: {allocation.unverifiedOrStaleFunded.length} selected proposal(s) carry unverified claims or stale
            (&gt;180-day) cost schedules.
          </span>
        </div>
      )}

      {/* Screen-reader live announcement for rank moves */}
      <div className="sr-only" role="status" aria-live="polite">
        {liveAnnouncement}
      </div>

      <ol className="cb-proposal-list">
        {orderedProposals.map((proposal, index) => {
          const isFunded = fundedIds.includes(proposal.id);
          const equityScore = computeProposalEquityScore(proposal);
          const displayTitle = selectPlainOrStandard(proposal.title, proposal.plainTitle, isPlainLanguage);
          const displaySummary = selectPlainOrStandard(proposal.summary, proposal.plainSummary, isPlainLanguage);
          const fundCheckboxId = `fund-${proposal.id}`;
          const rankSelectId = `rank-${proposal.id}`;

          return (
            <li
              key={proposal.id}
              className={`cb-proposal-card ${isFunded ? 'cb-proposal-card--funded' : ''}`}
            >
              <div className="cb-proposal-top">
                <div className="cb-proposal-heading">
                  <span className="cb-rank-pill">#{index + 1}</span>
                  <div>
                    <h3 className="cb-proposal-title">{displayTitle}</h3>
                    <div className="cb-proposal-meta">
                      <span>{PROPOSAL_CATEGORY_LABELS[proposal.category] || proposal.category}</span> ·{' '}
                      <span>{proposal.pocket}</span> · <strong>₹{proposal.estimatedCostLakhs} Lakh</strong> ·{' '}
                      <span>{proposal.beneficiaryHouseholds} households</span>
                    </div>
                  </div>
                </div>

                <div className="cb-proposal-badges">
                  <span className="cb-badge cb-badge--neutral">Equity: {equityScore}/100</span>
                  {(proposal.verified !== true || proposal.costEstimateStale) && (
                    <span className="cb-badge cb-badge--warning">
                      <AlertTriangle size={12} aria-hidden="true" />{' '}
                      {proposal.costEstimateStale ? 'Stale Estimate' : 'Unverified'}
                    </span>
                  )}
                </div>
              </div>

              <p className="cb-proposal-summary">{displaySummary}</p>
              <p className="cb-muted">
                <strong>Equity Impact:</strong> {proposal.equityNote} (Underserved {proposal.underservedReach}/5 ·
                Access {proposal.accessibilityImpact}/5 · Safety {proposal.publicSafetyNeed}/5)
              </p>

              <div className="cb-proposal-controls">
                <div className="cb-reorder-group">
                  <button
                    type="button"
                    className="cb-btn cb-btn--secondary cb-btn--sm"
                    onClick={() => onMoveRank(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move up ${displayTitle}`}
                  >
                    <ArrowUp size={14} aria-hidden="true" /> Move up
                  </button>
                  <button
                    type="button"
                    className="cb-btn cb-btn--secondary cb-btn--sm"
                    onClick={() => onMoveRank(index, 1)}
                    disabled={index === orderedProposals.length - 1}
                    aria-label={`Move down ${displayTitle}`}
                  >
                    <ArrowDown size={14} aria-hidden="true" /> Move down
                  </button>

                  <label htmlFor={rankSelectId} className="cb-inline-label">
                    <span>Rank:</span>
                    <select
                      id={rankSelectId}
                      value={index}
                      onChange={(e) => onSetDirectRank(proposal.id, Number(e.target.value))}
                      aria-label={`Priority rank for ${displayTitle}`}
                    >
                      {orderedProposals.map((_, optIdx) => (
                        <option key={optIdx} value={optIdx}>
                          #{optIdx + 1}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label htmlFor={fundCheckboxId} className="cb-fund-toggle">
                  <input
                    id={fundCheckboxId}
                    type="checkbox"
                    checked={isFunded}
                    onChange={() => onToggleFund(proposal.id)}
                  />
                  <span>Include in Ward Budget (₹{proposal.estimatedCostLakhs}L)</span>
                </label>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="cb-stage-actions">
        <button type="button" className="cb-btn cb-btn--secondary" onClick={onBack}>
          Back to Round 1
        </button>
        <button
          type="button"
          className="cb-btn cb-btn--primary"
          onClick={onProceed}
          disabled={fundedIds.length === 0}
        >
          Lock Draft Budget &amp; Continue
        </button>
      </div>
    </section>
  );
}
