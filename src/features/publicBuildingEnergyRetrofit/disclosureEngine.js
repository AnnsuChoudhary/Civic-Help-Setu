/**
 * @file disclosureEngine.js
 * @description Project evidence graph linker, energy-unit converter, strict verified
 * savings guard, projected vs. measured separation, official/derived/public-submission
 * isolation, filters, low-bandwidth brief builder, and formula-safe exports (#5607).
 */

import {
  DATA_LAYERS,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  DOCUMENT_KIND_LABELS,
  DOCUMENT_KIND_ORDER,
  ENERGY_UNITS,
  HEALTH_STATES,
  MEASUREMENT_METHODOLOGIES,
  MIN_ANNUAL_PERIOD_DAYS,
  OUT_OF_SCOPE_NOTICE,
  VERIFIABLE_METHODOLOGIES,
  inclusivePeriodDays,
  isValidIsoDate,
} from './schemas.js';
import { assessDocumentHealth, detectDuplicateLocations } from './ingestion.js';
import { ROLES, buildExportEnvelope, csvSafeCell, isOfficialGovernmentUrl } from './privacy.js';

export function formatInr(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Not disclosed';
  return `INR ${Math.round(value).toLocaleString('en-IN')}`;
}

export function formatNumber(value, decimals = 0) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Not disclosed';
  return value.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Exact Watt-hour conversion so kWh, MWh, GWh, GJ, and EPI (kWh/m²/yr with floorAreaSqm)
 * compare deterministically without floating-point unit drift.
 */
export function toWattHours(value, unit, floorAreaSqm = null) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
  switch (unit) {
    case 'kwh':
      return Math.round(value * 1000);
    case 'mwh':
      return Math.round(value * 1_000_000);
    case 'gwh':
      return Math.round(value * 1_000_000_000);
    case 'gj':
      return Math.round((value * 1_000_000) / 3.6);
    case 'kwh_per_sqm':
      if (typeof floorAreaSqm !== 'number' || !Number.isFinite(floorAreaSqm) || floorAreaSqm <= 0) {
        return null;
      }
      return Math.round(value * floorAreaSqm * 1000);
    default:
      return null;
  }
}

export function toKwh(value, unit, floorAreaSqm = null) {
  const wh = toWattHours(value, unit, floorAreaSqm);
  return wh === null ? null : wh / 1000;
}

export function formatEnergyReading(value, unit, floorAreaSqm = null) {
  if (typeof value !== 'number' || !Number.isFinite(value) || !unit) return 'Not disclosed';
  const label = ENERGY_UNITS[unit] || unit;
  const kwh = toKwh(value, unit, floorAreaSqm);
  if (unit === 'kwh' || kwh === null) return `${formatNumber(value, value % 1 ? 1 : 0)} ${label}`;
  return `${formatNumber(value, value % 1 ? 1 : 0)} ${label} (${formatNumber(kwh, 0)} kWh eq.)`;
}

export function buildSourceCitation(doc) {
  if (!doc || !doc.provenance) {
    return {
      documentId: doc?.id || 'missing',
      referenceNumber: 'UNLINKED',
      sourceName: 'Missing source citation',
      sourceUrl: '',
      publishedAt: null,
      retrievedAt: '',
      lastVerifiedDate: '',
      documentVersion: null,
      checksum: '',
      retrievalStatus: 'missing_provenance',
      effectiveFrom: null,
      effectiveTo: null,
    };
  }
  return {
    documentId: doc.id,
    referenceNumber: doc.provenance.referenceNumber || doc.referenceNumber || doc.id,
    sourceName: doc.provenance.sourceName || 'Official source',
    sourceUrl: doc.provenance.sourceUrl || '',
    publishedAt: doc.provenance.publishedAt || null,
    retrievedAt: doc.provenance.retrievedAt || '',
    lastVerifiedDate: doc.provenance.lastVerifiedDate || '',
    documentVersion: doc.version ?? doc.provenance.documentVersion ?? 1,
    checksum: doc.provenance.checksum || '',
    retrievalStatus: doc.provenance.retrievalStatus || 'verified',
    availabilityNote: doc.provenance.availabilityNote || '',
    effectiveFrom: doc.effectivePeriod?.effectiveFrom || null,
    effectiveTo: doc.effectivePeriod?.effectiveTo || null,
  };
}

