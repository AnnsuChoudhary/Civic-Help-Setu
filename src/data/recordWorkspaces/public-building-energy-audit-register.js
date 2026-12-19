// Public-building energy-audit disclosure and retrofit-commitment progress register (#3199).
// Domain checks are pure functions of the records so they can be read and tested independently.
// Converts compatible energy units via exact Watt-hours, tracks baseline revisions,
// separates proposed recommendations from approved retrofit actions, refuses to calculate
// savings when baselines, measurement methods, or meter periods are incomplete, and builds
// an annual public progress summary with source links.
import {
  daysBetween,
  formatMoney,
  formatNumber,
  isIsoDay,
  stateOf,
  val,
} from '../../services/recordWorkspaceService.js';

const CHECKED = '2026-12-19';
/** Online disclosures older than this are highlighted for re-checking (workspace choice). */
export const FRESH_DAYS = 180;
/** Minimum days to treat a meter period as a complete annual reporting window without adjustment. */
export const MIN_ANNUAL_DAYS = 360;
/** Maximum days to treat a single-year meter period as an annual window. */
export const MAX_ANNUAL_DAYS = 366;

export const BUILDING_TYPES = {
  secretariat: 'Secretariat / administrative complex',
  hospital: 'Government hospital / health centre',
  school: 'Public school / university campus',
  court: 'Court / tribunal complex',
  municipality: 'Municipal / civic office',
  other: 'Other public building',
};

export const AUDITOR_ACCREDITATION = {
  beeAea: 'BEE Accredited Energy Auditor / Certified Energy Auditor',
  cpwdPwd: 'CPWD / State PWD engineering cell',
  esco: 'Empanelled ESCO / energy consultant',
  self: 'Department self-assessment',
  other: 'Other agency',
};

export const BASELINE_STATUS = {
  established: 'Established with period and methodology',
  revised: 'Revised / re-baselined',
  missing: 'Baseline missing from published audit',
  unverified: 'Copied, not yet verified against published audit',
};

export const ENERGY_UNITS = {
  kwh: 'kWh (kilowatt-hours)',
  mwh: 'MWh (megawatt-hours)',
  gwh: 'GWh (gigawatt-hours)',
  gj: 'GJ (gigajoules)',
  kwh_per_sqm: 'kWh/m²/yr (Energy Performance Index)',
};

export const UNIT_SHORT = {
  kwh: 'kWh',
  mwh: 'MWh',
  gwh: 'GWh',
  gj: 'GJ',
  kwh_per_sqm: 'kWh/m²/yr',
};

export const SAVINGS_UNITS = {
  kwh: 'kWh/yr',
  mwh: 'MWh/yr',
  gj: 'GJ/yr',
  percent: 'Per cent (%)',
};

export const MEASUREMENT_METHODS = {
  utility_bills: '12-month utility bills and sub-meter logs',
  ami_scada: 'Smart meter / AMI / BMS continuous logs',
  ipmvp_option: 'IPMVP / formal M&V protocol',
  sample_spot: 'Short-term spot or clamp-on measurement',
  estimated: 'Engineering estimate / normative figure',
  missing: 'Not disclosed in source document',
};

export const MEASURE_CATEGORIES = {
  lighting: 'LED lighting and occupancy/daylight controls',
  hvac: 'Chiller, HVAC, or VFD optimization',
  envelope: 'Cool roof, glazing, shading, or insulation',
  solar: 'Rooftop solar PV or solar thermal',
  motors_pumps: 'High-efficiency motors, pumps, or BEE star appliances',
  metering: 'Sub-metering, BMS, or power-factor correction',
  other: 'Other energy conservation measure',
};

export const RETROFIT_STATUS = {
  sanctioned: 'Budget sanctioned (tender pending)',
  tendered: 'Tender floated / bids invited',
  awarded: 'Work order awarded',
  in_progress: 'Retrofit work in progress',
  commissioned: 'Completed / commissioned',
  dropped: 'Dropped, deferred, or cancelled',
  unverified: 'Mentioned without sanction or work-order record',
};

export const FUNDING_SOURCES = {
  budget: 'Departmental capital or O&M budget',
  bee_sda: 'BEE / State Designated Agency grant',
  esco: 'ESCO / Super-ESCO performance contract',
  smart_city: 'Smart City / municipal development fund',
  other: 'Other public funding',
};

export const PERIOD_COMPLETENESS = {
  complete: 'Complete annual meter period',
  partial: 'Partial / incomplete meter period',
  estimated: 'Estimated or extrapolated period',
  missing: 'Energy figure not disclosed',
};

const OFFICIAL_PROVENANCE = ['auditReport', 'tenderPortal', 'energyDisclosure', 'rtiReply'];
const VALID_MEASUREMENT_METHODS = ['utility_bills', 'ami_scada', 'ipmvp_option', 'sample_spot', 'estimated'];
const COMPLETE_METHODS_FOR_SAVINGS = ['utility_bills', 'ami_scada', 'ipmvp_option', 'sample_spot'];

export const normKey = (s) => (typeof s === 'string' ? s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() : '');

function byDateAsc(primary, secondary) {
  return (a, b) => {
    const da = val(a, primary) || (secondary ? val(a, secondary) : '') || '';
    const db = val(b, primary) || (secondary ? val(b, secondary) : '') || '';
    if (da === db) return a.id.localeCompare(b.id, 'en', { numeric: true });
    if (!da) return -1;
    if (!db) return 1;
    return da < db ? -1 : 1;
  };
}

/**
 * Convert an energy reading into whole Watt-hours (Wh) for exact integer arithmetic.
 * 1 kWh = 1,000 Wh; 1 MWh = 1,000,000 Wh; 1 GWh = 1,000,000,000 Wh;
 * 1 GJ = 1,000,000,000 / 3,600 Wh = 277,777.777... Wh.
 * For `kwh_per_sqm`, total Wh is returned ONLY when `floorAreaSqm` (> 0) is provided.
 * Returns null if value, unit, or required floor area is missing or invalid.
 */
export function toWattHours(value, unit, floorAreaSqm = null) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  switch (unit) {
    case 'kwh':
      return Math.round(value * 1000);
    case 'mwh':
      return Math.round(value * 1000000);
    case 'gwh':
      return Math.round(value * 1000000000);
    case 'gj':
      return Math.round((value * 1000000) / 3.6);
    case 'kwh_per_sqm':
      if (typeof floorAreaSqm !== 'number' || !Number.isFinite(floorAreaSqm) || floorAreaSqm <= 0) return null;
      return Math.round(value * floorAreaSqm * 1000);
    default:
      return null;
  }
}

/** Convert an energy figure into kWh (Number) or null if non-convertible. */
export function toKwh(value, unit, floorAreaSqm = null) {
  const wh = toWattHours(value, unit, floorAreaSqm);
  return wh === null ? null : wh / 1000;
}

/** Format an energy value with its original unit and normalized kWh equivalent when converted. */
export function formatEnergyWithUnit(value, unit, floorAreaSqm = null) {
  if (value === null || value === undefined || !unit) return 'not known';
  const unitLabel = UNIT_SHORT[unit] || unit;
  const kwh = toKwh(value, unit, floorAreaSqm);
  if (unit === 'kwh' || kwh === null) return `${formatNumber(value)} ${unitLabel}`;
  return `${formatNumber(value)} ${unitLabel} (${formatNumber(kwh, 2)} kWh)`;
}

/** Inclusive day count of an ISO period (from..to), or null if incomplete/invalid. */
export function periodDays(from, to) {
  if (!isIsoDay(from) || !isIsoDay(to)) return null;
  const diff = daysBetween(from, to);
  if (diff === null || diff < 0) return null;
  return diff + 1;
}

/**
 * Group buildings by buildingKey, detect exact duplicate keys, detect same-name+city
 * or same-asset-code buildings under different keys, and find orphan records.
 */
export function groupBuildingsAndDetectDuplicates(records) {
  const buildings = records.filter((r) => r.type === 'building');
  const byKey = new Map();
  const byNameCity = new Map();
  const byAssetCode = new Map();

  for (const b of buildings) {
    const bk = normKey(val(b, 'buildingKey'));
    if (bk) {
      if (!byKey.has(bk)) byKey.set(bk, []);
      byKey.get(bk).push(b);
    }
    const nc = `${normKey(val(b, 'buildingName'))}|${normKey(val(b, 'cityDistrict'))}`;
    if (normKey(val(b, 'buildingName')) && normKey(val(b, 'cityDistrict'))) {
      if (!byNameCity.has(nc)) byNameCity.set(nc, []);
      byNameCity.get(nc).push(b);
    }
    const ac = normKey(val(b, 'assetCode'));
    if (ac) {
      if (!byAssetCode.has(ac)) byAssetCode.set(ac, []);
      byAssetCode.get(ac).push(b);
    }
  }

  const duplicateKeys = [...byKey.values()].filter((list) => list.length > 1);
  const splitNameCity = [...byNameCity.values()].filter(
    (list) => list.length > 1 && new Set(list.map((b) => normKey(val(b, 'buildingKey')))).size > 1,
  );
  const splitAssetCode = [...byAssetCode.values()].filter(
    (list) => list.length > 1 && new Set(list.map((b) => normKey(val(b, 'buildingKey')))).size > 1,
  );

  const childRecords = records.filter((r) => ['audit', 'recommendation', 'retrofit', 'disclosure'].includes(r.type));
  const orphans = childRecords.filter((r) => !byKey.has(normKey(val(r, 'buildingKey'))));

  return { buildings, byKey, duplicateKeys, splitNameCity, splitAssetCode, orphans };
}

