/**
 * @file busPassNavigatorFixtures.js
 * @description Synthetic, non-PII fixtures covering valid eligibility/renewal/dispute intakes,
 * PII-blocked inputs, accusatory inputs, stale/conflicting/incomplete/awaiting-verification
 * sources, invalid/corrupt uploads, and legacy v0 storage migration payloads (#4348).
 */

import { BINDING_NATURE, SOURCE_REVIEW_STATES } from '../busPassNavigatorData.js';

export const VALID_STUDENT_REJECTION_INTAKE = Object.freeze({
  passCategory: 'student',
  operatorId: 'karnataka_bmtc',
  jurisdiction: 'Karnataka',
  cityOrDepot: 'Bengaluru — Shantinagar TTMC Depot',
  journeyStage: 'rejection_review',
  renewalStatus: 'rejected',
  rejectionReasonCode: 'institution_attestation_missing',
  maskedPassRef: 'PASS-XXXX-4821',
  applicationDate: '2026-12-01',
  passExpiryDate: '2026-12-31',
  disputeDate: '2026-12-12',
  ageYears: '19',
  disabilityPercent: '',
  observationNotes:
    'Seva Sindhu student bus pass application was returned with institution verification pending note despite college seal.',
});

export const VALID_DISABILITY_DISPUTE_INTAKE = Object.freeze({
  passCategory: 'disability',
  operatorId: 'uttar_pradesh_upsrtc',
  jurisdiction: 'Uttar Pradesh',
  cityOrDepot: 'Lucknow — Alambagh Depot',
  journeyStage: 'concession_dispute',
  renewalStatus: 'active',
  rejectionReasonCode: 'conductor_refusal_or_overcharge',
  maskedPassRef: 'UDID-XXXX-9104',
  applicationDate: '2026-06-15',
  passExpiryDate: '2027-06-14',
  disputeDate: '2026-12-19',
  ageYears: '34',
  disabilityPercent: '60',
  observationNotes:
    'ETIM device could not read UDID QR code on ordinary stage-carriage route and full ticket fare was collected without written remark.',
});

export const PII_INTAKE = Object.freeze({
  ...VALID_STUDENT_REJECTION_INTAKE,
  maskedPassRef: '9876543210',
  observationNotes: 'My Aadhaar 1234 5678 9012 and email student.test@example.in were entered on form.',
});

export const ACCUSATORY_INTAKE = Object.freeze({
  ...VALID_DISABILITY_DISPUTE_INTAKE,
  observationNotes: 'Conductor is a corrupt fraud who cheated me and stole my fare.',
});

export const STALE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-stale-bus-circular',
  sourceName: 'State Senior Citizen Bus Tariff Circular (2025)',
  authority: 'State Transport Undertaking',
  authorityLevel: 'state',
  jurisdiction: 'Uttar Pradesh',
  operatorCode: 'UPSRTC',
  passCategory: 'senior_citizen',
  disputeTopic: 'renewal_tracking',
  url: 'https://upsrtc.up.gov.in/senior-circular-2025',
  issueDate: '2025-11-10',
  lastCheckedAt: '2026-02-01T10:00:00.000Z',
  reviewIntervalDays: 60,
  bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
  reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
  authoritativeExcerpt: 'Senior citizen pass verification requires annual depot renewal.',
  plainExplanation: 'Legacy senior tariff circular.',
  missingFields: [],
  conflictsWith: [],
  conflictNote: '',
});