/**
 * Evaluates projected vs. measured savings separately.
 * Measured savings are strictly withheld unless baseline, full measurement period,
 * verifiable methodology, healthy non-conflicting status, and source links are all present.
 */
export function evaluateProjectSavings({
  audits = [],
  performanceReports = [],
  location = null,
  conflicts = [],
  referenceDate = DEFAULT_REFERENCE_DATE,
}) {
  const orderedAudits = [...audits].sort((a, b) => (a.version - b.version) || a.id.localeCompare(b.id));
  const latestAudit = orderedAudits.at(-1) || null;
  const orderedReports = [...performanceReports].sort((a, b) =>
    String(a.effectivePeriod?.effectiveFrom || '').localeCompare(String(b.effectivePeriod?.effectiveFrom || '')) ||
    (a.version - b.version),
  );
  const latestReport = orderedReports.at(-1) || null;

  const floorAreaSqm = location?.floorAreaSqm ?? null;

  // 1. Projected savings (always sourced strictly from energy audit, never blended with measured)
  let projectedSavings = {
    dataLayer: DATA_LAYERS.OFFICIAL,
    kind: 'projected',
    available: false,
    value: null,
    unit: null,
    kwhEquivalent: null,
    percent: null,
    methodology: latestAudit?.methodology || 'missing',
    methodologyLabel: MEASUREMENT_METHODOLOGIES[latestAudit?.methodology || 'missing'] || 'Not disclosed',
    baselineConsumption: latestAudit?.baselineConsumption ?? null,
    baselineUnit: latestAudit?.energyUnit || null,
    baselinePeriod: latestAudit?.baselinePeriod || null,
    sourceCitation: latestAudit ? buildSourceCitation(latestAudit) : null,
  };

  if (latestAudit && typeof latestAudit.projectedSavingsValue === 'number' && latestAudit.projectedSavingsValue >= 0) {
    projectedSavings = {
      ...projectedSavings,
      available: true,
      value: latestAudit.projectedSavingsValue,
      unit: latestAudit.projectedSavingsUnit || latestAudit.energyUnit || 'kwh',
      kwhEquivalent: toKwh(
        latestAudit.projectedSavingsValue,
        latestAudit.projectedSavingsUnit || latestAudit.energyUnit,
        floorAreaSqm,
      ),
      percent: latestAudit.projectedSavingsPct ?? null,
    };
  }

  // 2. Measured savings (strictly derived indicator gated by baseline + period + methodology + health + links)
  if (!latestReport) {
    return {
      projectedSavings,
      measuredSavings: {
        dataLayer: DATA_LAYERS.DERIVED,
        isOfficialFact: false,
        kind: 'measured',
        displayAllowed: false,
        status: 'no_report',
        withheldReasons: ['No post-retrofit performance report has been published or linked yet.'],
        baselineKwh: latestAudit ? toKwh(latestAudit.baselineConsumption, latestAudit.energyUnit, floorAreaSqm) : null,
        measuredKwh: null,
        savedKwh: null,
        savedPct: null,
        period: null,
        methodology: null,
        methodologyLabel: null,
        baselineCitation: latestAudit ? buildSourceCitation(latestAudit) : null,
        reportCitation: null,
        isStale: false,
      },
    };
  }

  const linkedBaseline =
    orderedAudits.find((a) => a.id === latestReport.linkedBaselineDocId) ||
    latestAudit;

  const withheldReasons = [];
  const baselineHealth = linkedBaseline
    ? assessDocumentHealth(linkedBaseline, conflicts, referenceDate)
    : { state: HEALTH_STATES.MISSING_PROVENANCE, reasons: ['No linked baseline audit document found.'] };
  const reportHealth = assessDocumentHealth(latestReport, conflicts, referenceDate);

  if (!linkedBaseline) {
    withheldReasons.push('Missing linked energy audit baseline document.');
  } else {
    if (
      typeof linkedBaseline.baselineConsumption !== 'number' ||
      !Number.isFinite(linkedBaseline.baselineConsumption) ||
      linkedBaseline.baselineConsumption <= 0
    ) {
      withheldReasons.push('Baseline consumption figure is missing or zero in the energy audit.');
    }
    if (!linkedBaseline.baselinePeriod?.from || !linkedBaseline.baselinePeriod?.to) {
      withheldReasons.push('Baseline consumption period dates are incomplete.');
    }
    if (!VERIFIABLE_METHODOLOGIES.includes(linkedBaseline.methodology)) {
      withheldReasons.push(
        `Baseline measurement methodology ("${linkedBaseline.methodology || 'missing'}") does not establish a verifiable baseline.`,
      );
    }
    if (!isOfficialGovernmentUrl(linkedBaseline.provenance?.sourceUrl) || !isValidIsoDate(linkedBaseline.provenance?.lastVerifiedDate)) {
      withheldReasons.push('Baseline audit lacks an official source link or last-verified date.');
    }
  }

  const period = latestReport.measurementPeriod || {};
  const computedDays = period.from && period.to ? inclusivePeriodDays(period.from, period.to) : null;
  const effectiveDays = computedDays ?? period.days ?? null;

  if (!period.from || !period.to || effectiveDays === null) {
    withheldReasons.push('Post-retrofit measurement period start/end dates are missing or invalid.');
  } else if (effectiveDays < MIN_ANNUAL_PERIOD_DAYS) {
    withheldReasons.push(
      `Measurement period spans ${effectiveDays} days; at least ${MIN_ANNUAL_PERIOD_DAYS} days are required before reporting annual verified savings.`,
    );
  }
  if (period.completeness !== 'complete') {
    withheldReasons.push(
      `Measurement period completeness is "${period.completeness || 'missing'}" rather than "complete".`,
    );
  }
  if (!VERIFIABLE_METHODOLOGIES.includes(latestReport.methodology)) {
    withheldReasons.push(
      `Post-retrofit methodology ("${latestReport.methodology || 'missing'}") is estimated or undisclosed; measured savings require metered/M&V methodology.`,
    );
  }
  if (!isOfficialGovernmentUrl(latestReport.provenance?.sourceUrl) || !isValidIsoDate(latestReport.provenance?.lastVerifiedDate)) {
    withheldReasons.push('Post-retrofit performance report lacks an official source link or last-verified date.');
  }

  if (baselineHealth.state === HEALTH_STATES.CONFLICTING || reportHealth.state === HEALTH_STATES.CONFLICTING) {
    withheldReasons.push('Active official record conflict prevents calculating derived savings.');
  }
  if (baselineHealth.state === HEALTH_STATES.UNAVAILABLE || reportHealth.state === HEALTH_STATES.UNAVAILABLE) {
    withheldReasons.push('Linked official source is currently unavailable or withdrawn.');
  }

  const baselineKwh = linkedBaseline
    ? toKwh(linkedBaseline.baselineConsumption, linkedBaseline.energyUnit, floorAreaSqm)
    : null;
  const measuredKwh = toKwh(latestReport.measuredConsumption, latestReport.energyUnit, floorAreaSqm);

  if (linkedBaseline && baselineKwh === null) {
    withheldReasons.push('Baseline unit could not be normalized to kWh (check floor area for kWh/m²/yr).');
  }
  if (measuredKwh === null) {
    withheldReasons.push('Post-retrofit measured consumption is missing or cannot be normalized to kWh.');
  }

  const displayAllowed = withheldReasons.length === 0;
  const savedKwh = displayAllowed ? Math.round((baselineKwh - measuredKwh) * 100) / 100 : null;
  const savedPct =
    displayAllowed && baselineKwh > 0
      ? Math.round(((baselineKwh - measuredKwh) / baselineKwh) * 1000) / 10
      : null;

  const isStale =
    baselineHealth.state === HEALTH_STATES.STALE || reportHealth.state === HEALTH_STATES.STALE;

  let status = 'withheld_incomplete';
  if (displayAllowed) {
    status = isStale ? 'verified_stale' : 'verified_measured';
  } else if (
    baselineHealth.state === HEALTH_STATES.CONFLICTING ||
    reportHealth.state === HEALTH_STATES.CONFLICTING
  ) {
    status = 'withheld_conflict';
  } else if (
    baselineHealth.state === HEALTH_STATES.UNAVAILABLE ||
    reportHealth.state === HEALTH_STATES.UNAVAILABLE
  ) {
    status = 'withheld_unavailable';
  }

  return {
    projectedSavings,
    measuredSavings: {
      dataLayer: DATA_LAYERS.DERIVED,
      isOfficialFact: false,
      kind: 'measured',
      displayAllowed,
      status,
      isStale,
      withheldReasons,
      baselineKwh,
      measuredKwh,
      savedKwh,
      savedPct,
      period: period.from && period.to ? { from: period.from, to: period.to, days: effectiveDays, completeness: period.completeness } : null,
      methodology: latestReport.methodology,
      methodologyLabel: MEASUREMENT_METHODOLOGIES[latestReport.methodology] || 'Not disclosed',
      methodologyNote: latestReport.methodologyNote || '',
      normalizedWeatherNote: latestReport.normalizedWeatherNote || '',
      baselineCitation: linkedBaseline ? buildSourceCitation(linkedBaseline) : null,
      reportCitation: buildSourceCitation(latestReport),
    },
  };
}

