import {
  Accessibility,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Droplets,
  Navigation,
  Plus,
  Sparkles,
  Trees,
  Trash2,
  Umbrella,
} from 'lucide-react';
import {
  DIMENSION_META,
  INTERVENTION_TYPE_META,
  RESILIENCE_DIMENSIONS,
  resolveTextVariant,
} from '../../data/climatePlannerSchema';

const TYPE_ICONS = {
  shade: Trees,
  drainage: Umbrella,
  water_point: Droplets,
  accessible_route: Navigation,
  cooling_space: Building2,
};

export default function WardGridPlanner({
  scenario,
  interventions = [],
  placements = {},
  simulation,
  selectedZoneId,
  onSelectZone,
  onPlaceIntervention,
  onRemoveIntervention,
  onClearAll,
  placementMessage = '',
  isPlainLanguage = false,
  t = null,
  language = 'en',
}) {
  const zones = scenario?.zones || [];
  const activeZone = zones.find((z) => z.id === selectedZoneId) || zones[0] || null;
  const interventionsById = Object.fromEntries(interventions.map((i) => [i.id, i]));
  const constraints = scenario?.climateConstraints || {};

  const targetSummary = [
    {
      key: 'heatSafety',
      label: isPlainLanguage ? 'Heat Target' : 'Heat Safety',
      current: simulation.metrics.heatSafety,
      target: constraints.minHeatSafetyTarget || 55,
      met: simulation.targetsMet.heatTargetMet,
    },
    {
      key: 'floodResilience',
      label: isPlainLanguage ? 'Flood Target' : 'Flood Resilience',
      current: simulation.metrics.floodResilience,
      target: constraints.minFloodResilienceTarget || 50,
      met: simulation.targetsMet.floodTargetMet,
    },
    {
      key: 'universalAccess',
      label: isPlainLanguage ? 'Access Target' : 'Universal Access',
      current: simulation.metrics.universalAccess,
      target: constraints.minUniversalAccessTarget || 50,
      met: simulation.targetsMet.accessTargetMet,
    },
  ];

  return (
    <div className="ctp-grid-planner">
      {/* Budget & Climate Constraint Telemetry */}
      <div className="ctp-telemetry-strip" role="region" aria-label="Ward budget and climate constraints">
        <div className="ctp-stat-tile">
          <span className="ctp-stat-tile__label">Capital Budget</span>
          <strong className="ctp-stat-tile__value">
            ₹{simulation.spentLakhs}L / ₹{simulation.budgetLakhs}L
          </strong>
          <span className="ctp-small ctp-muted">
            Remaining: ₹{simulation.remainingLakhs}L
          </span>
        </div>

        <div className="ctp-stat-tile">
          <span className="ctp-stat-tile__label">Climate Stress Context</span>
          <strong className="ctp-stat-tile__value">
            +{constraints.peakHeatAnomalyC}°C • {constraints.monsoonSurgeMmHr} mm/hr
          </strong>
          <span className="ctp-small ctp-muted">
            Net water draw: {simulation.totalWaterDraw} / {simulation.maxWaterDrawUnits} units{' '}
            {simulation.targetsMet.waterCapMet ? '(Within cap)' : '(Exceeded)'}
          </span>
        </div>

        <div className="ctp-stat-tile">
          <span className="ctp-stat-tile__label">Targets Satisfied</span>
          <div className="ctp-target-pills">
            {targetSummary.map((item) => (
              <span
                key={item.key}
                className={`ctp-pill ${item.met ? 'ctp-pill--success' : 'ctp-pill--neutral'}`}
              >
                {item.met ? (
                  <CheckCircle2 size={12} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={12} aria-hidden="true" />
                )}
                <span>
                  {item.label}: {item.current}/{item.target}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="ctp-planner-columns">
        {/* Left: Interactive Ward Zones */}
        <section className="ctp-ward-zones" aria-label="Fictional ward zones map grid">
          <div className="ctp-section-row">
            <h3 className="ctp-section-title">
              {isPlainLanguage ? '1. Pick a Neighbourhood Spot' : '1. Select a Fictional Ward Zone'}
            </h3>
            {simulation.placementCount > 0 && (
              <button
                type="button"
                className="ctp-btn ctp-btn--ghost"
                onClick={onClearAll}
              >
                <Trash2 size={14} aria-hidden="true" />
                <span>Clear All Placements</span>
              </button>
            )}
          </div>

          <div className="ctp-zone-grid">
            {zones.map((zone) => {
              const placedIds = placements[zone.id] || [];
              const isSelected = activeZone?.id === zone.id;
              const zoneName = resolveTextVariant(zone.name, isPlainLanguage, t, language);
              const zoneContext = resolveTextVariant(zone.context, isPlainLanguage, t, language);

              return (
                <div
                  key={zone.id}
                  className={`ctp-zone-card ${isSelected ? 'ctp-zone-card--selected' : ''}`}
                >
                  <button
                    type="button"
                    className="ctp-zone-select-btn"
                    aria-pressed={isSelected}
                    onClick={() => onSelectZone(zone.id)}
                  >
                    <div className="ctp-zone-card__head">
                      <strong>{zoneName}</strong>
                      <span className="ctp-pill ctp-pill--neutral">
                        {placedIds.length}/{zone.maxSlots || 2} slots
                      </span>
                    </div>
                    <p className="ctp-small ctp-muted">{zoneContext}</p>
                    <div className="ctp-hazard-row" aria-label="Baseline zone hazards">
                      <span>Heat {zone.heatHazard}%</span>
                      <span>Flood {zone.floodHazard}%</span>
                      <span>Barrier {zone.accessBarrier}%</span>
                    </div>
                    <p className="ctp-small ctp-zone-vuln">
                      <Accessibility size={13} aria-hidden="true" />
                      <span>Focus group: {zone.vulnerableGroup}</span>
                    </p>
                  </button>

                  {placedIds.length > 0 && (
                    <ul className="ctp-placed-list" aria-label={`Placed upgrades in ${zoneName}`}>
                      {placedIds.map((pid) => {
                        const item = interventionsById[pid];
                        if (!item) return null;
                        const label = resolveTextVariant(item.name, isPlainLanguage, t, language);
                        return (
                          <li key={pid} className="ctp-placed-chip">
                            <span>
                              {label} (₹{item.costLakhs}L)
                            </span>
                            <button
                              type="button"
                              className="ctp-chip-remove"
                              aria-label={`Remove ${label} from ${zoneName}`}
                              onClick={() => onRemoveIntervention(zone.id, pid)}
                            >
                              Remove
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Intervention Palette & Live Trade-off Feedback */}
        <aside className="ctp-palette-column" aria-label="Adaptation interventions and live outcomes">
          <div className="ctp-card">
            <h3 className="ctp-section-title">
              {isPlainLanguage ? '2. Add an Upgrade to Selected Spot' : '2. Place Adaptation Interventions'}
            </h3>
            {activeZone && (
              <p className="ctp-small ctp-muted ctp-active-zone-note">
                Active zone:{' '}
                <strong>
                  {resolveTextVariant(activeZone.name, isPlainLanguage, t, language)}
                </strong>{' '}
                — priority needs:{' '}
                {(activeZone.recommendedTypes || [])
                  .map((typeId) =>
                    isPlainLanguage
                      ? INTERVENTION_TYPE_META[typeId]?.plainLabel
                      : INTERVENTION_TYPE_META[typeId]?.label
                  )
                  .join(', ')}
              </p>
            )}

            {placementMessage && (
              <div className="ctp-inline-alert" role="status" aria-live="polite">
                <AlertTriangle size={15} aria-hidden="true" />
                <span>{placementMessage}</span>
              </div>
            )}

            <div className="ctp-intervention-list">
              {interventions.map((item) => {
                const Icon = TYPE_ICONS[item.type] || Sparkles;
                const itemName = resolveTextVariant(item.name, isPlainLanguage, t, language);
                const itemDesc = resolveTextVariant(item.description, isPlainLanguage, t, language);
                const itemTradeoff = resolveTextVariant(item.tradeoffNote, isPlainLanguage, t, language);
                const alreadyInZone = (placements[activeZone?.id] || []).includes(item.id);
                const overBudget = simulation.spentLakhs + item.costLakhs > simulation.budgetLakhs;

                return (
                  <div key={item.id} className="ctp-intervention-card">
                    <div className="ctp-intervention-card__head">
                      <div className="ctp-intervention-title">
                        <Icon size={17} aria-hidden="true" />
                        <strong>{itemName}</strong>
                      </div>
                      <span className="ctp-cost-badge">₹{item.costLakhs}L</span>
                    </div>
                    <p className="ctp-small">{itemDesc}</p>
                    <p className="ctp-small ctp-muted">
                      <strong>Trade-off:</strong> {itemTradeoff}
                    </p>
                    <button
                      type="button"
                      className="ctp-btn ctp-btn--primary ctp-btn--sm"
                      disabled={!activeZone || alreadyInZone || overBudget}
                      onClick={() => activeZone && onPlaceIntervention(activeZone.id, item.id)}
                    >
                      <Plus size={14} aria-hidden="true" />
                      <span>
                        {alreadyInZone
                          ? 'Already in Zone'
                          : overBudget
                            ? `Needs ₹${item.costLakhs}L`
                            : `Place in ${
                                activeZone
                                  ? resolveTextVariant(activeZone.name, isPlainLanguage, t, language).split('.')[0]
                                  : 'Zone'
                              }`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Inclusive Resilience Bars */}
          <div className="ctp-card" aria-label="Live resilience outcomes">
            <h3 className="ctp-section-title">Live Ward Resilience &amp; Trade-Offs</h3>
            <div className="ctp-metrics-list">
              {RESILIENCE_DIMENSIONS.map((dim) => {
                const meta = DIMENSION_META[dim];
                const val = simulation.metrics[dim] || 0;
                return (
                  <div key={dim} className="ctp-metric-row">
                    <div className="ctp-metric-row__labels">
                      <span>{isPlainLanguage ? meta.plainLabel : meta.label}</span>
                      <strong>{val}/100</strong>
                    </div>
                    <div
                      className="ctp-progress-track"
                      role="progressbar"
                      aria-valuenow={val}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={meta.label}
                    >
                      <div className="ctp-progress-fill" style={{ width: `${val}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {simulation.synergies.length > 0 && (
              <div className="ctp-feedback-box ctp-feedback-box--synergy">
                <strong>Active Design Synergies:</strong>
                <ul>
                  {simulation.synergies.map((syn) => (
                    <li key={syn.id}>{syn.label}</li>
                  ))}
                </ul>
              </div>
            )}

            {simulation.tradeoffs.length > 0 && (
              <div className="ctp-feedback-box ctp-feedback-box--tradeoff">
                <strong>Trade-Off Alerts:</strong>
                <ul>
                  {simulation.tradeoffs.slice(0, 3).map((tr) => (
                    <li key={tr.id}>{tr.message}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
