/**
 * @file ingestion.js
 * @description Ingestion adapters, schema & record-linkage validation, jurisdiction
 * boundary checks, canonical deduplication, immutable version archival, conflict
 * detection, source-health checks, public submission intake, and RBAC-gated moderation (#5608).
 */

import {
  DATA_LAYERS,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  HEALTH_STATES,
  REVIEW_CATEGORIES,
  REVIEW_DUE_SOON_DAYS,
  STALE_AFTER_DAYS,
  computeDocumentDigest,
  daysBetweenIso,
  isValidIsoDate,
  migrateDocumentToCurrentVersion,
  sealDocumentRecord,
  validateAuthority,
  validateDocument,
  validateLocation,
  validateRoute,
  validateStatusRecord,
  validateStop,
} from './schemas.js';
import {
  PERMISSIONS,
  ROLES,
  assertPermission,
  canTransitionModeration,
  detectSensitiveText,
  findForbiddenSensitiveKeys,
  isOfficialGovernmentUrl,
  redactSensitiveText,
} from './privacy.js';

export function normalizePortalDate(raw) {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (isValidIsoDate(trimmed)) return trimmed;
  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed) && isValidIsoDate(trimmed.slice(0, 10))) {
    return trimmed;
  }
  const dmy = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (dmy) {
    const candidate = `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    return isValidIsoDate(candidate) ? candidate : '';
  }
  return '';
}

/**
 * Adapter 1: Normalizes a v0.9.0 or v1.0.0 transport document record and seals its digest.
 */
export function adaptNormalizedDocument(rawDoc) {
  const { record, migrated, fromVersion, toVersion } = migrateDocumentToCurrentVersion(rawDoc);
  return {
    adapter: 'normalized_transport_document',
    migrated,
    fromVersion,
    toVersion,
    record: sealDocumentRecord(record),
  };
}

/**
 * Adapter 2: Normalizes a flat portal CSV/JSON row into a v1.0.0 document without
 * inventing missing safety attributes, stop accessibility claims, or verification dates.
 */
export function adaptFlatTransportExtract(rawRow = {}) {
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
    throw new Error('Transport portal extract row must be a plain object.');
  }
  const kind = rawRow.documentKind || rawRow.kind || DOCUMENT_KINDS.DISRUPTION_NOTICE;
  const publishedAt = normalizePortalDate(rawRow.published_date || rawRow.publishedAt) || null;
  const lastVerifiedDate =
    normalizePortalDate(rawRow.last_verified_date || rawRow.lastVerifiedDate) || '';
  const retrievedAt =
    normalizePortalDate(rawRow.retrieved_at || rawRow.retrievedAt) ||
    (lastVerifiedDate ? `${lastVerifiedDate}T00:00:00Z` : '');
  const version =
    Number.isSafeInteger(Number(rawRow.version)) && Number(rawRow.version) >= 1
      ? Number(rawRow.version)
      : 1;
  const refNo = rawRow.referenceNumber || rawRow.ref_no || '';
  const slugBase = String(rawRow.id || `${kind}-${refNo || 'notice'}`)
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-');

  const base = {
    id: slugBase,
    seriesId:
      rawRow.seriesId ||
      rawRow.series_id ||
      `${kind}-${rawRow.routeId || rawRow.route_id || 'series'}`
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, '-'),
    routeId: rawRow.routeId || rawRow.route_id || '',
    stopIds: Array.isArray(rawRow.stopIds)
      ? rawRow.stopIds
      : typeof rawRow.stop_ids === 'string' && rawRow.stop_ids.trim()
        ? rawRow.stop_ids.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    affectedStopIds: Array.isArray(rawRow.affectedStopIds) ? rawRow.affectedStopIds : [],
    authorityId: rawRow.authorityId || rawRow.authority_id || '',
    locationId: rawRow.locationId || rawRow.location_id || '',
    documentKind: kind,
    title: rawRow.title || '',
    issuer: rawRow.issuer || rawRow.source_name || rawRow.sourceName || '',
    issuedAt: rawRow.issuedAt || rawRow.issued_at || retrievedAt || (publishedAt ? `${publishedAt}T00:00:00Z` : ''),
    referenceNumber: refNo,
    version,
    previousVersion: version === 1 ? null : version - 1,
    status: rawRow.status || 'active_verified',
    dataLayer: DATA_LAYERS.OFFICIAL,
    effectivePeriod: {
      effectiveFrom: normalizePortalDate(rawRow.effective_from || rawRow.effectiveFrom) || publishedAt || null,
      effectiveTo: normalizePortalDate(rawRow.effective_to || rawRow.effectiveTo) || null,
    },
    summary: rawRow.summary || '',
    reportedStatus: rawRow.reportedStatus || rawRow.reported_status || null,
    reportedOperatorName: rawRow.reportedOperatorName || rawRow.reported_operator_name || null,
    reportedSafetyAttributes: Array.isArray(rawRow.reportedSafetyAttributes)
      ? rawRow.reportedSafetyAttributes
      : null,
    provenance: {
      sourceName: rawRow.source_name || rawRow.sourceName || rawRow.issuer || '',
      sourceUrl: rawRow.source_url || rawRow.sourceUrl || '',
      referenceNumber: refNo,
      publishedAt,
      retrievedAt,
      lastVerifiedDate: lastVerifiedDate || (retrievedAt ? retrievedAt.slice(0, 10) : ''),
      checksum: rawRow.checksum || '',
      retrievalStatus: rawRow.retrieval_status || rawRow.retrievalStatus || 'verified',
      availabilityNote: rawRow.availability_note || rawRow.availabilityNote || '',
    },
  };

  return {
    adapter: 'flat_transport_portal_extract',
    migrated: false,
    fromVersion: '1.0.0',
    toVersion: '1.0.0',
    record: sealDocumentRecord(base),
  };
}

/**
 * Verifies record linkage and jurisdiction boundaries across authority, location, route, stops, and documents.
 */
export function validateRecordLinkage(doc, { authorities = [], locations = [], routes = [], stops = [] }) {
  const errors = [];
  const authority = authorities.find((a) => a.id === doc.authorityId);
  const location = locations.find((l) => l.id === doc.locationId);
  const route = routes.find((r) => r.id === doc.routeId);

  if (!authority) errors.push(`Unknown authorityId "${doc.authorityId}".`);
  if (!location) errors.push(`Unknown locationId "${doc.locationId}".`);
  if (!route) errors.push(`Unknown routeId "${doc.routeId}".`);

  if (authority && location && authority.state !== location.state) {
    errors.push(
      `Jurisdiction boundary mismatch: authority state "${authority.state}" != location state "${location.state}".`,
    );
  }
  if (location && location.authorityId !== doc.authorityId) {
    errors.push(`Location "${location.id}" belongs to authority "${location.authorityId}", not "${doc.authorityId}".`);
  }
  if (route) {
    if (route.authorityId !== doc.authorityId) {
      errors.push(`Route "${route.id}" belongs to authority "${route.authorityId}", not "${doc.authorityId}".`);
    }
    if (route.locationId !== doc.locationId) {
      errors.push(`Route "${route.id}" belongs to location "${route.locationId}", not "${doc.locationId}".`);
    }
  }
  if (Array.isArray(doc.stopIds)) {
    const routeStops = new Set(stops.filter((s) => s.routeId === doc.routeId).map((s) => s.id));
    for (const stopId of doc.stopIds) {
      if (!routeStops.has(stopId)) {
        errors.push(`Stop "${stopId}" is not linked to route "${doc.routeId}".`);
      }
    }
  }
  return errors;
}

/**
 * Priority-ordered source health check for a document or route document set.
 * Priority: missing_provenance > conflicting > unavailable > stale > review_due_soon > healthy
 */
export function evaluateDocumentHealth(
  doc,
  { referenceDate = DEFAULT_REFERENCE_DATE, hasConflict = false } = {},
) {
  const prov = doc?.provenance;
  const hasUrl = Boolean(prov?.sourceUrl && isOfficialGovernmentUrl(prov.sourceUrl));
  const hasVerifiedDate = Boolean(prov?.lastVerifiedDate && isValidIsoDate(prov.lastVerifiedDate));
  const hasRetrievedAt = Boolean(prov?.retrievedAt);
  const hasVersion = Boolean(prov?.documentVersion || doc?.version);

  if (!prov || !hasUrl || !hasVerifiedDate || !hasRetrievedAt || !hasVersion) {
    return {
      state: HEALTH_STATES.MISSING_PROVENANCE,
      ageDays: null,
      reasons: ['Missing official HTTPS URL, retrieval timestamp, document version, or lastVerifiedDate.'],
    };
  }
  if (hasConflict) {
    return {
      state: HEALTH_STATES.CONFLICTING,
      ageDays: daysBetweenIso(prov.lastVerifiedDate, referenceDate),
      reasons: ['Active official disclosures disagree on service status, affected stops, or operator responsibility.'],
    };
  }
  if (
    doc.status === 'unavailable' ||
    doc.status === 'withdrawn' ||
    prov.retrievalStatus === 'unavailable' ||
    prov.retrievalStatus === 'withdrawn'
  ) {
    return {
      state: HEALTH_STATES.UNAVAILABLE,
      ageDays: daysBetweenIso(prov.lastVerifiedDate, referenceDate),
      reasons: [prov.availabilityNote || 'Official source URL unavailable or withdrawn.'],
    };
  }

  const ageDays = daysBetweenIso(prov.lastVerifiedDate, referenceDate);
  if (ageDays === null) {
    return {
      state: HEALTH_STATES.MISSING_PROVENANCE,
      ageDays: null,
      reasons: ['Unable to compute age from lastVerifiedDate.'],
    };
  }
  if (ageDays < 0) {
    return {
      state: HEALTH_STATES.REVIEW_DUE_SOON,
      ageDays,
      reasons: [`lastVerifiedDate (${prov.lastVerifiedDate}) is ahead of reference date (${referenceDate}).`],
    };
  }
  if (ageDays > STALE_AFTER_DAYS) {
    return {
      state: HEALTH_STATES.STALE,
      ageDays,
      reasons: [`Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day freshness limit).`],
    };
  }
  if (ageDays > REVIEW_DUE_SOON_DAYS) {
    return {
      state: HEALTH_STATES.REVIEW_DUE_SOON,
      ageDays,
      reasons: [`Last verified ${ageDays} days ago (review due within ${STALE_AFTER_DAYS}-day window).`],
    };
  }
  return {
    state: HEALTH_STATES.HEALTHY,
    ageDays,
    reasons: [`Verified ${ageDays} day(s) ago.`],
  };
}

/**
 * Detects conflicting official disclosures for the same route:
 * 1) Active official documents disagreeing on responsible operator.
 * 2) Active disruption notices disagreeing with each other or contradicted by a same-day/newer
 *    non-disruption circular claiming normal operation.
 * 3) Active baseline charters disagreeing on baseline status.
 * Note: A newer DISRUPTION_NOTICE overlaying an older baseline ROUTE_CHARTER is normal operation, not a conflict.
 */
export function detectRouteDocumentConflicts(routeDocs = []) {
  const active = routeDocs.filter(
    (d) =>
      d.dataLayer === DATA_LAYERS.OFFICIAL &&
      !['superseded', 'withdrawn', 'unavailable'].includes(d.status) &&
      d.provenance?.retrievalStatus !== 'archived',
  );
  const conflicts = [];

  const disruptions = active.filter((d) => d.documentKind === DOCUMENT_KINDS.DISRUPTION_NOTICE);
  const nonDisruptions = active.filter((d) => d.documentKind !== DOCUMENT_KINDS.DISRUPTION_NOTICE);

  const disruptionStatuses = [...new Set(disruptions.map((d) => d.reportedStatus).filter(Boolean))];
  if (disruptionStatuses.length > 1) {
    conflicts.push({
      type: 'disruption_status_conflict',
      documentIds: disruptions.map((d) => d.id),
      summary: `Official disruption notices disagree on service status (${disruptionStatuses.join(' vs ')}).`,
    });
  } else if (disruptions.length > 0) {
    const latestDisruptionDate = disruptions
      .map((d) => d.provenance?.publishedAt || '')
      .sort()
      .at(-1);
    const contradictingCirculars = nonDisruptions.filter(
      (d) =>
        d.reportedStatus === 'operational' &&
        (d.provenance?.publishedAt || '') >= latestDisruptionDate,
    );
    if (contradictingCirculars.length > 0) {
      conflicts.push({
        type: 'service_status_conflict',
        documentIds: [...disruptions, ...contradictingCirculars].map((d) => d.id),
        summary:
          'Active disruption notice is contradicted by a concurrent or newer circular claiming normal operation.',
      });
    }
  }

  const baselineStatuses = nonDisruptions.filter((d) => Boolean(d.reportedStatus));
  const distinctBaseline = [...new Set(baselineStatuses.map((d) => d.reportedStatus))];
  if (distinctBaseline.length > 1) {
    conflicts.push({
      type: 'baseline_status_conflict',
      documentIds: baselineStatuses.map((d) => d.id),
      summary: `Baseline route disclosures report conflicting statuses (${distinctBaseline.join(' vs ')}).`,
    });
  }

  const operators = active.filter((d) => Boolean(d.reportedOperatorName));
  const distinctOperators = [...new Set(operators.map((d) => d.reportedOperatorName))];
  if (distinctOperators.length > 1) {
    conflicts.push({
      type: 'operator_responsibility_conflict',
      documentIds: operators.map((d) => d.id),
      summary: `Official documents disagree on responsible operator (${distinctOperators.join(' vs ')}).`,
    });
  }

  return conflicts;
}

/**
 * Ingests a batch of entities and documents with RBAC checks, schema & linkage validation,
 * student-location/PII quarantine, deduplication, immutable versioning, and conflict detection.
 */
export function ingestRecordsBatch(
  dataset,
  batch = {},
  { role = ROLES.PUBLIC_VIEWER, referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  assertPermission(role, PERMISSIONS.RUN_INGESTION_BATCH);

  const authorities = [...(dataset.authorities || [])];
  const locations = [...(dataset.locations || [])];
  const routes = [...(dataset.routes || [])];
  const stops = [...(dataset.stops || [])];
  const documents = [...(dataset.documents || [])];
  const statuses = [...(dataset.statuses || [])];
  const moderationQueue = [...(dataset.moderationQueue || [])];

  const report = {
    acceptedEntities: [],
    acceptedDocuments: [],
    duplicatesSkipped: [],
    supersededDocuments: [],
    quarantinedConflicts: [],
    quarantinedSensitive: [],
    rejectedValidation: [],
  };

  const pushEntityIfValid = (list, incoming, validateFn, kind) => {
    for (const item of incoming || []) {
      const sensitive = findForbiddenSensitiveKeys(item);
      if (sensitive.length > 0) {
        report.quarantinedSensitive.push({ id: item?.id || kind, keys: sensitive });
        continue;
      }
      const errs = validateFn(item);
      if (errs.length > 0) {
        report.rejectedValidation.push({ id: item?.id || kind, errors: errs });
        continue;
      }
      if (list.some((existing) => existing.id === item.id)) {
        report.duplicatesSkipped.push({ id: item.id, reason: `duplicate_${kind}_id` });
        continue;
      }
      list.push(item);
      report.acceptedEntities.push({ kind, id: item.id });
    }
  };

  pushEntityIfValid(authorities, batch.authorities, validateAuthority, 'authority');
  pushEntityIfValid(locations, batch.locations, validateLocation, 'location');
  pushEntityIfValid(routes, batch.routes, validateRoute, 'route');
  pushEntityIfValid(stops, batch.stops, validateStop, 'stop');
  pushEntityIfValid(statuses, batch.statuses, validateStatusRecord, 'status');

  for (const rawDoc of batch.documents || []) {
    const sensitiveKeys = findForbiddenSensitiveKeys(rawDoc);
    const titleOrSummary = `${rawDoc?.title || ''} ${rawDoc?.summary || ''} ${rawDoc?.issuer || ''}`;
    const sensitiveTextHits = detectSensitiveText(titleOrSummary);
    if (sensitiveKeys.length > 0 || sensitiveTextHits.length > 0) {
      const holdItem = {
        id: `mod-sens-${rawDoc?.id || documents.length + 1}`,
        routeId: rawDoc?.routeId || 'unknown',
        documentSeriesId: rawDoc?.seriesId || rawDoc?.id || 'unknown',
        category: 'sensitive_record',
        status: 'held_sensitive',
        severity: 'high',
        summary: `Incoming record blocked and held (${[...sensitiveKeys, ...sensitiveTextHits].join(', ')}).`,
        containsSensitive: true,
        createdAt: referenceDate,
        updatedAt: referenceDate,
        auditTrail: [
          {
            at: referenceDate,
            actorRole: role,
            fromStatus: null,
            toStatus: 'held_sensitive',
            note: 'Blocked student-location or personal identifier fields during ingestion.',
          },
        ],
      };
      moderationQueue.push(holdItem);
      report.quarantinedSensitive.push({
        id: rawDoc?.id || 'unknown',
        reasons: [...sensitiveKeys, ...sensitiveTextHits],
      });
      continue;
    }

    let adapted;
    try {
      adapted = adaptNormalizedDocument(rawDoc);
    } catch (err) {
      report.rejectedValidation.push({ id: rawDoc?.id || 'unknown', errors: [err.message] });
      continue;
    }
    const doc = adapted.record;

    const schemaErrors = validateDocument(doc);
    if (doc.dataLayer === DATA_LAYERS.OFFICIAL && !isOfficialGovernmentUrl(doc.provenance?.sourceUrl)) {
      schemaErrors.push('Official record sourceUrl must be HTTPS on a recognized government domain.');
    }
    const linkageErrors = validateRecordLinkage(doc, { authorities, locations, routes, stops });
    const allErrors = [...schemaErrors, ...linkageErrors];
    if (allErrors.length > 0) {
      report.rejectedValidation.push({ id: doc.id, errors: allErrors });
      continue;
    }

    const incomingDigest = computeDocumentDigest(doc);
    const sameSeriesDocs = documents.filter((d) => d.seriesId === doc.seriesId);
    const sameVersion = sameSeriesDocs.find((d) => d.version === doc.version);
    if (sameVersion) {
      const existingDigest = computeDocumentDigest(sameVersion);
      if (existingDigest === incomingDigest) {
        report.duplicatesSkipped.push({
          id: doc.id,
          seriesId: doc.seriesId,
          version: doc.version,
          reason: 'duplicate_identical_hash',
        });
        continue;
      }
      moderationQueue.push({
        id: `mod-collision-${doc.seriesId}-v${doc.version}-${moderationQueue.length + 1}`,
        routeId: doc.routeId,
        documentSeriesId: doc.seriesId,
        category: 'conflict',
        status: 'conflict_unresolved',
        severity: 'high',
        summary: `Immutable version collision: "${doc.seriesId}" v${doc.version} arrived with a different checksum than archived payload.`,
        containsSensitive: false,
        createdAt: referenceDate,
        updatedAt: referenceDate,
        auditTrail: [
          {
            at: referenceDate,
            actorRole: role,
            fromStatus: null,
            toStatus: 'conflict_unresolved',
            note: 'Quarantined mutated payload reusing existing document version.',
          },
        ],
      });
      report.quarantinedConflicts.push({
        id: doc.id,
        seriesId: doc.seriesId,
        version: doc.version,
        reason: 'immutable_version_collision',
      });
      continue;
    }

    const maxExistingVersion = sameSeriesDocs.reduce((m, d) => Math.max(m, d.version), 0);
    if (doc.version < maxExistingVersion) {
      report.rejectedValidation.push({
        id: doc.id,
        errors: [`Version regression: v${doc.version} is lower than active v${maxExistingVersion}.`],
      });
      continue;
    }

    let finalDoc = doc;
    if (sameSeriesDocs.length > 0) {
      const priorActiveIndex = documents.findIndex(
        (d) => d.seriesId === doc.seriesId && d.version === maxExistingVersion,
      );
      if (priorActiveIndex !== -1) {
        const prior = documents[priorActiveIndex];
        const archivedSnapshot = {
          ...prior,
          status: 'superseded',
          effectivePeriod: {
            ...prior.effectivePeriod,
            effectiveTo: prior.effectivePeriod?.effectiveTo || doc.effectivePeriod?.effectiveFrom || referenceDate,
          },
          provenance: {
            ...prior.provenance,
            retrievalStatus: 'archived',
            supersededBy: doc.id,
          },
        };
        documents[priorActiveIndex] = archivedSnapshot;
        finalDoc = sealDocumentRecord({
          ...doc,
          previousVersion: prior.version,
          archivedHistory: [...(prior.archivedHistory || []), archivedSnapshot],
          provenance: {
            ...doc.provenance,
            previousChecksum: prior.provenance?.checksum || computeDocumentDigest(prior),
          },
        });
        report.supersededDocuments.push({
          priorId: prior.id,
          newId: finalDoc.id,
          seriesId: doc.seriesId,
        });
      }
    }

    documents.push(finalDoc);
    report.acceptedDocuments.push(finalDoc);

    const routeDocs = documents.filter((d) => d.routeId === finalDoc.routeId);
    const routeConflicts = detectRouteDocumentConflicts(routeDocs);
    for (const conflict of routeConflicts) {
      const alreadyQueued = moderationQueue.some(
        (m) => m.routeId === finalDoc.routeId && m.category === 'conflict' && m.status === 'conflict_unresolved',
      );
      if (!alreadyQueued) {
        moderationQueue.push({
          id: `mod-conflict-${finalDoc.routeId}-${moderationQueue.length + 1}`,
          routeId: finalDoc.routeId,
          documentSeriesId: finalDoc.seriesId,
          category: 'conflict',
          status: 'conflict_unresolved',
          severity: 'high',
          summary: conflict.summary,
          containsSensitive: false,
          createdAt: referenceDate,
          updatedAt: referenceDate,
          auditTrail: [
            {
              at: referenceDate,
              actorRole: role,
              fromStatus: null,
              toStatus: 'conflict_unresolved',
              note: 'Detected conflicting official disclosures for the same route.',
            },
          ],
        });
        report.quarantinedConflicts.push({
          id: finalDoc.id,
          seriesId: finalDoc.seriesId,
          reason: conflict.type,
        });
      }
    }
  }

  return {
    dataset: {
      ...dataset,
      authorities,
      locations,
      routes,
      stops,
      documents,
      statuses,
      moderationQueue,
    },
    report,
  };
}

/**
 * Records a family/commuter observation in the isolated public_submission layer.
 * Blocks student-level location fields and auto-holds notes containing personal details.
 */
export function createPublicSubmission(
  input,
  existingSubmissions = [],
  referenceDate = DEFAULT_REFERENCE_DATE,
) {
  if (!input || typeof input !== 'object') {
    return { error: 'Submission payload is required.' };
  }
  const forbiddenKeys = findForbiddenSensitiveKeys(input);
  if (forbiddenKeys.length > 0) {
    return {
      error: `Blocked student-level location or PII fields: ${forbiddenKeys.join(', ')}.`,
    };
  }
  const allowedCategories = [
    'missing_stop_signage',
    'accessibility_barrier',
    'unposted_diversion',
    'schedule_mismatch',
    'broken_source_link',
    'other',
  ];
  if (!allowedCategories.includes(input.category)) {
    return { error: 'Select a valid public observation category.' };
  }
  const rawNote = String(input.note || '').trim();
  if (rawNote.length < 8 || rawNote.length > 500) {
    return { error: 'Observation note must be between 8 and 500 characters.' };
  }
  const sensitiveHits = detectSensitiveText(rawNote);
  const redactedNote = redactSensitiveText(rawNote, 500);
  const submittedAt = normalizePortalDate(input.submittedAt) || referenceDate;
  if (!isValidIsoDate(submittedAt)) {
    return { error: 'Invalid submission calendar date.' };
  }

  const duplicate = existingSubmissions.find(
    (s) => s.routeId === input.routeId && s.category === input.category && s.note === redactedNote,
  );
  if (duplicate) {
    return { error: 'Duplicate observation already recorded for this route.' };
  }

  const submission = {
    id: `sub-${Date.now().toString(36)}-${(existingSubmissions.length + 1).toString(36)}`,
    routeId: String(input.routeId || '').trim(),
    stopId: String(input.stopId || '').trim() || null,
    dataLayer: DATA_LAYERS.PUBLIC_SUBMISSION,
    verifiedOfficial: false,
    category: input.category,
    submittedAt,
    note: redactedNote,
    sensitiveDetected: sensitiveHits.length > 0,
  };

  const moderationItem = {
    id: `mod-${submission.id}`,
    routeId: submission.routeId,
    documentSeriesId: submission.id,
    category: sensitiveHits.length > 0 ? 'sensitive_record' : 'public_submission',
    status: sensitiveHits.length > 0 ? 'held_sensitive' : 'queued',
    severity: sensitiveHits.length > 0 ? 'high' : 'low',
    summary:
      sensitiveHits.length > 0
        ? `Public observation automatically held and redacted (${sensitiveHits.join(', ')} detected).`
        : `Public observation (${submission.category}) queued for editorial review.`,
    containsSensitive: sensitiveHits.length > 0,
    createdAt: referenceDate,
    updatedAt: referenceDate,
    auditTrail: [
      {
        at: referenceDate,
        actorRole: ROLES.PUBLIC_VIEWER,
        fromStatus: null,
        toStatus: sensitiveHits.length > 0 ? 'held_sensitive' : 'queued',
        note:
          sensitiveHits.length > 0
            ? 'Auto-held due to student-location or personal identifier match.'
            : 'Submitted by public viewer.',
      },
    ],
  };

  return { submission, moderationItem };
}

/**
 * Transitions a moderation item while enforcing least-privilege RBAC and sensitive-record gates.
 */
export function transitionModerationItem(
  queue,
  itemId,
  nextStatus,
  {
    role = ROLES.PUBLIC_VIEWER,
    note = '',
    referenceDate = DEFAULT_REFERENCE_DATE,
    redactionConfirmed = false,
  } = {},
) {
  const index = (queue || []).findIndex((item) => item.id === itemId);
  if (index === -1) {
    return { error: 'Moderation item not found.' };
  }
  const current = queue[index];
  if (!REVIEW_CATEGORIES.includes(current.category)) {
    return { error: 'Unsupported moderation item category.' };
  }

  const stillSensitive = current.containsSensitive && !redactionConfirmed;
  if (!canTransitionModeration(role, current.status, nextStatus, { containsSensitive: stillSensitive })) {
    return {
      error:
        stillSensitive && ['verified_for_update', 'resolved_applied'].includes(nextStatus)
          ? 'Sensitive record must have redaction confirmed and pass review before verification.'
          : `Permission denied or invalid transition (${current.status} -> ${nextStatus}) for role "${role}".`,
    };
  }

  const updated = {
    ...current,
    status: nextStatus,
    containsSensitive:
      nextStatus === 'under_review' && redactionConfirmed ? false : current.containsSensitive,
    updatedAt: referenceDate,
    auditTrail: [
      ...(current.auditTrail || []),
      {
        at: referenceDate,
        actorRole: role,
        fromStatus: current.status,
        toStatus: nextStatus,
        note: redactSensitiveText(note || `Transitioned to ${nextStatus}`, 240),
      },
    ],
  };

  const nextQueue = [...queue];
  nextQueue[index] = updated;
  return { queue: nextQueue, item: updated };
}