/**
 * Builds the 5-stage connected evidence graph, timeline, derived indicators,
 * material-claim provenance table, and separated public submissions for every project.
 */
export function buildProjectEvidenceGraphs(dataset, referenceDate = DEFAULT_REFERENCE_DATE) {
  const authoritiesById = new Map((dataset.authorities || []).map((a) => [a.id, a]));
  const locationsById = new Map((dataset.locations || []).map((l) => [l.id, l]));
  const conflicts = dataset.conflicts || [];
  const publicSubmissions = dataset.publicSubmissions || [];
  const moderationQueue = dataset.moderationQueue || [];
  const duplicateLocations = detectDuplicateLocations(dataset.locations || []);

  const graphs = (dataset.projects || []).map((project) => {
    const authority = authoritiesById.get(project.authorityId) || null;
    const location = locationsById.get(project.locationId) || null;
    const docs = (dataset.documents || []).filter((d) => d.projectId === project.id);

    const docsWithHealth = docs.map((doc) => ({
      ...doc,
      health: assessDocumentHealth(doc, conflicts, referenceDate),
      citation: buildSourceCitation(doc),
    }));

    const byKind = Object.fromEntries(DOCUMENT_KIND_ORDER.map((k) => [k, []]));
    for (const d of docsWithHealth) {
      if (byKind[d.documentKind]) byKind[d.documentKind].push(d);
    }

    const stagesLinked = Object.fromEntries(
      DOCUMENT_KIND_ORDER.map((k) => [k, byKind[k].length > 0]),
    );
    const linkedStageCount = Object.values(stagesLinked).filter(Boolean).length;

    const projectConflicts = conflicts.filter((c) => c.projectId === project.id);
    const projectSubmissions = publicSubmissions.filter((s) => s.projectId === project.id);
    const projectModeration = moderationQueue.filter((m) => m.projectId === project.id);

    const healthPriority = [
      HEALTH_STATES.MISSING_PROVENANCE,
      HEALTH_STATES.CONFLICTING,
      HEALTH_STATES.UNAVAILABLE,
      HEALTH_STATES.STALE,
      HEALTH_STATES.REVIEW_DUE_SOON,
      HEALTH_STATES.HEALTHY,
    ];
    let overallHealth = HEALTH_STATES.HEALTHY;
    for (const candidate of healthPriority) {
      if (docsWithHealth.some((d) => d.health.state === candidate)) {
        overallHealth = candidate;
        break;
      }
    }
    if (!docsWithHealth.length) overallHealth = HEALTH_STATES.MISSING_PROVENANCE;

    const savings = evaluateProjectSavings({
      audits: byKind[DOCUMENT_KINDS.ENERGY_AUDIT],
      performanceReports: byKind[DOCUMENT_KINDS.PERFORMANCE_REPORT],
      location,
      conflicts: projectConflicts,
      referenceDate,
    });

    const fundingDocs = byKind[DOCUMENT_KINDS.FUNDING_ORDER];
    const procurementDocs = byKind[DOCUMENT_KINDS.PROCUREMENT];
    const installDocs = byKind[DOCUMENT_KINDS.INSTALLATION_MILESTONE];

    const totalSanctionedInr = fundingDocs.reduce(
      (sum, d) => sum + (typeof d.sanctionedAmountInr === 'number' ? d.sanctionedAmountInr : 0),
      0,
    );
    const totalReleasedInr = fundingDocs.reduce(
      (sum, d) => sum + (typeof d.releasedAmountInr === 'number' ? d.releasedAmountInr : 0),
      0,
    );
    const totalAwardedInr = procurementDocs.reduce(
      (sum, d) => sum + (typeof d.awardedAmountInr === 'number' ? d.awardedAmountInr : 0),
      0,
    );

    const latestCommissioning = installDocs.at(-1) || null;
    const timeline = DOCUMENT_KIND_ORDER.map((kind) => {
      const stageDocs = byKind[kind];
      const latest = stageDocs.at(-1) || null;
      return {
        kind,
        label: DOCUMENT_KIND_LABELS[kind],
        present: Boolean(latest),
        documentCount: stageDocs.length,
        latestDoc: latest,
        effectiveFrom: latest?.effectivePeriod?.effectiveFrom || null,
        effectiveTo: latest?.effectivePeriod?.effectiveTo || null,
        status: latest?.status || 'missing_stage',
        healthState: latest?.health?.state || HEALTH_STATES.MISSING_PROVENANCE,
        versionCount: latest ? (latest.archivedHistory?.length || 0) + 1 : 0,
      };
    });

    // Material claims ledger: every claim exposes provenance + lastVerifiedDate
    const materialClaims = [];
    for (const d of docsWithHealth) {
      let valueDisplay = d.title;
      if (d.documentKind === DOCUMENT_KINDS.ENERGY_AUDIT) {
        valueDisplay = `Baseline: ${formatEnergyReading(d.baselineConsumption, d.energyUnit, location?.floorAreaSqm)} · Projected saving: ${d.projectedSavingsValue != null ? formatEnergyReading(d.projectedSavingsValue, d.projectedSavingsUnit || d.energyUnit, location?.floorAreaSqm) : 'Not listed'}`;
      } else if (d.documentKind === DOCUMENT_KINDS.FUNDING_ORDER) {
        valueDisplay = `Sanctioned: ${formatInr(d.sanctionedAmountInr)} · Released: ${formatInr(d.releasedAmountInr)}`;
      } else if (d.documentKind === DOCUMENT_KINDS.PROCUREMENT) {
        valueDisplay = `Awarded: ${formatInr(d.awardedAmountInr)} · Vendor: ${d.contractorEntity || 'Not listed'}`;
      } else if (d.documentKind === DOCUMENT_KINDS.INSTALLATION_MILESTONE) {
        valueDisplay = `Commissioning: ${d.commissioningStatus || 'unknown'} (${d.commissionedPct ?? 'N/A'}%)`;
      } else if (d.documentKind === DOCUMENT_KINDS.PERFORMANCE_REPORT) {
        valueDisplay = `Measured use: ${formatEnergyReading(d.measuredConsumption, d.energyUnit, location?.floorAreaSqm)} (${d.measurementPeriod?.days ?? '?'}d, ${d.measurementPeriod?.completeness || 'missing'})`;
      }

      materialClaims.push({
        claimId: `${d.id}-claim`,
        dataLayer: DATA_LAYERS.OFFICIAL,
        stage: DOCUMENT_KIND_LABELS[d.documentKind],
        documentKind: d.documentKind,
        valueDisplay,
        methodology: d.methodology ? MEASUREMENT_METHODOLOGIES[d.methodology] || d.methodology : 'Document record',
        sourceName: d.citation.sourceName,
        sourceUrl: d.citation.sourceUrl,
        referenceNumber: d.citation.referenceNumber,
        documentVersion: d.citation.documentVersion,
        checksum: d.citation.checksum,
        retrievedAt: d.citation.retrievedAt,
        lastVerifiedDate: d.citation.lastVerifiedDate,
        healthState: d.health.state,
      });
    }

    if (savings.measuredSavings.displayAllowed) {
      materialClaims.push({
        claimId: `${project.id}-measured-savings`,
        dataLayer: DATA_LAYERS.DERIVED,
        stage: 'Derived Measured Savings',
        documentKind: 'derived_savings',
        valueDisplay: `${formatNumber(savings.measuredSavings.savedKwh, 0)} kWh (${savings.measuredSavings.savedPct}%) over ${savings.measuredSavings.period.days} days`,
        methodology: savings.measuredSavings.methodologyLabel,
        sourceName: `${savings.measuredSavings.baselineCitation?.sourceName || ''} -> ${savings.measuredSavings.reportCitation?.sourceName || ''}`,
        sourceUrl: savings.measuredSavings.reportCitation?.sourceUrl || '',
        referenceNumber: `${savings.measuredSavings.baselineCitation?.referenceNumber || ''} / ${savings.measuredSavings.reportCitation?.referenceNumber || ''}`,
        documentVersion: savings.measuredSavings.reportCitation?.documentVersion || 1,
        checksum: savings.measuredSavings.reportCitation?.checksum || '',
        retrievedAt: savings.measuredSavings.reportCitation?.retrievedAt || '',
        lastVerifiedDate: savings.measuredSavings.reportCitation?.lastVerifiedDate || '',
        healthState: savings.measuredSavings.isStale ? HEALTH_STATES.STALE : HEALTH_STATES.HEALTHY,
      });
    }

    const derivedIndicators = {
      dataLayer: DATA_LAYERS.DERIVED,
      isOfficialFact: false,
      linkedStageCount,
      totalStages: DOCUMENT_KIND_ORDER.length,
      stagesLinked,
      totalSanctionedInr: fundingDocs.length ? totalSanctionedInr : null,
      totalReleasedInr: fundingDocs.length ? totalReleasedInr : null,
      totalAwardedInr: procurementDocs.length ? totalAwardedInr : null,
      unreleasedSanctionInr:
        fundingDocs.length && overallHealth !== HEALTH_STATES.CONFLICTING
          ? Math.max(0, totalSanctionedInr - totalReleasedInr)
          : null,
      commissioningStatus: latestCommissioning?.commissioningStatus || 'missing',
      commissionedPct: latestCommissioning?.commissionedPct ?? null,
    };

    const duplicateAssetFlag = duplicateLocations.some((dup) => dup.locationIds.includes(project.locationId));

    return {
      id: project.id,
      title: project.title,
      programmeName: project.programmeName,
      isIllustrative: Boolean(project.isIllustrative),
      state: location?.state || authority?.state || 'Unknown',
      district: location?.district || 'Unknown',
      authority,
      location,
      documents: docsWithHealth,
      byKind,
      timeline,
      derivedIndicators,
      projectedSavings: savings.projectedSavings,
      measuredSavings: savings.measuredSavings,
      materialClaims,
      conflicts: projectConflicts,
      publicSubmissions: projectSubmissions,
      moderationItems: projectModeration,
      overallHealth,
      duplicateAssetFlag,
    };
  });

  return {
    projects: graphs,
    duplicateLocations,
  };
}

