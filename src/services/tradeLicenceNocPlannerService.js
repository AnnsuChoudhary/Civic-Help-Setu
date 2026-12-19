/**
 * Municipal Trade Licence Renewal and Multi-Department NOC Dependency Planner Service (#3829)
 *
 * Pure, deterministic civic workflow engine providing:
 * - Jurisdiction-aware authority, service, and financial-year resolution
 * - Multi-department conditional NOC dependency planning (DAG ordering + cycle guard)
 * - Dated fee & renewal-window evaluation with boundary/leap-year handling
 * - Document checklist generation (mandatory, conditional, optional)
 * - Source provenance, freshness (>180 days), expired-source, stale-link, and unavailable-service checks
 * - Duplicate record detection and explicit changed-notice / conflicting-rule surfacing
 * - Privacy-by-default guardrails (rejects/redacts OTPs, passwords, Aadhaar, PAN, GSTIN, phone, email)
 * - Strict separation between verified official rules and unverified user reports
 * - Human verification queue transitions with immutable auditable correction history
 * - Printable evidence & request summary formatting
 */

import {
  CONTEXTUAL_TERMINOLOGY,
  DATED_FEE_SCHEDULES,
  DOCUMENT_CHECKLIST_ITEMS,
  INITIAL_AUDITABLE_CORRECTION_HISTORY,
  MUNICIPAL_AUTHORITIES,
  NOC_DEPARTMENT_RULES,
  NON_GUARANTEE_STATEMENT,
  POLICY_NOTICES_AND_CONFLICTS,
  PRIVACY_BY_DEFAULT_NOTICE,
  STALE_SOURCE_MAX_AGE_DAYS,
  SUPPORTED_FINANCIAL_YEARS,
  TRADE_LICENCE_CATEGORIES,
  TRADE_SERVICE_TYPES,
} from '../data/tradeLicenceNocPlannerData.js';

export const NOT_SPECIFIED_TEXT = 'Not specified by the linked official source.';

export const ALLOWED_REPORT_TYPES = Object.freeze([
  'fee_change',
  'noc_rule_change',
  'stale_link',
  'conflicting_notice',
  'missing_jurisdiction',
  'duplicate_record',
  'changed_notice',
]);

export const REPORT_STATUSES = Object.freeze({
  PENDING_REVIEW: 'pending_review',
  APPROVED_FOR_CATALOG_UPDATE: 'approved_for_catalog_update',
  NEEDS_OFFICIAL_CITATION: 'needs_official_citation',
  REJECTED: 'rejected',
});

const OFFICIAL_DOMAIN_SUFFIXES = ['.gov.in', '.nic.in', '.org.in'];
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

