/**
 * @file engine.js
 * @description Pure deterministic logic for source freshness auditing, bill
 * comparison & Sec. 56(1) protest-deposit calculation, disconnection notice
 * & Sec. 56(2) limitation checks, DISCOM / CGRF / Ombudsman / Sec. 126 / 135
 * routing, deadline date calculation, jurisdiction comparison, evidence
 * filtering, redacted case-note drafting, and sanitized exports (#7283).
 */

import {
  DEADLINE_RULES,
  DISPUTE_TYPE_META,
  EVIDENCE_ITEMS,
  GUIDE_META,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  escapeCsvCell,
  redactCaseText,
  safeHttpsUrl,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  STALE_THRESHOLD_DAYS,
  isValidIsoDate,
  parseOptionalNonNegativeNumber,
  validateBillComparisonInput,
} from './schema.js';

const MS_PER_DAY = 86400000;

function toUtcMs(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function diffDaysIso(startIso, endIso) {
  if (!isValidIsoDate(startIso) || !isValidIsoDate(endIso)) return null;
  return Math.round((toUtcMs(endIso) - toUtcMs(startIso)) / MS_PER_DAY);
}

export function addDaysIso(startIso, days) {
  if (!isValidIsoDate(startIso) || typeof days !== 'number' || !Number.isFinite(days)) {
    return null;
  }
  const dt = new Date(toUtcMs(startIso) + Math.round(days) * MS_PER_DAY);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getSourceById(sourceId) {
  return OFFICIAL_SOURCES.find((src) => src.id === sourceId) || null;
}

export function getStateProfile(stateId) {
  return (
    STATE_PROFILES.find((s) => s.id === stateId) ||
    STATE_PROFILES.find((s) => s.id === 'other_state_fallback')
  );
}

/**
 * Evaluates a source record's freshness, URL safety, and status transparently.
 */
export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const safeRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  if (!source || typeof source !== 'object') {
    return {
      freshness: 'missing',
      badgeLabel: 'Missing source',
      ageDays: null,
      safeUrl: '',
      warning: 'Source record is missing. Do not rely on unsourced values.',
    };
  }

  const rawUrl = source.sourceUrl;
  const safeUrl = rawUrl ? safeHttpsUrl(rawUrl) : '';
  const blockedInsecureUrl = Boolean(rawUrl && !safeUrl);

  if (blockedInsecureUrl) {
    return {
      freshness: 'blocked_insecure_url',
      badgeLabel: 'Blocked non-HTTPS URL',
      ageDays: null,
      safeUrl: '',
      warning: 'External URL blocked because it is not a valid HTTPS address without credentials.',
    };
  }

  if (source.dataStatus === 'superseded') {
    return {
      freshness: 'superseded',
      badgeLabel: 'Superseded',
      ageDays: source.lastVerifiedDate ? diffDaysIso(source.lastVerifiedDate, safeRefDate) : null,
      safeUrl,
      warning: 'Replaced by a newer rule or amendment. Kept only for audit comparison.',
    };
  }

  if (source.dataStatus === 'conflicting') {
    return {
      freshness: 'conflicting',
      badgeLabel: 'Conflicting sources',
      ageDays: source.lastVerifiedDate ? diffDaysIso(source.lastVerifiedDate, safeRefDate) : null,
      safeUrl,
      warning: 'Regulatory provisions differ across sources. Both values are shown transparently.',
    };
  }

  if (source.dataStatus === 'unavailable') {
    return {
      freshness: 'unavailable',
      badgeLabel: 'Unavailable',
      ageDays: null,
      safeUrl: '',
      warning: 'No verified official schedule/document is currently available. Do not invent values.',
    };
  }

  if (source.dataStatus === 'missing') {
    return {
      freshness: 'missing',
      badgeLabel: 'Missing profile',
      ageDays: null,
      safeUrl: '',
      warning: 'State/UT-specific data is missing; national statutory baseline applies.',
    };
  }

  if (source.dataStatus === 'expired') {
    return {
      freshness: 'expired',
      badgeLabel: 'Expired',
      ageDays: source.lastVerifiedDate ? diffDaysIso(source.lastVerifiedDate, safeRefDate) : null,
      safeUrl,
      warning: 'Verification expired. Confirm directly on the official regulator portal.',
    };
  }

  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return {
      freshness: 'missing_date',
      badgeLabel: 'Verification date missing',
      ageDays: null,
      safeUrl,
      warning: 'Last-verified date is missing or invalid; treat as unverified.',
    };
  }

  const ageDays = diffDaysIso(source.lastVerifiedDate, safeRefDate);
  if (ageDays < 0) {
    return {
      freshness: 'future_date',
      badgeLabel: 'Future date anomaly',
      ageDays,
      safeUrl,
      warning: `Verification date (${source.lastVerifiedDate}) is after reference date (${safeRefDate}). Check date metadata.`,
    };
  }

  if (source.dataStatus === 'stale' || ageDays > STALE_THRESHOLD_DAYS) {
    return {
      freshness: 'stale',
      badgeLabel: `Stale (${ageDays}d old)`,
      ageDays,
      safeUrl,
      warning: `Last verified ${ageDays} days ago (exceeds ${STALE_THRESHOLD_DAYS}-day review window). Re-check official portal.`,
    };
  }

  if (source.dataStatus === 'partial') {
    return {
      freshness: 'partial',
      badgeLabel: 'Partial profile',
      ageDays,
      safeUrl,
      warning: 'Official portal verified; some State-specific fees or deadlines remain unverified.',
    };
  }

  return {
    freshness: 'fresh',
    badgeLabel: `Verified (${source.lastVerifiedDate})`,
    ageDays,
    safeUrl,
    warning: '',
  };
}

