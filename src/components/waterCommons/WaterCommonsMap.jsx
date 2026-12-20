import { useRef } from 'react';
import {
  Activity,
  CloudRain,
  Droplets,
  FlaskConical,
  Home,
  MapPin,
  Wrench,
} from 'lucide-react';
import { resolveTextVariant } from '../../data/waterCommonsSchema';

const NODE_ICONS = {
  catchment: CloudRain,
  aquifer: Droplets,
  distribution: Wrench,
  quality_node: FlaskConical,
  household_cluster: Home,
};

function getZoneStatus(kind, metrics = {}) {
  const recharge = metrics.watershedRecharge ?? 40;
  const leakage = metrics.leakageControl ?? 40;
  const quality = metrics.waterQuality ?? 45;
  const supply = metrics.householdSupply ?? 45;
  const equity = metrics.accessEquity ?? 40;

  switch (kind) {
    case 'catchment':
      return recharge >= 60
        ? { label: 'Healthy Recharge', badgeClass: 'wcs-pill--success' }
        : { label: 'Silted / Low Recharge', badgeClass: 'wcs-pill--warning' };
    case 'aquifer':
      return recharge >= 55
        ? { label: 'Balanced Water Table', badgeClass: 'wcs-pill--success' }
        : { label: 'Drawdown Alert', badgeClass: 'wcs-pill--danger' };
    case 'distribution':
      return leakage >= 60
        ? { label: 'Mains Stabilised', badgeClass: 'wcs-pill--success' }
        : { label: 'High Pipe Leakage', badgeClass: 'wcs-pill--warning' };
    case 'quality_node':
      return quality >= 65
        ? { label: 'IS 10500 Safe Band', badgeClass: 'wcs-pill--success' }
        : { label: 'Contamination Watch', badgeClass: 'wcs-pill--danger' };
    case 'household_cluster':
      return equity >= 60 && supply >= 60
        ? { label: 'Equitable Supply', badgeClass: 'wcs-pill--success' }
        : { label: 'Tail-End Pressure Gap', badgeClass: 'wcs-pill--warning' };
    default:
      return { label: 'Monitoring', badgeClass: 'wcs-pill--neutral' };
  }
}

export default function WaterCommonsMap({
  zones = [],
  metrics = {},
  activeStageId = null,
  selectedZoneId = null,
  onSelectZone,
  isPlainLanguage = false,
  t = (_k, fb) => fb,
}) {
  const zoneRefs = useRef([]);
  const inspectedId = selectedZoneId || zones[0]?.id || null;
  const inspectedZone = zones.find((z) => z.id === inspectedId) || zones[0] || null;

  const handleZoneKeyDown = (event, index) => {
    if (zones.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const next = (index + 1) % zones.length;
      zoneRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = (index - 1 + zones.length) % zones.length;
      zoneRefs.current[prev]?.focus();
    }
  };

  if (!Array.isArray(zones) || zones.length === 0) return null;

  return (
    <section className="wcs-card wcs-map-card" aria-labelledby="wcs-map-heading">
      <div className="wcs-map-header">
        <div className="wcs-map-header__title">
          <Activity size={18} aria-hidden="true" />
          <div>
            <h2 id="wcs-map-heading" className="wcs-section-title">
              {t(
                'waterCommons.mapHeading',
                'Interactive Fictional Watershed Schematic: Nodes, Alerts & Reporting Channels'
              )}
            </h2>
            <p className="wcs-muted-text">
              {t(
                'waterCommons.mapSubtitle',
                'Select or arrow-navigate any synthetic node to inspect how catchment recharge, leakage, contamination alerts, and tail-end equity connect.'
              )}
            </p>
          </div>
        </div>
        <span className="wcs-pill wcs-pill--synthetic">
          {t('waterCommons.mapSyntheticTag', 'Fictional Schematic (No Real GPS)')}
        </span>
      </div>

      <div
        className="wcs-map-grid"
        role="group"
        aria-label={t('waterCommons.mapGroupLabel', 'Fictional watershed system nodes')}
      >
        {zones.map((zone, idx) => {
          const Icon = NODE_ICONS[zone.kind] || Droplets;
          const status = getZoneStatus(zone.kind, metrics);
          const isSelected = zone.id === inspectedZone?.id;
          const isStageActive = Boolean(activeStageId && zone.linkedStageId === activeStageId);

          return (
            <button
              key={zone.id}
              ref={(el) => {
                zoneRefs.current[idx] = el;
              }}
              type="button"
              className={`wcs-map-node ${isSelected ? 'is-selected' : ''} ${
                isStageActive ? 'is-active-stage' : ''
              }`}
              aria-pressed={isSelected}
              onClick={() => onSelectZone?.(zone.id)}
              onKeyDown={(e) => handleZoneKeyDown(e, idx)}
            >
              <div className="wcs-map-node__top">
                <span className={`wcs-pill ${status.badgeClass}`}>{status.label}</span>
                {isStageActive && (
                  <span className="wcs-pill wcs-pill--accent">
                    <MapPin size={12} aria-hidden="true" />
                    {t('waterCommons.activeNodeTag', 'Active Stage')}
                  </span>
                )}
              </div>
              <strong className="wcs-map-node__name">
                <Icon size={15} aria-hidden="true" />
                <span>{resolveTextVariant(zone.name, isPlainLanguage, t)}</span>
              </strong>
            </button>
          );
        })}
      </div>

      {inspectedZone && (
        <div className="wcs-map-inspector" aria-live="polite">
          <div className="wcs-map-inspector__head">
            <strong>{resolveTextVariant(inspectedZone.name, isPlainLanguage, t)}</strong>
            <span className={`wcs-pill ${getZoneStatus(inspectedZone.kind, metrics).badgeClass}`}>
              {getZoneStatus(inspectedZone.kind, metrics).label}
            </span>
          </div>
          <p className="wcs-map-inspector__role">
            {resolveTextVariant(inspectedZone.roleSummary, isPlainLanguage, t)}
          </p>
          <div className="wcs-map-inspector__meta">
            <div>
              <span className="wcs-label">
                {t('waterCommons.nodeRiskLabel', 'System Vulnerability')}
              </span>
              <p>{resolveTextVariant(inspectedZone.riskIndicator, isPlainLanguage, t)}</p>
            </div>
            <div>
              <span className="wcs-label">
                {t('waterCommons.nodeReportingLabel', 'Community Reporting Pathway')}
              </span>
              <p>{resolveTextVariant(inspectedZone.reportingChannel, isPlainLanguage, t)}</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
