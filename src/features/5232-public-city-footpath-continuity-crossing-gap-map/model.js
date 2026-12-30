/**
 * Core domain engine for Public City Footpath Continuity and Accessible
 * Crossing Gap Mapping Tool (#5232).
 *
 * Shared cleanly between the React UI and the serverless API handler:
 * - Safety-without-evidence disclosure guard (never marks route gaps safe/unsafe without evidence)
 * - Individual accessible feature tracking & summarization
 * - Strict separation between verified observations and unverified community reports
 * - Duplicate report linking with cycle & self-link prevention (without deleting history)
 * - Versioned record creation, amendments, repair commitments, superseding, and transitions
 * - Conflict detection (stale sources, cross-jurisdiction, contradicting audits, overdue repairs)
 * - Plain-language + official-term search, accessibility feature filters, deterministic sort & match reasons
 * - Public projection guaranteeing reporter location protection
 */

import {
  ACCESSIBLE_FEATURES,
  ACCESSIBLE_FEATURE_KEYS,
  AUTHORITIES,
  CONTINUITY_STATES,
  DEFAULT_SOURCE_URLS,
  EVENT_TYPES,
  FEATURE_STATUSES,
  FEATURE_STATUS_LABELS,
  JURISDICTION_AUTHORITIES,
  JURISDICTIONS,
  RECORD_TIERS,
  RECORD_TYPES,
  ROLE_CAPABILITIES,
  SAFETY_DISCLOSURE_STATES,
  SCHEMA_VERSION,
  SEARCH_SYNONYMS,
  SEGMENT_STATUSES,
  STATUS_DESCRIPTIONS,
  VALID_STATUS_TRANSITIONS,
  detectSensitiveData,
  generateStableId,
  redactObservationForPublic,
  redactRecordForPublic,
  sanitizeText,
  validateSourceUrl,
} from './catalog.js';
import {
  analyzeCorridorContinuity,
  protectReporterLocationForMap,
  validateSegmentGeometry,
} from './geometry.js';
import {
  computeMissingFields,
  getFreshnessSummary,
  isValidCalendarDate,
  todayUtc,
  validateRecord,
} from './storage.js';

/**
 * Evaluates whether a route gap/segment has sufficient dated evidence to describe
 * physical barriers or features — and strictly refuses blanket "safe" or "unsafe"
 * labels whenever verified physical evidence is absent, unverified, or stale.
 */
export function assessSafetyEvidenceDisclosure(record, nowDate = todayUtc()) {
  if (!record || typeof record !== 'object') {
    return {
      state: SAFETY_DISCLOSURE_STATES.UNASSESSED_EVIDENCE_REQUIRED,
      canDescribeSafety: false,
      badgeLabel: 'Unassessed — Evidence Required (Not Classified Safe/Unsafe)',
      explanation: 'No record loaded; cannot classify segment safety.',
      missingEvidenceReasons: ['Missing segment record.'],
    };
  }

  const freshness = getFreshnessSummary(record, nowDate);
  const verifiedObs = Array.isArray(record.verifiedObservations) ? record.verifiedObservations : [];
  const features = record.accessibleFeatures || {};
  const recordedFeatures = Object.values(features).filter(
    (f) => f && f.status && f.status !== FEATURE_STATUSES.UNVERIFIED && isValidCalendarDate(f.evidenceDate)
  );

  const missingEvidenceReasons = [];
  if (verifiedObs.length === 0 && recordedFeatures.length === 0) {
    missingEvidenceReasons.push('No dated verified observation or individually verified accessible feature recorded.');
  }
  if (freshness.isStale) {
    missingEvidenceReasons.push(freshness.reason);
  }
  if (record.recordTier === RECORD_TIERS.COMMUNITY_OBSERVATION && verifiedObs.length === 0) {
    missingEvidenceReasons.push('Only unverified community observation exists; awaiting official or audited verification.');
  }

  if (missingEvidenceReasons.length > 0) {
    return {
      state: SAFETY_DISCLOSURE_STATES.UNASSESSED_EVIDENCE_REQUIRED,
      canDescribeSafety: false,
      badgeLabel: 'Unassessed — Evidence Required (Not Classified Safe/Unsafe)',
      explanation:
        'Route gaps and crossings are never described as safe or unsafe without current verified evidence. Inspect unverified reports separately or submit dated field observations.',
      missingEvidenceReasons,
    };
  }

  const hasBarrier = Object.values(features).some(
    (f) => f && (f.status === FEATURE_STATUSES.MISSING || f.status === FEATURE_STATUSES.DAMAGED_OR_PARTIAL)
  );

  if (hasBarrier) {
    return {
      state: SAFETY_DISCLOSURE_STATES.EVIDENCE_BACKED_BARRIER_RECORDED,
      canDescribeSafety: true,
      badgeLabel: 'Evidence-Backed Barrier Recorded (Non-Statutory)',
      explanation:
        'Specific missing or damaged accessibility features are documented from dated evidence. This reflects observed barrier evidence, not an official safety rating.',
      missingEvidenceReasons: [],
    };
  }

  return {
    state: SAFETY_DISCLOSURE_STATES.EVIDENCE_BACKED_FEATURES_RECORDED,
    canDescribeSafety: true,
    badgeLabel: 'Evidence-Backed Features Verified (Not Safety Certification)',
    explanation:
      'Individual features carry dated verified evidence. Civic Help Setu does not issue blanket safe/unsafe certifications.',
    missingEvidenceReasons: [],
  };
}

