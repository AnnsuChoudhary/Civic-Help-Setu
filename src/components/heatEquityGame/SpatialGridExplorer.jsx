import { useState } from 'react';
import { Eye, Grid, Layers, MapPin, ShieldCheck, Table as TableIcon } from 'lucide-react';
import {
  computeAggregationBlindSpots,
  evaluateOutreachPlan,
} from '../../services/heatEquityDetectiveService';

const LAYER_OPTIONS = [
  { id: 'heat', label: 'Day Surface Heat', plainLabel: 'Day Heat', unit: '°C' },
  { id: 'nightHeat', label: 'Night Retention', plainLabel: 'Night Heat', unit: '°C' },
  { id: 'canopy', label: 'Tree Canopy', plainLabel: 'Trees', unit: '%' },
  { id: 'housing', label: 'Tin/Heat Housing', plainLabel: 'Hot Roofs', unit: '%' },
  { id: 'access', label: 'Walk to Cooling', plainLabel: 'Walk Time', unit: 'min' },
  { id: 'missing', label: 'Uncounted Share', plainLabel: 'Missing People', unit: '%' },
];

function getMetricForLayer(zone, layer) {
  switch (layer) {
    case 'nightHeat':
      return { value: `${zone.nightTempC} °C`, raw: zone.nightTempC, gap: `${zone.nightTempGapC >= 0 ? '+' : ''}${zone.nightTempGapC} °C vs avg` };
    case 'canopy':
      return { value: `${zone.treeCanopyPct}%`, raw: zone.treeCanopyPct, gap: `${zone.canopyDeficitPct >= 0 ? `-${zone.canopyDeficitPct}%` : `+${Math.abs(zone.canopyDeficitPct)}%`} vs avg` };
    case 'housing':
      return { value: `${zone.vulnerableHousingPct}%`, raw: zone.vulnerableHousingPct, gap: `${zone.housingVulnerabilityGapPct >= 0 ? '+' : ''}${zone.housingVulnerabilityGapPct}% vs avg` };
    case 'access':
      return { value: `${zone.coolingWalkMinutes} min`, raw: zone.coolingWalkMinutes, gap: `${zone.accessDelayMinutes >= 0 ? '+' : ''}${zone.accessDelayMinutes} min vs avg` };
    case 'missing':
      return { value: `${zone.uncountedSharePct}%`, raw: zone.uncountedSharePct, gap: `~${zone.estimatedMissingResidents.toLocaleString()} uncounted` };
    case 'heat':
    default:
      return { value: `${zone.surfaceTempC} °C`, raw: zone.surfaceTempC, gap: `${zone.tempGapC >= 0 ? '+' : ''}${zone.tempGapC} °C vs avg` };
  }
}

