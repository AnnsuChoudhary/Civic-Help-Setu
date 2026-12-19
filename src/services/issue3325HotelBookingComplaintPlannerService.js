/**
 * issue3325HotelBookingComplaintPlannerService.js
 *
 * Issue #3325: Hotel Booking Cancellation and Undelivered-Service Consumer Complaint Planner.
 *
 * Helps travellers organize booking terms, cancellation charges, promised amenities,
 * communication dates, and supporting evidence when accommodation services are
 * cancelled, denied at check-in, or materially different from what was sold.
 *
 * Acceptance Criteria Covered:
 * 1. Record booking source, cancellation policy and communication dates locally.
 * 2. Explain seller/platform escalation and consumer complaint options.
 * 3. Provide a receipt, listing and correspondence evidence checklist.
 * 4. Keep the tool informational and avoid determining liability automatically.
 *
 * Privacy & Legal Boundaries:
 * - Local-only organization and browser storage; never uploads records remotely.
 * - Redacts sensitive PII, payment card/UPI details, secrets, and street/PIN addresses
 *   from sanitized notes and shareable exports.
 * - Strictly informational: summarizes consumer-entered facts and official routes without
 *   determining legal liability, fault, contract validity, or binding refund entitlement.
 */

import { minimizeForExternal } from '../utils/dataMinimization.js';

export const ISSUE_3325_METADATA = Object.freeze({
  issueNumber: 3325,
  title: 'Hotel Booking Cancellation and Undelivered-Service Consumer Complaint Planner',
  domain: 'consumer-protection-hospitality-travel',
  sourceVersion: '2026.12.19-cpa-2019-hotel-booking',
  lastVerified: '2026-12-19',
  localOnlyPreparation: true,
  remoteUploadEnabled: false,
  collectsSensitivePII: false,
  isInformationalOnly: true,
  determinesLiabilityAutomatically: false,
});

export const LOCAL_PLANNER_STORAGE_KEY = 'chs_issue3325_hotel_complaint_planner_v1';
export const FRESH_SOURCE_MAX_AGE_DAYS = 90;
export const STALE_SOURCE_MAX_AGE_DAYS = 180;
export const MAX_NOTE_LENGTH = 600;
export const MAX_BOOKING_REF_LENGTH = 48;
export const MAX_STORED_CASES = 25;
export const MAX_COMMUNICATIONS_PER_CASE = 40;

export const SOURCE_VERSION_INFO = Object.freeze({
  versionId: '2026.12.19-cpa-2019-hotel-booking',
  primaryStatute:
    'Consumer Protection Act, 2019 (Act 35 of 2019 — Sections 2(7), 2(11) deficiency in service, 2(47) unfair trade practice, 34 territorial jurisdiction, and 69 limitation)',
  supportingRules:
    'Consumer Protection (E-Commerce) Rules, 2020 (Grievance Officer 48-hour acknowledgement and 1-month redressal framework); Consumer Protection (Jurisdiction of the District Commission, the State Commission and the National Commission) Rules, 2021',
  issuingAuthority:
    'Department of Consumer Affairs, Ministry of Consumer Affairs, Food & Public Distribution; Ministry of Tourism, Govt. of India',
  officialReferenceUrl: 'https://consumeraffairs.gov.in',
  lastVerified: '2026-12-19',
});

export const INFORMATIONAL_NON_ADJUDICATION_NOTICE =
  'INFORMATIONAL PLANNER ONLY — NO AUTOMATIC LIABILITY DETERMINATION: This planner organizes booking terms, cancellation timelines, promised amenities, communication dates, and evidence locally for traveller preparation. It does NOT provide legal advice, does NOT evaluate contract enforceability or force majeure, and does NOT automatically determine fault, deficiency in service, or refund/compensation liability. Only the parties by settlement, an authorized Grievance Officer, or a competent Consumer Disputes Redressal Commission / court can determine liability.';

export const PRIVACY_AND_LOCAL_STORAGE_NOTICE =
  'LOCAL-ONLY & PII PROTECTION NOTICE: Records saved here stay strictly in your browser or offline export and are never transmitted to any third party or government portal automatically. Never store raw credit/debit card numbers, CVV, Aadhaar, PAN, passport numbers, or auth tokens; retain unredacted tax invoices and booking vouchers offline for direct submission to seller/OTA support, NCH (1915), or e-Jagriti.';

export const NON_SUBMISSION_NOTICE =
  'Saving or exporting a case in this planner organizes your local records only; it does NOT submit a complaint to any hotel, OTA platform, bank, National Consumer Helpline, or Consumer Commission.';

export const BOOKING_SOURCES = Object.freeze({
  DIRECT_HOTEL_WEBSITE: 'direct_hotel_website',
  DIRECT_WALKIN_OR_PHONE: 'direct_walkin_or_phone',
  OTA_AGGREGATOR: 'ota_aggregator',
  CORPORATE_OR_TRAVEL_AGENT: 'corporate_or_travel_agent',
  HOLIDAY_PACKAGE_OPERATOR: 'holiday_package_operator',
  BANK_OR_LOYALTY_PORTAL: 'bank_or_loyalty_portal',
});

export const CANCELLATION_POLICY_TYPES = Object.freeze({
  FREE_CANCELLATION_WINDOW: 'free_cancellation_window',
  PARTIAL_OR_TIERED_PENALTY: 'partial_or_tiered_penalty',
  NON_REFUNDABLE_PREPAID: 'non_refundable_prepaid',
  PAY_AT_HOTEL_NO_SHOW: 'pay_at_hotel_no_show',
  HOTEL_INITIATED_OR_FORCE_MAJEURE: 'hotel_initiated_or_force_majeure',
  UNCLEAR_OR_UNDISCLOSED_POLICY: 'unclear_or_undisclosed_policy',
});

export const DISPUTE_SCENARIOS = Object.freeze({
  DENIED_CHECK_IN_OR_OVERBOOKED: 'denied_check_in_or_overbooked',
  MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES: 'materially_different_room_or_amenities',
  CANCELLATION_CHARGE_OR_REFUND_DISPUTE: 'cancellation_charge_or_refund_dispute',
  UNDISCLOSED_CHECK_IN_SURCHARGE: 'undisclosed_check_in_surcharge',
  NON_RESPONSIVE_SELLER_OR_OTA: 'non_responsive_seller_or_ota',
});

export const COMMUNICATION_CHANNELS = Object.freeze({
  OTA_IN_APP_CHAT: 'ota_in_app_chat',
  EMAIL: 'email',
  PHONE_CALL: 'phone_call',
  FRONT_DESK_WRITTEN: 'front_desk_written',
  GRIEVANCE_OFFICER: 'grievance_officer',
  NCH_PORTAL: 'nch_portal',
  PAYMENT_ISSUER_DISPUTE: 'payment_issuer_dispute',
});

export const COMMUNICATION_COUNTERPARTIES = Object.freeze({
  HOTEL_FRONT_DESK: 'hotel_front_desk',
  HOTEL_MANAGEMENT: 'hotel_management',
  OTA_SUPPORT: 'ota_support',
  OTA_GRIEVANCE_OFFICER: 'ota_grievance_officer',
  TRAVEL_AGENT_OR_OPERATOR: 'travel_agent_or_operator',
  PAYMENT_ISSUER_BANK: 'payment_issuer_bank',
  CONSUMER_AUTHORITY: 'consumer_authority',
});