/**
 * Deterministic filtering and sorting across jurisdiction, authority, stage, health,
 * savings state, data layer, effective date range, and text query.
 */
export function filterProjectGraphs(projects = [], filters = {}) {
  const term = String(filters.query || '').trim().toLowerCase();
  return projects
    .filter((proj) => {
      if (filters.state && proj.state !== filters.state) return false;
      if (filters.authorityId && proj.authority?.id !== filters.authorityId) return false;
      if (filters.documentKind && !proj.byKind[filters.documentKind]?.length) return false;
      if (filters.healthState && proj.overallHealth !== filters.healthState) return false;
      if (filters.savingsState && proj.measuredSavings.status !== filters.savingsState) return false;
      if (filters.dataLayer === DATA_LAYERS.PUBLIC_SUBMISSION && !proj.publicSubmissions.length) return false;
      if (filters.dataLayer === DATA_LAYERS.DERIVED && !proj.measuredSavings.displayAllowed) return false;
      if (filters.dateFrom) {
        const hasLaterDoc = proj.documents.some(
          (d) => (d.effectivePeriod?.effectiveFrom || d.provenance?.lastVerifiedDate || '') >= filters.dateFrom,
        );
        if (!hasLaterDoc) return false;
      }
      if (filters.dateTo) {
        const hasEarlierDoc = proj.documents.some(
          (d) => (d.effectivePeriod?.effectiveFrom || d.provenance?.lastVerifiedDate || '9999-12-31') <= filters.dateTo,
        );
        if (!hasEarlierDoc) return false;
      }
      if (!term) return true;
      const haystack = [
        proj.title,
        proj.programmeName,
        proj.state,
        proj.district,
        proj.location?.buildingName,
        proj.location?.buildingCode,
        proj.authority?.name,
        ...proj.documents.map((d) => `${d.title} ${d.referenceNumber} ${d.methodology || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(term);
    })
    .sort((a, b) => a.state.localeCompare(b.state, 'en') || a.id.localeCompare(b.id, 'en'));
}

/**
 * Minimal plain-text digest for Low-Bandwidth / Save-Data mode preserving
 * baseline, measurement period, methodology, source URLs, and last-verified dates.
 */
export function buildLowBandwidthBrief(projects = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const lines = [
    `PUBLIC BUILDING ENERGY RETROFIT & SAVINGS BRIEF (${referenceDate})`,
    OUT_OF_SCOPE_NOTICE,
    '',
  ];
  for (const proj of projects) {
    lines.push(`* ${proj.title} [${proj.state} | Health: ${proj.overallHealth}]`);
    lines.push(`  Building: ${proj.location?.buildingName || 'Unknown'} (${proj.location?.buildingCode || 'N/A'})`);
    lines.push(`  Authority: ${proj.authority?.name || 'Unknown'}`);
    lines.push(`  Linked Stages: ${proj.derivedIndicators.linkedStageCount}/${proj.derivedIndicators.totalStages}`);
    if (proj.projectedSavings.available) {
      lines.push(
        `  Projected Savings (Audit): ${formatEnergyReading(proj.projectedSavings.value, proj.projectedSavings.unit, proj.location?.floorAreaSqm)} (${proj.projectedSavings.percent ?? 'N/A'}%) | Source: ${proj.projectedSavings.sourceCitation?.sourceUrl || 'Missing'} | Verified: ${proj.projectedSavings.sourceCitation?.lastVerifiedDate || 'Unverified'}`,
      );
    } else {
      lines.push('  Projected Savings (Audit): Not reported');
    }
    if (proj.measuredSavings.displayAllowed) {
      lines.push(
        `  Measured Savings (Verified): ${formatNumber(proj.measuredSavings.savedKwh, 0)} kWh (${proj.measuredSavings.savedPct}%) | Period: ${proj.measuredSavings.period.from} to ${proj.measuredSavings.period.to} (${proj.measuredSavings.period.days}d) | Method: ${proj.measuredSavings.methodologyLabel} | Source: ${proj.measuredSavings.reportCitation?.sourceUrl} | Verified: ${proj.measuredSavings.reportCitation?.lastVerifiedDate}`,
      );
    } else {
      lines.push(
        `  Measured Savings: WITHHELD (${proj.measuredSavings.status}) — ${proj.measuredSavings.withheldReasons.join('; ')}`,
      );
    }
    lines.push('');
  }
  return lines.join('\n');
}

export function exportPublicDisclosuresJson(
  projects = [],
  { includePublicSubmissions = false, role = ROLES.PUBLIC_VIEWER, referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  const records = projects.map((proj) => ({
    projectId: proj.id,
    title: proj.title,
    isIllustrative: proj.isIllustrative,
    authority: proj.authority,
    location: proj.location,
    overallHealth: proj.overallHealth,
    stagesLinked: proj.derivedIndicators.stagesLinked,
    projectedSavings: {
      dataLayer: DATA_LAYERS.OFFICIAL,
      available: proj.projectedSavings.available,
      value: proj.projectedSavings.value,
      unit: proj.projectedSavings.unit,
      kwhEquivalent: proj.projectedSavings.kwhEquivalent,
      percent: proj.projectedSavings.percent,
      methodology: proj.projectedSavings.methodologyLabel,
      source: proj.projectedSavings.sourceCitation,
    },
    measuredSavings: {
      dataLayer: DATA_LAYERS.DERIVED,
      isOfficialFact: false,
      displayAllowed: proj.measuredSavings.displayAllowed,
      status: proj.measuredSavings.status,
      withheldReasons: proj.measuredSavings.withheldReasons,
      savedKwh: proj.measuredSavings.displayAllowed ? proj.measuredSavings.savedKwh : null,
      savedPct: proj.measuredSavings.displayAllowed ? proj.measuredSavings.savedPct : null,
      period: proj.measuredSavings.period,
      methodology: proj.measuredSavings.methodologyLabel,
      baselineSource: proj.measuredSavings.baselineCitation,
      reportSource: proj.measuredSavings.reportCitation,
    },
    officialDocuments: proj.documents.map((d) => ({
      id: d.id,
      seriesId: d.seriesId,
      version: d.version,
      documentKind: d.documentKind,
      status: d.status,
      effectivePeriod: d.effectivePeriod,
      provenance: d.provenance,
    })),
    ...(includePublicSubmissions
      ? {
          publicSubmissions: proj.publicSubmissions.map((s) => ({
            ...s,
            unverifiedBanner: 'UNVERIFIED PUBLIC SUBMISSION — NOT AN OFFICIAL DETERMINATION',
          })),
        }
      : {}),
  }));

  return JSON.stringify(
    buildExportEnvelope(
      {
        exportedAt: referenceDate,
        recordCount: records.length,
        projects: records,
      },
      { includePublicSubmissions, role },
    ),
    null,
    2,
  );
}

export function exportPublicDisclosuresCsv(
  projects = [],
  { includePublicSubmissions = false, role = ROLES.PUBLIC_VIEWER, referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  const envelope = buildExportEnvelope({}, { includePublicSubmissions, role });
  const headers = [
    'Project ID',
    'Building',
    'State',
    'Authority',
    'Overall Health',
    'Stages Linked',
    'Projected Savings (Audit kWh eq.)',
    'Audit Source URL',
    'Audit Last Verified',
    'Measured Savings Status',
    'Measured Savings (kWh)',
    'Measured Savings (%)',
    'Measurement Period',
    'Measurement Methodology',
    'Withheld Reason',
    'Performance Report Source URL',
    'Report Last Verified',
    'Report Checksum',
    'Disclaimer',
  ];

  const rows = projects.map((proj) => [
    proj.id,
    proj.location?.buildingName || proj.title,
    proj.state,
    proj.authority?.name || '',
    proj.overallHealth,
    `${proj.derivedIndicators.linkedStageCount}/${proj.derivedIndicators.totalStages}`,
    proj.projectedSavings.available ? (proj.projectedSavings.kwhEquivalent ?? proj.projectedSavings.value) : 'Not reported',
    proj.projectedSavings.sourceCitation?.sourceUrl || 'Missing',
    proj.projectedSavings.sourceCitation?.lastVerifiedDate || 'Unverified',
    proj.measuredSavings.status,
    proj.measuredSavings.displayAllowed ? proj.measuredSavings.savedKwh : 'WITHHELD',
    proj.measuredSavings.displayAllowed ? `${proj.measuredSavings.savedPct}%` : 'WITHHELD',
    proj.measuredSavings.period ? `${proj.measuredSavings.period.from} to ${proj.measuredSavings.period.to} (${proj.measuredSavings.period.days}d)` : 'Missing',
    proj.measuredSavings.methodologyLabel || 'Missing',
    proj.measuredSavings.withheldReasons.join(' | ') || 'None',
    proj.measuredSavings.reportCitation?.sourceUrl || 'Missing',
    proj.measuredSavings.reportCitation?.lastVerifiedDate || 'Unverified',
    proj.measuredSavings.reportCitation?.checksum || '',
    `${envelope.disclaimer} (Exported ${referenceDate})`,
  ]);

  return [headers, ...rows].map((row) => row.map(csvSafeCell).join(',')).join('\n');
}