export const CONFLICTING_SOURCES_FIXTURE = Object.freeze([
  {
    id: 'src-fixture-conflict-1',
    sourceName: 'Portal Notice: 3-Day Renewal Window',
    authority: 'SRTC Pass Portal',
    authorityLevel: 'state',
    jurisdiction: 'Gujarat',
    operatorCode: 'GSRTC',
    passCategory: 'student',
    disputeTopic: 'renewal_tracking',
    url: 'https://pass.gsrtc.in/window-a',
    issueDate: '2026-10-01',
    lastCheckedAt: '2026-12-15T10:00:00.000Z',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeExcerpt: 'Online renewal opens 3 days before expiry.',
    plainExplanation: 'Portal notice says 3 days.',
    missingFields: [],
    conflictsWith: ['src-fixture-conflict-2'],
    conflictNote: 'Differs from depot 7-day circular.',
  },
  {
    id: 'src-fixture-conflict-2',
    sourceName: 'Depot Notice: 7-Day Renewal Window',
    authority: 'SRTC Depot Wing',
    authorityLevel: 'institutional',
    jurisdiction: 'Gujarat',
    operatorCode: 'GSRTC',
    passCategory: 'student',
    disputeTopic: 'renewal_tracking',
    url: 'https://www.gsrtc.in/window-b',
    issueDate: '2026-11-10',
    lastCheckedAt: '2026-12-15T10:00:00.000Z',
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    reviewStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
    authoritativeExcerpt: 'Depot pass counters accept renewals 7 days before expiry.',
    plainExplanation: 'Depot circular says 7 days.',
    missingFields: [],
    conflictsWith: ['src-fixture-conflict-1'],
    conflictNote: 'Differs from 3-day portal notice.',
  },
]);

export const INCOMPLETE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-incomplete',
  sourceName: 'Draft AC Upgrade & Duplicate Pass Fee Circular',
  authority: 'Regional Transport Undertaking',
  authorityLevel: 'state',
  jurisdiction: 'Telangana',
  operatorCode: 'TGSRTC',
  passCategory: 'special_commuter',
  disputeTopic: 'rejection_review',
  url: 'https://tgsrtcpass.cgg.gov.in/draft-fee',
  issueDate: '2026-11-15',
  lastCheckedAt: '2026-12-16T10:00:00.000Z',
  reviewIntervalDays: 60,
  bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
  reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  authoritativeExcerpt: 'Duplicate smart card replacement requires counter verification.',
  plainExplanation: 'Exact replacement fee and SLA dates are missing.',
  missingFields: ['duplicate_card_fee_inr', 'counter_sla_days'],
  conflictsWith: [],
  conflictNote: '',
});

export const DISGUISED_EXECUTABLE_BYTES = Uint8Array.from([
  0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00,
]);

export const ENCRYPTED_PDF_BYTES = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj\n<< /Encrypt 2 0 R >>\nendobj\n%%EOF\n'
);

export const ACTIVE_JS_PDF_BYTES = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj\n<< /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >>\nendobj\n%%EOF\n'
);

function buildValidPngWithTextChunk() {
  const sig = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const makeChunk = (type, data) => {
    const typeBytes = new TextEncoder().encode(type);
    const len = data.length;
    const out = new Uint8Array(12 + len);
    out[0] = (len >>> 24) & 0xff;
    out[1] = (len >>> 16) & 0xff;
    out[2] = (len >>> 8) & 0xff;
    out[3] = len & 0xff;
    out.set(typeBytes, 4);
    out.set(data, 8);
    // Compute CRC32 over type + data
    let c = 0xffffffff;
    for (let i = 4; i < 8 + len; i += 1) {
      c ^= out[i];
      for (let k = 0; k < 8; k += 1) {
        c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      }
    }
    const crc = (c ^ 0xffffffff) >>> 0;
    out[8 + len] = (crc >>> 24) & 0xff;
    out[9 + len] = (crc >>> 16) & 0xff;
    out[10 + len] = (crc >>> 8) & 0xff;
    out[11 + len] = crc & 0xff;
    return out;
  };
  const ihdr = Uint8Array.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
  const textData = new TextEncoder().encode('Comment\0BusPassReceiptTestMetadata');
  const idat = Uint8Array.from([0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01]);
  const chunks = [
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('tEXt', textData),
    makeChunk('IDAT', idat),
    makeChunk('IEND', new Uint8Array(0)),
  ];
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const full = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    full.set(c, off);
    off += c.length;
  }
  return full;
}

export const PNG_WITH_TEXT_CHUNK_BYTES = buildValidPngWithTextChunk();

export const LEGACY_V0_STORAGE_PAYLOAD = Object.freeze({
  consentGranted: true,
  intake: {
    passCategory: 'student',
    operatorId: 'delhi_dtc',
    jurisdiction: 'Delhi',
    observationNotes: 'Legacy draft saved before schema v1',
  },
  checkedIds: ['chk_operator_and_scope'],
});
