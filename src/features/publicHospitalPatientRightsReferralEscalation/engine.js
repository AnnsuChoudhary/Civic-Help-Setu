/**
 * @file engine.js
 * @description Pure deterministic routing, source freshness evaluation,
 * checklist scoring, privacy-safe request draft generation, directory
 * filtering, and formula-safe exports for Public Hospital Patient Rights,
 * Medical Records and Referral Escalation (#6930).
 */

import {
  DOCUMENT_CHECKLIST_ITEMS,
  GUIDE_META,
  HOSPITAL_TIER_OPTIONS,
  ISSUE_CATEGORY_OPTIONS,
  OFFICIAL_SOURCES,
  STATE_PROFILES,
} from './catalog.js';
import {
  csvSafeCell,
  detectScopeWarnings,
  detectSensitiveData,
  safeOfficialHttpsUrl,
  sanitizePatientNote,
  sanitizePlainLine,
} from './privacy.js';
import {
  AGING_THRESHOLD_DAYS,
  DEFAULT_REFERENCE_DATE,
  diffIsoDays,
  isValidIsoDate,
  RULE_VERSION,
  STALE_THRESHOLD_DAYS,
  validateCorrectionReport,
} from './schema.js';

export function getStateProfile(stateId) {
  return (
    STATE_PROFILES.find((item) => item.id === stateId) ||
    STATE_PROFILES.find((item) => item.id === 'other_india')
  );
}

export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  const ref = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const safeUrl = safeOfficialHttpsUrl(source?.url || '');

  if (source?.statusOverride === 'unavailable') {
    return { status: 'unavailable', badge: 'Unavailable', glyph: '⊘', ageDays: null, safeUrl };
  }
  if (source?.statusOverride === 'superseded') {
    const ageDays = source.lastVerified ? diffIsoDays(source.lastVerified, ref) : null;
    return { status: 'superseded', badge: 'Superseded', glyph: '⇄', ageDays, safeUrl };
  }
  if (source?.statusOverride === 'conflicting') {
    const ageDays = source.lastVerified ? diffIsoDays(source.lastVerified, ref) : null;
    return { status: 'conflicting', badge: 'Conflicting / Verify', glyph: '⚠', ageDays, safeUrl };
  }
  if (source?.statusOverride === 'unverified' || !source?.lastVerified || !isValidIsoDate(source.lastVerified)) {
    return { status: 'unverified', badge: 'Unverified', glyph: '?', ageDays: null, safeUrl };
  }

  const ageDays = diffIsoDays(source.lastVerified, ref);
  if (ageDays === null) {
    return { status: 'unverified', badge: 'Unverified', glyph: '?', ageDays: null, safeUrl };
  }
  if (ageDays < 0) {
    return { status: 'future_dated', badge: 'Future-Dated / Check', glyph: '!', ageDays, safeUrl };
  }
  if (ageDays > STALE_THRESHOLD_DAYS) {
    return { status: 'stale', badge: 'Stale (>180d)', glyph: '!', ageDays, safeUrl };
  }
  if (ageDays > AGING_THRESHOLD_DAYS) {
    return { status: 'aging', badge: 'Aging (91–180d)', glyph: '~', ageDays, safeUrl };
  }
  return { status: 'fresh', badge: 'Recently Verified', glyph: '✓', ageDays, safeUrl };
}

export function enrichSource(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  return {
    ...source,
    freshness: evaluateSourceFreshness(source, referenceDate),
  };
}

/**
 * Resolves the 4-tier authority map, special ownership overrides, data-quality
 * warnings, escalation ladder, relevant official sources, and checklists.
 */
