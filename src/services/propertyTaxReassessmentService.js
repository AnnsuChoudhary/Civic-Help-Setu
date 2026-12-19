/**
 * Municipal Property Tax Assessment Objection and Reassessment Planner Service (#3828).
 *
 * Implements:
 * 1. Jurisdiction & geography-aware rule resolution with supersession, freshness, and conflict checks.
 * 2. Transparent step-by-step calculation worksheet (never inventing defaults for missing/unverified ULBs).
 * 3. Plain-language objection journey checklists and PII-safe private evidence notes.
 * 4. Reassessment & appeal tracker with amended-notice chaining, duplicate-record detection, and audit log.
 * 5. Human review workflow for corrections, source/notice conflicts, extracted clauses, and sensitive submissions.
 * 6. Printable case summary clearly separating official verified rules from user-submitted observations.
 */

import {
  AUTHORITY_REGISTRY,
  GEOGRAPHY_UNITS,
  OFFICIAL_TAX_RULE_SOURCES,
  PROPERTY_TAX_CATEGORIES,
  REFERENCE_EVALUATION_DATE,
} from '../data/propertyTaxReassessmentFixtures.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isOfficialSource } from './correctionBannerService.js';
import {
  CASE_TRACKER_STATUS,
  DATA_ORIGINS,
  HUMAN_REVIEW_STATUS,
  HUMAN_REVIEW_TYPES,
  RULE_SOURCE_STATUS,
  buildSupersessionChain,
  detectAmendedNoticeChain,
  detectDuplicateRecords,
  hasForbiddenSensitiveData,
  isEffectiveOnDate,
  isValidCaseTransition,
  isValidIsoDate,
  redactSensitiveText,
  scanSensitiveInput,
} from './propertyTaxReassessmentModels.js';

export const ALLOWED_HUMAN_REVIEW_ROLES = Object.freeze([
  'reviewer',
  'tax_assessor',
  'admin',
  'operator',
]);

const SQ_FT_PER_SQ_M = 10.7639;
const MAX_AREA_SQM = 100000;
const MAX_BUILDING_AGE = 150;

function addCalendarDaysIso(startIso, days) {
  if (!isValidIsoDate(startIso) || !Number.isInteger(days) || days < 0) return null;
  const dt = new Date(`${startIso}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function roundInr(value) {
  return Number(Number(value).toFixed(2));
}

function makeAuditEntry(action, detail, actor = 'citizen-local', timestamp = new Date().toISOString()) {
  return Object.freeze({
    auditId: `ptax_aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    action: sanitizePlainText(action, { max: 64, multiline: false }),
    detail: redactSensitiveText(detail || '', { max: 300, multiline: false }),
    actor: sanitizePlainText(actor || 'citizen-local', { max: 64, multiline: false }),
    timestamp,
  });
}

/**
 * Looks up official valuation, rebate, and objection rules for an authority + geography + category.
 * Returns structured error states on failed lookups and never fabricates missing rules.
 */
export function lookupJurisdictionRules({
  authorityId,
  geographyId,
  categoryId = 'self_occupied_residential',
  assessmentDate = REFERENCE_EVALUATION_DATE,
  authorities = AUTHORITY_REGISTRY,
  geographies = GEOGRAPHY_UNITS,
  rulesRegistry = OFFICIAL_TAX_RULE_SOURCES,
  referenceDate = REFERENCE_EVALUATION_DATE,
} = {}) {
  const cleanAuthId = sanitizePlainText(authorityId || '', { max: 64, multiline: false });
  const cleanGeoId = sanitizePlainText(geographyId || '', { max: 64, multiline: false });
  const cleanCatId = sanitizePlainText(categoryId || '', { max: 64, multiline: false });

  if (!cleanAuthId) {
    return {
      ok: false,
      errorCode: 'AUTHORITY_REQUIRED',
      error: 'Select a municipal authority to look up published valuation and objection rules.',
      authority: null,
      geography: null,
      activeRules: [],
      supersededRules: [],
      conflicts: [],
      uncertaintyFlags: ['Authority ID missing; cannot resolve jurisdiction rules.'],
      missingFields: ['authorityId'],
    };
  }

  const authority = authorities.find((a) => a.id === cleanAuthId) || null;
  if (!authority) {
    return {
      ok: false,
      errorCode: 'JURISDICTION_NOT_FOUND',
      error: `Municipal authority "${cleanAuthId}" was not found in the verified registry. No fallback rates were invented.`,
      authority: null,
      geography: null,
      activeRules: [],
      supersededRules: [],
      conflicts: [],
      uncertaintyFlags: [`Unknown municipal authority "${cleanAuthId}".`],
      missingFields: ['authority'],
    };
  }

  const authorityGeographies = geographies.filter((g) => g.authorityId === authority.id);
  const geography = cleanGeoId
    ? geographies.find((g) => g.id === cleanGeoId && g.authorityId === authority.id) || null
    : null;

  if (cleanGeoId && !geography) {
    return {
      ok: false,
      errorCode: 'GEOGRAPHY_NOT_FOUND',
      error: `Geography/ward "${cleanGeoId}" does not match authority ${authority.shortName}.`,
      authority,
      geography: null,
      availableGeographies: authorityGeographies,
      activeRules: [],
      supersededRules: [],
      conflicts: [],
      uncertaintyFlags: [`Geography "${cleanGeoId}" lookup failed for ${authority.shortName}.`],
      missingFields: ['geography'],
    };
  }

  const matchingRules = rulesRegistry.filter((rule) => {
    if (rule.authorityId !== authority.id) return false;
    if (geography && Array.isArray(rule.geographyIds) && !rule.geographyIds.includes(geography.id)) {
      return false;
    }
    if (cleanCatId && Array.isArray(rule.categoryIds) && !rule.categoryIds.includes(cleanCatId)) {
      return false;
    }
    return true;
  });

  const activeRules = [];
  const supersededRules = [];
  const conflicts = [];
  const uncertaintyFlags = [];
  const missingFields = [];

  if (!authority.verified) {
    uncertaintyFlags.push(
      `${authority.name} does not have verified formula rates indexed in this workspace. Confirm directly on the official municipal portal.`
    );
    missingFields.push('verified_authority_schedule');
  }

  if (geography && !geography.hasVerifiedRateSchedule) {
    uncertaintyFlags.push(
      geography.missingReason ||
        `Rate schedule for ${geography.name} is missing or unmapped. Values will not be guessed.`
    );
    missingFields.push('zone_rate_schedule');
  }

  for (const rule of matchingRules) {
    const supersession = buildSupersessionChain(rule.ruleId, rulesRegistry);
    const effCheck = isEffectiveOnDate(rule.effectiveDates, assessmentDate);
    const freshness = rule.source?.freshness || { state: 'unknown', isStale: true };
    const enriched = {
      ...rule,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      effectiveOnTargetDate: effCheck,
      supersession,
      freshness,
    };

    if (rule.status === RULE_SOURCE_STATUS.SUPERSEDED || (!effCheck.effective && !effCheck.uncertain)) {
      supersededRules.push(enriched);
      continue;
    }

    if (rule.status === RULE_SOURCE_STATUS.CONFLICTING || rule.conflictWithRuleId) {
      conflicts.push({
        ruleId: rule.ruleId,
        conflictWithRuleId: rule.conflictWithRuleId || null,
        message:
          rule.conflictNote ||
          `Rule ${rule.ruleId} carries a conflicting source notice requiring human review.`,
      });
      uncertaintyFlags.push(
        `Conflicting rule detected (${rule.title}): ${rule.conflictNote || 'Human review required.'}`
      );
    }

    if (rule.status === RULE_SOURCE_STATUS.STALE || freshness.isStale) {
      uncertaintyFlags.push(
        `Stale rule warning (${rule.title}): last verified ${rule.source?.verificationDate || 'unknown'}. Verify before relying on deadlines or rates.`
      );
    }

    if (!rule.source?.isFullyTraceable) {
      uncertaintyFlags.push(
        `Incomplete source citation on ${rule.title} (missing: ${(rule.source?.missingTraceability || []).join(', ')}).`
      );
    }

    if (rule.objectionRules?.filingFeeInr === null || rule.objectionRules?.filingFeeInr === undefined) {
      missingFields.push('objection_filing_fee');
      uncertaintyFlags.push(
        `Objection filing fee is not published in indexed circular for ${authority.shortName}; check local ward schedule instead of assuming zero fee.`
      );
    }

    activeRules.push(enriched);
  }

  if (activeRules.length === 0) {
    missingFields.push('active_valuation_rule');
    if (uncertaintyFlags.length === 0) {
      uncertaintyFlags.push(
        `No active verified rule matched ${authority.shortName}${geography ? ` / ${geography.name}` : ''} for ${assessmentDate}.`
      );
    }
  }

  return {
    ok: true,
    errorCode: null,
    error: null,
    lookupDate: referenceDate,
    assessmentDate,
    authority,
    geography,
    availableGeographies: authorityGeographies,
    activeRules,
    primaryRule: activeRules[0] || null,
    supersededRules,
    conflicts,
    uncertaintyFlags: [...new Set(uncertaintyFlags)],
    missingFields: [...new Set(missingFields)],
  };
}