export function summarizeAccessibleFeatures(record) {
  const features = record?.accessibleFeatures || {};
  const keys = Object.keys(features).filter((k) => ACCESSIBLE_FEATURES[k]);
  const entries = keys.map((key) => {
    const def = ACCESSIBLE_FEATURES[key];
    const entry = features[key] || {};
    const status = entry.status || FEATURE_STATUSES.UNVERIFIED;
    return {
      key,
      label: def.label,
      scope: def.scope,
      standardRef: def.standardRef,
      status,
      statusLabel: FEATURE_STATUS_LABELS[status] || status,
      evidenceDate: entry.evidenceDate || null,
      sourceTier: entry.sourceTier || RECORD_TIERS.COMMUNITY_OBSERVATION,
      note: sanitizeText(entry.note || '', 300),
    };
  });

  return {
    totalFeatures: entries.length,
    entries,
    presentVerifiedCount: entries.filter((e) => e.status === FEATURE_STATUSES.PRESENT_VERIFIED).length,
    damagedOrPartialCount: entries.filter((e) => e.status === FEATURE_STATUSES.DAMAGED_OR_PARTIAL).length,
    missingCount: entries.filter((e) => e.status === FEATURE_STATUSES.MISSING).length,
    unverifiedCount: entries.filter((e) => e.status === FEATURE_STATUSES.UNVERIFIED).length,
  };
}

export function createSegmentRecord(options = {}, now = new Date().toISOString()) {
  const jurisdiction = options.jurisdiction || 'IN';
  const authority = options.authority || JURISDICTION_AUTHORITIES[jurisdiction]?.[0] || 'IN_MOHUA';
  const pubDate = options.publicationDate || todayUtc(new Date(now));
  const sourceUrl = options.sourceUrl || DEFAULT_SOURCE_URLS[authority] || DEFAULT_SOURCE_URLS[jurisdiction] || 'https://mohua.gov.in/';

  const record = {
    stableId: options.stableId || generateStableId(jurisdiction, authority, pubDate, options.sequenceNumber || 1),
    version: 1,
    schemaVersion: SCHEMA_VERSION,
    corridorId: sanitizeText(options.corridorId || `COR-${jurisdiction}-CUSTOM`, 64),
    corridorName: sanitizeText(options.corridorName || 'City Pedestrian Corridor', 160),
    sequenceOrder: Number.isFinite(Number(options.sequenceOrder)) ? Number(options.sequenceOrder) : 1,
    title: sanitizeText(options.title || '', 180),
    jurisdiction,
    locality: sanitizeText(options.locality || '', 160),
    authority,
    recordTier: options.recordTier || RECORD_TIERS.OFFICIAL_PUBLIC,
    recordType: options.recordType || RECORD_TYPES.FOOTPATH_SEGMENT,
    sourceTitle: sanitizeText(options.sourceTitle || AUTHORITIES[authority] || 'Official Source', 180),
    sourceUrl,
    publicationDate: pubDate,
    lastVerifiedDate: options.lastVerifiedDate ?? null,
    status: options.status || SEGMENT_STATUSES.DRAFT,
    continuityState: options.continuityState || CONTINUITY_STATES.UNASSESSED,
    provenanceNote: sanitizeText(options.provenanceNote || '', 400),
    officialClaim: sanitizeText(options.officialClaim || '', 600),
    explanatoryGuidance: sanitizeText(options.explanatoryGuidance || '', 600),
    limitationNotice: sanitizeText(
      options.limitationNotice || 'Civic Help Setu does not issue statutory safety certifications or file municipal complaints.',
      400
    ),
    geometry: {
      startNodeId: sanitizeText(options.geometry?.startNodeId || 'N-1', 40),
      endNodeId: sanitizeText(options.geometry?.endNodeId || 'N-2', 40),
      start: options.geometry?.start || null,
      end: options.geometry?.end || null,
      midpoint: options.geometry?.midpoint || options.geometry?.start || null,
      lengthMeters: options.geometry?.lengthMeters ?? null,
      clearWidthMeters: options.geometry?.clearWidthMeters ?? null,
      reporterLocationProtected: true,
    },
    accessibleFeatures: options.accessibleFeatures || {},
    verifiedObservations: Array.isArray(options.verifiedObservations) ? options.verifiedObservations : [],
    communityObservations: Array.isArray(options.communityObservations)
      ? options.communityObservations.map((o) => redactObservationForPublic(o)).filter(Boolean)
      : [],
    repairCommitments: Array.isArray(options.repairCommitments) ? options.repairCommitments : [],
    relationships: {
      amendments: Array.isArray(options.relationships?.amendments) ? options.relationships.amendments : [],
      referrals: Array.isArray(options.relationships?.referrals) ? options.relationships.referrals : [],
      followUpActions: Array.isArray(options.relationships?.followUpActions) ? options.relationships.followUpActions : [],
      supersedesId: options.relationships?.supersedesId || null,
      supersededById: options.relationships?.supersededById || null,
      duplicateOfId: options.relationships?.duplicateOfId || null,
      linkedDuplicates: Array.isArray(options.relationships?.linkedDuplicates) ? options.relationships.linkedDuplicates : [],
      crossingIds: Array.isArray(options.relationships?.crossingIds) ? options.relationships.crossingIds : [],
    },
    history: [
      {
        version: 1,
        timestamp: now,
        event: EVENT_TYPES.RECORD_CREATED,
        actorRole: options.actorRole || 'inspector',
        summary: sanitizeText(options.creationSummary || 'Segment record created.', 240),
      },
    ],
  };

  return record;
}

