/**
 * @file weighbridgeCalibrationFixtures.js
 * @description Test fixtures for Public Weighbridge Calibration & Market Measurement Complaint Guide (#4349),
 * explicitly covering valid weighment slips, stale sources, conflicting rules, incomplete data,
 * PII violations, accusatory text, and invalid/unsafe upload byte sequences.
 */

import {
  BINDING_NATURE,
  SOURCE_REVIEW_STATES,
  SOURCE_SCHEMA_VERSION,
} from '../weighbridgeCalibrationData.js';

export const VALID_WEIGHBRIDGE_INTAKE = Object.freeze({
  settingType: 'public_weighbridge',
  jurisdiction: 'Maharashtra',
  districtOrMarket: 'Pune Market Yard Road (Gate 2 Public Weighbridge)',
  maskedSlipRef: 'WB-XXXX-4092',
  weighmentDate: '2026-12-20',
  verificationMarkStatus: 'expired_or_past_due',
  certificateNumberMasked: 'CERT-MH-2025-XXXX',
  certificateNextDueDate: '2026-09-30',
  grossWeightKg: 14820,
  tareWeightKg: 5200,
  netWeightKg: 9620,
  secondaryComparisonNetKg: 9410,
  observationNotes:
    'Printed weighbridge slip recorded gross 14820 kg and tare 5200 kg. Posted Verification Certificate next-due date appeared as 2026-09-30 from the customer viewing window.',
  checkedChecklistIds: [
    'chk-slip-fields',
    'chk-certificate-dates',
    'chk-no-confrontation-tamper',
    'chk-mask-pii-before-save',
  ],
});

export const INCOMPLETE_SLIP_INTAKE = Object.freeze({
  settingType: 'market_retail_scale',
  jurisdiction: 'Delhi',
  districtOrMarket: '',
  maskedSlipRef: '',
  weighmentDate: '2029-01-15', // invalid future date
  verificationMarkStatus: 'not_visible_from_public_area',
  grossWeightKg: 2.0,
  tareWeightKg: 2.5, // invalid: tare > gross
  netWeightKg: 2.0,
  observationNotes: 'Short',
});

export const STALE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-stale-state-fee',
  schemaVersion: SOURCE_SCHEMA_VERSION,
  sourceName: 'State Legal Metrology Weighbridge Fee Notification (Stale Fixture)',
  authority: 'Department of Legal Metrology, Government of Karnataka',
  authorityLevel: 'state',
  jurisdiction: 'Karnataka',
  settingScope: ['public_weighbridge'],
  url: 'https://legalmetrology.karnataka.gov.in',
  issueDate: '2023-02-01',
  lastCheckedAt: '2026-05-01T10:00:00Z', // > 90 days before 2026-12-23
  reviewIntervalDays: 90,
  bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
  reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
  authoritativeExcerpt: 'State verification and re-verification fee schedules require periodic confirmation.',
  plainLanguageSummary: 'Old fee note that has not been re-checked within 90 days.',
  uncertainty: 'Not checked since May 2026.',
  conflicts: [],
  missingFields: [],
});

export const CONFLICTING_AND_INCOMPLETE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-conflict-incomplete',
  schemaVersion: SOURCE_SCHEMA_VERSION,
  sourceName: 'GATC vs. State Inspector Weighbridge Jurisdiction Note (Conflict Fixture)',
  authority: 'GATC / State Enforcement Office',
  authorityLevel: 'institutional',
  jurisdiction: 'Maharashtra',
  settingScope: ['public_weighbridge'],
  url: 'https://consumeraffairs.gov.in',
  issueDate: '2025-11-12',
  lastCheckedAt: '2026-12-10T10:00:00Z',
  reviewIntervalDays: 60,
  bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
  reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  authoritativeExcerpt: 'Awaiting reviewer reconciliation between GATC rule update and state district office bulletin.',
  plainLanguageSummary: 'Conflicting unverified note awaiting human verification.',
  uncertainty: 'Awaiting verification.',
  conflicts: [
    'Central GATC list includes Class III weighbridges while local district circular still instructs routing through District LMO.',
  ],
  missingFields: ['District Assistant Controller helpline', 'Applicable re-test deposit fee'],
});

export const INVALID_SOURCE_PAYLOAD_FIXTURE = Object.freeze({
  sourceName: 'Bad',
  authority: '',
  authorityLevel: 'unknown_tier',
  jurisdiction: 'Maharashtra',
  url: `java${'script'}:alert(1)`,
  issueDate: '2026-12-20',
  lastCheckedAt: '2026-11-01T10:00:00Z', // before issueDate!
  reviewIntervalDays: 10,
});

export const DISGUISED_EXECUTABLE_BYTES = new Uint8Array([
  0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, // MZ executable header
]);

export const ENCRYPTED_PDF_BYTES = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /Encrypt 2 0 R >> endobj\n%%EOF'
);

export const ACTIVE_SCRIPT_PDF_BYTES = new TextEncoder().encode(
  '%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n%%EOF'
);

/**
 * Minimal valid 1x1 PNG with an injected tEXt metadata chunk so tests can verify
 * metadata stripping without relying on browser Canvas APIs.
 */
export const PNG_WITH_TEXT_CHUNK_BYTES = (() => {
  // Valid 1x1 PNG signature + IHDR + tEXt("Comment\0GPS=18.52,73.85") + IDAT + IEND
  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i += 1) {
      c ^= bytes[i];
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    return (c ^ 0xffffffff) >>> 0;
  }
  function chunk(type, data) {
    const out = new Uint8Array(12 + data.length);
    const len = data.length;
    out[0] = (len >>> 24) & 0xff;
    out[1] = (len >>> 16) & 0xff;
    out[2] = (len >>> 8) & 0xff;
    out[3] = len & 0xff;
    for (let i = 0; i < 4; i += 1) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    const crc = crc32(out.subarray(4, 8 + len));
    out[8 + len] = (crc >>> 24) & 0xff;
    out[9 + len] = (crc >>> 16) & 0xff;
    out[10 + len] = (crc >>> 8) & 0xff;
    out[11 + len] = crc & 0xff;
    return out;
  }
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = chunk(
    'IHDR',
    new Uint8Array([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])
  );
  const textPayload = new TextEncoder().encode('Comment\0CameraGPS=18.5204,73.8567');
  const textChunk = chunk('tEXt', textPayload);
  // Minimal zlib-compressed 1x1 RGB scanline
  const idat = chunk(
    'IDAT',
    new Uint8Array([0x78, 0x9c, 0x63, 0xf8, 0xcf, 0xc0, 0x00, 0x00, 0x03, 0x01, 0x01, 0x00])
  );
  const iend = chunk('IEND', new Uint8Array([]));
  const total = sig.length + ihdr.length + textChunk.length + idat.length + iend.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of [sig, ihdr, textChunk, idat, iend]) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
})();