function buildWorksheetStepsForRule({ rule, geographyId, categoryId, inputs }) {
  const params = rule.formulaParameters || {};
  const areaSqM = Number(inputs.coveredAreaSqM);
  const ageYears = Number(inputs.buildingAgeYears || 0);
  const occupancyFactor = params.occupancyFactors?.[categoryId];
  const taxRate = params.taxRatesByOccupancy?.[categoryId];

  if (!Number.isFinite(occupancyFactor) || !Number.isFinite(taxRate)) {
    return { missingRateField: `occupancyFactors/taxRatesByOccupancy for ${categoryId}` };
  }

  const maxDep = Number(params.maxDepreciation ?? 0);
  const depRate = Number(params.depreciationPerYear ?? 0);
  const depreciationFactor = Math.min(maxDep, Math.max(0, ageYears * depRate));
  const steps = [];
  const srcMeta = {
    dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
    sourceId: rule.source?.sourceId || rule.ruleId,
    sourceUrl: rule.source?.url || null,
    publicationDate: rule.source?.publicationDate || null,
  };

  let baseTaxBeforeRebate;
  let totalCessInr = 0;
  const cessItems = [];

  if (rule.formulaModel === 'unit_area_method') {
    const unitRate = params.unitAreaValuesByGeography?.[geographyId];
    if (!Number.isFinite(unitRate)) {
      return { missingRateField: `unitAreaValuesByGeography for ${geographyId}` };
    }
    const baseAnnualValue = roundInr(areaSqM * unitRate * occupancyFactor);
    const ageMultiplier = roundInr(1 - depreciationFactor);
    const depreciatedAnnualValue = roundInr(baseAnnualValue * ageMultiplier);
    baseTaxBeforeRebate = roundInr(depreciatedAnnualValue * taxRate);

    steps.push(
      {
        stepId: 'base-uav',
        label: 'Base Annual Value (Area × Unit Area Value × Occupancy Factor)',
        formulaText: `${areaSqM} sq.m × ₹${unitRate}/sq.m × ${occupancyFactor}`,
        value: baseAnnualValue,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'age-factor',
        label: 'Age Depreciation Adjustment',
        formulaText: `₹${baseAnnualValue} × (1 - ${depreciationFactor.toFixed(3)} capped at ${(maxDep * 100).toFixed(0)}%)`,
        value: depreciatedAnnualValue,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'base-tax',
        label: 'Tax Rate Applied',
        formulaText: `₹${depreciatedAnnualValue} × ${(taxRate * 100).toFixed(2)}%`,
        value: baseTaxBeforeRebate,
        unit: 'INR',
        ...srcMeta,
      }
    );
  } else if (rule.formulaModel === 'unit_area_value_cess') {
    const zoneRateSqFt = params.zoneRatePerSqFtByGeography?.[geographyId];
    if (!Number.isFinite(zoneRateSqFt)) {
      return { missingRateField: `zoneRatePerSqFtByGeography for ${geographyId}` };
    }
    const areaSqFt = roundInr(areaSqM * SQ_FT_PER_SQ_M);
    const months = Number(params.monthsMultiplier || 10);
    const grossAnnualValue = roundInr(areaSqFt * zoneRateSqFt * months * occupancyFactor);
    const depreciatedValue = roundInr(grossAnnualValue * (1 - depreciationFactor));
    baseTaxBeforeRebate = roundInr(depreciatedValue * taxRate);

    steps.push(
      {
        stepId: 'area-sqft',
        label: 'Converted Built-Up Area (sq.ft)',
        formulaText: `${areaSqM} sq.m × ${SQ_FT_PER_SQ_M}`,
        value: areaSqFt,
        unit: 'sq.ft',
        ...srcMeta,
      },
      {
        stepId: 'uav-gross',
        label: `UAV Gross Value (${months}-month statutory factor × Usage)`,
        formulaText: `${areaSqFt} sq.ft × ₹${zoneRateSqFt} × ${months} × ${occupancyFactor}`,
        value: grossAnnualValue,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'uav-dep',
        label: 'After Age Depreciation',
        formulaText: `₹${grossAnnualValue} × (1 - ${depreciationFactor.toFixed(3)})`,
        value: depreciatedValue,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'base-tax',
        label: 'Base Property Tax',
        formulaText: `₹${depreciatedValue} × ${(taxRate * 100).toFixed(1)}%`,
        value: baseTaxBeforeRebate,
        unit: 'INR',
        ...srcMeta,
      }
    );

    for (const cess of params.cesses || []) {
      const cessAmt = roundInr(baseTaxBeforeRebate * cess.rateOnTax);
      totalCessInr = roundInr(totalCessInr + cessAmt);
      cessItems.push({ id: cess.id, label: cess.label, amountInr: cessAmt });
      steps.push({
        stepId: `cess-${cess.id}`,
        label: cess.label,
        formulaText: `₹${baseTaxBeforeRebate} × ${(cess.rateOnTax * 100).toFixed(1)}%`,
        value: cessAmt,
        unit: 'INR',
        ...srcMeta,
      });
    }
  } else if (rule.formulaModel === 'capital_value_system') {
    const rrRate = params.readyReckonerPerSqMByGeography?.[geographyId];
    if (!Number.isFinite(rrRate)) {
      return { missingRateField: `readyReckonerPerSqMByGeography for ${geographyId}` };
    }
    const capitalBase = roundInr(areaSqM * rrRate * occupancyFactor);
    const depreciatedCapital = roundInr(capitalBase * (1 - depreciationFactor));
    baseTaxBeforeRebate = roundInr(depreciatedCapital * taxRate);

    steps.push(
      {
        stepId: 'capital-base',
        label: 'Ready Reckoner Capital Value Base',
        formulaText: `${areaSqM} sq.m × ₹${rrRate}/sq.m × ${occupancyFactor}`,
        value: capitalBase,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'capital-dep',
        label: 'Age-Adjusted Capital Value',
        formulaText: `₹${capitalBase} × (1 - ${depreciationFactor.toFixed(3)})`,
        value: depreciatedCapital,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'base-tax',
        label: 'Capital Value Tax Rate',
        formulaText: `₹${depreciatedCapital} × ${(taxRate * 100).toFixed(2)}%`,
        value: baseTaxBeforeRebate,
        unit: 'INR',
        ...srcMeta,
      }
    );
  } else if (rule.formulaModel === 'annual_rateable_value') {
    const monthlyRate = params.monthlyRentalPerSqFtByGeography?.[geographyId];
    if (!Number.isFinite(monthlyRate)) {
      return { missingRateField: `monthlyRentalPerSqFtByGeography for ${geographyId}` };
    }
    const areaSqFt = roundInr(areaSqM * SQ_FT_PER_SQ_M);
    const grossArv = roundInr(areaSqFt * monthlyRate * 12);
    const maintDeduction = roundInr(grossArv * Number(params.maintenanceDeductionRate || 0));
    const netArv = roundInr((grossArv - maintDeduction) * occupancyFactor);
    baseTaxBeforeRebate = roundInr(netArv * taxRate);

    steps.push(
      {
        stepId: 'gross-arv',
        label: 'Gross Annual Rental Value (12 months)',
        formulaText: `${areaSqFt} sq.ft × ₹${monthlyRate}/sq.ft × 12`,
        value: grossArv,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'net-arv',
        label: 'Net ARV After Statutory Maintenance Deduction & Usage Factor',
        formulaText: `(₹${grossArv} - ₹${maintDeduction}) × ${occupancyFactor}`,
        value: netArv,
        unit: 'INR',
        ...srcMeta,
      },
      {
        stepId: 'base-tax',
        label: 'ARV Tax Rate',
        formulaText: `₹${netArv} × ${(taxRate * 100).toFixed(1)}%`,
        value: baseTaxBeforeRebate,
        unit: 'INR',
        ...srcMeta,
      }
    );
  } else {
    return { missingRateField: `unsupported or unverified formulaModel "${rule.formulaModel}"` };
  }

  const appliedRebates = [];
  let totalRebatePercent = 0;

  for (const rebate of rule.rebates || []) {
    const isEarly = rebate.id.includes('early') && Boolean(inputs.earlyPaymentEligible);
    const isSenior = rebate.id.includes('senior') && Boolean(inputs.seniorCitizenEligible);
    const isSelfOccRebate =
      rebate.id.includes('self_occupied') && categoryId === 'self_occupied_residential';

    if (!isEarly && !isSenior && !isSelfOccRebate) continue;
    if (rebate.requiresSelfOccupied && categoryId !== 'self_occupied_residential') continue;
    if (rebate.maxAreaSqM && areaSqM > rebate.maxAreaSqM) continue;

    appliedRebates.push({
      id: rebate.id,
      label: rebate.label,
      discountPercent: rebate.discountPercent,
      eligibilityCondition: rebate.eligibilityCondition,
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      sourceId: rule.source?.sourceId || rule.ruleId,
    });
    totalRebatePercent += rebate.discountPercent;
  }

  const cappedRebatePercent = Math.min(100, totalRebatePercent);
  const rebateAmountInr = roundInr((baseTaxBeforeRebate * cappedRebatePercent) / 100);
  const netEstimatedTaxInr = roundInr(Math.max(0, baseTaxBeforeRebate + totalCessInr - rebateAmountInr));

  if (rebateAmountInr > 0) {
    steps.push({
      stepId: 'rebates',
      label: `Rebates Applied (${cappedRebatePercent}% on base tax — verify eligibility)`,
      formulaText: `- (₹${baseTaxBeforeRebate} × ${cappedRebatePercent}%)`,
      value: -rebateAmountInr,
      unit: 'INR',
      ...srcMeta,
    });
  }

  return {
    missingRateField: null,
    steps,
    baseTaxBeforeRebate,
    cessItems,
    totalCessInr,
    appliedRebates,
    cappedRebatePercent,
    rebateAmountInr,
    netEstimatedTaxInr,
  };
}