export function transitionSegmentStatus(record, nextStatus, { reason = '', actorRole = 'citizen', actorId = 'anon' } = {}, now = new Date().toISOString()) {
  if (!record || typeof record !== 'object') return { ok: false, error: 'Record not found.' };
  const caps = ROLE_CAPABILITIES[actorRole] || ROLE_CAPABILITIES.citizen;
  if (!caps.canTransitionOfficialStatus) {
    return { ok: false, statusCode: 403, error: 'Insufficient role to transition official segment status.' };
  }
  const allowed = VALID_STATUS_TRANSITIONS[record.status] || [];
  if (!allowed.includes(nextStatus)) {
    return { ok: false, statusCode: 400, error: `Transition from ${record.status} to ${nextStatus} is not allowed.` };
  }
  if (nextStatus === SEGMENT_STATUSES.OFFICIAL_PUBLISHED) {
    const check = validateRecord({ ...record, status: nextStatus }, todayUtc(new Date(now)));
    if (!check.valid) {
      return { ok: false, statusCode: 400, error: `Cannot publish incomplete/invalid record: ${check.errors[0]}` };
    }
  }

  const nextVersion = (record.version || 1) + 1;
  const updated = {
    ...record,
    version: nextVersion,
    status: nextStatus,
    history: [
      ...(record.history || []),
      {
        version: nextVersion,
        timestamp: now,
        event: EVENT_TYPES.STATUS_CHANGED,
        actorRole,
        actorId: sanitizeText(String(actorId), 40),
        fromStatus: record.status,
        toStatus: nextStatus,
        summary: sanitizeText(reason || `Status transitioned from ${record.status} to ${nextStatus}.`, 240),
      },
    ],
  };
  return { ok: true, record: updated };
}

export function addVerifiedObservation(record, observation = {}, { actorRole = 'citizen' } = {}, now = new Date().toISOString()) {
  const caps = ROLE_CAPABILITIES[actorRole] || ROLE_CAPABILITIES.citizen;
  if (!caps.canPublishVerifiedObservation) {
    return { ok: false, statusCode: 403, error: 'Only verified reviewers or admins may publish verified official observations.' };
  }
  const date = observation.date || todayUtc(new Date(now));
  if (!isValidCalendarDate(date)) {
    return { ok: false, statusCode: 400, error: 'Verified observation requires a valid YYYY-MM-DD date.' };
  }
  const urlCheck = validateSourceUrl(observation.sourceUrl || record.sourceUrl);
  if (!urlCheck.valid) {
    return { ok: false, statusCode: 400, error: urlCheck.reason };
  }
  const summary = sanitizeText(observation.summary || '', 500);
  if (!summary) return { ok: false, statusCode: 400, error: 'Observation summary is required.' };
  const pii = detectSensitiveData(summary);
  if (pii.length > 0) return { ok: false, statusCode: 400, error: `Remove personal data (${pii.join(', ')}).` };

  const nextVersion = (record.version || 1) + 1;
  const entry = {
    id: sanitizeText(observation.id || `VO-${Date.now().toString(36).toUpperCase()}`, 40),
    date,
    authority: observation.authority || record.authority,
    sourceUrl: urlCheck.url,
    summary,
  };

  let nextFeatures = { ...(record.accessibleFeatures || {}) };
  if (observation.featureKey && ACCESSIBLE_FEATURES[observation.featureKey] && observation.featureStatus) {
    nextFeatures[observation.featureKey] = {
      status: observation.featureStatus,
      evidenceDate: date,
      sourceTier: RECORD_TIERS.OFFICIAL_PUBLIC,
      note: summary,
    };
  }

  return {
    ok: true,
    record: {
      ...record,
      version: nextVersion,
      lastVerifiedDate: date,
      accessibleFeatures: nextFeatures,
      verifiedObservations: [...(record.verifiedObservations || []), entry],
      history: [
        ...(record.history || []),
        {
          version: nextVersion,
          timestamp: now,
          event: EVENT_TYPES.VERIFIED_OBSERVATION_ADDED,
          actorRole,
          summary: `Published verified observation ${entry.id}: ${summary.slice(0, 120)}`,
        },
      ],
    },
    observation: entry,
  };
}