/**
 * Pure Bill Comparison & Statutory Safeguard Analyzer.
 * Never fabricates missing bills, averages, or rupee amounts.
 */
export function analyzeBillComparison(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const safeRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const validation = validateBillComparisonInput(input);
  if (!validation.valid) {
    return {
      status: 'validation_error',
      errors: validation.errors,
      findings: [],
      dataGaps: [],
      protestDeposit: null,
      disconnectionCheck: null,
      arrearLimitationCheck: null,
    };
  }

  const currentAmount = parseOptionalNonNegativeNumber(input.currentBillAmount).value;
  const currentUnits = parseOptionalNonNegativeNumber(input.currentUnitsKwh).value;
  const cycleDays = parseOptionalNonNegativeNumber(input.billingCycleDays).value;
  const readingType = input.readingType || 'actual';
  const arrearContinuity = input.arrearContinuity || 'not_applicable';

  const rawAmounts = Array.isArray(input.previousMonthlyAmounts) ? input.previousMonthlyAmounts.slice(0, 6) : [];
  const rawUnits = Array.isArray(input.previousMonthlyUnits) ? input.previousMonthlyUnits.slice(0, 6) : [];

  const validAmounts = rawAmounts
    .map((v) => parseOptionalNonNegativeNumber(v).value)
    .filter((v) => v !== null);

  const validUnits = rawUnits
    .map((v) => parseOptionalNonNegativeNumber(v).value)
    .filter((v) => v !== null);

  const hasAnyCoreInput =
    currentAmount !== null ||
    currentUnits !== null ||
    validAmounts.length > 0 ||
    validUnits.length > 0 ||
    Boolean(input.noticeReceivedDate) ||
    Boolean(input.arrearFirstDueDate);

  if (!hasAnyCoreInput) {
    return {
      status: 'empty',
      errors: {},
      findings: [],
      dataGaps: [],
      protestDeposit: null,
      disconnectionCheck: null,
      arrearLimitationCheck: null,
    };
  }

  const findings = [];
  const dataGaps = [];

  // Average amounts & spike check
  const avgAmountPaid =
    validAmounts.length > 0
      ? Number((validAmounts.reduce((sum, n) => sum + n, 0) / validAmounts.length).toFixed(2))
      : null;

  const avgUnits =
    validUnits.length > 0
      ? Number((validUnits.reduce((sum, n) => sum + n, 0) / validUnits.length).toFixed(2))
      : null;

  let amountDeltaPercent = null;
  let unitsDeltaPercent = null;
  let normalizedMonthlyAmount = null;
  let effectiveRatePerUnit = null;

  if (currentAmount !== null && currentUnits !== null) {
    if (currentUnits > 0) {
      effectiveRatePerUnit = Number((currentAmount / currentUnits).toFixed(2));
    } else if (currentAmount > 0) {
      findings.push({
        id: 'zero-units-positive-bill',
        severity: 'warning',
        title: 'Positive bill with zero kWh units',
        detail:
          'Check whether fixed charges, minimum charges, unmetered arrears, or a stuck/defective meter explain the charge.',
        sourceId: 'src-roc-rules-2020',
      });
    }
  }

  if (currentAmount !== null && cycleDays !== null && cycleDays !== 30) {
    normalizedMonthlyAmount = Number(((currentAmount / cycleDays) * 30).toFixed(2));
    findings.push({
      id: 'non-30-day-cycle',
      severity: 'info',
      title: `Non-standard billing cycle (${cycleDays} days)`,
      detail: `Prorated 30-day equivalent is approximately ₹${normalizedMonthlyAmount.toFixed(2)}. Compare like-for-like cycle days before concluding it is an abnormal spike.`,
      sourceId: 'src-roc-rules-2020',
    });
  }

  const amountForComparison = normalizedMonthlyAmount ?? currentAmount;

  if (validAmounts.length === 0) {
    dataGaps.push('No prior monthly paid bill amounts entered — baseline average and Sec. 56(1) protest-deposit cap cannot be calculated.');
  } else if (validAmounts.length < 6) {
    dataGaps.push(
      `Only ${validAmounts.length} of 6 preceding monthly amounts entered. Statutory Sec. 56(1) uses the average charge paid during the preceding 6 months; enter all 6 months for an exact cap.`
    );
  }

  if (amountForComparison !== null && avgAmountPaid !== null) {
    if (avgAmountPaid === 0) {
      dataGaps.push('Preceding average bill paid is ₹0 — percentage spike cannot be computed (division by zero avoided).');
    } else {
      amountDeltaPercent = Number((((amountForComparison - avgAmountPaid) / avgAmountPaid) * 100).toFixed(1));
      if (amountDeltaPercent >= 50) {
        findings.push({
          id: 'high-bill-spike',
          severity: 'warning',
          title: `Significant bill spike (+${amountDeltaPercent}% vs. entered average)`,
          detail:
            'Strong basis to request a meter test and check-meter installation within 5 days under Rule 5(7) (2024 Amendment Rules) if consumption did not change.',
          sourceId: 'src-roc-amend-2024',
        });
      } else if (amountDeltaPercent >= 20) {
        findings.push({
          id: 'moderate-bill-increase',
          severity: 'info',
          title: `Moderate bill increase (+${amountDeltaPercent}% vs. entered average)`,
          detail: 'Verify seasonal appliance load, tariff revisions, fuel surcharges, and cycle length before escalating.',
          sourceId: 'src-roc-rules-2020',
        });
      }
    }
  }

  if (currentUnits !== null && avgUnits !== null && avgUnits > 0) {
    unitsDeltaPercent = Number((((currentUnits - avgUnits) / avgUnits) * 100).toFixed(1));
    if (amountDeltaPercent !== null && Math.abs(amountDeltaPercent - unitsDeltaPercent) >= 35) {
      findings.push({
        id: 'tariff-or-arrear-mismatch',
        severity: 'warning',
        title: 'Bill amount changed differently from kWh consumption',
        detail: `Amount changed ${amountDeltaPercent >= 0 ? '+' : ''}${amountDeltaPercent}% while kWh changed ${unitsDeltaPercent >= 0 ? '+' : ''}${unitsDeltaPercent}%. Inspect slab jumps, fixed charges, taxes, or added prior arrears.`,
        sourceId: 'src-roc-rules-2020',
      });
    }
  }

  if (readingType !== 'actual') {
    findings.push({
      id: 'non-actual-reading',
      severity: 'warning',
      title: 'Non-actual reading type flagged on bill',
      detail:
        'Because this bill is marked estimated/provisional/door-locked/average/missing, attach a dated meter photograph to seek revision based on actual reading.',
      sourceId: 'src-roc-rules-2020',
    });
  }

  // Electricity Act Sec. 56(1) Proviso — Deposit Under Protest Cap
  let protestDeposit = null;
  if (currentAmount !== null && validAmounts.length === 6 && avgAmountPaid !== null) {
    const cap = Number(Math.min(currentAmount, avgAmountPaid).toFixed(2));
    const basis =
      currentAmount <= avgAmountPaid
        ? 'sum_claimed_is_lower'
        : 'six_month_average_is_lower';
    protestDeposit = {
      exactStatutoryCap: cap,
      sumClaimed: currentAmount,
      sixMonthAveragePaid: avgAmountPaid,
      basis,
      completeSixMonths: true,
      explanation:
        basis === 'six_month_average_is_lower'
          ? `Sec. 56(1) proviso cap = ₹${cap.toFixed(2)} (preceding 6-month average paid is lower than the ₹${currentAmount.toFixed(2)} bill claimed).`
          : `Sec. 56(1) proviso cap = ₹${cap.toFixed(2)} (the ₹${currentAmount.toFixed(2)} sum claimed is lower than or equal to the 6-month average paid).`,
      sourceId: 'src-ea2003-sec56',
    };
  } else if (currentAmount !== null && validAmounts.length > 0 && validAmounts.length < 6 && avgAmountPaid !== null) {
    const provisionalLower = Number(Math.min(currentAmount, avgAmountPaid).toFixed(2));
    protestDeposit = {
      exactStatutoryCap: null,
      provisionalEstimate: provisionalLower,
      sumClaimed: currentAmount,
      enteredMonthsCount: validAmounts.length,
      enteredAveragePaid: avgAmountPaid,
      basis: 'incomplete_history',
      completeSixMonths: false,
      explanation: `Cannot confirm exact statutory cap because only ${validAmounts.length} of 6 preceding months were entered. Provisional comparison uses ₹${avgAmountPaid.toFixed(2)} (${validAmounts.length}-month average) — enter all 6 paid months for the statutory Sec. 56(1) figure.`,
      sourceId: 'src-ea2003-sec56',
    };
  }

  // Disconnection Notice Check (Sec. 56(1))
  let disconnectionCheck = null;
  if (input.noticeReceivedDate && isValidIsoDate(input.noticeReceivedDate)) {
    const earliestCutOffDate = addDaysIso(input.noticeReceivedDate, 15);
    let daysGiven;
    let noticeSufficient;

    if (input.proposedDisconnectionDate && isValidIsoDate(input.proposedDisconnectionDate)) {
      daysGiven = diffDaysIso(input.noticeReceivedDate, input.proposedDisconnectionDate);
      noticeSufficient = daysGiven >= 15;
    } else {
      daysGiven = diffDaysIso(input.noticeReceivedDate, safeRefDate);
      noticeSufficient = null;
    }

    disconnectionCheck = {
      noticeReceivedDate: input.noticeReceivedDate,
      proposedDisconnectionDate: input.proposedDisconnectionDate || null,
      earliestPermissibleDate: earliestCutOffDate,
      daysGap: daysGiven,
      noticeSufficient,
      sourceId: 'src-ea2003-sec56',
      summary:
        noticeSufficient === false
          ? `Notice gap is ${daysGiven} day(s) — less than the minimum 15 clear days required under Electricity Act, 2003 Sec. 56(1).`
          : noticeSufficient === true
            ? `Notice gap is ${daysGiven} day(s), meeting the 15 clear days minimum (check protest-deposit & limitation safeguards separately).`
            : `Under Sec. 56(1), 15 clear days from ${input.noticeReceivedDate} ends on ${earliestCutOffDate}. Enter the proposed cut-off date to test sufficiency.`,
    };
  }

  // 2-Year Recovery Limitation Check (Sec. 56(2))
  let arrearLimitationCheck = null;
  if (input.arrearFirstDueDate && isValidIsoDate(input.arrearFirstDueDate)) {
    const ageDays = diffDaysIso(input.arrearFirstDueDate, safeRefDate);
    const overTwoYears = ageDays > 730;
    let assessment = 'within_two_years';
    let summary = `Arrear age is ${ageDays} day(s) from ${input.arrearFirstDueDate} (within 2 years; confirm exact calendar dates with DISCOM/CGRF).`;

    if (overTwoYears && arrearContinuity === 'not_continuously_shown') {
      assessment = 'potentially_barred';
      summary = `Arrear is ${ageDays} day(s) old (>2 years) and marked NOT continuously shown as recoverable arrears. Sec. 56(2) bars recovery in such cases — raise this objection in writing and verify with legal aid/CGRF.`;
    } else if (overTwoYears && arrearContinuity === 'continuously_shown') {
      assessment = 'continuity_exception_possible';
      summary = `Arrear is ${ageDays} day(s) old (>2 years) but marked continuously shown on bills. Sec. 56(2) allows recovery if continuously shown as recoverable arrears of charges for electricity supplied.`;
    } else if (overTwoYears) {
      assessment = 'needs_bill_history_verification';
      summary = `Arrear is ${ageDays} day(s) old (>2 years), but continuity across bills is unknown. Check every intermediate bill before asserting a Sec. 56(2) bar.`;
    }

    arrearLimitationCheck = {
      arrearFirstDueDate: input.arrearFirstDueDate,
      ageDays,
      arrearContinuity,
      assessment,
      summary,
      sourceId: 'src-ea2003-sec56',
    };
  }

  return {
    status: 'analyzed',
    errors: {},
    currentAmount,
    currentUnits,
    cycleDays,
    readingType,
    monthsProvided: validAmounts.length,
    unitsMonthsProvided: validUnits.length,
    avgAmountPaid,
    avgUnits,
    amountDeltaPercent,
    unitsDeltaPercent,
    normalizedMonthlyAmount,
    effectiveRatePerUnit,
    findings,
    dataGaps,
    protestDeposit,
    disconnectionCheck,
    arrearLimitationCheck,
  };
}

