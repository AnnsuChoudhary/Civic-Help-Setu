import { wardWaterDrainMeetingScenario } from './level1-ward-water-drain-meeting.js';
import { gramSabhaQuorumAdjournmentScenario } from './level2-gram-sabha-quorum-adjournment.js';
import { schoolSanitationAmendmentScenario } from './level3-school-sanitation-amendment.js';
import { healthRationSupersessionScenario } from './level4-health-ration-supersession.js';

export const MEETING_MINUTES_SCENARIOS = Object.freeze([
  wardWaterDrainMeetingScenario,
  gramSabhaQuorumAdjournmentScenario,
  schoolSanitationAmendmentScenario,
  healthRationSupersessionScenario,
]);

export const SCENARIO_BY_ID = Object.freeze(
  Object.fromEntries(MEETING_MINUTES_SCENARIOS.map((sc) => [sc.id, sc]))
);

export function getScenarioById(id) {
  if (!id || typeof id !== 'string') return null;
  return SCENARIO_BY_ID[id] || null;
}