const SENSITIVE_PATTERNS = [
  { name: 'OTP_OR_CREDENTIAL', regex: /\b(?:otp|one[\s-]?time[\s-]?password|password|passcode|pin[\s-]?code|cvv|biometric|fingerprint)\b/i, replacement: '[REDACTED-CREDENTIAL]' },
  { name: 'JWT_TOKEN', regex: /eyJ[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.?[A-Za-z0-9\-_.+/=]*/gi, replacement: '[REDACTED-TOKEN]' },
  { name: 'AADHAAR', regex: /\b[2-9]\d{3}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'PAN', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'GSTIN', regex: /\b\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]\b/gi, replacement: '[REDACTED-GSTIN]' },
  { name: 'PHONE', regex: /(?<!\d)(?:\+?91[\s-]?)?[6-9]\d{9}(?!\d)/g, replacement: '[REDACTED-PHONE]' },
  { name: 'EMAIL', regex: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'BANK_ACCOUNT', regex: /\b\d{10,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'RAW_BASE64_DOC', regex: /data:application\/(?:pdf|octet-stream);base64,[A-Za-z0-9+/=]{60,}/gi, replacement: '[REDACTED-DOC]' },
];

export function cleanPlannerText(value, maxLength = 400) {
  if (typeof value !== 'string') return '';
  return value
    .normalize('NFKC')
    .replace(/<[^>]*>/g, ' ')
    .replace(CONTROL_CHARS_RE, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function hasProhibitedSensitiveData(input) {
  if (input === null || input === undefined) return false;
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  if (!text.trim()) return false;
  return SENSITIVE_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

export function redactSensitiveData(input, maxLength = 600) {
  let text = cleanPlannerText(typeof input === 'string' ? input : '', maxLength * 2);
  for (const { regex, replacement } of SENSITIVE_PATTERNS) {
    regex.lastIndex = 0;
    text = text.replace(regex, replacement);
  }
  return text.slice(0, maxLength);
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const trimmed = value.trim();
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === trimmed;
}

export function isOfficialHttpsUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    return OFFICIAL_DOMAIN_SUFFIXES.some((suffix) => host === suffix.slice(1) || host.endsWith(suffix));
  } catch {
    return false;
  }
}

export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Parses a financial year string like "2026-27" into exact inclusive ISO bounds.
 */
export function parseFinancialYearBounds(financialYear) {
  if (typeof financialYear !== 'string' || !/^\d{4}-\d{2}$/.test(financialYear.trim())) {
    return null;
  }
  const [startStr, endShortStr] = financialYear.trim().split('-');
  const startYear = Number(startStr);
  const expectedEndShort = String((startYear + 1) % 100).padStart(2, '0');
  if (endShortStr !== expectedEndShort) {
    return null;
  }
  return {
    financialYear: financialYear.trim(),
    startYear,
    endYear: startYear + 1,
    startsOn: `${startYear}-04-01`,
    endsOn: `${startYear + 1}-03-31`,
  };
}

/**
 * Evaluates source provenance, effective dates, link status, and 180-day freshness.
 */
export function evaluateSourceProvenance(record, asOfDate = '2026-11-20') {
  const effectiveAsOf = isValidIsoDate(asOfDate) ? asOfDate : new Date().toISOString().slice(0, 10);
  const prov = record?.sourceProvenance || {};
  const verifiedAtRaw = prov.verificationTimestamp || record?.verificationTimestamp || null;
  const parsedVerified = verifiedAtRaw ? new Date(verifiedAtRaw) : null;
  const hasValidVerifiedDate = Boolean(parsedVerified && !Number.isNaN(parsedVerified.valueOf()));

  const asOfMs = new Date(`${effectiveAsOf}T23:59:59.999Z`).valueOf();
  const ageDays = hasValidVerifiedDate
    ? Math.floor((asOfMs - parsedVerified.valueOf()) / (1000 * 60 * 60 * 24))
    : null;

  const isUnavailableService = record?.serviceStatus === 'unavailable';
  const isStaleLink = record?.linkStatus === 'stale' || (prov.sourceUrl && !isOfficialHttpsUrl(prov.sourceUrl));
  const missingOfficialSource = !prov.sourceUrl || !hasValidVerifiedDate;

  const beforeEffective =
    isValidIsoDate(record?.effectiveFrom) && effectiveAsOf < record.effectiveFrom;
  const pastEffectiveTo =
    isValidIsoDate(record?.effectiveTo) && effectiveAsOf > record.effectiveTo;
  const isAgeExpired = ageDays !== null && ageDays > STALE_SOURCE_MAX_AGE_DAYS;

  let status = 'active';
  const warnings = [];

  if (isUnavailableService) {
    status = 'unavailable';
    warnings.push('This municipal authority or service workflow is currently unlisted or unavailable online.');
  } else if (missingOfficialSource) {
    status = 'expired';
    warnings.push('Missing official source URL or verification timestamp; treat as unverified until confirmed.');
  } else if (pastEffectiveTo || beforeEffective) {
    status = 'expired';
    warnings.push(
      pastEffectiveTo
        ? `Rule effective window ended on ${record.effectiveTo}; re-verify current municipal circular.`
        : `Rule effective window begins on ${record.effectiveFrom} (after ${effectiveAsOf}).`
    );
  } else if (isAgeExpired) {
    status = 'expired';
    warnings.push(`Source verification is ${ageDays} days old (> ${STALE_SOURCE_MAX_AGE_DAYS} days); re-verification required.`);
  } else if (isStaleLink) {
    status = 'stale_link';
    warnings.push(prov.staleLinkReason || 'Official portal deep-link is flagged stale; verify from the authority homepage.');
  } else if (ageDays !== null && ageDays >= STALE_SOURCE_MAX_AGE_DAYS - 30) {
    status = 'expiring_soon';
    warnings.push(`Source verification is ${ageDays} days old and approaching the ${STALE_SOURCE_MAX_AGE_DAYS}-day re-verification threshold.`);
  }

  return {
    status,
    isFresh: status === 'active' || status === 'expiring_soon',
    isExpired: status === 'expired',
    isStaleLink,
    isUnavailable: status === 'unavailable',
    ageDays,
    verificationTimestamp: hasValidVerifiedDate ? parsedVerified.toISOString() : null,
    effectiveFrom: record?.effectiveFrom || null,
    effectiveTo: record?.effectiveTo || null,
    sourceTitle: prov.sourceTitle || NOT_SPECIFIED_TEXT,
    sourceUrl: prov.sourceUrl || null,
    circularRef: prov.circularRef || NOT_SPECIFIED_TEXT,
    warnings,
  };
}

/**
 * Detects duplicate records by normalized key and deduplicates safely.
 */
export function detectAndDeduplicateRecords(records = [], keySelector) {
  if (!Array.isArray(records)) {
    return { uniqueRecords: [], duplicates: [], duplicateCount: 0, hasDuplicates: false };
  }
  const seen = new Map();
  const uniqueRecords = [];
  const duplicates = [];

  for (let i = 0; i < records.length; i += 1) {
    const item = records[i];
    if (!item || typeof item !== 'object') continue;
    const rawKey = typeof keySelector === 'function' ? keySelector(item, i) : item.id || String(i);
    const key = String(rawKey).trim().toLowerCase();
    if (seen.has(key)) {
      duplicates.push({
        duplicateKey: key,
        keptIndex: seen.get(key),
        droppedIndex: i,
        record: item,
      });
    } else {
      seen.set(key, i);
      uniqueRecords.push(item);
    }
  }

  return {
    uniqueRecords,
    duplicates,
    duplicateCount: duplicates.length,
    hasDuplicates: duplicates.length > 0,
  };
}

/**
 * Detects cycles in NOC dependency rules (defensive DAG validation).
 */
export function detectDependencyCycles(nocRules = NOC_DEPARTMENT_RULES) {
  const graph = new Map();
  for (const rule of nocRules) {
    graph.set(rule.nocId, Array.isArray(rule.dependsOn) ? rule.dependsOn : []);
  }
  const visited = new Set();
  const stack = new Set();
  const cycleIds = [];

  function dfs(node) {
    if (stack.has(node)) {
      cycleIds.push(node);
      return true;
    }
    if (visited.has(node)) return false;
    visited.add(node);
    stack.add(node);
    const deps = graph.get(node) || [];
    for (const dep of deps) {
      if (graph.has(dep) && dfs(dep)) {
        return true;
      }
    }
    stack.delete(node);
    return false;
  }

  for (const id of graph.keys()) {
    dfs(id);
  }
  return {
    hasCycle: cycleIds.length > 0,
    cycleIds,
  };
}

/**
 * Validates planner inputs for boundary integrity without silent coercion.
 */
export function validatePlannerInput(input = {}) {
  const errors = [];
  const areaVal = input.areaSqFt === undefined || input.areaSqFt === '' ? 250 : Number(input.areaSqFt);
  const hpVal = input.motorHp === undefined || input.motorHp === '' ? 0 : Number(input.motorHp);

  if (!Number.isFinite(areaVal) || areaVal <= 0 || areaVal > 1000000) {
    errors.push('Covered floor area must be a positive number between 1 and 1,000,000 sq. ft.');
  }
  if (!Number.isFinite(hpVal) || hpVal < 0 || hpVal > 10000) {
    errors.push('Installed motor power (HP) must be 0 or a positive number up to 10,000 HP.');
  }
  if (input.asOfDate && !isValidIsoDate(input.asOfDate)) {
    errors.push('Planning date must be a valid YYYY-MM-DD calendar date.');
  }
  if (input.financialYear && !parseFinancialYearBounds(input.financialYear)) {
    errors.push('Financial year must match YYYY-YY (for example, 2026-27).');
  }
  if (hasProhibitedSensitiveData(input.establishmentLabel || '') || hasProhibitedSensitiveData(input.wardLabel || '')) {
    errors.push('Establishment or ward labels must not contain Aadhaar, PAN, GSTIN, OTPs, passwords, phone numbers, or emails.');
  }
  return {
    valid: errors.length === 0,
    errors,
    normalized: {
      jurisdictionId: input.jurisdictionId || 'IN-DL-MCD',
      serviceId: input.serviceId || 'renewal',
      categoryId: input.categoryId || 'retail_general',
      financialYear: input.financialYear || '2026-27',
      asOfDate: isValidIsoDate(input.asOfDate) ? input.asOfDate : '2026-11-20',
      areaSqFt: Number.isFinite(areaVal) && areaVal > 0 ? areaVal : 250,
      motorHp: Number.isFinite(hpVal) && hpVal >= 0 ? hpVal : 0,
      hasCookingOrFlame: Boolean(input.hasCookingOrFlame),
      hasFoodHandling: Boolean(input.hasFoodHandling),
      hasHazardousMaterials: Boolean(input.hasHazardousMaterials),
      lateNightAfter11Pm: Boolean(input.lateNightAfter11Pm),
      generatesBiomedicalWaste: Boolean(input.generatesBiomedicalWaste),
      establishmentLabel: cleanPlannerText(input.establishmentLabel || '', 80),
      wardLabel: cleanPlannerText(input.wardLabel || '', 60),
    },
  };
}

function doesNocTrigger(rule, ctx) {
  const cond = rule.triggerCondition || {};
  if (Array.isArray(cond.serviceTypes) && !cond.serviceTypes.includes(ctx.serviceId)) {
    return { triggered: false, reason: 'Not triggered for this service workflow type.' };
  }
  if (cond.alwaysRequiredForActiveServices) {
    return { triggered: true, reason: 'Mandatory municipal baseline clearance for this workflow.' };
  }
  const reasons = [];
  if (Array.isArray(cond.categories) && cond.categories.includes(ctx.categoryId)) {
    reasons.push(`Trade category (${ctx.categoryId}) triggers departmental review`);
  }
  if (typeof cond.minAreaSqFt === 'number' && ctx.areaSqFt >= cond.minAreaSqFt) {
    reasons.push(`Floor area (${ctx.areaSqFt} sq. ft.) meets/exceeds ${cond.minAreaSqFt} sq. ft. threshold`);
  }
  if (typeof cond.minMotorHp === 'number' && ctx.motorHp >= cond.minMotorHp) {
    reasons.push(`Installed motor power (${ctx.motorHp} HP) meets/exceeds ${cond.minMotorHp} HP threshold`);
  }
  if (cond.hasCookingOrFlame && ctx.hasCookingOrFlame) {
    reasons.push('Open flame / commercial cooking declared');
  }
  if (cond.hasFoodHandling && (ctx.hasFoodHandling || ctx.categoryId === 'eating_house')) {
    reasons.push('Food manufacturing, storage, or serving declared');
  }
  if (cond.hasHazardousMaterials && (ctx.hasHazardousMaterials || ctx.categoryId === 'hazardous_storage')) {
    reasons.push('Flammable / hazardous chemical storage declared');
  }
  if (cond.lateNightAfter11Pm && ctx.lateNightAfter11Pm) {
    reasons.push('Operation after 11:00 PM declared');
  }
  if (cond.generatesBiomedicalWaste && ctx.generatesBiomedicalWaste) {
    reasons.push('Clinical / bio-medical waste generation declared');
  }
  return {
    triggered: reasons.length > 0,
    reason: reasons.length > 0 ? reasons.join('; ') : 'Not triggered by declared parameters (verify locally if building norms differ).',
  };
}

/**
 * Evaluates multi-department NOC dependencies in topological order.
 */
export function planNocDependencies(normalizedInput, datasets = {}) {
  const rawNocRules = datasets.nocRules || NOC_DEPARTMENT_RULES;
  const dedup = detectAndDeduplicateRecords(rawNocRules, (r) => r.nocId);
  const nocRules = dedup.uniqueRecords;
  const cycleCheck = detectDependencyCycles(nocRules);

  const triggered = [];
  const notTriggered = [];
  const triggeredIds = new Set();

  // First pass: determine triggered rules
  const evalMap = new Map();
  for (const rule of nocRules) {
    const verdict = doesNocTrigger(rule, normalizedInput);
    const prov = evaluateSourceProvenance(rule, normalizedInput.asOfDate);
    evalMap.set(rule.nocId, { rule, verdict, prov });
    if (verdict.triggered) triggeredIds.add(rule.nocId);
  }

  // Ensure transitive prerequisites are also marked triggered when a dependent NOC triggers
  let changed = true;
  while (changed && !cycleCheck.hasCycle) {
    changed = false;
    for (const nocId of Array.from(triggeredIds)) {
      const entry = evalMap.get(nocId);
      for (const depId of entry?.rule?.dependsOn || []) {
        if (evalMap.has(depId) && !triggeredIds.has(depId)) {
          triggeredIds.add(depId);
          const depEntry = evalMap.get(depId);
          depEntry.verdict = {
            triggered: true,
            reason: `Required prerequisite for ${entry.rule.clearanceName}.`,
          };
          changed = true;
        }
      }
    }
  }

  // Topological sort for deterministic dependency sequence
  const orderedIds = [];
  const visited = new Set();
  function visit(id) {
    if (visited.has(id) || cycleCheck.hasCycle) return;
    visited.add(id);
    const entry = evalMap.get(id);
    for (const depId of entry?.rule?.dependsOn || []) {
      if (triggeredIds.has(depId)) visit(depId);
    }
    orderedIds.push(id);
  }
  for (const id of triggeredIds) visit(id);

  orderedIds.forEach((id, idx) => {
    const { rule, verdict, prov } = evalMap.get(id);
    triggered.push({
      stepOrder: idx + 1,
      nocId: rule.nocId,
      departmentName: rule.departmentName,
      clearanceName: rule.clearanceName,
      plainExplanation: rule.plainExplanation,
      dependencyStage: rule.dependencyStage,
      dependsOn: (rule.dependsOn || []).filter((d) => triggeredIds.has(d)),
      triggerReason: verdict.reason,
      jurisdictionNote: rule.jurisdictionOverrides?.[normalizedInput.jurisdictionId] || null,
      provenance: prov,
    });
  });

  for (const [id, { rule, verdict, prov }] of evalMap.entries()) {
    if (!triggeredIds.has(id)) {
      notTriggered.push({
        nocId: rule.nocId,
        departmentName: rule.departmentName,
        clearanceName: rule.clearanceName,
        triggerReason: verdict.reason,
        provenance: prov,
      });
    }
  }

  return {
    triggeredNocs: triggered,
    notTriggeredNocs: notTriggered,
    cycleDetected: cycleCheck.hasCycle,
    duplicateNocRulesDropped: dedup.duplicates,
  };
}

/**
 * Resolves dated fee schedules and renewal window status with strict boundary handling.
 */
export function evaluateDatedFeesAndWindow(normalizedInput, authority, service, datasets = {}) {
  const rawSchedules = datasets.feeSchedules || DATED_FEE_SCHEDULES;
  const dedup = detectAndDeduplicateRecords(
    rawSchedules,
    (s) => `${s.jurisdictionId}::${s.financialYear}::${s.categoryId}`
  );

  const fyBounds = parseFinancialYearBounds(normalizedInput.financialYear);
  const authorityProv = evaluateSourceProvenance(authority, normalizedInput.asOfDate);

  // Compute renewal window status for the chosen financial year
  let renewalWindowStatus = 'unavailable_schedule';
  let windowDetail = NOT_SPECIFIED_TEXT;

  if (!authorityProv.isUnavailable && authority?.renewalWindow?.startMonthDay && authority?.renewalWindow?.endMonthDay && fyBounds) {
    // Window sits at the end of the financial year (Jan-Mar of endYear) unless KMC (Apr-Jul of startYear)
    const isKmcCycle = authority.jurisdictionId === 'IN-WB-KMC';
    const windowYear = isKmcCycle ? fyBounds.startYear : fyBounds.endYear;
    let endMonthDay = authority.renewalWindow.endMonthDay;
    if (endMonthDay === '02-28' && isLeapYear(windowYear)) {
      endMonthDay = '02-29';
    }
    const windowStart = `${windowYear}-${authority.renewalWindow.startMonthDay}`;
    const windowEnd = `${windowYear}-${endMonthDay}`;
    const asOf = normalizedInput.asOfDate;

    if (asOf < windowStart) {
      renewalWindowStatus = 'upcoming_window';
      windowDetail = `Renewal window for FY ${fyBounds.financialYear} opens ${windowStart} through ${windowEnd}.`;
    } else if (asOf >= windowStart && asOf <= windowEnd) {
      renewalWindowStatus = 'open_on_time';
      windowDetail = `Within penalty-free renewal window (${windowStart} to ${windowEnd}) for FY ${fyBounds.financialYear}.`;
    } else {
      renewalWindowStatus = 'late_penalty_applicable';
      windowDetail = `After standard cutoff (${windowEnd}) for FY ${fyBounds.financialYear}; statutory late surcharge may apply.`;
    }
  }

  // Match fee schedule
  const matched = dedup.uniqueRecords.find(
    (s) =>
      s.jurisdictionId === normalizedInput.jurisdictionId &&
      s.financialYear === normalizedInput.financialYear &&
      s.categoryId === normalizedInput.categoryId &&
      (!Array.isArray(s.serviceIds) || s.serviceIds.includes(normalizedInput.serviceId))
  );

  if (!matched || authorityProv.isUnavailable || (service?.unavailableInJurisdictions || []).includes(normalizedInput.jurisdictionId)) {
    return {
      feeStatus: 'not_specified',
      displayAmount: NOT_SPECIFIED_TEXT,
      matchedSlab: null,
      slabs: [],
      amendmentFeeNote: NOT_SPECIFIED_TEXT,
      latePenaltyRule: authority?.lateFeeRule || NOT_SPECIFIED_TEXT,
      renewalWindowStatus,
      windowDetail,
      financialYear: normalizedInput.financialYear,
      provenance: authorityProv,
      duplicateFeeSchedulesDropped: dedup.duplicates,
    };
  }

  const scheduleProv = evaluateSourceProvenance(matched, normalizedInput.asOfDate);
  if (matched.feeStatus === 'not_specified' || !Array.isArray(matched.slabs) || matched.slabs.length === 0) {
    return {
      feeStatus: 'not_specified',
      displayAmount: NOT_SPECIFIED_TEXT,
      matchedSlab: null,
      slabs: [],
      amendmentFeeNote: matched.amendmentFeeNote || NOT_SPECIFIED_TEXT,
      latePenaltyRule: matched.latePenaltyRule || NOT_SPECIFIED_TEXT,
      renewalWindowStatus,
      windowDetail,
      financialYear: normalizedInput.financialYear,
      provenance: scheduleProv,
      duplicateFeeSchedulesDropped: dedup.duplicates,
    };
  }

  const matchedSlab =
    matched.slabs.find((slab) => slab.maxAreaSqFt === null || normalizedInput.areaSqFt <= slab.maxAreaSqFt) ||
    matched.slabs[matched.slabs.length - 1];

  const isExpiredOrStale = scheduleProv.isExpired;
  return {
    feeStatus: isExpiredOrStale ? 'expired_schedule' : 'verified_schedule',
    displayAmount: `Indicative statutory base fee: Rs. ${matchedSlab.baseFeeInr} (${matchedSlab.label}) — verify live portal challan before payment`,
    matchedSlab,
    slabs: matched.slabs,
    amendmentFeeNote: matched.amendmentFeeNote || NOT_SPECIFIED_TEXT,
    latePenaltyRule: matched.latePenaltyRule || authority.lateFeeRule || NOT_SPECIFIED_TEXT,
    renewalWindowStatus,
    windowDetail,
    financialYear: normalizedInput.financialYear,
    provenance: scheduleProv,
    duplicateFeeSchedulesDropped: dedup.duplicates,
  };
}

/**
 * Builds document checklist linked to triggered NOCs, service workflow, and official sources.
 */
export function buildDocumentChecklist(normalizedInput, nocPlan, datasets = {}) {
  const rawDocs = datasets.checklistItems || DOCUMENT_CHECKLIST_ITEMS;
  const dedup = detectAndDeduplicateRecords(rawDocs, (d) => d.docId);
  const triggeredNocIds = new Set((nocPlan?.triggeredNocs || []).map((n) => n.nocId));

  const items = dedup.uniqueRecords
    .filter((doc) => {
      const serviceMatch = !Array.isArray(doc.serviceTypes) || doc.serviceTypes.includes(normalizedInput.serviceId);
      if (!serviceMatch) return false;
      if (doc.linkedNocId && !triggeredNocIds.has(doc.linkedNocId)) return false;
      return true;
    })
    .map((doc) => ({
      docId: doc.docId,
      title: doc.title,
      plainHint: doc.plainHint,
      requirementLevel: doc.requirementLevel,
      linkedNocId: doc.linkedNocId,
      provenance: evaluateSourceProvenance(doc, normalizedInput.asOfDate),
    }));

  return {
    mandatory: items.filter((i) => i.requirementLevel === 'mandatory'),
    conditional: items.filter((i) => i.requirementLevel === 'conditional'),
    optional: items.filter((i) => i.requirementLevel === 'optional'),
    allItems: items,
    duplicateChecklistItemsDropped: dedup.duplicates,
  };
}

/**
 * Collects changed notices, conflicting rules, stale links, and missing-data alerts.
 */
export function collectAdvisories({ authority, service, feeEvaluation, authorityProv, normalizedInput, datasets = {} }) {
  const rawNotices = datasets.notices || POLICY_NOTICES_AND_CONFLICTS;
  const dedup = detectAndDeduplicateRecords(rawNotices, (n) => n.noticeId);
  const relevantNotices = dedup.uniqueRecords
    .filter(
      (n) =>
        n.jurisdictionId === normalizedInput.jurisdictionId &&
        (!n.financialYear || n.financialYear === normalizedInput.financialYear)
    )
    .map((n) => ({
      ...n,
      provenance: evaluateSourceProvenance(n, normalizedInput.asOfDate),
    }));

  const missingDataFlags = [];
  if (authorityProv.isUnavailable) {
    missingDataFlags.push('Selected Urban Local Body is unlisted; official fees, timelines, and portal URLs are not specified.');
  }
  if ((service?.unavailableInJurisdictions || []).includes(normalizedInput.jurisdictionId)) {
    missingDataFlags.push(
      service.unavailableReasonByJurisdiction?.[normalizedInput.jurisdictionId] ||
        `Service "${service.label}" is unavailable online in ${authority.city}.`
    );
  }
  if (feeEvaluation.feeStatus === 'not_specified') {
    missingDataFlags.push('Dated fee table for this exact category/year is not specified by the linked official source.');
  }
  if (authorityProv.isExpired) {
    missingDataFlags.push('Authority source record is expired or older than 180 days; confirm latest circular before filing.');
  }
  if (authorityProv.isStaleLink) {
    missingDataFlags.push(authority.sourceProvenance?.staleLinkReason || 'Linked portal sub-URL is flagged stale.');
  }

  return {
    changedNotices: relevantNotices.filter((n) => n.type === 'changed_notice'),
    conflictingRules: relevantNotices.filter((n) => n.type === 'conflicting_rule'),
    staleLinkNotices: relevantNotices.filter((n) => n.type === 'stale_link'),
    missingDataFlags,
    duplicateNoticesDropped: dedup.duplicates,
  };
}

/**
 * Main entry point: evaluates the complete official trade licence & NOC plan.
 */
export function buildTradeLicencePlan(rawInput = {}, datasets = {}) {
  const validation = validatePlannerInput(rawInput);
  const normalized = validation.normalized;

  const rawAuthorities = datasets.authorities || MUNICIPAL_AUTHORITIES;
  const authDedup = detectAndDeduplicateRecords(
    rawAuthorities,
    (a) => `${a.jurisdictionId}::${a.financialYear || 'all'}`
  );
  const authority =
    authDedup.uniqueRecords.find((a) => a.jurisdictionId === normalized.jurisdictionId) ||
    authDedup.uniqueRecords.find((a) => a.jurisdictionId === 'IN-UNLISTED-ULB') ||
    rawAuthorities[0];

  const services = datasets.services || TRADE_SERVICE_TYPES;
  const service = services.find((s) => s.serviceId === normalized.serviceId) || services[0];

  const categories = datasets.categories || TRADE_LICENCE_CATEGORIES;
  const category = categories.find((c) => c.categoryId === normalized.categoryId) || categories[0];

  const authorityProv = evaluateSourceProvenance(authority, normalized.asOfDate);
  const serviceUnavailable =
    authorityProv.isUnavailable ||
    (Array.isArray(service.unavailableInJurisdictions) &&
      service.unavailableInJurisdictions.includes(authority.jurisdictionId));

  const nocPlan = planNocDependencies(normalized, datasets);
  const feeEvaluation = evaluateDatedFeesAndWindow(normalized, authority, service, datasets);
  const checklist = buildDocumentChecklist(normalized, nocPlan, datasets);
  const advisories = collectAdvisories({
    authority,
    service,
    feeEvaluation,
    authorityProv,
    normalizedInput: normalized,
    datasets,
  });

  const cityScheduleLabel =
    category.cityScheduleMap?.[authority.jurisdictionId] || NOT_SPECIFIED_TEXT;

  return {
    sourceLayer: 'verified_official_catalog',
    validation,
    jurisdictionId: authority.jurisdictionId,
    financialYear: normalized.financialYear,
    asOfDate: normalized.asOfDate,
    authority,
    authorityProvenance: authorityProv,
    service: {
      ...service,
      isUnavailable: serviceUnavailable,
      unavailableReason: serviceUnavailable
        ? service.unavailableReasonByJurisdiction?.[authority.jurisdictionId] ||
          'Online workflow unavailable or unlisted for this municipality. Consult the local municipal ward office.'
        : null,
      provenance: evaluateSourceProvenance(service, normalized.asOfDate),
    },
    category: {
      ...category,
      cityScheduleLabel,
      provenance: evaluateSourceProvenance(category, normalized.asOfDate),
    },
    nocPlan,
    feeEvaluation,
    checklist,
    advisories,
    terminology: CONTEXTUAL_TERMINOLOGY,
    duplicateDiagnostics: {
      authorityDuplicates: authDedup.duplicates.length,
      nocDuplicates: nocPlan.duplicateNocRulesDropped.length,
      feeDuplicates: feeEvaluation.duplicateFeeSchedulesDropped.length,
      checklistDuplicates: checklist.duplicateChecklistItemsDropped.length,
      noticeDuplicates: advisories.duplicateNoticesDropped.length,
    },
    nonGuaranteeNotice: NON_GUARANTEE_STATEMENT,
    privacyNotice: PRIVACY_BY_DEFAULT_NOTICE,
  };
}

/**
 * Validates citizen-submitted correction/inaccuracy reports (privacy-by-default).
 */
export function validateCitizenReport(payload = {}, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return ['Report payload must be a JSON object.'];
  }
  if (!payload.jurisdictionId || typeof payload.jurisdictionId !== 'string' || !payload.jurisdictionId.trim()) {
    errors.push('Select the municipal jurisdiction affected by this report.');
  }
  if (!ALLOWED_REPORT_TYPES.includes(payload.reportType)) {
    errors.push('Select a valid report category.');
  }
  const summary = cleanPlannerText(payload.summary || '', 1200);
  if (summary.length < 15) {
    errors.push('Provide at least 15 characters describing the rule change, fee mismatch, or stale link.');
  }
  if (hasProhibitedSensitiveData(summary) || hasProhibitedSensitiveData(payload.targetSection || '')) {
    errors.push('Remove OTPs, passwords, Aadhaar, PAN, GSTIN, bank numbers, phone numbers, or email addresses before submitting.');
  }
  const hasUrl = typeof payload.officialSourceUrl === 'string' && payload.officialSourceUrl.trim().length > 0;
  if (hasUrl) {
    if (!isOfficialHttpsUrl(payload.officialSourceUrl)) {
      errors.push('Official source URL must use HTTPS on an official domain (.gov.in, .nic.in, or .org.in).');
    }
    if (!isValidIsoDate(payload.sourceDate)) {
      errors.push('Provide a valid YYYY-MM-DD circular/source date when attaching an official link.');
    } else if (isValidIsoDate(todayIso) && payload.sourceDate > todayIso) {
      errors.push('Official source date cannot be in the future.');
    }
  } else if (!payload.sourceUnavailableConfirmed) {
    errors.push('Attach an official .gov.in/.nic.in source URL and date, or confirm that no official URL is published yet.');
  }

  return errors;
}

/**
 * Creates an unverified citizen report separated from official records.
 */
export function createCitizenReport(payload, nowIso = new Date().toISOString()) {
  const errors = validateCitizenReport(payload, nowIso.slice(0, 10));
  if (errors.length > 0) {
    return { ok: false, errors };
  }
  const report = {
    reportId: `rpt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sourceLayer: 'unverified_citizen_report',
    jurisdictionId: cleanPlannerText(payload.jurisdictionId, 60),
    financialYear: parseFinancialYearBounds(payload.financialYear)?.financialYear || '2026-27',
    reportType: payload.reportType,
    targetSection: cleanPlannerText(payload.targetSection || 'general_rule', 120) || 'general_rule',
    summary: cleanPlannerText(payload.summary, 1200),
    officialSourceUrl: payload.officialSourceUrl ? payload.officialSourceUrl.trim() : null,
    sourceDate: isValidIsoDate(payload.sourceDate) ? payload.sourceDate : null,
    sourceUnavailableConfirmed: Boolean(payload.sourceUnavailableConfirmed),
    status: REPORT_STATUSES.PENDING_REVIEW,
    submittedAt: nowIso,
  };
  return { ok: true, report };
}

/**
 * Processes a human verification queue decision and records an immutable audit trail entry.
 */
export function reviewCitizenReport({
  reports = [],
  correctionHistory = INITIAL_AUDITABLE_CORRECTION_HISTORY,
  reportId,
  decision,
  reviewerId = 'human-reviewer',
  reviewerRole = 'moderator',
  reviewNote = '',
  nowIso = new Date().toISOString(),
}) {
  if (!['moderator', 'admin'].includes(reviewerRole)) {
    return { ok: false, error: 'Only an authorized human reviewer (moderator/admin) can verify or reject reports.' };
  }
  const allowedDecisions = [
    REPORT_STATUSES.APPROVED_FOR_CATALOG_UPDATE,
    REPORT_STATUSES.NEEDS_OFFICIAL_CITATION,
    REPORT_STATUSES.REJECTED,
  ];
  if (!allowedDecisions.includes(decision)) {
    return { ok: false, error: 'Invalid verification decision.' };
  }
  const idx = reports.findIndex((r) => r.reportId === reportId);
  if (idx === -1) {
    return { ok: false, error: 'Report not found in verification queue.' };
  }
  const existing = reports[idx];
  if (hasProhibitedSensitiveData(reviewNote)) {
    return { ok: false, error: 'Reviewer note cannot contain OTPs, passwords, or personal identity numbers.' };
  }
  const safeNote = cleanPlannerText(reviewNote, 400);

  const updatedReport = {
    ...existing,
    status: decision,
    reviewedBy: cleanPlannerText(reviewerId, 60) || 'human-reviewer',
    reviewedAt: nowIso,
    reviewNote: safeNote,
  };
  const nextReports = reports.map((r, i) => (i === idx ? updatedReport : r));

  const auditEntry = {
    auditId: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    reportId: existing.reportId,
    jurisdictionId: existing.jurisdictionId,
    financialYear: existing.financialYear,
    action: decision,
    previousStatus: existing.status,
    nextStatus: decision,
    reviewerRole,
    reviewerId: updatedReport.reviewedBy,
    reviewNote: safeNote || `Transitioned to ${decision}`,
    officialSourceUrl: existing.officialSourceUrl || null,
    timestamp: nowIso,
  };

  return {
    ok: true,
    report: updatedReport,
    reports: nextReports,
    auditEntry,
    correctionHistory: [auditEntry, ...correctionHistory],
  };
}

/**
 * Formats a printable evidence & request summary (zero PII, explicit provenance & caveats).
 */
export function formatPrintableSummaryText(plan, checkedDocIds = {}, establishmentLabel = '') {
  const safeLabel = redactSensitiveData(establishmentLabel || 'Unnamed Establishment (Local Draft)', 80);
  const completedCount = plan.checklist.allItems.filter((item) => checkedDocIds[item.docId]).length;
  const totalDocs = plan.checklist.allItems.length;

  const lines = [
    '====================================================================',
    'MUNICIPAL TRADE LICENCE & MULTI-DEPARTMENT NOC EVIDENCE SUMMARY',
    '====================================================================',
    `Jurisdiction       : ${plan.authority.authorityName} (${plan.authority.city}, ${plan.authority.state}) [${plan.jurisdictionId}]`,
    `Financial / Year   : FY ${plan.financialYear} (Planning As-Of: ${plan.asOfDate})`,
    `Workflow           : ${plan.service.label}`,
    `Trade Category     : ${plan.category.label}`,
    `City Schedule      : ${plan.category.cityScheduleLabel}`,
    `Establishment Ref  : ${safeLabel}`,
    `Source Status      : ${plan.authorityProvenance.status.toUpperCase()} (Verified: ${plan.authorityProvenance.verificationTimestamp || NOT_SPECIFIED_TEXT})`,
    `Official Source    : ${plan.authorityProvenance.sourceUrl || NOT_SPECIFIED_TEXT} (Ref: ${plan.authorityProvenance.circularRef})`,
    '',
    '--- MULTI-DEPARTMENT NOC DEPENDENCY CHAIN ---',
    ...plan.nocPlan.triggeredNocs.map(
      (noc) =>
        `${noc.stepOrder}. [${noc.dependencyStage.toUpperCase()}] ${noc.clearanceName} — ${noc.departmentName}\n` +
        `   Trigger: ${noc.triggerReason}\n` +
        `   Source : ${noc.provenance.sourceUrl || NOT_SPECIFIED_TEXT} (Verified: ${noc.provenance.verificationTimestamp || NOT_SPECIFIED_TEXT})`
    ),
    '',
    '--- DATED FEE & RENEWAL WINDOW ---',
    `Renewal Window     : ${plan.feeEvaluation.windowDetail}`,
    `Fee Assessment     : ${plan.feeEvaluation.displayAmount}`,
    `Late Penalty Rule  : ${plan.feeEvaluation.latePenaltyRule}`,
    `Fee Source         : ${plan.feeEvaluation.provenance.sourceUrl || NOT_SPECIFIED_TEXT} (Ref: ${plan.feeEvaluation.provenance.circularRef})`,
    '',
    `--- DOCUMENT CHECKLIST PROGRESS (${completedCount}/${totalDocs} READY) ---`,
    ...plan.checklist.allItems.map(
      (doc) => `[${checkedDocIds[doc.docId] ? 'X' : ' '}] (${doc.requirementLevel.toUpperCase()}) ${doc.title}`
    ),
    '',
    '--- ADVISORIES, CONFLICTS & MISSING DATA ---',
    ...(plan.advisories.missingDataFlags.length > 0
      ? plan.advisories.missingDataFlags.map((flag) => `* ${flag}`)
      : ['* No missing-data flags for the selected jurisdiction/year.']),
    ...plan.advisories.conflictingRules.map((c) => `* CONFLICT: ${c.title} — ${c.resolutionNote}`),
    ...plan.advisories.changedNotices.map((n) => `* CHANGED NOTICE: ${n.title} — ${n.currentRule}`),
    '',
    '--- LEGAL & PRIVACY DISCLAIMER ---',
    plan.nonGuaranteeNotice.summary,
    plan.nonGuaranteeNotice.legalCaveat,
    plan.privacyNotice,
  ];

  return lines.join('\n');
}

export { SUPPORTED_FINANCIAL_YEARS, INITIAL_AUDITABLE_CORRECTION_HISTORY };
