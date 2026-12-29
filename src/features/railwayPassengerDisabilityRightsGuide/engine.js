import {
  ACCESSIBLE_CONTACTS,
  COMPANION_CONCESSION_CATEGORIES,
  GUIDE_META,
  JURISDICTION_PROFILES,
  OFFICIAL_SOURCES,
  POLICY_VS_STATION_MATRIX,
  RAIL_CLASS_MIN_CHARGES,
  RESERVED_CLERKAGE_INR,
  TDR_RULES_SUMMARY,
  UNRESERVED_CLERKAGE_INR,
} from './catalog.js';
import { escapeCsvCell, redactDraftObject, redactGuideText, safeOfficialLink } from './privacy.js';
import {
  DEFAULT_REFERENCE_DATE,
  STALE_AFTER_DAYS,
  isValidIsoDate,
  validateAssistancePlanInput,
  validateGapReportInput,
  validateRefundCheckerInput,
} from './schema.js';

function parseUtcDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function daysBetweenIsoDates(fromIso, toIso) {
  if (!isValidIsoDate(fromIso) || !isValidIsoDate(toIso)) return null;
  return Math.floor((parseUtcDate(toIso) - parseUtcDate(fromIso)) / 86400000);
}

export function evaluateSourceFreshness(source, referenceDate = DEFAULT_REFERENCE_DATE) {
  if (!source || typeof source !== 'object') {
    return {
      status: 'unavailable',
      badgeLabel: 'Unavailable',
      ageDays: null,
      warning: 'Source record is missing or invalid.',
      usableAsOfficialLink: false,
    };
  }

  const refDate = isValidIsoDate(referenceDate) ? referenceDate : DEFAULT_REFERENCE_DATE;
  const safeUrl = safeOfficialLink(source.url);

  if (source.dataStatus === 'unavailable') {
    return {
      status: 'unavailable',
      badgeLabel: 'Unavailable / Gap',
      ageDays: null,
      warning: 'Official live source is not available or verified here. Confirm directly with station/railway staff.',
      usableAsOfficialLink: false,
    };
  }

  if (source.dataStatus === 'conflicting') {
    return {
      status: 'conflicting',
      badgeLabel: 'Conflicting Sources',
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, refDate)
        : null,
      warning: 'Conflicting summaries exist across sources. Defer to the official portal or live counter/IRCTC screen.',
      usableAsOfficialLink: Boolean(safeUrl),
    };
  }

  if (
    source.dataStatus === 'expired' ||
    (isValidIsoDate(source.expiresOn) && daysBetweenIsoDates(source.expiresOn, refDate) > 0)
  ) {
    return {
      status: 'expired',
      badgeLabel: 'Expired',
      ageDays: isValidIsoDate(source.lastVerifiedDate)
        ? daysBetweenIsoDates(source.lastVerifiedDate, refDate)
        : null,
      warning: source.expiresOn
        ? `Expired on ${source.expiresOn}. Do not rely on this circular for current travel.`
        : 'Marked expired/superseded. Check current official circulars.',
      usableAsOfficialLink: Boolean(safeUrl),
    };
  }

  if (!safeUrl) {
    return {
      status: 'unavailable',
      badgeLabel: 'Missing URL',
      ageDays: null,
      warning: 'Official HTTPS URL is missing or invalid. Treat as unverified.',
      usableAsOfficialLink: false,
    };
  }

  if (!isValidIsoDate(source.lastVerifiedDate)) {
    return {
      status: 'stale',
      badgeLabel: 'Date Missing',
      ageDays: null,
      warning: 'Verification date is missing. Re-check directly on the official portal before relying on it.',
      usableAsOfficialLink: true,
    };
  }

  const ageDays = daysBetweenIsoDates(source.lastVerifiedDate, refDate);
  if (ageDays < 0) {
    return {
      status: 'stale',
      badgeLabel: 'Check Date',
      ageDays,
      warning: `Verification date (${source.lastVerifiedDate}) is after reference date (${refDate}). Confirm currency.`,
      usableAsOfficialLink: true,
    };
  }

  if (source.dataStatus === 'stale' || ageDays > STALE_AFTER_DAYS) {
    return {
      status: 'stale',
      badgeLabel: `Stale (${ageDays}d)`,
      ageDays,
      warning: `Last checked ${ageDays} days ago (exceeds ${STALE_AFTER_DAYS}-day review window). Re-verify before travel.`,
      usableAsOfficialLink: true,
    };
  }

  return {
    status: 'verified',
    badgeLabel: `Verified (${ageDays}d ago)`,
    ageDays,
    warning: '',
    usableAsOfficialLink: true,
  };
}

