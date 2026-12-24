/**
 * @file utilityMeterEvidenceFixtures.js
 * @description Synthetic fixtures covering valid readings, estimated-bill discrepancies,
 * meter rollover/regression, stale sources, conflicting rules, incomplete data,
 * invalid uploads, and prohibited PII inputs for unit, integration, and QA tests (#4351).
 */

import { BINDING_NATURE, SOURCE_REVIEW_STATES } from '../utilityMeterEvidenceData.js';

export const VALID_METER_TIMELINE_ELECTRICITY = [
  {
    id: 'rd-elec-1',
    readingDate: '2026-09-05',
    readingBasis: 'actual_reading',
    meterValue: 4120,
    billedUnits: 180,
    billedAmountInr: 1240,
    billNumberMasked: 'BILL-XXXX-101',
    photoAttached: true,
    notes: 'Regular bi-monthly actual dial reading.',
  },
  {
    id: 'rd-elec-2',
    readingDate: '2026-10-05',
    readingBasis: 'estimated_provisional',
    meterValue: 4480,
    billedUnits: 360,
    billedAmountInr: 3120,
    billNumberMasked: 'BILL-XXXX-102',
    photoAttached: false,
    notes: 'Marked provisional due to gate locked.',
  },
  {
    id: 'rd-elec-3',
    readingDate: '2026-11-05',
    readingBasis: 'estimated_provisional',
    meterValue: 4860,
    billedUnits: 380,
    billedAmountInr: 3490,
    billNumberMasked: 'BILL-XXXX-103',
    photoAttached: false,
    notes: 'Second consecutive estimated bill.',
  },
  {
    id: 'rd-elec-4',
    readingDate: '2026-12-05',
    readingBasis: 'actual_reading',
    meterValue: 4610,
    billedUnits: 410,
    billedAmountInr: 3850,
    billNumberMasked: 'BILL-XXXX-104',
    photoAttached: true,
    notes: 'User took actual dial photo showing 4610 kWh while billed cumulative stood at 4860.',
  },
];

export const VALID_METER_TIMELINE_WATER = [
  {
    id: 'rd-water-1',
    readingDate: '2026-10-10',
    readingBasis: 'actual_reading',
    meterValue: 310,
    billedUnits: 18,
    billedAmountInr: 420,
    billNumberMasked: 'DJB-XXXX-201',
    photoAttached: true,
    notes: 'Normal monthly consumption.',
  },
  {
    id: 'rd-water-2',
    readingDate: '2026-11-10',
    readingBasis: 'average_billed',
    meterValue: 332,
    billedUnits: 22,
    billedAmountInr: 510,
    billNumberMasked: 'DJB-XXXX-202',
    photoAttached: false,
    notes: 'Billed on average.',
  },
  {
    id: 'rd-water-3',
    readingDate: '2026-12-10',
    readingBasis: 'actual_reading',
    meterValue: 348,
    billedUnits: 65,
    billedAmountInr: 2450,
    billNumberMasked: 'DJB-XXXX-203',
    photoAttached: true,
    notes: 'Dial moved only 16 kL (332 to 348) but bill charged 65 kL.',
  },
];

export const STALE_AND_CONFLICTING_SOURCES = [
  {
    id: 'src-fixture-stale',
    sourceName: 'State Tariff Order FY 2024–25 (Stale Fixture)',
    authority: 'MERC',
    authorityLevel: 'state',
    utilityType: 'electricity',
    jurisdiction: 'Maharashtra',
    url: 'https://www.merc.gov.in/orders',
    issueDate: '2024-03-31',
    lastCheckedAt: '2025-11-01',
    reviewIntervalDays: 90,
    bindingNature: BINDING_NATURE.BINDING_REQUIREMENT,
    reviewStatus: SOURCE_REVIEW_STATES.APPROVED,
    authoritativeWording: 'Provisional tariff slab reconciliation rules.',
    plainExplanation: 'Older tariff order past review window.',
    uncertaintyNote: '',
    conflictNote: '',
    missingFields: [],
    tags: ['stale', 'merc'],
  },
  {
    id: 'src-fixture-conflict-incomplete',
    sourceName: 'Municipal Provisional Cap Circular (Conflicting & Incomplete Fixture)',
    authority: 'Municipal Water Board',
    authorityLevel: 'municipal',
    utilityType: 'water',
    jurisdiction: 'Delhi',
    url: 'https://delhijalboard.delhi.gov.in',
    issueDate: '2026-01-15',
    lastCheckedAt: null,
    reviewIntervalDays: 60,
    bindingNature: BINDING_NATURE.UNVERIFIED_SUBMISSION,
    reviewStatus: SOURCE_REVIEW_STATES.AWAITING_VERIFICATION,
    authoritativeWording: 'Unverified claim of 1-cycle provisional limit.',
    plainExplanation: 'Conflicting provisional billing cap awaits verification.',
    uncertaintyNote: 'Missing circular number and verification timestamp.',
    conflictNote: 'Conflicts with 2-cycle zonal adjustment guideline.',
    missingFields: ['circularNumber', 'lastCheckedAt'],
    tags: ['conflict', 'incomplete'],
  },
];

export const SAMPLE_INSPECTION_RECORD = {
  id: 'insp-1',
  inspectionDate: '2026-12-12',
  inspectionType: 'site_check',
  status: 'site_inspection_completed',
  observedReading: 4612,
  authorityName: 'Sub-Division Metering Desk',
  referenceMasked: 'INSP-XXXX-774',
  notes: 'Technician verified seal intact; dial stood at 4612 kWh.',
};

export const INVALID_UPLOAD_FIXTURES = Object.freeze({
  disguisedExecutable: new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00]), // MZ header
  emptyBytes: new Uint8Array([]),
  encryptedPdfBytes: new TextEncoder().encode(
    '%PDF-1.4\n1 0 obj\n<< /Encrypt 2 0 R >>\nendobj\n%%EOF'
  ),
  activeScriptPdfBytes: new TextEncoder().encode(
    '%PDF-1.4\n1 0 obj\n<< /JavaScript (app.alert(1)) >>\nendobj\n%%EOF'
  ),
  minimalValidPngBytes: new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53, 0xde,
    0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54,
    0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00, 0x00,
    0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d, 0xb0,
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
    0xae, 0x42, 0x60, 0x82,
  ]),
});

export const PROHIBITED_PII_SAMPLES = Object.freeze({
  aadhaar: 'Consumer Aadhaar 1234 5678 9012 on bill',
  pan: 'PAN ABCDE1234F linked',
  phone: 'Call 9876543210 for meter check',
  email: 'citizen@example.com',
  fullAccount: 'Account CA 908172635412',
  otp: 'OTP: 482910',
});