export const PROMISED_AMENITY_CATALOG = Object.freeze([
  Object.freeze({ id: 'air_conditioning', label: 'Working Air Conditioning / Heating' }),
  Object.freeze({ id: 'hot_water_private_bath', label: 'Private Bathroom & Hot Water' }),
  Object.freeze({ id: 'breakfast_or_meal_plan', label: 'Promised Breakfast / Meal Plan' }),
  Object.freeze({ id: 'wifi_connectivity', label: 'In-Room Wi-Fi' }),
  Object.freeze({ id: 'elevator_accessibility', label: 'Lift / Step-Free Accessibility' }),
  Object.freeze({ id: 'room_category_view', label: 'Specific Room Category / Bed Type / View' }),
  Object.freeze({ id: 'airport_pickup_or_parking', label: 'Airport Transfer / On-Site Parking' }),
  Object.freeze({ id: 'swimming_pool_or_spa', label: 'Swimming Pool / Fitness / Common Facility' }),
  Object.freeze({ id: 'early_checkin_late_checkout', label: 'Confirmed Early Check-In / Late Check-Out' }),
  Object.freeze({ id: 'safety_lock_hygiene', label: 'Functional Door Locks & Basic Hygiene' }),
]);

export const BOOKING_SOURCE_PROFILES = Object.freeze([
  Object.freeze({
    id: BOOKING_SOURCES.OTA_AGGREGATOR,
    label: 'Online Travel Agency (OTA) / Accommodation Aggregator',
    examples: 'Hotel marketplace / booking platform app or website',
    contractingNote:
      'Booking involves both the platform intermediary (collecting payment/commission and displaying the listing) and the accommodation property (delivering the stay).',
    keyDocumentationFocus:
      'Preserve both the OTA booking ID / payment receipt and the property check-in voucher, plus screenshots of the OTA listing and pre-checkout cancellation terms.',
  }),
  Object.freeze({
    id: BOOKING_SOURCES.DIRECT_HOTEL_WEBSITE,
    label: 'Direct Hotel / Brand Website',
    examples: 'Property own website or chain reservation portal',
    contractingNote:
      'Direct service agreement with the hotel entity or hotel chain central reservation office.',
    keyDocumentationFocus:
      'Preserve the reservation confirmation email, direct payment/tax invoice, and central reservation / brand customer care ticket numbers.',
  }),
  Object.freeze({
    id: BOOKING_SOURCES.DIRECT_WALKIN_OR_PHONE,
    label: 'Direct Phone / Email / Walk-In Reservation',
    examples: 'Booking confirmed via property email, WhatsApp, or advance transfer',
    contractingNote:
      'Direct bilateral booking where written confirmation of room category, tariff, and cancellation terms is especially important.',
    keyDocumentationFocus:
      'Export the exact written tariff quote, advance payment receipt/UTR (kept private offline), and any written cancellation promise.',
  }),
  Object.freeze({
    id: BOOKING_SOURCES.CORPORATE_OR_TRAVEL_AGENT,
    label: 'Travel Agent / Tour Operator',
    examples: 'Offline or B2C travel agent issuing hotel voucher',
    contractingNote:
      'Agent acts as booking intermediary; check whether voucher states confirmed prepaid status with the property.',
    keyDocumentationFocus:
      'Retain the agent invoice, itemized hotel voucher showing supplier confirmation number, and written agent correspondence.',
  }),
  Object.freeze({
    id: BOOKING_SOURCES.HOLIDAY_PACKAGE_OPERATOR,
    label: 'Bundled Holiday Package Operator',
    examples: 'Combined transport + hotel stay package',
    contractingNote:
      'Accommodation is bundled with flights/transfers; cancellation penalties may have package-wide slabs.',
    keyDocumentationFocus:
      'Keep the package itinerary specifying hotel star/category promise, per-component breakup (if shown), and package cancellation schedule.',
  }),
  Object.freeze({
    id: BOOKING_SOURCES.BANK_OR_LOYALTY_PORTAL,
    label: 'Bank Rewards / Credit Card Travel Portal',
    examples: 'Points/cash hotel booking via card reward marketplace',
    contractingNote:
      'Often fulfilled by a white-label OTA partner on behalf of the card/loyalty program.',
    keyDocumentationFocus:
      'Keep both the bank reward redemption statement (points + cash) and the underlying fulfillment partner booking reference.',
  }),
]);

