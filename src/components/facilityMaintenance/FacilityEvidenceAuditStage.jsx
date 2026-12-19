import { HelpCircle, ShieldAlert, CheckCircle2, Clock } from 'lucide-react';
import {
  selectPlainOrStandard,
  getStageHints,
} from '../../services/facilityMaintenanceGameService.js';

const CLASSIFICATION_OPTIONS = [
  {
    value: 'verified_field',
    label: 'Verified field / accessibility record',
    plainLabel: 'Checked report by engineer or inspector',
  },
  {
    value: 'unverified_claim',
    label: 'Unverified claim (needs field check)',
    plainLabel: 'Unchecked rumor or forward (needs check)',
  },
  {
    value: 'stale_source',
    label: 'Outdated / stale record (re-verify scope)',
    plainLabel: 'Old list that may be outdated',
  },
];

export default function FacilityEvidenceAuditStage({
  scenario,
  classifications,
  checked,
  auditResult,
  hintsRevealed,
  isPlainLanguage,
  onClassify,
  onCheckAudit,
  onRevealHint,
  onProceed,
  headingRef,
}) {
  const items = scenario.evidenceItems || [];
  const allSelected = items.every((item) => Boolean(classifications[item.id]));
  const hintsState = getStageHints(scenario, 'evidence-audit', hintsRevealed);
  const ruleMap = Object.fromEntries((scenario.ruleSources || []).map((r) => [r.id, r]));

  return (
    <section className="fm-card fm-stage" aria-labelledby="fm-stage-heading">
      <div className="fm-stage-head">
        <div>
          <p className="fm-stage-kicker">Stage 1 of 4 · Untimed Evidence Audit</p>
          <h2 id="fm-stage-heading" ref={headingRef} tabIndex={-1} className="fm-stage-title">
            {isPlainLanguage
              ? 'Check which repair reports are verified facts and which need checking'
              : 'Audit Field Evidence & Flag Unverified or Stale Claims'}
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
          ? 'Before spending ward money, read each report below and pick whether it is a checked report, an unchecked claim, or an old list.'
          : 'Before ranking repairs or allocating the ward budget, classify each incoming record so unverified forwards or stale spreadsheets do not displace verified safety hazards.'}
      </p>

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

      <div className="fm-evidence-grid">
        {items.map((item) => {
          const rule = ruleMap[item.ruleSourceId];
          const itemFeedback = auditResult?.itemResults?.find((r) => r.evidenceId === item.id);
          return (
            <fieldset key={item.id} className="fm-evidence-card" disabled={checked}>
              <legend className="fm-evidence-legend">{item.title}</legend>
              <div className="fm-evidence-badges">
                <span className="fm-badge fm-badge--neutral">{item.sourceType}</span>
                <span className="fm-badge fm-badge--neutral">
                  <Clock size={12} aria-hidden="true" /> {item.recordedOn}
                </span>
                {(!item.verified || item.isStale) && (
                  <span className="fm-badge fm-badge--warning">
                    <ShieldAlert size={12} aria-hidden="true" />
                    {item.isStale ? 'Flagged Stale' : 'Flagged Unverified'}
                  </span>
                )}
              </div>

              <p className="fm-evidence-detail">
                {selectPlainOrStandard(item.detail, item.plainDetail, isPlainLanguage)}
              </p>

              {rule && (
                <p className="fm-citation-line">
                  Rule reference: {rule.title} ({rule.jurisdiction}, {rule.sourceVersion}, effective {rule.effectiveDate})
                </p>
              )}

              <div className="fm-radio-group">
                {CLASSIFICATION_OPTIONS.map((opt) => (
                  <label key={opt.value} className="fm-radio-option">
                    <input
                      type="radio"
                      name={`ev-${item.id}`}
                      value={opt.value}
                      checked={classifications[item.id] === opt.value}
                      onChange={() => onClassify(item.id, opt.value)}
                    />
                    <span>{selectPlainOrStandard(opt.label, opt.plainLabel, isPlainLanguage)}</span>
                  </label>
                ))}
              </div>

              {checked && itemFeedback && (
                <div
                  className={`fm-inline-feedback ${
                    itemFeedback.isCorrect ? 'fm-inline-feedback--ok' : 'fm-inline-feedback--review'
                  }`}
                  role="status"
                >
                  {itemFeedback.isCorrect ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={16} aria-hidden="true" />
                  )}
                  <span>
                    <strong>{itemFeedback.isCorrect ? 'Accurate classification:' : 'Review note:'}</strong>{' '}
                    {itemFeedback.explanation}
                  </span>
                </div>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="fm-stage-actions">
        {!checked ? (
          <button
            type="button"
            className="fm-btn fm-btn--primary"
            onClick={onCheckAudit}
            disabled={!allSelected}
          >
            Check Evidence Classification
          </button>
        ) : (
          <div className="fm-action-summary">
            <span className="fm-status-pill" role="status" aria-live="polite">
              Evidence check complete: {auditResult.correctCount} of {auditResult.totalCount} classified accurately.
            </span>
            <button type="button" className="fm-btn fm-btn--primary" onClick={onProceed}>
              Continue to Stage 2: Rank &amp; Allocate Budget
            </button>
          </div>
        )}
        {!allSelected && !checked && (
          <span className="fm-muted">Classify every evidence card to continue.</span>
        )}
      </div>
    </section>
  );
}