/**
 * Select the baseline audit record applicable to a disclosure, ordering audits chronologically
 * and detecting baseline revisions or missing dates.
 */
export function selectBaselineForDisclosure(audits, disclosure) {
  const usable = audits.filter((a) => val(a, 'baselineStatus') !== 'missing');
  if (!usable.length) return { baseline: null, ordered: [], undatedCount: 0, revisionNote: null };

  const undatedCount = usable.filter((a) => !val(a, 'auditDate') && !val(a, 'baselinePeriodTo')).length;
  const ordered = [...usable].sort(byDateAsc('auditDate', 'baselinePeriodTo'));

  const linkedLabel = normKey(val(disclosure, 'linkedBaseline'));
  if (linkedLabel) {
    const matched = ordered.filter((a) => normKey(val(a, 'baselineVersion')) === linkedLabel);
    if (matched.length) {
      const picked = matched[matched.length - 1];
      const latest = ordered[ordered.length - 1];
      const superseded = picked.id !== latest.id && val(latest, 'baselineStatus') === 'revised';
      return {
        baseline: picked,
        ordered,
        undatedCount,
        revisionNote: superseded
          ? `This disclosure links to "${val(picked, 'baselineVersion')}", while a later revised baseline "${val(latest, 'baselineVersion')}" exists.`
          : null,
      };
    }
    return {
      baseline: null,
      ordered,
      undatedCount,
      revisionNote: `Linked baseline "${val(disclosure, 'linkedBaseline')}" was not found among the entered audit records.`,
    };
  }

  if (ordered.length > 1 && undatedCount > 0) {
    return {
      baseline: null,
      ordered,
      undatedCount,
      revisionNote: 'Multiple baselines exist without complete audit/period dates, so the active baseline cannot be determined automatically.',
    };
  }

  const periodTo = val(disclosure, 'periodTo');
  if (periodTo) {
    const prior = ordered.filter((a) => {
      const d = val(a, 'auditDate') || val(a, 'baselinePeriodFrom');
      return !d || d <= periodTo;
    });
    if (prior.length) {
      const picked = prior[prior.length - 1];
      return {
        baseline: picked,
        ordered,
        undatedCount,
        revisionNote: ordered.length > 1 ? `Using baseline "${val(picked, 'baselineVersion')}" from ${ordered.length} baseline versions on record.` : null,
      };
    }
  }

  const latest = ordered[ordered.length - 1];
  return {
    baseline: latest,
    ordered,
    undatedCount,
    revisionNote: ordered.length > 1 ? `Using latest baseline "${val(latest, 'baselineVersion')}" from ${ordered.length} baseline versions on record.` : null,
  };
}

/**
 * Evaluate energy savings between a baseline audit and a follow-up disclosure.
 * Strictly avoids calculating savings whenever baseline figures, measurement methods,
 * unit conversions, or complete meter periods are missing or unreliable.
 */
export function evaluateSavings(baselineAudit, disclosure, building = null) {
  const missing = [];
  const floorArea = building ? val(building, 'floorAreaSqm') : null;

  if (!baselineAudit) {
    return { computable: false, reason: 'No baseline audit record is available.', missing: ['baseline audit'], lines: [] };
  }

  const bStatus = val(baselineAudit, 'baselineStatus');
  if (bStatus === 'missing') {
    missing.push('published baseline (marked missing in audit)');
  }

  const bVal = val(baselineAudit, 'baselineEnergy');
  const bUnit = val(baselineAudit, 'baselineUnit');
  const bMethod = val(baselineAudit, 'measurementMethod');
  const bFrom = val(baselineAudit, 'baselinePeriodFrom');
  const bTo = val(baselineAudit, 'baselinePeriodTo');
  const bDays = periodDays(bFrom, bTo);

  if (bVal === null || !bUnit) missing.push('baseline energy value or unit');
  if (!bMethod || !VALID_MEASUREMENT_METHODS.includes(bMethod)) missing.push('baseline measurement method');
  if (bFrom && bTo && bDays === null) missing.push('valid baseline period dates (end date is before start date)');
  else if (!bFrom || !bTo) missing.push('baseline period start and end dates');
  else if (bDays < MIN_ANNUAL_DAYS) missing.push(`full annual baseline period (only ${bDays} days recorded)`);

  const dVal = val(disclosure, 'reportedEnergy');
  const dUnit = val(disclosure, 'energyUnit');
  const dMethod = val(disclosure, 'measurementMethod');
  const dComp = val(disclosure, 'periodCompleteness');
  const dFrom = val(disclosure, 'periodFrom');
  const dTo = val(disclosure, 'periodTo');
  const explicitDays = val(disclosure, 'reportedDays');
  const dDays = explicitDays !== null ? explicitDays : periodDays(dFrom, dTo);

  if (dComp === 'missing' || dVal === null || !dUnit) missing.push('reported energy value or unit');
  if (!dMethod || !VALID_MEASUREMENT_METHODS.includes(dMethod)) missing.push('disclosure measurement method');
  if (dComp === 'partial') missing.push('complete meter period (marked partial)');
  if (dComp === 'estimated') missing.push('actual metered period (marked estimated/extrapolated)');
  if (dFrom && dTo && periodDays(dFrom, dTo) === null) missing.push('valid reporting period dates (end date is before start date)');
  else if (dDays === null) missing.push('reporting period dates or day count');
  else if (dDays < MIN_ANNUAL_DAYS) missing.push(`complete annual meter period (only ${dDays} days covered)`);

  if (bMethod === 'estimated' || dMethod === 'estimated') {
    missing.push('measured (non-estimated) methodology in both baseline and follow-up');
  }

  const bWh = toWattHours(bVal, bUnit, floorArea);
  const dWh = toWattHours(dVal, dUnit, floorArea);
  if (bVal !== null && bUnit && bWh === null) {
    missing.push(bUnit === 'kwh_per_sqm' ? 'building floor area (m²) to convert baseline kWh/m²/yr' : 'convertible baseline unit');
  }
  if (dVal !== null && dUnit && dWh === null) {
    missing.push(dUnit === 'kwh_per_sqm' ? 'building floor area (m²) to convert disclosure kWh/m²/yr' : 'convertible disclosure unit');
  }

  if (missing.length > 0) {
    return {
      computable: false,
      reason: `Savings are not calculated because ${missing.join('; ')} ${missing.length === 1 ? 'is' : 'are'} missing or incomplete.`,
      missing,
      lines: [
        `Baseline: ${formatEnergyWithUnit(bVal, bUnit, floorArea)} (${MEASUREMENT_METHODS[bMethod] || 'method not entered'})`,
        `Reported: ${formatEnergyWithUnit(dVal, dUnit, floorArea)} (${MEASUREMENT_METHODS[dMethod] || 'method not entered'})`,
      ],
    };
  }

  if (!COMPLETE_METHODS_FOR_SAVINGS.includes(bMethod) || !COMPLETE_METHODS_FOR_SAVINGS.includes(dMethod)) {
    return {
      computable: false,
      reason: 'Savings are withheld because a verifiable measurement methodology is not present.',
      missing: ['verifiable measurement methodology'],
      lines: [],
    };
  }

  const bKwh = bWh / 1000;
  const dKwh = dWh / 1000;
  const savedWh = bWh - dWh;
  const savedKwh = savedWh / 1000;
  const pct = bWh > 0 ? (savedWh / bWh) * 100 : null;
  const lines = [
    `Baseline (${val(baselineAudit, 'baselineVersion') || 'audit'}, ${bFrom} to ${bTo}, ${bDays} days): ${formatEnergyWithUnit(bVal, bUnit, floorArea)}`,
    `Reported (${val(disclosure, 'disclosureYear') || 'period'}, ${dFrom || '?'} to ${dTo || '?'}, ${dDays} days): ${formatEnergyWithUnit(dVal, dUnit, floorArea)}`,
    `Difference (Baseline - Reported) = ${formatNumber(bKwh, 2)} kWh - ${formatNumber(dKwh, 2)} kWh = ${formatNumber(savedKwh, 2)} kWh${pct !== null ? ` (${formatNumber(pct, 2)}%)` : ''}`,
  ];
  if (bMethod !== dMethod) {
    lines.push(`Note: measurement method changed from "${MEASUREMENT_METHODS[bMethod]}" to "${MEASUREMENT_METHODS[dMethod]}".`);
  }
  return {
    computable: true,
    baselineKwh: bKwh,
    reportedKwh: dKwh,
    savedKwh,
    percentChange: pct,
    methodChanged: bMethod !== dMethod,
    lines,
  };
}

