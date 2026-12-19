import { level1ResidentialBanquetCurfew } from './level1-residential-banquet-curfew.js';
import { level2SilenceZoneClinicConstruction } from './level2-silence-zone-clinic-construction.js';
import { level3MixedCommercialDgEscalation } from './level3-mixed-commercial-dg-escalation.js';

export const LOG_CLASSIFICATION_LABELS = {
  lawful_safe_log: 'Lawful & Safe Time Log',
  privacy_or_safety_risk: 'Privacy or Safety Risk (Exclude)',
  incomplete_time_context: 'Incomplete Time / Zone Context',
};

export const NOISE_EVIDENCE_LAB_SCENARIOS = [
  level1ResidentialBanquetCurfew,
  level2SilenceZoneClinicConstruction,
  level3MixedCommercialDgEscalation,
];

export const SCENARIO_BY_ID = Object.fromEntries(
  NOISE_EVIDENCE_LAB_SCENARIOS.map((scenario) => [scenario.id, scenario])
);

export const LEVEL_DEFINITIONS = NOISE_EVIDENCE_LAB_SCENARIOS.map((scenario) => ({
  id: scenario.id,
  slug: scenario.slug,
  level: scenario.level,
  levelLabel: scenario.levelLabel,
  title: scenario.title,
  plainTitle: scenario.plainTitle,
  estimatedMinutes: scenario.estimatedMinutes,
  dataVersion: scenario.dataVersion,
}));
