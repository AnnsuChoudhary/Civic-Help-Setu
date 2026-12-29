/**
 * @file routeEngine.js
 * @description Route & stop coordination map engine: links authorities, corridors,
 * stops, safety disclosures, and official disruption notices; separates official,
 * derived, and public_submission layers; builds chronological timelines, material
 * claim provenance lists, filters, low-bandwidth text digests, and safe exports (#5608).
 */

import {
  ACCESSIBILITY_FEATURE_LABELS,
  DATA_LAYERS,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  DOCUMENT_KIND_LABELS,
  HEALTH_STATES,
  OPERATOR_TYPE_LABELS,
  SAFETY_ATTRIBUTE_LABELS,
  SERVICE_STATUSES,
  SERVICE_STATUS_LABELS,
  isPeriodActiveOnDate,
} from './schemas.js';
import {
  buildPublicExportHeader,
  escapeCsvFormulaCell,
  stripForbiddenKeysDeep,
} from './privacy.js';
import {
  detectRouteDocumentConflicts,
  evaluateDocumentHealth,
} from './ingestion.js';

const HEALTH_PRIORITY = Object.freeze({
  [HEALTH_STATES.MISSING_PROVENANCE]: 0,
  [HEALTH_STATES.CONFLICTING]: 1,
  [HEALTH_STATES.UNAVAILABLE]: 2,
  [HEALTH_STATES.STALE]: 3,
  [HEALTH_STATES.REVIEW_DUE_SOON]: 4,
  [HEALTH_STATES.HEALTHY]: 5,
});

function pickHighestSeverityHealth(healthList = []) {
  if (!healthList.length) {
    return {
      state: HEALTH_STATES.MISSING_PROVENANCE,
      ageDays: null,
      reasons: ['No official documents linked to this route.'],
    };
  }
  return [...healthList].sort(
    (a, b) => (HEALTH_PRIORITY[a.state] ?? 99) - (HEALTH_PRIORITY[b.state] ?? 99),
  )[0];
}

/**
 * Computes derived reliability & stop-accessibility indicators strictly under dataLayer: 'derived'.
 * Derived summary status is withheld whenever official documents conflict or are unavailable/missing.
 */
export function evaluateDerivedRouteReliability({
  route,
  stops = [],
  documents = [],
  conflicts = [],
  overallHealth,
}) {
  const totalStops = stops.length;
  const verifiedAccessibleStops = stops.filter(
    (s) => s.accessibilityState === 'verified_accessible',
  ).length;
  const missingAccessibilityStops = stops.filter(
    (s) => s.accessibilityState === 'missing_or_unverified',
  ).length;

  const withheldReasons = [];
  if (conflicts.length > 0) {
    withheldReasons.push('Active official disclosures conflict on status or operator responsibility.');
  }
  if (
    overallHealth.state === HEALTH_STATES.UNAVAILABLE ||
    overallHealth.state === HEALTH_STATES.MISSING_PROVENANCE
  ) {
    withheldReasons.push('Source document or provenance is unavailable or missing.');
  }
  if (missingAccessibilityStops > 0) {
    withheldReasons.push(`${missingAccessibilityStops} stop(s) lack verified accessibility audit data.`);
  }
  if (!documents.length) {
    withheldReasons.push('No linked official documents.');
  }

  const accessibilityCoveragePct =
    totalStops > 0 ? Math.round((verifiedAccessibleStops / totalStops) * 100) : null;

  const displayAllowed = withheldReasons.length === 0;
  const reliabilityLabel = displayAllowed
    ? overallHealth.state === HEALTH_STATES.STALE
      ? 'STALE — Re-verification Overdue'
      : 'Derived Coverage Computed'
    : 'WITHHELD — Unverified / Conflicting Source';

  return {
    dataLayer: DATA_LAYERS.DERIVED,
    isOfficialFact: false,
    isDerivedIndicator: true,
    displayAllowed,
    reliabilityLabel,
    withheldReasons,
    totalStops,
    verifiedAccessibleStops,
    missingAccessibilityStops,
    accessibilityCoveragePct,
    safetyAttributeCount: Array.isArray(route.safetyAttributes) ? route.safetyAttributes.length : 0,
    documentCount: documents.length,
  };
}

/**
 * Builds consolidated route & stop coordination graphs for all routes in the dataset.
 */