export function addCommunityObservation(record, submission = {}, now = new Date().toISOString()) {
  if (!record || typeof record !== 'object') {
    return { ok: false, statusCode: 404, error: 'Target segment record not found.' };
  }
  const summary = sanitizeText(submission.summary || '', 500);
  if (summary.length < 8) {
    return { ok: false, statusCode: 400, error: 'Observation description must be at least 8 characters.' };
  }
  const pii = detectSensitiveData(summary);
  if (pii.length > 0) {
    return { ok: false, statusCode: 400, error: `Submission rejected to protect privacy (${pii.join(', ')}).` };
  }
  if (submission.observedDate && !isValidCalendarDate(submission.observedDate)) {
    return { ok: false, statusCode: 400, error: 'Invalid observedDate calendar format (expected YYYY-MM-DD).' };
  }

  const protectedLoc = protectReporterLocationForMap(submission, record.geometry);
  const obsId = sanitizeText(submission.id || `CO-${Date.now().toString(36).toUpperCase()}`, 40);

  const sanitizedObs = redactObservationForPublic({
    id: obsId,
    observationTier: RECORD_TIERS.COMMUNITY_OBSERVATION,
    category: submission.category || RECORD_TYPES.OBSTRUCTION_REPORT,
    featureKey: ACCESSIBLE_FEATURES[submission.featureKey] ? submission.featureKey : null,
    reportedFeatureStatus: submission.reportedFeatureStatus || FEATURE_STATUSES.UNVERIFIED,
    summary,
    observedDate: submission.observedDate || todayUtc(new Date(now)),
    submittedAt: now,
    moderationStatus: 'pending_review',
    duplicateOfId: null,
    publicAnchorZone: protectedLoc.publicAnchorZone,
    publicDisplayCoords: protectedLoc.publicDisplayCoords,
  });

  const nextVersion = (record.version || 1) + 1;
  return {
    ok: true,
    observation: sanitizedObs,
    record: {
      ...record,
      version: nextVersion,
      communityObservations: [...(record.communityObservations || []), sanitizedObs],
      history: [
        ...(record.history || []),
        {
          version: nextVersion,
          timestamp: now,
          event: EVENT_TYPES.COMMUNITY_OBSERVATION_ADDED,
          actorRole: 'citizen',
          summary: `Community observation ${obsId} logged with reporter location coarsened to ${protectedLoc.publicAnchorZone}.`,
        },
      ],
    },
  };
}

export function addRepairCommitment(record, commitment = {}, { actorRole = 'citizen' } = {}, now = new Date().toISOString()) {
  const caps = ROLE_CAPABILITIES[actorRole] || ROLE_CAPABILITIES.citizen;
  if (!caps.canUpdateRepairCommitment) {
    return { ok: false, statusCode: 403, error: 'Only reviewers or admins may publish municipal repair commitments.' };
  }
  const title = sanitizeText(commitment.title || '', 200);
  if (!title) return { ok: false, statusCode: 400, error: 'Repair commitment title is required.' };
  const publishedDate = commitment.publishedDate || todayUtc(new Date(now));
  const targetCompletionDate = commitment.targetCompletionDate || null;
  if (!isValidCalendarDate(publishedDate)) {
    return { ok: false, statusCode: 400, error: 'Invalid repair commitment publishedDate.' };
  }
  if (targetCompletionDate && !isValidCalendarDate(targetCompletionDate)) {
    return { ok: false, statusCode: 400, error: 'Invalid targetCompletionDate.' };
  }
  const urlCheck = validateSourceUrl(commitment.sourceUrl || record.sourceUrl);
  if (!urlCheck.valid) {
    return { ok: false, statusCode: 400, error: urlCheck.reason };
  }

  const nextVersion = (record.version || 1) + 1;
  const entry = {
    id: sanitizeText(commitment.id || `RC-${Date.now().toString(36).toUpperCase()}`, 40),
    authority: commitment.authority || record.authority,
    title,
    status: commitment.status || 'committed',
    publishedDate,
    targetCompletionDate,
    sourceUrl: urlCheck.url,
    ownerUnit: sanitizeText(commitment.ownerUnit || AUTHORITIES[record.authority] || 'Municipal Engineering Division', 160),
  };

  return {
    ok: true,
    commitment: entry,
    record: {
      ...record,
      version: nextVersion,
      repairCommitments: [...(record.repairCommitments || []), entry],
      history: [
        ...(record.history || []),
        {
          version: nextVersion,
          timestamp: now,
          event: EVENT_TYPES.REPAIR_COMMITMENT_ADDED,
          actorRole,
          summary: `Added municipal repair commitment ${entry.id}: ${title}`,
        },
      ],
    },
  };
}

/**
 * Links a duplicate obstruction observation or duplicate segment report to a primary record
 * without erasing history, while preventing self-links and circular cycles.
 */