export const OFFICIAL_CONSUMER_CHANNELS = Object.freeze([
  Object.freeze({
    id: 'nch-ingram',
    name: 'National Consumer Helpline (NCH / INGRAM)',
    authority: 'Department of Consumer Affairs, Govt. of India',
    officialUrl: 'https://consumerhelpline.gov.in',
    helpline: '1915 / 1800-11-4000',
    role: 'Pre-litigation consumer grievance registration and convergence with participating OTAs and hotel chains.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'e-jagriti',
    name: 'e-Jagriti (Unified Consumer Commission Filing & Case Portal)',
    authority: 'Department of Consumer Affairs / National Consumer Disputes Redressal Commission',
    officialUrl: 'https://e-jagriti.gov.in',
    alternateOfficialUrl: 'https://edaakhil.nic.in',
    role: 'Online filing of formal consumer complaints before District, State, or National Consumer Disputes Redressal Commissions under the Consumer Protection Act, 2019.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'doca-portal',
    name: 'Department of Consumer Affairs (Consumer Protection & E-Commerce Rules)',
    authority: 'Ministry of Consumer Affairs, Food & Public Distribution, Govt. of India',
    officialUrl: 'https://consumeraffairs.gov.in',
    role: 'Official source for the Consumer Protection Act, 2019 and Consumer Protection (E-Commerce) Rules, 2020.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'ministry-of-tourism-nidhi',
    name: 'Ministry of Tourism & NIDHI+ Accommodation Classification Portal',
    authority: 'Ministry of Tourism, Govt. of India',
    officialUrl: 'https://tourism.gov.in',
    alternateOfficialUrl: 'https://nidhi.tourism.gov.in',
    role: 'Check whether a hotel holds official star classification or NIDHI registration and access tourism hospitality grievance contacts.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
  Object.freeze({
    id: 'cpgrams',
    name: 'CPGRAMS (Centralized Public Grievance Redress and Monitoring System)',
    authority: 'Department of Administrative Reforms & Public Grievances, Govt. of India',
    officialUrl: 'https://pgportal.gov.in',
    role: 'For public-sector tourism corporation hotels (e.g., central/state tourism lodges) or unresolved Ministry-level escalations.',
    lastVerified: '2026-12-19',
    isOfficial: true,
  }),
]);

export const CONSUMER_COMMISSION_TIERS = Object.freeze([
  Object.freeze({
    tier: 'District Consumer Disputes Redressal Commission (DCDRC)',
    considerationPaidRange: 'Value of services paid as consideration up to Rs. 50,00,000 (Rs. 50 lakh)',
    legalReference: 'Section 34, Consumer Protection Act, 2019 read with 2021 Jurisdiction Rules',
    territorialNote:
      'Can generally be instituted where the opposite party operates/has a branch OR where the complainant resides or personally works for gain.',
  }),
  Object.freeze({
    tier: 'State Consumer Disputes Redressal Commission (SCDRC)',
    considerationPaidRange: 'Value of services paid as consideration above Rs. 50 lakh and up to Rs. 2 crore',
    legalReference: 'Section 47, Consumer Protection Act, 2019 read with 2021 Jurisdiction Rules',
    territorialNote: 'Also hears appeals from District Commission orders within the State.',
  }),
  Object.freeze({
    tier: 'National Consumer Disputes Redressal Commission (NCDRC)',
    considerationPaidRange: 'Value of services paid as consideration exceeding Rs. 2 crore',
    legalReference: 'Section 58, Consumer Protection Act, 2019 read with 2021 Jurisdiction Rules',
    territorialNote: 'Also hears appeals from State Commission orders.',
  }),
]);

export const EVIDENCE_CHECKLIST_ITEMS = Object.freeze([
  Object.freeze({
    id: 'receipt_booking_confirmation_voucher',
    category: 'receipt',
    title: 'Booking Confirmation & Stay Voucher',
    description:
      'Save the full PDF/email confirmation showing booking reference, guest count, check-in/check-out dates, booked room category, meal plan, and total amount.',
    mandatory: true,
    applicableScenarios: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'receipt_payment_and_gst_invoice',
    category: 'receipt',
    title: 'Itemized Payment Receipt & Tax / GST Invoice',
    description:
      'Keep bank/UPI/card transaction proof, OTA payment breakup (room tariff, platform convenience fee, taxes), and any separate invoice issued at check-in or check-out.',
    mandatory: true,
    applicableScenarios: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'receipt_cancellation_policy_snapshot',
    category: 'receipt',
    title: 'Pre-Purchase Cancellation & Refund Policy Snapshot',
    description:
      'Preserve the timestamped cancellation deadline, slab charges, and "free cancellation" or "non-refundable" wording exactly as displayed before booking.',
    mandatory: true,
    applicableScenarios: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'listing_room_and_amenities_archive',
    category: 'listing',
    title: 'Original Property Listing & Promised Amenities Archive',
    description:
      'Capture screenshots or saved webpages of the room description, photos, star rating/classification claims, meal inclusions, and promised amenities at booking time.',
    mandatory: true,
    applicableScenarios: Object.freeze([
      DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES,
      DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED,
      DISPUTE_SCENARIOS.UNDISCLOSED_CHECK_IN_SURCHARGE,
      DISPUTE_SCENARIOS.NON_RESPONSIVE_SELLER_OR_OTA,
    ]),
  }),
  Object.freeze({
    id: 'listing_on_site_discrepancy_evidence',
    category: 'listing',
    title: 'Date-Stamped On-Site Condition Photos / Video Notes',
    description:
      'Record clear date/time-stamped photos of room defects, downgraded room tags, non-functional AC/hot water, or closed facilities while avoiding other guests’ faces or PII.',
    mandatory: false,
    applicableScenarios: Object.freeze([
      DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES,
      DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED,
    ]),
  }),
  Object.freeze({
    id: 'listing_check_in_denial_and_replacement_bill',
    category: 'listing',
    title: 'Check-In Denial Confirmation & Replacement Stay Receipt',
    description:
      'If turned away or relocated, ask front desk or OTA chat for written confirmation of non-availability and keep the bill for any alternative accommodation booked.',
    mandatory: false,
    applicableScenarios: Object.freeze([
      DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED,
      DISPUTE_SCENARIOS.NON_RESPONSIVE_SELLER_OR_OTA,
    ]),
  }),
  Object.freeze({
    id: 'correspondence_seller_and_ota_trail',
    category: 'correspondence',
    title: 'Dated Hotel & Platform / OTA Support Correspondence Trail',
    description:
      'Export email chains, OTA in-app chat transcripts, ticket IDs, Grievance Officer emails, and call-log date/time notes showing when each issue was reported.',
    mandatory: true,
    applicableScenarios: Object.freeze(['all']),
  }),
  Object.freeze({
    id: 'correspondence_cancellation_or_refund_notice',
    category: 'correspondence',
    title: 'Cancellation Request Timestamp & Refund / Deduction Notice',
    description:
      'Save the cancellation request confirmation with timestamp, any deduction calculation sent by the hotel/OTA, and bank statement proof of refund received or withheld.',
    mandatory: false,
    applicableScenarios: Object.freeze([
      DISPUTE_SCENARIOS.CANCELLATION_CHARGE_OR_REFUND_DISPUTE,
      DISPUTE_SCENARIOS.UNDISCLOSED_CHECK_IN_SURCHARGE,
      DISPUTE_SCENARIOS.NON_RESPONSIVE_SELLER_OR_OTA,
    ]),
  }),
  Object.freeze({
    id: 'privacy_redaction_check',
    category: 'privacy',
    title: 'Sensitive PII & Payment Credential Redaction Check',
    description:
      'Mask full card numbers, CVV, Aadhaar/PAN, passport numbers, and full residential addresses before sharing or exporting summaries outside official filing portals.',
    mandatory: true,
    applicableScenarios: Object.freeze(['all']),
  }),
]);

const EXTRA_PII_PATTERNS = [
  // Credit/debit card-like 13 to 19 digits (with optional spaces/hyphens)
  [/\b(?:\d[ -]*?){13,19}\b/g, '[REDACTED_CARD_OR_ACCOUNT]'],
  // UPI handles
  [/\b[A-Za-z0-9._-]+@(?:ok|ybl|ibl|axl|paytm|upi|icici|sbi|hdfcbank)[A-Za-z0-9._-]*\b/gi, '[REDACTED_UPI]'],
  // Street / house / PIN patterns for public-safe exports
  [
    /\b(?:house|flat|plot|door|room|h\.?\s*no\.?|apt|apartment|street|st\.|road|rd\.|lane|marg|sector|block)\s*[:#-]?\s*[A-Za-z0-9/,-]{1,25}(?:\s+[A-Za-z0-9/,-]{1,20}){0,3}/gi,
    '[REDACTED_ADDRESS]',
  ],
  [/\b[1-9][0-9]{5}\b/g, '[REDACTED_PIN]'],
];

const ACCUSATORY_REFRAME_RULES = [
  [/\b(?:scam|scammed|scamming)\b/gi, 'disputed service or billing issue', 'scam'],
  [/\b(?:fraud|fraudulent|defrauded)\b/gi, 'alleged misrepresentation or billing discrepancy', 'fraud'],
  [/\b(?:cheated|cheating)\b/gi, 'alleged shortfall against sold terms', 'cheated'],
  [/\b(?:illegal|unlawful)\b/gi, 'contested under stated terms', 'illegal'],
  [/\b(?:guilty|liable|legally liable|100% liable)\b/gi, 'subject of disputed consumer claim', 'liable/guilty'],
  [/\b(?:breach of contract|breached contract)\b/gi, 'alleged deviation from booking terms', 'breach of contract'],
  [/\b(?:criminal|theft|stole|extortion)\b/gi, 'disputed withholding or charge', 'criminal/extortion'],
];

/**
 * Validates strict YYYY-MM-DD calendar ISO date.
 */
export function isValidIsoDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const trimmed = dateStr.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;
  const [y, m, d] = trimmed.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

/**
 * Validates an official Indian government HTTPS URL (.gov.in or .nic.in).
 */
export function isOfficialGovUrl(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'gov.in' ||
      host.endsWith('.gov.in') ||
      host === 'nic.in' ||
      host.endsWith('.nic.in')
    );
  } catch {
    return false;
  }
}

/**
 * Evaluates source verification freshness relative to referenceDate.
 */
export function evaluateSourceFreshness(lastVerified, referenceDate = new Date()) {
  if (!isValidIsoDate(lastVerified)) {
    return { status: 'stale', ageDays: null, message: 'Missing or invalid verification date.' };
  }
  const ref =
    referenceDate instanceof Date
      ? referenceDate
      : isValidIsoDate(referenceDate)
        ? new Date(`${referenceDate.trim()}T00:00:00Z`)
        : new Date();
  const refMs = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth(), ref.getUTCDate());
  const verMs = Date.parse(`${lastVerified.trim()}T00:00:00Z`);
  const ageDays = Math.floor((refMs - verMs) / 86400000);

  if (ageDays < 0) {
    return { status: 'future_dated', ageDays, message: 'Verification date is in the future.' };
  }
  if (ageDays <= FRESH_SOURCE_MAX_AGE_DAYS) {
    return { status: 'fresh', ageDays, message: `Verified within ${FRESH_SOURCE_MAX_AGE_DAYS} days.` };
  }
  if (ageDays <= STALE_SOURCE_MAX_AGE_DAYS) {
    return { status: 'aging', ageDays, message: 'Source verification is aging; confirm live portal.' };
  }
  return { status: 'stale', ageDays, message: 'Source verification exceeds 180 days; re-verify links.' };
}

