/**
 * @file engine.js
 * @description Pure deterministic logic for source freshness auditing,
 * jurisdiction-aware operator routing, validation, accessible evidence
 * readiness, complaint brief generation, escalation guidance, and safe exports
 * (#7285).
 */

import {
  ASSET_TYPE_CATALOG,
  BARRIER_CATALOG,
  EVIDENCE_MODALITY_OPTIONS,
  FOLLOW_UP_STAGE_META,
  WORKFLOW_META,
  getAssetTypeById,
  getBarrierById,
  getJurisdictionById,
  getSourceById,
} from './catalog.js';
import {
  detectSensitivePatterns,
  escapeCsvCell,
  looksLikeSensitiveFilename,
  redactCivicNote,
  safeShareableHttpsUrl,
} from './privacy.js';
import {
  ASSET_TYPES,
  BARRIER_SEVERITIES,
  DEFAULT_REFERENCE_DATE,
  OPERATOR_MODES,
  STALE_THRESHOLD_DAYS,
  daysBetweenIsoDates,
  isValidIsoDate,
  validateCorrectionDraft,
} from './schema.js';

/**
 * Evaluates the freshness and reliability status of an official source record
 * against a reference ISO date without inventing missing metadata.
 */
export function getSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'missing',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Missing source',
      reason: 'No source metadata was found for this item.',
      safeUrl: '',
    };
  }

  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const safeUrl = source.url ? safeShareableHttpsUrl(source.url) : '';
  const hasInvalidNonEmptyUrl = Boolean(source.url) && !safeUrl;

  if (source.dataStatus === 'unavailable') {
    return {
      status: 'unavailable',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Unavailable',
      reason: 'Verified HTTPS portal link is currently unavailable or offline.',
      safeUrl: '',
    };
  }

  if (source.dataStatus === 'conflicting') {
    return {
      status: 'conflicting',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Conflicting guidance',
      reason: source.conflictNote || 'Multiple agencies or notices may apply — confirm ownership in writing.',
      safeUrl,
    };
  }

  if (source.dataStatus === 'superseded') {
    return {
      status: 'superseded',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Superseded',
      reason: 'Replaced by a newer official rule or portal — do not rely on this entry.',
      safeUrl,
    };
  }

  if (source.expiresOn && isValidIsoDate(source.expiresOn)) {
    const daysUntilExpiry = daysBetweenIsoDates(effectiveRef, source.expiresOn);
    if (daysUntilExpiry !== null && daysUntilExpiry < 0) {
      return {
        status: 'expired',
        ageDays: Math.abs(daysUntilExpiry),
        isActionable: false,
        needsReverification: true,
        label: 'Expired',
        reason: `Target or notice date (${source.expiresOn}) has passed. Check latest official Gazette amendments.`,
        safeUrl,
      };
    }
  }

  if (source.dataStatus === 'expired') {
    return {
      status: 'expired',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Expired',
      reason: 'This notice or target date has expired and must not be treated as an active deadline.',
      safeUrl,
    };
  }

  if (hasInvalidNonEmptyUrl) {
    return {
      status: 'unavailable',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Unverified link protocol',
      reason: 'Only HTTPS official links are surfaced. Verify the official portal directly.',
      safeUrl: '',
    };
  }

  if (!source.lastVerifiedDate || !isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'missing',
      ageDays: null,
      isActionable: false,
      needsReverification: true,
      label: 'Missing verification date',
      reason: 'Last-verified date is missing or invalid; treat details as unverified.',
      safeUrl,
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, effectiveRef);
  if (ageDays === null || ageDays > STALE_THRESHOLD_DAYS) {
    return {
      status: 'stale',
      ageDays,
      isActionable: Boolean(safeUrl),
      needsReverification: true,
      label: 'Stale — re-verify',
      reason: `Last verified ${ageDays ?? '?'} days ago (over ${STALE_THRESHOLD_DAYS}-day review window). Confirm directly before acting.`,
      safeUrl,
    };
  }

  if (source.dataStatus === 'incomplete') {
    return {
      status: 'incomplete',
      ageDays,
      isActionable: Boolean(safeUrl),
      needsReverification: true,
      label: 'Incomplete',
      reason: 'Only partial official information is currently verified for this entry.',
      safeUrl,
    };
  }

  if (!safeUrl) {
    return {
      status: 'missing',
      ageDays,
      isActionable: false,
      needsReverification: true,
      label: 'Missing official URL',
      reason: 'No verified HTTPS link is recorded for this authority.',
      safeUrl: '',
    };
  }

  return {
    status: 'verified',
    ageDays,
    isActionable: true,
    needsReverification: false,
    label: 'Verified',
    reason: ageDays < 0
      ? `Verification date (${source.lastVerifiedDate}) is ahead of selected reference date (${effectiveRef}).`
      : `Verified on ${source.lastVerifiedDate} (${ageDays} day${ageDays === 1 ? '' : 's'} ago).`,
    safeUrl,
  };
}

