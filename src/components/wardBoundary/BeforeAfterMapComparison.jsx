import { useMemo, useState } from 'react';
import { GitCompare, Layers, MapPin, Table2 } from 'lucide-react';
import { SERVICE_DOMAINS, computeBoundaryDiff } from '../../services/wardBoundarySimulatorService';

function WardSvgPanel({
  phase,
  title,
  mapComparison,
  selectedBlockId,
  onSelectBlock,
  domainFilter,
}) {
  const wards = phase === 'before' ? mapComparison.beforeWards : mapComparison.afterWards;
  const markers = (mapComparison.markers || []).filter((m) => {
    const phaseMatch = m.phase === 'both' || m.phase === phase;
    const domainMatch = domainFilter === 'all' || m.kind === domainFilter;
    return phaseMatch && domainMatch;
  });
  const routes = (mapComparison.routes || []).filter((r) => {
    const phaseMatch = r.phase === 'both' || r.phase === phase;
    const domainMatch = domainFilter === 'all' || r.kind === domainFilter;
    return phaseMatch && domainMatch;
  });

  return (
    <div className="wb-map-pane">
      <div className="wb-map-pane-header">
        <span className={`wb-phase-pill wb-phase-${phase}`}>{title}</span>
        <span className="wb-muted-sm">
          {wards.map((w) => w.label).join(' · ')}
        </span>
      </div>
      <svg
        viewBox={mapComparison.viewBox || '0 0 640 360'}
        className="wb-map-svg"
        role="img"
        aria-label={`${title} ward boundary map`}
      >
        <title>{`${title} ward boundary map`}</title>
        <desc>
          Fictional schematic map showing ward polygons, block locations, service offices, polling booths, and waste routes.
        </desc>

        {wards.map((w) => (
          <g key={w.id}>
            <polygon
              points={w.polygon}
              className={`wb-ward-poly wb-color-${w.colorToken || 'ward-a'}`}
            />
            <text
              x={w.labelPos?.x || 120}
              y={w.labelPos?.y || 60}
              textAnchor="middle"
              className="wb-ward-label"
            >
              {w.label}
            </text>
          </g>
        ))}

        {mapComparison.dividerLine && (
          <g>
            <line
              x1={mapComparison.dividerLine.x1}
              y1={mapComparison.dividerLine.y1}
              x2={mapComparison.dividerLine.x2}
              y2={mapComparison.dividerLine.y2}
              className={phase === 'after' ? 'wb-divider-active' : 'wb-divider-before'}
            />
            {mapComparison.dividerLabel && (
              <text
                x={
                  (mapComparison.dividerLine.x1 + mapComparison.dividerLine.x2) / 2
                }
                y={
                  Math.min(mapComparison.dividerLine.y1, mapComparison.dividerLine.y2) ===
                  Math.max(mapComparison.dividerLine.y1, mapComparison.dividerLine.y2)
                    ? mapComparison.dividerLine.y1 - 6
                    : 346
                }
                textAnchor="middle"
                className="wb-divider-label"
              >
                {mapComparison.dividerLabel}
              </text>
            )}
          </g>
        )}

        {routes.map((r) => (
          <path
            key={r.id}
            d={r.d}
            className="wb-waste-route-line"
            fill="none"
          />
        ))}

        {markers.map((mk) => (
          <g key={mk.id} transform={`translate(${mk.x}, ${mk.y})`}>
            <circle r="7" className={`wb-marker wb-marker-${mk.kind}`} />
            <text x="11" y="4" className="wb-marker-label">
              {mk.label}
            </text>
          </g>
        ))}

        {(mapComparison.blocks || []).map((blk) => {
          const isSelected = blk.id === selectedBlockId;
          const wardName = phase === 'before' ? blk.beforeWard : blk.afterWard;
          return (
            <g
              key={blk.id}
              transform={`translate(${blk.coords.x}, ${blk.coords.y})`}
              className="wb-block-group"
              onClick={() => onSelectBlock(blk.id)}
            >
              <rect
                x="-68"
                y="-22"
                width="136"
                height="44"
                rx="8"
                className={`wb-block-node ${isSelected ? 'is-selected' : ''} ${
                  blk.changed && phase === 'after' ? 'is-changed' : ''
                }`}
              />
              <text x="0" y="-3" textAnchor="middle" className="wb-block-name">
                {blk.name.split('·')[0].trim()}
              </text>
              <text x="0" y="13" textAnchor="middle" className="wb-block-ward">
                {wardName}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function BeforeAfterMapComparison({
  scenario,
  isPlainLanguage = false,
  reducedMotion = false,
}) {
  const mapComparison = scenario?.mapComparison;
  const blocks = mapComparison?.blocks || [];
  const [viewMode, setViewMode] = useState('side-by-side');
  const [domainFilter, setDomainFilter] = useState('all');
  const [selectedBlockId, setSelectedBlockId] = useState(blocks[0]?.id || '');
  const [showTable, setShowTable] = useState(false);

  const diff = useMemo(() => computeBoundaryDiff(scenario), [scenario]);

  if (!mapComparison || blocks.length === 0) {
    return null;
  }

  const activeBlock = blocks.find((b) => b.id === selectedBlockId) || blocks[0];
  const activeDelta = diff.blockDeltas.find((d) => d.id === activeBlock.id);

  return (
    <section
      className={`wb-card wb-map-section ${reducedMotion ? 'wb-reduced-motion' : ''}`}
      aria-labelledby="wb-map-heading"
    >
      <div className="wb-map-toolbar">
        <div>
          <h2 id="wb-map-heading" className="wb-section-heading">
            <GitCompare size={18} aria-hidden="true" />
            {isPlainLanguage
              ? 'Compare Old and New Ward Maps'
              : 'Before / After Municipal Boundary Comparison'}
          </h2>
          <p className="wb-muted-sm">
            {isPlainLanguage
              ? `${diff.changedBlocks} of ${diff.totalBlocks} blocks change. Select any block button below to compare services.`
              : `${diff.changedBlocks} of ${diff.totalBlocks} blocks affected (${diff.affectedHouseholds.toLocaleString()} households, ${diff.affectedOpenGrievances} open grievances). Select any block to inspect service shifts.`}
          </p>
        </div>

        <div className="wb-toolbar-controls">
          <div className="wb-segmented" role="group" aria-label="Map comparison view mode">
            <button
              type="button"
              className={`wb-seg-btn ${viewMode === 'side-by-side' ? 'is-active' : ''}`}
              aria-pressed={viewMode === 'side-by-side'}
              onClick={() => setViewMode('side-by-side')}
            >
              Side-by-Side
            </button>
            <button
              type="button"
              className={`wb-seg-btn ${viewMode === 'before' ? 'is-active' : ''}`}
              aria-pressed={viewMode === 'before'}
              onClick={() => setViewMode('before')}
            >
              Before
            </button>
            <button
              type="button"
              className={`wb-seg-btn ${viewMode === 'after' ? 'is-active' : ''}`}
              aria-pressed={viewMode === 'after'}
              onClick={() => setViewMode('after')}
            >
              After
            </button>
          </div>

          <button
            type="button"
            className="wb-btn-secondary"
            aria-expanded={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            <Table2 size={15} aria-hidden="true" />
            {showTable ? 'Hide Comparison Table' : 'Accessible Table View'}
          </button>
        </div>
      </div>

      <div className="wb-domain-filter-row" role="group" aria-label="Filter map overlays by service domain">
        <span className="wb-filter-label">
          <Layers size={14} aria-hidden="true" /> Overlay:
        </span>
        <button
          type="button"
          className={`wb-chip-btn ${domainFilter === 'all' ? 'is-active' : ''}`}
          aria-pressed={domainFilter === 'all'}
          onClick={() => setDomainFilter('all')}
        >
          All Services
        </button>
        {SERVICE_DOMAINS.map((dom) => (
          <button
            key={dom.id}
            type="button"
            className={`wb-chip-btn ${domainFilter === dom.id ? 'is-active' : ''}`}
            aria-pressed={domainFilter === dom.id}
            onClick={() => setDomainFilter(dom.id)}
          >
            {isPlainLanguage ? dom.plainLabel : dom.label} ({diff.domainChanges[dom.id]})
          </button>
        ))}
      </div>

      <div className={`wb-map-grid wb-view-${viewMode}`}>
        {(viewMode === 'side-by-side' || viewMode === 'before') && (
          <WardSvgPanel
            phase="before"
            title="Before Reorganisation"
            mapComparison={mapComparison}
            selectedBlockId={activeBlock.id}
            onSelectBlock={setSelectedBlockId}
            domainFilter={domainFilter}
          />
        )}
        {(viewMode === 'side-by-side' || viewMode === 'after') && (
          <WardSvgPanel
            phase="after"
            title="After Reorganisation"
            mapComparison={mapComparison}
            selectedBlockId={activeBlock.id}
            onSelectBlock={setSelectedBlockId}
            domainFilter={domainFilter}
          />
        )}
      </div>

      <div className="wb-block-selector" role="group" aria-label="Select neighbourhood block to inspect">
        {blocks.map((blk) => (
          <button
            key={blk.id}
            type="button"
            className={`wb-block-btn ${activeBlock.id === blk.id ? 'is-active' : ''}`}
            aria-pressed={activeBlock.id === blk.id}
            onClick={() => setSelectedBlockId(blk.id)}
          >
            <MapPin size={14} aria-hidden="true" />
            <span>{blk.name}</span>
            <span className="wb-block-badge">
              {blk.beforeWard} → {blk.afterWard}
            </span>
          </button>
        ))}
      </div>

      <div className="wb-block-inspector" role="region" aria-live="polite" aria-label="Selected block service comparison">
        <div className="wb-inspector-head">
          <strong>{activeBlock.name}</strong>
          <span className="wb-muted-sm">
            {activeBlock.beforeWard} → {activeBlock.afterWard} · {activeBlock.households} households ·{' '}
            {activeBlock.openGrievances} open grievances
          </span>
        </div>
        <div className="wb-inspector-grid">
          {SERVICE_DOMAINS.filter((d) => domainFilter === 'all' || domainFilter === d.id).map((dom) => {
            const beforeVal = activeBlock.beforeServices?.[dom.id] || '—';
            const afterVal = activeBlock.afterServices?.[dom.id] || '—';
            const changed = activeDelta?.changedDomains.includes(dom.id);
            return (
              <div key={dom.id} className={`wb-delta-card ${changed ? 'is-changed' : ''}`}>
                <div className="wb-delta-title">
                  <span>{isPlainLanguage ? dom.plainLabel : dom.label}</span>
                  <span className={`wb-status-tag ${changed ? 'tag-changed' : 'tag-same'}`}>
                    {changed ? 'Changed' : 'Unchanged'}
                  </span>
                </div>
                <p className="wb-delta-line">
                  <strong>Before:</strong> {beforeVal}
                </p>
                <p className="wb-delta-line">
                  <strong>After:</strong> {afterVal}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {showTable && (
        <div className="wb-table-wrap">
          <table className="wb-comparison-table">
            <caption>Before and After service comparison across all blocks</caption>
            <thead>
              <tr>
                <th scope="col">Block</th>
                <th scope="col">Ward Shift</th>
                <th scope="col">Service Jurisdiction (After)</th>
                <th scope="col">Polling Location (After)</th>
                <th scope="col">Waste Route (After)</th>
                <th scope="col">Grievance Owner (After)</th>
              </tr>
            </thead>
            <tbody>
              {blocks.map((blk) => (
                <tr key={blk.id}>
                  <th scope="row">{blk.name}</th>
                  <td>
                    {blk.beforeWard} → {blk.afterWard}
                  </td>
                  <td>{blk.afterServices?.jurisdiction}</td>
                  <td>{blk.afterServices?.polling}</td>
                  <td>{blk.afterServices?.waste}</td>
                  <td>{blk.afterServices?.grievance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
