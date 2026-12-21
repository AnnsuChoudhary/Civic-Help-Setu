/**
 * @file climatePlannerAdapters.js
 * @description Localised data adapters for Climate Adaptation Town Planner (#3534).
 * Adapts baseline synthetic ward constraints, heat/flood stress multipliers, water-draw
 * caps, and localised plain-language/i18n guidance to regional climate contexts without
 * hard-coding separate UI screens.
 */

import { validateLocalisedAdapter } from '../data/climatePlannerSchema.js';

export const CLIMATE_ADAPTERS = Object.freeze({
  'up-gangetic-plain': {
    id: 'up-gangetic-plain',
    availability: 'available',
    label: {
      standard: 'Gangetic Plain — Severe Heatwave & Monsoon Surge',
      plain: 'Plain Region — Very Hot Summers & Heavy Monsoon Rain',
      locales: { hi: 'गंगा का मैदान — तीव्र लू और मानसूनी जलभराव' },
    },
    jurisdictionContext: 'Uttar Pradesh / Bihar Urban Local Bodies (Synthetic Profile)',
    effectiveDate: '2026-04-01',
    reviewedAt: '2026-10-15',
    climateMultipliers: {
      heatSafetyWeight: 1.15,
      floodResilienceWeight: 1.1,
      waterSecurityWeight: 1.05,
      universalAccessWeight: 1.0,
      peakHeatDeltaC: 0.4,
      monsoonDeltaMmHr: 10,
      waterCapDelta: 0,
    },
    localGuidance: {
      standard:
        'Emphasises afternoon shade corridors, solar-backed cooling shelters during grid dips, and silt-trapped bioswales ahead of July–August cloudbursts.',
      plain:
        'Focuses on shade paths, solar fans in cool rooms, and clear drains before heavy July–August rain.',
      locales: {
        hi: 'दोपहर की छाया, बिजली कटौती में सोलर कूलिंग शेल्टर और मानसून से पहले बायोस्वेल सफाई पर केंद्रित।',
      },
    },
  },
  'coastal-humid-delta': {
    id: 'coastal-humid-delta',
    availability: 'available',
    label: {
      standard: 'Coastal Humid Delta — High Heat Index & Tidal Drainage',
      plain: 'Coastal Region — Sticky Heat & Tidal Flooding',
      locales: { hi: 'तटीय डेल्टा — उच्च आर्द्र गर्मी और तटीय जलभराव' },
    },
    jurisdictionContext: 'Coastal Municipal Corporations (Synthetic Profile)',
    effectiveDate: '2026-05-01',
    reviewedAt: '2026-10-20',
    climateMultipliers: {
      heatSafetyWeight: 1.05,
      floodResilienceWeight: 1.25,
      waterSecurityWeight: 1.0,
      universalAccessWeight: 1.05,
      peakHeatDeltaC: -0.3,
      monsoonDeltaMmHr: 22,
      waterCapDelta: 1,
    },
    localGuidance: {
      standard:
        'Prioritises permeable drainage, elevated step-free crossings, and cross-ventilated cooling rooms because high humidity reduces evaporative mist cooling.',
      plain:
        'Prioritises strong drains, raised smooth paths, and breezy cool rooms since humid air makes mist sprays less effective.',
    },
  },
  'semi-arid-water-scarce': {
    id: 'semi-arid-water-scarce',
    availability: 'available',
    label: {
      standard: 'Semi-Arid Urban Belt — Dry Heat & Tight Water Cap',
      plain: 'Dry Region — Extreme Sun & Scarce Water',
      locales: { hi: 'अर्ध-शुष्क क्षेत्र — तेज धूप और सीमित जल संसाधन' },
    },
    jurisdictionContext: 'Semi-Arid Municipal Towns (Synthetic Profile)',
    effectiveDate: '2026-04-15',
    reviewedAt: '2026-10-22',
    climateMultipliers: {
      heatSafetyWeight: 1.2,
      floodResilienceWeight: 0.9,
      waterSecurityWeight: 1.25,
      universalAccessWeight: 1.0,
      peakHeatDeltaC: 0.9,
      monsoonDeltaMmHr: -15,
      waterCapDelta: -1,
    },
    localGuidance: {
      standard:
        'Tightens water-draw limits (-1 unit); favours structural shade pergolas, cool-roof shelters, and soakaway water standposts over water-heavy lawns.',
      plain:
        'Stricter water budget (-1 unit); favours shade roofs, cool rooms, and water-saving standposts.',
    },
  },
  'mountain-cold-draft': {
    id: 'mountain-cold-draft',
    availability: 'unavailable',
    label: {
      standard: 'High-Altitude Cold & Landslide Belt (Unavailable)',
      plain: 'Mountain Region (Not Ready Yet)',
    },
    unavailableReason: {
      standard:
        'Localised mountain climate adapter is disabled until slope-stabilisation and winter thermal-shelter thresholds pass source review.',
      plain:
        'This mountain region adapter is not ready yet. Please choose an active region.',
    },
  },
});

