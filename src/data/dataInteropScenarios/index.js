import { assetDrainageCulvertSync } from './asset-drainage-culvert-sync.js';
import { projectSchoolSolarConvergence } from './project-school-solar-convergence.js';
import { serviceRequestWaterGrievanceDedup } from './service-request-water-grievance-dedup.js';

export const SCENARIO_SCHEMA_VERSION = '1.0.0';
export const DATA_VERSION = '2026.12.1';
export const DEFAULT_DATA_VERSION = DATA_VERSION;

export const INTEROP_DOMAINS = Object.freeze({
  asset: {
    id: 'asset',
    label: 'Municipal Assets',
    plainLabel: 'City Assets (Drains & Infrastructure)',
  },
  project: {
    id: 'project',
    label: 'Public Works Projects',
    plainLabel: 'Public Projects & Sanctions',
  },
  service_request: {
    id: 'service_request',
    label: 'Service Requests',
    plainLabel: 'Service & Repair Tickets',
  },
});

export const DATA_INTEROP_SCENARIOS = Object.freeze([
  assetDrainageCulvertSync,
  projectSchoolSolarConvergence,
  serviceRequestWaterGrievanceDedup,
]);

export default DATA_INTEROP_SCENARIOS;