/**
 * Returns formatted source version and freshness metadata.
 */
export function getSourceVersionDisplay({ referenceDate = new Date() } = {}) {
  return {
    ...SOURCE_VERSION_INFO,
    freshness: evaluateSourceFreshness(SOURCE_VERSION_INFO.lastVerified, referenceDate),
  };
}

/**
 * Detects sensitive PII or payment identifiers in free text.
 */
export function detectSensitivePII(text = '') {
  if (typeof text !== 'string' || !text.trim()) return [];
  const findings = [];
  if (/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(text)) findings.push('email address');
  if (/(?<![\d])(?:\+?91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![\d])/.test(text)) findings.push('phone number');
  if (/\b\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/.test(text)) findings.push('Aadhaar-like 12-digit number');
  if (/\b(?:\d[ -]*?){13,19}\b/.test(text)) findings.push('card/account number');
  if (/\b[A-Z]{5}[0-9]{4}[A-Z]\b/i.test(text)) findings.push('PAN');
  if (/\b[A-Za-z0-9._-]+@(?:ok|ybl|ibl|axl|paytm|upi|icici|sbi|hdfcbank)[A-Za-z0-9._-]*\b/i.test(text)) {
    findings.push('UPI handle');
  }
  if (/\b(?:Bearer\s+|(?:api[_-]?key|token|secret|password)\s*[:=])/i.test(text)) {
    findings.push('credential or token');
  }
  return findings;
}

/**
 * Sanitizes text for local storage or external sharing by stripping secrets, PII, and extra whitespace.
 */
export function sanitizePlannerText(text = '', maxLength = MAX_NOTE_LENGTH) {
  if (text === null || text === undefined) return '';
  let out = minimizeForExternal(String(text));
  for (const [pattern, replacement] of EXTRA_PII_PATTERNS) {
    out = out.replace(pattern, replacement);
  }
  out = out.replace(/\s+/g, ' ').trim();
  if (maxLength > 0 && out.length > maxLength) {
    return `${out.slice(0, maxLength - 3)}...`;
  }
  return out;
}

/**
 * Refuses automatic legal-liability framing by neutralizing conclusive/accusatory terms.
 */
export function neutralizeAccusatoryLanguage(text = '', maxLength = MAX_NOTE_LENGTH) {
  const sanitized = sanitizePlannerText(text, maxLength * 2);
  if (!sanitized) return { text: '', reframedTerms: [] };
  let out = sanitized;
  const reframedTerms = [];
  for (const [pattern, replacement, label] of ACCUSATORY_REFRAME_RULES) {
    if (pattern.test(out)) {
      reframedTerms.push(label);
      pattern.lastIndex = 0;
      out = out.replace(pattern, replacement);
    }
  }
  if (maxLength > 0 && out.length > maxLength) {
    out = `${out.slice(0, maxLength - 3)}...`;
  }
  return {
    text: out,
    reframedTerms,
  };
}

/**
 * Masks a booking / PNR / confirmation reference so shared summaries never expose full IDs.
 */
export function maskBookingReference(bookingReference = '') {
  const cleaned =
    typeof bookingReference === 'string'
      ? bookingReference.replace(/[^A-Za-z0-9_-]/g, '').trim()
      : '';
  if (!cleaned) return '[NOT_PROVIDED]';
  if (cleaned.length <= 4) return '****';
  if (cleaned.length <= 8) return `${'*'.repeat(cleaned.length - 3)}${cleaned.slice(-3)}`;
  return `${cleaned.slice(0, 3)}${'*'.repeat(cleaned.length - 7)}${cleaned.slice(-4)}`;
}

function toSafeNonNegativeNumber(val) {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return null;
  return Number(num.toFixed(2));
}

function diffDaysIso(laterIso, earlierIso) {
  if (!isValidIsoDate(laterIso) || !isValidIsoDate(earlierIso)) return null;
  const laterMs = Date.parse(`${laterIso.trim()}T00:00:00Z`);
  const earlierMs = Date.parse(`${earlierIso.trim()}T00:00:00Z`);
  return Math.round((laterMs - earlierMs) / 86400000);
}

function normalizeAmenitiesList(items) {
  if (!Array.isArray(items)) return [];
  const knownById = new Map(PROMISED_AMENITY_CATALOG.map((item) => [item.id, item.label]));
  const seen = new Set();
  const normalized = [];
  for (const raw of items) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const trimmed = raw.trim();
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push({
      id: knownById.has(trimmed) ? trimmed : key.replace(/[^a-z0-9_]+/g, '_').slice(0, 48),
      label: knownById.get(trimmed) || sanitizePlannerText(trimmed, 80),
      isCatalogItem: knownById.has(trimmed),
    });
  }
  return normalized.slice(0, 20);
}

function normalizeCommunicationEntry(entry = {}, index = 0) {
  if (!entry || typeof entry !== 'object') return null;
  const date = isValidIsoDate(entry.date) ? entry.date.trim() : null;
  if (!date) return null;

  const channel = Object.values(COMMUNICATION_CHANNELS).includes(entry.channel)
    ? entry.channel
    : COMMUNICATION_CHANNELS.EMAIL;
  const counterparty = Object.values(COMMUNICATION_COUNTERPARTIES).includes(entry.counterparty)
    ? entry.counterparty
    : COMMUNICATION_COUNTERPARTIES.OTA_SUPPORT;

  const rawSummary = typeof entry.summary === 'string' ? entry.summary : '';
  const { text: neutralSummary, reframedTerms } = neutralizeAccusatoryLanguage(rawSummary, 240);

  return {
    id:
      typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim().slice(0, 48)
        : `comm_${date.replace(/-/g, '')}_${index + 1}`,
    date,
    channel,
    counterparty,
    ticketOrCaseRefMasked: entry.ticketOrCaseRef ? maskBookingReference(entry.ticketOrCaseRef) : null,
    summary: neutralSummary || '[No summary note entered]',
    reframedTerms,
  };
}

/**
 * Normalizes and sorts dated communication entries chronologically.
 */
export function normalizeCommunicationLog(entries = []) {
  if (!Array.isArray(entries)) return { entries: [], invalidEntriesSkipped: 0 };
  const valid = [];
  let invalidEntriesSkipped = 0;

  entries.slice(0, MAX_COMMUNICATIONS_PER_CASE).forEach((entry, idx) => {
    const normalized = normalizeCommunicationEntry(entry, idx);
    if (normalized) {
      valid.push(normalized);
    } else {
      invalidEntriesSkipped += 1;
    }
  });

  valid.sort((a, b) => a.date.localeCompare(b.date));
  return { entries: valid, invalidEntriesSkipped };
}

/**
 * Organizes booking/cancellation timeline dates and arithmetic charge figures purely for
 * informational comparison. Never declares whether a cancellation fee is lawful or refundable.
 */
