import { kaveriWardTransitHandoff } from './kaveri-ward-transit-handoff.js';
import { rampurPmjayEntitlementContinuity } from './rampur-pmjay-entitlement-continuity.js';
import { janakpurElderCaregiverCoordination } from './janakpur-elder-caregiver-coordination.js';

export const DISCHARGE_CONTINUITY_SCENARIOS = [
  kaveriWardTransitHandoff,
  rampurPmjayEntitlementContinuity,
  janakpurElderCaregiverCoordination,
];

export const DISCHARGE_SCENARIO_LEVELS = [
  {
    id: 'foundational',
    label: 'Foundational',
    plainLabel: 'Starter',
    description: 'Single-hospital exit coordination: wheelchair bay, OPD slot, transit pass, and signed papers.',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    plainLabel: 'Medium',
    description: 'Cashless entitlement clearance, non-detention rights, and voluntary digital record consent.',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    plainLabel: 'Multi-Step',
    description: 'Inter-facility rural drop-back, CHC tele-followup linking, and older-adult caregiver support.',
  },
];

export default DISCHARGE_CONTINUITY_SCENARIOS;
