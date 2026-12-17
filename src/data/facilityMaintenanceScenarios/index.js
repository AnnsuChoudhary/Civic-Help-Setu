import { nandapurMonsoonWardScenario } from './nandapur-monsoon-ward.js';
import { suryaNagarSchoolCorridorScenario } from './surya-nagar-school-corridor.js';
import { kaveriBastiCompoundCrisisScenario } from './kaveri-basti-compound-crisis.js';

export const ASSET_TYPES = [
  { id: 'road', label: 'Roads & Crossings' },
  { id: 'drain', label: 'Stormwater Drains & Culverts' },
  { id: 'streetlight', label: 'Streetlights & Visibility' },
  { id: 'public_building', label: 'Public Buildings & Accessible Toilets' },
];

export const FACILITY_MAINTENANCE_SCENARIOS = [
  nandapurMonsoonWardScenario,
  suryaNagarSchoolCorridorScenario,
  kaveriBastiCompoundCrisisScenario,
];

export const SCENARIO_BY_ID = Object.fromEntries(
  FACILITY_MAINTENANCE_SCENARIOS.map((scenario) => [scenario.id, scenario])
);

export const LEVEL_DEFINITIONS = FACILITY_MAINTENANCE_SCENARIOS.map((scenario) => ({
  id: scenario.id,
  level: scenario.level,
  levelLabel: scenario.levelLabel,
  title: scenario.title,
  plainTitle: scenario.plainTitle,
  budgetLakhs: scenario.budgetLakhs,
  facilityCount: scenario.facilities.length,
  estimatedMinutes: scenario.estimatedMinutes,
}));