export function summarizeCancellationTimelineAndCharges(input = {}) {
  const cancellationPolicyType = Object.values(CANCELLATION_POLICY_TYPES).includes(
    input.cancellationPolicyType
  )
    ? input.cancellationPolicyType
    : CANCELLATION_POLICY_TYPES.UNCLEAR_OR_UNDISCLOSED_POLICY;

  const bookingDate = isValidIsoDate(input.bookingDate) ? input.bookingDate.trim() : null;
  const freeCancellationDeadline = isValidIsoDate(input.freeCancellationDeadline)
    ? input.freeCancellationDeadline.trim()
    : null;
  const cancellationRequestedDate = isValidIsoDate(input.cancellationRequestedDate)
    ? input.cancellationRequestedDate.trim()
    : null;
  const checkInDate = isValidIsoDate(input.checkInDate) ? input.checkInDate.trim() : null;
  const checkOutDate = isValidIsoDate(input.checkOutDate) ? input.checkOutDate.trim() : null;

  const daysBeforeFreeDeadline =
    freeCancellationDeadline && cancellationRequestedDate
      ? diffDaysIso(freeCancellationDeadline, cancellationRequestedDate)
      : null;
  const daysBeforeCheckIn =
    checkInDate && cancellationRequestedDate
      ? diffDaysIso(checkInDate, cancellationRequestedDate)
      : null;
  const bookedNights =
    checkInDate && checkOutDate ? Math.max(0, diffDaysIso(checkOutDate, checkInDate) ?? 0) : null;

  const totalPaidInr = toSafeNonNegativeNumber(input.totalPaidInr);
  const cancellationChargeClaimedInr = toSafeNonNegativeNumber(input.cancellationChargeClaimedInr);
  const extraCheckInSurchargeInr = toSafeNonNegativeNumber(input.extraCheckInSurchargeInr);
  const refundPromisedInr = toSafeNonNegativeNumber(input.refundPromisedInr);
  const refundReceivedInr = toSafeNonNegativeNumber(input.refundReceivedInr);

  const claimedChargePercent =
    totalPaidInr && totalPaidInr > 0 && cancellationChargeClaimedInr !== null
      ? Number(((cancellationChargeClaimedInr / totalPaidInr) * 100).toFixed(2))
      : null;

  const unrefundedPaidDifferenceInr =
    totalPaidInr !== null && refundReceivedInr !== null
      ? Number(Math.max(0, totalPaidInr - refundReceivedInr).toFixed(2))
      : null;

  const promisedVsReceivedGapInr =
    refundPromisedInr !== null && refundReceivedInr !== null
      ? Number(Math.max(0, refundPromisedInr - refundReceivedInr).toFixed(2))
      : null;

  let timelineObservation = 'Dates recorded locally for reference.';
  if (daysBeforeFreeDeadline !== null) {
    timelineObservation =
      daysBeforeFreeDeadline >= 0
        ? `User-entered cancellation request date is ${daysBeforeFreeDeadline} day(s) on or before the user-entered free-cancellation deadline (exact cut-off timezone/hour terms on the booking voucher still govern).`
        : `User-entered cancellation request date is ${Math.abs(daysBeforeFreeDeadline)} day(s) after the user-entered free-cancellation deadline.`;
  } else if (cancellationPolicyType === CANCELLATION_POLICY_TYPES.HOTEL_INITIATED_OR_FORCE_MAJEURE) {
    timelineObservation =
      'Marked as hotel-initiated cancellation or force-majeure event; preserve written cancellation notice and any replacement offer.';
  }

  return {
    cancellationPolicyType,
    policySummaryText: sanitizePlannerText(input.policySummaryText || '', 280),
    dates: {
      bookingDate,
      freeCancellationDeadline,
      cancellationRequestedDate,
      checkInDate,
      checkOutDate,
      bookedNights,
      daysBeforeFreeDeadline,
      daysBeforeCheckIn,
    },
    chargesInr: {
      totalPaidInr,
      cancellationChargeClaimedInr,
      extraCheckInSurchargeInr,
      refundPromisedInr,
      refundReceivedInr,
      claimedChargePercent,
      unrefundedPaidDifferenceInr,
      promisedVsReceivedGapInr,
    },
    timelineObservation,
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
    legalDeterminationNote:
      'Timeline and rupee figures are arithmetic summaries of user-entered data only; they do not establish whether a cancellation charge is valid or refundable.',
  };
}

/**
 * Organizes promised vs. observed accommodation details locally without adjudicating liability.
 */
export function buildBookingComparisonRecord(input = {}) {
  const bookingSource = Object.values(BOOKING_SOURCES).includes(input.bookingSource)
    ? input.bookingSource
    : BOOKING_SOURCES.OTA_AGGREGATOR;
  const disputeScenario = Object.values(DISPUTE_SCENARIOS).includes(input.disputeScenario)
    ? input.disputeScenario
    : DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES;

  const promisedAmenities = normalizeAmenitiesList(input.promisedAmenities);
  const missingOrDifferentAmenities = normalizeAmenitiesList(input.missingOrDifferentAmenities);
  const communicationResult = normalizeCommunicationLog(input.communications || []);
  const cancellationAndCharges = summarizeCancellationTimelineAndCharges(input);

  const rawNotes = typeof input.notes === 'string' ? input.notes : '';
  const { text: neutralNotes, reframedTerms } = neutralizeAccusatoryLanguage(rawNotes);

  const piiFindings = [
    ...detectSensitivePII(rawNotes),
    ...detectSensitivePII(input.platformOrSellerName || ''),
    ...detectSensitivePII(input.hotelOrPropertyName || ''),
    ...detectSensitivePII(input.policySummaryText || ''),
  ];

  const sourceProfile =
    BOOKING_SOURCE_PROFILES.find((profile) => profile.id === bookingSource) ||
    BOOKING_SOURCE_PROFILES[0];

  const communicationDates = [...new Set(communicationResult.entries.map((entry) => entry.date))];

  return {
    issueNumber: ISSUE_3325_METADATA.issueNumber,
    savedLocallyOnly: true,
    remoteUploadEnabled: false,
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
    legalLiabilityStatus: 'undetermined_informational_only',
    bookingSource,
    sourceProfile,
    disputeScenario,
    platformOrSellerName:
      sanitizePlannerText(input.platformOrSellerName || '', 120) ||
      '[FILL OFFLINE: Booking Platform / Seller Name]',
    hotelOrPropertyName:
      sanitizePlannerText(input.hotelOrPropertyName || '', 120) ||
      '[FILL OFFLINE: Hotel / Accommodation Name]',
    cityState:
      sanitizePlannerText(input.cityState || '', 80) || '[City / State only — keep street offline]',
    bookingReferenceMasked: maskBookingReference(input.bookingReference || ''),
    hasBookingReference:
      typeof input.bookingReference === 'string' &&
      input.bookingReference.replace(/[^A-Za-z0-9_-]/g, '').length >= 4,
    roomCategoryBooked: sanitizePlannerText(input.roomCategoryBooked || '', 100) || '[Not specified]',
    roomCategoryDelivered:
      sanitizePlannerText(input.roomCategoryDelivered || '', 100) || '[Not specified]',
    mealPlanBooked: sanitizePlannerText(input.mealPlanBooked || '', 80) || '[Not specified]',
    promisedAmenities,
    missingOrDifferentAmenities,
    cancellationAndCharges,
    communicationDates,
    communications: communicationResult.entries,
    invalidCommunicationEntriesSkipped: communicationResult.invalidEntriesSkipped,
    notes: neutralNotes,
    reframedAccusatoryTerms: reframedTerms,
    piiDetectedAndRedacted: [...new Set(piiFindings)],
  };
}

/**
 * Resolves the pecuniary Consumer Commission tier based on consideration paid (informational only).
 */
export function resolveConsumerCommissionTier(considerationPaidInr = null) {
  const paid = toSafeNonNegativeNumber(considerationPaidInr);
  if (paid === null) {
    return {
      considerationPaidInr: null,
      suggestedTier: CONSUMER_COMMISSION_TIERS[0],
      allTiers: CONSUMER_COMMISSION_TIERS,
      note: 'Pecuniary jurisdiction under the Consumer Protection Act, 2019 is generally assessed on the value of services paid as consideration.',
    };
  }

  let suggestedTier = CONSUMER_COMMISSION_TIERS[0];
  if (paid > 20000000) {
    suggestedTier = CONSUMER_COMMISSION_TIERS[2];
  } else if (paid > 5000000) {
    suggestedTier = CONSUMER_COMMISSION_TIERS[1];
  }

  return {
    considerationPaidInr: paid,
    suggestedTier,
    allTiers: CONSUMER_COMMISSION_TIERS,
    note: 'Informational reference only; confirm filing jurisdiction and court fees on e-Jagriti before filing.',
  };
}