export function buildRouteCoordinationGraphs(dataset, referenceDate = DEFAULT_REFERENCE_DATE) {
  const authoritiesById = new Map((dataset.authorities || []).map((a) => [a.id, a]));
  const locationsById = new Map((dataset.locations || []).map((l) => [l.id, l]));
  const statusesByRoute = new Map((dataset.statuses || []).map((s) => [s.routeId, s]));

  const routes = (dataset.routes || []).map((route) => {
    const authority = authoritiesById.get(route.authorityId) || null;
    const location = locationsById.get(route.locationId) || null;
    const routeStops = (dataset.stops || [])
      .filter((s) => s.routeId === route.id)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    const routeDocs = (dataset.documents || []).filter((d) => d.routeId === route.id);
    const conflicts = detectRouteDocumentConflicts(routeDocs);

    const docsWithHealth = routeDocs.map((doc) => {
      const docConflict = conflicts.some((c) => c.documentIds.includes(doc.id));
      const health = evaluateDocumentHealth(doc, {
        referenceDate,
        hasConflict: docConflict,
      });
      return { ...doc, health };
    });

    const overallHealth = pickHighestSeverityHealth(docsWithHealth.map((d) => d.health));
    const statusRecord = statusesByRoute.get(route.id) || null;

    const disruptionNotices = docsWithHealth
      .filter((d) => d.documentKind === DOCUMENT_KINDS.DISRUPTION_NOTICE)
      .sort((a, b) => String(b.issuedAt || '').localeCompare(String(a.issuedAt || '')))
      .map((notice) => ({
        id: notice.id,
        title: notice.title,
        issuer: notice.issuer,
        issuedAt: notice.issuedAt,
        retrievedAt: notice.provenance?.retrievedAt || '',
        lastVerifiedDate: notice.provenance?.lastVerifiedDate || '',
        sourceUrl: notice.provenance?.sourceUrl || '',
        referenceNumber: notice.referenceNumber,
        effectivePeriod: notice.effectivePeriod,
        isActiveOnReferenceDate: isPeriodActiveOnDate(notice.effectivePeriod, referenceDate),
        summary: notice.summary,
        affectedStopIds: notice.affectedStopIds || [],
        status: notice.status,
        dataLayer: notice.dataLayer,
        checksum: notice.provenance?.checksum || '',
      }));

    let effectiveOperationalStatus = statusRecord?.operationalStatus || SERVICE_STATUSES.UNAVAILABLE;
    if (conflicts.length > 0) {
      effectiveOperationalStatus = SERVICE_STATUSES.RELIABILITY_UNVERIFIED;
    } else if (overallHealth.state === HEALTH_STATES.UNAVAILABLE) {
      effectiveOperationalStatus = SERVICE_STATUSES.UNAVAILABLE;
    }

    const derivedReliability = evaluateDerivedRouteReliability({
      route,
      stops: routeStops,
      documents: docsWithHealth,
      conflicts,
      overallHealth,
    });

    const publicObservations = (dataset.publicSubmissions || []).filter(
      (s) => s.routeId === route.id,
    );

    const timelineEvents = docsWithHealth
      .flatMap((doc) => {
        const currentEvent = {
          id: doc.id,
          routeId: route.id,
          routeCode: route.routeCode,
          kind: doc.documentKind,
          kindLabel: DOCUMENT_KIND_LABELS[doc.documentKind] || doc.documentKind,
          title: doc.title,
          issuer: doc.issuer || doc.provenance?.sourceName || 'Official Authority',
          issuedAt: doc.issuedAt || doc.provenance?.retrievedAt || '',
          publishedAt: doc.provenance?.publishedAt || null,
          retrievedAt: doc.provenance?.retrievedAt || '',
          lastVerifiedDate: doc.provenance?.lastVerifiedDate || '',
          version: doc.version,
          checksum: doc.provenance?.checksum || '',
          sourceUrl: doc.provenance?.sourceUrl || '',
          effectivePeriod: doc.effectivePeriod,
          status: doc.status,
          dataLayer: doc.dataLayer,
          summary: doc.summary,
        };
        const archivedEvents = (doc.archivedHistory || []).map((arch) => ({
          id: arch.id,
          routeId: route.id,
          routeCode: route.routeCode,
          kind: arch.documentKind,
          kindLabel: `${DOCUMENT_KIND_LABELS[arch.documentKind] || arch.documentKind} (Archived v${arch.version})`,
          title: arch.title,
          issuer: arch.issuer || arch.provenance?.sourceName || 'Official Authority',
          issuedAt: arch.issuedAt || arch.provenance?.retrievedAt || '',
          publishedAt: arch.provenance?.publishedAt || null,
          retrievedAt: arch.provenance?.retrievedAt || '',
          lastVerifiedDate: arch.provenance?.lastVerifiedDate || '',
          version: arch.version,
          checksum: arch.provenance?.checksum || '',
          sourceUrl: arch.provenance?.sourceUrl || '',
          effectivePeriod: arch.effectivePeriod,
          status: 'superseded',
          dataLayer: arch.dataLayer || DATA_LAYERS.OFFICIAL,
          summary: arch.summary,
        }));
        return [currentEvent, ...archivedEvents];
      })
      .sort((a, b) => String(b.issuedAt || b.publishedAt || '').localeCompare(String(a.issuedAt || a.publishedAt || '')));

    const materialClaims = docsWithHealth.map((doc) => ({
      claimId: `claim-${doc.id}`,
      claimType: DOCUMENT_KIND_LABELS[doc.documentKind] || doc.documentKind,
      statement: `${doc.title} (${doc.referenceNumber})`,
      issuer: doc.issuer || doc.provenance?.sourceName || '',
      dataLayer: doc.dataLayer,
      sourceName: doc.provenance?.sourceName || '',
      sourceUrl: doc.provenance?.sourceUrl || '',
      publishedAt: doc.provenance?.publishedAt || null,
      retrievedAt: doc.provenance?.retrievedAt || '',
      lastVerifiedDate: doc.provenance?.lastVerifiedDate || '',
      documentVersion: doc.provenance?.documentVersion || String(doc.version),
      checksum: doc.provenance?.checksum || '',
      healthState: doc.health.state,
    }));

    return {
      ...route,
      state: location?.state || authority?.state || 'Unknown',
      district: location?.district || 'Unknown',
      campusCode: location?.campusCode || '',
      schoolOrCorridorName: location?.schoolOrCorridorName || route.routeName,
      authorityName: authority?.name || 'Unknown Authority',
      operatorType: authority?.operatorType || '',
      operatorTypeLabel: OPERATOR_TYPE_LABELS[authority?.operatorType] || '',
      helplineContact: authority?.helplineContact || '',
      authorityPortalUrl: authority?.officialPortalUrl || '',
      stops: routeStops,
      documents: docsWithHealth,
      disruptionNotices,
      conflicts,
      health: overallHealth,
      operationalStatus: effectiveOperationalStatus,
      operationalStatusLabel: SERVICE_STATUS_LABELS[effectiveOperationalStatus] || effectiveOperationalStatus,
      derivedReliability,
      publicObservations,
      timelineEvents,
      materialClaims,
      lastVerifiedDate: docsWithHealth
        .map((d) => d.provenance?.lastVerifiedDate)
        .filter(Boolean)
        .sort()
        .at(-1) || null,
    };
  });

  return { routes };
}