export function enrichSources(sources = OFFICIAL_SOURCES, referenceDate = DEFAULT_REFERENCE_DATE) {
  return sources.map((source) => ({
    ...source,
    safeUrl: safeOfficialLink(source.url),
    freshness: evaluateSourceFreshness(source, referenceDate),
  }));
}

export function getSourcesByIds(ids = [], referenceDate = DEFAULT_REFERENCE_DATE) {
  const wanted = new Set(ids);
  return enrichSources(OFFICIAL_SOURCES, referenceDate).filter((source) => wanted.has(source.id));
}

export function filterOfficialSources({
  sources = OFFICIAL_SOURCES,
  jurisdiction = 'all',
  status = 'all',
  query = '',
  referenceDate = DEFAULT_REFERENCE_DATE,
} = {}) {
  const needle = redactGuideText(String(query || ''), { max: 120, multiline: false }).toLowerCase();
  return enrichSources(sources, referenceDate).filter((source) => {
    if (jurisdiction !== 'all' && source.jurisdiction !== jurisdiction) return false;
    if (status !== 'all' && source.freshness.status !== status) return false;
    if (needle) {
      const hay = `${source.title} ${source.authority} ${source.scope} ${source.notes || ''}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });
}

export function resolveJurisdictionPathway(jurisdictionId = 'indian_railways_national', referenceDate = DEFAULT_REFERENCE_DATE) {
  const profile =
    JURISDICTION_PROFILES.find((item) => item.id === jurisdictionId) || JURISDICTION_PROFILES[0];
  return {
    profile,
    coveredByIndianRailwaysGuide: profile.covered,
    sources: getSourcesByIds(profile.sourceIds, referenceDate),
    escalationContacts: profile.covered
      ? ACCESSIBLE_CONTACTS
      : ACCESSIBLE_CONTACTS.filter((item) => item.id === 'cpgrams' || item.id === 'ccpd'),
    nonScopeNotice: profile.covered
      ? ''
      : profile.id === 'metro_or_state_rail'
        ? 'Metro, state suburban, and private rail operators run outside Railway Board refund and Divyangjan Photo ID concession rules. Confirm directly with the specific operator and your State Commissioner for Persons with Disabilities.'
        : 'Journeys outside India are outside the scope of Indian Railways policies, Helpline 139, and the RPwD Act, 2016.',
  };
}

export function buildAssistancePlan(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateAssistancePlanInput(input);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  const pathway = resolveJurisdictionPathway(input.jurisdiction, referenceDate);
  const selectedIds = Array.isArray(input.needs) && input.needs.length > 0
    ? input.needs
    : ['wheelchair', 'step_free_access'];

  const selectedServices = POLICY_VS_STATION_MATRIX.filter((item) => selectedIds.includes(item.id));
  const stationLabel = redactGuideText(input.stationNote || '', { max: 100, multiline: false });
  const escortNeeded = Boolean(input.travellingWithEscort);

  if (!pathway.coveredByIndianRailwaysGuide) {
    return {
      ok: true,
      covered: false,
      jurisdiction: pathway.profile,
      nonScopeNotice: pathway.nonScopeNotice,
      nationalPolicyItems: [],
      stationAvailabilityChecks: [
        'Check the specific operator’s official accessibility page directly before travel.',
        'Do not assume Indian Railways Divyangjan Photo ID concessions or Helpline 139 apply.',
      ],
      companionConcessionNote:
        'Companion/escort concession rules listed in this guide apply ONLY to Indian Railways, not metro or foreign operators.',
      sources: pathway.sources,
      safeguards: {
        isGovernmentAffiliated: false,
        submitsApplicationsOnBehalf: false,
        guaranteesAvailability: false,
        makesMedicalEligibilityDecisions: false,
      },
    };
  }

  const nationalPolicyItems = selectedServices.map((service) => ({
    id: service.id,
    serviceName: service.serviceName,
    policyLevel: service.policyLevel,
    feeStatus: service.feeStatus,
    sources: getSourcesByIds(service.sourceIds, referenceDate),
  }));

  const stationAvailabilityChecks = selectedServices.map((service) => ({
    id: service.id,
    serviceName: service.serviceName,
    stationNote: stationLabel || 'Your boarding & destination stations (confirm individually)',
    availabilityStatus: 'Not verified live — confirm locally before travel',
    stationAvailability: service.stationAvailability,
    howToConfirm: service.howToConfirm,
  }));

  const concessionCategory = COMPANION_CONCESSION_CATEGORIES.find(
    (item) => item.id === input.concessionCategoryId,
  );

  const companionConcessionNote = escortNeeded
    ? concessionCategory
      ? `Selected published reference category: "${concessionCategory.title}". ${concessionCategory.escortRule} (${concessionCategory.medicalBoundary})`
      : 'If travelling with an accompanying escort on Indian Railways, check the 4 published Divyangjan concession categories to see whether matching escort concession applies. Only a Government Doctor / Medical Authority certifies escort necessity.'
    : 'No escort declared in this planning draft. Passengers in eligible visual or combined hearing-and-speech categories may travel alone or with one escort per published Railway rules.';

  return {
    ok: true,
    covered: true,
    jurisdiction: pathway.profile,
    ticketChannel: input.ticketChannel || 'e_ticket',
    journeyDate: input.journeyDate || '',
    nonScopeNotice: '',
    nationalPolicyItems,
    stationAvailabilityChecks,
    companionConcessionNote,
    bookingChannelTip:
      input.ticketChannel === 'counter_ticket'
        ? 'PRS counter tickets: carry original prescribed Railway Concession Certificate / Divyangjan Photo ID / UDID as accepted at the counter and check boarding station assistance directly via 139.'
        : 'IRCTC e-tickets: save the active Railway Divyangjan Photo ID card in your IRCTC Master List directly on irctc.co.in (never enter card numbers here). For e-wheelchair at nominated stations, check irctctourism.com.',
    sources: getSourcesByIds(
      [...new Set(selectedServices.flatMap((s) => s.sourceIds))],
      referenceDate,
    ),
    safeguards: {
      isGovernmentAffiliated: false,
      submitsApplicationsOnBehalf: false,
      guaranteesAvailability: false,
      makesMedicalEligibilityDecisions: false,
    },
  };
}

export function evaluateRefundAndTdrGuidance(input = {}, referenceDate = DEFAULT_REFERENCE_DATE) {
  const validation = validateRefundCheckerInput(input);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }

  const pathway = resolveJurisdictionPathway(input.jurisdiction, referenceDate);
  if (!pathway.coveredByIndianRailwaysGuide) {
    return {
      ok: true,
      covered: false,
      isIndicativeEstimate: true,
      defersToOfficialTransactionStatus: true,
      jurisdiction: pathway.profile,
      nonScopeNotice: pathway.nonScopeNotice,
      channelRule: 'Indian Railways e-ticket / PRS counter rules do not govern this jurisdiction.',
      deadline: 'Not verified — check the specific metro or international rail operator tariff.',
      deductionSummary: 'Cannot estimate under Indian Railways slabs.',
      indicativeEstimate: null,
      conflictsAndCaveats: [pathway.nonScopeNotice],
      sources: pathway.sources,
    };
  }

  const isCounter = input.ticketChannel === 'counter_ticket';
  const channelRule = isCounter
    ? 'PRS Counter Ticket: Cancel physically at a PRS counter (or via operations.irctc.co.in / Helpline 139 OTP, then collect cash at PRS counter). Online e-ticket TDR on IRCTC is NOT available for counter tickets.'
    : 'IRCTC E-Ticket: Cancel and file TDR strictly online on irctc.co.in. Physical PRS counters cannot cancel e-tickets. Refunds credit electronically to the original payment source; convenience/payment gateway fees are non-refundable.';

  const classKey = input.railClass && RAIL_CLASS_MIN_CHARGES[input.railClass] ? input.railClass : 'SL';
  const classInfo = RAIL_CLASS_MIN_CHARGES[classKey];
  const passengerCount =
    input.passengerCount !== '' && input.passengerCount !== null && input.passengerCount !== undefined
      ? Number(input.passengerCount)
      : 1;
  const hasFare =
    input.farePaidInr !== '' && input.farePaidInr !== null && input.farePaidInr !== undefined;
  const totalFarePaid = hasFare ? Number(input.farePaidInr) : null;
  const isConcessional = Boolean(input.isConcessionalTicket);

  const conflictsAndCaveats = [
    'This is strictly an indicative estimate — always defer to your official IRCTC Transaction/TDR History, PRS counter receipt, or Zonal CCM (Refunds) decision.',
    'Indian Railways refund rules are governed by the 2015 Railway Cancellation Rules — NOT DGCA airline rules (no automatic hotel/meal vouchers or denied-boarding cash payouts).',
  ];
  if (classInfo.gstApplicable) {
    conflictsAndCaveats.push(
      `GST applies on AC/First Class (${classKey}) cancellation/clerkage charges; actual final deduction may differ from the base slab shown.`,
    );
  }
  if (!isCounter) {
    conflictsAndCaveats.push('IRCTC convenience fee and payment-gateway charges are non-refundable.');
  }
  if (isConcessional) {
    conflictsAndCaveats.push(
      'For Divyangjan concessional tickets, cancellation percentages apply to the concessional fare actually paid (flat minimum/clerkage floors still depend on current Railway rules — confirm on live refund screen).',
    );
  }

  let statusLabel;
  let deadline;
  let deductionSummary;
  let tdrAction;
  let estimatedDeductionPerPassenger = null;
  let requiresCertificate = false;
  let sourceIds = ['src-irctc-rules', 'src-irctc-ticketing'];

  if (input.disruptionReason !== 'normal_cancel') {
    const tdrRule = TDR_RULES_SUMMARY.find((item) => item.id === input.disruptionReason);
    statusLabel =
      input.disruptionReason === 'accessibility_or_berth_issue'
        ? 'Case-by-Case Review (No Guaranteed Refund)'
        : 'TDR / Railway-Disruption Pathway';
    deadline = tdrRule?.deadline || 'Confirm official deadline on IRCTC / PRS counter.';
    deductionSummary = tdrRule?.deduction || 'Confirm applicable deduction on official portal.';
    requiresCertificate = Boolean(tdrRule?.certificateNeeded);
    tdrAction =
      input.disruptionReason === 'train_cancelled' && !isCounter
        ? 'No manual TDR needed for cancelled trains on IRCTC e-tickets; track automatic refund credit.'
        : isCounter
          ? 'Submit physical PRS ticket (plus TTE/Guard GC/EFT certificate if required) at Station Master / PRS counter or Zonal CCM (Refunds).'
          : 'File TDR strictly online via irctc.co.in within the deadline and keep/mail original GC/EFT certificate when required.';
    sourceIds = tdrRule?.sourceIds || sourceIds;

    if (input.disruptionReason === 'partially_confirmed_party') {
      estimatedDeductionPerPassenger = RESERVED_CLERKAGE_INR;
      conflictsAndCaveats.push(
        `Source conflict flagged: older third-party summaries cite ₹20 WL/RAC clerkage, while the 2015 Cancellation Rules specify ₹${RESERVED_CLERKAGE_INR} (+ GST for AC) for reserved classes (₹${UNRESERVED_CLERKAGE_INR} for unreserved 2S). Verify live screen.`,
      );
    } else if (
      input.disruptionReason === 'train_cancelled' ||
      input.disruptionReason === 'train_late_gt_3h'
    ) {
      estimatedDeductionPerPassenger = 0;
    }
  } else if (input.bookingState === 'tatkal') {
    statusLabel = 'Normal Tatkal Cancellation: Typically Nil Refund';
    deadline = 'Confirmed Tatkal tickets receive 0% refund on passenger-initiated cancellation.';
    deductionSummary = '100% forfeiture on normal voluntary cancellation. Only qualifying railway disruptions (train cancelled, >3h late before departure, etc.) qualify for TDR.';
    tdrAction = 'If the train was cancelled or >3 hrs late before departure, re-run this checker selecting that disruption reason.';
    estimatedDeductionPerPassenger = totalFarePaid !== null ? totalFarePaid / passengerCount : null;
    sourceIds = ['src-irctc-rules', 'src-ntes'];
  } else if (input.bookingState === 'partially_used') {
    statusLabel = 'Partially Used Journey — Certificate Required';
    deadline = 'Obtain GC/EFT certificate immediately where journey breaks; file TDR within 72 hours of arrival (20 hrs AC failure, 48 hrs lower class).';
    deductionSummary = 'Calculated by Zonal CCM (Refunds) for the untravelled leg after certificate verification.';
    tdrAction = isCounter
      ? 'Surrender physical ticket + GC/EFT certificate to Station Master / Zonal CCM (Refunds).'
      : 'File online TDR and retain/submit original GC/EFT certificate as instructed by IRCTC.';
    requiresCertificate = true;
    sourceIds = ['src-irctc-rules', 'src-ir-portal'];
  } else if (input.bookingState === 'rac' || input.bookingState === 'waitlisted') {
    const hrs = Number(input.hoursBeforeDeparture);
    sourceIds = ['src-irctc-rules', 'src-wl-clerkage-conflict', isCounter ? 'src-irctc-counter' : 'src-irctc-ticketing'];
    conflictsAndCaveats.push(
      `Source conflict flagged: older third-party summaries cite ₹20 WL/RAC clerkage, while the 2015 Cancellation Rules specify ₹${RESERVED_CLERKAGE_INR} (+ GST for AC) for reserved classes (₹${UNRESERVED_CLERKAGE_INR} for unreserved 2S). Verify live screen.`,
    );
    if (hrs <= 0.5) {
      statusLabel = 'Past 30-Minute Cutoff — Typically Nil Refund';
      deadline = 'RAC/WL voluntary cancellation cutoff is 30 minutes before scheduled departure.';
      deductionSummary = 'No refund if cancelled/TDR filed within 30 minutes of departure or after departure (except fully WL e-tickets auto-dropped after charting).';
      tdrAction =
        input.bookingState === 'waitlisted' && !isCounter
          ? 'If fully waitlisted after charting, IRCTC auto-cancels and refunds minus clerkage without manual TDR.'
          : 'Do not expect voluntary refund past 30 minutes unless a qualifying train disruption occurred.';
    } else {
      statusLabel = 'Clerkage Deduction Applies (RAC / WL)';
      deadline = 'Cancel up to 30 minutes before scheduled departure.';
      deductionSummary = `Flat clerkage of ₹${RESERVED_CLERKAGE_INR} per passenger (+ GST for AC classes) under the 2015 Rules.`;
      tdrAction = isCounter
        ? 'Counter WL tickets are NOT auto-refunded—surrender at PRS counter or cancel via operations.irctc.co.in / 139 OTP and collect cash at counter.'
        : 'Cancel online on irctc.co.in (fully WL e-tickets remaining unconfirmed after charting auto-cancel automatically).';
      estimatedDeductionPerPassenger = RESERVED_CLERKAGE_INR;
    }
  } else {
    // Confirmed normal cancellation
    const hrs = Number(input.hoursBeforeDeparture);
    if (hrs > 48) {
      statusLabel = 'Slab: >48 Hours Before Departure';
      deadline = 'More than 48 hours before scheduled departure.';
      deductionSummary = `Flat minimum ₹${classInfo.flatChargeInr} per passenger (${classInfo.label})${classInfo.gstApplicable ? ' + GST' : ''}.`;
      estimatedDeductionPerPassenger = classInfo.flatChargeInr;
    } else if (hrs > 12) {
      statusLabel = 'Slab: 48 to 12 Hours Before Departure';
      deadline = 'Between 48 and 12 hours before scheduled departure.';
      deductionSummary = `Higher of 25% of fare OR ₹${classInfo.flatChargeInr} per passenger${classInfo.gstApplicable ? ' + GST' : ''}.`;
      estimatedDeductionPerPassenger =
        totalFarePaid !== null
          ? Math.max((totalFarePaid / passengerCount) * 0.25, classInfo.flatChargeInr)
          : classInfo.flatChargeInr;
    } else if (hrs > 4) {
      statusLabel = 'Slab: 12 to 4 Hours Before Departure';
      deadline = 'Between 12 and 4 hours before scheduled departure (or before chart preparation where earlier).';
      deductionSummary = `Higher of 50% of fare OR ₹${classInfo.flatChargeInr} per passenger${classInfo.gstApplicable ? ' + GST' : ''}.`;
      estimatedDeductionPerPassenger =
        totalFarePaid !== null
          ? Math.max((totalFarePaid / passengerCount) * 0.5, classInfo.flatChargeInr)
          : classInfo.flatChargeInr;
    } else {
      statusLabel = 'Past 4-Hour Cutoff — Nil Normal Refund';
      deadline = 'Less than 4 hours before scheduled departure (normal online cancellation closed).';
      deductionSummary = '100% forfeiture on normal voluntary cancellation. Only qualifying TDR reasons (e.g., train cancelled, >3h late before departure) allow a claim.';
      estimatedDeductionPerPassenger = totalFarePaid !== null ? totalFarePaid / passengerCount : null;
    }
    tdrAction = isCounter
      ? 'Surrender physical ticket at PRS counter (or cancel online via operations.irctc.co.in / 139 OTP and collect cash at PRS counter).'
      : 'Cancel online inside IRCTC "Booked Ticket History".';
  }

  let indicativeEstimate = null;
  if (totalFarePaid !== null && estimatedDeductionPerPassenger !== null) {
    const totalDeduction = Math.min(totalFarePaid, Math.round(estimatedDeductionPerPassenger * passengerCount));
    const estimatedRefund = Math.max(0, Math.round(totalFarePaid - totalDeduction));
    indicativeEstimate = {
      label: 'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS',
      totalFarePaidInr: Math.round(totalFarePaid),
      estimatedBaseDeductionInr: totalDeduction,
      estimatedIndicativeRefundInr: estimatedRefund,
      passengerCount,
      excludesGstAndConvenienceFee: true,
    };
  }

  return {
    ok: true,
    covered: true,
    isIndicativeEstimate: true,
    defersToOfficialTransactionStatus: true,
    estimateLabel: 'INDICATIVE ESTIMATE ONLY — DEFER TO OFFICIAL TRANSACTION STATUS',
    statusLabel,
    jurisdiction: pathway.profile,
    ticketChannel: input.ticketChannel,
    channelRule,
    deadline,
    deductionSummary,
    tdrAction,
    requiresCertificate,
    indicativeEstimate,
    conflictsAndCaveats,
    sources: getSourcesByIds(sourceIds, referenceDate),
  };
}

export function buildPrivacySafeDraft(input = {}) {
  const kind = input.draftKind === 'refund_grievance' ? 'refund_grievance' : 'assistance_request';
  const station = redactGuideText(input.station || '[ENTER STATION]', { max: 80, multiline: false });
  const zone = redactGuideText(input.zone || '[ENTER ZONE / DIVISION]', { max: 80, multiline: false });
  const journeyDate = redactGuideText(input.journeyDate || '[DATE ON OFFICIAL FORM ONLY]', {
    max: 30,
    multiline: false,
  });
  const summary = redactGuideText(
    input.summary || '[Describe assistance needed or refund/accessibility issue without personal IDs]',
    { max: 450, multiline: true },
  );

  const header =
    kind === 'refund_grievance'
      ? 'PRIVACY-SAFE RAILWAY REFUND / ACCESSIBILITY ESCALATION DRAFT'
      : 'PRIVACY-SAFE RAILWAY DISABILITY ASSISTANCE REQUEST DRAFT';

  const lines = [
    header,
    'Generated locally in Civic Help Setu (independent guide — NOT submitted automatically).',
    '---',
    `Station / Route: ${station}`,
    `Zone / Division: ${zone}`,
    `Travel Date: ${journeyDate}`,
    `Channel: ${input.ticketChannel === 'counter_ticket' ? 'PRS Counter Ticket' : 'IRCTC E-Ticket'}`,
    '',
    'Issue / Request Summary (redacted for safety):',
    summary,
    '',
    'Official Placeholders (fill ONLY inside official railway portal or counter form):',
    '- PNR / Booking Ref: [FILL ON OFFICIAL PORTAL ONLY]',
    '- Divyangjan Photo ID / UDID Ref: [DO NOT SHARE PUBLICLY]',
    '- Complaint / TDR Ref: [FILL PRIVATELY]',
    '',
    'Next Official Step:',
    kind === 'refund_grievance'
      ? 'Check IRCTC/PRS official status first, escalate via Helpline 139 / RailMadad, then DRM Commercial / Zonal CCM (Refunds), CPGRAMS (pgportal.gov.in), or CCPD (ccpdcourt.gov.in) for rights denial.'
      : 'Confirm live station availability via Helpline 139, Station Master / "May I Help You" booth, or IRCTC e-Wheelchair (irctctourism.com) for nominated stations.',
  ];

  return lines.join('\n');
}

export function buildFollowUpCsv(entries = []) {
  const header = ['Date', 'Stage', 'Title', 'Next Action Date', 'Note'].map(escapeCsvCell).join(',');
  const rows = (Array.isArray(entries) ? entries : []).map((entry) =>
    [entry.date, entry.stage, entry.title, entry.nextActionDate || '', entry.note || '']
      .map(escapeCsvCell)
      .join(','),
  );
  return [header, ...rows].join('\n');
}

export function buildRedactedExportJson(payload = {}) {
  const safe = redactDraftObject({
    guide: GUIDE_META,
    exportedNote:
      'Redacted local planning export. Contains no government submission status and no verified live station data.',
    ...payload,
  });
  return JSON.stringify(safe, null, 2);
}

export function buildGapReportDraft(input = {}) {
  const validation = validateGapReportInput(input);
  if (!validation.valid) {
    return { ok: false, errors: validation.errors };
  }
  const safeSummary = redactGuideText(input.summary, { max: 500, multiline: true });
  const safeProposed = input.proposedOfficialUrl ? safeOfficialLink(input.proposedOfficialUrl) : '';
  const markdown = [
    `### Source / Data Gap Report — Issue #${GUIDE_META.issueNumber}`,
    `- **Affected record/topic:** ${redactGuideText(input.sourceId, { max: 80, multiline: false })}`,
    `- **Discrepancy type:** ${input.issueType}`,
    `- **Proposed official HTTPS link:** ${safeProposed || 'Not supplied'}`,
    `- **Observed gap (sanitized):** ${safeSummary}`,
    '',
    '_Prepared locally without personal data, PNR, UDID, or medical details._',
  ].join('\n');
  return { ok: true, markdown };
}