export function linkDuplicateObservation(
  records,
  { primaryObsId, duplicateObsId, reason = 'Same physical obstruction / corridor gap', actorRole = 'citizen' },
  now = new Date().toISOString()
) {
  if (!primaryObsId || !duplicateObsId) {
    return { ok: false, statusCode: 400, error: 'Both primaryObsId and duplicateObsId are required.' };
  }
  if (primaryObsId === duplicateObsId) {
    return { ok: false, statusCode: 400, error: 'Cannot link an observation as a duplicate of itself.' };
  }

  const obsIndex = new Map();
  for (const rec of records || []) {
    for (const obs of rec.communityObservations || []) {
      obsIndex.set(obs.id, { record: rec, obs });
    }
  }

  const primaryEntry = obsIndex.get(primaryObsId);
  const dupEntry = obsIndex.get(duplicateObsId);
  if (!primaryEntry || !dupEntry) {
    return { ok: false, statusCode: 404, error: 'One or both observation IDs could not be found.' };
  }

  if (primaryEntry.record.jurisdiction !== dupEntry.record.jurisdiction) {
    return {
      ok: false,
      statusCode: 400,
      error: `Cross-jurisdiction duplicate linking blocked (${primaryEntry.record.jurisdiction} vs ${dupEntry.record.jurisdiction}).`,
    };
  }

  // Cycle detection: walk primaryObsId's duplicateOfId chain to verify we never loop back to duplicateObsId
  let cursor = primaryEntry.obs.duplicateOfId;
  const visited = new Set([primaryObsId]);
  while (cursor) {
    if (cursor === duplicateObsId || visited.has(cursor)) {
      return { ok: false, statusCode: 400, error: 'Circular duplicate link detected and rejected.' };
    }
    visited.add(cursor);
    cursor = obsIndex.get(cursor)?.obs?.duplicateOfId || null;
  }

  const cleanReason = sanitizeText(reason, 240);
  const updatedRecords = records.map((rec) => {
    let changed = false;
    let nextCommunityObs = rec.communityObservations || [];
    let nextLinkedDuplicates = [...(rec.relationships?.linkedDuplicates || [])];

    if (rec.stableId === dupEntry.record.stableId) {
      changed = true;
      nextCommunityObs = nextCommunityObs.map((obs) =>
        obs.id === duplicateObsId
          ? { ...obs, duplicateOfId: primaryObsId, moderationStatus: 'linked_duplicate', duplicateReason: cleanReason }
          : obs
      );
    }

    if (rec.stableId === primaryEntry.record.stableId) {
      changed = true;
      if (!nextLinkedDuplicates.includes(duplicateObsId)) {
        nextLinkedDuplicates.push(duplicateObsId);
      }
    }

    if (!changed) return rec;
    const nextVersion = (rec.version || 1) + 1;
    return {
      ...rec,
      version: nextVersion,
      communityObservations: nextCommunityObs,
      relationships: {
        ...(rec.relationships || {}),
        linkedDuplicates: nextLinkedDuplicates,
      },
      history: [
        ...(rec.history || []),
        {
          version: nextVersion,
          timestamp: now,
          event: EVENT_TYPES.DUPLICATE_LINKED,
          actorRole,
          summary: `Linked duplicate observation ${duplicateObsId} -> ${primaryObsId} (${cleanReason}).`,
        },
      ],
    };
  });

  return { ok: true, records: updatedRecords };
}

export function supersedeSegmentRecord(
  records,
  existingId,
  newRecordOptions,
  { reason = 'Superseded by updated municipal notice', actorRole = 'inspector' } = {},
  now = new Date().toISOString()
) {
  const caps = ROLE_CAPABILITIES[actorRole] || ROLE_CAPABILITIES.citizen;
  if (!caps.canTransitionOfficialStatus) {
    return { ok: false, statusCode: 403, error: 'Only reviewers or admins can supersede official records.' };
  }
  const existing = (records || []).find((r) => r.stableId === existingId);
  if (!existing) return { ok: false, statusCode: 404, error: `Record ${existingId} not found.` };

  const successor = createSegmentRecord(
    {
      ...existing,
      ...newRecordOptions,
      stableId: newRecordOptions.stableId || `${existing.stableId}-V${(existing.version || 1) + 1}`,
      status: newRecordOptions.status || SEGMENT_STATUSES.OFFICIAL_PUBLISHED,
      relationships: {
        ...(existing.relationships || {}),
        ...(newRecordOptions.relationships || {}),
        supersedesId: existing.stableId,
        supersededById: null,
      },
      creationSummary: `Supersedes ${existing.stableId}: ${sanitizeText(reason, 160)}`,
    },
    now
  );

  const archivedOld = {
    ...existing,
    version: (existing.version || 1) + 1,
    status: SEGMENT_STATUSES.ARCHIVED,
    relationships: {
      ...(existing.relationships || {}),
      supersededById: successor.stableId,
      amendments: [...new Set([...(existing.relationships?.amendments || []), successor.stableId])],
    },
    history: [
      ...(existing.history || []),
      {
        version: (existing.version || 1) + 1,
        timestamp: now,
        event: EVENT_TYPES.SUPERSEDED,
        actorRole,
        summary: `Archived and superseded by ${successor.stableId} (${sanitizeText(reason, 160)}).`,
      },
    ],
  };

  return {
    ok: true,
    archivedOld,
    successor,
    records: records.map((r) => (r.stableId === existingId ? archivedOld : r)).concat(successor),
  };
}

/**
 * Surfaces transparent conflicts: overlapping contradictory records, community vs verified
 * contradictions, overdue municipal repair commitments, stale published records, and
 * unverified safety-claim violations.
 */
