import { AlertTriangle, HelpCircle, CheckCircle2 } from 'lucide-react';
import { selectPlainOrStandard } from '../../services/communityBudgetGameService.js';

const CLASSIFICATION_OPTIONS = [
  {
    value: 'eligible_verified',
    label: 'Verified & Eligible',
    plainLabel: 'Checked & Ready for Vote',
  },
  {
    value: 'needs_verification',
    label: 'Needs Field Verification',
    plainLabel: 'Needs Fact-Check First',
  },
  {
    value: 'stale_cost_estimate',
    label: 'Stale Cost Estimate (>180d)',
    plainLabel: 'Old Price List (>180 Days)',
  },
];

export default function BudgetScrutinyStage({
  scenario,
  classifications,
  checked,
  scrutinyResult,
  hintsRevealed,
  isPlainLanguage,
  onClassify,
  onCheckScrutiny,
  onRevealHint,
  onProceed,
  headingRef,
}) {
  const hints = scenario?.hints?.['proposal-scrutiny'] || [];
  const visibleHints = hints.slice(0, hintsRevealed);
  const items = scenario?.scrutinyItems || [];
  const proposalsById = Object.fromEntries((scenario?.proposals || []).map((p) => [p.id, p]));
  const allAnswered = items.every((item) => Boolean(classifications[item.id]));

  return (
    <section className="cb-card" aria-labelledby="cb-stage-heading">
      <div className="cb-stage-header">
        <div>
          <span className="cb-stage-kicker">Round 1 of 4 · Evidence &amp; Cost Scrutiny</span>
          <h2 id="cb-stage-heading" ref={headingRef} tabIndex="-1" className="cb-stage-title">
            {isPlainLanguage
              ? 'Check Which Ward Projects Have Checked Facts and Prices'
              : 'Scrutinise Proposal Evidence & Cost Estimates'}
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
          ? 'Before voting on the ward budget, mark whether each fictional project record is checked, needs a field check, or uses an old price list.'
          : 'Review each fictional proposal’s supporting evidence and cost schedule before allocating ward funds. Spot unverified claims and stale (>180-day) rate sheets.'}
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

      <div className="cb-evidence-list">
        {items.map((item) => {
          const proposal = proposalsById[item.proposalId];
          const chosen = classifications[item.id] || '';
          const feedback = checked
            ? scrutinyResult?.breakdown?.find((b) => b.id === item.id)
            : null;

          return (
            <fieldset key={item.id} className="cb-evidence-item">
              <legend className="cb-evidence-title">
                {item.title}{' '}
                {proposal && (
                  <span className="cb-badge cb-badge--neutral">
                    Est. ₹{proposal.estimatedCostLakhs} Lakh · {proposal.beneficiaryHouseholds} households
                  </span>
                )}
                {(item.verified !== true || item.isStale) && (
                  <span className="cb-badge cb-badge--warning">
                    <AlertTriangle size={12} aria-hidden="true" /> Flagged for Review
                  </span>
                )}
              </legend>

              <p className="cb-evidence-meta">
                {item.sourceType} · Recorded {item.recordedOn}
                {proposal ? ` · Proposal: ${selectPlainOrStandard(proposal.title, proposal.plainTitle, isPlainLanguage)}` : ''}
              </p>

              <p>{selectPlainOrStandard(item.detail, item.plainDetail, isPlainLanguage)}</p>

              <div className="cb-radio-row" role="radiogroup" aria-label={`Classify ${item.title}`}>
                {CLASSIFICATION_OPTIONS.map((opt) => {
                  const inputId = `scr-${item.id}-${opt.value}`;
                  return (
                    <label
                      key={opt.value}
                      htmlFor={inputId}
                      className={`cb-radio-pill ${chosen === opt.value ? 'cb-radio-pill--active' : ''}`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name={`scr-${item.id}`}
                        value={opt.value}
                        checked={chosen === opt.value}
                        onChange={() => onClassify(item.id, opt.value)}
                      />
                      <span>{isPlainLanguage ? opt.plainLabel : opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {feedback && (
                <div
                  className={`cb-inline-feedback ${feedback.isCorrect ? 'cb-inline-feedback--ok' : 'cb-inline-feedback--note'}`}
                  role="status"
                  aria-live="polite"
                >
                  <p>
                    <strong>{feedback.isCorrect ? 'Accurate check:' : 'Review note:'}</strong> {feedback.explanation}
                  </p>
                  <p className="cb-citation-line">Rule source: {feedback.ruleCitation}</p>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      {checked && scrutinyResult && (
        <div className="cb-summary-banner" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <span>
            Scrutiny check: {scrutinyResult.correctCount} of {scrutinyResult.total} classified accurately (
            {scrutinyResult.score}% alignment).
          </span>
        </div>
      )}

      <div className="cb-stage-actions">
        <button
          type="button"
          className="cb-btn cb-btn--secondary"
          onClick={onCheckScrutiny}
          disabled={!allAnswered}
        >
          Check Evidence Scrutiny
        </button>
        <button
          type="button"
          className="cb-btn cb-btn--primary"
          onClick={onProceed}
          disabled={!allAnswered}
        >
          Continue to Round 2 (Ward Budget Allocation)
        </button>
      </div>
    </section>
  );
}