/**
 * Reconcile proposed audit recommendations separately from approved retrofit actions.
 */
export function reconcileCommitments(recommendations, retrofits) {
  const recByCode = new Map();
  for (const r of recommendations) {
    const code = normKey(val(r, 'recCode'));
    if (code) recByCode.set(code, r);
  }

  const linkedCodes = new Set();
  const unlinkedRetrofits = [];
  let totalProposedCost = 0;
  let proposedCostCount = 0;
  let totalApprovedBudget = 0;
  let approvedBudgetCount = 0;
  let totalAwardedSpend = 0;
  let awardedSpendCount = 0;

  for (const rec of recommendations) {
    const c = val(rec, 'estimatedCost');
    if (c !== null) {
      totalProposedCost += c;
      proposedCostCount += 1;
    }
  }

  for (const ret of retrofits) {
    const lc = normKey(val(ret, 'linkedRecCode'));
    const lcState = stateOf(ret, 'linkedRecCode');
    if (lc) {
      linkedCodes.add(lc);
      if (!recByCode.has(lc)) unlinkedRetrofits.push(ret);
    } else if (lcState !== 'na') {
      unlinkedRetrofits.push(ret);
    }
    const b = val(ret, 'approvedBudget');
    if (b !== null && val(ret, 'approvalStatus') !== 'dropped') {
      totalApprovedBudget += b;
      approvedBudgetCount += 1;
    }
    const s = val(ret, 'awardedSpend');
    if (s !== null) {
      totalAwardedSpend += s;
      awardedSpendCount += 1;
    }
  }

  const unapprovedRecommendations = recommendations.filter((r) => !linkedCodes.has(normKey(val(r, 'recCode'))));
  const commissionedRetrofits = retrofits.filter((r) => val(r, 'approvalStatus') === 'commissioned');
  const droppedRetrofits = retrofits.filter((r) => val(r, 'approvalStatus') === 'dropped');

  return {
    proposedCount: recommendations.length,
    approvedCount: retrofits.filter((r) => val(r, 'approvalStatus') !== 'dropped' && val(r, 'approvalStatus') !== 'unverified').length,
    commissionedCount: commissionedRetrofits.length,
    droppedCount: droppedRetrofits.length,
    unapprovedRecommendations,
    unlinkedRetrofits,
    totalProposedCost: proposedCostCount ? totalProposedCost : null,
    totalApprovedBudget: approvedBudgetCount ? totalApprovedBudget : null,
    totalAwardedSpend: awardedSpendCount ? totalAwardedSpend : null,
  };
}

function checkFreshness(record, label, today) {
  const checked = val(record, 'checkedOn');
  if (!checked || !isIsoDay(today)) return [];
  const age = daysBetween(checked, today);
  if (age === null || age <= FRESH_DAYS) return [];
  return [{
    id: `${record.id}-fresh`,
    level: 'check',
    recordIds: [record.id],
    text: `${label} was last checked online ${age} days ago (${checked}). Re-check the public portal for updated disclosures or work orders.`,
    calculation: [`${today} - ${checked} = ${age} days (re-check threshold: ${FRESH_DAYS} days)`],
  }];
}

function checkProvenanceAndSource(record, label, sourceField) {
  const out = [];
  if (!OFFICIAL_PROVENANCE.includes(record.provenance)) {
    out.push({
      id: `${record.id}-provenance`,
      level: 'gap',
      recordIds: [record.id],
      text: `${label} is recorded from a personal or verbal note rather than a published audit, tender portal, energy disclosure, or RTI reply. Obtain the official document before relying on its numbers.`,
    });
  }
  if (sourceField && stateOf(record, sourceField) !== 'value') {
    out.push({
      id: `${record.id}-source-ref`,
      level: 'gap',
      recordIds: [record.id],
      text: `${label} has no source URL or document reference entered. Record the portal URL, report number, or gazette citation for public verification.`,
    });
  }
  return out;
}

/**
 * Build an annual public progress summary (structured data + formatted plain text with source links)
 * across all indexed buildings, optionally filtered to a reporting year label.
 */
export function buildAnnualProgressSummary(records, { year = null, today = CHECKED } = {}) {
  const { buildings } = groupBuildingsAndDetectDuplicates(records);
  const auditsAll = records.filter((r) => r.type === 'audit');
  const recsAll = records.filter((r) => r.type === 'recommendation');
  const retrofitsAll = records.filter((r) => r.type === 'retrofit');
  const disclosuresAll = records.filter((r) => r.type === 'disclosure');

  const sourceLinks = new Set();
  const entries = [];
  const lines = [];

  lines.push(`ANNUAL PUBLIC-BUILDING ENERGY AUDIT & RETROFIT PROGRESS SUMMARY${year ? ` (${year})` : ''}`);
  lines.push(`Prepared on: ${today}`);
  lines.push('');

  for (const b of buildings) {
    const fk = normKey(val(b, 'buildingKey'));
    const bName = `${val(b, 'buildingName') || val(b, 'buildingKey')} (${val(b, 'buildingKey')})`;
    const bUrl = val(b, 'sourceUrl');
    if (bUrl) sourceLinks.add(bUrl);

    const audits = auditsAll.filter((a) => normKey(val(a, 'buildingKey')) === fk).sort(byDateAsc('auditDate', 'baselinePeriodTo'));
    const recs = recsAll.filter((r) => normKey(val(r, 'buildingKey')) === fk);
    const retrofits = retrofitsAll.filter((r) => normKey(val(r, 'buildingKey')) === fk);
    const disclosures = disclosuresAll
      .filter((d) => normKey(val(d, 'buildingKey')) === fk)
      .filter((d) => !year || normKey(val(d, 'disclosureYear')) === normKey(year));

    for (const a of audits) if (val(a, 'sourceDocRef')) sourceLinks.add(val(a, 'sourceDocRef'));
    for (const r of retrofits) if (val(r, 'sourceUrl')) sourceLinks.add(val(r, 'sourceUrl'));
    for (const d of disclosures) if (val(d, 'sourceDocRef')) sourceLinks.add(val(d, 'sourceDocRef'));

    const commit = reconcileCommitments(recs, retrofits);
    const floorArea = val(b, 'floorAreaSqm');
    const latestAudit = audits[audits.length - 1] || null;

    const disclosureSummaries = disclosures.map((d) => {
      const { baseline } = selectBaselineForDisclosure(audits, d);
      const savings = evaluateSavings(baseline, d, b);
      return {
        id: d.id,
        disclosureYear: val(d, 'disclosureYear'),
        periodFrom: val(d, 'periodFrom'),
        periodTo: val(d, 'periodTo'),
        completeness: val(d, 'periodCompleteness'),
        reportedDisplay: formatEnergyWithUnit(val(d, 'reportedEnergy'), val(d, 'energyUnit'), floorArea),
        method: MEASUREMENT_METHODS[val(d, 'measurementMethod')] || 'Not disclosed',
        methodologyNotes: val(d, 'methodologyNotes') || 'None recorded',
        sourceDocRef: val(d, 'sourceDocRef') || 'Not entered',
        savings,
      };
    });

    entries.push({
      buildingKey: val(b, 'buildingKey'),
      buildingName: val(b, 'buildingName'),
      cityDistrict: val(b, 'cityDistrict'),
      latestAuditDate: latestAudit ? val(latestAudit, 'auditDate') : null,
      auditor: latestAudit ? val(latestAudit, 'auditorName') : null,
      proposedCount: commit.proposedCount,
      approvedCount: commit.approvedCount,
      commissionedCount: commit.commissionedCount,
      totalProposedCost: commit.totalProposedCost,
      totalApprovedBudget: commit.totalApprovedBudget,
      totalAwardedSpend: commit.totalAwardedSpend,
      disclosures: disclosureSummaries,
    });

    lines.push(`Building: ${bName} — ${val(b, 'cityDistrict') || 'District not entered'}`);
    lines.push(`  Department: ${val(b, 'department') || 'Not entered'} | Floor area: ${floorArea !== null ? `${formatNumber(floorArea)} m²` : 'Not entered'}`);
    lines.push(`  Latest audit: ${latestAudit ? `${val(latestAudit, 'auditDate') || 'date unknown'} by ${val(latestAudit, 'auditorName') || 'auditor unknown'} (ref: ${val(latestAudit, 'auditRef') || 'none'}, baseline: ${formatEnergyWithUnit(val(latestAudit, 'baselineEnergy'), val(latestAudit, 'baselineUnit'), floorArea)})` : 'None entered'}`);
    lines.push(`  Proposed audit recommendations: ${commit.proposedCount}${commit.totalProposedCost !== null ? ` (estimated ${formatMoney(commit.totalProposedCost)})` : ''}`);
    lines.push(`  Approved retrofit actions: ${commit.approvedCount} (${commit.commissionedCount} commissioned)${commit.totalApprovedBudget !== null ? ` | Sanctioned budget: ${formatMoney(commit.totalApprovedBudget)}` : ''}${commit.totalAwardedSpend !== null ? ` | Reported spend: ${formatMoney(commit.totalAwardedSpend)}` : ''}`);

    if (!disclosureSummaries.length) {
      lines.push('  Energy-performance disclosures: None entered for this period.');
    } else {
      for (const ds of disclosureSummaries) {
        lines.push(`  Disclosure [${ds.disclosureYear || 'period'}] (${ds.periodFrom || '?'} to ${ds.periodTo || '?'}, ${PERIOD_COMPLETENESS[ds.completeness] || 'completeness unknown'}): ${ds.reportedDisplay}`);
        lines.push(`    Method: ${ds.method} | Notes: ${ds.methodologyNotes}`);
        lines.push(`    Source: ${ds.sourceDocRef}`);
        if (ds.savings.computable) {
          lines.push(`    Measured change vs baseline: ${formatNumber(ds.savings.savedKwh, 2)} kWh (${ds.savings.percentChange !== null ? `${formatNumber(ds.savings.percentChange, 2)}%` : 'n/a'})`);
        } else {
          lines.push(`    Savings withheld: ${ds.savings.reason}`);
        }
      }
    }
    lines.push('');
  }

  lines.push('SOURCE LINKS AND REFERENCES');
  if (sourceLinks.size === 0) lines.push('- No building-specific URLs or document references entered yet.');
  for (const link of sourceLinks) lines.push(`- ${link}`);
  for (const s of sourcesList) lines.push(`- ${s.label}: ${s.url}`);

  return {
    year,
    generatedOn: today,
    buildings: entries,
    sourceLinks: [...sourceLinks],
    text: lines.join('\n'),
  };
}