/**
 * Filters route graphs across query, state, authority, accessibility feature,
 * operational status, health state, data layer, and effective period window.
 */
export function filterRouteGraphs(routes = [], filters = {}) {
  const query = String(filters.query || '').trim().toLowerCase();
  return routes.filter((route) => {
    if (filters.state && route.state !== filters.state) return false;
    if (filters.authorityId && route.authorityId !== filters.authorityId) return false;
    if (filters.operationalStatus && route.operationalStatus !== filters.operationalStatus) return false;
    if (filters.healthState && route.health.state !== filters.healthState) return false;
    if (filters.accessibilityFeature) {
      const hasFeature = route.stops.some((s) =>
        (s.accessibilityFeatures || []).includes(filters.accessibilityFeature),
      );
      if (!hasFeature) return false;
    }
    if (filters.dataLayer) {
      if (filters.dataLayer === DATA_LAYERS.PUBLIC_SUBMISSION && route.publicObservations.length === 0) {
        return false;
      }
      if (filters.dataLayer === DATA_LAYERS.DERIVED && !route.derivedReliability?.displayAllowed) {
        return false;
      }
      if (
        filters.dataLayer === DATA_LAYERS.OFFICIAL &&
        !route.documents.some((d) => d.dataLayer === DATA_LAYERS.OFFICIAL)
      ) {
        return false;
      }
    }
    if (filters.dateFrom) {
      const docMatch = route.documents.some(
        (d) => !d.effectivePeriod?.effectiveTo || d.effectivePeriod.effectiveTo >= filters.dateFrom,
      );
      if (!docMatch) return false;
    }
    if (filters.dateTo) {
      const docMatch = route.documents.some(
        (d) => !d.effectivePeriod?.effectiveFrom || d.effectivePeriod.effectiveFrom <= filters.dateTo,
      );
      if (!docMatch) return false;
    }
    if (query) {
      const haystack = [
        route.routeCode,
        route.routeName,
        route.schoolOrCorridorName,
        route.state,
        route.district,
        route.authorityName,
        route.operatorName,
        ...route.stops.map((s) => `${s.stopCode} ${s.stopName}`),
        ...route.documents.map((d) => `${d.title} ${d.referenceNumber} ${d.issuer || ''}`),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });
}

/**
 * Generates a lightweight plain-text digest for Low-Bandwidth Mode.
 */
export function buildLowBandwidthDigest(routes = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const lines = [
    `PUBLIC SCHOOL TRANSPORT ROUTE SAFETY & RELIABILITY DIGEST (Ref: ${referenceDate})`,
    'No student-level location data collected. Derived indicators are strictly separate from official notices.',
    '',
  ];
  for (const route of routes) {
    lines.push(`[${route.routeCode}] ${route.routeName} (${route.state} · ${route.district})`);
    lines.push(`  Status: ${route.operationalStatusLabel} | Health: ${route.health.state.toUpperCase()}`);
    lines.push(`  Operator: ${route.operatorName}`);
    lines.push(`  Last Verified: ${route.lastVerifiedDate || 'MISSING'}`);
    for (const stop of route.stops) {
      const feats = (stop.accessibilityFeatures || [])
        .map((f) => ACCESSIBILITY_FEATURE_LABELS[f] || f)
        .join(', ');
      lines.push(`  - Stop #${stop.sequenceOrder} (${stop.stopCode}): ${stop.stopName} [${stop.accessibilityState}]${feats ? ` — ${feats}` : ''}`);
    }
    if (route.disruptionNotices.length > 0) {
      for (const n of route.disruptionNotices) {
        lines.push(`  ! Disruption (${n.referenceNumber}): ${n.title} | Issuer: ${n.issuer} | Issued: ${n.issuedAt} | Source: ${n.sourceUrl}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

/**
 * Exports public directory records as JSON preserving source references, checksums, and disclaimers.
 * Excludes unverified public submissions unless explicitly opted in.
 */
export function exportPublicDirectoryJson(
  routes = [],
  publicSubmissions = [],
  { referenceDate = DEFAULT_REFERENCE_DATE, includePublicSubmissions = false } = {},
) {
  const header = buildPublicExportHeader({ referenceDate, includePublicSubmissions });
  const exportedRoutes = routes.map((route) => ({
    routeId: route.id,
    routeCode: route.routeCode,
    routeName: route.routeName,
    state: route.state,
    district: route.district,
    campusCode: route.campusCode,
    authority: route.authorityName,
    operatorName: route.operatorName,
    operatorResponsibility: route.operatorResponsibility,
    operationalStatus: route.operationalStatus,
    healthState: route.health.state,
    lastVerifiedDate: route.lastVerifiedDate,
    safetyAttributes: (route.safetyAttributes || []).map((k) => SAFETY_ATTRIBUTE_LABELS[k] || k),
    stops: route.stops.map((s) => ({
      stopCode: s.stopCode,
      stopName: s.stopName,
      sequenceOrder: s.sequenceOrder,
      accessibilityState: s.accessibilityState,
      accessibilityFeatures: s.accessibilityFeatures,
    })),
    disruptionNotices: route.disruptionNotices,
    derivedReliability: route.derivedReliability,
    sourceReferences: route.materialClaims,
  }));

  const payload = {
    ...header,
    routes: exportedRoutes,
    ...(includePublicSubmissions
      ? {
          unverifiedPublicSubmissions: publicSubmissions.map((s) => ({
            ...s,
            dataLayer: DATA_LAYERS.PUBLIC_SUBMISSION,
            verifiedOfficial: false,
          })),
        }
      : {}),
  };

  return JSON.stringify(stripForbiddenKeysDeep(payload), null, 2);
}

/**
 * Exports public route summary as formula-safe CSV preserving source references and disclaimers.
 */
export function exportPublicDirectoryCsv(routes = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const disclaimerRow = [
    escapeCsvFormulaCell(`# ${buildPublicExportHeader({ referenceDate }).nonCertificationDisclaimer}`),
  ].join(',');
  const headers = [
    'Route Code',
    'Route Name',
    'State',
    'District',
    'Authority',
    'Operator',
    'Operational Status',
    'Source Health',
    'Derived Accessibility Coverage',
    'Last Verified Date',
    'Source URLs',
    'Document Versions & Checksums',
  ].map(escapeCsvFormulaCell);

  const rows = routes.map((route) => {
    const urls = route.documents.map((d) => d.provenance?.sourceUrl).filter(Boolean).join(' | ');
    const versions = route.documents
      .map((d) => `${d.referenceNumber}@v${d.version}(${d.provenance?.checksum || 'no-checksum'})`)
      .join(' | ');
    const coverage = route.derivedReliability.displayAllowed
      ? `${route.derivedReliability.accessibilityCoveragePct}% (${route.derivedReliability.verifiedAccessibleStops}/${route.derivedReliability.totalStops} stops)`
      : `WITHHELD (${route.derivedReliability.withheldReasons.join('; ')})`;

    return [
      route.routeCode,
      route.routeName,
      route.state,
      route.district,
      route.authorityName,
      route.operatorName,
      route.operationalStatusLabel,
      route.health.state,
      coverage,
      route.lastVerifiedDate || 'MISSING',
      urls || 'MISSING',
      versions || 'NONE',
    ]
      .map(escapeCsvFormulaCell)
      .join(',');
  });

  return [disclaimerRow, headers.join(','), ...rows].join('\n');
}
