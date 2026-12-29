/**
 * @file CasePanels.jsx
 * @description Accessible panel components for the Electricity Billing Dispute
 * and Meter Testing Case Manager (#7283). Renders all dynamic text safely as
 * React children and restricts external links to verified HTTPS URLs.
 */

import { useMemo, useState } from 'react';
import { EmptyState } from '../../components/common/AsyncStatePanel.jsx';
import {
  DISPUTE_TYPE_META,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  buildCorrectionDraft,
  buildPreparationNote,
  compareJurisdictions,
  evaluateSourceFreshness,
  exportCaseLogsCsv,
  exportCaseLogsJson,
  getSourceById,
} from './engine.js';
import {
  detectSensitivePatterns,
  safeHttpsUrl,
  sanitizeCaseLogForStorage,
} from './privacy.js';
import {
  ARREAR_CONTINUITY_OPTIONS,
  CASE_STAGES,
  CORRECTION_ISSUE_TYPES,
  READING_TYPES,
  validateCaseLogEntry,
  validateCorrectionDraft,
} from './schema.js';

const READING_TYPE_LABELS = {
  actual: 'Actual meter reading',
  estimated_or_provisional: 'Estimated / Provisional',
  door_locked: 'Door-locked / Inaccessible',
  average_billed: 'Average-billed',
  missing_on_bill: 'Missing / unclear on bill',
};

const STAGE_LABELS = {
  bill_review_draft: 'Draft / Reviewing bill',
  utility_complaint_filed: 'DISCOM complaint filed',
  check_meter_or_test_pending: 'Check meter / test pending',
  cgrf_petition_pending: 'CGRF petition pending',
  ombudsman_appeal_pending: 'Ombudsman appeal pending',
  sec127_appeal_pending: 'Sec. 127 appeal pending',
  special_court_track: 'Special Court track',
  resolved_or_closed: 'Resolved / closed',
};

const CONTINUITY_LABELS = {
  not_applicable: 'Not applicable',
  continuously_shown: 'Yes — shown continuously on every bill',
  not_continuously_shown: 'No — omitted or newly surfaced',
  unknown: 'Unknown — need to inspect old bills',
};

const CORRECTION_LABELS = {
  broken_official_link: 'Broken or moved official link',
  outdated_regulation_or_deadline: 'Outdated regulation or deadline',
  wrong_discom_or_cgrf_routing: 'Wrong DISCOM / CGRF routing',
  missing_state_profile: 'Missing State / UT profile',
  conflicting_rule_value: 'Conflicting rule values',
  accessibility_or_clarity_issue: 'Accessibility or plain-language issue',
};

function triggerTextDownload(filename, content, mimeType) {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || !URL.createObjectURL) {
    return false;
  }
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
  return true;
}

export function FreshnessBadge({ freshness }) {
  const statusKey = freshness?.freshness || 'missing';
  const label = freshness?.badgeLabel || 'Unverified';
  return (
    <span className={`ebdm-badge ebdm-badge--${statusKey}`}>
      {label}
    </span>
  );
}

export function SourceLinkCard({ source, referenceDate }) {
  if (!source) {
    return (
      <div className="ebdm-item">
        <strong>Source unavailable</strong>
        <p className="ebdm-muted">No verified source record attached.</p>
      </div>
    );
  }
  const freshness = evaluateSourceFreshness(source, referenceDate);
  const href = safeHttpsUrl(freshness.safeUrl || source.sourceUrl);

  return (
    <div className="ebdm-item">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <strong>{source.title}</strong>
        <FreshnessBadge freshness={freshness} />
      </div>
      <div className="ebdm-meta-row">
        <span>Authority: {source.authority}</span>
        <span>Jurisdiction: {source.jurisdiction}</span>
        {source.clauseRef && <span>Clause: {source.clauseRef}</span>}
        <span>Last verified: {source.lastVerifiedDate || 'Not verified'}</span>
      </div>
      {source.notes && <p className="ebdm-muted" style={{ margin: '0.4rem 0 0' }}>{source.notes}</p>}
      {freshness.warning && (
        <p className="ebdm-muted" style={{ margin: '0.35rem 0 0', fontWeight: 600 }}>
          Note: {freshness.warning}
        </p>
      )}
      <div style={{ marginTop: '0.45rem' }}>
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer">
            Open official source (opens new tab)
          </a>
        ) : (
          <span className="ebdm-muted">Direct verified URL unavailable — check your SERC / DISCOM portal directly.</span>
        )}
      </div>
    </div>
  );
}

