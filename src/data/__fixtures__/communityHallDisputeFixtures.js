/**
 * @file communityHallDisputeFixtures.js
 * @description Synthetic fixtures covering valid cases, stale sources, conflicting
 * records, incomplete circulars (missing fields), invalid/disguised uploads,
 * PII-rejected payloads, and accusatory user submissions for #4347 tests.
 */

import { BINDING_NATURE, SOURCE_REVIEW_STATES } from '../communityHallDisputeData.js';

export const VALID_CANCELLATION_DISPUTE_INTAKE = Object.freeze({
  facilityCategory: 'barat_ghar_community_hall',
  eventPurpose: 'social_wedding_family',
  authorityProfileId: 'delhi_mcd_barat_ghar',
  jurisdiction: 'Delhi',
  localBodyOrHall: 'MCD Community Hall, Ward 42 (Synthetic Fixture)',
  disputeType: 'cancellation_refund_dispute',
  journeyState: 'cancellation_submitted',
  maskedReceiptRef: 'MCD-CH-XXXX-4821',
  bookingDate: '2026-10-01',
  eventDate: '2026-12-20',
  cancellationDate: '2026-11-10',
  inspectionDate: '',
  quotedTariffInr: 15000,
  paidAmountInr: 20000,
  depositPaidInr: 10000,
  depositRefundedInr: 0,
  refundReceivedInr: 0,
  hasOfficialReceipt: true,
  hasJointInspectionSlip: false,
  observationNotes:
    'Cancelled 40 days before event date with portal acknowledgement; counter quoted extra unprinted surcharge and has not released refundable portion.',
});

export const VALID_DEPOSIT_OVERDUE_INTAKE = Object.freeze({
  facilityCategory: 'town_hall_auditorium',
  eventPurpose: 'cultural_educational',
  authorityProfileId: 'karnataka_bbmp_samudaya',
  jurisdiction: 'Karnataka',
  localBodyOrHall: 'BBMP Samudaya Bhavan, Zone East (Synthetic Fixture)',
  disputeType: 'deposit_refund_delay_or_deduction',
  journeyState: 'deposit_awaiting_inspection',
  maskedReceiptRef: 'BBMP-DEP-XXXX-9032',
  bookingDate: '2026-09-15',
  eventDate: '2026-11-10',
  cancellationDate: '',
  inspectionDate: '2026-11-11',
  quotedTariffInr: 25000,
  paidAmountInr: 25000,
  depositPaidInr: 20000,
  depositRefundedInr: 5000,
  refundReceivedInr: 0,
  hasOfficialReceipt: true,
  hasJointInspectionSlip: true,
  observationNotes:
    'Joint exit inspection slip recorded no premise damage, yet 15000 of security deposit remains withheld after 42 days.',
});

export const STALE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-stale-hall',
  sourceName: 'Synthetic Municipal Hall Old Circular (Stale Fixture)',
  authority: 'Synthetic Nagar Nigam Estate Wing',
  authorityLevel: 'municipal',
  jurisdiction: 'Maharashtra',
  localBody: 'Synthetic Municipal Corporation',
  url: 'https://www.india.gov.in/stale-hall-fixture',
  issueDate: '2025-02-15',
  lastCheckedAt: '2026-04-01',
  reviewIntervalDays: 90,
  volatilityTier: 'medium',
  bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
  reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
  uncertaintyNote: 'Overdue for quarterly verification.',
  conflictNote: '',
  conflictsWith: '',
  missingFields: [],
  authoritativeExcerpt: 'Synthetic stale municipal hall circular excerpt kept in English.',
  plainExplanation: 'Old circular exceeding 90-day review interval.',
  authorityMappings: ['auth-municipal-estate-revenue'],
});

