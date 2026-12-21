import { useState } from 'react';
import {
  Accessibility,
  AlertTriangle,
  CheckCircle2,
  Ear,
  Eye,
  MapPin,
  Maximize2,
  Table,
  UserCheck,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/accessibilityRouteSchema';

const PROFILE_ICON_MAP = {
  wheelchair_mobility: Accessibility,
  low_vision_tactile: Eye,
  deaf_hard_of_hearing: Ear,
  older_adult_stroller: UserCheck,
};

const JOURNEY_STATUS_META = {
  pass_accessible: {
    label: 'Pass — Accessible',
    plainLabel: 'Pass — Safe to Use',
    className: 'arb-pill--success',
    Icon: CheckCircle2,
  },
  pass_with_caution: {
    label: 'Caution — Partial Barriers',
    plainLabel: 'Careful — Some Barriers Left',
    className: 'arb-pill--warning',
    Icon: AlertTriangle,
  },
  blocked: {
    label: 'Blocked — Major Barrier',
    plainLabel: 'Blocked — Cannot Pass Safely',
    className: 'arb-pill--danger',
    Icon: XCircle,
  },
};

const SEGMENT_STATUS_STYLES = {
  accessible: {
    stroke: '#10b981',
    dash: 'none',
    marker: '✓',
    label: 'Accessible',
  },
  caution: {
    stroke: '#f59e0b',
    dash: '10 5',
    marker: '!',
    label: 'Caution',
  },
  blocked: {
    stroke: '#ef4444',
    dash: '4 4',
    marker: '✕',
    label: 'Blocked',
  },
};

export default function AccessibilityRouteMap({
  mapState,
  accessProfiles = [],
  profileEvaluations = [],
  selectedProfileId,
  onSelectProfile,
  isPlainLanguage = false,
  reducedMotion = false,
  t,
}) {
  const [viewMode, setViewMode] = useState('map'); // 'map' | 'table'
  const [zoomLevel, setZoomLevel] = useState(1);
  const [inspectedSegmentId, setInspectedSegmentId] = useState(
    () => mapState?.segments?.[0]?.id || null
  );

  const nodes = mapState?.nodes || [];
  const segments = mapState?.segments || [];
  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  const activeEvaluation =
    profileEvaluations.find((ev) => ev.profileId === selectedProfileId) ||
    profileEvaluations[0] ||
    null;

  const activeLegMap = new Map(
    (activeEvaluation?.legOutcomes || []).map((leg) => [leg.segmentId, leg])
  );

  const inspectedSegment =
    segments.find((s) => s.id === inspectedSegmentId) || segments[0] || null;

  const activeStatusMeta =
    JOURNEY_STATUS_META[activeEvaluation?.journeyStatus || 'blocked'] ||
    JOURNEY_STATUS_META.blocked;
  const StatusIcon = activeStatusMeta.Icon;

  return (
    <section
      className="arb-card arb-map-section"
      aria-labelledby="arb-map-heading"
    >
      <div className="arb-map-header">
        <div>
          <h2 id="arb-map-heading" className="arb-section-title">
            {t(
              'routeBuilder.mapTitle',
              'Interactive Fictional Corridor Map & Access-Need Journey Tester'
            )}
          </h2>
          <p className="arb-muted-text">
            {t(
              'routeBuilder.mapSubtitle',
              'Inspect broken barriers, see repairs update live on the route, and test whether each commuter access need can complete the journey.'
            )}
          </p>
        </div>

        <div className="arb-map-toolbar" role="group" aria-label="Map display controls">
          <button
            type="button"
            className={`arb-btn ${viewMode === 'map' ? 'arb-btn--primary' : 'arb-btn--ghost'}`}
            aria-pressed={viewMode === 'map'}
            onClick={() => setViewMode('map')}
          >
            <MapPin size={15} aria-hidden="true" />
            {t('routeBuilder.mapViewBtn', 'Schematic Map')}
          </button>
          <button
            type="button"
            className={`arb-btn ${viewMode === 'table' ? 'arb-btn--primary' : 'arb-btn--ghost'}`}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            <Table size={15} aria-hidden="true" />
            {t('routeBuilder.tableViewBtn', 'Accessible Table')}
          </button>
        </div>
      </div>

      {/* Access-Need Journey Tester Selector */}
      <div className="arb-profile-tester" aria-label="Test journey by access need">
        <div className="arb-profile-tester__head">
          <span className="arb-label">
            {t('routeBuilder.testJourneyLabel', 'Test This Route for Access Need:')}
          </span>
          {activeEvaluation && (
            <span className={`arb-pill ${activeStatusMeta.className}`}>
              <StatusIcon size={14} aria-hidden="true" />
              {isPlainLanguage
                ? activeStatusMeta.plainLabel
                : activeStatusMeta.label}{' '}
              ({activeEvaluation.passableSegments}/{activeEvaluation.totalSegments} legs pass)
            </span>
          )}
        </div>

        <div className="arb-profile-grid" role="group" aria-label="Commuter access profiles">
          {accessProfiles.map((prof) => {
            const Icon = PROFILE_ICON_MAP[prof.id] || Accessibility;
            const evalResult = profileEvaluations.find((ev) => ev.profileId === prof.id);
            const profMeta =
              JOURNEY_STATUS_META[evalResult?.journeyStatus || 'blocked'] ||
              JOURNEY_STATUS_META.blocked;
            const isSelected = prof.id === selectedProfileId;

            return (
              <button
                key={prof.id}
                type="button"
                aria-pressed={isSelected}
                className={`arb-profile-btn ${isSelected ? 'is-selected' : ''}`}
                onClick={() => onSelectProfile(prof.id)}
              >
                <div className="arb-profile-btn__top">
                  <span className="arb-profile-btn__name">
                    <Icon size={15} aria-hidden="true" />
                    {resolveTextVariant(prof.label, isPlainLanguage, t)}
                  </span>
                  <span className={`arb-pill ${profMeta.className}`}>
                    {isPlainLanguage ? profMeta.plainLabel : profMeta.label}
                  </span>
                </div>
                <span className="arb-profile-btn__desc">
                  {resolveTextVariant(prof.summary, isPlainLanguage, t)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Map Canvas OR Accessible Table View */}
      {viewMode === 'map' ? (
        <div className="arb-map-canvas-wrap">
          <div className="arb-zoom-controls">
            <span className="arb-muted-text">
              Repaired Segments: <strong>{mapState?.accessibleCount || 0}</strong> /{' '}
              {mapState?.totalSegments || 0} • Continuity:{' '}
              <strong>{mapState?.routeContinuityPct || 0}%</strong>
            </span>
            <div className="arb-zoom-btns">
              <button
                type="button"
                className="arb-btn arb-btn--ghost"
                aria-label="Zoom in route map"
                onClick={() => setZoomLevel((z) => Math.min(1.45, Number((z + 0.15).toFixed(2))))}
              >
                <ZoomIn size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="arb-btn arb-btn--ghost"
                aria-label="Zoom out route map"
                onClick={() => setZoomLevel((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
              >
                <ZoomOut size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="arb-btn arb-btn--ghost"
                aria-label="Reset route map zoom"
                onClick={() => setZoomLevel(1)}
              >
                <Maximize2 size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="arb-svg-viewport">
            <svg
              viewBox="0 0 820 380"
              className={`arb-svg-map ${reducedMotion ? 'is-reduced-motion' : ''}`}
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'center center',
              }}
              role="img"
              aria-label={`Fictional accessibility route map with ${nodes.length} public facilities and ${segments.length} route segments`}
            >
              <defs>
                <pattern id="arb-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="var(--map-grid, rgba(148,163,184,0.16))"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="820" height="380" fill="url(#arb-grid)" />

              {/* Route Segments */}
              {segments.map((seg, idx) => {
                const n1 = nodeById.get(seg.fromNodeId);
                const n2 = nodeById.get(seg.toNodeId);
                if (!n1 || !n2) return null;

                const legOutcome = activeLegMap.get(seg.id);
                const effectiveStatus = legOutcome?.legStatus || seg.status;
                const styleMeta =
                  SEGMENT_STATUS_STYLES[effectiveStatus] || SEGMENT_STATUS_STYLES.blocked;
                const midX = (n1.x + n2.x) / 2;
                const midY = (n1.y + n2.y) / 2;
                const isInspected = inspectedSegment?.id === seg.id;

                return (
                  <g
                    key={seg.id}
                    className="arb-svg-segment-group"
                    onClick={() => setInspectedSegmentId(seg.id)}
                  >
                    {isInspected && (
                      <line
                        x1={n1.x}
                        y1={n1.y}
                        x2={n2.x}
                        y2={n2.y}
                        stroke="var(--accent-main, #38bdf8)"
                        strokeOpacity="0.35"
                        strokeWidth="14"
                        strokeLinecap="round"
                      />
                    )}
                    <line
                      x1={n1.x}
                      y1={n1.y}
                      x2={n2.x}
                      y2={n2.y}
                      stroke={styleMeta.stroke}
                      strokeWidth={effectiveStatus === 'accessible' ? 6 : 5}
                      strokeDasharray={styleMeta.dash}
                      strokeLinecap="round"
                    />
                    <circle
                      cx={midX}
                      cy={midY}
                      r="14"
                      fill={styleMeta.stroke}
                      stroke="var(--bg-surface, #0e0e11)"
                      strokeWidth="2.5"
                    />
                    <text
                      x={midX}
                      y={midY + 4}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="11"
                      fontWeight="700"
                    >
                      {styleMeta.marker}
                    </text>
                    <text
                      x={midX}
                      y={midY + 28}
                      textAnchor="middle"
                      fill="var(--map-label, #f1f5f9)"
                      fontSize="10"
                      fontWeight="600"
                    >
                      Seg {idx + 1}: {styleMeta.label}
                    </text>
                  </g>
                );
              })}

              {/* Fictional Public Facility Nodes */}
              {nodes.map((node, idx) => {
                const isOrigin = node.id === mapState?.originNodeId;
                const isDest = node.id === mapState?.destinationNodeId;
                const fill =
                  node.condition === 'accessible'
                    ? '#10b981'
                    : node.condition === 'caution'
                      ? '#f59e0b'
                      : '#ef4444';
                const nodeLabel = resolveTextVariant(node.name, isPlainLanguage, t);

                return (
                  <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
                    <circle
                      r={isOrigin || isDest ? 17 : 14}
                      fill={fill}
                      stroke="#ffffff"
                      strokeWidth="2.5"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="11"
                      fontWeight="800"
                    >
                      {idx + 1}
                    </text>
                    <rect
                      x="-68"
                      y="-40"
                      width="136"
                      height="20"
                      rx="6"
                      fill="var(--map-halo, rgba(15,23,42,0.9))"
                    />
                    <text
                      x="0"
                      y="-26"
                      textAnchor="middle"
                      fill="var(--map-label, #f1f5f9)"
                      fontSize="10"
                      fontWeight="700"
                    >
                      {nodeLabel.length > 24 ? `${nodeLabel.slice(0, 23)}…` : nodeLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Keyboard-focusable segment inspector buttons + legend */}
          <div className="arb-map-legend" aria-label="Map barrier legend">
            <span>
              <strong className="arb-legend-chip arb-legend-chip--blocked">✕ Dashed Red</strong>{' '}
              {t('routeBuilder.legendBlocked', 'Blocked Barrier')}
            </span>
            <span>
              <strong className="arb-legend-chip arb-legend-chip--caution">! Long-Dash Amber</strong>{' '}
              {t('routeBuilder.legendCaution', 'Partial / Caution')}
            </span>
            <span>
              <strong className="arb-legend-chip arb-legend-chip--ok">✓ Solid Green</strong>{' '}
              {t('routeBuilder.legendAccessible', 'Accessible & Repaired')}
            </span>
          </div>

          <div
            className="arb-segment-tabs"
            role="group"
            aria-label="Inspect route segments with keyboard"
          >
            {segments.map((seg, idx) => {
              const legOutcome = activeLegMap.get(seg.id);
              const effStatus = legOutcome?.legStatus || seg.status;
              const isSelected = inspectedSegment?.id === seg.id;
              return (
                <button
                  key={seg.id}
                  type="button"
                  aria-pressed={isSelected}
                  className={`arb-segment-chip ${isSelected ? 'is-selected' : ''} arb-segment-chip--${effStatus}`}
                  onClick={() => setInspectedSegmentId(seg.id)}
                >
                  <span>
                    Seg {idx + 1}: {resolveTextVariant(seg.label, isPlainLanguage, t)}
                  </span>
                  <span className="arb-segment-chip__status">
                    {SEGMENT_STATUS_STYLES[effStatus]?.label || effStatus}
                  </span>
                </button>
              );
            })}
          </div>

          {inspectedSegment && (
            <div className="arb-segment-detail" role="status" aria-live="polite">
              <div className="arb-segment-detail__head">
                <strong>
                  {resolveTextVariant(inspectedSegment.label, isPlainLanguage, t)}
                </strong>
                <span className="arb-code-tag">{inspectedSegment.barrierCategory}</span>
              </div>
              <p className="arb-segment-detail__body">
                {inspectedSegment.repairNote
                  ? inspectedSegment.repairNote
                  : resolveTextVariant(inspectedSegment.barrierSummary, isPlainLanguage, t)}
              </p>
            </div>
          )}
        </div>
      ) : (
        /* Accessible Tabular Alternative (WCAG 2.1 AA) */
        <div className="arb-table-wrap">
          <table className="arb-assumptions-table">
            <thead>
              <tr>
                <th scope="col">{t('routeBuilder.colSegment', 'Corridor Segment')}</th>
                <th scope="col">{t('routeBuilder.colBarrierType', 'Barrier Category')}</th>
                <th scope="col">{t('routeBuilder.colProfileStatus', 'Status for Selected Profile')}</th>
                <th scope="col">{t('routeBuilder.colDetails', 'Barrier / Repair Status')}</th>
              </tr>
            </thead>
            <tbody>
              {segments.map((seg, idx) => {
                const legOutcome = activeLegMap.get(seg.id);
                const effStatus = legOutcome?.legStatus || seg.status;
                return (
                  <tr key={seg.id}>
                    <td>
                      <strong>
                        Segment {idx + 1}: {resolveTextVariant(seg.label, isPlainLanguage, t)}
                      </strong>
                    </td>
                    <td>
                      <span className="arb-code-tag">{seg.barrierCategory}</span>
                    </td>
                    <td>
                      <span
                        className={`arb-pill ${
                          effStatus === 'accessible'
                            ? 'arb-pill--success'
                            : effStatus === 'caution'
                              ? 'arb-pill--warning'
                              : 'arb-pill--danger'
                        }`}
                      >
                        {SEGMENT_STATUS_STYLES[effStatus]?.label || effStatus}
                      </span>
                    </td>
                    <td>
                      {seg.repairNote
                        ? seg.repairNote
                        : resolveTextVariant(seg.barrierSummary, isPlainLanguage, t)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