/** Main workspace analysis function. */
export function analyseEnergyAuditRegister(records, ctx = {}) {
  const today = ctx.today || CHECKED;
  const { buildings, byKey, duplicateKeys, splitNameCity, splitAssetCode, orphans } = groupBuildingsAndDetectDuplicates(records);
  const audits = records.filter((r) => r.type === 'audit');
  const recs = records.filter((r) => r.type === 'recommendation');
  const retrofits = records.filter((r) => r.type === 'retrofit');
  const disclosures = records.filter((r) => r.type === 'disclosure');

  const out = [];

  // 1. Duplicate building asset checks
  for (const dup of duplicateKeys) {
    out.push({
      id: `${dup[0].id}-dup-key`,
      level: 'check',
      recordIds: dup.map((b) => b.id),
      text: `Building key "${val(dup[0], 'buildingKey')}" is entered ${dup.length} times. Keep one building record per unique asset key so audits and retrofits do not double-count.`,
      calculation: dup.map((b) => `${b.id}: ${val(b, 'buildingName')} (${val(b, 'cityDistrict') || 'no district'})`),
    });
  }

  for (const group of splitNameCity) {
    out.push({
      id: `${group[0].id}-dup-name-city`,
      level: 'check',
      recordIds: group.map((b) => b.id),
      text: `Multiple building keys share the same building name "${val(group[0], 'buildingName')}" in "${val(group[0], 'cityDistrict')}". Confirm whether these are separate wings/annexes or duplicate entries of the same building.`,
      calculation: group.map((b) => `${val(b, 'buildingKey')}: ${val(b, 'buildingName')} (asset code: ${val(b, 'assetCode') || 'none'})`),
    });
  }

  for (const group of splitAssetCode) {
    out.push({
      id: `${group[0].id}-dup-asset-code`,
      level: 'check',
      recordIds: group.map((b) => b.id),
      text: `Official asset code "${val(group[0], 'assetCode')}" appears on ${group.length} distinct building keys. Merge duplicate building records unless separate sub-meters are intentionally tracked.`,
      calculation: group.map((b) => `${val(b, 'buildingKey')}: ${val(b, 'buildingName')}`),
    });
  }

  for (const orph of orphans) {
    out.push({
      id: `${orph.id}-orphan`,
      level: 'gap',
      recordIds: [orph.id],
      text: `A ${orph.type} record cites building key "${val(orph, 'buildingKey') || '(blank)'}", which matches no building asset in the register. Add the building record or fix the building key.`,
    });
  }

  // 2. Per-building analysis
  for (const [fk, list] of byKey.entries()) {
    const b = list[0];
    const bLabel = `${val(b, 'buildingName') || val(b, 'buildingKey')} (${val(b, 'buildingKey')})`;
    const floorArea = val(b, 'floorAreaSqm');
    out.push(...checkFreshness(b, `Building record ${bLabel}`, today));
    if (stateOf(b, 'sourceUrl') !== 'value') {
      out.push({
        id: `${b.id}-no-url`,
        level: 'note',
        recordIds: [b.id],
        text: `${bLabel} has no official portal URL entered. Add the public department or BEE building disclosure link for traceability.`,
      });
    }

    const bAudits = audits.filter((a) => normKey(val(a, 'buildingKey')) === fk).sort(byDateAsc('auditDate', 'baselinePeriodTo'));
    const bRecs = recs.filter((r) => normKey(val(r, 'buildingKey')) === fk);
    const bRetrofits = retrofits.filter((r) => normKey(val(r, 'buildingKey')) === fk);
    const bDisclosures = disclosures.filter((d) => normKey(val(d, 'buildingKey')) === fk).sort(byDateAsc('periodTo', 'periodFrom'));

    // Audits & baseline changes
    if (!bAudits.length) {
      out.push({
        id: `${b.id}-no-audit`,
        level: 'gap',
        recordIds: [b.id],
        text: `No published energy audit is entered yet for ${bLabel}. Add the audit date, auditor/source, baseline, and stated recommendations.`,
      });
    }

    for (const a of bAudits) {
      const aLabel = `Audit ${val(a, 'auditRef') || a.id} (${val(a, 'baselineVersion') || 'baseline'}) for ${bLabel}`;
      out.push(...checkProvenanceAndSource(a, aLabel, 'sourceDocRef'));
      out.push(...checkFreshness(a, aLabel, today));

      if (val(a, 'baselineStatus') === 'missing' || val(a, 'baselineEnergy') === null) {
        out.push({
          id: `${a.id}-missing-baseline`,
          level: 'gap',
          recordIds: [a.id],
          text: `${aLabel} does not have a usable baseline energy figure. Savings cannot be calculated without an established baseline.`,
        });
      }
      if (!val(a, 'measurementMethod') || val(a, 'measurementMethod') === 'missing') {
        out.push({
          id: `${a.id}-missing-method`,
          level: 'gap',
          recordIds: [a.id],
          text: `${aLabel} does not record a baseline measurement methodology. Without knowing how the baseline was measured, follow-up savings cannot be verified.`,
        });
      }
      const bFrom = val(a, 'baselinePeriodFrom');
      const bTo = val(a, 'baselinePeriodTo');
      const bDays = periodDays(bFrom, bTo);
      if (bFrom && bTo && bDays === null) {
        out.push({
          id: `${a.id}-bad-baseline-period`,
          level: 'check',
          recordIds: [a.id],
          text: `${aLabel} has a baseline end date (${bTo}) earlier than its start date (${bFrom}).`,
        });
      } else if (bDays !== null && bDays < MIN_ANNUAL_DAYS) {
        out.push({
          id: `${a.id}-short-baseline`,
          level: 'check',
          recordIds: [a.id],
          text: `${aLabel} covers ${bDays} days (${bFrom} to ${bTo}), shorter than a full annual baseline period.`,
          calculation: [`${bTo} - ${bFrom} + 1 = ${bDays} days`],
        });
      }
    }

    if (bAudits.length >= 2) {
      const lines = [];
      for (let i = 1; i < bAudits.length; i += 1) {
        const prev = bAudits[i - 1];
        const next = bAudits[i];
        const pk = toKwh(val(prev, 'baselineEnergy'), val(prev, 'baselineUnit'), floorArea);
        const nk = toKwh(val(next, 'baselineEnergy'), val(next, 'baselineUnit'), floorArea);
        lines.push(`${val(prev, 'baselineVersion')} (${val(prev, 'auditDate') || 'undated'}): ${formatEnergyWithUnit(val(prev, 'baselineEnergy'), val(prev, 'baselineUnit'), floorArea)}`);
        lines.push(`${val(next, 'baselineVersion')} (${val(next, 'auditDate') || 'undated'}): ${formatEnergyWithUnit(val(next, 'baselineEnergy'), val(next, 'baselineUnit'), floorArea)}`);
        if (pk !== null && nk !== null) {
          lines.push(`Baseline change = ${formatNumber(nk - pk, 2)} kWh (${pk > 0 ? `${formatNumber(((nk - pk) / pk) * 100, 2)}%` : 'n/a'})`);
        }
      }
      out.push({
        id: `${b.id}-baseline-change`,
        level: 'check',
        recordIds: bAudits.map((a) => a.id),
        text: `${bAudits.length} baseline/audit versions are recorded for ${bLabel}. Check whether floor area, occupancy, or metering boundary changed before comparing follow-up disclosures across baselines.`,
        calculation: lines,
      });
    }

    // Proposed recommendations vs Approved retrofits
    const commit = reconcileCommitments(bRecs, bRetrofits);
    if (bAudits.length > 0 && bRecs.length === 0 && bRetrofits.length === 0) {
      out.push({
        id: `${b.id}-no-actions`,
        level: 'gap',
        recordIds: [b.id],
        text: `${bLabel} has an audit on record, but no individual proposed recommendations or approved retrofit actions have been indexed yet.`,
      });
    } else if (bRecs.length > 0 || bRetrofits.length > 0) {
      const calcLines = [
        `Proposed audit recommendations: ${commit.proposedCount}${commit.totalProposedCost !== null ? ` (estimated ${formatMoney(commit.totalProposedCost)})` : ''}`,
        `Approved retrofit actions (excluding dropped/unverified): ${commit.approvedCount} (${commit.commissionedCount} commissioned, ${commit.droppedCount} dropped)`,
      ];
      if (commit.totalApprovedBudget !== null) calcLines.push(`Sanctioned retrofit budget: ${formatMoney(commit.totalApprovedBudget)}`);
      if (commit.totalAwardedSpend !== null) calcLines.push(`Reported / awarded spend: ${formatMoney(commit.totalAwardedSpend)}`);
      if (commit.totalApprovedBudget !== null && commit.totalAwardedSpend !== null) {
        calcLines.push(`Budget - Reported spend = ${formatMoney(commit.totalApprovedBudget - commit.totalAwardedSpend)}`);
      }
      out.push({
        id: `${b.id}-commitments`,
        level: commit.unapprovedRecommendations.length > 0 ? 'check' : 'note',
        recordIds: [...bRecs.map((r) => r.id), ...bRetrofits.map((r) => r.id)],
        text: commit.unapprovedRecommendations.length > 0
          ? `For ${bLabel}, ${commit.unapprovedRecommendations.length} of ${commit.proposedCount} proposed audit recommendation${commit.proposedCount === 1 ? ' has' : 's have'} no linked approved retrofit action.`
          : `For ${bLabel}, approved retrofit actions are tracked separately from ${commit.proposedCount} proposed recommendation${commit.proposedCount === 1 ? '' : 's'}.`,
        calculation: calcLines,
      });
    }

    for (const ret of bRetrofits) {
      const rLabel = `Retrofit action ${val(ret, 'actionRef') || ret.id} (${val(ret, 'title') || 'untitled'}) for ${bLabel}`;
      out.push(...checkProvenanceAndSource(ret, rLabel, 'sourceUrl'));
      out.push(...checkFreshness(ret, rLabel, today));

      const lc = val(ret, 'linkedRecCode');
      if (lc && !bRecs.some((r) => normKey(val(r, 'recCode')) === normKey(lc))) {
        out.push({
          id: `${ret.id}-missing-rec`,
          level: 'gap',
          recordIds: [ret.id],
          text: `${rLabel} cites proposed recommendation "${lc}", which is not in the recommendation list for ${bLabel}. Add that recommendation or verify the code.`,
        });
      }

      const bud = val(ret, 'approvedBudget');
      const sp = val(ret, 'awardedSpend');
      if (bud !== null && sp !== null && sp > bud) {
        out.push({
          id: `${ret.id}-spend-over-budget`,
          level: 'check',
          recordIds: [ret.id],
          text: `${rLabel} shows reported/awarded spend (${formatMoney(sp)}) higher than the sanctioned budget (${formatMoney(bud)}). Check for revised administrative sanction.`,
          calculation: [`${formatMoney(sp)} - ${formatMoney(bud)} = ${formatMoney(sp - bud)} above sanctioned budget`],
        });
      }

      const st = val(ret, 'approvalStatus');
      const target = val(ret, 'targetCompletionOn');
      if (['sanctioned', 'tendered', 'awarded', 'in_progress'].includes(st) && target && isIsoDay(today) && target < today) {
        out.push({
          id: `${ret.id}-overdue`,
          level: 'check',
          recordIds: [ret.id],
          text: `${rLabel} had a target completion date of ${target} (${daysBetween(target, today)} days ago) and is still marked "${RETROFIT_STATUS[st]}". Check for extension orders or completion reports.`,
          calculation: [`${today} - ${target} = ${daysBetween(target, today)} days past target date`],
        });
      }
      if (st === 'commissioned' && !val(ret, 'completedOn')) {
        out.push({
          id: `${ret.id}-no-completion-date`,
          level: 'gap',
          recordIds: [ret.id],
          text: `${rLabel} is marked commissioned, but has no completion date entered.`,
        });
      }
    }

    // Disclosures & savings checks
    for (const d of bDisclosures) {
      const dLabel = `Energy disclosure ${val(d, 'disclosureYear') || d.id} for ${bLabel}`;
      out.push(...checkProvenanceAndSource(d, dLabel, 'sourceDocRef'));
      out.push(...checkFreshness(d, dLabel, today));

      const { baseline, revisionNote } = selectBaselineForDisclosure(bAudits, d);
      if (revisionNote) {
        out.push({
          id: `${d.id}-baseline-note`,
          level: 'check',
          recordIds: [d.id, ...(baseline ? [baseline.id] : [])],
          text: `${dLabel}: ${revisionNote}`,
        });
      }

      const savings = evaluateSavings(baseline, d, b);
      const repText = formatEnergyWithUnit(val(d, 'reportedEnergy'), val(d, 'energyUnit'), floorArea);
      const dFrom = val(d, 'periodFrom');
      const dTo = val(d, 'periodTo');
      const dDays = val(d, 'reportedDays') !== null ? val(d, 'reportedDays') : periodDays(dFrom, dTo);
      const methodLabel = MEASUREMENT_METHODS[val(d, 'measurementMethod')] || 'Not disclosed';
      const notes = val(d, 'methodologyNotes') || 'No methodology notes recorded';

      const detailLines = [
        `Reported figure: ${repText}`,
        `Reporting period: ${dFrom || '?'} to ${dTo || '?'} (${dDays !== null ? `${dDays} days` : 'duration unknown'}, ${PERIOD_COMPLETENESS[val(d, 'periodCompleteness')] || 'status unknown'})`,
        `Methodology: ${methodLabel}`,
        `Methodology notes: ${notes}`,
      ];

      if (!savings.computable) {
        out.push({
          id: `${d.id}-disclosure`,
          level: 'gap',
          recordIds: [d.id, ...(baseline ? [baseline.id] : [])],
          text: `${dLabel}: ${savings.reason}`,
          calculation: [...detailLines, ...savings.lines.filter((l) => !detailLines.includes(l))],
        });
      } else {
        const direction = savings.savedKwh >= 0 ? 'lower than' : 'higher than';
        const uncommissionedNote = bRetrofits.some((r) => ['sanctioned', 'tendered', 'awarded', 'in_progress'].includes(val(r, 'approvalStatus'))) && commit.commissionedCount === 0
          ? ' Note: no retrofit actions are marked commissioned yet, so this reflects pre-completion energy use.'
          : '';
        out.push({
          id: `${d.id}-disclosure`,
          level: savings.savedKwh < 0 || savings.methodChanged ? 'check' : 'note',
          recordIds: [d.id, baseline.id],
          text: `${dLabel}: reported energy is ${formatNumber(Math.abs(savings.savedKwh), 2)} kWh (${formatNumber(Math.abs(savings.percentChange || 0), 2)}%) ${direction} the "${val(baseline, 'baselineVersion')}" baseline.${uncommissionedNote}`,
          calculation: [...detailLines, ...savings.lines],
        });
      }
    }
  }

  // 3. Overall annual public progress summary with source links (included in packet export)
  if (buildings.length > 0) {
    const summary = buildAnnualProgressSummary(records, { today });
    out.push({
      id: 'annual-public-summary',
      level: 'note',
      recordIds: buildings.map((b) => b.id),
      text: `Annual public progress summary prepared for ${buildings.length} building${buildings.length === 1 ? '' : 's'} with ${summary.sourceLinks.length} linked source reference${summary.sourceLinks.length === 1 ? '' : 's'}.`,
      calculation: summary.text.split('\n').filter((l) => l.trim().length > 0),
    });
  }

  return out;
}

