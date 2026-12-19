/**
 * Deterministic Simulation Engine for Civic Supply Chain Resilience Game (#3556).
 *
 * Pure, side-effect-free logic:
 * - Validates reusable scenario, level, hint, scoring, and schema versioning (`1.0.0`, plus `0.9.0` migration).
 * - Enforces synthetic-only framing and strict non-clinical boundary (logistics only; zero medical/dosing advice).
 * - Evaluates official-source provenance, flags unverified claims (`verified === false`) and stale rules (`>180` days).
 * - Blocks accidental entry of Aadhaar, ABHA, PAN, OTPs, passwords, bank/UPI details, or tokens.
 * - Models inventory buffers, weighted distribution equity across vulnerable zones, escalation lead times,
 *   priority-ordered branching twists, and untimed non-competitive debriefs with full reasoning and evidence.
 */

import {
  DATA_SCHEMA_VERSION,
  GAME_MODES,
  LEGACY_MIGRATABLE_VERSIONS,
  SIGNAL_CLASSIFICATIONS,
  STAGE_LABELS,
  STAGE_ORDER,
  STALE_SOURCE_DAYS,
  SUPPLY_DOMAINS,
  SUPPORTED_SCHEMA_VERSIONS,
} from '../data/supplyChainResilienceScenarios/schemas.js';

export {
  DATA_SCHEMA_VERSION,
  GAME_MODES,
  LEGACY_MIGRATABLE_VERSIONS,
  SIGNAL_CLASSIFICATIONS,
  STAGE_LABELS,
  STAGE_ORDER,
  STALE_SOURCE_DAYS,
  SUPPLY_DOMAINS,
  SUPPORTED_SCHEMA_VERSIONS,
};

export const SIMULATION_ONLY_BANNER =
  'SIMULATION ONLY — SYNTHETIC OFFLINE DATA, NOT LIVE DEPOT TELEMETRY. All wards, supply counts, clinics, and alerts are fictional for civic logistics learning.';

export const PLAIN_SIMULATION_ONLY_BANNER =
  'PRACTICE GAME ONLY — MADE-UP TOWNS, STOCK NUMBERS, AND ALERTS. Nothing here connects to real hospitals, water boards, or stores.';

export const LIVE_VS_SIMULATED_NOTICE =
  'Simulated vs. Live Information: Bulletins marked "Simulated Live Board" are offline fictional training cards bundled on your device; this tool never connects to live depot, pharmacy, or municipal dispatch systems.';

export const PLAIN_LIVE_VS_SIMULATED_NOTICE =
  'Made-Up vs. Real Info: Notice cards marked "Simulated" are practice examples saved on your device. This game never connects to live supply offices.';

export const NON_CLINICAL_BOUNDARY_NOTICE =
  'Supply-Chain Logistics Only — NOT Clinical Advice: This game models inventory buffers, fair distribution, and escalation chains. It never diagnoses conditions, prescribes medicines, or gives clinical treatment recommendations.';

export const PLAIN_NON_CLINICAL_BOUNDARY_NOTICE =
  'Supplies & Delivery Practice Only — NOT Medical Advice: This game teaches how to share kits, water, and supplies fairly. Always follow a qualified doctor for health or medicine advice.';

export const NON_DETERMINATION_NOTICE =
  'Non-Determination Policy: Untimed educational feedback only. Practice scores never infer scheme eligibility, credibility, legal outcomes, or real-world supply risk.';

export const PLAIN_NON_DETERMINATION_NOTICE =
  'Learning Only: Your score only helps you practise. It never decides legal rights, scheme eligibility, or real-world safety.';

