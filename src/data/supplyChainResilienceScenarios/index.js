import { level1WaterChlorinationOutage } from './level1-water-chlorination-outage.js';
import { level2MedicineColdChainBuffer } from './level2-medicine-cold-chain-buffer.js';
import { level3SanitationCompoundDisruption } from './level3-sanitation-compound-disruption.js';

export const SUPPLY_CHAIN_SCENARIOS = Object.freeze([
  level1WaterChlorinationOutage,
  level2MedicineColdChainBuffer,
  level3SanitationCompoundDisruption,
]);

export const SUPPLY_CHAIN_SCENARIO_BY_ID = Object.freeze(
  Object.fromEntries(
    SUPPLY_CHAIN_SCENARIOS.flatMap((scenario) => [
      [scenario.id, scenario],
      [scenario.slug, scenario],
    ])
  )
);

export const SUPPLY_CHAIN_LEVEL_CATALOG = Object.freeze(
  SUPPLY_CHAIN_SCENARIOS.map((scenario) => ({
    level: scenario.level,
    domain: scenario.domain,
    scenarioId: scenario.id,
    slug: scenario.slug,
    label: scenario.levelLabel,
    plainLabel: scenario.plainLevelLabel,
  }))
);

export function loadSupplyChainScenarios() {
  return SUPPLY_CHAIN_SCENARIOS;
}

export function findSupplyChainScenario(idOrSlug) {
  if (!idOrSlug || typeof idOrSlug !== 'string') return null;
  return SUPPLY_CHAIN_SCENARIO_BY_ID[idOrSlug.trim()] || null;
}