export function resolvePatientRightsWorkflow(input = {}) {
  const referenceDate = isValidIsoDate(input.referenceDate)
    ? input.referenceDate
    : DEFAULT_REFERENCE_DATE;
  const state = getStateProfile(input.stateId);
  const hospitalTier = HOSPITAL_TIER_OPTIONS.some((h) => h.id === input.hospitalTier)
    ? input.hospitalTier
    : 'district_hospital';
  const issueCategory = ISSUE_CATEGORY_OPTIONS.some((c) => c.id === input.issueCategory)
    ? input.issueCategory
    : 'rights_violation';
  const localBodyType = input.localBodyType || 'municipal_corporation';

  const isEmergencyOrUnstable = Boolean(input.isEmergencyNow);
  const hasWrittenRequest = Boolean(input.hasWrittenRequest);
  const isMlcOrThirdParty = Boolean(input.isMlcOrThirdParty);
  const hasAbhaOrIdBarrier = Boolean(input.hasAbhaOrIdBarrier);
  const notes = String(input.notes || '');

  const alerts = [];
  if (isEmergencyOrUnstable) {
    alerts.push({
      level: 'critical',
      title: 'Immediate Emergency Priority — Do Not Wait for Paperwork',
      body: 'Call 112 (or 108 ambulance) or go directly to the nearest emergency/casualty department now. This tool is NOT an emergency dispatch system.',
    });
  }
  if (hasAbhaOrIdBarrier) {
    alerts.push({
      level: 'info',
      title: 'Emergency Care vs. Voluntary ABHA / ID',
      body: 'Under ABDM guidance, ABHA linkage is voluntary. Ask the duty Medical Officer/MS to document any refusal or delay if urgent stabilization is withheld solely over missing ABHA/digital ID.',
    });
  }
  if (isMlcOrThirdParty) {
    alerts.push({
      level: 'warning',
      title: 'MLC / Third-Party Privacy Rule Applies',
      body: 'Medico-Legal Case (MLC) or post-mortem records follow stricter hospital and police protocols, and another adult’s records normally require valid authorization (RTI Section 8(1)(j) privacy exemptions apply).',
    });
  }
  if (state.availability === 'unavailable') {
    alerts.push({
      level: 'warning',
      title: 'State Profile Unavailable — Using Central Baseline Fallback',
      body: 'Specific State/UT rules for this selection are not yet loaded. Treat routing below as a general baseline and confirm notified State Acts/grievance portals directly.',
    });
  }
  if (state.availability === 'conflicting') {
    alerts.push({
      level: 'warning',
      title: 'State Rule Conflict / Transition Flagged',
      body: `${state.name}: ${state.localNuance}`,
    });
  }
  if (issueCategory === 'medical_records_delay') {
    alerts.push({
      level: 'warning',
      title: 'Record Timeline Rule Conflict Flagged',
      body: 'IMC Regulations 2002 (Reg 1.3.2) cite providing indoor medical records within 72 hours of request, while subsequent NMC RMP updates have faced transition/review notices. Confirm currently active rule text with the MRD/State Medical Council.',
    });
  }

  // Determine accurate governing authority tiers (handling Central/Cantonment/ULB overrides!)
  const isCentral = hospitalTier === 'central_autonomous';
  const isCantonment =
    hospitalTier === 'cantonment_board_hospital' || localBodyType === 'cantonment_board';
  const isMunicipal =
    hospitalTier === 'municipal_corporation_hospital' && !isCentral && !isCantonment;

  let primaryAuthority = state.districtAuthority;
  let primaryTier = 'district';
  let governanceSummary = state.framework;
  let jurisdictionNote = state.localNuance;

  if (isCentral) {
    primaryAuthority = 'Hospital Medical Superintendent (MS) → Parent Central Ministry / Board (MoHFW / Railways / ESIC / CGHS)';
    primaryTier = 'central';
    governanceSummary = 'Central / Autonomous Public Hospital Framework (outside State Health Dept administrative control)';
    jurisdictionNote = 'Use CPGRAMS and Central RTI Online — NOT State Health Department grievance cells — unless the facility explicitly instructs otherwise.';
  } else if (isCantonment) {
    primaryAuthority = 'Cantonment General Hospital MO → Cantonment Board CEO / DGDE (Ministry of Defence)';
    primaryTier = 'local';
    governanceSummary = 'Cantonment Board Hospital Framework (Ministry of Defence / DGDE)';
    jurisdictionNote = 'Cantonment facilities sit under Defence Estates administration rather than the State Health Department or Municipal Corporation.';
  } else if (isMunicipal) {
    primaryAuthority = 'Municipal Hospital MS → ULB Chief Medical Officer of Health / Municipal Commissioner';
    primaryTier = 'local';
    governanceSummary = `Urban Local Body (Municipal Corporation) Hospital within ${state.name}`;
    jurisdictionNote = 'Start with the ULB Health Department / Municipal Commissioner’s grievance cell before escalating to State oversight or Human Rights bodies.';
  } else if (hospitalTier === 'medical_college_tertiary') {
    primaryAuthority = 'Medical College Hospital Superintendent / Dean → State Directorate of Medical Education (DME/DMER)';
    primaryTier = 'state';
  } else if (hospitalTier === 'chc_phc_subcentre') {
    primaryAuthority = 'Medical Officer-in-Charge → Block Medical Officer (BMO) / THO → District CMO/CDMO';
    primaryTier = 'district';
  }

  const tierBreakdown = [
    {
      tier: 'local',
      title: isCantonment
        ? 'Cantonment Hospital Desk / CEO'
        : isMunicipal
          ? 'Municipal Hospital Desk / ULB Health Wing'
          : 'Hospital Helpdesk, MRD & Medical Superintendent (MS)',
      role: 'First point for immediate explanation, written record request (MRD), itemized bill, written referral slip, and RKS feedback.',
      active: true,
    },
    {
      tier: 'district',
      title: isCentral
        ? 'District Oversight (Limited Administrative Role)'
        : state.districtAuthority,
      role: isCentral
        ? 'District CMO does not normally administer Central/autonomous hospitals, though DLSA remains available for free legal-aid eligibility info.'
        : 'Supervises district/sub-district/CHC/PHC public hospitals, referral audits, and district-level grievance escalation.',
      active: !isCentral,
    },
    {
      tier: 'state',
      title: isCentral
        ? 'State Health Dept (Not Primary Administrative Owner)'
        : state.stateGrievance,
      role: isCentral
        ? 'Use only for state-specific referral/ambulance coordination if applicable, not administrative control of Central hospitals.'
        : state.framework,
      active: !isCentral,
    },
    {
      tier: 'central',
      title: 'Central Frameworks, CPGRAMS, RTI Online & NHRC',
      role: isCentral
        ? 'Primary escalation tier for Central/autonomous hospitals via parent Ministry, CPGRAMS, Central RTI Online, plus NHRC for serious rights violations.'
        : 'Baseline reference (MoHFW Charter, NMC/IMC 2002 transition, NHM/IPHS, ABDM voluntary ID) plus NHRC for serious rights issues.',
      active: true,
    },
  ];

  // Escalation ladder customized to ownership & whether a written request already exists
  const escalationSteps = [
    {
      step: 1,
      level: 'Hospital / Counter Level',
      authority: isCantonment
        ? 'Cantonment Hospital MO / Enquiry Desk'
        : 'Treating Unit / Duty Medical Officer / MRD / Patient Helpdesk',
      when: 'First action for explanations, written referral slip, IPD/discharge copy request, or itemized billing.',
      recommendedNow: !hasWrittenRequest,
    },
    {
      step: 2,
      level: 'Facility Leadership',
      authority: hospitalTier === 'medical_college_tertiary'
        ? 'Hospital Superintendent / Dean & RKS Nodal Officer'
        : 'Medical Superintendent (MS) / Resident Medical Officer (RMO)',
      when: 'If desk staff decline to accept a written request, omit written referral reasons, or delay records.',
      recommendedNow: hasWrittenRequest,
    },
    {
      step: 3,
      level: isCentral ? 'Parent Central Ministry / Board' : isCantonment ? 'Cantonment Board CEO / DGDE' : isMunicipal ? 'ULB Health Dept / Municipal Commissioner' : 'District Health Authority',
      authority: isCentral
        ? 'Ministry / Board Grievance Officer (MoHFW / Railways / ESIC / CGHS) via CPGRAMS'
        : isCantonment
          ? 'Cantonment Board CEO / DGDE Directorate'
          : isMunicipal
            ? 'Municipal Corporation Chief Medical Officer of Health / Commissioner'
            : state.districtAuthority,
      when: 'When facility leadership does not respond in writing or systemic referral/billing issues remain unresolved.',
      recommendedNow: hasWrittenRequest && issueCategory === 'grievance_escalation',
    },
    {
      step: 4,
      level: isCentral ? 'Central RTI / Statutory Oversight' : 'State Directorate / State Grievance / State RTI',
      authority: isCentral
        ? 'Central Public Information Officer (RTI Online) / NHRC'
        : `${state.stateGrievance} / State Human Rights Commission`,
      when: 'When administrative records, SOPs, or formal accountability are needed after documented prior steps.',
      recommendedNow: false,
    },
    {
      step: 5,
      level: 'Legal-Aid & External Review Information',
      authority: 'District Legal Services Authority (DLSA / NALSA) · NHRC / SHRC',
      when: 'For free legal-aid eligibility information (not legal advice from Civic Help Setu). Check Consumer Commission jurisdiction carefully for free public care.',
      recommendedNow: false,
    },
  ];

  // Collect relevant official references + illustrative edge-case notices
  const baseIds = new Set([
    ...state.primarySourceIds,
    'mohfw-charter',
    'nmc-ethics-regulations',
    'nhm-iphs',
    'nhrc-portal',
    'nalsa-legal-aid',
  ]);
  if (isCentral || issueCategory === 'grievance_escalation') {
    baseIds.add('cpgrams');
    baseIds.add('rti-online');
  }
  if (isCantonment) {
    baseIds.add('dgde-cantt');
  }
  if (hasAbhaOrIdBarrier) {
    baseIds.add('abdm-portal');
  }
  if (issueCategory === 'billing_free_care') {
    baseIds.add('ejagriti-consumer');
  }
  // Always surface live-data unavailability transparently
  baseIds.add('edge-live-mrd-portal');

  const relevantSources = OFFICIAL_SOURCES.filter((s) => baseIds.has(s.id)).map((s) =>
    enrichSource(s, referenceDate),
  );

  const checklist = DOCUMENT_CHECKLIST_ITEMS.filter((item) =>
    item.requiredFor.includes(issueCategory),
  );

  const scopeWarnings = detectScopeWarnings(notes);
  const sensitiveFindings = detectSensitiveData(notes);

  return {
    ruleVersion: RULE_VERSION,
    referenceDate,
    state,
    hospitalTier,
    issueCategory,
    localBodyType,
    primaryTier,
    primaryAuthority,
    governanceSummary,
    jurisdictionNote,
    isCentral,
    isCantonment,
    isMunicipal,
    alerts,
    tierBreakdown,
    escalationSteps,
    relevantSources,
    checklist,
    scopeWarnings,
    sensitiveFindings,
    liveLookupStatus: 'unavailable',
  };
}