export function RoutingAndDeadlinesPanel({ route }) {
  return (
    <div>
      {route.alerts.map((alert) => {
        const src = getSourceById(alert.sourceId);
        return (
          <div
            key={alert.id}
            className={`ebdm-banner ${alert.severity === 'critical' ? 'ebdm-banner--critical' : 'ebdm-banner--warning'}`}
            role={alert.severity === 'critical' ? 'alert' : 'status'}
          >
            <strong>{alert.title}</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{alert.detail}</p>
            {src && (
              <p className="ebdm-muted" style={{ margin: '0.25rem 0 0' }}>
                Source: {src.title} ({src.clauseRef})
              </p>
            )}
          </div>
        );
      })}

      <section className="ebdm-card" aria-labelledby="ebdm-routing-heading">
        <h2 id="ebdm-routing-heading">Authority & DISCOM Routing ({route.profile.name})</h2>
        <div className="ebdm-kpi-row">
          <div className="ebdm-kpi">
            <span className="ebdm-kpi__label">Regulator</span>
            <span className="ebdm-kpi__value" style={{ fontSize: '1rem' }}>{route.profile.regulator}</span>
          </div>
          <div className="ebdm-kpi">
            <span className="ebdm-kpi__label">Selected DISCOM</span>
            <span className="ebdm-kpi__value" style={{ fontSize: '1rem' }}>{route.discom.name}</span>
          </div>
          <div className="ebdm-kpi">
            <span className="ebdm-kpi__label">Statutory Track</span>
            <span className="ebdm-kpi__value" style={{ fontSize: '1rem' }}>
              {route.statutoryTrack === 'consumer_cgrf'
                ? 'Consumer / CGRF / Ombudsman'
                : route.statutoryTrack === 'sec126_appellate'
                  ? 'Sec. 126 → Sec. 127 Appeal'
                  : 'Sec. 135 Special Court'}
            </span>
          </div>
          <div className="ebdm-kpi">
            <span className="ebdm-kpi__label">Profile Status</span>
            <FreshnessBadge freshness={evaluateSourceFreshness(route.discomSource, route.referenceDate)} />
          </div>
        </div>
        <p className="ebdm-muted">
          <strong>Meter testing rule:</strong> {route.profile.meterTestingNote}
        </p>
        <p className="ebdm-muted">
          <strong>Security deposit note:</strong> {route.profile.securityDepositMultiplierNote}
        </p>
        {route.profile.unverifiedGaps.length > 0 && (
          <div className="ebdm-banner ebdm-banner--warning">
            <strong>Items intentionally left unverified (no invented values):</strong>
            <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
              {route.profile.unverifiedGaps.map((gap) => (
                <li key={gap}>{gap}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="ebdm-card" aria-labelledby="ebdm-deadlines-heading">
        <h2 id="ebdm-deadlines-heading">Transparent Sourced Deadlines</h2>
        <p className="ebdm-muted">
          Enter an optional complaint, notice, or CGRF order date in Case Setup above to compute target calendar dates.
          Dates use calendar UTC arithmetic; confirm local public-holiday rules with your authority.
        </p>
        <ul className="ebdm-list">
          {route.deadlines.map((dl) => {
            const href = dl.source ? safeHttpsUrl(dl.source.sourceUrl) : '';
            return (
              <li key={dl.id} className="ebdm-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', justifyContent: 'space-between' }}>
                  <strong>{dl.label}</strong>
                  <FreshnessBadge freshness={dl.freshness} />
                </div>
                <p style={{ margin: '0.3rem 0' }}>
                  <strong>Window:</strong> {dl.durationText}
                  {dl.dueDate && (
                    <span> — <strong>Estimated target date:</strong> {dl.dueDate}</span>
                  )}
                </p>
                {dl.notes && <p className="ebdm-muted" style={{ margin: '0.2rem 0' }}>{dl.notes}</p>}
                {dl.conflictNote && (
                  <p className="ebdm-error-text" style={{ marginTop: '0.25rem' }}>
                    {dl.conflictNote}
                  </p>
                )}
                <div className="ebdm-meta-row">
                  <span>Trigger: {dl.triggerLabel || 'See order/notice'}</span>
                  <span>Clause: {dl.clauseRef}</span>
                  <span>Last verified: {dl.source?.lastVerifiedDate || 'Not verified'}</span>
                  {href && (
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      Official source
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ebdm-card" aria-labelledby="ebdm-steps-heading">
        <h2 id="ebdm-steps-heading">Recommended Escalation Path</h2>
        <ol style={{ paddingLeft: '1.25rem', display: 'grid', gap: '0.55rem' }}>
          {route.escalationSteps.map((step) => (
            <li key={step.step}>
              <strong>{step.title}</strong> ({step.ref}) — {step.desc}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

export function BillComparisonPanel({
  billInput,
  onChangeBillInput,
  analysis,
  onLoadSample,
  onClearBill,
  referenceDate,
}) {
  const errors = analysis.errors || {};

  const updateField = (field, value) => {
    onChangeBillInput({ ...billInput, [field]: value });
  };

  const updateMonthAmount = (idx, value) => {
    const next = [...billInput.previousMonthlyAmounts];
    next[idx] = value;
    onChangeBillInput({ ...billInput, previousMonthlyAmounts: next });
  };

  const updateMonthUnits = (idx, value) => {
    const next = [...billInput.previousMonthlyUnits];
    next[idx] = value;
    onChangeBillInput({ ...billInput, previousMonthlyUnits: next });
  };

  return (
    <section className="ebdm-card" aria-labelledby="ebdm-compare-heading">
      <h2 id="ebdm-compare-heading">Bill Comparison & Sec. 56(1) Deposit-Under-Protest Analyzer</h2>
      <p className="ebdm-muted">
        Compare your disputed bill against the preceding 6 months of paid bills. Missing months are never guessed —
        the statutory Sec. 56(1) proviso cap appears only when all 6 prior monthly amounts are entered.
      </p>

      <div className="ebdm-actions ebdm-no-print" style={{ marginTop: 0, marginBottom: '1rem' }}>
        <button type="button" className="ebdm-btn" onClick={onLoadSample}>
          Load Synthetic Example
        </button>
        <button type="button" className="ebdm-btn" onClick={onClearBill}>
          Clear Bill Inputs
        </button>
      </div>

      <div className="ebdm-grid">
        <div className="ebdm-field">
          <label htmlFor="ebdm-current-amount">Disputed Bill Amount (₹)</label>
          <input
            id="ebdm-current-amount"
            className="ebdm-input"
            type="text"
            inputMode="decimal"
            value={billInput.currentBillAmount}
            onChange={(e) => updateField('currentBillAmount', e.target.value)}
            aria-invalid={Boolean(errors.currentBillAmount)}
            aria-describedby={errors.currentBillAmount ? 'err-current-amount' : undefined}
            placeholder="e.g. 6400"
          />
          {errors.currentBillAmount && <p id="err-current-amount" className="ebdm-error-text">{errors.currentBillAmount}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-current-units">Disputed Units (kWh)</label>
          <input
            id="ebdm-current-units"
            className="ebdm-input"
            type="text"
            inputMode="decimal"
            value={billInput.currentUnitsKwh}
            onChange={(e) => updateField('currentUnitsKwh', e.target.value)}
            aria-invalid={Boolean(errors.currentUnitsKwh)}
            aria-describedby={errors.currentUnitsKwh ? 'err-current-units' : undefined}
            placeholder="e.g. 720"
          />
          {errors.currentUnitsKwh && <p id="err-current-units" className="ebdm-error-text">{errors.currentUnitsKwh}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-cycle-days">Billing Cycle Days</label>
          <input
            id="ebdm-cycle-days"
            className="ebdm-input"
            type="text"
            inputMode="numeric"
            value={billInput.billingCycleDays}
            onChange={(e) => updateField('billingCycleDays', e.target.value)}
            aria-invalid={Boolean(errors.billingCycleDays)}
            aria-describedby={errors.billingCycleDays ? 'err-cycle-days' : undefined}
            placeholder="30"
          />
          {errors.billingCycleDays && <p id="err-cycle-days" className="ebdm-error-text">{errors.billingCycleDays}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-reading-type">Reading Type on Bill</label>
          <select
            id="ebdm-reading-type"
            className="ebdm-select"
            value={billInput.readingType}
            onChange={(e) => updateField('readingType', e.target.value)}
          >
            {READING_TYPES.map((rt) => (
              <option key={rt} value={rt}>{READING_TYPE_LABELS[rt]}</option>
            ))}
          </select>
        </div>
      </div>

      <h3 style={{ marginTop: '1.15rem' }}>Previous 6 Months Paid Amounts (₹) — for Sec. 56(1) Average</h3>
      <div className="ebdm-grid--months">
        {billInput.previousMonthlyAmounts.map((val, idx) => {
          const errKey = `previousMonthlyAmounts_${idx}`;
          return (
            <div className="ebdm-field" key={errKey}>
              <label htmlFor={`ebdm-prev-amt-${idx}`}>Month {idx + 1} (₹)</label>
              <input
                id={`ebdm-prev-amt-${idx}`}
                className="ebdm-input"
                type="text"
                inputMode="decimal"
                value={val}
                onChange={(e) => updateMonthAmount(idx, e.target.value)}
                aria-invalid={Boolean(errors[errKey])}
                placeholder="Optional"
              />
              {errors[errKey] && <p className="ebdm-error-text">{errors[errKey]}</p>}
            </div>
          );
        })}
      </div>

      <h3 style={{ marginTop: '1.15rem' }}>Previous 6 Months Units (kWh, optional)</h3>
      <div className="ebdm-grid--months">
        {billInput.previousMonthlyUnits.map((val, idx) => {
          const errKey = `previousMonthlyUnits_${idx}`;
          return (
            <div className="ebdm-field" key={errKey}>
              <label htmlFor={`ebdm-prev-kwh-${idx}`}>Month {idx + 1} (kWh)</label>
              <input
                id={`ebdm-prev-kwh-${idx}`}
                className="ebdm-input"
                type="text"
                inputMode="decimal"
                value={val}
                onChange={(e) => updateMonthUnits(idx, e.target.value)}
                aria-invalid={Boolean(errors[errKey])}
                placeholder="Optional"
              />
              {errors[errKey] && <p className="ebdm-error-text">{errors[errKey]}</p>}
            </div>
          );
        })}
      </div>

      <h3 style={{ marginTop: '1.15rem' }}>Disconnection Notice & Old Arrears Check (optional)</h3>
      <div className="ebdm-grid">
        <div className="ebdm-field">
          <label htmlFor="ebdm-notice-date">Notice Received Date</label>
          <input
            id="ebdm-notice-date"
            className="ebdm-input"
            type="date"
            value={billInput.noticeReceivedDate}
            onChange={(e) => updateField('noticeReceivedDate', e.target.value)}
            aria-invalid={Boolean(errors.noticeReceivedDate)}
          />
          {errors.noticeReceivedDate && <p className="ebdm-error-text">{errors.noticeReceivedDate}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-cutoff-date">Proposed Disconnection Date</label>
          <input
            id="ebdm-cutoff-date"
            className="ebdm-input"
            type="date"
            value={billInput.proposedDisconnectionDate}
            onChange={(e) => updateField('proposedDisconnectionDate', e.target.value)}
            aria-invalid={Boolean(errors.proposedDisconnectionDate)}
          />
          {errors.proposedDisconnectionDate && <p className="ebdm-error-text">{errors.proposedDisconnectionDate}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-arrear-date">Old Arrear First-Due Date</label>
          <input
            id="ebdm-arrear-date"
            className="ebdm-input"
            type="date"
            value={billInput.arrearFirstDueDate}
            onChange={(e) => updateField('arrearFirstDueDate', e.target.value)}
            aria-invalid={Boolean(errors.arrearFirstDueDate)}
          />
          {errors.arrearFirstDueDate && <p className="ebdm-error-text">{errors.arrearFirstDueDate}</p>}
        </div>

        <div className="ebdm-field">
          <label htmlFor="ebdm-arrear-cont">Continuously Shown on Every Bill?</label>
          <select
            id="ebdm-arrear-cont"
            className="ebdm-select"
            value={billInput.arrearContinuity}
            onChange={(e) => updateField('arrearContinuity', e.target.value)}
          >
            {ARREAR_CONTINUITY_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>{CONTINUITY_LABELS[opt]}</option>
            ))}
          </select>
        </div>
      </div>

      <hr style={{ margin: '1.25rem 0', borderColor: 'var(--ebdm-border)' }} />

      {analysis.status === 'validation_error' && (
        <div className="ebdm-banner ebdm-banner--critical" role="alert">
          <strong>Please fix the highlighted input errors above before reviewing results.</strong>
        </div>
      )}

      {analysis.status === 'empty' && (
        <EmptyState
          compact
          title="No bill comparison data entered yet"
          message="Enter your disputed bill amount, prior monthly bills, or notice dates above — or click Load Synthetic Example to explore how the calculations work."
          actionLabel="Load Synthetic Example"
          onAction={onLoadSample}
        />
      )}

      {analysis.status === 'analyzed' && (
        <div aria-live="polite">
          <h3>Comparison Results (as of {referenceDate})</h3>
          <div className="ebdm-kpi-row">
            <div className="ebdm-kpi">
              <span className="ebdm-kpi__label">Disputed Bill</span>
              <span className="ebdm-kpi__value">
                {analysis.currentAmount !== null ? `₹${analysis.currentAmount.toFixed(2)}` : 'Not entered'}
              </span>
            </div>
            <div className="ebdm-kpi">
              <span className="ebdm-kpi__label">Avg Paid ({analysis.monthsProvided}/6 mo)</span>
              <span className="ebdm-kpi__value">
                {analysis.avgAmountPaid !== null ? `₹${analysis.avgAmountPaid.toFixed(2)}` : 'Not entered'}
              </span>
            </div>
            <div className="ebdm-kpi">
              <span className="ebdm-kpi__label">Change vs Average</span>
              <span className="ebdm-kpi__value">
                {analysis.amountDeltaPercent !== null
                  ? `${analysis.amountDeltaPercent >= 0 ? '+' : ''}${analysis.amountDeltaPercent}%`
                  : 'N/A'}
              </span>
            </div>
            <div className="ebdm-kpi">
              <span className="ebdm-kpi__label">Effective Rate / kWh</span>
              <span className="ebdm-kpi__value">
                {analysis.effectiveRatePerUnit !== null ? `₹${analysis.effectiveRatePerUnit.toFixed(2)}` : 'N/A'}
              </span>
            </div>
          </div>

          {analysis.protestDeposit && (
            <div
              className={`ebdm-banner ${analysis.protestDeposit.completeSixMonths ? 'ebdm-banner--privacy' : 'ebdm-banner--warning'}`}
              role="status"
            >
              <strong>
                {analysis.protestDeposit.completeSixMonths
                  ? `Sec. 56(1) Deposit-Under-Protest Cap: ₹${analysis.protestDeposit.exactStatutoryCap.toFixed(2)}`
                  : 'Incomplete 6-Month History — Exact Sec. 56(1) Cap Pending'}
              </strong>
              <p style={{ margin: '0.25rem 0 0' }}>{analysis.protestDeposit.explanation}</p>
            </div>
          )}

          {analysis.disconnectionCheck && (
            <div
              className={`ebdm-banner ${analysis.disconnectionCheck.noticeSufficient === false ? 'ebdm-banner--critical' : 'ebdm-banner--independent'}`}
              role="status"
            >
              <strong>Sec. 56(1) Disconnection Notice Check</strong>
              <p style={{ margin: '0.25rem 0 0' }}>{analysis.disconnectionCheck.summary}</p>
            </div>
          )}

          {analysis.arrearLimitationCheck && (
            <div
              className={`ebdm-banner ${analysis.arrearLimitationCheck.assessment === 'potentially_barred' ? 'ebdm-banner--warning' : 'ebdm-banner--independent'}`}
              role="status"
            >
              <strong>Sec. 56(2) Two-Year Limitation Check</strong>
              <p style={{ margin: '0.25rem 0 0' }}>{analysis.arrearLimitationCheck.summary}</p>
            </div>
          )}

          {analysis.dataGaps.length > 0 && (
            <div className="ebdm-banner ebdm-banner--warning">
              <strong>Data Gaps (no values invented):</strong>
              <ul style={{ margin: '0.35rem 0 0', paddingLeft: '1.25rem' }}>
                {analysis.dataGaps.map((gap) => <li key={gap}>{gap}</li>)}
              </ul>
            </div>
          )}

          {analysis.findings.length > 0 && (
            <ul className="ebdm-list">
              {analysis.findings.map((finding) => {
                const src = getSourceById(finding.sourceId);
                return (
                  <li key={finding.id} className="ebdm-item">
                    <strong>{finding.title}</strong>
                    <p style={{ margin: '0.25rem 0' }}>{finding.detail}</p>
                    {src && (
                      <p className="ebdm-muted" style={{ margin: 0 }}>
                        Basis: {src.title} ({src.clauseRef})
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

export function EvidenceAndDraftPanel({
  route,
  analysis,
  checkedChecklistIds,
  onToggleChecklist,
}) {
  const [userSummary, setUserSummary] = useState('');
  const [copyFeedback, setCopyFeedback] = useState('');

  const sensitiveFindings = useMemo(
    () => detectSensitivePatterns(userSummary),
    [userSummary]
  );

  const readyCount = route.evidenceChecklist.filter((i) => checkedChecklistIds.includes(i.id)).length;
  const pct = route.evidenceChecklist.length > 0
    ? Math.round((readyCount / route.evidenceChecklist.length) * 100)
    : 0;

  const draftText = useMemo(
    () =>
      buildPreparationNote({
        route,
        analysis,
        checkedChecklistIds,
        userSummary,
      }),
    [route, analysis, checkedChecklistIds, userSummary]
  );

  const handleCopy = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(draftText);
        setCopyFeedback('Redacted draft copied to clipboard.');
      } else {
        setCopyFeedback('Clipboard unavailable — select and copy text from the box below.');
      }
    } catch {
      setCopyFeedback('Clipboard permission denied — select and copy text manually.');
    }
  };

  const handleDownload = () => {
    const ok = triggerTextDownload('electricity-dispute-draft.txt', draftText, 'text/plain;charset=utf-8');
    setCopyFeedback(ok ? 'Downloaded electricity-dispute-draft.txt.' : 'Download unavailable in this browser.');
  };

  return (
    <div>
      <section className="ebdm-card" aria-labelledby="ebdm-evidence-heading">
        <h2 id="ebdm-evidence-heading">
          Evidence Checklist ({readyCount}/{route.evidenceChecklist.length} ready — {pct}%)
        </h2>
        <div
          className="ebdm-progress"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Evidence checklist progress"
        >
          <div className="ebdm-progress__bar" style={{ width: `${pct}%` }} />
        </div>
        <ul className="ebdm-list">
          {route.evidenceChecklist.map((item) => {
            const checked = checkedChecklistIds.includes(item.id);
            return (
              <li key={item.id} className="ebdm-item">
                <label className="ebdm-check-row">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(item.id)}
                  />
                  <div>
                    <strong>{item.label}</strong>{' '}
                    <span className={`ebdm-badge ${item.required ? 'ebdm-badge--partial' : 'ebdm-badge--fresh'}`}>
                      {item.required ? 'Core' : 'Optional'}
                    </span>
                    <div className="ebdm-meta-row">
                      <span>Privacy tip: {item.privacyTip}</span>
                      {item.source && <span>Source: {item.source.clauseRef}</span>}
                    </div>
                  </div>
                </label>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="ebdm-card" aria-labelledby="ebdm-draft-heading">
        <h2 id="ebdm-draft-heading">Redacted Preparation Note (Self-Filing Only)</h2>
        <p className="ebdm-muted">
          Write a brief issue summary without entering CA/consumer numbers, phone numbers, Aadhaar, OTPs, or UPI IDs.
          Sensitive patterns are automatically redacted in the preview below.
        </p>

        <div className="ebdm-field">
          <label htmlFor="ebdm-user-summary">Issue Summary (auto-redacted)</label>
          <textarea
            id="ebdm-user-summary"
            className="ebdm-textarea"
            value={userSummary}
            onChange={(e) => setUserSummary(e.target.value)}
            placeholder="Example: Domestic bill jumped 2.5x despite same usage; meter appears to run fast."
          />
        </div>

        {sensitiveFindings.length > 0 && (
          <div className="ebdm-banner ebdm-banner--privacy" role="status">
            <strong>Privacy Shield Active:</strong> Redacted detected {sensitiveFindings.join(', ')} in the draft preview.
          </div>
        )}

        <pre className="ebdm-pre" aria-label="Redacted preparation note preview">{draftText}</pre>

        <div className="ebdm-actions ebdm-no-print">
          <button type="button" className="ebdm-btn ebdm-btn--primary" onClick={handleCopy}>
            Copy Redacted Draft
          </button>
          <button type="button" className="ebdm-btn" onClick={handleDownload}>
            Download .txt Draft
          </button>
          <button type="button" className="ebdm-btn" onClick={() => typeof window !== 'undefined' && window.print()}>
            Print Summary
          </button>
        </div>
        {copyFeedback && (
          <p className="ebdm-success-text" role="status" aria-live="polite" style={{ marginTop: '0.5rem' }}>
            {copyFeedback}
          </p>
        )}
      </section>
    </div>
  );
}

export function EscalationAndCaseLogPanel({
  route,
  caseLogs,
  onAddCaseLog,
  onUpdateStage,
  onDeleteCaseLog,
  referenceDate,
}) {
  const [shortLabel, setShortLabel] = useState('');
  const [stage, setStage] = useState('bill_review_draft');
  const [triggerDate, setTriggerDate] = useState(referenceDate);
  const [nextDeadlineDate, setNextDeadlineDate] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState('');

  const sensitiveNotes = useMemo(
    () => detectSensitivePatterns(`${shortLabel} ${notes}`),
    [shortLabel, notes]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    const candidate = {
      shortLabel,
      disputeType: route.disputeMeta.id,
      stage,
      triggerDate,
      nextDeadlineDate,
      notes,
    };
    const check = validateCaseLogEntry(candidate);
    if (!check.valid) {
      setErrors(check.errors);
      setFeedback('');
      return;
    }

    const sanitized = sanitizeCaseLogForStorage({
      id: `case-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      shortLabel,
      stateId: route.profile.id,
      discomId: route.discom.id,
      disputeType: route.disputeMeta.id,
      stage,
      triggerDate,
      nextDeadlineDate,
      notes,
      updatedAt: new Date().toISOString().slice(0, 10),
    });

    onAddCaseLog(sanitized);
    setShortLabel('');
    setNextDeadlineDate('');
    setNotes('');
    setErrors({});
    setFeedback('Saved locally in browser (sensitive identifiers redacted if detected).');
  };

  const handleExportCsv = () => {
    const csv = exportCaseLogsCsv(caseLogs);
    const ok = triggerTextDownload('electricity-case-log.csv', csv, 'text/csv;charset=utf-8');
    setFeedback(ok ? 'Exported sanitized CSV (formula-injection protected).' : 'Export unavailable in this environment.');
  };

  const handleExportJson = () => {
    const json = exportCaseLogsJson(caseLogs);
    const ok = triggerTextDownload('electricity-case-log.json', json, 'application/json;charset=utf-8');
    setFeedback(ok ? 'Exported sanitized JSON.' : 'Export unavailable in this environment.');
  };

  return (
    <div>
      <section className="ebdm-card" aria-labelledby="ebdm-log-form-heading">
        <h2 id="ebdm-log-form-heading">Local Case Tracker (Stored Only on This Device)</h2>
        <p className="ebdm-muted">
          Track dates and escalation milestones without storing consumer numbers, tickets, or bank details.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="ebdm-grid">
            <div className="ebdm-field">
              <label htmlFor="ebdm-log-label">Short Case Label</label>
              <input
                id="ebdm-log-label"
                className="ebdm-input"
                type="text"
                value={shortLabel}
                onChange={(e) => setShortLabel(e.target.value)}
                aria-invalid={Boolean(errors.shortLabel)}
                placeholder="e.g. Oct bill spike review"
              />
              {errors.shortLabel && <p className="ebdm-error-text">{errors.shortLabel}</p>}
            </div>

            <div className="ebdm-field">
              <label htmlFor="ebdm-log-stage">Current Stage</label>
              <select
                id="ebdm-log-stage"
                className="ebdm-select"
                value={stage}
                onChange={(e) => setStage(e.target.value)}
              >
                {CASE_STAGES.map((st) => (
                  <option key={st} value={st}>{STAGE_LABELS[st]}</option>
                ))}
              </select>
            </div>

            <div className="ebdm-field">
              <label htmlFor="ebdm-log-trigger">Complaint / Notice Date</label>
              <input
                id="ebdm-log-trigger"
                className="ebdm-input"
                type="date"
                value={triggerDate}
                onChange={(e) => setTriggerDate(e.target.value)}
                aria-invalid={Boolean(errors.triggerDate)}
              />
              {errors.triggerDate && <p className="ebdm-error-text">{errors.triggerDate}</p>}
            </div>

            <div className="ebdm-field">
              <label htmlFor="ebdm-log-next">Next Review Date (optional)</label>
              <input
                id="ebdm-log-next"
                className="ebdm-input"
                type="date"
                value={nextDeadlineDate}
                onChange={(e) => setNextDeadlineDate(e.target.value)}
                aria-invalid={Boolean(errors.nextDeadlineDate)}
              />
              {errors.nextDeadlineDate && <p className="ebdm-error-text">{errors.nextDeadlineDate}</p>}
            </div>
          </div>

          <div className="ebdm-field" style={{ marginTop: '0.75rem' }}>
            <label htmlFor="ebdm-log-notes">Notes (auto-redacted before saving)</label>
            <textarea
              id="ebdm-log-notes"
              className="ebdm-textarea"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Summary of steps taken without personal/account identifiers."
            />
          </div>

          {sensitiveNotes.length > 0 && (
            <div className="ebdm-banner ebdm-banner--privacy" role="status" style={{ marginTop: '0.6rem' }}>
              <strong>Privacy Shield:</strong> Detected {sensitiveNotes.join(', ')} will be redacted before saving.
            </div>
          )}

          <div className="ebdm-actions ebdm-no-print">
            <button type="submit" className="ebdm-btn ebdm-btn--primary">
              Add Local Case Entry
            </button>
            {caseLogs.length > 0 && (
              <>
                <button type="button" className="ebdm-btn" onClick={handleExportCsv}>
                  Export CSV
                </button>
                <button type="button" className="ebdm-btn" onClick={handleExportJson}>
                  Export JSON
                </button>
              </>
            )}
          </div>
          {feedback && <p className="ebdm-success-text" role="status" aria-live="polite">{feedback}</p>}
        </form>
      </section>

      <section className="ebdm-card" aria-labelledby="ebdm-saved-logs-heading">
        <h3 id="ebdm-saved-logs-heading">Saved Local Case Entries ({caseLogs.length})</h3>
        {caseLogs.length === 0 ? (
          <EmptyState
            compact
            title="No local case entries saved yet"
            message="Add an entry above to track your DISCOM complaint, check-meter window, CGRF petition, or Ombudsman appeal date locally."
          />
        ) : (
          <ul className="ebdm-list">
            {caseLogs.map((entry) => (
              <li key={entry.id} className="ebdm-item">
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{entry.shortLabel}</strong>
                  <span className="ebdm-badge ebdm-badge--partial">
                    {DISPUTE_TYPE_META[entry.disputeType]?.label || entry.disputeType}
                  </span>
                </div>
                <div className="ebdm-meta-row">
                  <span>State: {entry.stateId}</span>
                  <span>DISCOM: {entry.discomId}</span>
                  <span>Trigger: {entry.triggerDate}</span>
                  {entry.nextDeadlineDate && <span>Next review: {entry.nextDeadlineDate}</span>}
                </div>
                {entry.notes && <p style={{ margin: '0.4rem 0' }}>{entry.notes}</p>}
                <div className="ebdm-actions ebdm-no-print">
                  <label htmlFor={`stage-${entry.id}`} className="ebdm-sr-only">Update stage for {entry.shortLabel}</label>
                  <select
                    id={`stage-${entry.id}`}
                    className="ebdm-select"
                    style={{ width: 'auto', minWidth: '210px' }}
                    value={entry.stage}
                    onChange={(e) => onUpdateStage(entry.id, e.target.value)}
                  >
                    {CASE_STAGES.map((st) => (
                      <option key={st} value={st}>{STAGE_LABELS[st]}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="ebdm-btn ebdm-btn--danger"
                    onClick={() => onDeleteCaseLog(entry.id)}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function StateComparisonPanel({ defaultLeftStateId }) {
  const [leftId, setLeftId] = useState(defaultLeftStateId || 'maharashtra');
  const [rightId, setRightId] = useState(defaultLeftStateId === 'delhi' ? 'uttar_pradesh' : 'delhi');

  const comparison = useMemo(
    () => compareJurisdictions(leftId, rightId),
    [leftId, rightId]
  );

  return (
    <section className="ebdm-card" aria-labelledby="ebdm-compare-states-heading">
      <h2 id="ebdm-compare-states-heading">Side-by-Side Jurisdiction Comparison</h2>
      <p className="ebdm-muted">
        Unverified fields stay marked &ldquo;Not verified (check SERC)&rdquo; rather than copying another State’s rule.
      </p>

      <div className="ebdm-grid" style={{ marginBottom: '1rem' }}>
        <div className="ebdm-field">
          <label htmlFor="ebdm-cmp-left">First State / UT</label>
          <select id="ebdm-cmp-left" className="ebdm-select" value={leftId} onChange={(e) => setLeftId(e.target.value)}>
            {STATE_PROFILES.map((st) => (
              <option key={st.id} value={st.id}>{st.name}</option>
            ))}
          </select>
        </div>
        <div className="ebdm-field">
          <label htmlFor="ebdm-cmp-right">Second State / UT</label>
          <select id="ebdm-cmp-right" className="ebdm-select" value={rightId} onChange={(e) => setRightId(e.target.value)}>
            {STATE_PROFILES.map((st) => (
              <option key={st.id} value={st.id}>{st.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="ebdm-table-wrap">
        <table className="ebdm-table">
          <thead>
            <tr>
              <th scope="col">Rule / Metric</th>
              <th scope="col">{comparison.left.name}</th>
              <th scope="col">{comparison.right.name}</th>
            </tr>
          </thead>
          <tbody>
            {comparison.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                <td>{row.left}</td>
                <td>{row.right}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function SourcesAndGapsPanel({ stateId, referenceDate }) {
  const [filter, setFilter] = useState('all');
  const [issueType, setIssueType] = useState('outdated_regulation_or_deadline');
  const [summary, setSummary] = useState('');
  const [officialReferenceUrl, setOfficialReferenceUrl] = useState('');
  const [draftErrors, setDraftErrors] = useState({});
  const [generatedDraft, setGeneratedDraft] = useState(null);

  const filteredSources = useMemo(() => {
    return OFFICIAL_SOURCES.filter((src) => {
      const f = evaluateSourceFreshness(src, referenceDate);
      if (filter === 'official') return src.dataKind === 'official_reference';
      if (filter === 'edge') return src.dataKind === 'illustrative_edge_case';
      if (filter === 'attention') return f.freshness !== 'fresh';
      return true;
    });
  }, [filter, referenceDate]);

  const handleBuildCorrection = (e) => {
    e.preventDefault();
    const check = validateCorrectionDraft({ issueType, summary, officialReferenceUrl });
    if (!check.valid) {
      setDraftErrors(check.errors);
      setGeneratedDraft(null);
      return;
    }
    setDraftErrors({});
    setGeneratedDraft(
      buildCorrectionDraft({ issueType, stateId, summary, officialReferenceUrl })
    );
  };

  return (
    <div>
      <section className="ebdm-card" aria-labelledby="ebdm-sources-heading">
        <h2 id="ebdm-sources-heading">Official Source Freshness Directory</h2>
        <p className="ebdm-muted">
          Reference date: <strong>{referenceDate}</strong>. Sources older than 180 days are flagged stale automatically.
          Illustrative edge-case records demonstrate transparent handling of superseded, conflicting, unavailable, and missing data.
        </p>

        <div className="ebdm-actions" style={{ marginBottom: '0.85rem' }}>
          {[
            ['all', 'All Records'],
            ['official', 'Official References'],
            ['attention', 'Needs Attention / Stale / Edge'],
            ['edge', 'Edge-Case Demos Only'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`ebdm-btn ${filter === key ? 'ebdm-btn--primary' : ''}`}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>

        <ul className="ebdm-list">
          {filteredSources.map((src) => (
            <li key={src.id}>
              <SourceLinkCard source={src} referenceDate={referenceDate} />
            </li>
          ))}
        </ul>
      </section>

      <section className="ebdm-card" aria-labelledby="ebdm-gap-report-heading">
        <h2 id="ebdm-gap-report-heading">Prepare a Source Correction / Data-Gap Draft</h2>
        <p className="ebdm-muted">
          Found an outdated regulation, broken official link, or missing State profile? Build a sanitized JSON draft locally.
          Nothing is transmitted from this browser.
        </p>
        <form onSubmit={handleBuildCorrection} noValidate>
          <div className="ebdm-grid">
            <div className="ebdm-field">
              <label htmlFor="ebdm-gap-type">Issue Type</label>
              <select id="ebdm-gap-type" className="ebdm-select" value={issueType} onChange={(e) => setIssueType(e.target.value)}>
                {CORRECTION_ISSUE_TYPES.map((t) => (
                  <option key={t} value={t}>{CORRECTION_LABELS[t]}</option>
                ))}
              </select>
            </div>
            <div className="ebdm-field">
              <label htmlFor="ebdm-gap-url">Official HTTPS Reference URL (optional)</label>
              <input
                id="ebdm-gap-url"
                className="ebdm-input"
                type="url"
                value={officialReferenceUrl}
                onChange={(e) => setOfficialReferenceUrl(e.target.value)}
                aria-invalid={Boolean(draftErrors.officialReferenceUrl)}
                placeholder="https://example.gov.in/"
              />
              {draftErrors.officialReferenceUrl && <p className="ebdm-error-text">{draftErrors.officialReferenceUrl}</p>}
            </div>
          </div>

          <div className="ebdm-field" style={{ marginTop: '0.75rem' }}>
            <label htmlFor="ebdm-gap-summary">Summary of Correction (10–500 chars, no personal data)</label>
            <textarea
              id="ebdm-gap-summary"
              className="ebdm-textarea"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              aria-invalid={Boolean(draftErrors.summary)}
              placeholder="Describe what needs updating and which official notification changed."
            />
            {draftErrors.summary && <p className="ebdm-error-text">{draftErrors.summary}</p>}
          </div>

          <div className="ebdm-actions">
            <button type="submit" className="ebdm-btn ebdm-btn--primary">Generate Sanitized Gap Draft</button>
          </div>
        </form>

        {generatedDraft && (
          <div style={{ marginTop: '0.75rem' }} role="status" aria-live="polite">
            <p className="ebdm-success-text">Sanitized draft ready (not submitted anywhere):</p>
            <pre className="ebdm-pre">{JSON.stringify(generatedDraft, null, 2)}</pre>
            <p className="ebdm-muted">
              Any detected personal, secret, or utility account identifiers were redacted automatically in the preview above.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}

export function GlossaryPanel({ items }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) => i.term.toLowerCase().includes(q) || i.definition.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <section className="ebdm-card" aria-labelledby="ebdm-glossary-heading">
      <h2 id="ebdm-glossary-heading">Plain-Language Glossary</h2>
      <div className="ebdm-field" style={{ maxWidth: '420px', marginBottom: '0.85rem' }}>
        <label htmlFor="ebdm-glossary-search">Filter terms</label>
        <input
          id="ebdm-glossary-search"
          className="ebdm-input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search CGRF, check meter, Sec. 56..."
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          compact
          title="No matching glossary terms"
          message="Try another keyword such as Ombudsman, protest, or limitation."
          actionLabel="Clear Search"
          onAction={() => setQuery('')}
        />
      ) : (
        <dl style={{ display: 'grid', gap: '0.65rem', margin: 0 }}>
          {filtered.map((item) => (
            <div key={item.term} className="ebdm-item">
              <dt style={{ fontWeight: 700, marginBottom: '0.25rem' }}>{item.term}</dt>
              <dd style={{ margin: 0 }} className="ebdm-muted">{item.definition}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
