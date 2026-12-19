import { level1BrowserSessionStall } from './level1-browser-session-stall.js';
import { level2NetworkUploadDrop } from './level2-network-upload-drop.js';
import { level3MissingFieldSilentSubmit } from './level3-missing-field-silent-submit.js';
import { level4PortalOutage503 } from './level4-portal-outage-503.js';
import { level5BackendStatusPending } from './level5-backend-status-pending.js';

export const SERVICE_RELIABILITY_SCENARIOS = [
  level1BrowserSessionStall,
  level2NetworkUploadDrop,
  level3MissingFieldSilentSubmit,
  level4PortalOutage503,
  level5BackendStatusPending,
];

export const SCENARIO_BY_ID = Object.fromEntries(
  SERVICE_RELIABILITY_SCENARIOS.map((scenario) => [scenario.id, scenario])
);

export const LEVEL_DEFINITIONS = SERVICE_RELIABILITY_SCENARIOS.map((scenario) => ({
  id: scenario.id,
  levelNumber: scenario.level.levelNumber,
  tier: scenario.level.tier,
  label: scenario.level.label,
  plainLabel: scenario.level.plainLabel,
  title: scenario.title,
  plainTitle: scenario.plainTitle,
  correctCategory: scenario.diagnosis.correctCategory,
  estimatedMinutes: scenario.level.estimatedMinutes,
}));