/**
 * Computes a transparent, traceable calculation worksheet.
 * Refuses to invent values when records are incomplete, unverified, or missing zone rates.
 */
export function computeTransparentWorksheet({
  authorityId,
  geographyId,
  categoryId = 'self_occupied_residential',
  assessmentDate = REFERENCE_EVALUATION_DATE,
  inputs = {},
  authorities = AUTHORITY_REGISTRY,
  geographies = GEOGRAPHY_UNITS,
  rulesRegistry = OFFICIAL_TAX_RULE_SOURCES,
  referenceDate = REFERENCE_EVALUATION_DATE,
} = {}) {
  const area = Number(inputs.coveredAreaSqM);
  if (!Number.isFinite(area) || area <= 0 || area > MAX_AREA_SQM) {
    return {
      ok: false,
      calculationStatus: 'invalid_inputs',
      error: `coveredAreaSqM must be between 0.1 and ${MAX_AREA_SQM} sq.m.`,
      estimatedTaxInr: null,
      entitlementConclusion: null,
      steps: [],
      uncertaintyFlags: ['Invalid property area input.'],
    };
  }

  const age = Number(inputs.buildingAgeYears ?? 0);
  if (!Number.isFinite(age) || age < 0 || age > MAX_BUILDING_AGE) {
    return {
      ok: false,
      calculationStatus: 'invalid_inputs',
      error: `buildingAgeYears must be between 0 and ${MAX_BUILDING_AGE}.`,
      estimatedTaxInr: null,
      entitlementConclusion: null,
      steps: [],
      uncertaintyFlags: ['Invalid building age input.'],
    };
  }

  const hasNoticeDemand =
    inputs.assessedAnnualTaxInr !== '' &&
    inputs.assessedAnnualTaxInr !== null &&
    inputs.assessedAnnualTaxInr !== undefined;
  const noticeDemand = hasNoticeDemand ? Number(inputs.assessedAnnualTaxInr) : null;
  if (hasNoticeDemand && (!Number.isFinite(noticeDemand) || noticeDemand < 0)) {
    return {
      ok: false,
      calculationStatus: 'invalid_inputs',
      error: 'assessedAnnualTaxInr must be a non-negative number when provided.',
      estimatedTaxInr: null,
      entitlementConclusion: null,
      steps: [],
      uncertaintyFlags: ['Invalid demand notice amount.'],
    };
  }

  const lookup = lookupJurisdictionRules({
    authorityId,
    geographyId,
    categoryId,
    assessmentDate,
    authorities,
    geographies,
    rulesRegistry,
    referenceDate,
  });

  const userSubmittedObservations = Object.freeze({
    dataOrigin: DATA_ORIGINS.USER_SUBMITTED,
    coveredAreaSqM: area,
    categoryId,
    buildingAgeYears: age,
    assessedAnnualTaxInr: noticeDemand,
    earlyPaymentEligible: Boolean(inputs.earlyPaymentEligible),
    seniorCitizenEligible: Boolean(inputs.seniorCitizenEligible),
  });

  if (!lookup.ok || !lookup.primaryRule || !lookup.authority?.verified || (lookup.geography && !lookup.geography.hasVerifiedRateSchedule)) {
    return {
      ok: false,
      calculationStatus: lookup.ok ? 'unverified_or_incomplete_rules' : 'lookup_failed',
      error:
        lookup.error ||
        'Verified municipal formula parameters are missing for this jurisdiction or ward. Worksheet paused to avoid inventing rates.',
      authority: lookup.authority,
      geography: lookup.geography,
      officialRuleData: null,
      userSubmittedObservations,
      estimatedTaxInr: null,
      varianceFromNoticeInr: null,
      entitlementConclusion: null,
      steps: [],
      missingData: lookup.missingFields,
      uncertaintyFlags: lookup.uncertaintyFlags,
    };
  }

  const rule = lookup.primaryRule;
  const result = buildWorksheetStepsForRule({
    rule,
    geographyId: lookup.geography?.id || geographyId,
    categoryId,
    inputs: { ...inputs, coveredAreaSqM: area, buildingAgeYears: age },
  });

  if (result.missingRateField) {
    return {
      ok: false,
      calculationStatus: 'incomplete_rate_schedule',
      error: `Missing rate parameter (${result.missingRateField}); calculation halted rather than guessing.`,
      authority: lookup.authority,
      geography: lookup.geography,
      officialRuleData: {
        dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
        ruleId: rule.ruleId,
        title: rule.title,
        source: rule.source,
        effectiveDates: rule.effectiveDates,
      },
      userSubmittedObservations,
      estimatedTaxInr: null,
      varianceFromNoticeInr: null,
      entitlementConclusion: null,
      steps: [],
      missingData: [result.missingRateField],
      uncertaintyFlags: [...lookup.uncertaintyFlags, `Missing parameter: ${result.missingRateField}`],
    };
  }

  const hasUncertainty =
    lookup.conflicts.length > 0 ||
    rule.status === RULE_SOURCE_STATUS.STALE ||
    rule.status === RULE_SOURCE_STATUS.CONFLICTING ||
    rule.freshness?.isStale;

  const varianceFromNoticeInr =
    noticeDemand !== null ? roundInr(noticeDemand - result.netEstimatedTaxInr) : null;

  return {
    ok: true,
    calculationStatus: hasUncertainty ? 'provisional_with_uncertainty' : 'computed_from_verified_rules',
    requiresHumanVerification: hasUncertainty,
    authority: lookup.authority,
    geography: lookup.geography,
    officialRuleData: Object.freeze({
      dataOrigin: DATA_ORIGINS.OFFICIAL_VERIFIED,
      ruleId: rule.ruleId,
      title: rule.title,
      formulaModel: rule.formulaModel,
      status: rule.status,
      source: rule.source,
      effectiveDates: rule.effectiveDates,
      objectionRules: rule.objectionRules,
    }),
    userSubmittedObservations,
    steps: result.steps,
    baseTaxBeforeRebate: result.baseTaxBeforeRebate,
    cessItems: result.cessItems,
    totalCessInr: result.totalCessInr,
    appliedRebates: result.appliedRebates,
    cappedRebatePercent: result.cappedRebatePercent,
    rebateAmountInr: result.rebateAmountInr,
    estimatedTaxInr: result.netEstimatedTaxInr,
    varianceFromNoticeInr,
    entitlementConclusion: null,
    nonBindingNotice:
      'Informational worksheet only. Does not establish legal tax liability, rebate entitlement, fee waiver, or statutory deadline.',
    uncertaintyFlags: lookup.uncertaintyFlags,
    missingData: lookup.missingFields,
  };
}

