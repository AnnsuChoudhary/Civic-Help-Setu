/**
 * Foreign Remittance Purpose, Documentation and RBI Rule Change Monitor (#3951)
 *
 * Exports all models, fixtures, sources, and components for the feature.
 *
 * Strict Non-Inference Rule:
 * Missing fields (fees, deadlines, eligibility criteria, regulatory thresholds)
 * remain `null` and must be surfaced as unavailable/unconfirmed — never invented or inferred.
 * Uncertain or changing requirements are flagged instead of assumed.
 */

// ============================================================
// Models
// ============================================================

export {
  RESIDENCY_STATUS,
  COUNTRY,
  COUNTRY_CODES,
  TRANSACTION_PURPOSE,
  AUTHORITY,
  EVIDENCE_TYPE,
  SOURCE,
  WORKFLOW_STATE,
  STALENESS_THRESHOLD_DAYS,
  RULE_STATUS,
  BANK_POLICY_SCOPE,
  RESIDENCY_STATUS_LABELS,
  COUNTRY_CODES,
  TRANSACTION_PURPOSE_LABELS,
  AUTHORITY_LABELS,
  EVIDENCE_TYPE_LABELS,
  SOURCE_LABELS,
  WORKFLOW_STATE_LABELS,
  RULE_STATUS_LABELS,
} from './data/models/remittance-models';

// ============================================================
// Fixtures (test data)
// ============================================================

export {
  INDIAN_RESIDENT_SCENARIOS,
  NRI_SCENARIOS,
  DESTINATION_COUNTRY_SCENARIOS,
  CONFLICT_SCENARIOS,
  ERROR_SCENARIOS,
} from './data/fixtures/test-fixtures';

// ============================================================
// Official Sources
// ============================================================

export {
  RBI_SOURCES,
  DESTINATION_SOURCES,
  BANK_POLICY_SOURCES,
} from './data/sources/official-sources';

// ============================================================
// Components
// ============================================================

export {
  default as RemittanceJourney,
} from './components/remittance-journey.jsx';

export {
  default as CountrySelector,
} from './components/country-selector/country-selector.jsx';

export {
  default as PurposeSelector,
} from './components/purpose-selector/purpose-selector.jsx';

export {
  default as GuidanceDisplay,
} from './components/guidance-display/guidance-display.jsx';

export {
  default as Glossary,
} from './components/common/glossary.jsx';

// ============================================================
// Utility functions
// ============================================================

export {
  findScenario,
  isRuleStale,
};

// ============================================================
// Feature metadata
// ============================================================

export const FEATURE_INFO = {
  id: '3951',
  title: 'Foreign Remittance Purpose, Documentation and RBI Rule Change Monitor',
  description: 'Build purpose-based explainers for education, family maintenance, medical expenses, gifts, and other lawful transfers. Link RBI/FEMA and authorised dealer guidance, track effective dates, and route tax questions to professionals.',
  level: '3',
  status: 'implementation',
  lastUpdated: new Date().toISOString(),
};
