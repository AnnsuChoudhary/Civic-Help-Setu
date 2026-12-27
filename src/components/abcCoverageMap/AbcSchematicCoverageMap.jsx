import { COVERAGE_BANDS, SCHEMATIC_MAP_ZONES } from '../../data/abcCoverageMapData.js';
import { getCoverageBandMeta } from '../../services/abcCoverageMapService.js';

/**
 * Accessible, low-bandwidth schematic zone map (zero external tile requests, zero feeder GPS pins).
 * Supports mouse click, keyboard Enter/Space selection, band legend, and a screen-reader table view.
 */
export default function AbcSchematicCoverageMap({
  selectedZoneId = 'all',
  onSelectZone,
  lowBandwidth = false,
}) {
  const handleSelect = (zoneId) => {
    if (!onSelectZone) return;
    onSelectZone(selectedZoneId === zoneId ? 'all' : zoneId);
  };

  const handleKeyDown = (event, zoneId) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleSelect(zoneId);
    }
  };

  const activeZone = SCHEMATIC_MAP_ZONES.find((z) => z.id === selectedZoneId) || null;

  return (
    <section className="chs-abc-card" aria-labelledby="abc-schematic-map-heading">
      <div className="chs-abc-map-header">
        <div>
          <h2 id="abc-schematic-map-heading">
            Aggregate Coverage Schematic Map (Illustrative — No Live Feed)
          </h2>
          <p className="chs-abc-muted">
            Zone-level transparency layout only. Does <strong>not</strong> display exact animal locations, feeder addresses, or live ward headcounts. Select any zone to filter records below.
          </p>
        </div>
        {selectedZoneId !== 'all' ? (
          <button
            type="button"
            className="chs-abc-btn chs-abc-btn-secondary"
            onClick={() => onSelectZone && onSelectZone('all')}
          >
            Show all zones
          </button>
        ) : null}
      </div>

      <ul className="chs-abc-band-legend" aria-label="Coverage map status legend">
        {COVERAGE_BANDS.map((band) => (
          <li key={band.id} className="chs-abc-legend-item">
            <span
              className="chs-abc-legend-swatch"
              style={{ backgroundColor: band.fill, borderColor: band.stroke }}
              aria-hidden="true"
            />
            <span>
              <strong>{band.shortLabel}:</strong> {band.label}
            </span>
          </li>
        ))}
      </ul>

      {!lowBandwidth ? (
        <div className="chs-abc-svg-wrap">
          <svg
            viewBox="0 0 640 326"
            className="chs-abc-schematic-svg"
            role="img"
            aria-label="Schematic aggregate zone map of municipal Animal Birth Control transparency disclosures"
          >
            <rect x="0" y="0" width="640" height="326" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1" />
            {SCHEMATIC_MAP_ZONES.map((zone) => {
              const band = getCoverageBandMeta(zone.band, COVERAGE_BANDS) || COVERAGE_BANDS[4];
              const isSelected = selectedZoneId === zone.id;
              return (
                <g
                  key={zone.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${zone.label} — ${band.label}. ${zone.coverageNote}`}
                  className="chs-abc-zone-group"
                  onClick={() => handleSelect(zone.id)}
                  onKeyDown={(e) => handleKeyDown(e, zone.id)}
                >
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    rx="10"
                    fill={band.fill}
                    stroke={isSelected ? '#0f172a' : band.stroke}
                    strokeWidth={isSelected ? 3.5 : 1.75}
                  />
                  <text
                    x={zone.x + 14}
                    y={zone.y + 28}
                    fontSize="12"
                    fontWeight="700"
                    fill={band.text}
                  >
                    {zone.code} · {band.shortLabel.toUpperCase()}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 54}
                    fontSize="12"
                    fontWeight="600"
                    fill="#0f172a"
                  >
                    {zone.label.replace(/^Illustrative /, '')}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 78}
                    fontSize="10.5"
                    fill="#334155"
                  >
                    Tier: {zone.jurisdictionLevel}
                  </text>
                  <text
                    x={zone.x + 14}
                    y={zone.y + 100}
                    fontSize="10"
                    fill="#475569"
                  >
                    {zone.coverageNote.slice(0, 34)}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <p className="chs-abc-inline-notice">
          Low-bandwidth mode is active — schematic graphic hidden. Use the accessible zone table below.
        </p>
      )}

      {activeZone ? (
        <div className="chs-abc-active-zone" role="status">
          <strong>Selected zone:</strong> {activeZone.label} ({activeZone.code}) — {activeZone.facilityCountNote}. {activeZone.contractorDisclosureNote}.
        </div>
      ) : null}

      <div className="chs-abc-table-scroll">
        <table className="chs-abc-table" aria-label="Accessible zone-level transparency summary table">
          <thead>
            <tr>
              <th scope="col">Zone</th>
              <th scope="col">Authority Tier</th>
              <th scope="col">Transparency Band</th>
              <th scope="col">Coverage / Disclosure Note</th>
              <th scope="col">Filter</th>
            </tr>
          </thead>
          <tbody>
            {SCHEMATIC_MAP_ZONES.map((zone) => {
              const band = getCoverageBandMeta(zone.band, COVERAGE_BANDS) || COVERAGE_BANDS[4];
              const isSelected = selectedZoneId === zone.id;
              return (
                <tr key={zone.id} className={isSelected ? 'chs-abc-row-selected' : undefined}>
                  <th scope="row">
                    {zone.code} — {zone.label}
                  </th>
                  <td>{zone.jurisdictionLevel}</td>
                  <td>
                    <span
                      className="chs-abc-badge"
                      style={{ backgroundColor: band.fill, color: band.text, borderColor: band.stroke }}
                    >
                      {band.label}
                    </span>
                  </td>
                  <td>{zone.coverageNote}</td>
                  <td>
                    <button
                      type="button"
                      className="chs-abc-btn chs-abc-btn-small"
                      aria-pressed={isSelected}
                      onClick={() => handleSelect(zone.id)}
                    >
                      {isSelected ? 'Selected' : 'Filter'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