/**
 * Generates plain-language step-by-step objection & reassessment checklist items.
 */
export function buildObjectionJourneyChecklist({
  lookup,
  objectionGroundIds = [],
  amendedChain = null,
  duplicateFindings = [],
  serviceDate = '',
  checkedMap = {},
} = {}) {
  const grounds = new Set(objectionGroundIds);
  const authorityShort = lookup?.authority?.shortName || 'Municipal Office';
  const filingWindowDays = lookup?.primaryRule?.objectionRules?.filingWindowDays ?? null;
  const hasVerifiedWindow = Boolean(filingWindowDays && isValidIsoDate(serviceDate));

  const items = [
    {
      id: 'verify-official-circular',
      stage: '1. Verify Official Source',
      label: `Confirm the active assessment circular and effective date on ${authorityShort}'s official portal before relying on rate or rebate figures.`,
      mandatory: true,
      uncertaintyNote:
        lookup?.uncertaintyFlags?.length > 0
          ? 'Attention: this jurisdiction currently shows stale, conflicting, or unverified flags.'
          : null,
    },
    {
      id: 'confirm-notice-service-date',
      stage: '1. Verify Official Source',
      label: hasVerifiedWindow
        ? `Check statutory objection window (${filingWindowDays} ${lookup.primaryRule.objectionRules.countingMode.replace('_', ' ')} from service date ${serviceDate}) and verify local holidays.`
        : 'Record exact notice service date and confirm the statutory objection deadline directly with the municipal office (missing date or unverified window).',
      mandatory: true,
      uncertaintyNote: hasVerifiedWindow ? null : 'Deadline not computed because service date or verified window is missing.',
    },
    {
      id: 'collect-prior-receipts',
      stage: '2. Evidence Preparation',
      label: 'Gather prior 3 financial years of property tax receipts, SAS/UPIC/PID ledger screenshots, and payment UTRs.',
      mandatory: true,
    },
    {
      id: 'redact-sensitive-ids',
      stage: '2. Evidence Preparation',
      label: 'Keep Aadhaar, PAN, bank details, and portal passwords out of notes and shared summaries; share masked references only.',
      mandatory: true,
    },
  ];

  if (grounds.has('area_measurement_error')) {
    items.push({
      id: 'ground-area-plan',
      stage: '3. Ground-Specific Proof',
      label: 'Attach approved building/sanction plan or licensed architect plinth-vs-carpet measurement sketch and request joint site measurement.',
      mandatory: true,
    });
  }

  if (grounds.has('wrong_usage_factor')) {
    items.push({
      id: 'ground-usage-proof',
      stage: '3. Ground-Specific Proof',
      label: 'Attach domestic electricity/water bills or society certificate proving self-occupied residential usage (not commercial).',
      mandatory: true,
    });
  }

  if (grounds.has('missing_rebate_or_depreciation')) {
    items.push({
      id: 'ground-rebate-age',
      stage: '3. Ground-Specific Proof',
      label: 'Attach completion/occupation certificate for building age depreciation and eligibility proof for senior/women/early-bird rebate.',
      mandatory: true,
    });
  }

  if (grounds.has('duplicate_or_amended_demand') || amendedChain?.hasAmendment || duplicateFindings.length > 0) {
    items.push({
      id: 'ground-reconcile-notices',
      stage: '3. Ground-Specific Proof',
      label: 'List all overlapping/amended notice numbers side-by-side and request written cancellation of superseded or duplicate demand entries.',
      mandatory: true,
    });
  }

  items.push({
    id: 'obtain-dated-acknowledgement',
    stage: '4. Filing & Reassessment Tracking',
    label: 'Obtain a stamped/dated objection acknowledgement number before leaving the ward counter or portal; track inspection and speaking order.',
    mandatory: true,
  });

  return items.map((item) => ({
    ...item,
    checked: Boolean(checkedMap[item.id]),
  }));
}