const sourcesList = [
  {
    id: 'bee',
    label: 'Bureau of Energy Efficiency (BEE)',
    url: 'https://beeindia.gov.in/',
    checkedOn: CHECKED,
    covers: 'Energy Conservation Building Code (ECBC), Star Rating Programme for commercial and public buildings, and Accredited Energy Auditor directories.',
  },
  {
    id: 'powermin',
    label: 'Ministry of Power',
    url: 'https://powermin.gov.in/',
    checkedOn: CHECKED,
    covers: 'National energy efficiency policy, Energy Conservation Act implementation, and public-sector energy efficiency programmes.',
  },
  {
    id: 'cpwd',
    label: 'Central Public Works Department (CPWD)',
    url: 'https://cpwd.gov.in/',
    checkedOn: CHECKED,
    covers: 'Central government building engineering standards, maintenance circulars, and energy-efficiency retrofit work manuals.',
  },
  {
    id: 'eprocure',
    label: 'Central Public Procurement Portal (CPPP)',
    url: 'https://eprocure.gov.in/',
    checkedOn: CHECKED,
    covers: 'Published government tender notices, corrigenda, and award summaries for public works including building retrofits.',
  },
  {
    id: 'indiacode',
    label: 'India Code',
    url: 'https://indiacode.gov.in/',
    checkedOn: CHECKED,
    covers: 'The Energy Conservation Act, 2001 (as amended) and the Right to Information Act, 2005.',
  },
  {
    id: 'cpgrams',
    label: 'CPGRAMS public grievance portal',
    url: 'https://pgportal.gov.in/',
    checkedOn: CHECKED,
    covers: 'Public grievance escalation to central ministries and departments when disclosed retrofit commitments or energy reports are missing.',
  },
];

