/**
 * @file cooperativeHousingFixtures.js
 * @description Test fixtures covering valid society records, stale sources, conflicting rules,
 * incomplete metadata, invalid URLs/dates, PII-tainted inputs, duplicates, invalid/spoofed uploads,
 * and v0 schema migration payloads (#4350).
 */

import { BINDING_NATURE, SOURCE_REVIEW_STATES } from '../cooperativeHousingData.js';

export const VALID_COMPLAINT_INTAKE = Object.freeze({
  jurisdiction: 'Maharashtra',
  district: 'Mumbai Suburban',
  societyRegNo: 'MUM/WP/HSG/(TC)/14820/2021-22',
  maskedMemberFolio: 'MEM-XXXX-042',
  complaintCategory: 'records_inspection_denied',
  targetAuthorityLevel: 'district',
  authorityId: 'auth-district-ddr-mumbai-pune',
  writtenNoticeDate: '2026-11-25',
  incidentDate: '2026-12-12',
  currentStageId: 'stage_2_evidence_index',
  issueSummary: 'Written request for FY 2025-26 AGM minutes and Form O rectification copy delivered 2026-11-25; no inspection slot provided after 17 days.',
});

export const VALID_PUBLIC_SOCIETY_RECORD = Object.freeze({
  regNo: 'MH/THA/HSG/90123/2020',
  societyName: 'Konkan Breeze Co-op Housing Society (Illustrative)',
  recordType: 'agm_minutes',
  title: 'AGM 2026 Notice & Approved Audit Summary',
  jurisdiction: 'Maharashtra',
  district: 'Thane',
  authorityId: 'auth-institutional-auditor-gb',
  authorityLevel: 'institutional',
  sourceId: 'src-mh-mcs-act-1960',
  recordDate: '2026-09-27',
  lastCheckedAt: '2026-12-10',
  reviewIntervalDays: 90,
  summary: 'AGM notice circulated 14 clear days prior; statutory audit Class A presented and minutes archived.',
});

export const STALE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-stale-circular',
  sourceName: 'Legacy State Co-op Notice Fee Circular (Fixture)',
  authorityId: 'auth-state-up-rcs',
  authority: 'Registrar, Cooperative Societies, Uttar Pradesh',
  authorityLevel: 'state',
  jurisdiction: 'Uttar Pradesh',
  district: 'Lucknow',
  url: 'https://cooperative.up.gov.in/',
  issueDate: '2023-02-10',
  lastCheckedAt: '2026-01-05',
  volatilityTier: 'high_volatility',
  reviewIntervalDays: 30,
  bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
  reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
  summary: 'Outdated circular retained to test stale warning indicators.',
  hasConflict: false,
  conflictNote: '',
});

export const CONFLICTING_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-conflict-rules',
  sourceName: 'Conflicting SGBM Notice Window Guidance (Fixture)',
  authorityId: 'auth-state-karnataka-rcs',
  authority: 'Registrar of Cooperative Societies, Karnataka',
  authorityLevel: 'state',
  jurisdiction: 'Karnataka',
  district: 'Bengaluru Urban',
  url: 'https://sahakara.karnataka.gov.in/',
  issueDate: '2024-03-01',
  lastCheckedAt: '2026-12-01',
  volatilityTier: 'medium_volatility',
  reviewIntervalDays: 90,
  bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
  reviewStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
  summary: 'Two circulars list 7-day vs 15-day SGBM notice timelines.',
  hasConflict: true,
  conflictNote: 'Unresolved conflict between 2013 rule extract and 2024 advisory note.',
});

export const INCOMPLETE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-incomplete-entry',
  sourceName: 'Incomplete Municipal Structural Notice (Fixture)',
  authorityId: 'auth-municipal-bmc-mcd-bbmp',
  authority: '',
  authorityLevel: 'municipal',
  jurisdiction: 'Maharashtra',
  district: 'Mumbai',
  url: '',
  issueDate: '',
  lastCheckedAt: '',
  volatilityTier: 'high_volatility',
  reviewIntervalDays: 30,
  bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
  reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
  summary: 'Missing URL, authority label, issue date, and verification date.',
  hasConflict: false,
  conflictNote: '',
});

export const PII_TAINTED_PAYLOADS = Object.freeze({
  withAadhaar: {
    sourceId: 'src-mh-mcs-act-1960',
    reportedIssue: 'Member Aadhaar 2345 6789 0123 printed on society notice board.',
  },
  withPhone: {
    sourceId: 'src-mh-mcs-act-1960',
    reportedIssue: 'Secretary mobile +91 9820112233 refused inspection.',
  },
  withEmail: {
    sourceId: 'src-mh-mcs-act-1960',
    reportedIssue: 'Write to resident.private@example.org for copy of minutes.',
  },
  withPan: {
    sourceId: 'src-mh-mcs-act-1960',
    reportedIssue: 'Auditor PAN ABCDE1234F listed in unmasked draft.',
  },
});

export const INVALID_URL_SAMPLES = Object.freeze([
  'http://crcs.gov.in/',
  'javascript:alert(1)',
  'https://bit.ly/3xcoop',
  'https://user:pass@mahasahakar.maharashtra.gov.in/',
  'not-a-url',
]);

export const LEGACY_V0_STORAGE_STATE = Object.freeze({
  schemaVersion: 'chs-coop-housing/v0',
  actorId: 'citizen-1',
  consentGranted: true,
  intake: {
    jurisdiction: 'Maharashtra',
    societyRegNo: 'MUM/WP/HSG/1001/2020',
    complaintCategory: 'agm_not_held',
  },
  checkedItemIds: ['chk_reg_cert'],
  attachments: [],
  summaryDraft: 'Legacy v0 draft text',
  reviewedByUser: false,
});

/**
 * Helper byte factories for attachment security tests.
 */
export function makeMinimalJpegWithExifGps() {
  // SOI + APP1 Exif GPS + SOF0 + SOS + EOI
  const exifHeader = [
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // Exif\0\0
    0x4d, 0x4d, 0x00, 0x2a, 0x00, 0x00, 0x00, 0x08, // MM TIFF header
    0x00, 0x01, // 1 IFD entry
    0x88, 0x25, 0x00, 0x04, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x1a, // GPSInfo tag 0x8825
    0x00, 0x00, 0x00, 0x00,
  ];
  const app1Len = exifHeader.length + 2;
  return Uint8Array.from([
    0xff, 0xd8, // SOI
    0xff, 0xe1, (app1Len >> 8) & 0xff, app1Len & 0xff, ...exifHeader,
    0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x01, 0x00, 0x01, 0x01, 0x01, 0x11, 0x00, // SOF0
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x00, // SOS + minimal scan
    0xff, 0xd9, // EOI
  ]);
}

export function makeValidMinimalPdf() {
  const text =
    '%PDF-1.4\n' +
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n' +
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n' +
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >> endobj\n' +
    '4 0 obj << /Title (Society AGM Notice) /Author (Private Member Name) >> endobj\n' +
    'trailer << /Root 1 0 R /Info 4 0 R >>\n%%EOF\n';
  return new TextEncoder().encode(text);
}

export function makeActiveScriptPdf() {
  const text =
    '%PDF-1.4\n' +
    '1 0 obj << /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n' +
    '%%EOF\n';
  return new TextEncoder().encode(text);
}

export function makeSpoofedHtmlAsPng() {
  return new TextEncoder().encode('<html><script>alert(1)</script></html>');
}