/**
 * Creates a privacy-guarded private evidence note (always labeled `user_submitted`).
 */
export function createPrivateEvidenceNote({
  title,
  body,
  category = 'observation',
  relatedNoticeNumber = '',
  nowIso = new Date().toISOString(),
} = {}) {
  const cleanTitle = sanitizePlainText(title || '', { max: 120, multiline: false });
  const rawBody = sanitizePlainText(body || '', { max: 1000, multiline: true });

  if (!cleanTitle || !rawBody) {
    return { ok: false, error: 'Both note title and observation details are required.' };
  }

  const scan = scanSensitiveInput({ title: cleanTitle, body: rawBody, relatedNoticeNumber });
  if (scan.hasBlockingData) {
    return {
      ok: false,
      error:
        'Blocked: Private evidence notes must not include passwords, OTPs, Aadhaar, PAN, tokens, or bank account numbers.',
    };
  }

  return {
    ok: true,
    note: Object.freeze({
      noteId: `ptax_note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      dataOrigin: DATA_ORIGINS.USER_SUBMITTED,
      title: redactSensitiveText(cleanTitle, { max: 120, multiline: false }),
      body: redactSensitiveText(rawBody, { max: 1000, multiline: true }),
      category: sanitizePlainText(category, { max: 40, multiline: false }),
      relatedNoticeNumber: redactSensitiveText(relatedNoticeNumber || '', { max: 60, multiline: false }) || null,
      redactedContactFields: scan.hasSensitiveData,
      createdAt: nowIso,
    }),
  };
}

/**
 * Creates a reassessment & appeal case tracker record without inventing deadlines.
 */
export function createReassessmentCase({
  authorityId,
  geographyId,
  categoryId = 'self_occupied_residential',
  maskedPropertyRef,
  noticeNumber,
  issuedDate = '',
  serviceDate = '',
  assessedAnnualTaxInr = null,
  assessmentYear = '2026-27',
  objectionGroundIds = [],
  lookup = null,
  nowIso = new Date().toISOString(),
} = {}) {
  if (hasForbiddenSensitiveData({ maskedPropertyRef, noticeNumber })) {
    return {
      ok: false,
      error: 'Blocked: Use a masked property reference; do not enter Aadhaar, PAN, OTPs, or credentials.',
    };
  }

  const cleanRef = redactSensitiveText(maskedPropertyRef || '', { max: 64, multiline: false });
  const cleanNotice = redactSensitiveText(noticeNumber || '', { max: 64, multiline: false });

  if (!cleanRef || !cleanNotice) {
    return {
      ok: false,
      error: 'Masked property reference and notice number are required to create a tracker case.',
    };
  }

  const resolvedLookup = lookup || lookupJurisdictionRules({ authorityId, geographyId, categoryId });
  const primaryRule = resolvedLookup.primaryRule;
  const windowDays = primaryRule?.objectionRules?.filingWindowDays;
  const ruleIsUsableForReference =
    Boolean(primaryRule) &&
    primaryRule.status !== RULE_SOURCE_STATUS.STALE &&
    primaryRule.status !== RULE_SOURCE_STATUS.UNVERIFIED &&
    !primaryRule.freshness?.isStale;

  const validServiceDate = isValidIsoDate(serviceDate) ? serviceDate.trim() : null;
  const tentativeFilingWindowEnd =
    validServiceDate && Number.isInteger(windowDays) && ruleIsUsableForReference
      ? addCalendarDaysIso(validServiceDate, windowDays)
      : null;

  const uncertaintyReasons = [];
  if (!validServiceDate) {
    uncertaintyReasons.push('Notice service date is missing; statutory filing window end date is not calculated.');
  }
  if (!primaryRule || !Number.isInteger(windowDays)) {
    uncertaintyReasons.push('Published objection window days are unverified for this jurisdiction.');
  } else if (!ruleIsUsableForReference) {
    uncertaintyReasons.push('Rule source is stale; verify current objection deadline before relying on window days.');
  }

  const needsVerification = uncertaintyReasons.length > 0 || (resolvedLookup.conflicts?.length || 0) > 0;
  const initialStatus = needsVerification
    ? CASE_TRACKER_STATUS.NEEDS_VERIFICATION
    : CASE_TRACKER_STATUS.DRAFT_OBSERVATION;

  const demandNum =
    assessedAnnualTaxInr !== null && assessedAnnualTaxInr !== '' && Number.isFinite(Number(assessedAnnualTaxInr))
      ? roundInr(Number(assessedAnnualTaxInr))
      : null;

  const caseRecord = {
    caseId: `ptax_case_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dataOrigin: DATA_ORIGINS.USER_SUBMITTED,
    authorityId: sanitizePlainText(authorityId || '', { max: 64, multiline: false }),
    geographyId: sanitizePlainText(geographyId || '', { max: 64, multiline: false }),
    categoryId: sanitizePlainText(categoryId || '', { max: 64, multiline: false }),
    maskedPropertyRef: cleanRef,
    assessmentYear: sanitizePlainText(assessmentYear || '2026-27', { max: 24, multiline: false }),
    noticeNumber: cleanNotice,
    issuedDate: isValidIsoDate(issuedDate) ? issuedDate.trim() : null,
    serviceDate: validServiceDate,
    assessedAnnualTaxInr: demandNum,
    objectionGroundIds: [...new Set(objectionGroundIds)],
    status: initialStatus,
    tentativeFilingWindowEnd,
    deadlineStatus: tentativeFilingWindowEnd ? 'reference_window_from_verified_rule' : 'unverified_or_incomplete',
    uncertaintyReasons,
    amendedNotices: [],
    acknowledgementNumber: null,
    reassessmentOrderSummary: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    auditHistory: [
      makeAuditEntry(
        'case_created',
        `Created tracker for ${cleanNotice} (${cleanRef}) in status ${initialStatus}.`,
        'citizen-local',
        nowIso
      ),
    ],
  };

  return { ok: true, caseRecord };
}

/**
 * Registers a case in a list and detects duplicate/conflicting records without deleting any entry.
 */
export function registerCaseWithDuplicateCheck(existingCases = [], newCase) {
  const updatedCases = [newCase, ...existingCases];
  const duplicateFindings = detectDuplicateRecords(updatedCases);
  return {
    cases: updatedCases,
    duplicateFindings,
    hasDuplicateOrConflict: duplicateFindings.length > 0,
  };
}

/**
 * Links an amended reassessment/demand notice to an existing case, tracking deltas and missing dates.
 */
export function linkAmendedNoticeToCase({
  caseRecord,
  amendedNotice,
  lookup = null,
  nowIso = new Date().toISOString(),
} = {}) {
  if (!caseRecord || !amendedNotice) {
    return { ok: false, error: 'Existing case and amended notice details are required.' };
  }
  if (hasForbiddenSensitiveData(amendedNotice)) {
    return { ok: false, error: 'Blocked: Remove sensitive PII or credentials from amended notice details.' };
  }

  const original = {
    noticeNumber: caseRecord.noticeNumber,
    issuedDate: caseRecord.issuedDate,
    serviceDate: caseRecord.serviceDate,
    assessedAnnualTaxInr: caseRecord.assessedAnnualTaxInr,
  };

  const cleanAmended = {
    noticeNumber: redactSensitiveText(amendedNotice.noticeNumber || '', { max: 64, multiline: false }),
    supersedesNoticeNumber: redactSensitiveText(
      amendedNotice.supersedesNoticeNumber || caseRecord.noticeNumber,
      { max: 64, multiline: false }
    ),
    issuedDate: isValidIsoDate(amendedNotice.issuedDate) ? amendedNotice.issuedDate.trim() : null,
    serviceDate: isValidIsoDate(amendedNotice.serviceDate) ? amendedNotice.serviceDate.trim() : null,
    assessedAnnualTaxInr: Number.isFinite(Number(amendedNotice.assessedAnnualTaxInr))
      ? roundInr(Number(amendedNotice.assessedAnnualTaxInr))
      : null,
    reason: redactSensitiveText(amendedNotice.reason || '', { max: 300, multiline: true }),
    recordedAt: nowIso,
  };

  if (!cleanAmended.noticeNumber) {
    return { ok: false, error: 'Amended notice number is required.' };
  }

  const chain = detectAmendedNoticeChain(original, cleanAmended);
  const windowDays = lookup?.primaryRule?.objectionRules?.filingWindowDays;
  const revisedWindowEnd =
    cleanAmended.serviceDate && Number.isInteger(windowDays) && !lookup?.primaryRule?.freshness?.isStale
      ? addCalendarDaysIso(cleanAmended.serviceDate, windowDays)
      : null;

  const updated = {
    ...caseRecord,
    amendedNotices: [...(caseRecord.amendedNotices || []), cleanAmended],
    activeNoticeNumber: cleanAmended.noticeNumber,
    activeDemandInr: cleanAmended.assessedAnnualTaxInr ?? caseRecord.assessedAnnualTaxInr,
    tentativeFilingWindowEnd: revisedWindowEnd,
    deadlineStatus: revisedWindowEnd ? 'revised_window_from_amended_service_date' : 'unverified_or_incomplete',
    status: chain.uncertaintyFlags.length > 0 ? CASE_TRACKER_STATUS.NEEDS_VERIFICATION : caseRecord.status,
    uncertaintyReasons: [...new Set([...(caseRecord.uncertaintyReasons || []), ...chain.uncertaintyFlags])],
    updatedAt: nowIso,
    auditHistory: [
      ...(caseRecord.auditHistory || []),
      makeAuditEntry(
        'amended_notice_linked',
        `${chain.supersessionSummary} Demand delta: ${chain.demandDeltaInr ?? 'unknown'} INR.`,
        'citizen-local',
        nowIso
      ),
    ],
  };

  return { ok: true, caseRecord: updated, amendedChain: chain };
}

/**
 * Transitions a reassessment/appeal case using the validated state machine.
 */
export function transitionCaseStatus({
  caseRecord,
  toStatus,
  acknowledgementNumber = '',
  note = '',
  nowIso = new Date().toISOString(),
} = {}) {
  if (!caseRecord) return { ok: false, error: 'Case record is required.' };
  if (!isValidCaseTransition(caseRecord.status, toStatus)) {
    return {
      ok: false,
      error: `Invalid status transition from "${caseRecord.status}" to "${toStatus}".`,
    };
  }
  if (hasForbiddenSensitiveData({ acknowledgementNumber, note })) {
    return { ok: false, error: 'Blocked: Remove sensitive PII or credentials from tracker notes.' };
  }

  const cleanAck = redactSensitiveText(acknowledgementNumber || '', { max: 64, multiline: false });
  const cleanNote = redactSensitiveText(note || '', { max: 300, multiline: true });

  const updated = {
    ...caseRecord,
    status: toStatus,
    acknowledgementNumber: cleanAck || caseRecord.acknowledgementNumber,
    updatedAt: nowIso,
    auditHistory: [
      ...(caseRecord.auditHistory || []),
      makeAuditEntry(
        'case_status_transition',
        `Status changed ${caseRecord.status} -> ${toStatus}.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
        'citizen-local',
        nowIso
      ),
    ],
  };

  return { ok: true, caseRecord: updated };
}

/**
 * Submits a correction, conflict, extracted clause, or sensitive submission to the human review queue.
 */
export function submitForHumanReview({
  reviewType,
  authorityId = '',
  title,
  summary,
  sourceUrl = '',
  extractedClauseText = '',
  confidence = null,
  caseId = null,
  nowIso = new Date().toISOString(),
} = {}) {
  if (!Object.values(HUMAN_REVIEW_TYPES).includes(reviewType)) {
    return { ok: false, error: `Unsupported human review type "${reviewType}".` };
  }

  const cleanTitle = sanitizePlainText(title || '', { max: 140, multiline: false });
  const cleanSummary = sanitizePlainText(summary || '', { max: 600, multiline: true });
  const cleanClause = sanitizePlainText(extractedClauseText || '', { max: 600, multiline: true });

  if (!cleanTitle || !cleanSummary) {
    return { ok: false, error: 'Title and summary are required to submit for human review.' };
  }

  const scan = scanSensitiveInput({ cleanTitle, cleanSummary, cleanClause });
  if (scan.hasBlockingData && reviewType !== HUMAN_REVIEW_TYPES.SENSITIVE_SUBMISSION) {
    return {
      ok: false,
      error:
        'Credentials or blocked PII detected. Route through redacted sensitive submission or remove sensitive numbers.',
    };
  }

  const validatedUrl = sourceUrl ? safeHttpUrl(sourceUrl) : '';
  const officialDomainOk = validatedUrl ? isOfficialSource(validatedUrl) : false;
  const missingOfficialSource = reviewType === HUMAN_REVIEW_TYPES.RULE_CORRECTION && !officialDomainOk;

  const item = {
    reviewId: `ptax_rev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    reviewType,
    authorityId: sanitizePlainText(authorityId, { max: 64, multiline: false }) || null,
    caseId: sanitizePlainText(caseId || '', { max: 64, multiline: false }) || null,
    title: redactSensitiveText(cleanTitle, { max: 140, multiline: false }),
    summary: redactSensitiveText(cleanSummary, { max: 600, multiline: true }),
    extractedClauseText: cleanClause ? redactSensitiveText(cleanClause, { max: 600, multiline: true }) : null,
    confidence: Number.isFinite(Number(confidence)) ? Number(confidence) : null,
    sourceUrl: validatedUrl || null,
    isOfficialDomain: officialDomainOk,
    missingOfficialSource,
    submittedOrigin: DATA_ORIGINS.USER_SUBMITTED,
    status: HUMAN_REVIEW_STATUS.PENDING_REVIEW,
    reviewerDecision: null,
    reviewerId: null,
    reviewerRationale: null,
    createdAt: nowIso,
    updatedAt: nowIso,
    auditHistory: [
      makeAuditEntry(
        'human_review_submitted',
        `Submitted ${reviewType}: ${cleanTitle}${missingOfficialSource ? ' [missing official .gov.in/.nic.in URL]' : ''}.`,
        'citizen-local',
        nowIso
      ),
    ],
  };

  return { ok: true, item };
}

/**
 * Authorizes and records a human reviewer decision on a review queue item.
 * Blocks approving a rule correction without a verified official .gov.in/.nic.in source URL.
 */
export function resolveHumanReviewItem({
  item,
  decision,
  reviewerActor,
  rationale = '',
  nowIso = new Date().toISOString(),
} = {}) {
  if (!item) return { ok: false, error: 'Review item is required.' };
  if (!reviewerActor?.userId) {
    return { ok: false, error: 'Authentication required: human reviewer userId is missing.' };
  }
  const role = String(reviewerActor.role || '').toLowerCase();
  if (!ALLOWED_HUMAN_REVIEW_ROLES.includes(role)) {
    return { ok: false, error: `Insufficient role "${role}" for human review decision.` };
  }

  const allowedDecisions = [
    HUMAN_REVIEW_STATUS.APPROVED,
    HUMAN_REVIEW_STATUS.NEEDS_CLARIFICATION,
    HUMAN_REVIEW_STATUS.REJECTED,
    HUMAN_REVIEW_STATUS.ESCALATED,
  ];
  if (!allowedDecisions.includes(decision)) {
    return { ok: false, error: `Invalid review decision "${decision}".` };
  }

  if (
    decision === HUMAN_REVIEW_STATUS.APPROVED &&
    item.reviewType === HUMAN_REVIEW_TYPES.RULE_CORRECTION &&
    !item.isOfficialDomain
  ) {
    return {
      ok: false,
      error: 'Cannot approve a rule correction without an official https://*.gov.in or *.nic.in source URL.',
    };
  }

  const cleanRationale = redactSensitiveText(rationale || '', { max: 400, multiline: true });
  if (!cleanRationale) {
    return { ok: false, error: 'Reviewer rationale is required for audit traceability.' };
  }

  const updated = {
    ...item,
    status: decision,
    reviewerDecision: decision,
    reviewerId: sanitizePlainText(reviewerActor.userId, { max: 64, multiline: false }),
    reviewerRole: role,
    reviewerRationale: cleanRationale,
    publishedDataOrigin:
      decision === HUMAN_REVIEW_STATUS.APPROVED
        ? DATA_ORIGINS.HUMAN_REVIEWED_CORRECTION
        : item.submittedOrigin,
    updatedAt: nowIso,
    auditHistory: [
      ...(item.auditHistory || []),
      makeAuditEntry(
        'human_review_decided',
        `Decision "${decision}" by ${role} (${reviewerActor.userId}): ${cleanRationale}`,
        reviewerActor.userId,
        nowIso
      ),
    ],
  };

  return { ok: true, item: updated };
}

/**
 * Formats a printable case summary clearly separating official verified sources from
 * user-submitted observations, uncertainty alerts, review status, and audit trail.
 */
export function buildPrintableCaseSummary({
  lookup,
  worksheet,
  checklist = [],
  notes = [],
  cases = [],
  humanReviewItems = [],
  duplicateFindings = [],
  generatedAt = new Date().toISOString(),
} = {}) {
  const lines = [
    'CIVIC HELP SETU — PROPERTY TAX ASSESSMENT OBJECTION & REASSESSMENT SUMMARY',
    `Generated At: ${generatedAt}`,
    'Disclaimer: Informational worksheet only. Not legal advice; no statutory conclusion, entitlement, fee, or deadline is invented.',
    '',
    '=== [1] OFFICIAL VERIFIED SOURCES & RULES (origin: official_verified) ===',
    `Authority: ${lookup?.authority?.name || 'Unverified Municipal Authority'} (${lookup?.authority?.id || 'N/A'})`,
    `Geography: ${lookup?.geography?.name || 'Unspecified Zone/Ward'}`,
  ];

  if (lookup?.primaryRule) {
    const r = lookup.primaryRule;
    lines.push(
      `Rule Title: ${r.title} [${r.status}]`,
      `Source URL: ${r.source?.url || 'Unavailable'}`,
      `Circular: ${r.source?.circularNumber || 'Not listed'}`,
      `Publication Date: ${r.source?.publicationDate || 'Unknown'} | Verification Date: ${r.source?.verificationDate || 'Unknown'}`,
      `Effective Window: ${r.effectiveDates?.effectiveFrom || 'Unknown'} to ${r.effectiveDates?.effectiveTo || 'Current'}`,
      `Objection Channel: ${r.objectionRules?.channelSummary || 'Verify locally'}`,
      `Filing Fee: ${r.objectionRules?.filingFeeInr !== null && r.objectionRules?.filingFeeInr !== undefined ? `INR ${r.objectionRules.filingFeeInr}` : 'Unverified / Verify locally'}`
    );
    if (r.source?.supersessionHistory?.length) {
      lines.push('Supersession History:');
      r.source.supersessionHistory.forEach((h) => {
        lines.push(`  - ${h.circularNumber || h.version} (${h.effectiveFrom || '?'} to ${h.effectiveTo || '?'}): ${h.changeSummary}`);
      });
    }
  } else {
    lines.push('Official Rule Status: UNVERIFIED / MISSING — No verified municipal rate schedule indexed.');
  }

  lines.push('', '=== [2] UNCERTAINTY, STALE, MISSING & CONFLICT ALERTS ===');
  const alerts = [
    ...(lookup?.uncertaintyFlags || []),
    ...duplicateFindings.map((d) => d.message),
  ];
  if (alerts.length === 0) {
    lines.push('None detected on indexed official rules.');
  } else {
    alerts.forEach((flag) => lines.push(`! ${flag}`));
  }

  lines.push('', '=== [3] USER-SUBMITTED WORKSHEET OBSERVATIONS (origin: user_submitted) ===');
  if (worksheet?.ok) {
    lines.push(
      `Worksheet Status: ${worksheet.calculationStatus}`,
      `Inputs: Area ${worksheet.userSubmittedObservations.coveredAreaSqM} sq.m | Category ${worksheet.userSubmittedObservations.categoryId} | Age ${worksheet.userSubmittedObservations.buildingAgeYears} yrs`
    );
    worksheet.steps.forEach((s) => {
      lines.push(`  * ${s.label}: ${s.formulaText} = ${s.value} ${s.unit}`);
    });
    lines.push(
      `Worksheet Net Estimate: INR ${worksheet.estimatedTaxInr}`,
      `Notice Demand Entered: ${worksheet.userSubmittedObservations.assessedAnnualTaxInr !== null ? `INR ${worksheet.userSubmittedObservations.assessedAnnualTaxInr}` : 'Not entered'}`,
      `Variance vs. Notice: ${worksheet.varianceFromNoticeInr !== null ? `INR ${worksheet.varianceFromNoticeInr}` : 'N/A'}`
    );
  } else {
    lines.push(`Worksheet Halted / Incomplete: ${worksheet?.error || 'Missing verified municipal parameters.'}`);
  }

  lines.push('', '=== [4] PREPARATION CHECKLIST ===');
  checklist.forEach((item) => {
    lines.push(`[${item.checked ? 'x' : ' '}] (${item.stage}) ${item.label}`);
  });

  lines.push('', '=== [5] PRIVATE EVIDENCE NOTES (origin: user_submitted, local-only) ===');
  if (notes.length === 0) {
    lines.push('No private evidence notes added.');
  } else {
    notes.forEach((n) => {
      lines.push(`- ${n.title} [${n.createdAt.slice(0, 10)}]: ${n.body}`);
    });
  }

  lines.push('', '=== [6] HUMAN REVIEW QUEUE ===');
  if (humanReviewItems.length === 0) {
    lines.push('No items in human review queue.');
  } else {
    humanReviewItems.forEach((rev) => {
      lines.push(`- [${rev.status}] (${rev.reviewType}) ${rev.title}${rev.reviewerRationale ? ` | Decision note: ${rev.reviewerRationale}` : ''}`);
    });
  }

  lines.push('', '=== [7] REASSESSMENT & APPEAL TRACKER + AUDIT HISTORY ===');
  if (cases.length === 0) {
    lines.push('No reassessment cases logged.');
  } else {
    cases.forEach((c) => {
      lines.push(
        `- Case ${c.noticeNumber} (${c.maskedPropertyRef}, AY ${c.assessmentYear}) | Status: ${c.status} | Tentative Window: ${c.tentativeFilingWindowEnd || 'Unverified / Missing Service Date'}`
      );
      (c.amendedNotices || []).forEach((am) => {
        lines.push(`    Amended Notice: ${am.noticeNumber} (supersedes ${am.supersedesNoticeNumber}) | Demand: INR ${am.assessedAnnualTaxInr ?? 'N/A'}`);
      });
      (c.auditHistory || []).forEach((a) => {
        lines.push(`    Audit [${a.timestamp.slice(0, 10)}] ${a.action}: ${a.detail}`);
      });
    });
  }

  return lines.join('\n');
}

export {
  AUTHORITY_REGISTRY,
  CASE_TRACKER_STATUS,
  GEOGRAPHY_UNITS,
  HUMAN_REVIEW_STATUS,
  HUMAN_REVIEW_TYPES,
  OFFICIAL_TAX_RULE_SOURCES,
  PROPERTY_TAX_CATEGORIES,
};
