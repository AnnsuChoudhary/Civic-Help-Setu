import { level1MetroLiftOutage } from './level1-metro-lift-outage.js';
import { level2MonsoonBusDiversion } from './level2-monsoon-bus-diversion.js';
import { level3SuburbanRailSurgeDisruption } from './level3-suburban-rail-surge-disruption.js';

export const TRANSIT_DISRUPTION_SCENARIOS = [
  level1MetroLiftOutage,
  level2MonsoonBusDiversion,
  level3SuburbanRailSurgeDisruption,
];

export const TRANSIT_SCENARIO_BY_ID = Object.fromEntries(
  TRANSIT_DISRUPTION_SCENARIOS.map((scenario) => [scenario.slug, scenario])
);

export const TRANSIT_LEVEL_CATALOG = [
  {
    level: 1,
    id: 'level-1',
    label: 'Level 1 · Foundation Accessibility Reroute',
    plainLabel: 'Level 1 · Starter Step-Free Reroute',
    description:
      'Single-station lift outage with low-floor shuttle replacement, concession grace, and rumor filtering.',
  },
  {
    level: 2,
    id: 'level-2',
    label: 'Level 2 · Multi-Modal Diversion & Last-Mile Hold',
    plainLabel: 'Level 2 · Flood Detour & Last Bus Hold',
    description:
      'Monsoon bus diversion requiring visual/deaf-accessible bay cues, sheltered seating, and feeder hold protection.',
  },
  {
    level: 3,
    id: 'level-3',
    label: 'Level 3 · Compound Rail Failure & Fare-Protection Escalation',
    plainLabel: 'Level 3 · Train Breakdown & Multi-Step Fare Protection',
    description:
      'Signal outage across modes with electric-wheelchair ramp parity, escort vouchers, and anti-surge enforcement.',
  },
];

export function loadTransitDisruptionScenarios() {
  return TRANSIT_DISRUPTION_SCENARIOS.slice();
}

export function findTransitDisruptionScenario(slug) {
  if (!slug || typeof slug !== 'string') return null;
  return TRANSIT_SCENARIO_BY_ID[slug] || null;
}

export default TRANSIT_DISRUPTION_SCENARIOS;