export function detectSegmentConflicts(records = [], nowDate = todayUtc()) {
  const conflicts = [];
  const active = (Array.isArray(records) ? records : []).filter((r) => r && r.status !== SEGMENT_STATUSES.ARCHIVED);

  const spanMap = new Map();
  for (const rec of active) {
    const freshness = getFreshnessSummary(rec, nowDate);
    if (rec.status === SEGMENT_STATUSES.OFFICIAL_PUBLISHED && freshness.isStale) {
      conflicts.push({
        type: 'STALE_PUBLISHED_RECORD',
        severity: 'warning',
        stableId: rec.stableId,
        message: `${rec.stableId} is marked official_published but verification is stale (${freshness.reason}).`,
      });
    }

    if (rec.safetyClaimOverride === 'safe' || rec.safetyClaimOverride === 'unsafe') {
      const safety = assessSafetyEvidenceDisclosure(rec, nowDate);
      if (!safety.canDescribeSafety) {
        conflicts.push({
          type: 'UNSUBSTANTIATED_SAFETY_CLAIM',
          severity: 'high',
          stableId: rec.stableId,
          message: `${rec.stableId} attempted safety classification "${rec.safetyClaimOverride}" without dated evidence.`,
        });
      }
    }

    // Community observation contradicting verified present features
    const features = rec.accessibleFeatures || {};
    for (const obs of rec.communityObservations || []) {
      if (
        obs.featureKey &&
        features[obs.featureKey]?.status === FEATURE_STATUSES.PRESENT_VERIFIED &&
        (obs.reportedFeatureStatus === FEATURE_STATUSES.MISSING ||
          obs.reportedFeatureStatus === FEATURE_STATUSES.DAMAGED_OR_PARTIAL)
      ) {
        conflicts.push({
          type: 'COMMUNITY_VS_VERIFIED_CONFLICT',
          severity: 'medium',
          stableId: rec.stableId,
          observationId: obs.id,
          message: `Community report ${obs.id} flags "${obs.featureKey}" as ${obs.reportedFeatureStatus}, conflicting with verified status.`,
        });
      }
    }

    // Overdue municipal repair commitments
    for (const rc of rec.repairCommitments || []) {
      if (
        rc.targetCompletionDate &&
        isValidCalendarDate(rc.targetCompletionDate) &&
        rc.targetCompletionDate < nowDate &&
        rc.status !== 'completed'
      ) {
        conflicts.push({
          type: 'OVERDUE_REPAIR_COMMITMENT',
          severity: 'warning',
          stableId: rec.stableId,
          commitmentId: rc.id,
          message: `Repair commitment ${rc.id} target date ${rc.targetCompletionDate} has passed (status: ${rc.status}).`,
        });
      }
    }

    if (rec.geometry?.startNodeId && rec.geometry?.endNodeId) {
      const key = [rec.geometry.startNodeId, rec.geometry.endNodeId].sort().join('::');
      if (!spanMap.has(key)) spanMap.set(key, []);
      spanMap.get(key).push(rec);
    }
  }

  for (const [spanKey, group] of spanMap.entries()) {
    if (group.length > 1) {
      const states = new Set(group.map((g) => g.continuityState));
      if (states.size > 1) {
        conflicts.push({
          type: 'SPAN_CONTINUITY_CONTRADICTION',
          severity: 'high',
          stableId: group.map((g) => g.stableId).join(', '),
          spanKey,
          message: `Multiple active records on span ${spanKey} disagree on continuity state (${[...states].join(' vs ')}).`,
        });
      }
    }
  }

  return conflicts;
}

function expandQueryTerms(rawQuery) {
  const normalized = sanitizeText(rawQuery || '', 120).toLowerCase();
  if (!normalized) return [];
  const terms = new Set(normalized.split(/\s+/).filter(Boolean));
  terms.add(normalized);
  for (const [phrase, expansions] of Object.entries(SEARCH_SYNONYMS)) {
    if (normalized.includes(phrase)) {
      for (const exp of expansions) terms.add(exp.toLowerCase());
    }
  }
  return [...terms];
}

