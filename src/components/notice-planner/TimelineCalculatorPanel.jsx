import { useState } from 'react';
import { AlertTriangle, Calendar, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';
import {
  calculateNoticeTimeline,
  evaluateRuleVerification,
  parseHolidayList,
} from '../../services/noticeDeadlinePlannerService.js';

/**
 * Stage 2: Jurisdiction-verified rule selector & configurable period calculator.
 * Never assumes a legal deadline without an explicit rule; flags stale/unverified rules.
 */
export default function TimelineCalculatorPanel({
  rules,
  challenge,
  calcInputs,
  onChangeInputs,
  onVerifyCalculation,
  calculationVerified,
  plainLanguage,
  onUseHint,
  referenceDate,
}) {
  const [hintIndex, setHintIndex] = useState(0);
  const selectedRule = rules.find((r) => r.id === calcInputs.ruleId) || null;
  const verification = evaluateRuleVerification(selectedRule, referenceDate);

  const { holidays, invalid: invalidHolidays } = parseHolidayList(calcInputs.holidaysText);

  const result = selectedRule
    ? calculateNoticeTimeline(selectedRule, {
        eventDate: calcInputs.eventDate,
        periodDays: calcInputs.periodDays,
        countingMode: calcInputs.countingMode,
        excludeStartDay: calcInputs.excludeStartDay,
        excludeSaturdays: calcInputs.excludeSaturdays,
        holidays,
        excludedGapDays: calcInputs.excludedGapDays,
        graceDays: calcInputs.graceDays,
        allowUnverifiedPreview: calcInputs.allowUnverifiedPreview,
        referenceDate,
      })
    : {
        ok: false,
        blockedReason: 'MISSING_RULE',
        error: 'Select a jurisdiction-specific rule first. Deadlines cannot be assumed without a rule.',
      };

  const handleRuleChange = (nextRuleId) => {
    const nextRule = rules.find((r) => r.id === nextRuleId);
    onChangeInputs({
      ...calcInputs,
      ruleId: nextRuleId,
      periodDays: nextRule ? nextRule.defaultPeriodDays : calcInputs.periodDays,
      countingMode: nextRule ? nextRule.countingMode : calcInputs.countingMode,
      allowUnverifiedPreview: false,
    });
  };

  const matchesChallenge = Boolean(
    result?.ok &&
      !result.isUnverifiedCalculation &&
      selectedRule?.id === challenge.expectedRuleId &&
      calcInputs.eventDate === challenge.expectedEventDate &&
      Number(calcInputs.periodDays) === challenge.expectedPeriodDays &&
      result.dueDate === challenge.expectedDueDate
  );

  const hints = challenge?.hints || [];
  const revealHint = () => {
    if (hintIndex < hints.length) {
      setHintIndex((prev) => prev + 1);
      onUseHint?.();
    }
  };

  return (
    <section className="ndp-card" aria-labelledby="ndp-calc-stage-heading">
      <h2 id="ndp-calc-stage-heading" tabIndex={-1} style={{ marginTop: 0, fontSize: '1.2rem' }}>
        Stage 2: Jurisdiction Rule Check &amp; Timeline Calculator
      </h2>
      <p style={{ marginTop: 0 }}>
        {plainLanguage ? challenge.plainLanguagePrompt : challenge.prompt}
      </p>

      {/* Hint controls */}
      {hints.length > 0 && (
        <div style={{ marginBottom: '0.85rem' }}>
          <button
            type="button"
            className="btn btn-secondary ndp-btn"
            onClick={revealHint}
            disabled={hintIndex >= hints.length}
            aria-expanded={hintIndex > 0}
          >
            <HelpCircle size={16} aria-hidden="true" />
            {hintIndex === 0
              ? 'Show hint'
              : hintIndex < hints.length
                ? `Show next hint (${hintIndex}/${hints.length})`
                : 'All hints shown'}
          </button>
          {hintIndex > 0 && (
            <div className="ndp-banner ndp-banner--info" role="status" aria-live="polite">
              <ul style={{ paddingLeft: '1.2rem', margin: 0 }}>
                {hints.slice(0, hintIndex).map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Rule Selector & Provenance */}
      <div className="ndp-field">
        <label htmlFor="ndp-rule-select">Jurisdiction-specific rule (required)</label>
        <select
          id="ndp-rule-select"
          className="ndp-select"
          value={calcInputs.ruleId}
          onChange={(e) => handleRuleChange(e.target.value)}
        >
          <option value="">-- Choose a rule (never assume a deadline) --</option>
          {rules.map((r) => (
            <option key={r.id} value={r.id}>
              {r.title} [{r.verificationStatus.toUpperCase()}]
            </option>
          ))}
        </select>
      </div>

      {selectedRule && (
        <div className="ndp-card" style={{ background: 'var(--bg-secondary)', margin: '0.75rem 0' }}>
          <div className="ndp-title-row" style={{ marginBottom: '0.45rem' }}>
            <strong>{selectedRule.title}</strong>
            <span
              className={`ndp-badge ndp-badge--${verification.status}`}
              data-testid="rule-verification-badge"
            >
              {verification.badgeLabel}
            </span>
          </div>
          <dl className="ndp-grid-2" style={{ margin: 0, fontSize: '0.88rem' }}>
            <div>
              <dt style={{ fontWeight: 700 }}>Jurisdiction</dt>
              <dd style={{ margin: 0 }}>{selectedRule.jurisdiction}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700 }}>Citation &amp; Source Version</dt>
              <dd style={{ margin: 0 }}>
                {selectedRule.citation} · Version {selectedRule.sourceVersion}
              </dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700 }}>Effective Date</dt>
              <dd style={{ margin: 0 }}>{selectedRule.effectiveDate || 'Not provided (unverified)'}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700 }}>Last Verified Date</dt>
              <dd style={{ margin: 0 }}>{selectedRule.lastVerifiedDate || 'Not verified'}</dd>
            </div>
          </dl>
          {selectedRule.sourceUrl && (
            <p style={{ margin: '0.5rem 0 0', fontSize: '0.88rem' }}>
              Official source:{' '}
              <a href={selectedRule.sourceUrl} target="_blank" rel="noopener noreferrer">
                {selectedRule.authority}
              </a>
            </p>
          )}
          {verification.warnings.length > 0 && (
            <div
              className={`ndp-banner ${verification.isUnverified ? 'ndp-banner--error' : 'ndp-banner--warning'}`}
              role="alert"
            >
              <ShieldAlert size={18} aria-hidden="true" />
              <div>
                {verification.warnings.map((w) => (
                  <p key={w} style={{ margin: 0 }}>
                    {w}
                  </p>
                ))}
              </div>
            </div>
          )}
          {verification.isUnverified && (
            <label className="ndp-checkbox-label">
              <input
                type="checkbox"
                checked={Boolean(calcInputs.allowUnverifiedPreview)}
                onChange={(e) =>
                  onChangeInputs({ ...calcInputs, allowUnverifiedPreview: e.target.checked })
                }
              />
              <span>
                Run illustrative practice preview only (acknowledging this rule is unverified and cannot set a real deadline)
              </span>
            </label>
          )}
        </div>
      )}

      {/* Configurable Period Inputs */}
      <div className="ndp-grid-2">
        <div className="ndp-field">
          <label htmlFor="ndp-event-date">Trigger event date (YYYY-MM-DD)</label>
          <input
            id="ndp-event-date"
            className="ndp-input"
            type="date"
            value={calcInputs.eventDate}
            onChange={(e) => onChangeInputs({ ...calcInputs, eventDate: e.target.value })}
          />
        </div>

        <div className="ndp-field">
          <label htmlFor="ndp-period-days">Configurable period (days)</label>
          <input
            id="ndp-period-days"
            className="ndp-input"
            type="number"
            min="1"
            max="365"
            value={calcInputs.periodDays}
            onChange={(e) => onChangeInputs({ ...calcInputs, periodDays: e.target.value })}
          />
        </div>

        <div className="ndp-field">
          <label htmlFor="ndp-counting-mode">Day-counting basis</label>
          <select
            id="ndp-counting-mode"
            className="ndp-select"
            value={calcInputs.countingMode}
            onChange={(e) => onChangeInputs({ ...calcInputs, countingMode: e.target.value })}
          >
            <option value="calendar_days">Calendar days (every day)</option>
            <option value="working_days">Working days (skip Sundays &amp; listed holidays)</option>
          </select>
        </div>

        <div className="ndp-field">
          <label htmlFor="ndp-gap-days">Excluded pause / intervening days</label>
          <input
            id="ndp-gap-days"
            className="ndp-input"
            type="number"
            min="0"
            max="180"
            value={calcInputs.excludedGapDays}
            onChange={(e) => onChangeInputs({ ...calcInputs, excludedGapDays: e.target.value })}
          />
        </div>

        <div className="ndp-field">
          <label htmlFor="ndp-holidays">Listed local holidays (YYYY-MM-DD, comma-separated)</label>
          <input
            id="ndp-holidays"
            className="ndp-input"
            type="text"
            placeholder="e.g. 2026-11-19"
            value={calcInputs.holidaysText}
            onChange={(e) => onChangeInputs({ ...calcInputs, holidaysText: e.target.value })}
          />
        </div>

        <div className="ndp-field">
          <label htmlFor="ndp-grace-days">Illustrative extra buffer days (optional)</label>
          <input
            id="ndp-grace-days"
            className="ndp-input"
            type="number"
            min="0"
            max="90"
            value={calcInputs.graceDays}
            onChange={(e) => onChangeInputs({ ...calcInputs, graceDays: e.target.value })}
          />
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
        <label className="ndp-checkbox-label">
          <input
            type="checkbox"
            checked={calcInputs.excludeStartDay}
            onChange={(e) => onChangeInputs({ ...calcInputs, excludeStartDay: e.target.checked })}
          />
          <span>Exclude trigger event day (count day 1 from next day)</span>
        </label>

        {calcInputs.countingMode === 'working_days' && (
          <label className="ndp-checkbox-label">
            <input
              type="checkbox"
              checked={Boolean(calcInputs.excludeSaturdays)}
              onChange={(e) => onChangeInputs({ ...calcInputs, excludeSaturdays: e.target.checked })}
            />
            <span>Also exclude Saturdays (5-day office week)</span>
          </label>
        )}
      </div>

      {invalidHolidays.length > 0 && (
        <div className="ndp-banner ndp-banner--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>Invalid holiday date(s): {invalidHolidays.join(', ')}. Use YYYY-MM-DD.</span>
        </div>
      )}

      {/* Result Output */}
      <div aria-live="polite" style={{ marginTop: '0.85rem' }}>
        {!result.ok ? (
          <div className="ndp-banner ndp-banner--warning" role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <div>{result.error}</div>
          </div>
        ) : (
          <div className="ndp-card" style={{ background: 'var(--bg-secondary)' }}>
            <div className="ndp-title-row">
              <h3 style={{ margin: 0, fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Calendar size={18} aria-hidden="true" />
                Calculated Timeline Date: {result.dueDate}
              </h3>
              {result.isUnverifiedCalculation && (
                <span className="ndp-badge ndp-badge--unverified">UNVERIFIED ILLUSTRATIVE PREVIEW</span>
              )}
            </div>

            {result.nextOpenDay && (
              <p style={{ margin: '0.45rem 0', fontWeight: 600 }}>
                Next open office day (if closed on {result.dueDate}): {result.nextOpenDay}
              </p>
            )}

            <ol className="ndp-timeline-list">
              {result.timelineMilestones.map((m) => (
                <li key={m.id}>
                  <strong>{m.date} — {m.label}:</strong> {m.detail}
                </li>
              ))}
            </ol>

            <details style={{ marginTop: '0.5rem' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
                Calculation assumptions &amp; rule caveats
              </summary>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.4rem' }}>
                {result.assumptions.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
              <ul style={{ paddingLeft: '1.25rem', marginTop: '0.4rem' }}>
                {result.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </details>
          </div>
        )}
      </div>

      {/* Confirm & Check Stage 2 */}
      <div className="ndp-actions">
        <button
          type="button"
          className="btn btn-primary ndp-btn"
          disabled={!result.ok || result.isUnverifiedCalculation}
          onClick={() => onVerifyCalculation(result, matchesChallenge)}
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          Confirm timeline &amp; continue to branching decisions
        </button>
        {result.ok && result.isUnverifiedCalculation && (
          <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Switch to a verified jurisdiction rule before confirming your scenario timeline.
          </span>
        )}
      </div>

      {calculationVerified && (
        <div className="ndp-banner ndp-banner--ok" role="status" aria-live="polite">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>Timeline confirmed ({result.dueDate}).</strong> {challenge.explain}{' '}
            <em>Evidence:</em> {challenge.evidenceRef} · <em>Source:</em> {challenge.ruleCitation}
          </div>
        </div>
      )}
    </section>
  );
}