/**
 * Explains seller/platform escalation stages and official consumer complaint options.
 */
export function buildHotelEscalationOptions({
  bookingSource = BOOKING_SOURCES.OTA_AGGREGATOR,
  disputeScenario = DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES,
  considerationPaidInr = null,
  isPublicSectorTourismProperty = false,
  referenceDate = new Date(),
} = {}) {
  const normalizedSource = Object.values(BOOKING_SOURCES).includes(bookingSource)
    ? bookingSource
    : BOOKING_SOURCES.OTA_AGGREGATOR;
  const normalizedScenario = Object.values(DISPUTE_SCENARIOS).includes(disputeScenario)
    ? disputeScenario
    : DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES;

  const isIntermediaryBooking = [
    BOOKING_SOURCES.OTA_AGGREGATOR,
    BOOKING_SOURCES.CORPORATE_OR_TRAVEL_AGENT,
    BOOKING_SOURCES.HOLIDAY_PACKAGE_OPERATOR,
    BOOKING_SOURCES.BANK_OR_LOYALTY_PORTAL,
  ].includes(normalizedSource);

  const stage1Action =
    normalizedScenario === DISPUTE_SCENARIOS.DENIED_CHECK_IN_OR_OVERBOOKED
      ? 'Request written confirmation of room unavailability/relocation from the front desk or Duty Manager immediately and notify booking support on the same day.'
      : normalizedScenario === DISPUTE_SCENARIOS.CANCELLATION_CHARGE_OR_REFUND_DISPUTE
        ? 'Request an itemized deduction calculation referencing the exact booking-time cancellation slab from the hotel/seller billing desk.'
        : 'Report the missing amenities, room downgrade, or extra surcharge to the property Duty Manager at check-in and request a written ticket or log entry.';

  const escalationStages = [
    {
      stage: 1,
      track: 'seller_property',
      title: 'Property / Seller Written Escalation',
      summary: stage1Action,
      whatToRecord: 'Duty Manager name/designation, date/time reported, and written resolution or refusal note.',
    },
    {
      stage: 2,
      track: isIntermediaryBooking ? 'platform_ota_grievance_officer' : 'hotel_corporate_desk',
      title: isIntermediaryBooking
        ? 'Booking Platform / OTA Support & Grievance Officer (E-Commerce Rules, 2020)'
        : 'Hotel Chain / Corporate Customer Relations Desk',
      summary: isIntermediaryBooking
        ? 'Raise an in-app/email ticket with your booking voucher and on-site photos. If frontline support closes or delays the ticket, escalate to the platform Grievance Officer; under Consumer Protection (E-Commerce) Rules, 2020, e-commerce entities publish Grievance Officer details with a 48-hour acknowledgement and 1-month redressal framework.'
        : 'Escalate beyond the local property to the hotel group or proprietor official grievance email with invoice, voucher, and dated front-desk communication.',
      whatToRecord: 'Ticket/complaint ID, submission date, and screenshot of escalation reply.',
    },
    {
      stage: 3,
      track: 'payment_channel_context',
      title: 'Issuing Bank / Card / UPI Dispute Window (Informational Context)',
      summary:
        'Where an accommodation service was cancelled within documented terms or check-in was wholly undelivered, travellers may check their card issuer or payment app dispute/chargeback timelines independently of seller escalation.',
      whatToRecord: 'Transaction UTR/ARN, merchant descriptor, and seller non-response dates (keep full card/UPI IDs offline).',
    },
    {
      stage: 4,
      track: 'nch_pre_litigation',
      title: 'National Consumer Helpline (NCH / INGRAM)',
      officialUrl: 'https://consumerhelpline.gov.in',
      helpline: '1915 / 1800-11-4000',
      summary:
        'Register a pre-litigation consumer grievance on NCH with booking ID, cancellation policy snapshot, and seller/OTA ticket reference; NCH coordinates convergence responses with major OTAs and hotel brands.',
      lastVerified: '2026-12-19',
      freshness: evaluateSourceFreshness('2026-12-19', referenceDate),
    },
    {
      stage: 5,
      track: 'consumer_commission',
      title: 'Consumer Disputes Redressal Commission via e-Jagriti / e-Daakhil',
      officialUrl: 'https://e-jagriti.gov.in',
      alternateOfficialUrl: 'https://edaakhil.nic.in',
      summary:
        'If unresolved after seller/OTA and NCH escalation, consumers may evaluate filing a formal complaint under the Consumer Protection Act, 2019 (deficiency in service / unfair trade practice; general 2-year limitation under Section 69). When booked through an OTA, keep records of both the property and the platform.',
      commissionTierReference: resolveConsumerCommissionTier(considerationPaidInr),
      lastVerified: '2026-12-19',
      freshness: evaluateSourceFreshness('2026-12-19', referenceDate),
    },
  ];

  if (isPublicSectorTourismProperty) {
    escalationStages.push({
      stage: 6,
      track: 'cpgrams_public_tourism',
      title: 'CPGRAMS (Public-Sector Tourism Corporation Properties)',
      officialUrl: 'https://pgportal.gov.in',
      summary:
        'For government or State/Central Tourism Development Corporation lodges, administrative grievances can also be routed via CPGRAMS.',
      lastVerified: '2026-12-19',
      freshness: evaluateSourceFreshness('2026-12-19', referenceDate),
    });
  }

  return {
    bookingSource: normalizedSource,
    disputeScenario: normalizedScenario,
    isIntermediaryBooking,
    intermediaryAttributionNote: isIntermediaryBooking
      ? 'When a hotel and an OTA shift responsibility to each other, keep both entities’ invoices, terms, and ticket IDs together rather than relying on only one side.'
      : 'For direct bookings, preserve the property’s written tariff, cancellation policy, and GST invoice.',
    escalationStages,
    officialConsumerChannels: OFFICIAL_CONSUMER_CHANNELS.map((channel) => ({
      ...channel,
      freshness: evaluateSourceFreshness(channel.lastVerified, referenceDate),
    })),
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
  };
}

/**
 * Builds the receipt, listing, and correspondence evidence checklist tailored to the dispute.
 */
export function buildHotelEvidenceChecklist({
  disputeScenario = DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES,
  completedIds = [],
} = {}) {
  const normalizedScenario = Object.values(DISPUTE_SCENARIOS).includes(disputeScenario)
    ? disputeScenario
    : DISPUTE_SCENARIOS.MATERIALLY_DIFFERENT_ROOM_OR_AMENITIES;
  const completedSet = new Set(Array.isArray(completedIds) ? completedIds : []);

  const items = EVIDENCE_CHECKLIST_ITEMS.map((item) => {
    const applicableNow =
      item.applicableScenarios.includes('all') ||
      item.applicableScenarios.includes(normalizedScenario);

    return {
      ...item,
      applicableNow,
      completed: completedSet.has(item.id),
    };
  });

  const activeItems = items.filter((item) => item.applicableNow);
  const mandatoryItems = activeItems.filter((item) => item.mandatory);
  const mandatoryCompleted = mandatoryItems.filter((item) => item.completed).length;

  const byCategory = {
    receipt: activeItems.filter((i) => i.category === 'receipt'),
    listing: activeItems.filter((i) => i.category === 'listing'),
    correspondence: activeItems.filter((i) => i.category === 'correspondence'),
    privacy: activeItems.filter((i) => i.category === 'privacy'),
  };

  return {
    disputeScenario: normalizedScenario,
    items,
    byCategory,
    totalApplicable: activeItems.length,
    completedApplicable: activeItems.filter((item) => item.completed).length,
    mandatoryTotal: mandatoryItems.length,
    mandatoryCompleted,
    readyForEscalationPrep: mandatoryCompleted === mandatoryItems.length,
  };
}

