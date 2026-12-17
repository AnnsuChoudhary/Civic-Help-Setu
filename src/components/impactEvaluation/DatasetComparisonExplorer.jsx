import { useState } from 'react';
import { Calculator, CheckSquare, BarChart2, Table2, AlertCircle } from 'lucide-react';
import {
  computeEvaluationCalculations,
  DESIGN_METHOD_CATALOG,
  DESIGN_METHODS,
  roundTo,
} from '../../services/civicImpactEvaluationService';

function formatSigned(val) {
  const num = roundTo(val, 2);
  return num > 0 ? `+${num}` : `${num}`;
}

export default function DatasetComparisonExplorer({
  scenario,
  selectedDesign,
  inspectedRowIds = [],
  isPlainLanguage = false,
  onSelectDesign,
  onToggleInspectRow,
}) {
  const [viewMode, setViewMode] = useState('table');
  const [groupFilter, setGroupFilter] = useState('all');

  const dataset = scenario.dataset;
  const calc = computeEvaluationCalculations(scenario, selectedDesign);
  const rows = dataset.rows.filter((r) => groupFilter === 'all' || r.group === groupFilter);
  const maxVal = Math.max(
    1,
    ...dataset.rows.flatMap((r) => [Math.abs(r.preValue), Math.abs(r.postValue)])
  );

  const activeDesignMeta = DESIGN_METHOD_CATALOG.find((d) => d.id === selectedDesign);
  const steps = isPlainLanguage ? calc.plainLanguageFormulaSteps : calc.formulaSteps;

  return (
    <section className="iel-card" aria-labelledby="dataset-explorer-heading">
      <div className="iel-section-header">
        <div>
          <h2 id="dataset-explorer-heading" className="iel-h2">
            {isPlainLanguage ? dataset.plainLanguageDatasetLabel : dataset.datasetLabel}
          </h2>
          <p className="iel-muted">
            Outcome: <strong>{dataset.outcomeLabel}</strong> ({dataset.baselinePeriodLabel} vs. {dataset.postPeriodLabel})
          </p>
        </div>
        <div className="iel-view-controls" role="group" aria-label="Dataset display controls">
          <button
            type="button"
            className={`iel-chip-btn ${viewMode === 'table' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            <Table2 size={15} aria-hidden="true" />
            <span>Table</span>
          </button>
          <button
            type="button"
            className={`iel-chip-btn ${viewMode === 'bars' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'bars'}
            onClick={() => setViewMode('bars')}
          >
            <BarChart2 size={15} aria-hidden="true" />
            <span>Visual Bars</span>
          </button>
        </div>
      </div>

      {/* Design Selector */}
      <fieldset className="iel-design-fieldset">
        <legend className="iel-legend">Choose Evaluation Design to Recompute Estimate</legend>
        <div className="iel-design-grid">
          {DESIGN_METHOD_CATALOG.map((method) => {
            const active = selectedDesign === method.id;
            return (
              <label
                key={method.id}
                className={`iel-design-option ${active ? 'is-selected' : ''}`}
              >
                <input
                  type="radio"
                  name="evaluation-design-method"
                  value={method.id}
                  checked={active}
                  onChange={() => onSelectDesign(method.id)}
                />
                <span className="iel-design-title">
                  {isPlainLanguage ? method.plainLanguageLabel : method.label}
                </span>
                <span className="iel-design-desc">
                  {isPlainLanguage ? method.plainLanguageDescription : method.description}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Group Filter */}
      <div className="iel-filter-bar" role="group" aria-label="Filter synthetic units by group">
        <span className="iel-filter-label">Filter rows:</span>
        {[
          { id: 'all', label: `All (${dataset.rows.length})` },
          { id: 'treatment', label: `Pilot / Treatment (${calc.treatmentCount})` },
          { id: 'comparison', label: `Comparison (${calc.comparisonCount})` },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`iel-chip-btn ${groupFilter === f.id ? 'is-active' : ''}`}
            aria-pressed={groupFilter === f.id}
            onClick={() => setGroupFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="iel-table-wrap" tabIndex={0} aria-label="Synthetic dataset comparison table">
          <table className="iel-table">
            <thead>
              <tr>
                <th scope="col">Audit</th>
                <th scope="col">{dataset.unitLabel}</th>
                <th scope="col">Group</th>
                <th scope="col">{isPlainLanguage ? dataset.plainLanguageConfounderColumnLabel : dataset.confounderColumnLabel}</th>
                <th scope="col">Pre</th>
                <th scope="col">Post</th>
                <th scope="col">Change</th>
                <th scope="col">Field Notes</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const rowDelta = roundTo(row.postValue - row.preValue, 2);
                const audited = inspectedRowIds.includes(row.id);
                return (
                  <tr key={row.id} className={audited ? 'is-audited' : ''}>
                    <td>
                      <input
                        type="checkbox"
                        checked={audited}
                        onChange={() => onToggleInspectRow(row.id)}
                        aria-label={`Mark ${row.unitName} as audited`}
                      />
                    </td>
                    <th scope="row">{row.unitName}</th>
                    <td>
                      <span className={`iel-pill ${row.group === 'treatment' ? 'iel-pill-treatment' : 'iel-pill-comparison'}`}>
                        {row.group === 'treatment' ? 'Pilot' : 'Comparison'}
                      </span>
                    </td>
                    <td>
                      {isPlainLanguage ? row.plainLanguageStratumLabel : row.stratumLabel}
                    </td>
                    <td>{row.preValue}</td>
                    <td>{row.postValue}</td>
                    <td><strong>{formatSigned(rowDelta)}</strong></td>
                    <td>{isPlainLanguage ? row.plainLanguageNotes : row.notes}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Accessible Bar Chart View */}
      {viewMode === 'bars' && (
        <div className="iel-bars-wrap" role="region" aria-label="Pre and post comparison bars">
          {rows.map((row) => {
            const prePct = Math.round((Math.abs(row.preValue) / maxVal) * 100);
            const postPct = Math.round((Math.abs(row.postValue) / maxVal) * 100);
            const rowDelta = roundTo(row.postValue - row.preValue, 2);
            return (
              <div key={row.id} className="iel-bar-row">
                <div className="iel-bar-meta">
                  <strong>{row.unitName}</strong>
                  <span className="iel-muted">
                    {row.group === 'treatment' ? 'Pilot' : 'Comparison'} · {isPlainLanguage ? row.plainLanguageStratumLabel : row.stratumLabel} · Δ {formatSigned(rowDelta)}
                  </span>
                </div>
                <div className="iel-bar-tracks">
                  <div className="iel-bar-track">
                    <span className="iel-bar-tag">Pre ({row.preValue})</span>
                    <div className="iel-bar-bg">
                      <div className="iel-bar-fill iel-bar-pre" style={{ width: `${prePct}%` }} />
                    </div>
                  </div>
                  <div className="iel-bar-track">
                    <span className="iel-bar-tag">Post ({row.postValue})</span>
                    <div className="iel-bar-bg">
                      <div className="iel-bar-fill iel-bar-post" style={{ width: `${postPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reproducible Calculation Ledger */}
      <div className="iel-calc-ledger" role="region" aria-labelledby="repro-calc-heading" aria-live="polite">
        <div className="iel-calc-top">
          <h3 id="repro-calc-heading" className="iel-h3">
            <Calculator size={16} aria-hidden="true" /> Reproducible Calculation Ledger ({activeDesignMeta?.shortCode})
          </h3>
          <div className="iel-estimate-badge">
            Estimated Effect: <strong>{formatSigned(calc.activeEstimate)} {calc.unit}</strong>
          </div>
        </div>

        <ol className="iel-formula-list">
          {steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>

        <div className="iel-metrics-strip">
          <div className="iel-metric-box">
            <span className="iel-metric-label">Baseline Gap (T − C)</span>
            <strong>{formatSigned(calc.baselineGap)} {calc.unit}</strong>
          </div>
          <div className="iel-metric-box">
            <span className="iel-metric-label">Standard DiD</span>
            <strong>{formatSigned(calc.didEstimate)} {calc.unit}</strong>
          </div>
          <div className="iel-metric-box">
            <span className="iel-metric-label">Stratified DiD</span>
            <strong>{formatSigned(calc.stratifiedDidEstimate)} {calc.unit}</strong>
          </div>
          {calc.parallelTrendGap !== null && (
            <div className="iel-metric-box">
              <span className="iel-metric-label">Pre-Trend Gap</span>
              <strong>{formatSigned(calc.parallelTrendGap)} {calc.unit}</strong>
            </div>
          )}
        </div>

        {selectedDesign === DESIGN_METHODS.STRATIFIED_DID && calc.strataBreakdown.length > 0 && (
          <div className="iel-strata-box">
            <h4 className="iel-h4">Matched Subgroup (Stratum) Breakdown</h4>
            <ul className="iel-strata-list">
              {calc.strataBreakdown.map((s) => (
                <li key={s.stratum}>
                  <strong>{isPlainLanguage ? s.plainLanguageStratumLabel : s.stratumLabel}</strong>: Pilot Δ {formatSigned(s.treatmentDelta)} (n={s.treatmentCount}) vs. Comparison Δ {formatSigned(s.comparisonDelta)} (n={s.comparisonCount}) → Stratum DiD = <strong>{s.matched ? `${formatSigned(s.stratumDid)} ${calc.unit}` : 'Unmatched'}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}

        {Math.abs(calc.distortionFromReference) > 0.01 && (
          <div className="iel-inline-warn" role="status">
            <AlertCircle size={16} aria-hidden="true" />
            <span>
              Method comparison note: <strong>{activeDesignMeta?.shortCode}</strong> differs from the scenario’s adjusted benchmark ({formatSigned(calc.referenceEstimate)} {calc.unit}) by <strong>{formatSigned(calc.distortionFromReference)} {calc.unit}</strong>.
            </span>
          </div>
        )}

        <p className="iel-audit-counter">
          <CheckSquare size={14} aria-hidden="true" /> Units audited in table: {inspectedRowIds.length} of {dataset.rows.length}
        </p>
      </div>
    </section>
  );
}
