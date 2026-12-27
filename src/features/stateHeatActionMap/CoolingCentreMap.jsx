import { CATEGORY_LABELS } from './catalog.js';

const MARKER_SHAPES = {
  cooling_centre: 'circle',
  drinking_water: 'diamond',
  heat_advisory: 'square',
  ward_measure: 'square',
};

function getMarkerClass(record, selectedId) {
  const classes = ['heat-map-pin'];
  if (record.id === selectedId) classes.push('heat-map-pin--selected');
  if (record.status.isSevereFlag) classes.push('heat-map-pin--warning');
  else if (record.category === 'cooling_centre') classes.push('heat-map-pin--cooling');
  else if (record.category === 'drinking_water') classes.push('heat-map-pin--water');
  else classes.push('heat-map-pin--advisory');
  return classes.join(' ');
}

export default function CoolingCentreMap({
  records,
  selectedId,
  onSelect,
  lang = 'en',
  t,
}) {
  const mappedRecords = records.filter((item) => item.schematicCoord);

  return (
    <section
      className="heat-map-panel"
      aria-labelledby="heat-schematic-map-heading"
    >
      <div className="heat-map-header">
        <h3 id="heat-schematic-map-heading">{t.mapTitle}</h3>
        <p className="heat-map-disclaimer">{t.mapNotice}</p>
      </div>

      <div className="heat-map-canvas-wrap">
        <svg
          className="heat-map-svg"
          viewBox="0 0 100 100"
          role="img"
          aria-labelledby="heat-schematic-map-svg-title heat-schematic-map-svg-desc"
          preserveAspectRatio="xMidYMid meet"
        >
          <title id="heat-schematic-map-svg-title">{t.mapTitle}</title>
          <desc id="heat-schematic-map-svg-desc">
            {`Schematic regional grid displaying ${mappedRecords.length} published heat action plan markers. Use the accessible marker buttons below the diagram or press Enter on any focused marker to inspect timestamps and alternatives.`}
          </desc>

          {/* Subtle schematic grid lines */}
          <rect x="2" y="2" width="96" height="96" rx="4" className="heat-map-bg" />
          {[20, 40, 60, 80].map((pos) => (
            <g key={pos} aria-hidden="true">
              <line x1={pos} y1="4" x2={pos} y2="96" className="heat-map-grid" />
              <line x1="4" y1={pos} x2="96" y2={pos} className="heat-map-grid" />
            </g>
          ))}

          {/* Schematic corridor lines for visual orientation (non-geographic) */}
          <g aria-hidden="true" className="heat-map-corridors">
            <text x="8" y="10" className="heat-map-zone-label">NORTH</text>
            <text x="72" y="10" className="heat-map-zone-label">EAST</text>
            <text x="8" y="93" className="heat-map-zone-label">WEST / SOUTH</text>
            <text x="68" y="93" className="heat-map-zone-label">SCHEMATIC ONLY</text>
          </g>

          {mappedRecords.map((record) => {
            const { x, y } = record.schematicCoord;
            const shape = MARKER_SHAPES[record.category] || 'circle';
            const label = `${record.stateCode} · ${record.district}: ${record.latest.title[lang]} (${t.freshnessLabels[record.status.primaryStatus]})`;
            const isSelected = record.id === selectedId;

            return (
              <g
                key={record.id}
                className={getMarkerClass(record, selectedId)}
                role="button"
                tabIndex={0}
                aria-label={label}
                aria-pressed={isSelected}
                onClick={() => onSelect(record.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(record.id);
                  }
                }}
              >
                {isSelected && (
                  <circle cx={x} cy={y} r="5.6" className="heat-map-halo" aria-hidden="true" />
                )}
                {shape === 'circle' && (
                  <circle cx={x} cy={y} r="3.4" />
                )}
                {shape === 'diamond' && (
                  <polygon
                    points={`${x},${y - 3.8} ${x + 3.8},${y} ${x},${y + 3.8} ${x - 3.8},${y}`}
                  />
                )}
                {shape === 'square' && (
                  <rect x={x - 3.1} y={y - 3.1} width="6.2" height="6.2" rx="1" />
                )}
                <text
                  x={x}
                  y={y + 7.2}
                  textAnchor="middle"
                  className="heat-map-pin-label"
                  aria-hidden="true"
                >
                  {record.stateCode}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Keyboard-friendly marker quick-list for screen readers & mobile taps */}
      <div className="heat-map-quick-buttons" role="group" aria-label={t.mapTitle}>
        {mappedRecords.map((record) => {
          const active = record.id === selectedId;
          return (
            <button
              key={record.id}
              type="button"
              className={`heat-chip-btn${active ? ' heat-chip-btn--active' : ''}`}
              aria-pressed={active}
              onClick={() => onSelect(record.id)}
            >
              <span className="heat-chip-code">{record.stateCode}</span>
              <span>{record.district}</span>
              <span className="heat-chip-cat">
                ({CATEGORY_LABELS[record.category]?.[lang] || record.category})
              </span>
            </button>
          );
        })}
      </div>

      <div className="heat-map-legend" aria-label={t.mapLegendHeading}>
        <span className="heat-legend-item">
          <span className="heat-dot heat-dot--cooling" aria-hidden="true" />
          {t.legendCooling}
        </span>
        <span className="heat-legend-item">
          <span className="heat-dot heat-dot--water" aria-hidden="true" />
          {t.legendWater}
        </span>
        <span className="heat-legend-item">
          <span className="heat-dot heat-dot--advisory" aria-hidden="true" />
          {t.legendAdvisory}
        </span>
        <span className="heat-legend-item">
          <span className="heat-dot heat-dot--warning" aria-hidden="true" />
          {t.legendWarning}
        </span>
      </div>
    </section>
  );
}