/**
 * Computes transparent sourced deadlines for a given jurisdiction, dispute type,
 * and optional trigger date.
 */
export function calculateDeadlines({
  stateId,
  disputeType,
  triggerDate = null,
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const profile = getStateProfile(stateId);
  const safeTrigger = triggerDate && isValidIsoDate(triggerDate) ? triggerDate : null;
  const track = DISPUTE_TYPE_META[disputeType]?.statutoryTrack || 'consumer_cgrf';

  if (track === 'sec126_appellate') {
    const src = getSourceById('src-ea2003-sec126-127');
    return [
      {
        id: 'dl-sec126-objection',
        label: 'Objections to provisional assessment & appeal under Sec. 127',
        durationText: 'Verify exact filing days printed on your assessment order',
        dueDate: null,
        clauseRef: 'Electricity Act, 2003 Sec. 126 & Sec. 127(2) (50% pre-deposit)',
        source: src,
        freshness: evaluateSourceFreshness(src, referenceDate),
        conflictNote: 'Not maintainable before CGRF or Consumer Commissions (UPPCL v. Anis Ahmad).',
      },
    ];
  }

  if (track === 'sec135_special_court') {
    const src = getSourceById('src-ea2003-sec135');
    return [
      {
        id: 'dl-sec135-court',
        label: 'Special Court summons / compounding timeline',
        durationText: 'Follow exact court summons / notice date (not CGRF track)',
        dueDate: null,
        clauseRef: 'Electricity Act, 2003 Sec. 135, 152, 153 & 154(5)',
        source: src,
        freshness: evaluateSourceFreshness(src, referenceDate),
        conflictNote: 'Special Court has exclusive jurisdiction — consult qualified legal aid/counsel immediately.',
      },
    ];
  }

  const applicable = DEADLINE_RULES.filter((rule) => rule.appliesTo.includes(disputeType));
  const results = applicable.map((rule) => {
    const src = getSourceById(rule.sourceId);
    const freshness = evaluateSourceFreshness(src, referenceDate);
    let conflictNote = '';

    if (rule.id === 'dl-meter-test-central' && profile.meterTestingDays && profile.meterTestingDays < rule.days) {
      conflictNote = `${profile.name} profile lists a tighter ${profile.meterTestingDays}-day State window alongside the ${rule.days}-day Central ceiling.`;
    }
    if (rule.id === 'dl-cgrf-central-max' && profile.cgrfConflictWithCentral && profile.cgrfDaysMax) {
      conflictNote = `Conflict flagged: ${profile.name} legacy regulation lists up to ${profile.cgrfDaysMax} days vs. Central Rules 2020 Rule 15(2) 45-day ceiling.`;
    }

    return {
      id: rule.id,
      label: rule.label,
      durationText: rule.hours ? `Max ${rule.hours} ${rule.unit}` : `${rule.days} ${rule.unit}`,
      triggerLabel: rule.triggerLabel,
      dueDate: safeTrigger && rule.days ? addDaysIso(safeTrigger, rule.days) : null,
      clauseRef: rule.clauseRef,
      notes: rule.notes,
      source: src,
      freshness,
      conflictNote,
    };
  });

  // Add verified State Ombudsman appeal window where confirmed
  if (disputeType === 'grievance_escalation') {
    const ombSource = getSourceById(profile.sourceIds[1] || profile.sourceIds[0]);
    results.push({
      id: 'dl-state-ombudsman-appeal',
      label: `Electricity Ombudsman appeal window (${profile.name})`,
      durationText: profile.ombudsmanAppealDays
        ? `${profile.ombudsmanAppealDays} calendar days`
        : 'Not verified — confirm directly on State SERC portal',
      triggerLabel: 'Receipt/order date of CGRF decision (or expiry of CGRF period)',
      dueDate:
        safeTrigger && profile.ombudsmanAppealDays
          ? addDaysIso(safeTrigger, profile.ombudsmanAppealDays)
          : null,
      clauseRef: `${profile.regulator} Ombudsman Regulations`,
      notes: profile.ombudsmanAppealDays
        ? 'Check whether any pre-deposit or format requirements apply in your State.'
        : 'Do not guess 30 or 60 days — check the official order/regulation for your State.',
      source: ombSource,
      freshness: evaluateSourceFreshness(ombSource, referenceDate),
      conflictNote: '',
    });
  }

  return results;
}

/**
 * Resolves primary authority, DISCOM portal, statutory track, safeguards,
 * evidence checklist, and freshness warnings for the active case.
 */
export function resolveDisputeCaseRoute({
  stateId = 'maharashtra',
  discomId = '',
  disputeType = 'abnormal_bill',
  meterType = 'postpaid_electronic',
  consumerCategory = 'domestic',
  triggerDate = null,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const safeRefDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const profile = getStateProfile(stateId);
  const disputeMeta = DISPUTE_TYPE_META[disputeType] || DISPUTE_TYPE_META.abnormal_bill;
  const discom =
    profile.discoms.find((d) => d.id === discomId) ||
    profile.discoms[0];

  const stateSources = profile.sourceIds
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((source) => ({
      ...source,
      freshness: evaluateSourceFreshness(source, safeRefDate),
    }));

  const discomSource = getSourceById(discom?.portalSourceId) || stateSources[0] || null;
  const discomFreshness = evaluateSourceFreshness(discomSource, safeRefDate);

  const staleWarnings = stateSources
    .filter((s) => ['stale', 'expired', 'missing', 'unavailable', 'conflicting'].includes(s.freshness.freshness))
    .map((s) => `${s.title}: ${s.freshness.warning}`);

  if (profile.id === 'other_state_fallback') {
    staleWarnings.push('Using national statutory baseline only because this State/UT is not yet profiled.');
  }

  const alerts = [];
  if (disputeMeta.statutoryTrack === 'sec126_appellate') {
    alerts.push({
      id: 'track-sec126',
      severity: 'critical',
      title: 'CGRF / Consumer Commission Not Maintainable (Sec. 126/127)',
      detail:
        'File written objections before the Assessing Officer. Appeals against final assessment orders go to the Appellate Authority under Sec. 127 (50% pre-deposit required). See Supreme Court ruling in UPPCL v. Anis Ahmad.',
      sourceId: 'src-ea2003-sec126-127',
    });
  } else if (disputeMeta.statutoryTrack === 'sec135_special_court') {
    alerts.push({
      id: 'track-sec135',
      severity: 'critical',
      title: 'Special Court Jurisdiction Only (Sec. 135 Theft Allegation)',
      detail:
        'Theft or meter-tampering proceedings cannot be decided by CGRF or Consumer Commissions. Preserve sealing/panchnama records and consult qualified legal aid or counsel promptly.',
      sourceId: 'src-ea2003-sec135',
    });
  }

  if (meterType === 'prepaid_smart' && disputeType === 'disconnection_notice') {
    alerts.push({
      id: 'prepaid-rule9-3',
      severity: 'warning',
      title: 'Prepaid Meter Zero-Balance Shut-Off (Rule 9(3))',
      detail:
        'Under Electricity (Rights of Consumers) Rules, 2020 Rule 9(3), automated shut-off on exhaustion of prepaid balance is not treated as formal disconnection under Sec. 56(1); supply resumes upon recharge.',
      sourceId: 'src-roc-rules-2020',
    });
  }

  if (profile.cgrfConflictWithCentral && disputeMeta.statutoryTrack === 'consumer_cgrf') {
    alerts.push({
      id: 'cgrf-window-conflict',
      severity: 'warning',
      title: 'Regulatory Conflict Flagged: CGRF Disposal Window',
      detail: `${profile.name} regulations list up to ${profile.cgrfDaysMax} days, while Central Rules 2020 Rule 15(2) specifies 30 days normal / 45 days maximum. Track the stricter 45-day milestone and verify current State amendments.`,
      sourceId: 'src-edge-conflicting-cgrf',
    });
  }

  if (consumerCategory === 'industrial_lt_ht' || consumerCategory === 'commercial_lt') {
    alerts.push({
      id: 'category-fee-check',
      severity: 'info',
      title: 'Verify Category-Specific Tariff & Testing Fees',
      detail: 'Commercial and HT/LT industrial testing fees, demand charges, and Ombudsman rules often differ from domestic connections. Confirm exact fee schedules on your DISCOM/SERC portal.',
      sourceId: discomSource?.id || 'src-roc-rules-2020',
    });
  }

  const evidenceChecklist = EVIDENCE_ITEMS.filter((item) => item.appliesTo.includes(disputeMeta.id)).map((item) => {
    const source = getSourceById(item.sourceId);
    return {
      ...item,
      source,
      freshness: evaluateSourceFreshness(source, safeRefDate),
    };
  });

  const deadlines = calculateDeadlines({
    stateId: profile.id,
    disputeType: disputeMeta.id,
    triggerDate,
    referenceDate: safeRefDate,
  });

  const escalationSteps =
    disputeMeta.statutoryTrack === 'sec126_appellate'
      ? [
          { step: 1, title: 'Assessing Officer (Sec. 126)', desc: 'Submit written objections to the provisional assessment order and attend the personal hearing.', ref: 'Sec. 126(3)' },
          { step: 2, title: 'Appellate Authority (Sec. 127)', desc: 'Appeal final assessment order with statutory 50% pre-deposit of assessed amount.', ref: 'Sec. 127(1)–(2)' },
          { step: 3, title: 'Judicial Remedy (if needed)', desc: 'Consult qualified legal counsel regarding writ or statutory review; CGRF lacks jurisdiction.', ref: 'UPPCL v. Anis Ahmad' },
        ]
      : disputeMeta.statutoryTrack === 'sec135_special_court'
        ? [
            { step: 1, title: 'Preserve Sealing & Inspection Record', desc: 'Collect copy of panchnama, meter packing memo, seal numbers, and notice.', ref: 'Supply Code / Sec. 135' },
            { step: 2, title: 'Evaluate Compounding Option (Sec. 152)', desc: 'Where applicable for eligible offences, compounding may be explored with legal advice.', ref: 'Sec. 152' },
            { step: 3, title: 'Special Court Representation (Sec. 153/154)', desc: 'Criminal trial & final civil liability determination occur before the Special Court.', ref: 'Sec. 153 & 154(5)' },
          ]
        : [
            { step: 1, title: `DISCOM Customer Care / Nodal Officer (${discom.name})`, desc: 'Submit written complaint with bill copies, meter photo, and check-meter request; keep acknowledgement receipt privately.', ref: 'Rule 5 & Rule 6' },
            { step: 2, title: `Consumer Grievance Redressal Forum (CGRF — ${profile.name})`, desc: 'Escalate if DISCOM fails to resolve or test within prescribed timelines.', ref: 'Sec. 42(5) & Rule 15(2)' },
            { step: 3, title: `Electricity Ombudsman (${profile.regulator})`, desc: 'File representation if aggrieved by CGRF order or if CGRF exceeds its statutory disposal window.', ref: 'Sec. 42(6)' },
          ];

  return {
    ruleVersion: GUIDE_META.ruleVersion,
    referenceDate: safeRefDate,
    profile,
    discom,
    discomSource,
    discomFreshness,
    disputeMeta,
    meterType,
    consumerCategory,
    statutoryTrack: disputeMeta.statutoryTrack,
    stateSources,
    staleWarnings,
    alerts,
    evidenceChecklist,
    deadlines,
    escalationSteps,
  };
}

/**
 * Compares two jurisdictions side-by-side without filling gaps from the other State.
 */
export function compareJurisdictions(leftStateId, rightStateId) {
  const left = getStateProfile(leftStateId);
  const right = getStateProfile(rightStateId);

  const fmtDays = (val) => (val === null || val === undefined ? 'Not verified (check SERC)' : `${val} days`);

  return {
    left,
    right,
    rows: [
      { label: 'Regulator', left: left.regulator, right: right.regulator },
      { label: 'Profile Status', left: left.dataStatus, right: right.dataStatus },
      { label: 'State Meter-Test Window', left: fmtDays(left.meterTestingDays), right: fmtDays(right.meterTestingDays) },
      { label: 'Defective Meter Replacement', left: fmtDays(left.defectiveReplaceDays), right: fmtDays(right.defectiveReplaceDays) },
      { label: 'Burnt Meter Replacement', left: fmtDays(left.burntMeterDays), right: fmtDays(right.burntMeterDays) },
      { label: 'CGRF Disposal Max', left: fmtDays(left.cgrfDaysMax), right: fmtDays(right.cgrfDaysMax) },
      { label: 'Conflict vs. Central 45d Ceiling?', left: left.cgrfConflictWithCentral ? 'Yes (60d vs 45d)' : 'No / Unverified', right: right.cgrfConflictWithCentral ? 'Yes (60d vs 45d)' : 'No / Unverified' },
      { label: 'Ombudsman Appeal Window', left: fmtDays(left.ombudsmanAppealDays), right: fmtDays(right.ombudsmanAppealDays) },
      { label: 'Security Deposit Rule', left: left.securityDepositMultiplierNote, right: right.securityDepositMultiplierNote },
    ],
  };
}

/**
 * Generates a redacted plain-text preparation note for the citizen to copy
 * and submit through an official portal themselves. Never submits externally.
 */
export function buildPreparationNote({
  route,
  analysis,
  checkedChecklistIds = [],
  userSummary = '',
}) {
  const safeUserSummary = redactCaseText(userSummary, { max: 500, multiline: true });
  const checkedItems = route.evidenceChecklist.filter((item) => checkedChecklistIds.includes(item.id));
  const pendingItems = route.evidenceChecklist.filter((item) => !checkedChecklistIds.includes(item.id));

  const lines = [
    'ELECTRICITY DISPUTE PREPARATION NOTE (DRAFT — DO NOT SHARE SECRETS)',
    'Independent civic preparation note — NOT an official government filing.',
    `Jurisdiction: ${route.profile.name} | Regulator: ${route.profile.regulator}`,
    `DISCOM: ${route.discom.name}`,
    `Dispute Type: ${route.disputeMeta.label}`,
    `Statutory Track: ${route.statutoryTrack}`,
    `Rule Snapshot: ${route.ruleVersion} | Reference Date: ${route.referenceDate}`,
    '',
  ];

  if (safeUserSummary) {
    lines.push('ISSUE SUMMARY (REDACTED):', safeUserSummary, '');
  }

  if (analysis && analysis.status === 'analyzed') {
    lines.push('BILL COMPARISON SUMMARY:');
    if (analysis.currentAmount !== null) lines.push(`- Disputed bill amount: ₹${analysis.currentAmount.toFixed(2)}`);
    if (analysis.avgAmountPaid !== null) lines.push(`- Average of ${analysis.monthsProvided} entered prior month(s): ₹${analysis.avgAmountPaid.toFixed(2)}`);
    if (analysis.amountDeltaPercent !== null) lines.push(`- Change vs average: ${analysis.amountDeltaPercent >= 0 ? '+' : ''}${analysis.amountDeltaPercent}%`);
    if (analysis.protestDeposit?.completeSixMonths) {
      lines.push(`- Sec. 56(1) proviso cap (under protest): ₹${analysis.protestDeposit.exactStatutoryCap.toFixed(2)}`);
    } else if (analysis.protestDeposit) {
      lines.push(`- Sec. 56(1) proviso: Incomplete history (${analysis.monthsProvided}/6 months entered) — verify all 6 months.`);
    }
    if (analysis.disconnectionCheck) {
      lines.push(`- Disconnection notice check: ${analysis.disconnectionCheck.summary}`);
    }
    if (analysis.arrearLimitationCheck) {
      lines.push(`- Sec. 56(2) limitation check: ${analysis.arrearLimitationCheck.summary}`);
    }
    lines.push('');
  }

  lines.push(`EVIDENCE CHECKLIST (${checkedItems.length}/${route.evidenceChecklist.length} READY):`);
  checkedItems.forEach((item) => lines.push(`[x] ${item.label}`));
  pendingItems.forEach((item) => lines.push(`[ ] ${item.label}`));
  lines.push('');

  lines.push('NEXT SOURCED DEADLINES:');
  route.deadlines.forEach((dl) => {
    const duePart = dl.dueDate ? ` -> Target: ${dl.dueDate}` : '';
    lines.push(`- ${dl.label}: ${dl.durationText}${duePart} (${dl.clauseRef})`);
  });
  lines.push('');

  lines.push('OFFICIAL SOURCES:');
  route.stateSources.forEach((src) => {
    const urlText = safeShareableHttpsUrl(src.sourceUrl) || '[URL unavailable]';
    lines.push(`- ${src.title}: ${urlText}`);
  });

  lines.push('', 'REMINDER: Add your consumer/CA number and acknowledgement IDs ONLY on the official DISCOM/CGRF/Ombudsman portal.');
  return lines.join('\n');
}

/**
 * Exports local follow-up logs as formula-injection-safe CSV.
 */
export function exportCaseLogsCsv(logs = []) {
  const header = [
    'ID',
    'Short Label',
    'State',
    'DISCOM',
    'Dispute Type',
    'Stage',
    'Trigger Date',
    'Next Review Date',
    'Notes (Redacted)',
    'Updated At',
  ].map(escapeCsvCell).join(',');

  const rows = logs.map((entry) =>
    [
      entry.id,
      redactCaseText(entry.shortLabel, { max: 100, multiline: false }),
      entry.stateId,
      entry.discomId,
      entry.disputeType,
      entry.stage,
      entry.triggerDate,
      entry.nextDeadlineDate || '',
      redactCaseText(entry.notes || '', { max: 600, multiline: false }),
      entry.updatedAt || '',
    ].map(escapeCsvCell).join(',')
  );

  return [header, ...rows].join('\n');
}

/**
 * Exports local follow-up logs as sanitized JSON string.
 */
export function exportCaseLogsJson(logs = []) {
  const sanitized = logs.map((entry) => ({
    id: entry.id,
    shortLabel: redactCaseText(entry.shortLabel, { max: 100, multiline: false }),
    stateId: entry.stateId,
    discomId: entry.discomId,
    disputeType: entry.disputeType,
    stage: entry.stage,
    triggerDate: entry.triggerDate,
    nextDeadlineDate: entry.nextDeadlineDate || '',
    notes: redactCaseText(entry.notes || '', { max: 600, multiline: true }),
    dataKind: 'local_case_note',
    updatedAt: entry.updatedAt || '',
  }));
  return JSON.stringify(
    {
      schemaVersion: GUIDE_META.ruleVersion,
      exportedAt: new Date().toISOString().slice(0, 10),
      disclaimer: 'Local redacted case notes only — not an official government filing.',
      records: sanitized,
    },
    null,
    2
  );
}

/**
 * Builds a sanitized gap/correction report draft for maintainers/contributors.
 */
export function buildCorrectionDraft({ issueType, stateId, summary, officialReferenceUrl = '' }) {
  const safeUrl = officialReferenceUrl ? safeShareableHttpsUrl(officialReferenceUrl) : '';
  const profile = getStateProfile(stateId);
  return {
    issueNumber: GUIDE_META.issueNumber,
    issueType,
    jurisdiction: profile.name,
    summary: redactCaseText(summary, { max: 500, multiline: true }),
    officialReferenceUrl: safeUrl,
    ruleVersion: GUIDE_META.ruleVersion,
    note: 'Sanitized draft created locally. Submit via GitHub issue after removing any personal information.',
  };
}