export default {
  slug: 'public-building-energy-audit-register',
  issue: 3199,
  title: 'Public-building energy-audit disclosure and retrofit-commitment progress register',
  summary: 'Index published energy audits, baselines, proposed recommendations, approved retrofit budgets and work orders, and annual energy-performance disclosures for government buildings. Normalizes units with methodology notes, avoids calculating savings when baselines or meter periods are incomplete, and exports an annual public progress summary with source links.',
  jurisdiction: 'India: Central, State, and municipal public buildings covered by energy-audit disclosures, BEE Star Rating / ECBC programmes, or public-works retrofit tenders. Specific disclosure rules differ by State Designated Agency and owning department.',
  reviewNote: 'This register organizes published audit, tender, and meter records without certifying engineering savings or alleging fault. Keep official source URLs and document references attached; nothing you enter is sent anywhere.',
  intro: [
    'Public buildings often release energy audit summaries or efficiency pledges without linking which recommendations received budget sanction, which tenders were awarded, and what energy use was actually measured afterward.',
    'Use this register to index each building asset, record its audit baseline and proposed improvements separately from approved retrofit work orders, log follow-up disclosures with exact units, dates, and methodology notes, and export a factual annual progress summary with source links.',
  ],
  persistence: 'device',
  evidence: true,
  evidenceNote: 'Optionally attach photos of public noticeboard energy displays or audit cover sheets; GPS and camera metadata are stripped automatically and never saved.',
  findingsNote: 'Worked out strictly from entered audit, tender, and meter records. Where baseline figures, measurement methods, or full annual meter periods are missing, savings calculations are withheld with the exact reason.',
  questionsTitle: 'Find which disclosure or public-works office holds the records',
  questionsNote: 'Answers stay on this page only and help identify where to look for missing audit, tender, or energy-meter records.',
  questions: [
    {
      id: 'buildingOwner',
      text: 'Which authority owns or maintains the public building?',
      options: [
        { id: 'central', label: 'Central ministry / CPWD / central autonomous body' },
        { id: 'state', label: 'State department / State PWD' },
        { id: 'municipal', label: 'Municipal corporation / urban local body' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
    {
      id: 'missingRecord',
      text: 'Which disclosure record is currently missing or incomplete?',
      options: [
        { id: 'audit', label: 'Published energy audit report or baseline methodology' },
        { id: 'retrofit', label: 'Budget sanction, tender, or retrofit work-order status' },
        { id: 'meter', label: 'Annual post-retrofit energy-performance disclosure' },
        { id: 'unsure', label: 'Not sure' },
      ],
    },
  ],
  route(answers) {
    const owner = answers.buildingOwner;
    const missing = answers.missingRecord;
    const uncertain = !owner || !missing || owner === 'unsure' || missing === 'unsure';
    if (uncertain) {
      return {
        uncertain: true,
        title: 'Confirm the owning engineering wing and disclosure office',
        text: 'Because the building owner or missing record type is not yet settled, check the building plaque or utility consumer bill to identify the owning department (CPWD, State PWD, or municipal engineering wing) and its Public Information Officer.',
        reasons: ['Check whether the building appears on the BEE Star Rating portal or the department annual report.', 'File an RTI request with the building-owning department for the audit summary, sanction order, and 12-month electricity bills.'],
      };
    }
    const office = owner === 'central'
      ? 'CPWD / owning central ministry engineering division'
      : owner === 'state'
        ? 'State PWD / State Designated Agency (SDA)'
        : 'Municipal engineering / electrical division';
    const askFor = missing === 'audit'
      ? 'the full energy audit report, baseline period, and measurement methodology'
      : missing === 'retrofit'
        ? 'administrative sanction orders, tender references on eProcure/State e-Procurement, and work completion certificates'
        : '12 consecutive monthly electricity/fuel bills or BMS meter summaries with normalization notes';
    return {
      uncertain: false,
      title: `Approach ${office}`,
      text: `Request ${askFor} from the ${office}. If not proactively published under Section 4 of the RTI Act, request copies from the department Public Information Officer (PIO).`,
      reasons: [`Owning agency: ${office}`, `Target record: ${askFor}`],
    };
  },
  sections: [
    {
      id: 'methodology',
      title: 'How baselines, units, and savings are handled',
      paragraphs: [
        'Energy figures are normalized only across directly convertible units (kWh, MWh, GWh, and GJ via 1 GJ = 277.778 kWh). Energy Performance Index figures (kWh/m²/yr) are converted to total kWh only when the building floor area in m² is entered.',
        'Savings are never calculated when the baseline energy, baseline period, reported period, or measurement methodology is missing, marked estimated, or covers an incomplete meter period (under 360 days).',
      ],
      items: [
        'Proposed recommendations from an audit are indexed separately from approved retrofit actions so unapproved pledges are never counted as funded commitments.',
        'Re-baselined audits are tracked chronologically; disclosures can link to a specific baseline version and flag when a newer baseline revision exists.',
        'Duplicate building keys or same-name buildings in the same district are flagged so asset totals are not double-counted.',
      ],
    },
  ],
  provenance: [
    { id: 'auditReport', label: 'Published energy audit report' },
    { id: 'tenderPortal', label: 'Government tender / sanction / work-order record' },
    { id: 'energyDisclosure', label: 'Published energy-performance / BEE disclosure' },
    { id: 'rtiReply', label: 'Official letter or RTI Act reply' },
    { id: 'siteNote', label: 'Noticeboard or site observation' },
    { id: 'verbal', label: 'Told verbally, no written document' },
  ],
  sources: sourcesList,
  steps: [
    {
      title: 'Index the building asset',
      what: 'Record the unique building key, official name, city/district, owning department, asset code, floor area (m²), and portal URL.',
      who: 'BEE Star Rating portal or owning department directory',
      sources: ['bee', 'cpwd'],
    },
    {
      title: 'Enter the published energy audit and baseline',
      what: 'Copy the audit date, accredited auditor or agency, baseline version, baseline period, energy figure with unit, measurement methodology, and stated recommendations.',
      who: 'BEE Accredited Energy Auditor report or department disclosure',
      sources: ['bee', 'powermin'],
    },
    {
      title: 'Separate proposed recommendations from approved retrofits',
      what: 'Index each proposed ECM separately, then enter sanctioned budgets, tender references, work-order status, and completion dates only for approved retrofit actions.',
      who: 'CPPP / State e-procurement portal and sanction orders',
      sources: ['eprocure', 'cpwd'],
    },
    {
      title: 'Log follow-up energy disclosures and export summary',
      what: 'Enter reported consumption with units, exact meter period dates, completeness status, and methodology notes; export the annual public progress summary with source links or request missing records under RTI / CPGRAMS.',
      who: 'Owning department PIO or CPGRAMS',
      sources: ['indiacode', 'cpgrams'],
    },
  ],
  checklists: [
    {
      id: 'disclosure',
      title: 'Public-building energy disclosure verification checklist',
      note: 'Verify official document references before exporting an annual public summary.',
      items: [
        'Building unique asset code, floor area (m²), and owning department verified',
        'Published audit report date, auditor accreditation, and baseline period recorded',
        'Measurement methodology and boundary/weather/DG-set notes copied',
        'Proposed audit recommendations separated from sanctioned/tendered retrofit actions',
        'Full 12-month post-retrofit meter period and source links attached',
      ],
    },
  ],
  glossary: [
    { term: 'Energy Performance Index (EPI)', meaning: 'Annual energy consumption divided by total built-up floor area, usually expressed in kWh/m²/yr.' },
    { term: 'Baseline energy', meaning: 'Verified pre-retrofit energy consumption over a defined reference period used to evaluate efficiency progress.' },
    { term: 'Energy Conservation Measure (ECM)', meaning: 'A specific proposed technical or operational improvement listed in an energy audit.' },
    { term: 'M&V (Measurement and Verification)', meaning: 'Structured protocol (such as IPMVP) for measuring actual energy performance after retrofit commissioning.' },
    { term: 'Sanctioned budget vs. proposed estimate', meaning: 'Approved financial sanction / tender allocation as distinct from an auditor\'s preliminary cost estimate.' },
  ],
  recordTypes: [
    {
      id: 'building',
      label: 'Public building asset',
      plural: 'public building assets',
      description: 'Use a unique Building Key (for example, BLDG-DEL-001) so same-name buildings or annexes stay separate.',
      provenance: ['energyDisclosure', 'auditReport', 'tenderPortal', 'rtiReply', 'siteNote'],
      dates: [{ field: 'checkedOn', label: 'Building record checked online' }],
      summary: (r) => `${val(r, 'buildingName') || '?'} (${val(r, 'buildingKey') || '?'})`,
      fields: [
        { id: 'buildingKey', label: 'Building key (unique code)', kind: 'ref', required: true, maxLength: 40 },
        { id: 'buildingName', label: 'Official building name', kind: 'text', required: true, maxLength: 120 },
        { id: 'buildingType', label: 'Building type', kind: 'select', options: Object.entries(BUILDING_TYPES).map(([id, label]) => ({ id, label })) },
        { id: 'department', label: 'Owning department or agency', kind: 'text', maxLength: 120, states: ['unknown'] },
        { id: 'cityDistrict', label: 'City or district', kind: 'text', required: true, maxLength: 80 },
        { id: 'assetCode', label: 'Official asset or utility consumer code', kind: 'ref', maxLength: 60, states: ['unknown', 'blank'] },
        { id: 'floorAreaSqm', label: 'Built-up floor area', kind: 'number', min: 0, unit: 'm²', states: ['unknown', 'blank'] },
        { id: 'sourceUrl', label: 'Official portal or disclosure URL', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Online disclosure checked on', kind: 'date', states: ['unknown', 'na'] },
        { id: 'note', label: 'Your private note', kind: 'longtext', private: true, help: 'Kept on this browser only and excluded from exported summaries.' },
      ],
    },
    {
      id: 'audit',
      label: 'Energy audit and baseline',
      plural: 'energy audits and baselines',
      description: 'Index each published audit and baseline version. A re-baselined audit is a new entry with its own version label.',
      provenance: ['auditReport', 'energyDisclosure', 'rtiReply', 'siteNote', 'verbal'],
      dates: [{ field: 'auditDate', label: 'Energy audit published' }, { field: 'baselinePeriodTo', label: 'Baseline period ended' }],
      compare: true,
      compareNote: 'Compare two audit or baseline versions side by side.',
      summary: (r) => `${val(r, 'buildingKey') || '?'}: ${val(r, 'baselineVersion') || val(r, 'auditRef') || 'Audit'}`,
      fields: [
        { id: 'buildingKey', label: 'Building key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'auditRef', label: 'Audit report reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'auditDate', label: 'Audit date', kind: 'date', states: ['unknown'] },
        { id: 'auditorName', label: 'Auditor or auditing agency', kind: 'text', maxLength: 140, states: ['unknown', 'blank'] },
        { id: 'auditorAccreditation', label: 'Auditor accreditation', kind: 'select', states: ['unknown', 'na'], options: Object.entries(AUDITOR_ACCREDITATION).map(([id, label]) => ({ id, label })) },
        { id: 'baselineVersion', label: 'Baseline version label', kind: 'text', required: true, maxLength: 80 },
        { id: 'baselineStatus', label: 'Baseline status', kind: 'select', options: Object.entries(BASELINE_STATUS).map(([id, label]) => ({ id, label })) },
        { id: 'baselinePeriodFrom', label: 'Baseline period start', kind: 'date', states: ['unknown', 'blank'] },
        { id: 'baselinePeriodTo', label: 'Baseline period end', kind: 'date', states: ['unknown', 'blank'] },
        { id: 'baselineEnergy', label: 'Baseline energy figure', kind: 'number', min: 0, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'baselineUnit', label: 'Baseline energy unit', kind: 'select', states: ['unknown', 'na'], options: Object.entries(ENERGY_UNITS).map(([id, label]) => ({ id, label })) },
        { id: 'measurementMethod', label: 'Baseline measurement methodology', kind: 'select', states: ['unknown', 'blank'], options: Object.entries(MEASUREMENT_METHODS).map(([id, label]) => ({ id, label })) },
        { id: 'methodologyNotes', label: 'Methodology and boundary notes', kind: 'longtext', states: ['unknown', 'blank'] },
        { id: 'statedRecommendations', label: 'Stated recommendations summary', kind: 'longtext', states: ['unknown', 'blank'] },
        { id: 'proposedEstSavingsPct', label: 'Proposed audit savings estimate', kind: 'number', min: 0, max: 100, unit: '%', states: ['unknown', 'blank', 'na'] },
        { id: 'proposedEstCost', label: 'Proposed total estimated cost', kind: 'money', states: ['unknown', 'blank', 'na'] },
        { id: 'sourceDocRef', label: 'Audit source URL or citation', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
      ],
    },
    {
      id: 'recommendation',
      label: 'Proposed audit recommendation',
      plural: 'proposed audit recommendations',
      description: 'Recommendations proposed in the audit report (tracked separately from approved retrofit actions).',
      provenance: ['auditReport', 'rtiReply', 'siteNote', 'verbal'],
      summary: (r) => `${val(r, 'recCode') || '?'}: ${val(r, 'description') || '?'}`,
      fields: [
        { id: 'buildingKey', label: 'Building key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'auditRef', label: 'Audit report reference', kind: 'ref', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'recCode', label: 'Recommendation code (e.g. ECM-01)', kind: 'ref', required: true, maxLength: 40 },
        { id: 'measureCategory', label: 'Measure category', kind: 'select', options: Object.entries(MEASURE_CATEGORIES).map(([id, label]) => ({ id, label })) },
        { id: 'description', label: 'Proposed recommendation', kind: 'text', required: true, maxLength: 200 },
        { id: 'estimatedCost', label: 'Audit-estimated cost', kind: 'money', states: ['unknown', 'blank', 'na'] },
        { id: 'estimatedSavings', label: 'Audit-estimated annual savings', kind: 'number', min: 0, states: ['unknown', 'blank', 'na'] },
        { id: 'savingsUnit', label: 'Estimated savings unit', kind: 'select', states: ['unknown', 'na'], options: Object.entries(SAVINGS_UNITS).map(([id, label]) => ({ id, label })) },
        { id: 'paybackYears', label: 'Estimated simple payback', kind: 'number', min: 0, unit: 'years', states: ['unknown', 'blank', 'na'] },
        { id: 'sourcePage', label: 'Audit page or table reference', kind: 'text', maxLength: 80, states: ['unknown', 'blank'] },
      ],
    },
    {
      id: 'retrofit',
      label: 'Approved retrofit action',
      plural: 'approved retrofit actions',
      description: 'Sanctioned budgets, tenders, and work orders actually approved or carried out.',
      provenance: ['tenderPortal', 'rtiReply', 'energyDisclosure', 'siteNote', 'verbal'],
      dates: [
        { field: 'sanctionedOn', label: 'Retrofit budget sanctioned' },
        { field: 'tenderPublishedOn', label: 'Retrofit tender published' },
        { field: 'completedOn', label: 'Retrofit commissioned' },
      ],
      summary: (r) => `${val(r, 'actionRef') || '?'}: ${val(r, 'title') || '?'}`,
      fields: [
        { id: 'buildingKey', label: 'Building key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'linkedRecCode', label: 'Linked recommendation code', kind: 'ref', maxLength: 40, states: ['unknown', 'na', 'blank'] },
        { id: 'actionRef', label: 'Sanction, tender, or work-order reference', kind: 'ref', required: true, maxLength: 80 },
        { id: 'title', label: 'Approved retrofit scope', kind: 'text', required: true, maxLength: 200 },
        { id: 'approvalStatus', label: 'Implementation status', kind: 'select', options: Object.entries(RETROFIT_STATUS).map(([id, label]) => ({ id, label })) },
        { id: 'sanctionedOn', label: 'Sanctioned on', kind: 'date', states: ['unknown', 'blank'] },
        { id: 'tenderPublishedOn', label: 'Tender published on', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'targetCompletionOn', label: 'Target completion date', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'completedOn', label: 'Actual completion date', kind: 'date', states: ['unknown', 'blank', 'na'] },
        { id: 'approvedBudget', label: 'Approved / sanctioned budget', kind: 'money', states: ['unknown', 'blank'] },
        { id: 'awardedSpend', label: 'Awarded contract or reported spend', kind: 'money', states: ['unknown', 'blank', 'na'] },
        { id: 'fundingSource', label: 'Funding source', kind: 'select', states: ['unknown', 'blank'], options: Object.entries(FUNDING_SOURCES).map(([id, label]) => ({ id, label })) },
        { id: 'sourceUrl', label: 'Tender or work-order source URL/citation', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
      ],
    },
    {
      id: 'disclosure',
      label: 'Energy-performance disclosure',
      plural: 'energy-performance disclosures',
      description: 'Annual or periodic measured energy figures with units, reporting period, and methodology notes.',
      provenance: ['energyDisclosure', 'auditReport', 'rtiReply', 'siteNote', 'verbal'],
      dates: [{ field: 'periodFrom', label: 'Disclosure period started' }, { field: 'periodTo', label: 'Disclosure period ended' }],
      compare: true,
      compareNote: 'Compare two reporting periods side by side.',
      summary: (r) => `${val(r, 'buildingKey') || '?'}: ${val(r, 'disclosureYear') || 'Disclosure'}`,
      fields: [
        { id: 'buildingKey', label: 'Building key', kind: 'ref', required: true, maxLength: 40 },
        { id: 'disclosureYear', label: 'Reporting year / cycle', kind: 'text', required: true, maxLength: 40 },
        { id: 'linkedBaseline', label: 'Baseline version compared against', kind: 'text', maxLength: 80, states: ['unknown', 'blank'] },
        { id: 'periodFrom', label: 'Meter period start', kind: 'date', states: ['unknown', 'blank'] },
        { id: 'periodTo', label: 'Meter period end', kind: 'date', states: ['unknown', 'blank'] },
        { id: 'reportedDays', label: 'Explicit meter days (if partial)', kind: 'number', min: 1, max: 731, unit: 'days', states: ['unknown', 'na'] },
        { id: 'periodCompleteness', label: 'Meter period completeness', kind: 'select', options: Object.entries(PERIOD_COMPLETENESS).map(([id, label]) => ({ id, label })) },
        { id: 'reportedEnergy', label: 'Reported energy figure', kind: 'number', min: 0, states: ['unknown', 'blank', 'unreadable'] },
        { id: 'energyUnit', label: 'Reported energy unit', kind: 'select', states: ['unknown', 'na'], options: Object.entries(ENERGY_UNITS).map(([id, label]) => ({ id, label })) },
        { id: 'measurementMethod', label: 'Measurement methodology', kind: 'select', states: ['unknown', 'blank'], options: Object.entries(MEASUREMENT_METHODS).map(([id, label]) => ({ id, label })) },
        { id: 'methodologyNotes', label: 'Methodology and normalization notes', kind: 'longtext', states: ['unknown', 'blank'] },
        { id: 'sourceDocRef', label: 'Disclosure source URL or citation', kind: 'text', maxLength: 300, states: ['unknown', 'blank'] },
        { id: 'checkedOn', label: 'Checked online on', kind: 'date', states: ['unknown', 'na'] },
      ],
    },
  ],
  analyse: analyseEnergyAuditRegister,
  example: {
    title: 'an invented district secretariat building with a published audit, one approved LED/chiller retrofit, one unapproved solar proposal, and a follow-up disclosure',
    today: CHECKED,
    records: [
      {
        type: 'building',
        provenance: 'energyDisclosure',
        values: {
          buildingKey: 'BLDG-EX-01',
          buildingName: 'Example District Secretariat Complex',
          buildingType: 'secretariat',
          department: 'Example State PWD Electrical Division',
          cityDistrict: 'Example District',
          assetCode: 'PWD-EX-1042',
          floorAreaSqm: '12,000',
          sourceUrl: 'https://beeindia.gov.in/',
          checkedOn: '2026-11-20',
        },
      },
      {
        type: 'audit',
        provenance: 'auditReport',
        values: {
          buildingKey: 'BLDG-EX-01',
          auditRef: 'AUD-EX-2024-07',
          auditDate: '2024-05-15',
          auditorName: 'Example Accredited Energy Auditors',
          auditorAccreditation: 'beeAea',
          baselineVersion: 'FY 2023-24 baseline',
          baselineStatus: 'established',
          baselinePeriodFrom: '2023-04-01',
          baselinePeriodTo: '2024-03-31',
          baselineEnergy: '1,440',
          baselineUnit: 'mwh',
          measurementMethod: 'utility_bills',
          methodologyNotes: 'Covers main HT utility meter and DG backup sub-meter across all 5 floors; excludes canteen tenant meter.',
          statedRecommendations: '1) Replace 1,200 fluorescent fixtures with LEDs; 2) Install VFDs on HVAC secondary pumps; 3) 100 kWp rooftop solar PV.',
          proposedEstSavingsPct: '18',
          proposedEstCost: '48,00,000.00',
          sourceDocRef: 'https://powermin.gov.in/',
          checkedOn: '2026-11-20',
        },
      },
      {
        type: 'recommendation',
        provenance: 'auditReport',
        values: {
          buildingKey: 'BLDG-EX-01',
          auditRef: 'AUD-EX-2024-07',
          recCode: 'ECM-01',
          measureCategory: 'lighting',
          description: 'LED lighting and occupancy sensors in corridors',
          estimatedCost: '18,00,000.00',
          estimatedSavings: '150',
          savingsUnit: 'mwh',
          paybackYears: '1.8',
          sourcePage: 'Page 14, Table 3.1',
        },
      },
      {
        type: 'recommendation',
        provenance: 'auditReport',
        values: {
          buildingKey: 'BLDG-EX-01',
          auditRef: 'AUD-EX-2024-07',
          recCode: 'ECM-02',
          measureCategory: 'solar',
          description: '100 kWp grid-connected rooftop solar PV array',
          estimatedCost: '30,00,000.00',
          estimatedSavings: '130',
          savingsUnit: 'mwh',
          paybackYears: '3.6',
          sourcePage: 'Page 18, Table 3.4',
        },
      },
      {
        type: 'retrofit',
        provenance: 'tenderPortal',
        values: {
          buildingKey: 'BLDG-EX-01',
          linkedRecCode: 'ECM-01',
          actionRef: 'TND-PWD-2025-19',
          title: 'LED lighting replacement and corridor occupancy sensors',
          approvalStatus: 'commissioned',
          sanctionedOn: '2024-09-10',
          tenderPublishedOn: '2024-10-05',
          targetCompletionOn: '2025-03-15',
          completedOn: '2025-03-10',
          approvedBudget: '18,50,000.00',
          awardedSpend: '17,90,000.00',
          fundingSource: 'budget',
          sourceUrl: 'https://eprocure.gov.in/',
          checkedOn: '2026-11-20',
        },
      },
      {
        type: 'disclosure',
        provenance: 'energyDisclosure',
        values: {
          buildingKey: 'BLDG-EX-01',
          disclosureYear: 'FY 2025-26',
          linkedBaseline: 'FY 2023-24 baseline',
          periodFrom: '2025-04-01',
          periodTo: '2026-03-31',
          reportedDays: { state: 'na' },
          periodCompleteness: 'complete',
          reportedEnergy: '1,260,000',
          energyUnit: 'kwh',
          measurementMethod: 'utility_bills',
          methodologyNotes: 'Same HT meter boundary as FY 2023-24 baseline; full 365-day billing cycle verified.',
          sourceDocRef: 'https://beeindia.gov.in/',
          checkedOn: '2026-11-20',
        },
      },
    ],
  },
};