export const PRIVACY_NOTICE =
  'Zero Personal Data Required: Never enter Aadhaar, ABHA, bank/UPI details, passwords, OTPs, or sensitive identity documents.';

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const SENSITIVE_INPUT_RULES = [
  {
    code: 'AADHAAR_LIKE',
    regex: /\b\d{4}[\s-]?\d{4}\s?\d{4}\b|\b\d{4}-\d{4}-\d{4}\b/,
    message: 'Do not enter 12-digit identity or Aadhaar-like numbers.',
  },
  {
    code: 'ABHA_LIKE',
    regex: /\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/,
    message: 'Do not enter 14-digit health ID (ABHA-like) numbers.',
  },
  {
    code: 'PAN_LIKE',
    regex: /\b[A-Z]{5}\d{4}[A-Z]\b/i,
    message: 'Do not enter PAN-like tax identifiers.',
  },
  {
    code: 'OTP_OR_PIN',
    regex: /\b(?:otp|one[- ]?time[- ]?password|mpin|pin\s*code)\b\s*[:=]?\s*\d{4,8}|\b\d{6}\b/i,
    message: 'Do not enter OTPs, verification codes, or 6-digit PINs.',
  },
  {
    code: 'PASSWORD_OR_SECRET',
    regex: /\b(?:password|passcode|secret|auth[_ ]?token)\b\s*[:=]\s*\S+/i,
    message: 'Do not enter passwords or secret credentials.',
  },
  {
    code: 'FINANCIAL_OR_UPI',
    regex: /\b[a-z0-9._-]{2,}@[a-z]{2,}\b|\b(?:\d[ -]?){13,19}\b|\bifsc\b\s*[:=]?\s*[a-z]{4}0[a-z0-9]{6}/i,
    message: 'Do not enter bank account/card numbers, IFSC codes, or UPI IDs.',
  },
  {
    code: 'JWT_OR_KEY',
    regex: /eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*|-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----/i,
    message: 'Do not paste authentication tokens or private keys.',
  },
];

const OVERCLAIM_OR_CLINICAL_PATTERNS = [
  /live depot telemetry feed/i,
  /legally binding eligibility/i,
  /prescribe\s+\d+\s*mg/i,
  /take\s+\d+\s*(?:mg|tablets|capsules)\s+daily/i,
  /clinical diagnosis confirmed/i,
  /enter your aadhaar/i,
  /submit your otp/i,
  /enter bank account/i,
];

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
}

function parseIsoUtc(isoDate) {
  if (!isoDate || typeof isoDate !== 'string' || !ISO_DATE_REGEX.test(isoDate)) return null;
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  if (parsed.toISOString().slice(0, 10) !== isoDate) return null;
  return parsed;
}

export function selectPlainOrStandard(standardText, plainText, isPlainLanguage = false) {
  if (isPlainLanguage && typeof plainText === 'string' && plainText.trim()) {
    return plainText;
  }
  return standardText || plainText || '';
}

export function detectSensitiveInput(text) {
  if (typeof text !== 'string' || !text.trim()) {
    return { hasSensitive: false, violations: [] };
  }
  const violations = SENSITIVE_INPUT_RULES.filter((rule) => rule.regex.test(text)).map((rule) => ({
    code: rule.code,
    message: rule.message,
  }));
  return {
    hasSensitive: violations.length > 0,
    violations,
  };
}

/**
 * Migrates legacy `0.9.0` scenario drafts to current `1.0.0` schema cleanly.
 */
export function migrateScenarioSchema(rawScenario) {
  if (!rawScenario || typeof rawScenario !== 'object') {
    return { ok: false, migrated: false, scenario: null, errors: ['Scenario must be an object.'] };
  }

  const version = rawScenario.schemaVersion;
  if (SUPPORTED_SCHEMA_VERSIONS.includes(version)) {
    return { ok: true, migrated: false, scenario: rawScenario, errors: [] };
  }

  if (!LEGACY_MIGRATABLE_VERSIONS.includes(version)) {
    return {
      ok: false,
      migrated: false,
      scenario: null,
      errors: [`Unsupported scenario schemaVersion '${String(version)}'.`],
    };
  }

  const migratedScenario = {
    ...rawScenario,
    schemaVersion: DATA_SCHEMA_VERSION,
    dataSourceMode: rawScenario.dataSourceMode || 'simulated_offline_fallback',
    plainLevelLabel: rawScenario.plainLevelLabel || rawScenario.levelLabel || `Level ${rawScenario.level}`,
    scoringWeights: rawScenario.scoringWeights || {
      inventoryResilience: 25,
      distributionEquity: 30,
      escalationTiming: 25,
      signalVerification: 20,
    },
  };

  return { ok: true, migrated: true, scenario: migratedScenario, errors: [] };
}

