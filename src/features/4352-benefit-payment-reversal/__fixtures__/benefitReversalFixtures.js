/**
 * @file benefitReversalFixtures.js
 * @description Test & QA fixtures covering stale sources, conflicting records,
 * invalid uploads, incomplete data, unverified user submissions, and legacy v0
 * state for migration/rollback verification (#4352).
 */

import { BINDING_NATURE, SOURCE_REVIEW_STATES } from '../../../data/benefitPaymentReversalData.js';

export const STALE_SOURCE_FIXTURE = Object.freeze({
  id: 'src-fixture-stale-circular',
  schemaVersion: 'official-source-registry/v1',
  sourceName: 'State DBT Legacy Treasury Circular (Stale Fixture)',
  authority: 'State Treasury Directorate',
  authorityLevel: 'state',
  jurisdiction: 'Uttar Pradesh',
  schemeScope: 'State Welfare DBT',
  url: 'https://koshvani.up.nic.in/circular-2023',
  issueDate: '2023-05-01',
  lastCheckedAt: '2025-01-10',
  reviewIntervalDays: 30,
  bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
  verificationStatus: SOURCE_REVIEW_STATES.APPROVED,
  missingFields: [],
  uncertaintyNote: 'Review window exceeded by more than 600 days.',
  conflictNote: '',
  authoritativeWording: 'Legacy physical scroll verification form required.',
  plainSummary: 'Outdated circular requiring fresh verification.',
});

export const CONFLICTING_RECORDS_FIXTURE = Object.freeze([
  {
    id: 'src-fixture-conflict-a',
    schemaVersion: 'official-source-registry/v1',
    sourceName: 'PFMS Central Re-Push Advisory',
    authority: 'CGA / PFMS',
    authorityLevel: 'central',
    jurisdiction: 'All India',
    schemeScope: 'Central DBT',
    url: 'https://pfms.nic.in/repush-guide',
    issueDate: '2025-06-01',
    lastCheckedAt: '2026-12-10',
    reviewIntervalDays: 30,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    verificationStatus: SOURCE_REVIEW_STATES.APPROVED,
    missingFields: [],
    uncertaintyNote: '',
    conflictNote: 'States electronic re-push occurs automatically after NPCI update.',
    authoritativeWording: 'Electronic re-push occurs on next batch cycle after mapper validation.',
    plainSummary: 'Central guidance says electronic re-push happens in next batch.',
  },
  {
    id: 'src-fixture-conflict-b',
    schemaVersion: 'official-source-registry/v1',
    sourceName: 'District Treasury Physical Mandate Circular',
    authority: 'District Treasury Office',
    authorityLevel: 'district',
    jurisdiction: 'Uttar Pradesh',
    schemeScope: 'State Welfare DBT',
    url: 'https://koshvani.up.nic.in/district-mandate',
    issueDate: '2024-03-15',
    lastCheckedAt: '2026-12-10',
    reviewIntervalDays: 30,
    bindingNature: BINDING_NATURE.EXPLANATORY_NOTE,
    verificationStatus: SOURCE_REVIEW_STATES.NEEDS_CORRECTION,
    missingFields: ['circularNumber'],
    uncertaintyNote: 'Local practice differs from central portal guidance.',
    conflictNote: 'Conflicts with Central PFMS automated re-push advisory: requires manual DDO re-bill.',
    authoritativeWording: 'Submit physical bank mandate copy to DDO before re-bill.',
    plainSummary: 'District circular requires manual DDO submission.',
  },
]);

export const INCOMPLETE_DATA_FIXTURES = Object.freeze({
  incompleteSource: {
    id: 'src-fixture-incomplete',
    schemaVersion: 'official-source-registry/v1',
    sourceName: 'Incomplete Municipal Notice',
    authority: '',
    authorityLevel: 'municipal',
    jurisdiction: '',
    schemeScope: 'Municipal Welfare',
    url: '',
    issueDate: null,
    lastCheckedAt: '2026-11-01',
    reviewIntervalDays: 30,
    bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
    verificationStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    missingFields: ['authority', 'jurisdiction', 'url', 'issueDate'],
    uncertaintyNote: 'Required source metadata missing.',
    conflictNote: '',
    authoritativeWording: '',
    plainSummary: 'Incomplete notice fixture.',
  },
  incompleteSubmission: {
    schemeCategory: '',
    failureMode: '',
    jurisdiction: '',
    failureDate: '',
  },
});

export const UNVERIFIED_SUBMISSION_FIXTURE = Object.freeze({
  id: 'sub-fixture-user-report-1',
  sourceId: 'src-mh-mahadbt',
  submissionType: 'stale_or_conflict_flag',
  jurisdiction: 'Maharashtra',
  authorityLevel: 'state',
  reportedIssue: 'State portal showed payment returned even after NPCI mapper became active 14 days ago.',
  proposedCorrection: 'Add note explaining MahaDBT Redeem step takes one billing cycle.',
  sourceUrl: 'https://mahadbt.maharashtra.gov.in',
  observedDate: '2026-12-18',
  bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
  reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
});

export const INVALID_UPLOAD_FIXTURES = Object.freeze({
  emptyFile: {
    name: 'empty.pdf',
    type: 'application/pdf',
    bytes: new Uint8Array(0),
  },
  fakePdfExecutable: {
    name: 'passbook.pdf',
    type: 'application/pdf',
    // MZ header (Windows PE executable) disguised as PDF
    bytes: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]),
  },
  activeJsPdf: {
    name: 'pfms-extract.pdf',
    type: 'application/pdf',
    bytes: new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction << /S /JavaScript /JS (app.alert(1)) >> >> endobj\n%%EOF'),
  },
  encryptedPdf: {
    name: 'bank-statement.pdf',
    type: 'application/pdf',
    bytes: new TextEncoder().encode('%PDF-1.4\n1 0 obj << /Encrypt 2 0 R >> endobj\n%%EOF'),
  },
  unsupportedTextFile: {
    name: 'notes.html',
    type: 'text/html',
    bytes: new TextEncoder().encode('<script>alert(1)</script>'),
  },
});

export const SAMPLE_MIGRATION_V0_STATE = Object.freeze({
  schemaVersion: 'benefit-payment-reversal/v0',
  jurisdiction: 'Maharashtra',
  failureMode: 'aadhaar_mapper_inactive',
  checkedIds: ['chk-portal-payment-extract', 'chk-npci-mapper-consent'],
  maskedRef: 'PFMS-2026-XXXX-108',
  userNotes: 'Checked UIDAI mapper on Dec 15.',
});