export function computeChecklistProgress(checklist = [], checkedDocIds = []) {
  const checkedSet = new Set(Array.isArray(checkedDocIds) ? checkedDocIds : []);
  const total = checklist.length;
  const completed = checklist.filter((item) => checkedSet.has(item.id)).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export function buildSanitizedRequestDraft(params = {}) {
  const workflow = resolvePatientRightsWorkflow(params);
  const issueObj = ISSUE_CATEGORY_OPTIONS.find((c) => c.id === workflow.issueCategory);
  const tierObj = HOSPITAL_TIER_OPTIONS.find((t) => t.id === workflow.hospitalTier);
  const recordTypeLabel = sanitizePlainLine(params.recordTypeLabel || 'General request', 80);
  const safeDate = isValidIsoDate(params.eventDate) ? params.eventDate : workflow.referenceDate;
  const safeNotes = sanitizePatientNote(params.notes || '', { max: 500, multiline: true });

  const lines = [
    `DRAFT TEMPLATE ONLY — NOT SUBMITTED BY CIVIC HELP SETU (Rule v${GUIDE_META.ruleVersion})`,
    `Date: ${safeDate}`,
    `To: ${workflow.primaryAuthority}`,
    `Geography / Framework: ${workflow.state.name} (${workflow.governanceSummary})`,
    `Facility Type: ${tierObj ? tierObj.label : workflow.hospitalTier}`,
    `Subject: Written Request — ${issueObj ? issueObj.label : workflow.issueCategory} (${recordTypeLabel})`,
    '',
    'Respected Sir / Madam,',
    'I am submitting this written request regarding the public hospital interaction noted below. Please provide a written response and a dated inward acknowledgement receipt.',
    '',
    `Summary (redacted for draft): ${safeNotes || '[Describe key non-sensitive facts and dates on your private offline copy only]'}`,
    '',
    'Requested Action:',
    '- Confirm the correct hospital office / Medical Record Department (MRD) or nodal officer handling this request.',
    '- Provide relevant written documents/copies (e.g., IPD case papers, discharge summary, written referral rationale, or itemized fee slip) as applicable under active rules.',
    '- Share the expected written response timeline and official escalation contact if delayed.',
    '',
    'Privacy Reminder: Add patient name, visit/UHID reference, and relationship authorization ONLY on your printed offline copy or verified official HTTPS portal.',
  ];

  return {
    text: lines.join('\n'),
    redactedNotes: safeNotes,
    sensitiveDetected: detectSensitiveData(params.notes || ''),
    scopeWarnings: detectScopeWarnings(params.notes || ''),
  };
}

export function filterOfficialSources(sources = OFFICIAL_SOURCES, filters = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const tier = filters.tier || 'all';
  const freshness = filters.freshness || 'all';
  const dataKind = filters.dataKind || 'all';
  const query = sanitizePlainLine(filters.query || '', 80).toLowerCase();

  return sources
    .map((src) => enrichSource(src, referenceDate))
    .filter((src) => {
      if (tier !== 'all' && src.tier !== tier) return false;
      if (dataKind !== 'all' && src.dataKind !== dataKind) return false;
      if (freshness !== 'all' && src.freshness.status !== freshness) return false;
      if (query) {
        const haystack = `${src.title} ${src.authority} ${src.geography} ${src.scopeNote}`.toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
}

export function buildCorrectionReportPayload(rawReport = {}) {
  const clean = {
    issueType: rawReport.issueType || 'outdated_rule',
    sourceId: sanitizePlainLine(rawReport.sourceId || '', 64),
    stateId: sanitizePlainLine(rawReport.stateId || '', 24),
    summary: sanitizePatientNote(rawReport.summary || '', { max: 500, multiline: true }),
    suggestedOfficialUrl: safeOfficialHttpsUrl(rawReport.suggestedOfficialUrl || ''),
    ruleVersion: RULE_VERSION,
    preparedAt: isValidIsoDate(rawReport.preparedAt)
      ? rawReport.preparedAt
      : DEFAULT_REFERENCE_DATE,
    submitted: false,
  };

  const validation = validateCorrectionReport({
    ...clean,
    suggestedOfficialUrl:
      rawReport.suggestedOfficialUrl && !clean.suggestedOfficialUrl
        ? rawReport.suggestedOfficialUrl
        : clean.suggestedOfficialUrl,
  });

  return {
    valid: validation.valid,
    errors: validation.errors,
    payload: clean,
    sensitiveDetected: detectSensitiveData(rawReport.summary || ''),
  };
}

export function exportCaseLogToCsv(entries = []) {
  const headers = [
    'id',
    'shortLabel',
    'stateId',
    'hospitalTier',
    'issueCategory',
    'localBodyType',
    'statusId',
    'eventDate',
    'followUpDate',
    'provenance',
    'officiallyConfirmed',
    'redactedNotes',
  ];
  const rows = [headers.map(csvSafeCell).join(',')];
  for (const entry of entries) {
    rows.push(
      [
        entry.id,
        sanitizePatientNote(entry.shortLabel || '', { max: 140, multiline: false }),
        entry.stateId,
        entry.hospitalTier,
        entry.issueCategory,
        entry.localBodyType,
        entry.statusId,
        entry.eventDate,
        entry.followUpDate || '',
        entry.provenance || 'user_entered_local_only',
        'false',
        sanitizePatientNote(entry.notes || '', { max: 400, multiline: false }),
      ]
        .map(csvSafeCell)
        .join(','),
    );
  }
  return rows.join('\n');
}

export function exportCaseLogToJson(entries = []) {
  const safeEntries = (Array.isArray(entries) ? entries : []).map((entry) => ({
    id: sanitizePlainLine(entry.id || '', 64),
    shortLabel: sanitizePatientNote(entry.shortLabel || '', { max: 140, multiline: false }),
    stateId: sanitizePlainLine(entry.stateId || '', 24),
    hospitalTier: sanitizePlainLine(entry.hospitalTier || '', 48),
    issueCategory: sanitizePlainLine(entry.issueCategory || '', 48),
    localBodyType: sanitizePlainLine(entry.localBodyType || '', 48),
    statusId: sanitizePlainLine(entry.statusId || '', 48),
    eventDate: entry.eventDate,
    followUpDate: entry.followUpDate || '',
    notes: sanitizePatientNote(entry.notes || '', { max: 400, multiline: true }),
    provenance: entry.provenance === 'illustrative_sample' ? 'illustrative_sample' : 'user_entered_local_only',
    officiallyConfirmed: false,
  }));
  return JSON.stringify(
    {
      schemaVersion: '1.0.0',
      ruleVersion: RULE_VERSION,
      disclaimer: GUIDE_META.disclaimerShort,
      exportedAt: new Date().toISOString(),
      entries: safeEntries,
    },
    null,
    2,
  );
}
