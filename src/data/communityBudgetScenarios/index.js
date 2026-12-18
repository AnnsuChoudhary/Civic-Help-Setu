import { amritpurWard4Scenario } from './amritpur-ward-4-assembly.js';
import { shastriBastiEquityScenario } from './shastri-basti-equity-assembly.js';
import { lohiaNagarTightFundsScenario } from './lohia-nagar-tight-funds.js';

export const PROPOSAL_CATEGORY_LABELS = {
  drainage_water: 'Drainage & Drinking Water',
  accessibility_health: 'Accessibility & Health',
  street_lighting: 'Streetlights & Night Safety',
  transit_safety: 'Walkways & Transit Safety',
  public_space: 'Public Space & Structures',
};

export const COMMUNITY_BUDGET_SCENARIOS = [
  amritpurWard4Scenario,
  shastriBastiEquityScenario,
  lohiaNagarTightFundsScenario,
];

export const SCENARIO_BY_ID = Object.fromEntries(
  COMMUNITY_BUDGET_SCENARIOS.map((scenario) => [scenario.id, scenario])
);

export const LEVEL_DEFINITIONS = COMMUNITY_BUDGET_SCENARIOS.map((scenario) => ({
  id: scenario.id,
  level: scenario.level,
  levelLabel: scenario.levelLabel,
  title: scenario.title,
  plainTitle: scenario.plainTitle,
  budgetLakhs: scenario.budgetLakhs,
  proposalCount: scenario.proposals.length,
  estimatedMinutes: scenario.estimatedMinutes,
}));