export const CONFLICTING_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-conflict-hall',
  sourceName: 'Synthetic Zonal Counter Notice Conflicting With HQ Order',
  authority: 'Synthetic Zonal Office',
  authorityLevel: 'municipal',
  jurisdiction: 'Tamil Nadu',
  localBody: 'Synthetic Corporation Zone 5',
  url: 'https://chennaicorporation.gov.in/fixture-conflict',
  issueDate: '2026-07-10',
  lastCheckedAt: '2026-12-10',
  reviewIntervalDays: 60,
  volatilityTier: 'medium',
  bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
  reviewStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
  uncertaintyNote: 'Discrepancy reported against HQ circular.',
  conflictNote: 'Counter notice states 10-day cutoff while HQ order states 15-day cutoff.',
  conflictsWith: 'src-tamilnadu-gcc-conflict',
  missingFields: ['signed_commissioner_circular_number'],
  authoritativeExcerpt: 'Zonal notice states 10 days cancellation cutoff.',
  plainExplanation: 'Conflicting rule awaiting correction.',
  authorityMappings: ['auth-municipal-estate-revenue'],
});

export const INCOMPLETE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-incomplete-hall',
  sourceName: 'Synthetic Ward Hall Fee Flyer Missing Deposit & Cancellation Rules',
  authority: 'Synthetic Town Panchayat',
  authorityLevel: 'municipal',
  jurisdiction: 'Uttar Pradesh',
  localBody: 'Synthetic Town Panchayat',
  url: 'https://e-nagarsewaup.gov.in/fixture-incomplete',
  issueDate: '2026-11-01',
  lastCheckedAt: '2026-12-15',
  reviewIntervalDays: 30,
  volatilityTier: 'high',
  bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
  reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  uncertaintyNote: 'Missing security deposit SLA and cancellation percentage slabs.',
  conflictNote: '',
  conflictsWith: '',
  missingFields: ['deposit_refund_timeline_days', 'cancellation_slab_percentages', 'gst_rule'],
  authoritativeExcerpt: 'Daily hall rent only is listed; cancellation and deposit refund timelines are omitted.',
  plainExplanation: 'Incomplete record; missing terms are marked unavailable.',
  authorityMappings: ['auth-municipal-estate-revenue'],
});

export const PII_INFECTED_PAYLOAD = Object.freeze({
  ...VALID_CANCELLATION_DISPUTE_INTAKE,
  observationNotes: 'My Aadhaar is 1234 5678 9012, phone 9876543210, email user@example.in, IFSC SBIN0001234.',
});

export const ACCUSATORY_SUBMISSION_FIXTURE = Object.freeze({
  sourceId: 'src-delhi-mcd-hall-circular',
  reportedIssue: 'Caretaker is a corrupt fraud demanding a bribe and trying to steal our deposit!',
  proposedCorrection: 'Confirm official no-cash receipt requirement.',
  referenceUrl: 'https://mcdonline.nic.in/community-hall-booking',
});

export const DISGUISED_EXECUTABLE_BYTES = new Uint8Array([
  0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00,
]);

export const OVERSIZED_FAKE_BYTES = new Uint8Array(26 * 1024 * 1024);

/**
 * Minimal valid 1x1 PNG containing a tEXt metadata chunk so tests can verify
 * client-side metadata removal.
 */
function buildPngWithTextChunk() {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const makeChunk = (type, data) => {
    const len = data.length;
    const typeBytes = [...type].map((c) => c.charCodeAt(0));
    const body = [...typeBytes, ...data];
    let crc = 0xffffffff;
    for (const b of body) {
      crc ^= b;
      for (let k = 0; k < 8; k += 1) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    return [
      (len >>> 24) & 0xff,
      (len >>> 16) & 0xff,
      (len >>> 8) & 0xff,
      len & 0xff,
      ...body,
      (crc >>> 24) & 0xff,
      (crc >>> 16) & 0xff,
      (crc >>> 8) & 0xff,
      crc & 0xff,
    ];
  };
  const ihdr = makeChunk('IHDR', [
    0x00, 0x00, 0x00, 0x01,
    0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00,
  ]);
  const textChunk = makeChunk(
    'tEXt',
    [...'Comment\u0000Captured-at-Ward-Hall-GPS-28.61'].map((c) => c.charCodeAt(0))
  );
  const idat = makeChunk('IDAT', [0x78, 0x9c, 0x63, 0x60, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01]);
  const iend = makeChunk('IEND', []);
  return new Uint8Array([...sig, ...ihdr, ...textChunk, ...idat, ...iend]);
}

export const PNG_WITH_TEXT_CHUNK_BYTES = buildPngWithTextChunk();
