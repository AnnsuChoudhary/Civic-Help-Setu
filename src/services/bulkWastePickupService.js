import {
  BULK_ITEM_CATEGORIES,
  FOOTPATH_AND_EMERGENCY_WARNING,
  LOCALITY_BULK_WASTE_CONFIGS,
  STATUTORY_BASELINE,
} from '../data/bulkWasteLocalities.js';
import { safeHttpUrl, sanitizePlainText } from '../utils/safeContent.js';
import { isOfficialSource } from './correctionBannerService.js';
import { safeStorageWrite } from './sensitiveStorageGuardService.js';

export const BULK_WASTE_STORAGE_KEY = 'chs_bulk_waste_booking_v1';

export const SERVICE_AVAILABILITY = Object.freeze({
  AVAILABLE: 'available',
  UNCONFIRMED: 'unconfirmed',
  UNAVAILABLE: 'unavailable',
});

export const ITEM_RULE_STATUS = Object.freeze({
  ACCEPTED: 'accepted',
  RESTRICTED: 'restricted',
  EXCLUDED: 'excluded',
  UNCONFIRMED: 'unconfirmed',
});

export const BOOKING_STATUSES = Object.freeze({
  DRAFT: 'draft',
  BOOKED: 'booked',
  COLLECTED: 'collected',
  MISSED: 'missed',
  FOLLOW_UP_FILED: 'follow_up_filed',
  RESCHEDULED: 'rescheduled',
  ESCALATED: 'escalated',
  CLOSED: 'closed',
});

export const ALLOWED_BOOKING_TRANSITIONS = Object.freeze({
  [BOOKING_STATUSES.DRAFT]: [BOOKING_STATUSES.BOOKED, BOOKING_STATUSES.CLOSED],
  [BOOKING_STATUSES.BOOKED]: [
    BOOKING_STATUSES.COLLECTED,
    BOOKING_STATUSES.MISSED,
    BOOKING_STATUSES.RESCHEDULED,
    BOOKING_STATUSES.CLOSED,
  ],
  [BOOKING_STATUSES.MISSED]: [
    BOOKING_STATUSES.FOLLOW_UP_FILED,
    BOOKING_STATUSES.RESCHEDULED,
    BOOKING_STATUSES.CLOSED,
  ],
  [BOOKING_STATUSES.FOLLOW_UP_FILED]: [
    BOOKING_STATUSES.RESCHEDULED,
    BOOKING_STATUSES.ESCALATED,
    BOOKING_STATUSES.COLLECTED,
    BOOKING_STATUSES.CLOSED,
  ],
  [BOOKING_STATUSES.RESCHEDULED]: [
    BOOKING_STATUSES.COLLECTED,
    BOOKING_STATUSES.MISSED,
    BOOKING_STATUSES.CLOSED,
  ],
  [BOOKING_STATUSES.ESCALATED]: [
    BOOKING_STATUSES.RESCHEDULED,
    BOOKING_STATUSES.COLLECTED,
    BOOKING_STATUSES.CLOSED,
  ],
  [BOOKING_STATUSES.COLLECTED]: [],
  [BOOKING_STATUSES.CLOSED]: [],
});