export function listClimateAdapters() {
  return Object.values(CLIMATE_ADAPTERS);
}

export function getDefaultAdapterId() {
  const firstAvailable = Object.values(CLIMATE_ADAPTERS).find(
    (adapter) => adapter.availability === 'available'
  );
  return firstAvailable?.id || 'up-gangetic-plain';
}

export function validateAllAdapters(adapters = CLIMATE_ADAPTERS) {
  const errors = [];
  for (const [id, adapter] of Object.entries(adapters || {})) {
    const res = validateLocalisedAdapter(adapter, id);
    if (!res.valid) errors.push(...res.errors);
  }
  return { valid: errors.length === 0, errors };
}

/**
 * Pure adapter transformer: merges scenario baseline constraints with the chosen
 * regional climate adapter. Never mutates the input scenario.
 */
export function applyLocalisedAdapter(scenario, adapterId = getDefaultAdapterId()) {
  const adapter = CLIMATE_ADAPTERS[adapterId] || CLIMATE_ADAPTERS[getDefaultAdapterId()];
  if (!scenario) {
    return { status: 'empty', adapter, adaptedScenario: null };
  }
  if (scenario.availability === 'unavailable') {
    return { status: 'unavailable_scenario', adapter, adaptedScenario: scenario };
  }
  if (!adapter || adapter.availability === 'unavailable') {
    return { status: 'unavailable_adapter', adapter, adaptedScenario: scenario };
  }

  const mult = adapter.climateMultipliers || {};
  const baseConstraints = scenario.climateConstraints || {};
  const adaptedConstraints = {
    ...baseConstraints,
    peakHeatAnomalyC: Number(
      ((baseConstraints.peakHeatAnomalyC || 4.0) + (mult.peakHeatDeltaC || 0)).toFixed(1)
    ),
    monsoonSurgeMmHr: Math.max(
      20,
      Math.round((baseConstraints.monsoonSurgeMmHr || 60) + (mult.monsoonDeltaMmHr || 0))
    ),
    maxWaterDrawUnits: Math.max(
      2,
      (baseConstraints.maxWaterDrawUnits || 4) + (mult.waterCapDelta || 0)
    ),
    minHeatSafetyTarget: Math.min(
      85,
      Math.round((baseConstraints.minHeatSafetyTarget || 55) * (mult.heatSafetyWeight >= 1.15 ? 1.03 : 1))
    ),
    minFloodResilienceTarget: Math.min(
      85,
      Math.round((baseConstraints.minFloodResilienceTarget || 50) * (mult.floodResilienceWeight >= 1.2 ? 1.05 : 1))
    ),
    minUniversalAccessTarget: baseConstraints.minUniversalAccessTarget || 50,
  };

  return {
    status: 'ready',
    adapter,
    adaptedScenario: {
      ...scenario,
      activeAdapterId: adapter.id,
      climateConstraints: adaptedConstraints,
      climateMultipliers: mult,
    },
  };
}
