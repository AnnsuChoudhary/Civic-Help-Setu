import { useState } from 'react';
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Flag,
  IndianRupee,
  ScrollText,
} from 'lucide-react';
import {
  ANOMALY_CATEGORY_LABELS,
  resolveTextVariant,
} from '../../data/municipalContractSchema';

function formatInr(amount) {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '₹0';
  if (Math.abs(amount) >= 10000000) {
    return `₹${(amount / 10000000).toFixed(2)} Cr`;
  }
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(2)} Lakh`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

const LEDGER_TABS = [
  { id: 'estimates', label: 'Estimates (BOQ)', icon: FileSpreadsheet },
  { id: 'milestones', label: 'Milestones', icon: CalendarClock },
  { id: 'changeOrders', label: 'Change Orders', icon: ScrollText },
  { id: 'siteReports', label: 'Site Reports', icon: ClipboardCheck },
  { id: 'paymentReleases', label: 'Payment Releases', icon: IndianRupee },
  { id: 'anomalies', label: 'Flag Anomalies', icon: Flag },
];

export default function ContractComparisonLedger({
  scenario,
  paritySnapshot,
  flaggedAnomalyIds = [],
  onToggleAnomalyFlag,
  isPlainLanguage = false,
  t = (_key, fallback) => fallback,
}) {
  const [activeTab, setActiveTab] = useState('estimates');
  const ledger = scenario?.contractLedger;
  if (!scenario || !ledger) return null;

  const flaggedSet = new Set(flaggedAnomalyIds);

  return (
    <section
      className="mcm-card mcm-ledger-card"
      aria-labelledby="mcm-ledger-heading"
    >
      <div className="mcm-ledger-header">
        <div>
          <span className="mcm-code-tag">{scenario.contractCode}</span>
          <h2 id="mcm-ledger-heading" className="mcm-section-title">
            {t(
              'contractMonitor.ledgerHeading',
              'Contract Comparison Dossier & Anomaly Flagger'
            )}
          </h2>
          <p className="mcm-muted-text">
            {scenario.contractorAlias} • {scenario.sanctionedBudgetLabel} •{' '}
            {scenario.jurisdiction}
          </p>
        </div>
        <div className="mcm-ledger-summary-pills">
          <span className="mcm-pill mcm-pill--neutral">
            Estimate Delta:{' '}
            {paritySnapshot?.estimateDeltaPct > 0
              ? `+${paritySnapshot.estimateDeltaPct}%`
              : `${paritySnapshot?.estimateDeltaPct ?? 0}%`}
          </span>
          <span className="mcm-pill mcm-pill--warning">
            Max Slippage: {paritySnapshot?.maxDelayDays ?? 0} days
          </span>
          <span className="mcm-pill mcm-pill--accent">
            Flagged Signals: {paritySnapshot?.flaggedSignalsCount ?? 0}/
            {paritySnapshot?.totalSignalsCount ?? 0}
          </span>
        </div>
      </div>

      {/* Tab buttons */}
      <div
        className="mcm-tablist"
        role="tablist"
        aria-label="Contract records comparison views"
      >
        {LEDGER_TABS.map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`mcm-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`mcm-panel-${tab.id}`}
              className={`mcm-tab ${isSelected ? 'mcm-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={14} aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'anomalies' && (
                <span className="mcm-tab-count">{flaggedSet.size}</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Estimates Panel */}
      {activeTab === 'estimates' && (
        <div
          id="mcm-panel-estimates"
          role="tabpanel"
          aria-labelledby="mcm-tab-estimates"
          className="mcm-table-wrap"
        >
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">BOQ Line Item</th>
                <th scope="col">Sanctioned</th>
                <th scope="col">Billed / Quoted</th>
                <th scope="col">Variance</th>
                <th scope="col">Audit Status</th>
              </tr>
            </thead>
            <tbody>
              {ledger.estimates.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span className="mcm-code-tag">{row.id}</span>
                  </td>
                  <td>{row.item}</td>
                  <td>{formatInr(row.sanctionedInr)}</td>
                  <td>{formatInr(row.billedOrQuotedInr)}</td>
                  <td>
                    {row.variancePct > 0 ? `+${row.variancePct}%` : `${row.variancePct}%`}
                  </td>
                  <td>
                    <span
                      className={`mcm-pill ${
                        row.status.toLowerCase().includes('anomaly')
                          ? 'mcm-pill--danger'
                          : 'mcm-pill--success'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Milestones Panel */}
      {activeTab === 'milestones' && (
        <div
          id="mcm-panel-milestones"
          role="tabpanel"
          aria-labelledby="mcm-tab-milestones"
          className="mcm-table-wrap"
        >
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Milestone</th>
                <th scope="col">Planned Date</th>
                <th scope="col">Actual / Projected</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {ledger.milestones.map((ms) => (
                <tr key={ms.id}>
                  <td>
                    <span className="mcm-code-tag">{ms.id}</span>
                  </td>
                  <td>{ms.title}</td>
                  <td>{ms.plannedDate}</td>
                  <td>{ms.actualOrProjected}</td>
                  <td>
                    <span
                      className={`mcm-pill ${
                        ms.delayDays >= 15 ? 'mcm-pill--warning' : 'mcm-pill--success'
                      }`}
                    >
                      {ms.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Change Orders Panel */}
      {activeTab === 'changeOrders' && (
        <div
          id="mcm-panel-changeOrders"
          role="tabpanel"
          aria-labelledby="mcm-tab-changeOrders"
          className="mcm-table-wrap"
        >
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Scope Change Description</th>
                <th scope="col">Cost Delta</th>
                <th scope="col">Time Impact</th>
                <th scope="col">Approval Status</th>
              </tr>
            </thead>
            <tbody>
              {ledger.changeOrders.map((co) => {
                const isUnapproved = co.approvalStatus.toLowerCase().includes('unapproved');
                return (
                  <tr key={co.id}>
                    <td>
                      <span className="mcm-code-tag">{co.id}</span>
                    </td>
                    <td>{co.description}</td>
                    <td>+{formatInr(co.costDeltaInr)}</td>
                    <td>+{co.timeDeltaDays} days</td>
                    <td>
                      <span
                        className={`mcm-pill ${
                          isUnapproved ? 'mcm-pill--danger' : 'mcm-pill--success'
                        }`}
                      >
                        {co.approvalStatus}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Site Reports Panel */}
      {activeTab === 'siteReports' && (
        <div
          id="mcm-panel-siteReports"
          role="tabpanel"
          aria-labelledby="mcm-tab-siteReports"
          className="mcm-table-wrap"
        >
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">Report Date</th>
                <th scope="col">Inspector Role</th>
                <th scope="col">Site / Lab Finding</th>
                <th scope="col">Verification</th>
              </tr>
            </thead>
            <tbody>
              {ledger.siteReports.map((sr) => {
                const isGap = sr.verificationState.toLowerCase().includes('gap');
                return (
                  <tr key={sr.id}>
                    <td>
                      <span className="mcm-code-tag">{sr.id}</span>
                    </td>
                    <td>{sr.reportDate}</td>
                    <td>{sr.inspectorRole}</td>
                    <td>{sr.finding}</td>
                    <td>
                      <span
                        className={`mcm-pill ${
                          isGap ? 'mcm-pill--warning' : 'mcm-pill--success'
                        }`}
                      >
                        {sr.verificationState}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Payment Releases Panel */}
      {activeTab === 'paymentReleases' && (
        <div
          id="mcm-panel-paymentReleases"
          role="tabpanel"
          aria-labelledby="mcm-tab-paymentReleases"
          className="mcm-table-wrap"
        >
          <table className="mcm-table">
            <thead>
              <tr>
                <th scope="col">ID</th>
                <th scope="col">RA Bill</th>
                <th scope="col">Milestone</th>
                <th scope="col">Amount Released</th>
                <th scope="col">Release Date</th>
                <th scope="col">Audit Note</th>
              </tr>
            </thead>
            <tbody>
              {ledger.paymentReleases.map((pay) => {
                const isAnomaly = pay.auditNote.toLowerCase().includes('anomaly');
                return (
                  <tr key={pay.id}>
                    <td>
                      <span className="mcm-code-tag">{pay.id}</span>
                    </td>
                    <td>{pay.billLabel}</td>
                    <td>
                      <span className="mcm-code-tag">{pay.milestoneRef}</span>
                    </td>
                    <td>{formatInr(pay.amountInr)}</td>
                    <td>{pay.releaseDate}</td>
                    <td>
                      <span
                        className={`mcm-pill ${
                          isAnomaly ? 'mcm-pill--danger' : 'mcm-pill--success'
                        }`}
                      >
                        {pay.auditNote}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Anomaly Flagging Panel */}
      {activeTab === 'anomalies' && (
        <div
          id="mcm-panel-anomalies"
          role="tabpanel"
          aria-labelledby="mcm-tab-anomalies"
          className="mcm-anomaly-list"
        >
          <p className="mcm-muted-text">
            {t(
              'contractMonitor.flagInstructions',
              'Flag the synthetic discrepancies you want included in your Neutral Evidence-Backed Follow-Up Brief at Debrief.'
            )}
          </p>
          {ledger.anomalySignals.map((sig) => {
            const isFlagged = flaggedSet.has(sig.id);
            return (
              <div
                key={sig.id}
                className={`mcm-anomaly-item ${isFlagged ? 'mcm-anomaly-item--flagged' : ''}`}
              >
                <div className="mcm-anomaly-item__body">
                  <div className="mcm-anomaly-item__meta">
                    <span className="mcm-code-tag">{sig.artifactRef}</span>
                    <span className="mcm-pill mcm-pill--neutral">
                      {ANOMALY_CATEGORY_LABELS[sig.category] || sig.category}
                    </span>
                  </div>
                  <h3>{sig.title}</h3>
                  <p>{resolveTextVariant(sig.summary, isPlainLanguage, t)}</p>
                </div>
                <button
                  type="button"
                  className={`mcm-btn ${isFlagged ? 'mcm-btn--primary' : 'mcm-btn--ghost'}`}
                  aria-pressed={isFlagged}
                  onClick={() => onToggleAnomalyFlag?.(sig.id)}
                >
                  {isFlagged ? (
                    <>
                      <CheckCircle2 size={15} aria-hidden="true" /> Flagged for Follow-Up
                    </>
                  ) : (
                    <>
                      <AlertTriangle size={15} aria-hidden="true" /> Flag Anomaly
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