function collectStrings(node, out = []) {
  if (typeof node === 'string') {
    out.push(node);
  } else if (Array.isArray(node)) {
    node.forEach((item) => collectStrings(item, out));
  } else if (node && typeof node === 'object') {
    Object.values(node).forEach((val) => collectStrings(val, out));
  }
  return out;
}

export function validateScenario(scenario) {
  const errors = [];
  if (!scenario || typeof scenario !== 'object') {
    return { valid: false, errors: ['Scenario must be an object.'] };
  }

  if (!SUPPORTED_SCHEMA_VERSIONS.includes(scenario.schemaVersion)) {
    errors.push(`Unsupported schemaVersion '${String(scenario.schemaVersion)}'.`);
  }
  if (!scenario.id || typeof scenario.id !== 'string') errors.push('Missing scenario id.');
  if (!scenario.slug || typeof scenario.slug !== 'string') errors.push('Missing scenario slug.');
  if (!Number.isInteger(scenario.level) || scenario.level < 1) errors.push('Scenario level must be >= 1.');
  if (!Object.values(SUPPLY_DOMAINS).includes(scenario.domain)) {
    errors.push('Scenario domain must be water, medicine, or sanitation.');
  }
  if (scenario.synthetic !== true) errors.push('Scenario must set synthetic: true.');
  if (scenario.dataSourceMode !== 'simulated_offline_fallback') {
    errors.push('Scenario dataSourceMode must be simulated_offline_fallback.');
  }
  if (!scenario.jurisdiction || typeof scenario.jurisdiction !== 'string') {
    errors.push('Scenario requires jurisdiction provenance.');
  }
  if (!parseIsoUtc(scenario.effectiveDate)) errors.push('Invalid scenario effectiveDate (YYYY-MM-DD required).');
  if (!parseIsoUtc(scenario.lastVerifiedOn)) errors.push('Invalid scenario lastVerifiedOn (YYYY-MM-DD required).');

  // Inventory profile validation
  const inv = scenario.inventoryProfile;
  if (!inv || typeof inv !== 'object') {
    errors.push('Missing inventoryProfile.');
  } else {
    if (!Number.isFinite(inv.availableUnits) || inv.availableUnits <= 0) {
      errors.push('inventoryProfile.availableUnits must be positive.');
    }
    if (!Number.isFinite(inv.minimumSafeReserveUnits) || inv.minimumSafeReserveUnits < 1) {
      errors.push('inventoryProfile.minimumSafeReserveUnits must be >= 1.');
    }
    if (!Number.isFinite(inv.baselineDailyDemandUnits) || inv.baselineDailyDemandUnits <= 0) {
      errors.push('inventoryProfile.baselineDailyDemandUnits must be positive.');
    }
  }

  // Demand zones
  if (!Array.isArray(scenario.demandZones) || scenario.demandZones.length < 2) {
    errors.push('Scenario must define at least 2 demandZones.');
  } else {
    scenario.demandZones.forEach((z, idx) => {
      if (!z.id || !z.name) errors.push(`demandZones[${idx}] missing id or name.`);
      if (!Number.isFinite(z.requiredUnits) || z.requiredUnits <= 0) {
        errors.push(`demandZones[${idx}] requiredUnits must be positive.`);
      }
      if (!Number.isFinite(z.equityWeight) || z.equityWeight <= 0) {
        errors.push(`demandZones[${idx}] equityWeight must be positive.`);
      }
      if (!Number.isFinite(z.minimumFloorUnits) || z.minimumFloorUnits < 0) {
        errors.push(`demandZones[${idx}] minimumFloorUnits must be >= 0.`);
      }
    });
  }

  // Rule sources
  const sourceIds = new Set();
  if (!Array.isArray(scenario.ruleSources) || scenario.ruleSources.length < 2) {
    errors.push('Scenario must include at least 2 ruleSources.');
  } else {
    scenario.ruleSources.forEach((src, idx) => {
      if (!src.id || !src.title || !src.authority || !src.jurisdiction) {
        errors.push(`ruleSources[${idx}] missing id, title, authority, or jurisdiction.`);
      } else {
        sourceIds.add(src.id);
      }
      if (typeof src.verified !== 'boolean') {
        errors.push(`ruleSources[${idx}] verified must be boolean.`);
      }
      if (!parseIsoUtc(src.effectiveDate)) errors.push(`ruleSources[${idx}] invalid effectiveDate.`);
      if (!parseIsoUtc(src.lastVerifiedOn)) errors.push(`ruleSources[${idx}] invalid lastVerifiedOn.`);
    });
  }

  // Supply signals
  const validSignalTypes = new Set(SIGNAL_CLASSIFICATIONS.map((c) => c.id));
  if (!Array.isArray(scenario.supplySignals) || scenario.supplySignals.length < 3) {
    errors.push('Scenario must include at least 3 supplySignals.');
  } else {
    scenario.supplySignals.forEach((sig, idx) => {
      if (!sig.id || !sig.headline || !sig.reasoning) {
        errors.push(`supplySignals[${idx}] missing id, headline, or reasoning.`);
      }
      if (!validSignalTypes.has(sig.expectedClassification)) {
        errors.push(`supplySignals[${idx}] invalid expectedClassification.`);
      }
      if (!sourceIds.has(sig.ruleSourceId)) {
        errors.push(`supplySignals[${idx}] references unknown ruleSourceId '${sig.ruleSourceId}'.`);
      }
    });
  }

  // Escalation protocols
  if (!Array.isArray(scenario.escalationProtocols) || scenario.escalationProtocols.length < 3) {
    errors.push('Scenario must include at least 3 escalationProtocols.');
  } else {
    let recommendedCount = 0;
    scenario.escalationProtocols.forEach((esc, idx) => {
      if (!esc.id || !esc.label || !esc.reasoning) {
        errors.push(`escalationProtocols[${idx}] missing id, label, or reasoning.`);
      }
      if (!Number.isFinite(esc.reserveUnlockUnits) || esc.reserveUnlockUnits < 0) {
        errors.push(`escalationProtocols[${idx}] reserveUnlockUnits must be >= 0.`);
      }
      if (esc.isRecommended) recommendedCount += 1;
    });
    if (recommendedCount < 1) errors.push('At least one escalationProtocol must have isRecommended: true.');
  }

  // Branch rules
  if (!Array.isArray(scenario.branchRules) || scenario.branchRules.length < 2) {
    errors.push('Scenario must include at least 2 branchRules.');
  } else {
    let prevPriority = -Infinity;
    let hasDefault = false;
    scenario.branchRules.forEach((br, idx) => {
      if (!br.id || !br.twistHeadline || !Array.isArray(br.options) || br.options.length < 2) {
        errors.push(`branchRules[${idx}] must have id, twistHeadline, and >= 2 options.`);
      }
      if (typeof br.priority !== 'number' || br.priority <= prevPriority) {
        errors.push(`branchRules[${idx}] priority must strictly increase.`);
      }
      prevPriority = br.priority;
      if (br.condition?.type === 'default') hasDefault = true;
    });
    if (!hasDefault) errors.push('branchRules must include a default fallback condition.');
  }

  // Coordination checklist
  if (!Array.isArray(scenario.coordinationChecklist) || scenario.coordinationChecklist.length < 3) {
    errors.push('Scenario must include at least 3 coordinationChecklist items.');
  }

  // Hints
  if (!scenario.hints || typeof scenario.hints !== 'object') {
    errors.push('Scenario must define hints object.');
  } else {
    STAGE_ORDER.forEach((stageKey) => {
      if (!Array.isArray(scenario.hints[stageKey]) || scenario.hints[stageKey].length === 0) {
        errors.push(`hints.${stageKey} must be a non-empty array.`);
      }
    });
  }

  // Scoring weights
  const weights = scenario.scoringWeights;
  if (!weights || typeof weights !== 'object') {
    errors.push('Scenario must define scoringWeights.');
  } else {
    const sum =
      Number(weights.inventoryResilience || 0) +
      Number(weights.distributionEquity || 0) +
      Number(weights.escalationTiming || 0) +
      Number(weights.signalVerification || 0);
    if (sum !== 100) {
      errors.push(`scoringWeights must sum to 100 (got ${sum}).`);
    }
  }

  // Anti-overclaim & non-clinical check
  const allStrings = collectStrings(scenario);
  for (const str of allStrings) {
    for (const pat of OVERCLAIM_OR_CLINICAL_PATTERNS) {
      if (pat.test(str)) {
        errors.push(`Scenario text matched prohibited clinical/overclaim pattern: ${pat}`);
      }
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateAllScenarios(scenarios = []) {
  const errors = [];
  const ids = new Set();
  const slugs = new Set();

  scenarios.forEach((scenario, idx) => {
    const check = validateScenario(scenario);
    if (!check.valid) {
      errors.push(`Scenario[${idx}] (${scenario?.slug || 'unknown'}): ${check.errors.join(' ')}`);
    }
    if (scenario?.id) {
      if (ids.has(scenario.id)) errors.push(`Duplicate scenario id '${scenario.id}'.`);
      ids.add(scenario.id);
    }
    if (scenario?.slug) {
      if (slugs.has(scenario.slug)) errors.push(`Duplicate scenario slug '${scenario.slug}'.`);
      slugs.add(scenario.slug);
    }
  });

  return { valid: errors.length === 0, errors };
}

export function evaluateSourceFreshness(source, referenceDate = '2026-12-19') {
  const ref = parseIsoUtc(referenceDate) || new Date('2026-12-19T00:00:00Z');
  const verifiedDate = parseIsoUtc(source?.lastVerifiedOn);
  const daysSinceVerified = verifiedDate
    ? Math.max(0, Math.floor((ref.getTime() - verifiedDate.getTime()) / (24 * 60 * 60 * 1000)))
    : Infinity;

  const isUnverified = source?.verified === false;
  const isStale = !verifiedDate || daysSinceVerified > STALE_SOURCE_DAYS;

  let badgeText = 'Verified Official Reference';
  if (isUnverified) {
    badgeText = 'Unverified / Flagged Claim';
  } else if (isStale) {
    badgeText = `Stale (> ${STALE_SOURCE_DAYS} days old)`;
  }

  return {
    ...source,
    daysSinceVerified,
    isUnverified,
    isStale,
    badgeText,
  };
}

export function summarizeSourceHealth(scenario, referenceDate = '2026-12-19') {
  const sources = (scenario?.ruleSources || []).map((src) =>
    evaluateSourceFreshness(src, referenceDate)
  );
  const unverifiedCount = sources.filter((s) => s.isUnverified).length;
  const staleCount = sources.filter((s) => !s.isUnverified && s.isStale).length;

  return {
    sources,
    unverifiedCount,
    staleCount,
    hasWarnings: unverifiedCount > 0 || staleCount > 0,
  };
}

export function evaluateSignalsStage(scenario, signalAnswers = {}, isPlainLanguage = false) {
  const signals = scenario?.supplySignals || [];
  let correctCount = 0;

  const items = signals.map((sig) => {
    const selected = signalAnswers[sig.id] || '';
    const isAnswered = Boolean(selected);
    const isCorrect = selected === sig.expectedClassification;
    if (isCorrect) correctCount += 1;

    return {
      id: sig.id,
      headline: selectPlainOrStandard(sig.headline, sig.plainHeadline, isPlainLanguage),
      selected,
      expectedClassification: sig.expectedClassification,
      isAnswered,
      isCorrect,
      ruleSourceId: sig.ruleSourceId,
      reasoning: selectPlainOrStandard(sig.reasoning, sig.plainReasoning, isPlainLanguage),
    };
  });

  const answeredCount = items.filter((i) => i.isAnswered).length;
  const score = signals.length > 0 ? clampScore((correctCount / signals.length) * 100) : 0;

  return {
    items,
    answeredCount,
    totalCount: signals.length,
    correctCount,
    allAnswered: answeredCount === signals.length && signals.length > 0,
    score,
  };
}

export function normalizeAllocations(scenario, rawAllocations = {}) {
  const zones = scenario?.demandZones || [];
  const available = Number(scenario?.inventoryProfile?.availableUnits || 0);
  const normalized = {};

  zones.forEach((zone) => {
    const fallback = Number.isFinite(zone.defaultUnits) ? zone.defaultUnits : 0;
    const rawVal =
      rawAllocations && Object.prototype.hasOwnProperty.call(rawAllocations, zone.id)
        ? Number(rawAllocations[zone.id])
        : fallback;
    const safeVal = Number.isFinite(rawVal) ? Math.max(0, Math.min(available, Math.round(rawVal))) : 0;
    normalized[zone.id] = safeVal;
  });

  return normalized;
}

export function computeInventoryAndEquityMetrics(
  scenario,
  rawAllocations = {},
  selectedEscalationId = ''
) {
  const inv = scenario?.inventoryProfile || {};
  const zones = scenario?.demandZones || [];
  const allocations = normalizeAllocations(scenario, rawAllocations);

  const availableUnits = Number(inv.availableUnits || 0);
  const minimumSafeReserveUnits = Number(inv.minimumSafeReserveUnits || 0);
  const baselineDailyDemandUnits = Math.max(1, Number(inv.baselineDailyDemandUnits || 1));

  const totalAllocated = Object.values(allocations).reduce((acc, v) => acc + v, 0);
  const overAllocatedUnits = Math.max(0, totalAllocated - availableUnits);
  const remainingReserve = Math.max(0, availableUnits - totalAllocated);

  const escalation =
    (scenario?.escalationProtocols || []).find((e) => e.id === selectedEscalationId) || null;
  const unlockedReserveUnits = escalation ? Number(escalation.reserveUnlockUnits || 0) : 0;
  const effectiveSupplyPool = Math.max(0, availableUnits - overAllocatedUnits) + unlockedReserveUnits;
  const effectiveReserveUnits = remainingReserve + unlockedReserveUnits;

  const zoneBreakdown = zones.map((zone) => {
    const allocated = allocations[zone.id] || 0;
    const coverageRatio = Math.min(1, allocated / Math.max(1, zone.requiredUnits));
    const meetsFloor = allocated >= zone.minimumFloorUnits;
    return {
      ...zone,
      allocated,
      coverageRatio,
      coveragePct: clampScore(coverageRatio * 100),
      meetsFloor,
    };
  });

  const totalWeight = zoneBreakdown.reduce((acc, z) => acc + z.equityWeight, 0) || 1;
  const weightedCoverage =
    (zoneBreakdown.reduce((acc, z) => acc + z.equityWeight * z.coverageRatio, 0) / totalWeight) * 100;

  const highVulnShortfalls = zoneBreakdown.filter(
    (z) => z.vulnerabilityTier === 'high' && !z.meetsFloor
  ).length;
  const reserveHealthy = overAllocatedUnits === 0 && remainingReserve >= minimumSafeReserveUnits;
  const daysOfCover = Number((effectiveSupplyPool / baselineDailyDemandUnits).toFixed(2));

  return {
    allocations,
    availableUnits,
    totalAllocated,
    overAllocatedUnits,
    remainingReserve,
    minimumSafeReserveUnits,
    unlockedReserveUnits,
    effectiveReserveUnits,
    reserveHealthy,
    daysOfCover,
    zoneBreakdown,
    highVulnShortfalls,
    weightedCoveragePct: clampScore(weightedCoverage),
    escalation,
  };
}

export function evaluateDistributionStage(
  scenario,
  rawAllocations = {},
  selectedEscalationId = '',
  isPlainLanguage = false
) {
  const metrics = computeInventoryAndEquityMetrics(scenario, rawAllocations, selectedEscalationId);
  const {
    overAllocatedUnits,
    remainingReserve,
    minimumSafeReserveUnits,
    weightedCoveragePct,
    highVulnShortfalls,
    escalation,
    daysOfCover,
  } = metrics;

  // Inventory Resilience (0..100)
  let inventoryScore;
  if (overAllocatedUnits > 0) {
    inventoryScore = Math.max(15, 50 - overAllocatedUnits * 10);
  } else if (remainingReserve >= minimumSafeReserveUnits) {
    inventoryScore = 90 + (daysOfCover >= 1.3 ? 10 : 5);
  } else if (remainingReserve >= 1) {
    inventoryScore = 68;
  } else {
    inventoryScore = 40;
  }
  if (escalation?.isRecommended) {
    inventoryScore = Math.min(100, inventoryScore + 5);
  }
  inventoryScore = clampScore(inventoryScore);

  // Distribution Equity (0..100)
  let equityScore = weightedCoveragePct;
  if (highVulnShortfalls > 0) {
    equityScore -= highVulnShortfalls * 16;
  }
  if (overAllocatedUnits > 0) {
    equityScore -= 20;
  }
  if (escalation) {
    equityScore += Number(escalation.equityBonus || 0) * 0.4;
  }
  equityScore = clampScore(equityScore);

  // Escalation Timing (0..100)
  let escalationScore = 30;
  let escalationReasoning = isPlainLanguage
    ? 'Pick a backup call plan to see how fast extra supplies can arrive.'
    : 'Select an escalation protocol to evaluate lead time, reserve unlock, and verification parity.';

  if (escalation) {
    if (escalation.isRecommended) {
      escalationScore = 95;
    } else if (escalation.equityBonus >= 0) {
      escalationScore = 68;
    } else if (escalation.reserveUnlockUnits > 0) {
      escalationScore = 45;
    } else {
      escalationScore = 35;
    }
    escalationReasoning = selectPlainOrStandard(
      escalation.reasoning,
      escalation.plainReasoning,
      isPlainLanguage
    );
  }

  const parts = [];
  if (overAllocatedUnits > 0) {
    parts.push(
      `Dispatch exceeds depot stock by ${overAllocatedUnits} unit(s); reduce zone totals so trucks do not leave empty.`
    );
  } else if (remainingReserve < minimumSafeReserveUnits) {
    parts.push(
      `Remaining depot reserve (${remainingReserve}) is below the safe minimum (${minimumSafeReserveUnits}), increasing stockout fragility.`
    );
  } else {
    parts.push(
      `Depot reserve (${remainingReserve}) meets the safe buffer (${minimumSafeReserveUnits}), keeping ${daysOfCover} days of cover with escalation.`
    );
  }

  if (highVulnShortfalls > 0) {
    parts.push(
      `${highVulnShortfalls} high-vulnerability zone(s) are below their minimum daily floor.`
    );
  } else {
    parts.push('All high-vulnerability zones meet or exceed their minimum continuity floor.');
  }

  return {
    metrics,
    inventoryScore,
    equityScore,
    escalationScore,
    isComplete: overAllocatedUnits === 0 && Boolean(escalation),
    reasoning: `${parts.join(' ')} ${escalationReasoning}`.trim(),
  };
}

export function resolveActiveBranch(
  scenario,
  rawAllocations = {},
  selectedEscalationId = ''
) {
  const rules = [...(scenario?.branchRules || [])].sort((a, b) => a.priority - b.priority);
  if (rules.length === 0) return null;

  const metrics = computeInventoryAndEquityMetrics(scenario, rawAllocations, selectedEscalationId);

  for (const rule of rules) {
    const condType = rule.condition?.type || 'default';
    if (
      condType === 'reserve_below_min' &&
      (metrics.overAllocatedUnits > 0 || metrics.remainingReserve < metrics.minimumSafeReserveUnits)
    ) {
      return rule;
    }
    if (condType === 'high_vuln_shortfall' && metrics.highVulnShortfalls > 0) {
      return rule;
    }
    if (
      condType === 'escalation_delayed' &&
      metrics.escalation &&
      (metrics.escalation.leadTimeHours >= 24 || metrics.escalation.reserveUnlockUnits === 0)
    ) {
      return rule;
    }
    if (condType === 'default') {
      return rule;
    }
  }

  return rules[rules.length - 1];
}

export function evaluateBranchChoice(activeBranch, branchChoiceId = '', isPlainLanguage = false) {
  if (!activeBranch) {
    return {
      isAnswered: false,
      isOptimal: false,
      chosenOption: null,
      score: 0,
      reasoning: '',
      evidencePoints: [],
      ruleSourceId: '',
    };
  }

  const chosen = (activeBranch.options || []).find((o) => o.id === branchChoiceId) || null;
  if (!chosen) {
    return {
      isAnswered: false,
      isOptimal: false,
      chosenOption: null,
      score: 0,
      reasoning: isPlainLanguage
        ? 'Pick one response option for this disruption twist.'
        : 'Choose a response option to resolve the branching disruption twist.',
      evidencePoints: [],
      ruleSourceId: '',
    };
  }

  const score = chosen.isOptimal ? 95 : clampScore(50 + Number(chosen.scoreDelta || 0));

  return {
    isAnswered: true,
    isOptimal: Boolean(chosen.isOptimal),
    chosenOption: chosen,
    score,
    reasoning: selectPlainOrStandard(chosen.reasoning, chosen.plainReasoning, isPlainLanguage),
    evidencePoints: chosen.evidencePoints || [],
    ruleSourceId: chosen.ruleSourceId || '',
  };
}

export function evaluateCoordinationChecklist(scenario, checklistState = {}) {
  const items = scenario?.coordinationChecklist || [];
  const requiredItems = items.filter((item) => item.required !== false);
  const checkedCount = items.filter((item) => Boolean(checklistState[item.id])).length;
  const requiredChecked = requiredItems.filter((item) => Boolean(checklistState[item.id])).length;
  const score = items.length > 0 ? clampScore((checkedCount / items.length) * 100) : 100;

  return {
    checkedCount,
    totalCount: items.length,
    requiredCount: requiredItems.length,
    requiredChecked,
    allRequiredChecked: requiredChecked === requiredItems.length,
    score,
  };
}

export function computeSupplyChainDebrief(
  scenario,
  session = {},
  referenceDate = '2026-12-19',
  isPlainLanguage = false
) {
  const signalsEval = evaluateSignalsStage(scenario, session.signalAnswers, isPlainLanguage);
  const distributionEval = evaluateDistributionStage(
    scenario,
    session.allocations,
    session.selectedEscalationId,
    isPlainLanguage
  );
  const activeBranch = resolveActiveBranch(
    scenario,
    session.allocations,
    session.selectedEscalationId
  );
  const branchEval = evaluateBranchChoice(activeBranch, session.branchChoiceId, isPlainLanguage);
  const checklistEval = evaluateCoordinationChecklist(scenario, session.checklistState);
  const sourceHealth = summarizeSourceHealth(scenario, referenceDate);

  const weights = scenario?.scoringWeights || {
    inventoryResilience: 25,
    distributionEquity: 30,
    escalationTiming: 25,
    signalVerification: 20,
  };

  const inventoryResilience = clampScore(
    distributionEval.inventoryScore * 0.7 + branchEval.score * 0.3
  );
  const distributionEquity = clampScore(
    distributionEval.equityScore * 0.75 + branchEval.score * 0.25
  );
  const escalationTiming = clampScore(
    distributionEval.escalationScore * 0.7 + checklistEval.score * 0.3
  );
  const signalVerification = signalsEval.score;

  const overallScore = clampScore(
    (inventoryResilience * weights.inventoryResilience +
      distributionEquity * weights.distributionEquity +
      escalationTiming * weights.escalationTiming +
      signalVerification * weights.signalVerification) /
      100
  );

  let learningSummary;
  if (overallScore >= 85) {
    learningSummary = isPlainLanguage
      ? 'Strong supply plan: you verified real shortages, kept backup stock safe, shared fairly with high-need areas, and followed zero-ID and non-medical rules.'
      : 'Strong logistics coordination: your plan balanced depot reserve buffers, protected vulnerable demand floors, verified official alerts, and triggered timely escalation.';
  } else if (overallScore >= 60) {
    learningSummary = isPlainLanguage
      ? 'Solid practice run: review the yellow notes below to see how keeping a safe backup or calling backup sooner helps high-need areas.'
      : 'Constructive practice run: several continuity targets held steady. Review the evidence trace below to tighten reserve buffers, rumor screening, or equity floors.';
  } else {
    learningSummary = isPlainLanguage
      ? 'Good learning run: check the reasons below to see which alerts were rumors, how to protect backup stock, and how to put vulnerable neighborhoods first.'
      : 'Helpful practice baseline: explore the evidence breakdown below to distinguish stale/unverified claims, protect depot reserves, and prioritize high-vulnerability zones.';
  }

  return {
    overallScore,
    pillars: {
      inventoryResilience,
      distributionEquity,
      escalationTiming,
      signalVerification,
    },
    signalsEval,
    distributionEval,
    activeBranch,
    branchEval,
    checklistEval,
    sourceHealth,
    learningSummary,
    nonClinicalNotice: selectPlainOrStandard(
      NON_CLINICAL_BOUNDARY_NOTICE,
      PLAIN_NON_CLINICAL_BOUNDARY_NOTICE,
      isPlainLanguage
    ),
    nonDeterminationNotice: selectPlainOrStandard(
      NON_DETERMINATION_NOTICE,
      PLAIN_NON_DETERMINATION_NOTICE,
      isPlainLanguage
    ),
  };
}