export function filterAndSearchRecords(records = [], filters = {}, nowDate = todayUtc()) {
  const rawList = Array.isArray(records) ? records : [];
  const queryTerms = expandQueryTerms(filters.query);
  const requiredFeatures = Array.isArray(filters.requiredFeatures)
    ? filters.requiredFeatures.filter((k) => ACCESSIBLE_FEATURE_KEYS.includes(k))
    : [];
  const featureStatusFilter = filters.featureStatusFilter || 'any_recorded';

  const results = [];
  for (const rawRec of rawList) {
    const rec = redactRecordForPublic(rawRec);
    if (!rec) continue;

    if (filters.jurisdiction && filters.jurisdiction !== 'all' && rec.jurisdiction !== filters.jurisdiction) continue;
    if (
      filters.locality &&
      !rec.locality.toLowerCase().includes(String(filters.locality).trim().toLowerCase())
    ) {
      continue;
    }
    if (filters.authority && filters.authority !== 'all' && rec.authority !== filters.authority) continue;
    if (filters.recordType && filters.recordType !== 'all' && rec.recordType !== filters.recordType) continue;
    if (filters.status && filters.status !== 'all' && rec.status !== filters.status) continue;
    if (filters.continuityState && filters.continuityState !== 'all' && rec.continuityState !== filters.continuityState) continue;

    const freshness = getFreshnessSummary(rec, nowDate);
    const safetyDisclosure = assessSafetyEvidenceDisclosure(rec, nowDate);
    const featureSummary = summarizeAccessibleFeatures(rec);
    const missingFields = computeMissingFields(rec);
    const geometryCheck = validateSegmentGeometry(rec);

    if (filters.evidenceLevel && filters.evidenceLevel !== 'all') {
      if (filters.evidenceLevel === 'verified_only' && (!rec.verifiedObservations?.length || freshness.isStale)) continue;
      if (filters.evidenceLevel === 'has_community_reports' && !rec.communityObservations?.length) continue;
      if (filters.evidenceLevel === 'unassessed_needs_evidence' && safetyDisclosure.canDescribeSafety) continue;
    }

    if (filters.hasRepairCommitment === true && !(rec.repairCommitments && rec.repairCommitments.length > 0)) continue;

    const checkDate = rec.lastVerifiedDate || rec.publicationDate;
    if (filters.dateFrom && isValidCalendarDate(filters.dateFrom) && checkDate && checkDate < filters.dateFrom) continue;
    if (filters.dateTo && isValidCalendarDate(filters.dateTo) && checkDate && checkDate > filters.dateTo) continue;

    // Individual accessibility feature filters
    const matchReasons = [];
    if (requiredFeatures.length > 0) {
      const features = rec.accessibleFeatures || {};
      let passesFeatures = true;
      for (const featKey of requiredFeatures) {
        const entry = features[featKey];
        if (!entry) {
          passesFeatures = false;
          break;
        }
        if (featureStatusFilter === 'present_verified' && entry.status !== FEATURE_STATUSES.PRESENT_VERIFIED) {
          passesFeatures = false;
          break;
        }
        if (
          featureStatusFilter === 'gap_or_missing' &&
          entry.status !== FEATURE_STATUSES.MISSING &&
          entry.status !== FEATURE_STATUSES.DAMAGED_OR_PARTIAL
        ) {
          passesFeatures = false;
          break;
        }
      }
      if (!passesFeatures) continue;
      matchReasons.push(
        `Matched accessibility feature filter (${requiredFeatures.map((k) => ACCESSIBLE_FEATURES[k]?.label || k).join(', ')})`
      );
    }

    let relevanceScore = 1;
    if (queryTerms.length > 0) {
      const featureText = featureSummary.entries
        .map((e) => `${e.key} ${e.label} ${e.statusLabel} ${e.note}`)
        .join(' ');
      const obsText = [
        ...(rec.verifiedObservations || []).map((o) => o.summary),
        ...(rec.communityObservations || []).map((o) => `${o.summary} ${o.publicAnchorZone || ''}`),
        ...(rec.repairCommitments || []).map((rc) => `${rc.title} ${rc.ownerUnit}`),
      ].join(' ');
      const haystack = `${rec.stableId} ${rec.title} ${rec.corridorName} ${rec.locality} ${JURISDICTIONS[rec.jurisdiction] || ''} ${AUTHORITIES[rec.authority] || ''} ${rec.officialClaim} ${featureText} ${obsText}`.toLowerCase();

      const matchedTerms = queryTerms.filter((t) => haystack.includes(t));
      if (matchedTerms.length === 0) continue;
      relevanceScore = matchedTerms.length * 10;
      matchReasons.push(`Matched search terms: ${matchedTerms.slice(0, 4).join(', ')}`);
    }

    if (filters.jurisdiction && filters.jurisdiction !== 'all') {
      matchReasons.push(`Jurisdiction: ${JURISDICTIONS[rec.jurisdiction] || rec.jurisdiction}`);
    }
    if (filters.authority && filters.authority !== 'all') {
      matchReasons.push(`Authority: ${AUTHORITIES[rec.authority] || rec.authority}`);
    }
    if (filters.recordType && filters.recordType !== 'all') {
      matchReasons.push(`Type: ${rec.recordType}`);
    }
    if (filters.status && filters.status !== 'all') {
      matchReasons.push(`Status: ${STATUS_DESCRIPTIONS[rec.status]?.label || rec.status}`);
    }
    if (matchReasons.length === 0) {
      matchReasons.push('Included in current public corridor catalog');
    }

    results.push({
      ...rec,
      relevanceScore,
      matchReasons,
      freshness,
      safetyDisclosure,
      featureSummary,
      missingFields,
      geometryCheck,
      statusInfo: STATUS_DESCRIPTIONS[rec.status] || { label: rec.status, plainLanguage: '', nextAction: '' },
    });
  }

  const sortBy = filters.sortBy || 'relevance';
  results.sort((a, b) => {
    if (sortBy === 'continuity_gaps_first') {
      const rank = {
        [CONTINUITY_STATES.SEVERED_GAP]: 0,
        [CONTINUITY_STATES.PARTIAL_GAP]: 1,
        [CONTINUITY_STATES.UNASSESSED]: 2,
        [CONTINUITY_STATES.CONTINUOUS]: 3,
      };
      const diff = (rank[a.continuityState] ?? 4) - (rank[b.continuityState] ?? 4);
      if (diff !== 0) return diff;
    } else if (sortBy === 'last_verified_desc') {
      const da = a.lastVerifiedDate || '';
      const db = b.lastVerifiedDate || '';
      if (db !== da) return db.localeCompare(da);
    } else if (sortBy === 'authority_tier') {
      const diff = (a.authority || '').localeCompare(b.authority || '');
      if (diff !== 0) return diff;
    } else if (sortBy === 'relevance') {
      if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    }
    return (a.stableId || '').localeCompare(b.stableId || '');
  });

  return results;
}

