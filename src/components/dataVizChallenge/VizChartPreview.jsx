/**
 * @file VizChartPreview.jsx
 * @description Live accessible SVG chart renderer, active caveats viewer,
 * screen-reader data table, and automated statistical honesty audit (#3549).
 */

import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { resolveTextVariant } from '../../data/dataVizChallengeSchema.js';
import { runAutomatedHonestyAudit } from '../../services/dataVizChallengeEngine.js';

const CHART_TYPE_LABELS = Object.freeze({
  bar: 'Bar Chart',
  grouped_bar: 'Disaggregated Grouped Bar',
  dot: 'Position Dot Plot',
  line: 'Single-Axis Line Chart',
  pie: 'Pie Chart (Part-to-Whole)',
  dual_axis: 'Dual-Axis Overlay',
});

const DENOM_LABELS = Object.freeze({
  raw_count: 'Raw Counts',
  per_10k_population: 'Per 10,000 Residents',
  percentage_rate: 'Percentage Rate (%)',
  disaggregated_rate: 'Disaggregated Subgroup Rates',
});

function renderBarOrDotSvg(dataset, vizSpec) {
  const rows = dataset.rows || [];
  const field = vizSpec.valueField || 'resolvedPct';
  const yMin = typeof vizSpec.yAxisMin === 'number' ? vizSpec.yAxisMin : 0;
  const yMax = typeof vizSpec.yAxisMax === 'number' ? vizSpec.yAxisMax : 100;
  const span = Math.max(1, yMax - yMin);

  const width = 460;
  const height = 220;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 24;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const displayRows =
    vizSpec.aggregationMode === 'pooled_total'
      ? rows.filter((r) => String(r.group || '').includes('Combined'))
      : rows;
  const safeRows = displayRows.length > 0 ? displayRows : rows;
  const stepX = plotW / Math.max(1, safeRows.length);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="dvc-svg-chart"
      role="img"
      aria-label={`${resolveTextVariant(dataset.title)} rendered as ${CHART_TYPE_LABELS[vizSpec.chartType] || 'chart'} with Y-axis from ${yMin} to ${yMax}`}
    >
      {/* Grid lines */}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const y = padTop + plotH * (1 - t);
        const tickVal = Math.round(yMin + span * t);
        return (
          <g key={t}>
            <line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              className="dvc-svg-grid"
            />
            <text x={padLeft - 6} y={y + 4} textAnchor="end" className="dvc-svg-axis-text">
              {tickVal}
            </text>
          </g>
        );
      })}

      {/* Baseline axis */}
      <line
        x1={padLeft}
        y1={padTop + plotH}
        x2={width - padRight}
        y2={padTop + plotH}
        className={
          vizSpec.scaleMode === 'truncated_axis' ? 'dvc-svg-baseline--warn' : 'dvc-svg-baseline'
        }
      />

      {safeRows.map((row, idx) => {
        const label = row.ward || row.group || `Item ${idx + 1}`;
        const rawVal = Number(row[field] ?? 0);
        const ratio = Math.max(0, Math.min(1, (rawVal - yMin) / span));
        const cx = padLeft + stepX * idx + stepX / 2;
        const barW = Math.min(44, stepX * 0.56);
        const barH = ratio * plotH;
        const yPos = padTop + plotH - barH;
        const shortLabel = label.replace(' (Syn)', '').replace(' (Pooled)', '');

        return (
          <g key={label}>
            {vizSpec.chartType === 'dot' ? (
              <>
                <line
                  x1={cx}
                  y1={padTop + plotH}
                  x2={cx}
                  y2={yPos}
                  className="dvc-svg-stem"
                />
                <circle cx={cx} cy={yPos} r={7} className="dvc-svg-dot" />
              </>
            ) : (
              <rect
                x={cx - barW / 2}
                y={yPos}
                width={barW}
                height={Math.max(2, barH)}
                rx={4}
                className={
                  (vizSpec.misleadingFlags || []).length > 0
                    ? 'dvc-svg-bar dvc-svg-bar--flagged'
                    : 'dvc-svg-bar'
                }
              />
            )}
            <text x={cx} y={Math.max(14, yPos - 6)} textAnchor="middle" className="dvc-svg-val-text">
              {rawVal}
              {vizSpec.valueUnit === '%' ? '%' : ''}
            </text>
            <text
              x={cx}
              y={height - 14}
              textAnchor="middle"
              className="dvc-svg-axis-text"
            >
              {shortLabel.length > 13 ? `${shortLabel.slice(0, 12)}…` : shortLabel}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function renderGroupedBarSvg(dataset) {
  const rows = (dataset.rows || []).filter(
    (r) => !String(r.group || '').includes('Combined')
  );
  const width = 460;
  const height = 220;
  const padLeft = 48;
  const padRight = 20;
  const padTop = 28;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const yMax = 40;
  const stepX = plotW / Math.max(1, rows.length);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="dvc-svg-chart"
      role="img"
      aria-label="Disaggregated Before vs After counter wait times in minutes by subgroup"
    >
      {[0, 10, 20, 30, 40].map((tick) => {
        const y = padTop + plotH * (1 - tick / yMax);
        return (
          <g key={tick}>
            <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className="dvc-svg-grid" />
            <text x={padLeft - 6} y={y + 4} textAnchor="end" className="dvc-svg-axis-text">
              {tick}m
            </text>
          </g>
        );
      })}

      <line
        x1={padLeft}
        y1={padTop + plotH}
        x2={width - padRight}
        y2={padTop + plotH}
        className="dvc-svg-baseline"
      />

      {rows.map((row, idx) => {
        const cx = padLeft + stepX * idx + stepX / 2;
        const bw = Math.min(24, stepX * 0.28);
        const hBefore = (Number(row.beforeMin || 0) / yMax) * plotH;
        const hAfter = (Number(row.afterMin || 0) / yMax) * plotH;
        const yBefore = padTop + plotH - hBefore;
        const yAfter = padTop + plotH - hAfter;
        const isWorse = Number(row.afterMin) > Number(row.beforeMin);
        const shortName = row.group.split(' (')[0];

        return (
          <g key={row.group}>
            <rect x={cx - bw - 3} y={yBefore} width={bw} height={hBefore} rx={3} className="dvc-svg-bar-muted" />
            <rect
              x={cx + 3}
              y={yAfter}
              width={bw}
              height={hAfter}
              rx={3}
              className={isWorse ? 'dvc-svg-bar dvc-svg-bar--warn' : 'dvc-svg-bar'}
            />
            <text x={cx - bw / 2 - 3} y={yBefore - 5} textAnchor="middle" className="dvc-svg-val-text">
              {row.beforeMin}
            </text>
            <text x={cx + bw / 2 + 3} y={yAfter - 5} textAnchor="middle" className="dvc-svg-val-text">
              {row.afterMin}
            </text>
            <text x={cx} y={height - 22} textAnchor="middle" className="dvc-svg-axis-text">
              {shortName.length > 16 ? `${shortName.slice(0, 15)}…` : shortName}
            </text>
            <text x={cx} y={height - 8} textAnchor="middle" className="dvc-svg-sub-text">
              n={row.visits}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function renderPieMisleadingSvg(dataset) {
  const rows = dataset.rows || [];
  const total = rows.reduce((acc, r) => acc + Number(r.resolvedPct || 0), 0) || 1;
  const cx = 140;
  const cy = 110;
  const r = 74;
  let angle = -Math.PI / 2;
  const classes = ['dvc-pie-1', 'dvc-pie-2', 'dvc-pie-3', 'dvc-pie-4'];

  const slices = rows.map((row, idx) => {
    const val = Number(row.resolvedPct || 0);
    const sliceAngle = (val / total) * Math.PI * 2;
    const x1 = cx + r * Math.cos(angle);
    const y1 = cy + r * Math.sin(angle);
    const endAngle = angle + sliceAngle;
    const x2 = cx + r * Math.cos(endAngle);
    const y2 = cy + r * Math.sin(endAngle);
    const largeArc = sliceAngle > Math.PI ? 1 : 0;
    const path = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
    angle = endAngle;
    return { path, label: row.ward, val, cls: classes[idx % classes.length] };
  });

  return (
    <svg
      viewBox="0 0 460 220"
      className="dvc-svg-chart"
      role="img"
      aria-label="Distorted pie chart forcing independent ward percentages totaling 360% into one circle"
    >
      {slices.map((s) => (
        <path key={s.label} d={s.path} className={s.cls} />
      ))}
      <text x={245} y={62} className="dvc-svg-warn-title">
        Invalid Part-to-Whole Pie
      </text>
      <text x={245} y={84} className="dvc-svg-axis-text">
        Independent rates sum to {total}% (not 100%).
      </text>
      {slices.map((s, idx) => (
        <text key={s.label} x={245} y={114 + idx * 20} className="dvc-svg-axis-text">
          • {s.label.replace(' (Syn)', '')}: {s.val}%
        </text>
      ))}
    </svg>
  );
}

function renderLineOrDualSvg(dataset, vizSpec) {
  const allRows = dataset.rows || [];
  const isCherryPicked = vizSpec.aggregationMode === 'cherry_picked_window';
  const rows = isCherryPicked
    ? allRows.filter((r) => r.month === 'Aug' || r.month === 'Oct')
    : allRows;

  const flags = new Set(vizSpec.misleadingFlags || []);
  const codeMissingAsZero = flags.has('missing_coded_as_zero');
  const silentInterpolate = flags.has('silent_interpolation_gap');

  const width = 460;
  const height = 220;
  const padLeft = 48;
  const padRight = vizSpec.chartType === 'dual_axis' ? 48 : 24;
  const padTop = 26;
  const padBottom = 40;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const yMax = 180;

  const points = rows.map((row, idx) => {
    const x =
      rows.length <= 1
        ? padLeft + plotW / 2
        : padLeft + (idx / (rows.length - 1)) * plotW;
    const rawPm = row.pm25 === null ? (codeMissingAsZero ? 0 : null) : row.pm25;
    const y = rawPm === null ? null : padTop + plotH * (1 - rawPm / yMax);
    const yCalls = padTop + plotH * (1 - (Number(row.helplineCalls || 400) - 400) / 140);
    return { ...row, x, y, rawPm, yCalls };
  });

  // Build polyline segments breaking at null unless silentInterpolate is flagged
  const segments = [];
  let currentSeg = [];
  for (const pt of points) {
    if (pt.y === null) {
      if (!silentInterpolate && currentSeg.length > 0) {
        segments.push(currentSeg);
        currentSeg = [];
      }
    } else {
      currentSeg.push(pt);
    }
  }
  if (currentSeg.length > 0) segments.push(currentSeg);

  const dualPath = points.map((p) => `${p.x},${p.yCalls}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="dvc-svg-chart"
      role="img"
      aria-label={`PM2.5 synthetic air quality line chart (${isCherryPicked ? 'Aug–Oct cropped window' : '12-month series'})`}
    >
      {[0, 60, 120, 180].map((tick) => {
        const y = padTop + plotH * (1 - tick / yMax);
        return (
          <g key={tick}>
            <line x1={padLeft} y1={y} x2={width - padRight} y2={y} className="dvc-svg-grid" />
            <text x={padLeft - 6} y={y + 4} textAnchor="end" className="dvc-svg-axis-text">
              {tick}
            </text>
          </g>
        );
      })}

      <line
        x1={padLeft}
        y1={padTop + plotH}
        x2={width - padRight}
        y2={padTop + plotH}
        className="dvc-svg-baseline"
      />

      {/* Outage marker for July when not coded as zero or hidden */}
      {points.map((pt) =>
        pt.pm25 === null && !codeMissingAsZero && !silentInterpolate ? (
          <g key={`gap-${pt.month}`}>
            <rect
              x={pt.x - 18}
              y={padTop}
              width={36}
              height={plotH}
              className="dvc-svg-gap-band"
            />
            <text x={pt.x} y={padTop + 14} textAnchor="middle" className="dvc-svg-sub-text">
              Offline
            </text>
          </g>
        ) : null
      )}

      {segments.map((seg, idx) => (
        <polyline
          key={idx}
          fill="none"
          points={seg.map((p) => `${p.x},${p.y}`).join(' ')}
          className={
            (vizSpec.misleadingFlags || []).length > 0
              ? 'dvc-svg-line dvc-svg-line--flagged'
              : 'dvc-svg-line'
          }
        />
      ))}

      {vizSpec.chartType === 'dual_axis' && (
        <>
          <polyline fill="none" points={dualPath} className="dvc-svg-line-dual" />
          <text x={width - padRight + 6} y={padTop + 10} className="dvc-svg-warn-title">
            Calls
          </text>
        </>
      )}

      {points.map((pt) => (
        <g key={pt.month}>
          {pt.y !== null && (
            <>
              <circle cx={pt.x} cy={pt.y} r={4.5} className="dvc-svg-dot" />
              <text x={pt.x} y={pt.y - 9} textAnchor="middle" className="dvc-svg-val-text">
                {pt.rawPm}
              </text>
            </>
          )}
          <text x={pt.x} y={height - 14} textAnchor="middle" className="dvc-svg-axis-text">
            {pt.month}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function VizChartPreview({
  dataset,
  vizSpec,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  if (!dataset || !vizSpec) return null;

  const audit = runAutomatedHonestyAudit(vizSpec);
  const flags = vizSpec.misleadingFlags || [];
  const datasetTitle = resolveTextVariant(dataset.title, isPlainLanguage, t);

  const renderVisual = () => {
    if (vizSpec.chartType === 'pie') return renderPieMisleadingSvg(dataset);
    if (vizSpec.chartType === 'grouped_bar') return renderGroupedBarSvg(dataset);
    if (vizSpec.chartType === 'line' || vizSpec.chartType === 'dual_axis') {
      return renderLineOrDualSvg(dataset, vizSpec);
    }
    return renderBarOrDotSvg(dataset, vizSpec);
  };

  return (
    <aside
      className="dvc-panel dvc-preview"
      aria-label={t('dataVizChallenge.previewLabel', 'Live Chart Preview & Statistical Honesty Audit')}
    >
      <div className="dvc-panel__header">
        <div>
          <span className="dvc-eyebrow-mini">
            {t('dataVizChallenge.livePreviewEyebrow', 'Live Synthetic Visualisation')}
          </span>
          <h3 className="dvc-panel__title">{datasetTitle}</h3>
        </div>
        <span className={`dvc-pill ${flags.length === 0 ? 'dvc-pill--verified' : 'dvc-pill--warning'}`}>
          {flags.length === 0
            ? t('dataVizChallenge.honestVisualBadge', 'Statistically Honest Visual')
            : t('dataVizChallenge.misleadingCueBadge', `${flags.length} Misleading Cue(s)`)}
        </span>
      </div>

      <p className="dvc-preview__meta">
        <span>Jurisdiction: {dataset.jurisdiction}</span> •{' '}
        <span>Effective: {dataset.effectiveDate}</span> •{' '}
        <span>Synthetic: Yes</span>
      </p>

      <div className="dvc-spec-pills">
        <span className="dvc-spec-chip">
          Chart: {CHART_TYPE_LABELS[vizSpec.chartType] || vizSpec.chartType}
        </span>
        <span className="dvc-spec-chip">
          Y-Axis: {vizSpec.yAxisMin}–{vizSpec.yAxisMax}
        </span>
        <span className="dvc-spec-chip">
          Denominator: {DENOM_LABELS[vizSpec.denominatorMode] || vizSpec.denominatorMode}
        </span>
      </div>

      <figure className="dvc-figure">
        {renderVisual()}
        <figcaption className="dvc-figcaption">
          {flags.length > 0 ? (
            <span className="dvc-figcaption__warn">
              <AlertTriangle size={14} aria-hidden="true" />
              <span>
                Active distortion flags: {flags.join(', ').replaceAll('_', ' ')}
              </span>
            </span>
          ) : (
            <span className="dvc-figcaption__ok">
              <CheckCircle2 size={14} aria-hidden="true" />
              <span>Chart scale, denominator, and aggregation align with statistical honesty.</span>
            </span>
          )}
        </figcaption>
      </figure>

      {/* Active Caveats */}
      <div className="dvc-caveats-box">
        <h4>{t('dataVizChallenge.caveatsHeading', 'Displayed Chart Caveats & Context')}</h4>
        {vizSpec.caveats?.length > 0 ? (
          <ul>
            {vizSpec.caveats.map((cav, idx) => (
              <li key={idx}>{cav}</li>
            ))}
          </ul>
        ) : (
          <p className="dvc-muted">No caveats disclosed yet.</p>
        )}
      </div>

      {/* Screen-Reader & Precision Data Table */}
      <details className="dvc-table-details" open>
        <summary>
          {t('dataVizChallenge.accessibleTableSummary', 'Accessible Underlying Synthetic Data Table')}
        </summary>
        <div className="dvc-table-wrap">
          <table className="dvc-data-table">
            <thead>
              <tr>
                {(dataset.columns || []).map((col) => (
                  <th key={col.key} scope="col">
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(dataset.rows || []).map((row, idx) => (
                <tr key={idx}>
                  {(dataset.columns || []).map((col) => (
                    <td key={col.key}>
                      {row[col.key] === null || row[col.key] === undefined
                        ? 'Missing / Offline'
                        : String(row[col.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>

      {/* Automated Statistical Honesty Audit */}
      <div className="dvc-audit-box" aria-live="polite">
        <div className="dvc-audit-box__header">
          <h4>
            {t('dataVizChallenge.honestyAuditHeading', 'Automated Statistical Honesty Audit')}
          </h4>
          <span className="dvc-pill dvc-pill--neutral">
            {audit.passedCount} / {audit.totalCount} checks clean
          </span>
        </div>
        <ul className="dvc-audit-list">
          {audit.checks.map((chk) => (
            <li key={chk.id} className={`dvc-audit-item dvc-audit-item--${chk.status}`}>
              <span className="dvc-audit-item__icon" aria-hidden="true">
                {chk.status === 'pass' ? (
                  <CheckCircle2 size={15} />
                ) : chk.status === 'warn' ? (
                  <Info size={15} />
                ) : (
                  <ShieldAlert size={15} />
                )}
              </span>
              <div>
                <strong>{chk.label}:</strong> <span>{chk.detail}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