const PII_PATTERNS = [
  { name: 'aadhaar', regex: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, replacement: '[REDACTED-ID]' },
  { name: 'pan', regex: /\b[A-Z]{5}\d{4}[A-Z]\b/gi, replacement: '[REDACTED-PAN]' },
  { name: 'phone', regex: /(?:\+91[\s-]?)?\b[6-9]\d{9}\b/g, replacement: '[REDACTED-PHONE]' },
  { name: 'email', regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z]{2,}\b/gi, replacement: '[REDACTED-EMAIL]' },
  { name: 'bankAccount', regex: /\b\d{9,18}\b/g, replacement: '[REDACTED-ACCOUNT]' },
  { name: 'jwt', regex: /eyJ[A-Za-z0-9\-_=]+\.[A-Za-z0-9\-_=]+\.?[A-Za-z0-9\-_.+/=]*/gi, replacement: '[REDACTED-TOKEN]' },
  { name: 'secretKeyword', regex: /\b(?:otp|password|passcode|biometric|fingerprint)\b/gi, replacement: '[REDACTED-SECRET]' },
];

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BOOKING_REF_RE = /^[A-Za-z0-9][A-Za-z0-9/_-]{2,39}$/;

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value.trim())) return false;
  const parsed = new Date(`${value.trim()}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value.trim();
}

export function hasForbiddenBulkWastePII(input) {
  if (input === null || input === undefined) return false;
  const text = typeof input === 'string' ? input : JSON.stringify(input);
  if (!text.trim()) return false;
  return PII_PATTERNS.some(({ regex }) => {
    regex.lastIndex = 0;
    return regex.test(text);
  });
}

export function redactBulkWastePII(input) {
  if (typeof input !== 'string') return '';
  let out = sanitizePlainText(input, { max: 1000, multiline: true });
  for (const { regex, replacement } of PII_PATTERNS) {
    regex.lastIndex = 0;
    out = out.replace(regex, replacement);
  }
  return out.trim();
}

export function evaluateRuleFreshness(lastVerifiedDate, referenceDate = new Date()) {
  if (!lastVerifiedDate || !isValidIsoDate(lastVerifiedDate)) {
    return { state: 'unknown', ageDays: null, needsVerification: true };
  }
  const parsed = new Date(`${lastVerifiedDate}T00:00:00Z`);
  const refUtc = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate()
  );
  const ageDays = Math.floor((refUtc - parsed.getTime()) / (1000 * 60 * 60 * 24));
  if (ageDays < 0) return { state: 'future-dated', ageDays, needsVerification: true };
  if (ageDays <= 30) return { state: 'fresh', ageDays, needsVerification: false };
  if (ageDays <= 90) return { state: 'aging', ageDays, needsVerification: false };
  return { state: 'stale', ageDays, needsVerification: true };
}

export function evaluateItemEligibility(localityConfig, categoryId) {
  const category = BULK_ITEM_CATEGORIES.find((item) => item.id === categoryId);
  if (!category) {
    return {
      categoryId,
      status: ITEM_RULE_STATUS.UNCONFIRMED,
      ruleText: 'Unknown item category. Confirm acceptance directly with your municipal office.',
      conditions: '',
      sourceVerified: false,
    };
  }

  if (!localityConfig || localityConfig.serviceStatus !== SERVICE_AVAILABILITY.AVAILABLE) {
    return {
      categoryId,
      label: category.label,
      status: ITEM_RULE_STATUS.UNCONFIRMED,
      ruleText:
        'Unconfirmed — municipal bulk pickup rules for this locality are not verified or service is unavailable. Do not set items outside without municipal confirmation.',
      conditions: category.safetyNote,
      sourceVerified: false,
    };
  }

  const rule = localityConfig.itemRules?.[categoryId];
  if (!rule || !Object.values(ITEM_RULE_STATUS).includes(rule.status)) {
    return {
      categoryId,
      label: category.label,
      status: ITEM_RULE_STATUS.UNCONFIRMED,
      ruleText: 'Not covered in verified locality rules — confirm acceptance with your municipal office.',
      conditions: category.safetyNote,
      sourceVerified: false,
    };
  }

  return {
    categoryId,
    label: category.label,
    status: rule.status,
    ruleText: sanitizePlainText(rule.ruleText || ''),
    conditions: sanitizePlainText(rule.conditions || category.safetyNote),
    sourceVerified: rule.status !== ITEM_RULE_STATUS.UNCONFIRMED && Boolean(isOfficialSource(localityConfig.sourceUrl)),
  };
}

export function resolveLocalityGuide(localityConfig, referenceDate = new Date()) {
  if (!localityConfig || typeof localityConfig !== 'object') {
    return {
      id: 'unconfirmed-fallback',
      localityName: 'Unconfirmed Locality',
      authorityName: 'Local Municipal Office (Unconfirmed)',
      serviceStatus: SERVICE_AVAILABILITY.UNCONFIRMED,
      isConfirmedService: false,
      isTemplate: false,
      chargesConfirmed: false,
      chargesSummary: 'Unconfirmed — local charges are never guessed. Check with your municipal office.',
      bookingMethods: [],
      collectionInstructions: null,
      missedPickupChannel: null,
      sourceUrl: '',
      sourceVerified: false,
      freshness: evaluateRuleFreshness(null, referenceDate),
      itemEvaluations: BULK_ITEM_CATEGORIES.map((cat) => evaluateItemEligibility(null, cat.id)),
      unconfirmedNotice:
        'Locality rules are unavailable or unconfirmed. Confirm accepted items, charges, and booking slots with your municipal office.',
    };
  }

  const validSourceUrl = safeHttpUrl(localityConfig.sourceUrl || '');
  const official = Boolean(validSourceUrl && isOfficialSource(validSourceUrl));
  const freshness = evaluateRuleFreshness(localityConfig.lastVerified, referenceDate);

  // Never treat rules as confirmed if serviceStatus !== 'available' or official source is missing.
  const isConfirmedService =
    localityConfig.serviceStatus === SERVICE_AVAILABILITY.AVAILABLE && official;

  const effectiveStatus =
    localityConfig.serviceStatus === SERVICE_AVAILABILITY.UNAVAILABLE
      ? SERVICE_AVAILABILITY.UNAVAILABLE
      : isConfirmedService
        ? SERVICE_AVAILABILITY.AVAILABLE
        : SERVICE_AVAILABILITY.UNCONFIRMED;

  const chargesObj = localityConfig.publishedCharges;
  const chargesConfirmed = Boolean(isConfirmedService && chargesObj?.verified && sanitizePlainText(chargesObj.summary));
  const chargesSummary = chargesConfirmed
    ? sanitizePlainText(chargesObj.summary)
    : sanitizePlainText(chargesObj?.summary || '') ||
      'Charges unconfirmed — local fees are never guessed. Confirm published tariffs with the municipal office before paying.';

  const bookingMethods = isConfirmedService && Array.isArray(localityConfig.bookingMethods)
    ? localityConfig.bookingMethods
        .map((m) => ({
          channel: sanitizePlainText(m?.channel || '', { max: 140, multiline: false }),
          details: sanitizePlainText(m?.details || '', { max: 400 }),
          url: m?.url ? safeHttpUrl(m.url) : '',
          verified: Boolean(m?.verified && (!m?.url || isOfficialSource(m.url))),
        }))
        .filter((m) => m.channel)
    : [];

  return {
    id: sanitizePlainText(localityConfig.id || 'custom-locality', { max: 80, multiline: false }),
    localityName: sanitizePlainText(localityConfig.localityName || 'Unconfirmed Locality', { max: 160, multiline: false }),
    state: sanitizePlainText(localityConfig.state || '', { max: 80, multiline: false }),
    authorityName: sanitizePlainText(localityConfig.authorityName || 'Municipal Solid Waste Office (Unconfirmed)', {
      max: 180,
      multiline: false,
    }),
    serviceStatus: effectiveStatus,
    isConfirmedService,
    isTemplate: Boolean(localityConfig.isTemplate),
    chargesConfirmed,
    chargesSummary,
    chargeTiers: chargesConfirmed && Array.isArray(chargesObj?.tiers) ? chargesObj.tiers : [],
    bookingMethods,
    collectionInstructions: isConfirmedService ? localityConfig.collectionInstructions || null : null,
    missedPickupChannel: isConfirmedService ? localityConfig.missedPickupChannel || null : null,
    sourceName: sanitizePlainText(localityConfig.sourceName || '', { max: 200, multiline: false }),
    sourceUrl: validSourceUrl,
    sourceVerified: official,
    lastVerified: localityConfig.lastVerified || null,
    freshness,
    itemEvaluations: BULK_ITEM_CATEGORIES.map((cat) =>
      evaluateItemEligibility({ ...localityConfig, serviceStatus: effectiveStatus, sourceUrl: validSourceUrl }, cat.id)
    ),
    unconfirmedNotice:
      effectiveStatus !== SERVICE_AVAILABILITY.AVAILABLE
        ? sanitizePlainText(
            localityConfig.unconfirmedReason ||
              'Bulk waste collection service is unavailable or unconfirmed for this locality. Confirm with your municipal office.'
          )
        : null,
  };
}

export function validateCustomLocalityConfig(input, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Locality configuration must be an object.'], config: null };
  }

  const localityName = sanitizePlainText(input.localityName || '', { max: 140, multiline: false });
  const authorityName = sanitizePlainText(input.authorityName || '', { max: 160, multiline: false });
  const state = sanitizePlainText(input.state || 'Configured Locality', { max: 80, multiline: false });
  const serviceStatus = Object.values(SERVICE_AVAILABILITY).includes(input.serviceStatus)
    ? input.serviceStatus
    : SERVICE_AVAILABILITY.UNCONFIRMED;
  const sourceUrl = safeHttpUrl(input.sourceUrl || '');
  const sourceName = sanitizePlainText(input.sourceName || '', { max: 180, multiline: false });
  const lastVerified = typeof input.lastVerified === 'string' ? input.lastVerified.trim() : '';
  const bookingChannel = sanitizePlainText(input.bookingChannel || '', { max: 140, multiline: false });
  const bookingDetails = sanitizePlainText(input.bookingDetails || '', { max: 350 });
  const chargesSummary = sanitizePlainText(input.chargesSummary || '', { max: 300 });
  const stagingWindow = sanitizePlainText(input.stagingWindow || '', { max: 300 });
  const preparation = sanitizePlainText(input.preparation || '', { max: 300 });
  const missedInstructions = sanitizePlainText(input.missedInstructions || '', { max: 300 });

  if (!localityName || localityName.length < 3) {
    errors.push('Enter a locality or municipal ward name (at least 3 characters).');
  }
  if (!authorityName || authorityName.length < 3) {
    errors.push('Enter the responsible municipal authority name.');
  }

  const allText = [
    localityName,
    authorityName,
    state,
    sourceName,
    bookingChannel,
    bookingDetails,
    chargesSummary,
    stagingWindow,
    preparation,
    missedInstructions,
  ].join(' ');
  if (hasForbiddenBulkWastePII(allText)) {
    errors.push('Remove personal phone numbers, emails, Aadhaar, PAN, or bank details from locality rules.');
  }

  if (serviceStatus === SERVICE_AVAILABILITY.AVAILABLE) {
    if (!sourceUrl || !isOfficialSource(sourceUrl)) {
      errors.push('To mark local rules as available/verified, provide an https link to an official .gov.in or .nic.in source.');
    }
    if (!isValidIsoDate(lastVerified)) {
      errors.push('Provide a valid verification date (YYYY-MM-DD) for verified local rules.');
    } else if (lastVerified > todayIso) {
      errors.push('Verification date cannot be in the future.');
    }
    if (!bookingChannel) {
      errors.push('Provide at least one official booking channel for an available service.');
    }
  } else if (input.sourceUrl && !sourceUrl) {
    errors.push('Source URL must be a valid http:// or https:// address.');
  }

  if (errors.length > 0) {
    return { ok: false, errors, config: null };
  }

  const itemRules = {};
  if (input.itemStatuses && typeof input.itemStatuses === 'object') {
    for (const cat of BULK_ITEM_CATEGORIES) {
      const entry = input.itemStatuses[cat.id];
      if (entry && Object.values(ITEM_RULE_STATUS).includes(entry.status)) {
        itemRules[cat.id] = {
          status: serviceStatus === SERVICE_AVAILABILITY.AVAILABLE ? entry.status : ITEM_RULE_STATUS.UNCONFIRMED,
          ruleText: sanitizePlainText(entry.ruleText || `${cat.label}: ${entry.status}`, { max: 240 }),
          conditions: sanitizePlainText(entry.conditions || cat.safetyNote, { max: 240 }),
        };
      }
    }
  }

  const config = {
    id: `custom-${localityName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'locality'}`,
    localityName,
    state,
    authorityName,
    serviceStatus,
    isTemplate: false,
    sourceName: sourceName || (sourceUrl ? `Official notice (${new URL(sourceUrl).hostname})` : 'Unconfirmed local source'),
    sourceUrl: sourceUrl || null,
    lastVerified: lastVerified || null,
    bookingMethods:
      serviceStatus === SERVICE_AVAILABILITY.AVAILABLE && bookingChannel
        ? [{ channel: bookingChannel, details: bookingDetails || 'Confirm booking instructions on official portal.', url: sourceUrl || null, verified: isOfficialSource(sourceUrl) }]
        : [],
    publishedCharges: chargesSummary
      ? {
          verified: serviceStatus === SERVICE_AVAILABILITY.AVAILABLE && isOfficialSource(sourceUrl),
          summary: chargesSummary,
          tiers: [],
        }
      : null,
    collectionInstructions:
      serviceStatus === SERVICE_AVAILABILITY.AVAILABLE && (stagingWindow || preparation)
        ? {
            stagingWindow: stagingWindow || 'Confirm staging window in your municipal booking acknowledgement.',
            preparation: preparation || 'Keep items separate by category and free of hazardous spills.',
            prohibitedPlacement: FOOTPATH_AND_EMERGENCY_WARNING.summary,
          }
        : null,
    missedPickupChannel:
      serviceStatus === SERVICE_AVAILABILITY.AVAILABLE && missedInstructions
        ? { slaHours: null, instructions: missedInstructions }
        : null,
    itemRules,
    unconfirmedReason:
      serviceStatus !== SERVICE_AVAILABILITY.AVAILABLE
        ? 'Marked as unconfirmed or unavailable. Do not guess local fees or set items on footpaths.'
        : null,
  };

  return { ok: true, errors: [], config };
}

export function validateBookingInput(input, todayIso = new Date().toISOString().slice(0, 10)) {
  const errors = [];
  if (!input || typeof input !== 'object') {
    return { ok: false, errors: ['Booking payload must be an object.'] };
  }

  const localityName = sanitizePlainText(input.localityName || '', { max: 160, multiline: false });
  const bookingReference = sanitizePlainText(input.bookingReference || '', { max: 50, multiline: false });
  const scheduledDate = typeof input.scheduledDate === 'string' ? input.scheduledDate.trim() : '';
  const channel = sanitizePlainText(input.channel || '', { max: 120, multiline: false });
  const notes = sanitizePlainText(input.notes || '', { max: 400 });
  const itemCategories = Array.isArray(input.itemCategories)
    ? input.itemCategories.filter((id) => BULK_ITEM_CATEGORIES.some((cat) => cat.id === id))
    : [];

  if (!localityName) {
    errors.push('Select or configure a locality before creating a booking tracker.');
  }
  if (itemCategories.length === 0) {
    errors.push('Select at least one bulky waste item category.');
  }
  if (!input.safetyAcknowledged) {
    errors.push('Confirm that items will not be placed on footpaths, drains, or emergency access routes.');
  }
  if (!bookingReference || !BOOKING_REF_RE.test(bookingReference)) {
    errors.push('Enter a valid municipal booking reference (3–40 letters, digits, /, _, or -).');
  }
  if (!isValidIsoDate(scheduledDate)) {
    errors.push('Enter a valid scheduled pickup date (YYYY-MM-DD).');
  } else if (scheduledDate < todayIso && !input.allowHistoricalDate) {
    errors.push('Scheduled pickup date cannot be earlier than today for a new booking.');
  }

  if (hasForbiddenBulkWastePII([localityName, bookingReference, channel, notes].join(' '))) {
    errors.push('Do not store personal phone numbers, emails, Aadhaar, PAN, or bank account numbers.');
  }

  return { ok: errors.length === 0, errors };
}

export function createBookingRecord(input, { now = new Date().toISOString(), todayIso = now.slice(0, 10) } = {}) {
  const validation = validateBookingInput(input, todayIso);
  if (!validation.ok) {
    return { ok: false, errors: validation.errors, booking: null };
  }

  const booking = {
    id: sanitizePlainText(input.id || `bw-${Date.now()}`, { max: 60, multiline: false }),
    localityId: sanitizePlainText(input.localityId || 'custom', { max: 80, multiline: false }),
    localityName: sanitizePlainText(input.localityName, { max: 160, multiline: false }),
    bookingReference: sanitizePlainText(input.bookingReference, { max: 50, multiline: false }),
    channel: sanitizePlainText(input.channel || 'Official Municipal Channel', { max: 120, multiline: false }),
    scheduledDate: input.scheduledDate.trim(),
    itemCategories: [...new Set(input.itemCategories)],
    notes: sanitizePlainText(input.notes || '', { max: 400 }),
    safetyAcknowledged: true,
    status: BOOKING_STATUSES.BOOKED,
    followUpReference: '',
    missedReason: '',
    createdAt: now,
    updatedAt: now,
    history: [
      {
        from: BOOKING_STATUSES.DRAFT,
        to: BOOKING_STATUSES.BOOKED,
        at: now,
        note: 'Booking reference recorded locally.',
      },
    ],
  };

  return { ok: true, errors: [], booking };
}

export function transitionBookingStatus(
  booking,
  nextStatus,
  {
    note = '',
    followUpReference = '',
    rescheduledDate = '',
    missedReason = '',
    now = new Date().toISOString(),
  } = {}
) {
  if (!booking || typeof booking !== 'object') {
    return { ok: false, errors: ['Booking record is required.'], booking };
  }
  const allowedNext = ALLOWED_BOOKING_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    return {
      ok: false,
      errors: [`Cannot transition booking from "${booking.status}" to "${nextStatus}".`],
      booking,
    };
  }

  const cleanNote = sanitizePlainText(note || '', { max: 350 });
  const cleanFollowUpRef = sanitizePlainText(followUpReference || '', { max: 50, multiline: false });
  const cleanMissedReason = sanitizePlainText(missedReason || '', { max: 240 });
  const errors = [];

  if (hasForbiddenBulkWastePII([cleanNote, cleanFollowUpRef, cleanMissedReason].join(' '))) {
    errors.push('Remove phone numbers, emails, Aadhaar, PAN, or bank details before saving.');
  }

  if (nextStatus === BOOKING_STATUSES.MISSED && !cleanMissedReason && !cleanNote) {
    errors.push('Describe the missed pickup observation (without personal details).');
  }

  if (nextStatus === BOOKING_STATUSES.FOLLOW_UP_FILED) {
    if (!cleanFollowUpRef || !BOOKING_REF_RE.test(cleanFollowUpRef)) {
      errors.push('Enter a missed-pickup follow-up / grievance ticket reference (3–40 safe characters).');
    }
  }

  if (nextStatus === BOOKING_STATUSES.RESCHEDULED && !isValidIsoDate(rescheduledDate)) {
    errors.push('Enter the rescheduled pickup date (YYYY-MM-DD).');
  }

  if (errors.length > 0) {
    return { ok: false, errors, booking };
  }

  const updated = {
    ...booking,
    status: nextStatus,
    scheduledDate: nextStatus === BOOKING_STATUSES.RESCHEDULED ? rescheduledDate.trim() : booking.scheduledDate,
    followUpReference: cleanFollowUpRef || booking.followUpReference || '',
    missedReason: cleanMissedReason || booking.missedReason || '',
    updatedAt: now,
    history: [
      ...(Array.isArray(booking.history) ? booking.history : []),
      {
        from: booking.status,
        to: nextStatus,
        at: now,
        note: cleanNote || cleanMissedReason || `Status updated to ${nextStatus}.`,
        ...(cleanFollowUpRef ? { followUpRef: cleanFollowUpRef } : {}),
      },
    ],
  };

  return { ok: true, errors: [], booking: updated };
}

export function buildMissedPickupFollowUpText(booking, localityGuide) {
  if (!booking) return '';
  const items = (booking.itemCategories || [])
    .map((id) => BULK_ITEM_CATEGORIES.find((c) => c.id === id)?.label || id)
    .join(', ');
  const lines = [
    'Municipal Bulk Waste Missed-Collection Follow-Up',
    `Locality: ${booking.localityName}`,
    `Authority: ${localityGuide?.authorityName || 'Municipal Solid Waste Office'}`,
    `Booking Reference: ${booking.bookingReference}`,
    `Scheduled Pickup Date: ${booking.scheduledDate}`,
    `Declared Item Categories: ${items || 'Not specified'}`,
    `Current Status: ${booking.status}`,
  ];
  if (booking.followUpReference) {
    lines.push(`Follow-Up Grievance Reference: ${booking.followUpReference}`);
  }
  if (booking.missedReason) {
    lines.push(`Observation: ${booking.missedReason}`);
  }
  if (localityGuide?.sourceUrl) {
    lines.push(`Official Reference URL: ${localityGuide.sourceUrl}`);
  }
  lines.push('Safety Note: Items remain stored off footpaths and emergency access routes pending revised pickup.');
  return lines.join('\n');
}

export function buildBulkWasteChecklist(localityGuide, checkedMap = {}) {
  const isConfirmed = Boolean(localityGuide?.isConfirmedService);
  const items = [
    {
      id: 'verify-locality-rules',
      label: isConfirmed
        ? `Verify accepted item rules and limits for ${localityGuide.localityName}`
        : 'Confirm with your municipal office whether bulk waste pickup is offered in your locality',
      mandatory: true,
      category: 'eligibility',
      checked: Boolean(checkedMap['verify-locality-rules']),
    },
    {
      id: 'confirm-published-charges',
      label: localityGuide?.chargesConfirmed
        ? `Review published fee schedule (${localityGuide.chargesSummary}) before booking`
        : 'Confirm official fee schedule directly with the municipality (fees not confirmed here)',
      mandatory: true,
      category: 'charges',
      checked: Boolean(checkedMap['confirm-published-charges']),
    },
    {
      id: 'segregate-excluded-streams',
      label: 'Separate C&D renovation debris, e-waste, and domestic hazardous waste from furniture/appliances',
      mandatory: true,
      category: 'preparation',
      checked: Boolean(checkedMap['segregate-excluded-streams']),
    },
    {
      id: 'no-footpath-obstruction',
      label: 'Safety pledge: Do NOT leave bulky items on footpaths, tactile paving, drains, or emergency access routes',
      mandatory: true,
      category: 'safety',
      checked: Boolean(checkedMap['no-footpath-obstruction']),
    },
    {
      id: 'record-booking-reference',
      label: 'Save your official municipal booking reference number and confirmed collection window',
      mandatory: true,
      category: 'booking',
      checked: Boolean(checkedMap['record-booking-reference']),
    },
    {
      id: 'missed-pickup-followup',
      label: 'If missed after the collection window, log a follow-up ticket with your booking reference',
      mandatory: false,
      category: 'followup',
      checked: Boolean(checkedMap['missed-pickup-followup']),
    },
  ];
  return items;
}

export function computeChecklistSummary(checklist = []) {
  if (!Array.isArray(checklist) || checklist.length === 0) {
    return { total: 0, completed: 0, mandatoryTotal: 0, mandatoryRemaining: 0, percent: 0 };
  }
  const total = checklist.length;
  const completed = checklist.filter((item) => item.checked).length;
  const mandatoryItems = checklist.filter((item) => item.mandatory);
  const mandatoryRemaining = mandatoryItems.filter((item) => !item.checked).length;
  return {
    total,
    completed,
    mandatoryTotal: mandatoryItems.length,
    mandatoryRemaining,
    percent: Math.round((completed / total) * 100),
  };
}

export function formatPrintableChecklistText({ localityGuide, checklist, bookings = [] }) {
  const lines = [
    'CIVIC-HELP-SETU — MUNICIPAL BULK WASTE PICKUP CHECKLIST',
    `Locality: ${localityGuide?.localityName || 'Unconfirmed Locality'}`,
    `Authority: ${localityGuide?.authorityName || 'Municipal Office (Unconfirmed)'}`,
    `Service Status: ${localityGuide?.serviceStatus === SERVICE_AVAILABILITY.AVAILABLE ? 'Verified Local Rules' : 'Unconfirmed / Unavailable — Verify Locally'}`,
    `Charges: ${localityGuide?.chargesSummary || 'Unconfirmed'}`,
    '',
    'SAFETY WARNING: NEVER leave items on footpaths, drains, or emergency access routes.',
    '',
    'CHECKLIST:',
    ...(checklist || []).map((item) => `[${item.checked ? 'x' : ' '}] ${item.label}${item.mandatory ? ' (Required)' : ''}`),
  ];

  if (bookings.length > 0) {
    lines.push('', 'BOOKING & MISSED-PICKUP TRACKER:');
    bookings.forEach((b) => {
      lines.push(
        `- Ref: ${b.bookingReference} | Date: ${b.scheduledDate} | Status: ${b.status}${b.followUpReference ? ` | Follow-Up: ${b.followUpReference}` : ''}`
      );
    });
  }

  lines.push('', `Baseline Source: ${STATUTORY_BASELINE.title} (${STATUTORY_BASELINE.sourceUrl})`);
  return lines.join('\n');
}

function getDefaultStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function saveBulkWasteState(state, storage = getDefaultStorage()) {
  if (!storage) {
    return { ok: false, error: 'Browser local storage is unavailable in this environment.' };
  }
  const payload = {
    version: 1,
    savedAt: new Date().toISOString(),
    selectedLocalityId: sanitizePlainText(state?.selectedLocalityId || '', { max: 80, multiline: false }),
    customLocalities: Array.isArray(state?.customLocalities) ? state.customLocalities.slice(0, 10) : [],
    checkedMap: state?.checkedMap && typeof state.checkedMap === 'object' ? state.checkedMap : {},
    bookings: Array.isArray(state?.bookings) ? state.bookings.slice(0, 25) : [],
  };

  if (hasForbiddenBulkWastePII(payload)) {
    return { ok: false, error: 'Save blocked: remove phone numbers, emails, Aadhaar, PAN, or bank details.' };
  }

  const ok = safeStorageWrite(BULK_WASTE_STORAGE_KEY, payload, storage);
  if (!ok) {
    return { ok: false, error: 'Could not persist checklist data due to storage guard or quota limits.' };
  }
  return { ok: true, error: null, savedAt: payload.savedAt };
}

export function loadBulkWasteState(storage = getDefaultStorage()) {
  const empty = {
    selectedLocalityId: LOCALITY_BULK_WASTE_CONFIGS[0].id,
    customLocalities: [],
    checkedMap: {},
    bookings: [],
    savedAt: null,
  };
  if (!storage) {
    return { ok: false, state: empty, error: 'Browser local storage is unavailable.' };
  }
  try {
    const raw = storage.getItem(BULK_WASTE_STORAGE_KEY);
    if (!raw) return { ok: true, state: empty, error: null };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, state: empty, error: 'Saved bulk waste data was malformed and reset.' };
    }
    return {
      ok: true,
      error: null,
      state: {
        selectedLocalityId:
          typeof parsed.selectedLocalityId === 'string' && parsed.selectedLocalityId
            ? parsed.selectedLocalityId
            : empty.selectedLocalityId,
        customLocalities: Array.isArray(parsed.customLocalities) ? parsed.customLocalities : [],
        checkedMap: parsed.checkedMap && typeof parsed.checkedMap === 'object' && !Array.isArray(parsed.checkedMap)
          ? parsed.checkedMap
          : {},
        bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
        savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : null,
      },
    };
  } catch {
    return { ok: false, state: empty, error: 'Could not read saved bulk waste checklist data.' };
  }
}

export function clearBulkWasteState(storage = getDefaultStorage()) {
  if (!storage) return { ok: false, error: 'Browser local storage is unavailable.' };
  try {
    storage.removeItem(BULK_WASTE_STORAGE_KEY);
    return { ok: true, error: null };
  } catch {
    return { ok: false, error: 'Failed to clear saved bulk waste data.' };
  }
}
