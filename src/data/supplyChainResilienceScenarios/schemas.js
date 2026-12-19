/**
 * Reusable Schema Definitions & Constants for the Civic Supply Chain Resilience Game (#3556).
 *
 * Designed so contributors can author new levels cleanly in `src/data/supplyChainResilienceScenarios/`
 * without modifying React UI components.
 */

export const DATA_SCHEMA_VERSION = '1.0.0';
export const SUPPORTED_SCHEMA_VERSIONS = Object.freeze(['1.0.0']);
export const LEGACY_MIGRATABLE_VERSIONS = Object.freeze(['0.9.0']);
export const STALE_SOURCE_DAYS = 180;

export const SUPPLY_DOMAINS = Object.freeze({
  WATER: 'water',
  MEDICINE: 'medicine',
  SANITATION: 'sanitation',
});

export const GAME_MODES = Object.freeze({
  PRACTICE: 'practice',
  GUIDED: 'guided',
});

export const STAGE_ORDER = Object.freeze([
  'inventory',
  'distribution',
  'branching',
  'debrief',
]);

export const STAGE_LABELS = Object.freeze({
  inventory: {
    standard: '1. Inventory & Signal Audit',
    plain: '1. Check Stock & Alerts',
  },
  distribution: {
    standard: '2. Equity Allocation & Escalation',
    plain: '2. Share Supplies & Call Backup',
  },
  branching: {
    standard: '3. Disruption Twist & Safeguards',
    plain: '3. Handle a Surprise & Check List',
  },
  debrief: {
    standard: '4. Learning Debrief & Evidence',
    plain: '4. See Why & Check Rules',
  },
});

export const SIGNAL_CLASSIFICATIONS = Object.freeze([
  {
    id: 'verified_shortage',
    label: 'Verified Essential Shortage',
    plainLabel: 'Real Verified Supply Need',
  },
  {
    id: 'unverified_rumor',
    label: 'Unverified Rumor / Hoarding Risk',
    plainLabel: 'Unchecked Rumor (Verify First)',
  },
  {
    id: 'stale_ledger',
    label: 'Stale / Superseded Stock Ledger',
    plainLabel: 'Old Stock Count (Do Not Rely On)',
  },
]);

export const SCENARIO_SCHEMA_FIELDS = Object.freeze([
  { field: 'id', type: 'string', required: true, rule: 'Unique scenario ID' },
  { field: 'slug', type: 'string', required: true, rule: 'URL-safe unique slug' },
  { field: 'schemaVersion', type: 'string', required: true, rule: `One of ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}` },
  { field: 'level', type: 'number', required: true, rule: 'Positive integer level (1, 2, 3...)' },
  { field: 'domain', type: 'string', required: true, rule: 'water | medicine | sanitation' },
  { field: 'synthetic', type: 'boolean', required: true, rule: 'Must be true (100% fictional data)' },
  { field: 'jurisdiction', type: 'string', required: true, rule: 'Non-empty municipal/state jurisdiction' },
  { field: 'effectiveDate', type: 'string', required: true, rule: 'YYYY-MM-DD ISO date' },
  { field: 'lastVerifiedOn', type: 'string', required: true, rule: 'YYYY-MM-DD ISO date' },
  { field: 'inventoryProfile', type: 'object', required: true, rule: 'Positive stock, demand, and reserve buffer bounds' },
  { field: 'demandZones', type: 'Array<DemandZone>', required: true, rule: '>= 2 fictional zones with equityWeight and minimumFloorUnits' },
  { field: 'ruleSources', type: 'Array<RuleSource>', required: true, rule: '>= 2 official/advisory sources with verified boolean' },
  { field: 'supplySignals', type: 'Array<SupplySignal>', required: true, rule: '>= 3 incoming signals with expectedClassification & reasoning' },
  { field: 'escalationProtocols', type: 'Array<EscalationProtocol>', required: true, rule: '>= 3 escalation protocols with reserveUnlockUnits & reasoning' },
  { field: 'branchRules', type: 'Array<BranchRule>', required: true, rule: '>= 2 priority-sorted rules ending with default fallback' },
  { field: 'coordinationChecklist', type: 'Array<ChecklistItem>', required: true, rule: '>= 3 non-clinical & zero-PII safeguards' },
  { field: 'hints', type: 'object', required: true, rule: 'Non-empty hint arrays for inventory, distribution, branching, debrief' },
  { field: 'scoringWeights', type: 'object', required: true, rule: '4 pillar weights summing strictly to 100' },
]);
