/**
 * @file ingestion.js
 * @description Ingestion adapters, schema & jurisdiction boundary validation, canonical
 * deduplication, immutable version history, duplicate building detection, source-health
 * checks, public submission intake, and moderation workflow transitions (#5607).
 */

import {
  DATA_LAYERS,
  DEFAULT_REFERENCE_DATE,
  DOCUMENT_KINDS,
  HEALTH_STATES,
  REVIEW_CATEGORIES,
  REVIEW_DUE_SOON_DAYS,
  SCHEMA_VERSION,
  STALE_AFTER_DAYS,
  daysBetweenIso,
  isValidIsoDate,
  migrateDocumentToCurrentVersion,
  sealDocumentRecord,
  validateAuthority,
  validateDocument,
  validateLocation,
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

function normText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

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
 * Adapter 1: Normalizes a v0.9.0 or v1.0.0 project document record and seals its digest.
 */
export function adaptNormalizedDocument(rawDoc) {
  const { record, migrated, fromVersion, toVersion } = migrateDocumentToCurrentVersion(rawDoc);
  return {
    adapter: 'normalized_project_document',
    migrated,
    fromVersion,
    toVersion,
    record: sealDocumentRecord(record),
  };
}

/**
 * Adapter 2: Converts a flat portal/CSV extract row into a normalized v1.0.0 document
 * without fabricating missing baseline consumption, methodology, or dates.
 */
export function adaptFlatPortalExtract(rawRow = {}) {
  if (!rawRow || typeof rawRow !== 'object' || Array.isArray(rawRow)) {
    throw new Error('Portal extract row must be a plain object.');
  }
  const kind = rawRow.documentKind || rawRow.kind || DOCUMENT_KINDS.ENERGY_AUDIT;
  const publishedAt = normalizePortalDate(rawRow.published_date || rawRow.publishedAt) || null;
  const retrievedAt =
    normalizePortalDate(rawRow.retrieved_at || rawRow.retrievedAt) ||
    (normalizePortalDate(rawRow.last_verified_date || rawRow.lastVerifiedDate)
      ? `${normalizePortalDate(rawRow.last_verified_date || rawRow.lastVerifiedDate)}T00:00:00Z`
      : '');
  const lastVerifiedDate =
    normalizePortalDate(rawRow.last_verified_date || rawRow.lastVerifiedDate) ||
    (retrievedAt ? retrievedAt.slice(0, 10) : '');
  const version = Number.isSafeInteger(Number(rawRow.version)) && Number(rawRow.version) >= 1
    ? Number(rawRow.version)
    : 1;

  const base = {
    id: rawRow.id || `${kind}-${rawRow.ref_no || rawRow.referenceNumber || 'record'}`.toLowerCase().replace(/[^a-z0-9._-]+/g, '-'),
    seriesId: rawRow.seriesId || rawRow.series_id || rawRow.id || `${kind}-${rawRow.ref_no || 'series'}`.toLowerCase().replace(/[^a-z0-9._-]+/g, '-'),
    projectId: rawRow.projectId || rawRow.project_id || '',
    authorityId: rawRow.authorityId || rawRow.authority_id || '',
    locationId: rawRow.locationId || rawRow.location_id || '',
    documentKind: kind,
    title: rawRow.title || '',
    referenceNumber: rawRow.referenceNumber || rawRow.ref_no || '',
    version,
    previousVersion: version === 1 ? null : version - 1,
    status: rawRow.status || 'partial_or_pending',
    effectivePeriod: {
      effectiveFrom: normalizePortalDate(rawRow.effective_from || rawRow.effectiveFrom) || publishedAt || null,
      effectiveTo: normalizePortalDate(rawRow.effective_to || rawRow.effectiveTo) || null,
    },
    provenance: {
      sourceName: rawRow.source_name || rawRow.sourceName || '',
      sourceUrl: rawRow.source_url || rawRow.sourceUrl || '',
      referenceNumber: rawRow.referenceNumber || rawRow.ref_no || '',
      publishedAt,
      retrievedAt,
      lastVerifiedDate,
      checksum: rawRow.checksum || '',
      retrievalStatus: rawRow.retrieval_status || rawRow.retrievalStatus || 'verified',
      availabilityNote: rawRow.availability_note || rawRow.availabilityNote || '',
    },
  };

  if (kind === DOCUMENT_KINDS.ENERGY_AUDIT) {
    base.baselineConsumption = rawRow.baseline_consumption === '' || rawRow.baseline_consumption == null
      ? null
      : Number(rawRow.baseline_consumption);
    base.energyUnit = rawRow.energy_unit || rawRow.energyUnit || 'kwh';
    base.baselinePeriod = {
      from: normalizePortalDate(rawRow.baseline_from) || null,
      to: normalizePortalDate(rawRow.baseline_to) || null,
    };
    base.methodology = rawRow.methodology || 'missing';
    base.methodologyNote = rawRow.methodology_note || rawRow.methodologyNote || '';
    base.auditorType = rawRow.auditor_type || 'Not specified';
    base.projectedSavingsValue = rawRow.projected_savings_value == null || rawRow.projected_savings_value === ''
      ? null
      : Number(rawRow.projected_savings_value);
    base.projectedSavingsUnit = rawRow.projected_savings_unit || base.energyUnit;
    base.projectedSavingsPct = rawRow.projected_savings_pct == null || rawRow.projected_savings_pct === ''
      ? null
      : Number(rawRow.projected_savings_pct);
  } else if (kind === DOCUMENT_KINDS.PERFORMANCE_REPORT) {
    const pFrom = normalizePortalDate(rawRow.period_from || rawRow.periodFrom);
    const pTo = normalizePortalDate(rawRow.period_to || rawRow.periodTo);
    const diff = pFrom && pTo ? daysBetweenIso(pFrom, pTo) : null;
    base.linkedBaselineDocId = rawRow.linked_baseline_doc_id || rawRow.linkedBaselineDocId || '';
    base.linkedBaselineVersion = Number(rawRow.linked_baseline_version || rawRow.linkedBaselineVersion || 1);
    base.reportingCycle = rawRow.reporting_cycle || rawRow.reportingCycle || 'Disclosed period';
    base.measurementPeriod = {
      from: pFrom || null,
      to: pTo || null,
      days: diff !== null && diff >= 0 ? diff + 1 : null,
      completeness: rawRow.completeness || 'partial',
    };
    base.measuredConsumption = rawRow.measured_consumption == null || rawRow.measured_consumption === ''
      ? null
      : Number(rawRow.measured_consumption);
    base.energyUnit = rawRow.energy_unit || rawRow.energyUnit || 'kwh';
    base.methodology = rawRow.methodology || 'missing';
    base.methodologyNote = rawRow.methodology_note || rawRow.methodologyNote || '';
    base.normalizedWeatherNote = rawRow.weather_note || '';
  } else if (kind === DOCUMENT_KINDS.FUNDING_ORDER) {
    base.grantScheme = rawRow.grant_scheme || '';
    base.sanctionOrderNumber = base.referenceNumber;
    base.sanctionedAmountInr = rawRow.sanctioned_amount_inr == null ? null : Number(rawRow.sanctioned_amount_inr);
    base.releasedAmountInr = rawRow.released_amount_inr == null ? null : Number(rawRow.released_amount_inr);
    base.retrofitScopeSummary = rawRow.scope_summary || '';
    base.fundingSource = rawRow.funding_source || '';
  } else if (kind === DOCUMENT_KINDS.PROCUREMENT) {
    base.tenderReference = base.referenceNumber;
    base.procurementMethod = rawRow.procurement_method || 'Open e-Tender';
    base.contractorEntity = rawRow.contractor_entity || '';
    base.awardedAmountInr = rawRow.awarded_amount_inr == null ? null : Number(rawRow.awarded_amount_inr);
  } else if (kind === DOCUMENT_KINDS.INSTALLATION_MILESTONE) {
    base.milestoneName = rawRow.milestone_name || rawRow.title || '';
    base.commissionedPct = rawRow.commissioned_pct == null ? null : Number(rawRow.commissioned_pct);
    base.commissioningStatus = rawRow.commissioning_status || 'in_progress';
    base.inspectionDate = normalizePortalDate(rawRow.inspection_date) || null;
  }

  return {
    adapter: 'flat_portal_extract',
    migrated: false,
    record: sealDocumentRecord(base),
  };
}

/**
 * Evaluates source-health status for a document relative to referenceDate.
 */
export function assessDocumentHealth(doc, conflicts = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const reasons = [];
  const p = doc?.provenance || {};
  const hasMissingProvenance =
    !p.sourceName?.trim() ||
    !p.sourceUrl?.trim() ||
    !isOfficialGovernmentUrl(p.sourceUrl) ||
    !p.retrievedAt?.trim() ||
    !isValidIsoDate(p.lastVerifiedDate) ||
    !p.checksum?.trim();

  if (hasMissingProvenance || p.retrievalStatus === 'missing_provenance') {
    reasons.push('Missing official HTTPS source URL, retrieval timestamp, checksum, or verification date.');
  }

  const seriesConflicts = conflicts.filter(
    (c) => c.seriesId === (doc.seriesId || doc.id) || c.existingRecordId === doc.id,
  );
  if (seriesConflicts.length > 0) {
    reasons.push(...seriesConflicts.map((c) => c.reason));
  }

  if (p.retrievalStatus === 'unavailable' || p.retrievalStatus === 'withdrawn' || doc.status === 'unavailable') {
    reasons.push(p.availabilityNote || 'Official source endpoint marked unavailable or withdrawn.');
  }

  let ageDays = null;
  if (isValidIsoDate(p.lastVerifiedDate) && isValidIsoDate(referenceDate)) {
    ageDays = daysBetweenIso(p.lastVerifiedDate, referenceDate);
    if (ageDays < 0) {
      reasons.push(`Verification date (${p.lastVerifiedDate}) is in the future relative to ${referenceDate}.`);
    } else if (ageDays > STALE_AFTER_DAYS) {
      reasons.push(`Last verified ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day freshness window).`);
    } else if (ageDays > REVIEW_DUE_SOON_DAYS) {
      reasons.push(`Last verified ${ageDays} days ago (review due within 30 days).`);
    }
  }

  let state = HEALTH_STATES.HEALTHY;
  if (hasMissingProvenance || p.retrievalStatus === 'missing_provenance') {
    state = HEALTH_STATES.MISSING_PROVENANCE;
  } else if (seriesConflicts.length > 0) {
    state = HEALTH_STATES.CONFLICTING;
  } else if (p.retrievalStatus === 'unavailable' || p.retrievalStatus === 'withdrawn' || doc.status === 'unavailable') {
    state = HEALTH_STATES.UNAVAILABLE;
  } else if (ageDays === null || ageDays < 0 || ageDays > STALE_AFTER_DAYS) {
    state = HEALTH_STATES.STALE;
  } else if (ageDays > REVIEW_DUE_SOON_DAYS) {
    state = HEALTH_STATES.REVIEW_DUE_SOON;
  }

  return { state, ageDays, reasons };
}

/**
 * Detects duplicate building assets (same buildingCode or same name+district under distinct location IDs).
 */
export function detectDuplicateLocations(locations = []) {
  const byCode = new Map();
  const byNameDistrict = new Map();
  const duplicateAlerts = [];

  for (const loc of locations) {
    const code = normText(loc.buildingCode);
    if (code) {
      if (!byCode.has(code)) byCode.set(code, []);
      byCode.get(code).push(loc.id);
    }
    const nameDist = `${normText(loc.buildingName)}|${normText(loc.district)}|${normText(loc.state)}`;
    if (normText(loc.buildingName) && normText(loc.district)) {
      if (!byNameDistrict.has(nameDist)) byNameDistrict.set(nameDist, []);
      byNameDistrict.get(nameDist).push(loc.id);
    }
  }

  for (const [code, ids] of byCode.entries()) {
    if (new Set(ids).size > 1) {
      duplicateAlerts.push({ type: 'duplicate_building_code', key: code, locationIds: [...new Set(ids)] });
    }
  }
  for (const [key, ids] of byNameDistrict.entries()) {
    if (new Set(ids).size > 1) {
      duplicateAlerts.push({ type: 'duplicate_name_district', key, locationIds: [...new Set(ids)] });
    }
  }
  return duplicateAlerts;
}

/**
 * Ingests a batch of documents (and optional authorities/locations/projects) with strict
 * validation, canonical hash deduplication, immutable history preservation, and conflict quarantine.
 */
export function ingestRecordsBatch(
  dataset,
  incoming = {},
  { role = ROLES.EDITOR, referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  assertPermission(role, PERMISSIONS.RUN_INGESTION_BATCH);

  const authorities = [...(dataset.authorities || [])];
  const locations = [...(dataset.locations || [])];
  const projects = [...(dataset.projects || [])];
  const documents = [...(dataset.documents || [])];
  const conflicts = [...(dataset.conflicts || [])];
  const moderationQueue = [...(dataset.moderationQueue || [])];

  const report = {
    addedAuthorities: 0,
    addedLocations: 0,
    addedProjects: 0,
    acceptedDocuments: [],
    archivedReplacements: [],
    duplicatesSkipped: [],
    quarantinedConflicts: [],
    quarantinedSensitive: [],
    rejected: [],
  };

  const authMap = new Map(authorities.map((a) => [a.id, a]));
  const locMap = new Map(locations.map((l) => [l.id, l]));
  const projMap = new Map(projects.map((p) => [p.id, p]));

  for (const auth of incoming.authorities || []) {
    const errs = validateAuthority(auth);
    if (errs.length || findForbiddenSensitiveKeys(auth).length) {
      report.rejected.push({ id: auth?.id || 'authority', errors: errs.length ? errs : ['Sensitive key blocked.'] });
      continue;
    }
    if (!authMap.has(auth.id)) {
      authorities.push(auth);
      authMap.set(auth.id, auth);
      report.addedAuthorities += 1;
    }
  }

  for (const loc of incoming.locations || []) {
    const errs = validateLocation(loc, authMap);
    if (errs.length || findForbiddenSensitiveKeys(loc).length) {
      report.rejected.push({ id: loc?.id || 'location', errors: errs.length ? errs : ['Sensitive key blocked.'] });
      continue;
    }
    if (!locMap.has(loc.id)) {
      locations.push(loc);
      locMap.set(loc.id, loc);
      report.addedLocations += 1;
    }
  }

  for (const proj of incoming.projects || []) {
    if (!proj?.id || !authMap.has(proj.authorityId) || !locMap.has(proj.locationId)) {
      report.rejected.push({ id: proj?.id || 'project', errors: ['Project missing valid authorityId or locationId.'] });
      continue;
    }
    if (!projMap.has(proj.id)) {
      projects.push(proj);
      projMap.set(proj.id, proj);
      report.addedProjects += 1;
    }
  }

  for (const rawItem of incoming.documents || []) {
    let adapted;
    try {
      adapted = adaptNormalizedDocument(rawItem);
    } catch (err) {
      report.rejected.push({ id: rawItem?.id || 'unknown', errors: [err.message] });
      continue;
    }
    const candidate = adapted.record;

    const sensitiveKeys = findForbiddenSensitiveKeys(rawItem);
    const sensitiveText = [
      ...detectSensitiveText(candidate.title),
      ...detectSensitiveText(candidate.methodologyNote),
      ...detectSensitiveText(candidate.contractorEntity),
    ];
    if (sensitiveKeys.length > 0 || sensitiveText.length > 0) {
      const modId = `mod-sens-${candidate.seriesId}-v${candidate.version}`;
      if (!moderationQueue.some((item) => item.id === modId)) {
        moderationQueue.push({
          id: modId,
          projectId: candidate.projectId || 'unassigned',
          documentSeriesId: candidate.seriesId,
          category: 'sensitive_record',
          status: 'held_sensitive',
          severity: 'high',
          summary: `Blocked incoming record "${candidate.id}" containing sensitive identifier keys/patterns (${[...sensitiveKeys, ...sensitiveText].join(', ')}).`,
          containsSensitive: true,
          createdAt: referenceDate,
          updatedAt: referenceDate,
          auditTrail: [
            {
              at: referenceDate,
              actorRole: role,
              fromStatus: null,
              toStatus: 'held_sensitive',
              note: 'Held automatically by privacy guard during ingestion.',
            },
          ],
        });
      }
      report.quarantinedSensitive.push({ id: candidate.id, reasons: [...sensitiveKeys, ...sensitiveText] });
      continue;
    }

    const validationErrors = validateDocument(candidate, { authoritiesById: authMap, locationsById: locMap });
    if (!isOfficialGovernmentUrl(candidate.provenance.sourceUrl)) {
      validationErrors.push('sourceUrl must be a valid HTTPS government/academic portal URL.');
    }
    if (projMap.size > 0 && !projMap.has(candidate.projectId)) {
      validationErrors.push(`Unknown projectId "${candidate.projectId}".`);
    }
    if (validationErrors.length > 0) {
      report.rejected.push({ id: candidate.id, errors: validationErrors });
      continue;
    }

    const seriesDocs = documents
      .filter((d) => (d.seriesId || d.id) === candidate.seriesId)
      .sort((a, b) => a.version - b.version);

    const exactMatch = seriesDocs.find((d) => d.version === candidate.version);
    if (exactMatch) {
      const sameDigest =
        exactMatch.provenance.canonicalDigest === candidate.provenance.canonicalDigest &&
        exactMatch.provenance.checksum === candidate.provenance.checksum;
      if (sameDigest) {
        report.duplicatesSkipped.push({ id: candidate.id, seriesId: candidate.seriesId, version: candidate.version });
      } else {
        const conflictEntry = {
          id: `conflict-${candidate.seriesId}-v${candidate.version}-${conflicts.length + 1}`,
          seriesId: candidate.seriesId,
          projectId: candidate.projectId,
          documentKind: candidate.documentKind,
          version: candidate.version,
          reason: `Conflicting payload for ${candidate.seriesId} at version ${candidate.version}; existing record preserved without overwrite.`,
          existingRecordId: exactMatch.id,
          conflictingRecord: candidate,
        };
        conflicts.push(conflictEntry);
        moderationQueue.push({
          id: `mod-${conflictEntry.id}`,
          projectId: candidate.projectId,
          documentSeriesId: candidate.seriesId,
          category: 'conflict',
          status: 'conflict_unresolved',
          severity: 'high',
          summary: conflictEntry.reason,
          containsSensitive: false,
          createdAt: referenceDate,
          updatedAt: referenceDate,
          auditTrail: [
            {
              at: referenceDate,
              actorRole: role,
              fromStatus: null,
              toStatus: 'conflict_unresolved',
              note: 'Quarantined conflicting document version during ingestion.',
            },
          ],
        });
        report.quarantinedConflicts.push({ id: candidate.id, seriesId: candidate.seriesId, version: candidate.version });
      }
      continue;
    }

    const latest = seriesDocs.at(-1);
    if (latest) {
      if (candidate.version < latest.version) {
        report.rejected.push({
          id: candidate.id,
          errors: [`Version regression: incoming v${candidate.version} < current v${latest.version}.`],
        });
        continue;
      }
      if (candidate.version !== latest.version + 1) {
        report.rejected.push({
          id: candidate.id,
          errors: [`Version gap: expected v${latest.version + 1}, received v${candidate.version}.`],
        });
        continue;
      }
      if (latest.authorityId !== candidate.authorityId || latest.locationId !== candidate.locationId) {
        report.rejected.push({
          id: candidate.id,
          errors: ['Version update cannot change authorityId or locationId for an existing series.'],
        });
        continue;
      }
      const archivedPrior = sealDocumentRecord({
        ...latest,
        status: 'superseded',
        provenance: {
          ...latest.provenance,
          retrievalStatus: 'archived',
        },
      });
      const updatedRecord = sealDocumentRecord({
        ...candidate,
        archivedHistory: [...(latest.archivedHistory || []), archivedPrior],
        provenance: {
          ...candidate.provenance,
          previousChecksum: latest.provenance.checksum,
        },
      });
      const idx = documents.findIndex((d) => d.id === latest.id);
      documents[idx] = updatedRecord;
      report.archivedReplacements.push({
        seriesId: candidate.seriesId,
        archivedId: latest.id,
        newId: updatedRecord.id,
        version: updatedRecord.version,
      });
      report.acceptedDocuments.push(updatedRecord.id);
    } else {
      documents.push(candidate);
      report.acceptedDocuments.push(candidate.id);
    }
  }

  return {
    dataset: {
      schemaVersion: SCHEMA_VERSION,
      authorities,
      locations,
      projects,
      documents,
      conflicts,
      publicSubmissions: [...(dataset.publicSubmissions || [])],
      moderationQueue,
    },
    report,
    duplicateLocations: detectDuplicateLocations(locations),
  };
}

/**
 * Records an unverified public submission strictly outside official/derived layers.
 * Automatically places submissions containing sensitive patterns on hold for moderation.
 */
export function createPublicSubmission(
  input,
  { existingSubmissions = [], referenceDate = DEFAULT_REFERENCE_DATE } = {},
) {
  if (!input || typeof input !== 'object') {
    return { error: 'Submission must be an object.' };
  }
  const forbiddenKeys = findForbiddenSensitiveKeys(input);
  if (forbiddenKeys.length > 0) {
    return { error: `Blocked sensitive fields: ${forbiddenKeys.join(', ')}. Do not submit personal details.` };
  }
  const allowedCategories = ['missing_report', 'meter_discrepancy', 'broken_link', 'commissioning_note', 'other'];
  if (!allowedCategories.includes(input.category)) {
    return { error: 'Select a supported public observation category.' };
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
    (s) => s.projectId === input.projectId && s.category === input.category && s.note === redactedNote,
  );
  if (duplicate) {
    return { error: 'Duplicate observation already recorded for this project.' };
  }

  const submission = {
    id: `sub-${Date.now().toString(36)}-${(existingSubmissions.length + 1).toString(36)}`,
    projectId: String(input.projectId || '').trim(),
    locationId: String(input.locationId || '').trim(),
    dataLayer: DATA_LAYERS.PUBLIC_SUBMISSION,
    verifiedOfficial: false,
    category: input.category,
    submittedAt,
    note: redactedNote,
    sensitiveDetected: sensitiveHits.length > 0,
  };

  const moderationItem = {
    id: `mod-${submission.id}`,
    projectId: submission.projectId,
    documentSeriesId: submission.id,
    category: sensitiveHits.length > 0 ? 'sensitive_record' : 'public_submission',
    status: sensitiveHits.length > 0 ? 'held_sensitive' : 'queued',
    severity: sensitiveHits.length > 0 ? 'high' : 'low',
    summary: sensitiveHits.length > 0
      ? `Public submission automatically held and redacted (${sensitiveHits.join(', ')} detected).`
      : `Public submission (${submission.category}) awaiting editorial triage.`,
    containsSensitive: sensitiveHits.length > 0,
    createdAt: referenceDate,
    updatedAt: referenceDate,
    auditTrail: [
      {
        at: referenceDate,
        actorRole: ROLES.PUBLIC_VIEWER,
        fromStatus: null,
        toStatus: sensitiveHits.length > 0 ? 'held_sensitive' : 'queued',
        note: sensitiveHits.length > 0 ? 'Auto-held due to sensitive text match.' : 'Submitted by public viewer.',
      },
    ],
  };

  return { submission, moderationItem };
}

/**
 * Transitions a moderation queue item while enforcing RBAC permission boundaries and
 * preventing sensitive records from advancing to verified/resolved states prematurely.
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
      error: stillSensitive && ['verified_for_update', 'resolved_applied'].includes(nextStatus)
        ? 'Sensitive record must have redaction confirmed and pass review before verification.'
        : `Permission denied or invalid state transition (${current.status} -> ${nextStatus}) for role "${role}".`,
    };
  }

  const updated = {
    ...current,
    status: nextStatus,
    containsSensitive: nextStatus === 'under_review' && redactionConfirmed ? false : current.containsSensitive,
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