/**
 * Resolves the recommended operator, oversight authorities, linked official
 * sources, and transparent caveats based on jurisdiction, asset, barrier, and
 * travel/safety context.
 */
export function resolveOperatorAndAuthorityRoute({
  jurisdictionId = 'delhi',
  assetType = 'station',
  barrierType = 'step_free_entrance_missing',
  operatorMode = 'metro_rail',
  isSafetyHazard = false,
  hasImmediateTravelNeed = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const jurisdiction = getJurisdictionById(jurisdictionId);
  const asset = getAssetTypeById(assetType);
  const barrier = getBarrierById(barrierType);
  const normalizedMode = OPERATOR_MODES.includes(operatorMode) ? operatorMode : 'unknown_operator';

  let primaryOperatorLabel;
  let primarySourceId;
  let channelSummary;
  let ownershipUncertain = false;

  if (normalizedMode === 'indian_railways') {
    primaryOperatorLabel = 'Indian Railways — Divisional / Station Authority (RailMadad 139)';
    primarySourceId = 'src-railmadad';
    channelSummary = 'File via RailMadad web portal/app, SMS "MADAD <issue>" to 139, or call 139 (24x7). For Kolkata Metro, Indian Railways rules apply.';
  } else if (normalizedMode === 'metro_rail') {
    primaryOperatorLabel = jurisdiction.metroOperator;
    primarySourceId = jurisdiction.metroSourceId;
    channelSummary =
      primarySourceId === 'src-railmadad'
        ? 'Kolkata Metro is an Indian Railways zone — use RailMadad (139) or railmadad.indianrailways.gov.in.'
        : primarySourceId === 'src-edge-unavailable-depot'
          ? 'No direct metro portal URL is verified for this jurisdiction yet. Verify your city metro authority official website or submit in writing at the station customer care desk.'
          : `Report station, lift, gate, or PIS barriers to ${jurisdiction.metroOperator}. Keep any station acknowledgement slip offline.`;
  } else if (normalizedMode === 'city_bus') {
    primaryOperatorLabel = jurisdiction.cityBusOperator;
    primarySourceId = jurisdiction.cityBusSourceId;
    channelSummary =
      primarySourceId === 'src-edge-unavailable-depot'
        ? 'A verified HTTPS grievance form for this city bus operator is not currently listed. Use written depot submission or escalate through the State Commissioner (PwD).'
        : `Report bus ramp, boarding, seating, or crew-access issues to ${jurisdiction.cityBusOperator}. Never include license plates or staff personal data in public drafts.`;
  } else if (normalizedMode === 'state_intercity_bus') {
    primaryOperatorLabel = `${jurisdiction.label} — State Road Transport Corporation / Intercity Depot`;
    primarySourceId = 'src-edge-unavailable-depot';
    channelSummary = 'Depot-level online forms vary widely across districts and are not individually verified here. Submit in writing to the Depot Manager or check the official state transport department portal.';
    ownershipUncertain = true;
  } else {
    primaryOperatorLabel = `Operator unclear — check ${jurisdiction.label} transport operator and municipal body`;
    primarySourceId = 'src-edge-conflicting-stop';
    channelSummary = 'Because the operator or asset owner is uncertain, confirm responsibility on station/shelter signage first and consider sending parallel copies to the operator and local municipal ward.';
    ownershipUncertain = true;
  }

  const primarySource = getSourceById(primarySourceId);
  const scpdSource = getSourceById(jurisdiction.scpdSourceId);
  const ccpdSource = getSourceById('src-ccpd');
  const cpgramsSource = getSourceById('src-cpgrams');
  const conflictSource = getSourceById('src-edge-conflicting-stop');

  const isStopOrCurbOverlap =
    asset.id === 'bus_stop' ||
    barrier?.id === 'curb_or_footpath_blocked' ||
    barrier?.id === 'stop_drainage_or_encroachment';

  const secondaryAuthorities = [];
  if (isStopOrCurbOverlap) {
    secondaryAuthorities.push({
      role: 'Parallel Municipal / PWD / Road-Owning Agency Check',
      authority: `${jurisdiction.label} Municipal Corporation / PWD Engineering Ward`,
      note: jurisdiction.municipalNote,
      source: conflictSource,
      freshness: getSourceFreshness(conflictSource, referenceDate),
    });
  }

  if (normalizedMode === 'indian_railways' || primarySourceId === 'src-railmadad') {
    secondaryAuthorities.push({
      role: 'Central Grievance Escalation',
      authority: 'CPGRAMS (Ministry of Railways)',
      note: 'Use if RailMadad closure is unsatisfactory or the station barrier is systemic.',
      source: cpgramsSource,
      freshness: getSourceFreshness(cpgramsSource, referenceDate),
    });
    secondaryAuthorities.push({
      role: 'Statutory Disability Commissioner',
      authority: 'Chief Commissioner for Persons with Disabilities (CCPD)',
      note: 'Competent statutory body under RPwD Act 2016 for central establishments including Indian Railways.',
      source: ccpdSource,
      freshness: getSourceFreshness(ccpdSource, referenceDate),
    });
  } else {
    secondaryAuthorities.push({
      role: 'State Statutory Disability Commissioner (SCPD)',
      authority: jurisdiction.scpdAuthority,
      note: 'Primary statutory escalation authority for state/city transport accessibility barriers under RPwD Act 2016.',
      source: scpdSource,
      freshness: getSourceFreshness(scpdSource, referenceDate),
    });
    secondaryAuthorities.push({
      role: 'National Escalation / Policy Reference',
      authority: 'CCPD & CPGRAMS',
      note: 'Check CCPD for central/national standard issues or CPGRAMS where your state participates in the portal.',
      source: ccpdSource,
      freshness: getSourceFreshness(ccpdSource, referenceDate),
    });
  }

  const standardIds = new Set([...asset.standardRefs, 'src-rpwd-act']);
  if (barrier?.standardRef) standardIds.add(barrier.standardRef);

  const standards = Array.from(standardIds)
    .map((id) => getSourceById(id))
    .filter(Boolean)
    .map((source) => ({
      source,
      freshness: getSourceFreshness(source, referenceDate),
    }));

  const primaryFreshness = getSourceFreshness(primarySource, referenceDate);

  const alerts = [];
  if (isSafetyHazard) {
    alerts.push({
      level: 'urgent',
      title: 'Immediate safety hazard flagged',
      message:
        normalizedMode === 'indian_railways'
          ? 'If someone is in immediate physical danger at a station or platform, alert on-duty station staff / RPF or call 139 (Railways) or 112 (Emergency) first — do not rely on a web draft.'
          : 'If a broken grate, open electrical panel, jammed lift entrapment, or traffic-exposed ramp poses immediate danger, alert on-site staff or call 112 (Emergency) immediately before preparing a complaint.',
    });
  }
  if (hasImmediateTravelNeed) {
    alerts.push({
      level: 'warning',
      title: 'Immediate travel assistance needed',
      message:
        normalizedMode === 'indian_railways'
          ? 'Ask the Station Master desk or call 139 for immediate boarding/ramp assistance; log the accessibility barrier afterward for systemic follow-up.'
          : 'Ask on-duty station/depot staff for step-free alternative routing or assistance right away, and record factual details once safe.',
    });
  }
  if (isStopOrCurbOverlap || ownershipUncertain) {
    alerts.push({
      level: 'info',
      title: 'Shared or uncertain agency ownership',
      message: isStopOrCurbOverlap
        ? `${jurisdiction.municipalNote} Keep proof of any redirection so neither agency closes the issue without transfer.`
        : 'Operator ownership is not fully confirmed. Verify signage at the site and confirm in writing before escalating.',
    });
  }

  const allFreshnessStatuses = [
    primaryFreshness.status,
    ...secondaryAuthorities.map((item) => item.freshness.status),
    ...standards.map((item) => item.freshness.status),
  ];

  return {
    jurisdiction,
    asset,
    barrier,
    operatorMode: normalizedMode,
    primaryOperatorLabel,
    channelSummary,
    primarySource,
    primaryFreshness,
    secondaryAuthorities,
    standards,
    ownershipUncertain,
    isStopOrCurbOverlap,
    alerts,
    flags: {
      hasStaleSource: allFreshnessStatuses.includes('stale'),
      hasUnavailableSource: allFreshnessStatuses.includes('unavailable') || allFreshnessStatuses.includes('missing'),
      hasConflictingSource: allFreshnessStatuses.includes('conflicting'),
      hasExpiredSource: allFreshnessStatuses.includes('expired'),
    },
    helplineNote: jurisdiction.helplineNote,
    unverifiedFeeAndSlaNote:
      'Complaint fees, repair deadlines, and statutory response windows are not invented here. Confirm active fees and citizen charters directly on the linked official portals.',
  };
}

/**
 * Validates the citizen's audit/barrier draft and surfaces PII/redaction findings.
 */
export function validateAuditDraft(draft, referenceDate = DEFAULT_REFERENCE_DATE) {
  const errors = {};
  const warnings = [];
  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;

  if (!draft || typeof draft !== 'object') {
    return {
      valid: false,
      errors: { form: 'Audit draft details are missing.' },
      warnings: [],
      privacyFindings: [],
      sanitizedDraft: null,
    };
  }

  if (!ASSET_TYPES.includes(draft.assetType)) {
    errors.assetType = 'Select the type of public transport asset affected.';
  }

  const barrier = getBarrierById(draft.barrierType);
  if (!barrier) {
    errors.barrierType = 'Select a barrier type.';
  } else if (ASSET_TYPES.includes(draft.assetType) && barrier.assetType !== draft.assetType) {
    errors.barrierType = 'Selected barrier does not match the chosen transport asset. Pick a matching barrier.';
  }

  if (!OPERATOR_MODES.includes(draft.operatorMode)) {
    errors.operatorMode = 'Select the operator type (or "Not sure").';
  }

  if (!BARRIER_SEVERITIES.includes(draft.severity)) {
    errors.severity = 'Select how severely the barrier affects access.';
  }

  const rawLocation = typeof draft.generalLocation === 'string' ? draft.generalLocation : '';
  const cleanLocation = redactCivicNote(rawLocation, { max: 160, multiline: false });
  if (cleanLocation.length < 4) {
    errors.generalLocation = 'Enter a general station, stop, or landmark name (at least 4 characters). Do not include home addresses.';
  }

  const rawRoute = typeof draft.routeOrLine === 'string' ? draft.routeOrLine : '';
  const cleanRoute = redactCivicNote(rawRoute, { max: 80, multiline: false });

  const rawDesc = typeof draft.description === 'string' ? draft.description : '';
  const cleanDesc = redactCivicNote(rawDesc, { max: 800, multiline: true });
  if (cleanDesc.length < 15) {
    errors.description = 'Describe what happened or what was inaccessible in at least 15 characters.';
  }

  if (!isValidIsoDate(draft.observedDate)) {
    errors.observedDate = 'Enter a valid date (YYYY-MM-DD).';
  } else {
    const diff = daysBetweenIsoDates(effectiveRef, draft.observedDate);
    if (diff !== null && diff > 0) {
      errors.observedDate = `Observation date cannot be after the reference date (${effectiveRef}).`;
    } else if (diff !== null && diff < -365) {
      warnings.push('This observation is more than 1 year old. Mention whether the barrier is still present today.');
    }
  }

  const privacyFindings = Array.from(
    new Set([
      ...detectSensitivePatterns(rawLocation),
      ...detectSensitivePatterns(rawRoute),
      ...detectSensitivePatterns(rawDesc),
    ])
  );

  if (privacyFindings.length > 0) {
    warnings.push(
      `Privacy shield automatically redacted possible sensitive details (${privacyFindings.join(', ')}). Keep personal IDs, ticket numbers, and contact info out of saved drafts.`
    );
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    warnings,
    privacyFindings,
    sanitizedDraft: {
      jurisdictionId: getJurisdictionById(draft.jurisdictionId).id,
      assetType: ASSET_TYPES.includes(draft.assetType) ? draft.assetType : 'station',
      barrierType: barrier ? barrier.id : '',
      operatorMode: OPERATOR_MODES.includes(draft.operatorMode) ? draft.operatorMode : 'unknown_operator',
      severity: BARRIER_SEVERITIES.includes(draft.severity) ? draft.severity : 'partial_barrier',
      generalLocation: cleanLocation,
      routeOrLine: cleanRoute,
      observedDate: isValidIsoDate(draft.observedDate) ? draft.observedDate : '',
      description: cleanDesc,
      isSafetyHazard: Boolean(draft.isSafetyHazard),
      hasImmediateTravelNeed: Boolean(draft.hasImmediateTravelNeed),
      isSystemicBarrier: Boolean(draft.isSystemicBarrier),
    },
  };
}

/**
 * Evaluates accessible evidence readiness without uploading or inspecting raw files.
 */
export function assessEvidenceReadiness(evidenceItems = []) {
  const items = Array.isArray(evidenceItems) ? evidenceItems : [];
  if (items.length === 0) {
    return {
      count: 0,
      readyCount: 0,
      accessibilityGaps: [],
      privacyWarnings: [],
      status: 'empty',
    };
  }

  const accessibilityGaps = [];
  const privacyWarnings = [];
  let readyCount = 0;

  items.forEach((item, index) => {
    const pos = index + 1;
    const modalityMeta = EVIDENCE_MODALITY_OPTIONS.find((m) => m.id === item.modality);
    let itemReady = true;

    if (modalityMeta?.requiresAltOrTranscript) {
      const text = typeof item.altTextOrTranscript === 'string' ? item.altTextOrTranscript.trim() : '';
      if (text.length < 10) {
        accessibilityGaps.push(
          `Evidence item ${pos} (${modalityMeta.label}) needs at least 10 characters of ${
            item.modality === 'photo_with_alt_text' ? 'alt-text description' : 'transcript summary'
          }.`
        );
        itemReady = false;
      }
    }

    if (!item.noPersonalOrMedicalDataConfirmed) {
      privacyWarnings.push(
        `Evidence item ${pos}: confirm that no personal IDs, disability certificates, medical records, or staff personal data are included.`
      );
      itemReady = false;
    }

    if (item.sourceMode === 'local_file_reference' && looksLikeSensitiveFilename(item.fileLabel)) {
      privacyWarnings.push(
        `Evidence item ${pos}: file label looks like an ID, medical, or financial document. Remove it before saving or submitting externally.`
      );
      itemReady = false;
    }

    if (item.modality === 'photo_with_alt_text' && !item.facesAndPlatesRemoved) {
      privacyWarnings.push(
        `Evidence item ${pos}: confirm faces and vehicle number plates are blurred or excluded before sharing.`
      );
      itemReady = false;
    }

    if (itemReady) readyCount += 1;
  });

  return {
    count: items.length,
    readyCount,
    accessibilityGaps,
    privacyWarnings,
    status: accessibilityGaps.length === 0 && privacyWarnings.length === 0 ? 'ready' : 'needs_attention',
  };
}

/**
 * Generates a plain-language, privacy-safe complaint draft for citizens to copy
 * or download and submit themselves on the official portal or offline desk.
 */
export function buildComplaintDraft({
  draft,
  route,
  evidenceItems = [],
  referenceDate = DEFAULT_REFERENCE_DATE,
  lang = 'en',
}) {
  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const safeLocation = redactCivicNote(draft?.generalLocation || 'General location not entered', {
    max: 160,
    multiline: false,
  });
  const safeRoute = redactCivicNote(draft?.routeOrLine || '', { max: 80, multiline: false });
  const safeDesc = redactCivicNote(draft?.description || 'Barrier description not entered.', {
    max: 800,
    multiline: true,
  });

  const isHi = lang === 'hi';
  const heading = isHi
    ? 'सार्वजनिक परिवहन सुगम्यता शिकायत ड्राफ्ट (केवल जानकारी के लिए)'
    : 'PUBLIC TRANSPORT ACCESSIBILITY COMPLAINT DRAFT (INFORMATIONAL ONLY)';

  const evidenceLines =
    evidenceItems.length === 0
      ? [isHi ? '- अभी कोई साक्ष्य विवरण नहीं जोड़ा गया।' : '- No evidence notes added yet (optional — add plain-text or accessible descriptors if available).']
      : evidenceItems.map((item, idx) => {
          const mod = EVIDENCE_MODALITY_OPTIONS.find((m) => m.id === item.modality)?.label || item.modality;
          const desc = redactCivicNote(item.summary || '', { max: 250, multiline: false });
          const alt = redactCivicNote(item.altTextOrTranscript || '', { max: 350, multiline: false });
          return `${idx + 1}. [${mod}] ${desc}${alt ? ` | Alt-text/Transcript: ${alt}` : ''}`;
        });

  const sourceLine = route?.primaryFreshness?.safeUrl
    ? `${route.primarySource?.title} (${route.primaryFreshness.safeUrl}) — Status: ${route.primaryFreshness.label}, Last verified: ${route.primarySource?.lastVerifiedDate || 'Missing'}`
    : `${route?.primarySource?.title || 'Official portal not verified'} — Status: ${route?.primaryFreshness?.label || 'Unavailable'}`;

  const lines = [
    heading,
    `Rule version: ${WORKFLOW_META.ruleVersion} | Prepared on: ${effectiveRef}`,
    '',
    `To: ${route?.primaryOperatorLabel || 'Concerned Public Transport Operator / Authority'}`,
    `Jurisdiction: ${route?.jurisdiction?.label || 'Verify locally'}`,
    `Subject: Accessibility barrier at ${safeLocation} (${route?.asset?.label || 'Transport asset'})`,
    '',
    '1. BARRIER SUMMARY',
    `- Asset type: ${route?.asset?.label || 'Not specified'}`,
    `- Barrier type: ${route?.barrier?.label || 'Not specified'}`,
    `- Access impact: ${draft?.severity || 'Not specified'}`,
    `- General location: ${safeLocation}`,
    ...(safeRoute ? [`- Route / line / platform / gate: ${safeRoute}`] : []),
    `- Observed date: ${draft?.observedDate || 'Not specified'}`,
    `- Systemic / recurring issue flagged: ${draft?.isSystemicBarrier ? 'Yes' : 'No / not confirmed'}`,
    '',
    '2. FACTUAL DESCRIPTION (NO PERSONAL IDS)',
    safeDesc,
    '',
    '3. ACCESSIBLE EVIDENCE SUMMARY (LOCAL NOTES ONLY)',
    ...evidenceLines,
    '',
    '4. REQUESTED REMEDY (PLAIN LANGUAGE)',
    '- Inspect the reported barrier and confirm the responsible owning agency in writing.',
    '- Share an accessible temporary alternative route/assistance arrangement while repairs are pending.',
    '- Provide a written complaint reference number and status update through an accessible format.',
    '',
    '5. STATUTORY & SOURCE REFERENCE',
    `- Primary channel: ${sourceLine}`,
    '- Legal basis: Rights of Persons with Disabilities (RPwD) Act, 2016 (Sections 40, 41 & 46) and RPwD Rules, 2017 (Rule 15) — check official DEPwD notifications for current amendments.',
    '',
    'SAFEGUARD NOTICE',
    'Civic Help Setu is an independent informational tool. This draft was NOT submitted automatically. Add your own contact details only inside the official verified portal or offline desk if required.',
    'Do not guarantee timelines, fees, or outcomes; verify citizen charters directly on the official portal.',
  ];

  return lines.join('\n');
}

/**
 * Produces jurisdiction-aware, non-invented escalation guidance based on the
 * current stage, operator mode, reference availability, and systemic scope.
 */
export function buildEscalationGuidance({
  jurisdictionId = 'delhi',
  operatorMode = 'metro_rail',
  currentStage = 'draft_prepared',
  daysWaiting = 0,
  hasWrittenRef = false,
  isSystemicBarrier = false,
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const jurisdiction = getJurisdictionById(jurisdictionId);
  const isRailway =
    operatorMode === 'indian_railways' ||
    (operatorMode === 'metro_rail' && jurisdiction.metroSourceId === 'src-railmadad');

  const safeWaitDays = Number.isFinite(Number(daysWaiting)) && Number(daysWaiting) >= 0
    ? Math.floor(Number(daysWaiting))
    : 0;

  const railSrc = getSourceById('src-railmadad');
  const cpgramsSrc = getSourceById('src-cpgrams');
  const ccpdSrc = getSourceById('src-ccpd');
  const scpdSrc = getSourceById(jurisdiction.scpdSourceId);
  const operatorSrc = getSourceById(
    isRailway
      ? 'src-railmadad'
      : operatorMode === 'metro_rail'
        ? jurisdiction.metroSourceId
        : operatorMode === 'city_bus'
          ? jurisdiction.cityBusSourceId
          : 'src-edge-unavailable-depot'
  );

  const steps = [
    {
      stepNumber: 1,
      tier: isRailway ? 'Indian Railways Primary Channel' : 'Operator / Station / Depot Frontline',
      authority: isRailway ? 'RailMadad (139) / Station Master' : operatorMode === 'metro_rail' ? jurisdiction.metroOperator : jurisdiction.cityBusOperator,
      action: isRailway
        ? 'Lodge the barrier on RailMadad (portal/app) or call/SMS 139. Ask for a written complaint/docket reference.'
        : 'Report directly via the operator portal, customer care desk, or written depot register. Ask for an acknowledgement slip or email reference.',
      deadlineNote: 'No uniform SLA is verified here — check the operator citizen charter.',
      feeNote: 'Fee status unverified — check official portal.',
      source: operatorSrc,
      freshness: getSourceFreshness(operatorSrc, referenceDate),
      isRecommendedNow: ['draft_prepared', 'submitted_externally'].includes(currentStage),
    },
    {
      stepNumber: 2,
      tier: isRailway ? 'Central Portal Escalation (CPGRAMS)' : 'Nodal Officer / Municipal Parallel Check',
      authority: isRailway ? 'CPGRAMS — Ministry of Railways' : `${jurisdiction.label} Transport Nodal Officer / Municipal Ward`,
      action: isRailway
        ? 'If RailMadad closes without resolving the physical/PIS barrier or remains unanswered, escalate on pgportal.gov.in citing your earlier docket offline.'
        : 'If ownership is disputed (for example, bus stop curb vs bus operator) or no reply arrives, request written confirmation of the owning office and copy the municipal/PWD ward.',
      deadlineNote: 'Verify active disposal timelines directly on pgportal.gov.in or state charter.',
      feeNote: isRailway ? 'Free citizen portal (verify directly).' : 'Fee status unverified.',
      source: isRailway ? cpgramsSrc : getSourceById('src-edge-conflicting-stop'),
      freshness: getSourceFreshness(
        isRailway ? cpgramsSrc : getSourceById('src-edge-conflicting-stop'),
        referenceDate
      ),
      isRecommendedNow:
        ['acknowledgement_received', 'operator_review_pending', 'repair_or_action_promised'].includes(currentStage) ||
        safeWaitDays >= 15,
    },
    {
      stepNumber: 3,
      tier: isRailway ? 'Statutory Disability Authority (CCPD)' : 'State Disability Authority (SCPD)',
      authority: isRailway
        ? 'Court of the Chief Commissioner for Persons with Disabilities (CCPD)'
        : jurisdiction.scpdAuthority,
      action: isRailway
        ? 'For systemic, unresolved, or rights-denial barriers on Indian Railways, review petition procedures under RPwD Act 2016 directly on ccpdcourt.gov.in.'
        : `For systemic or unresolved state/city transport accessibility barriers, review filing procedures with ${jurisdiction.scpdAuthority}.`,
      deadlineNote: 'Hearing schedules depend on the Commission — no fixed timeline guaranteed.',
      feeNote: 'Confirm petition format and any procedural requirements on the official Commission portal.',
      source: isRailway ? ccpdSrc : scpdSrc,
      freshness: getSourceFreshness(isRailway ? ccpdSrc : scpdSrc, referenceDate),
      isRecommendedNow:
        isSystemicBarrier ||
        ['escalated_to_authority', 'escalated_to_scpd_or_ccpd', 'closed_unresolved'].includes(currentStage),
    },
    {
      stepNumber: 4,
      tier: 'National Oversight / Systemic Reference',
      authority: isRailway ? 'DEPwD / Accessible India Standards & Legal Aid' : 'CPGRAMS / CCPD (where applicable)',
      action: isRailway
        ? 'Document recurring multi-station barriers against Harmonised Guidelines 2021 and RPwD Rules 2017 (Rule 15). Consult District/State Legal Services Authority independently if legal representation is needed.'
        : 'Where central funding, national standards, or central-body stations are involved, review CCPD (ccpdcourt.gov.in) or CPGRAMS options. Check official portals before filing.',
      deadlineNote: 'Not verified — depends on forum and statutory rules.',
      feeNote: 'Not verified — check official legal-aid or Commission rules.',
      source: isRailway ? getSourceById('src-hg-2021') : ccpdSrc,
      freshness: getSourceFreshness(isRailway ? getSourceById('src-hg-2021') : ccpdSrc, referenceDate),
      isRecommendedNow: currentStage === 'closed_unresolved' && isSystemicBarrier,
    },
  ];

  const guidanceNotes = [];
  if (!hasWrittenRef && currentStage !== 'draft_prepared') {
    guidanceNotes.push(
      'You indicated you do not have a written acknowledgement reference. Higher authorities often ask for proof of prior reporting — note the date, channel, and station/depot desk used (without sharing sensitive personal IDs) or re-submit via a channel that issues a receipt.'
    );
  }
  if (isSystemicBarrier) {
    guidanceNotes.push(
      'Because this barrier is flagged as systemic/recurring, document multiple dates or affected locations factually. RPwD Act 2016 (Sections 41 & 46) provides statutory context for systemic accessibility reviews.'
    );
  }
  if (safeWaitDays > 0 && !['resolved_verified', 'draft_prepared'].includes(currentStage)) {
    guidanceNotes.push(
      `Local elapsed counter: ${safeWaitDays} day${safeWaitDays === 1 ? '' : 's'} noted offline. This tool does NOT treat any day count as an automatic legal breach — verify the operator's published citizen charter.`
    );
  }

  return {
    jurisdiction,
    isRailway,
    currentStageMeta: FOLLOW_UP_STAGE_META[currentStage] || FOLLOW_UP_STAGE_META.draft_prepared,
    steps,
    guidanceNotes,
    verifiedLegalBasis: {
      rpwdAct: railSrc && getSourceById('src-rpwd-act'),
      rpwdRules: getSourceById('src-rpwd-rules'),
    },
  };
}

/**
 * Generates a sanitized GitHub-ready gap/correction report draft without PII.
 */
export function buildGapReportDraft(input, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateCorrectionDraft(input);
  if (!validation.valid) {
    return { valid: false, errors: validation.errors, markdown: '' };
  }

  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const jurisdiction = getJurisdictionById(input.jurisdictionId);
  const safeSummary = redactCivicNote(input.summary, { max: 800, multiline: true });
  const safeUrl = input.officialUrl ? safeShareableHttpsUrl(input.officialUrl) : '';

  const markdown = [
    `### Data Update / Gap Report — Public Transport Accessibility (${WORKFLOW_META.issueNumber})`,
    '',
    `- **Issue type:** ${input.issueType}`,
    `- **Jurisdiction:** ${jurisdiction.label}`,
    `- **Reported on:** ${effectiveRef}`,
    `- **Rule version:** ${WORKFLOW_META.ruleVersion}`,
    `- **Suggested official HTTPS link:** ${safeUrl || 'Not provided'}`,
    '',
    '#### Summary (sanitized — no personal data)',
    safeSummary,
    '',
    '#### Maintainer verification checklist',
    '- [ ] Confirm URL resolves over HTTPS to an official government/operator domain.',
    '- [ ] Update `lastVerifiedDate` and `dataStatus` in `src/features/publicTransportAccessibilityAudit/catalog.js`.',
    '- [ ] Run `npx vitest run src/features/publicTransportAccessibilityAudit`, lint, and security lint.',
  ].join('\n');

  return { valid: true, errors: {}, markdown };
}

/**
 * Exports local-only follow-up entries as sanitized JSON with explicit metadata.
 */
export function exportAuditLogJson(entries = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const effectiveRef = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  return JSON.stringify(
    {
      schema: 'civic-help-setu.public-transport-accessibility-audit.v1',
      issue: WORKFLOW_META.issueNumber,
      ruleVersion: WORKFLOW_META.ruleVersion,
      exportedDate: effectiveRef,
      dataKind: 'local_draft_unverified',
      disclaimer: WORKFLOW_META.disclaimer,
      records: Array.isArray(entries) ? entries : [],
    },
    null,
    2
  );
}

/**
 * Exports local-only follow-up entries as formula-injection-safe CSV.
 */
export function exportAuditLogCsv(entries = []) {
  const headers = [
    'ID',
    'Label',
    'Jurisdiction',
    'Asset Type',
    'Barrier Type',
    'Operator Mode',
    'Severity',
    'General Location',
    'Stage',
    'Observed Date',
    'Next Review Date',
    'Evidence Count',
    'Systemic Barrier',
    'Data Kind',
  ];
  const rows = (Array.isArray(entries) ? entries : []).map((entry) => [
    entry.id,
    entry.shortLabel,
    entry.jurisdictionId,
    entry.assetType,
    entry.barrierType,
    entry.operatorMode,
    entry.severity,
    entry.generalLocation,
    entry.stage,
    entry.observedDate,
    entry.nextReviewDate || '',
    Array.isArray(entry.evidenceItems) ? entry.evidenceItems.length : 0,
    entry.isSystemicBarrier ? 'yes' : 'no',
    'local_draft_unverified',
  ]);

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

/**
 * Computes summary counts for the sources directory.
 */
export function summarizeSourcesFreshness(sources = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const counts = {
    total: 0,
    verified: 0,
    stale: 0,
    expired: 0,
    conflicting: 0,
    unavailable: 0,
    missing: 0,
    incomplete: 0,
  };
  for (const src of sources) {
    counts.total += 1;
    const { status } = getSourceFreshness(src, referenceDate);
    if (status in counts) {
      counts[status] += 1;
    } else {
      counts.missing += 1;
    }
  }
  return counts;
}

/**
 * Helpers re-exported cleanly for UI consistency.
 */
export function getAllAssetOptions() {
  return ASSET_TYPE_CATALOG;
}

export function getAllBarriersCount() {
  return BARRIER_CATALOG.length;
}
