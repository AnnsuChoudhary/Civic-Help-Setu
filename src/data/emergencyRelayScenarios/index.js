/**
 * Synthetic Scenario Registry for the Civic Emergency Communication Relay Game (#3566).
 *
 * All scenarios are 100% fictional drills. No real emergency alerts are ever sent.
 */

import kamlaNagarMonsoonFlashFlood from './kamla-nagar-monsoon-flash-flood.js';
import meeraBastiHeatwavePowerCut from './meera-basti-heatwave-power-cut.js';
import suryaGhatChemicalSmokeRumor from './surya-ghat-chemical-smoke-rumor.js';

export const RELAY_CHANNELS = Object.freeze([
  { id: 'sms', label: 'SMS Text', plainLabel: 'Short SMS' },
  { id: 'audio', label: 'Audio / Voice', plainLabel: 'Voice & Audio' },
  { id: 'signage', label: 'Public Signage', plainLabel: 'Visual Signs' },
  { id: 'community_network', label: 'Community Network', plainLabel: 'Local Volunteers' },
]);

export const LEVEL_DEFINITIONS = Object.freeze([
  { level: 1, label: 'Level 1 · Foundation Relay', plainLabel: 'Level 1 · Basic Alert' },
  { level: 2, label: 'Level 2 · Accessibility & Power-Outage Relay', plainLabel: 'Level 2 · Power Cut & Access' },
  { level: 3, label: 'Level 3 · Misinformation Resilience & Compound Relay', plainLabel: 'Level 3 · Stopping Panic & Scams' },
]);

export const EMERGENCY_RELAY_SCENARIOS = Object.freeze([
  kamlaNagarMonsoonFlashFlood,
  meeraBastiHeatwavePowerCut,
  suryaGhatChemicalSmokeRumor,
]);

export const SCENARIO_BY_ID = Object.freeze(
  Object.fromEntries(EMERGENCY_RELAY_SCENARIOS.map((s) => [s.id, s]))
);

export function loadEmergencyRelayScenarios() {
  return [...EMERGENCY_RELAY_SCENARIOS];
}

export function findEmergencyRelayScenario(slugOrId) {
  if (!slugOrId || typeof slugOrId !== 'string') return null;
  const normalized = slugOrId.trim();
  return (
    EMERGENCY_RELAY_SCENARIOS.find(
      (scenario) => scenario.slug === normalized || scenario.id === normalized
    ) || null
  );
}