export function aggregateCorridorMetrics(records = [], nowDate = todayUtc()) {
  const list = Array.isArray(records) ? records : [];
  const continuity = analyzeCorridorContinuity(list);
  const conflicts = detectSegmentConflicts(list, nowDate);
  let verifiedCount = 0;
  let communityReportCount = 0;
  let duplicateReportCount = 0;
  let unassessedCount = 0;
  let repairCommitmentCount = 0;

  for (const r of list) {
    if (r.verifiedObservations?.length) verifiedCount += r.verifiedObservations.length;
    if (r.communityObservations?.length) {
      communityReportCount += r.communityObservations.length;
      duplicateReportCount += r.communityObservations.filter((o) => Boolean(o.duplicateOfId)).length;
    }
    if (r.repairCommitments?.length) repairCommitmentCount += r.repairCommitments.length;
    if (!assessSafetyEvidenceDisclosure(r, nowDate).canDescribeSafety) unassessedCount += 1;
  }

  return {
    totalRecords: list.length,
    verifiedObservationCount: verifiedCount,
    communityObservationCount: communityReportCount,
    linkedDuplicateCount: duplicateReportCount,
    unassessedSafetyCount: unassessedCount,
    repairCommitmentCount,
    continuityGapCount: continuity.gapCount,
    geometryWarningCount: continuity.geometryWarnings.length,
    conflictCount: conflicts.length,
  };
}

export function buildRedactedExportSummary(record, { localChecklistIds = [], reminders = [], customNotes = '' } = {}, nowDate = todayUtc()) {
  if (!record) return { ok: false, error: 'Select a segment record before generating an export summary.' };
  const pii = detectSensitiveData(customNotes || '');
  if (pii.length > 0) {
    return { ok: false, error: `Export blocked: remove personal data (${pii.join(', ')}).` };
  }
  const safe = redactRecordForPublic(record);
  const safety = assessSafetyEvidenceDisclosure(safe, nowDate);
  const features = summarizeAccessibleFeatures(safe);
  const freshness = getFreshnessSummary(safe, nowDate);

  const lines = [
    'CIVIC HELP SETU — FOOTPATH CONTINUITY & ACCESSIBLE CROSSING SUMMARY (NON-OFFICIAL PREPARATION PACKET)',
    'Disclaimer: Civic Help Setu is not a government portal and does not file municipal complaints or certify legal safety.',
    `Record ID: ${safe.stableId} (v${safe.version || 1})`,
    `Title: ${safe.title}`,
    `Jurisdiction & Locality: ${JURISDICTIONS[safe.jurisdiction] || safe.jurisdiction} | ${safe.locality}`,
    `Responsible Authority: ${AUTHORITIES[safe.authority] || safe.authority}`,
    `Official Source URL: ${safe.sourceUrl}`,
    `Official Publication Date: ${safe.publicationDate || 'Not stated'} | Last Verified Date: ${safe.lastVerifiedDate || 'Unverified'} (${freshness.status})`,
    `Safety Evidence Disclosure: ${safety.badgeLabel}`,
    '',
    'INDIVIDUAL ACCESSIBLE FEATURES (RECORDED SEPARATELY):',
    ...features.entries.map((f) => `- ${f.label}: ${f.statusLabel}${f.evidenceDate ? ` (evidence: ${f.evidenceDate})` : ' (no verified date)'}`),
    '',
    `VERIFIED OBSERVATIONS (${(safe.verifiedObservations || []).length}):`,
    ...(safe.verifiedObservations || []).map((v) => `- [${v.date}] ${v.summary}`),
    '',
    `UNVERIFIED COMMUNITY OBSERVATIONS (${(safe.communityObservations || []).length}, reporter location coarsened):`,
    ...(safe.communityObservations || []).map(
      (c) => `- [${c.observedDate}] (${c.moderationStatus}${c.duplicateOfId ? `, duplicate of ${c.duplicateOfId}` : ''}) ${c.publicAnchorZone}: ${c.summary}`
    ),
    '',
    `MUNICIPAL REPAIR COMMITMENTS (${(safe.repairCommitments || []).length}):`,
    ...(safe.repairCommitments || []).map(
      (rc) => `- ${rc.id}: ${rc.title} | Status: ${rc.status} | Target Date: ${rc.targetCompletionDate || 'Unlisted'} | Owner: ${rc.ownerUnit}`
    ),
    '',
    `LOCAL CHECKLIST ITEMS COMPLETED: ${localChecklistIds.length}`,
    ...(reminders.length > 0
      ? [
          'USER-ENTERED LOCAL REMINDERS (NON-OFFICIAL):',
          ...reminders.map((r) => `- [${r.targetDate}] ${r.note || 'Follow-up check'} (User reminder only)`),
        ]
      : []),
    ...(customNotes && customNotes.trim() ? ['', 'NEUTRAL OBSERVATION NOTES:', sanitizeText(customNotes, 800)] : []),
  ];

  return { ok: true, text: lines.join('\n') };
}