export default function SpatialGridExplorer({
  scenario,
  activeLayer = 'heat',
  selectedOutreachZoneIds = [],
  inspectedZoneIds = [],
  allowOutreachSelection = false,
  isPlainLanguage = false,
  onLayerChange,
  onInspectZone,
  onToggleOutreachZone,
}) {
  const [viewMode, setViewMode] = useState('grid');
  const [focusedZoneId, setFocusedZoneId] = useState(
    () => scenario?.spatialGrid?.zones?.[0]?.id || null
  );

  const analysis = computeAggregationBlindSpots(scenario);
  const outreachEval = evaluateOutreachPlan(scenario, selectedOutreachZoneIds);
  const activeZone =
    analysis.zones.find((z) => z.id === focusedZoneId) || analysis.zones[0] || null;

  const handleInspect = (zoneId) => {
    setFocusedZoneId(zoneId);
    onInspectZone?.(zoneId);
  };

  return (
    <section
      className="he-card he-spatial-explorer"
      aria-labelledby="spatial-explorer-heading"
    >
      <div className="he-spatial-explorer__header">
        <div>
          <h2 id="spatial-explorer-heading" className="he-section-title">
            <Layers size={18} aria-hidden="true" />
            {isPlainLanguage
              ? scenario.spatialGrid?.plainLanguageGridLabel
              : scenario.spatialGrid?.gridLabel}
          </h2>
          <p className="he-muted">
            {isPlainLanguage
              ? 'Compare the ward average with each small block. Tap any block to inspect heat, shade, roofs, and missing residents.'
              : 'Compare the ward-wide summary average against disaggregated 250m micro-zones to surface hidden heat and service blind spots.'}
          </p>
        </div>

        <div className="he-view-toggle" role="group" aria-label="Spatial display mode">
          <button
            type="button"
            className={`he-chip-btn ${viewMode === 'grid' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'grid'}
            onClick={() => setViewMode('grid')}
          >
            <Grid size={14} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Block Map' : 'Grid Map'}</span>
          </button>
          <button
            type="button"
            className={`he-chip-btn ${viewMode === 'table' ? 'is-active' : ''}`}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            <TableIcon size={14} aria-hidden="true" />
            <span>{isPlainLanguage ? 'Data Table' : 'Table View'}</span>
          </button>
        </div>
      </div>

      {/* Ward Aggregate Summary vs Hidden Extremes */}
      <div className="he-aggregate-strip" aria-label="Ward summary average compared to micro-zone peaks">
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">
            {isPlainLanguage ? 'Ward Avg Day Heat' : 'Ward Mean Surface Heat'}
          </span>
          <strong className="he-aggregate-stat__value">{analysis.wardAggregate.surfaceTempC} °C</strong>
          <span className="he-aggregate-stat__sub">
            Max gap +{analysis.maxTempGapC} °C
          </span>
        </div>
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">
            {isPlainLanguage ? 'Ward Avg Trees' : 'Ward Mean Tree Canopy'}
          </span>
          <strong className="he-aggregate-stat__value">{analysis.wardAggregate.treeCanopyPct}%</strong>
          <span className="he-aggregate-stat__sub">
            Max deficit -{analysis.maxCanopyDeficitPct}%
          </span>
        </div>
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">
            {isPlainLanguage ? 'Avg Walk to Cooling' : 'Ward Mean Walk Time'}
          </span>
          <strong className="he-aggregate-stat__value">{analysis.wardAggregate.coolingWalkMinutes} min</strong>
          <span className="he-aggregate-stat__sub">
            Synthetic cells: {analysis.zones.length}
          </span>
        </div>
        <div className="he-aggregate-stat">
          <span className="he-aggregate-stat__label">
            {isPlainLanguage ? 'Uncounted Residents' : 'Est. Missing Residents'}
          </span>
          <strong className="he-aggregate-stat__value">
            ~{analysis.totalEstimatedMissing.toLocaleString()}
          </strong>
          <span className="he-aggregate-stat__sub">
            Of {analysis.wardAggregate.totalResidents.toLocaleString()} synthetic total
          </span>
        </div>
      </div>

      {/* Layer Selector */}
      <div className="he-layer-bar" role="group" aria-label="Spatial data layers">
        {LAYER_OPTIONS.map((layer) => (
          <button
            key={layer.id}
            type="button"
            className={`he-chip-btn ${activeLayer === layer.id ? 'is-active' : ''}`}
            aria-pressed={activeLayer === layer.id}
            onClick={() => onLayerChange?.(layer.id)}
          >
            {isPlainLanguage ? layer.plainLabel : layer.label}
          </button>
        ))}
      </div>

      {viewMode === 'grid' ? (
        <div className="he-spatial-grid" role="list" aria-label="Synthetic neighbourhood micro-zones">
          {analysis.zones.map((zone) => {
            const metric = getMetricForLayer(zone, activeLayer);
            const isSelectedForOutreach = selectedOutreachZoneIds.includes(zone.id);
            const isFocused = activeZone?.id === zone.id;
            const isInspected = inspectedZoneIds.includes(zone.id);

            return (
              <div
                key={zone.id}
                role="listitem"
                className={`he-zone-tile he-zone-tile--${zone.maskingSeverity} ${
                  isFocused ? 'is-focused' : ''
                } ${isSelectedForOutreach ? 'is-outreach-selected' : ''}`}
              >
                <div className="he-zone-tile__top">
                  <span className="he-zone-code">{zone.code}</span>
                  <span className={`he-severity-pill he-severity-pill--${zone.maskingSeverity}`}>
                    {zone.isBlindSpot
                      ? isPlainLanguage
                        ? 'Hidden Hotspot'
                        : 'Blind-Spot Pocket'
                      : zone.maskingSeverity === 'moderate'
                        ? 'Moderate'
                        : 'Lower Exposure'}
                  </span>
                </div>

                <h3 className="he-zone-tile__name">
                  {isPlainLanguage ? zone.plainLanguageName : zone.name}
                </h3>

                <div className="he-zone-tile__metric">
                  <strong>{metric.value}</strong>
                  <span>{metric.gap}</span>
                </div>

                <p className="he-zone-tile__meta">
                  {isPlainLanguage
                    ? `${zone.treeCanopyPct}% trees · ${zone.coolingWalkMinutes} min walk · ~${zone.estimatedMissingResidents} uncounted`
                    : `Canopy ${zone.treeCanopyPct}% · Walk ${zone.coolingWalkMinutes} min · ~${zone.estimatedMissingResidents} missing`}
                </p>

                <div className="he-zone-tile__actions">
                  <button
                    type="button"
                    className="he-btn he-btn--small he-btn--secondary"
                    aria-pressed={isFocused}
                    onClick={() => handleInspect(zone.id)}
                  >
                    <Eye size={14} aria-hidden="true" />
                    <span>{isInspected ? 'Inspected' : 'Inspect'}</span>
                  </button>

                  {allowOutreachSelection && (
                    <button
                      type="button"
                      className={`he-btn he-btn--small ${
                        isSelectedForOutreach ? 'he-btn--primary' : 'he-btn--ghost'
                      }`}
                      aria-pressed={isSelectedForOutreach}
                      onClick={() => onToggleOutreachZone?.(zone.id)}
                    >
                      <MapPin size={14} aria-hidden="true" />
                      <span>
                        {isSelectedForOutreach
                          ? 'Selected'
                          : isPlainLanguage
                            ? 'Send Help'
                            : 'Prioritise'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="he-table-wrap">
          <table className="he-data-table">
            <caption className="sr-only">
              Disaggregated synthetic micro-zone metrics for {scenario.title}
            </caption>
            <thead>
              <tr>
                <th scope="col">Cell</th>
                <th scope="col">{isPlainLanguage ? 'Block Name' : 'Micro-Zone'}</th>
                <th scope="col">Day Heat</th>
                <th scope="col">Night Heat</th>
                <th scope="col">Canopy</th>
                <th scope="col">Tin/Vuln Housing</th>
                <th scope="col">Walk</th>
                <th scope="col">Missing Est.</th>
                {allowOutreachSelection && <th scope="col">Outreach</th>}
              </tr>
            </thead>
            <tbody>
              {analysis.zones.map((zone) => {
                const isSelectedForOutreach = selectedOutreachZoneIds.includes(zone.id);
                return (
                  <tr key={zone.id}>
                    <td>{zone.code}</td>
                    <td>
                      <button
                        type="button"
                        className="he-link-btn"
                        onClick={() => handleInspect(zone.id)}
                      >
                        {isPlainLanguage ? zone.plainLanguageName : zone.name}
                      </button>
                    </td>
                    <td>{zone.surfaceTempC} °C</td>
                    <td>{zone.nightTempC} °C</td>
                    <td>{zone.treeCanopyPct}%</td>
                    <td>{zone.vulnerableHousingPct}%</td>
                    <td>{zone.coolingWalkMinutes} min</td>
                    <td>
                      ~{zone.estimatedMissingResidents} ({zone.uncountedSharePct}%)
                    </td>
                    {allowOutreachSelection && (
                      <td>
                        <button
                          type="button"
                          className={`he-btn he-btn--small ${
                            isSelectedForOutreach ? 'he-btn--primary' : 'he-btn--secondary'
                          }`}
                          aria-pressed={isSelectedForOutreach}
                          onClick={() => onToggleOutreachZone?.(zone.id)}
                        >
                          {isSelectedForOutreach ? 'Selected' : 'Select'}
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Selected Zone Inspector Drawer */}
      {activeZone && (
        <div className="he-inspector-box" aria-live="polite">
          <div className="he-inspector-box__head">
            <strong>
              Cell {activeZone.code}:{' '}
              {isPlainLanguage ? activeZone.plainLanguageName : activeZone.name}
            </strong>
            <span className="he-badge-subtle">
              Exposure Index: {activeZone.compositeExposureIndex}/100
            </span>
          </div>
          <p className="he-inspector-box__detail">
            <strong>{isPlainLanguage ? 'Housing:' : 'Housing Profile:'}</strong>{' '}
            {isPlainLanguage ? activeZone.plainLanguageHousingType : activeZone.housingType}
          </p>
          <p className="he-inspector-box__detail">
            <strong>{isPlainLanguage ? 'Cooling Access:' : 'Service Access Note:'}</strong>{' '}
            {isPlainLanguage ? activeZone.plainLanguageAccessNote : activeZone.accessNote}
          </p>
          <div className="he-inspector-metrics">
            <span>Day: {activeZone.surfaceTempC} °C</span>
            <span>Night: {activeZone.nightTempC} °C</span>
            <span>Trees: {activeZone.treeCanopyPct}%</span>
            <span>Vuln Housing: {activeZone.vulnerableHousingPct}%</span>
            <span>Walk: {activeZone.coolingWalkMinutes} min</span>
            <span>
              Uncounted: ~{activeZone.estimatedMissingResidents.toLocaleString()} (
              {activeZone.uncountedSharePct}%)
            </span>
          </div>
        </div>
      )}

      {/* Outreach Budget Preview */}
      {allowOutreachSelection && (
        <div className="he-outreach-preview" aria-live="polite">
          <div>
            <strong>
              {isPlainLanguage ? 'Selected Outreach Blocks' : 'Outreach Deployment Plan'} (
              {outreachEval.selectedZoneIds.length}/{outreachEval.budget}):
            </strong>{' '}
            {outreachEval.selectedZones.length > 0
              ? outreachEval.selectedZones.map((z) => z.code).join(', ')
              : isPlainLanguage
                ? 'None selected yet'
                : 'Select up to 2 micro-zones above'}
          </div>
          <div>
            <span>
              {isPlainLanguage ? outreachEval.plainLanguageReachLabel : outreachEval.equityReachLabel} —{' '}
              ~{outreachEval.coveredMissingResidents.toLocaleString()} of{' '}
              {outreachEval.totalMissingResidents.toLocaleString()} uncounted residents reached (
              {outreachEval.missingCoveragePct}%)
            </span>
          </div>
        </div>
      )}

      <p className="he-privacy-micro-note">
        <ShieldCheck size={14} aria-hidden="true" />
        <span>{scenario.spatialGrid?.aggregationNote}</span>
      </p>
    </section>
  );
}