function resolveStorage(storage) {
  if (
    storage &&
    typeof storage.getItem === 'function' &&
    typeof storage.setItem === 'function'
  ) {
    return storage;
  }
  if (typeof window !== 'undefined') {
    try {
      if (
        window.localStorage &&
        typeof window.localStorage.getItem === 'function' &&
        typeof window.localStorage.setItem === 'function'
      ) {
        return window.localStorage;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function createEmptyPlannerState() {
  return {
    version: 1,
    issueNumber: ISSUE_3325_METADATA.issueNumber,
    localOnlyByDefault: true,
    remoteUploadEnabled: false,
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
    nonSubmissionNotice: NON_SUBMISSION_NOTICE,
    cases: [],
    updatedAt: null,
  };
}

function normalizeStoredCase(raw) {
  if (!raw || typeof raw !== 'object' || !raw.record) return null;
  const completedChecklistIds = Array.isArray(raw.completedChecklistIds)
    ? raw.completedChecklistIds.filter((id) => typeof id === 'string').slice(0, 30)
    : [];

  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 64) : `htl_${Date.now()}`,
    record: {
      ...raw.record,
      savedLocallyOnly: true,
      remoteUploadEnabled: false,
      isInformationalOnly: true,
      determinesLiabilityAutomatically: false,
      legalLiabilityStatus: 'undetermined_informational_only',
    },
    completedChecklistIds,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
  };
}

/**
 * Loads locally stored hotel booking complaint planner cases from browser localStorage (or custom storage).
 */
export function loadLocalHotelComplaintPlanner(storage = null) {
  const targetStorage = resolveStorage(storage);
  const emptyState = createEmptyPlannerState();
  if (!targetStorage) return emptyState;

  try {
    const raw = targetStorage.getItem(LOCAL_PLANNER_STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw);
    const cases = Array.isArray(parsed?.cases)
      ? parsed.cases.map(normalizeStoredCase).filter(Boolean).slice(0, MAX_STORED_CASES)
      : [];

    return {
      ...emptyState,
      cases,
      updatedAt: parsed?.updatedAt || null,
    };
  } catch {
    return emptyState;
  }
}

function persistPlannerState(cases, storage) {
  const nextState = {
    ...createEmptyPlannerState(),
    cases: cases.slice(0, MAX_STORED_CASES),
    updatedAt: new Date().toISOString(),
  };
  const targetStorage = resolveStorage(storage);
  if (targetStorage) {
    targetStorage.setItem(LOCAL_PLANNER_STORAGE_KEY, JSON.stringify(nextState));
  }
  return nextState;
}

/**
 * Records a booking source, cancellation policy, promised amenities, and communication dates locally.
 */
export function saveHotelBookingCaseLocally(input = {}, storage = null) {
  const record = buildBookingComparisonRecord(input);
  const checklist = buildHotelEvidenceChecklist({
    disputeScenario: record.disputeScenario,
    completedIds: input.checklistCompletedIds,
  });

  const current = loadLocalHotelComplaintPlanner(storage);
  const nowIso = new Date().toISOString();
  const caseId =
    typeof input.id === 'string' && input.id.trim()
      ? input.id.trim().slice(0, 64)
      : `htl_${Date.now()}_${current.cases.length + 1}`;

  const existingIdx = current.cases.findIndex((c) => c.id === caseId);
  const storedCase = {
    id: caseId,
    record,
    completedChecklistIds: checklist.items.filter((i) => i.completed).map((i) => i.id),
    createdAt: existingIdx >= 0 ? current.cases[existingIdx].createdAt : nowIso,
    updatedAt: nowIso,
  };

  const nextCases =
    existingIdx >= 0
      ? current.cases.map((c, idx) => (idx === existingIdx ? storedCase : c))
      : [storedCase, ...current.cases];

  const state = persistPlannerState(nextCases, storage);
  return {
    saved: true,
    savedLocallyOnly: true,
    submittedOfficially: false,
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
    caseEntry: storedCase,
    totalCasesStored: state.cases.length,
    nonSubmissionNotice: NON_SUBMISSION_NOTICE,
  };
}

/**
 * Appends a dated communication entry to an existing locally stored case.
 */
export function appendCommunicationEntry(caseId, entry = {}, storage = null) {
  const current = loadLocalHotelComplaintPlanner(storage);
  const idx = current.cases.findIndex((c) => c.id === caseId);
  if (idx < 0) {
    return { updated: false, reason: 'case_not_found', caseEntry: null };
  }

  const normalized = normalizeCommunicationEntry(
    entry,
    current.cases[idx].record.communications.length
  );
  if (!normalized) {
    return { updated: false, reason: 'invalid_communication_date', caseEntry: current.cases[idx] };
  }

  const updatedCommunications = [...current.cases[idx].record.communications, normalized]
    .slice(0, MAX_COMMUNICATIONS_PER_CASE)
    .sort((a, b) => a.date.localeCompare(b.date));

  const updatedCase = {
    ...current.cases[idx],
    record: {
      ...current.cases[idx].record,
      communications: updatedCommunications,
      communicationDates: [...new Set(updatedCommunications.map((c) => c.date))],
    },
    updatedAt: new Date().toISOString(),
  };

  const nextCases = current.cases.map((c, i) => (i === idx ? updatedCase : c));
  persistPlannerState(nextCases, storage);

  return {
    updated: true,
    savedLocallyOnly: true,
    caseEntry: updatedCase,
  };
}

/**
 * Updates evidence checklist completion IDs for a locally saved case.
 */
export function updateCaseChecklistProgress(caseId, completedIds = [], storage = null) {
  const current = loadLocalHotelComplaintPlanner(storage);
  const idx = current.cases.findIndex((c) => c.id === caseId);
  if (idx < 0) {
    return { updated: false, reason: 'case_not_found', checklist: null };
  }

  const checklist = buildHotelEvidenceChecklist({
    disputeScenario: current.cases[idx].record.disputeScenario,
    completedIds,
  });

  const updatedCase = {
    ...current.cases[idx],
    completedChecklistIds: checklist.items.filter((i) => i.completed).map((i) => i.id),
    updatedAt: new Date().toISOString(),
  };

  const nextCases = current.cases.map((c, i) => (i === idx ? updatedCase : c));
  persistPlannerState(nextCases, storage);

  return {
    updated: true,
    caseEntry: updatedCase,
    checklist,
  };
}

/**
 * Removes a single case from local planner storage.
 */
export function removeLocalHotelCase(caseId, storage = null) {
  const current = loadLocalHotelComplaintPlanner(storage);
  const nextCases = current.cases.filter((c) => c.id !== caseId);
  const removed = nextCases.length !== current.cases.length;
  if (removed) {
    persistPlannerState(nextCases, storage);
  }
  return { removed, remainingCount: nextCases.length };
}

/**
 * Clears all locally saved hotel booking complaint planner records.
 */
export function clearLocalHotelComplaintPlanner(storage = null) {
  const targetStorage = resolveStorage(storage);
  if (targetStorage && typeof targetStorage.removeItem === 'function') {
    targetStorage.removeItem(LOCAL_PLANNER_STORAGE_KEY);
  } else if (targetStorage) {
    persistPlannerState([], targetStorage);
  }
  return createEmptyPlannerState();
}

/**
 * Generates an informational, privacy-minimized hotel booking complaint preparation plan.
 * Strictly avoids determining liability or refund entitlement automatically.
 */
export function generateHotelComplaintPlan(input = {}) {
  const referenceDate = input.referenceDate || new Date();
  const sourceVersion = getSourceVersionDisplay({ referenceDate });
  const bookingRecord = buildBookingComparisonRecord(input);
  const evidenceChecklist = buildHotelEvidenceChecklist({
    disputeScenario: bookingRecord.disputeScenario,
    completedIds: input.checklistCompletedIds,
  });
  const escalationOptions = buildHotelEscalationOptions({
    bookingSource: bookingRecord.bookingSource,
    disputeScenario: bookingRecord.disputeScenario,
    considerationPaidInr: bookingRecord.cancellationAndCharges.chargesInr.totalPaidInr,
    isPublicSectorTourismProperty: Boolean(input.isPublicSectorTourismProperty),
    referenceDate,
  });

  const plan = {
    planVersion: '1.0.0',
    issueNumber: ISSUE_3325_METADATA.issueNumber,
    localOnlyPreparation: true,
    remoteUploadEnabled: false,
    isInformationalOnly: true,
    determinesLiabilityAutomatically: false,
    legalLiabilityStatus: 'undetermined_informational_only',
    adjudicationAuthority:
      'Only a competent Consumer Disputes Redressal Commission, court, or mutually agreed settlement can determine legal liability or binding refund entitlement.',
    sourceVersion,
    notices: {
      informationalNonAdjudication: INFORMATIONAL_NON_ADJUDICATION_NOTICE,
      privacyAndLocalStorage: PRIVACY_AND_LOCAL_STORAGE_NOTICE,
      nonSubmission: NON_SUBMISSION_NOTICE,
    },
    bookingRecord,
    evidenceChecklist,
    escalationOptions,
    travellerOfflinePlaceholders: {
      guestFullName: '[FILL OFFLINE]',
      contactPhoneOrEmail: '[FILL OFFLINE]',
      unmaskedBookingId: '[FILL OFFLINE]',
      paymentTransactionRef: '[FILL OFFLINE]',
    },
  };

  return {
    status: 'ready_for_informational_preparation',
    plan,
  };
}

/**
 * Exports a generated hotel booking complaint plan as plain text for offline use.
 */
export function exportHotelComplaintPlanText(result = {}) {
  const plan = result?.plan || result;
  if (!plan || !plan.bookingRecord) {
    return 'HOTEL BOOKING COMPLAINT PLAN NOT GENERATED — missing plan payload.';
  }

  const r = plan.bookingRecord;
  const c = r.cancellationAndCharges;
  const sv = plan.sourceVersion;

  const lines = [
    'HOTEL BOOKING CANCELLATION & UNDELIVERED-SERVICE COMPLAINT PLANNER (LOCAL ONLY)',
    '=================================================================================',
    `Source Version: ${sv.versionId} | Verified: ${sv.lastVerified}`,
    `Informational Notice: ${plan.notices.informationalNonAdjudication}`,
    `Privacy Notice: ${plan.notices.privacyAndLocalStorage}`,
    `Liability Status: ${plan.legalLiabilityStatus} (Determines Liability Automatically: No)`,
    '',
    '1. BOOKING SOURCE, PROPERTY & STAY SUMMARY',
    `- Booking Source: ${r.sourceProfile.label} (${r.bookingSource})`,
    `- Platform / Seller: ${r.platformOrSellerName}`,
    `- Property: ${r.hotelOrPropertyName} | Location: ${r.cityState}`,
    `- Booking Reference (Masked): ${r.bookingReferenceMasked}`,
    `- Dispute Scenario: ${r.disputeScenario}`,
    `- Room Booked vs Delivered: ${r.roomCategoryBooked} -> ${r.roomCategoryDelivered}`,
    `- Meal Plan Booked: ${r.mealPlanBooked}`,
    '',
    '2. CANCELLATION POLICY, TIMELINE & CHARGES (USER-ENTERED ARITHMETIC SUMMARY)',
    `- Policy Type: ${c.cancellationPolicyType}`,
    `- Booked Date: ${c.dates.bookingDate || '[Not provided]'} | Check-In: ${c.dates.checkInDate || '[Not provided]'} | Check-Out: ${c.dates.checkOutDate || '[Not provided]'}`,
    `- Free Cancellation Deadline: ${c.dates.freeCancellationDeadline || '[Not provided]'} | Cancellation Requested: ${c.dates.cancellationRequestedDate || '[Not provided]'}`,
    `- Total Paid: ${c.chargesInr.totalPaidInr !== null ? `Rs. ${c.chargesInr.totalPaidInr}` : '[Not provided]'} | Claimed Cancellation Charge: ${c.chargesInr.cancellationChargeClaimedInr !== null ? `Rs. ${c.chargesInr.cancellationChargeClaimedInr}` : '[Not provided]'}`,
    `- Refund Promised: ${c.chargesInr.refundPromisedInr !== null ? `Rs. ${c.chargesInr.refundPromisedInr}` : '[Not provided]'} | Refund Received: ${c.chargesInr.refundReceivedInr !== null ? `Rs. ${c.chargesInr.refundReceivedInr}` : '[Not provided]'}`,
    `- Timeline Note: ${c.timelineObservation}`,
    '',
    '3. PROMISED AMENITIES & COMMUNICATION DATES',
    `- Promised Amenities Recorded: ${r.promisedAmenities.length ? r.promisedAmenities.map((a) => a.label).join(', ') : '[None listed]'}`,
    `- Missing / Different Amenities Observed: ${r.missingOrDifferentAmenities.length ? r.missingOrDifferentAmenities.map((a) => a.label).join(', ') : '[None listed]'}`,
    `- Communication Dates (${r.communicationDates.length}): ${r.communicationDates.length ? r.communicationDates.join(', ') : '[None recorded]'}`,
    '',
    '4. RECEIPT, LISTING & CORRESPONDENCE EVIDENCE CHECKLIST',
    `- Mandatory Ready: ${plan.evidenceChecklist.mandatoryCompleted}/${plan.evidenceChecklist.mandatoryTotal}`,
    `- Total Applicable Completed: ${plan.evidenceChecklist.completedApplicable}/${plan.evidenceChecklist.totalApplicable}`,
    '',
    '5. SELLER / PLATFORM ESCALATION & OFFICIAL CONSUMER OPTIONS',
    ...plan.escalationOptions.escalationStages.map(
      (s) =>
        `- Stage ${s.stage}: ${s.title}${s.officialUrl ? ` (${s.officialUrl})` : ''}${s.helpline ? ` | Helpline: ${s.helpline}` : ''}`
    ),
  ];

  if (r.notes) {
    lines.push('', `Notes (Sanitized & Neutralized): ${r.notes}`);
  }

  return lines.join('\n');
}

/**
 * Returns an overview of Issue #3325 capabilities, boundaries, source version, and official channels.
 */
export function getHotelComplaintPlannerOverview({ referenceDate = new Date() } = {}) {
  return {
    metadata: ISSUE_3325_METADATA,
    sourceVersion: getSourceVersionDisplay({ referenceDate }),
    notices: {
      informationalNonAdjudication: INFORMATIONAL_NON_ADJUDICATION_NOTICE,
      privacyAndLocalStorage: PRIVACY_AND_LOCAL_STORAGE_NOTICE,
      nonSubmission: NON_SUBMISSION_NOTICE,
    },
    bookingSourcesCount: BOOKING_SOURCE_PROFILES.length,
    cancellationPolicyTypesCount: Object.keys(CANCELLATION_POLICY_TYPES).length,
    disputeScenariosCount: Object.keys(DISPUTE_SCENARIOS).length,
    checklistItemCount: EVIDENCE_CHECKLIST_ITEMS.length,
    promisedAmenityCatalogCount: PROMISED_AMENITY_CATALOG.length,
    consumerCommissionTiers: CONSUMER_COMMISSION_TIERS,
    officialConsumerChannels: OFFICIAL_CONSUMER_CHANNELS.map((ch) => ({
      ...ch,
      freshness: evaluateSourceFreshness(ch.lastVerified, referenceDate),
    })),
  };
}
