/**
 * src/data/benchRestPointSeed.js
 *
 * Synthetic public municipal bench and rest-point seed records along civic
 * walking corridors for Issue #3610.
 *
 * Guardrails:
 * - Strictly public municipal / civic corridor seating only; private seating is
 *   never included or permitted.
 * - Unknown or unverified attributes are explicitly labelled 'unknown' or null.
 * - Never fabricates fees, repair deadlines, helpline numbers, or legal mandates.
 */

export const BENCH_OWNERSHIP_TYPES = Object.freeze([
  { id: 'public_municipal', label: 'Public Municipal Bench / Seating' },
  { id: 'public_transit_corridor', label: 'Public Transit Corridor Rest Point' },
  { id: 'public_park_perimeter', label: 'Public Park / Civic Plaza Perimeter Bench' },
  { id: 'public_health_corridor', label: 'Public Health Campus Walkway Rest Point' },
]);

export const DISALLOWED_OWNERSHIP_TYPES = Object.freeze([
  'private',
  'private_shopfront',
  'private_cafe',
  'commercial_paid',
  'gated_residential',
  'private_mall',
  'private_premises',
]);

export const SEATING_CONDITIONS = Object.freeze([
  { id: 'good', label: 'Good — stable seat and intact support' },
  { id: 'fair', label: 'Fair — minor wear, usable' },
  { id: 'damaged', label: 'Damaged — broken slat or unstable frame' },
  { id: 'missing', label: 'Missing / Removed — no usable seat present' },
  { id: 'unknown', label: 'Unknown / Unverified' },
]);

export const SHADE_STATUSES = Object.freeze([
  { id: 'full_shade', label: 'Full shade (shelter canopy or dense tree cover)' },
  { id: 'partial_shade', label: 'Partial shade (time-of-day tree or building shade)' },
  { id: 'unshaded', label: 'Unshaded — direct sun exposure' },
  { id: 'unknown', label: 'Unknown / Unverified' },
]);

export const STEP_FREE_OPTIONS = Object.freeze([
  { id: 'step_free', label: 'Yes — step-free level approach' },
  { id: 'partial_barrier', label: 'Partial barrier — uneven paving or narrow kerb' },
  { id: 'not_step_free', label: 'No — steps, high kerb, or blocked approach' },
  { id: 'unknown', label: 'Unknown / Unverified' },
]);

export const DEFECT_CATEGORIES = Object.freeze([
  { id: 'broken_seating', label: 'Broken slat, cracked seat, or unstable frame' },
  { id: 'missing_support', label: 'Missing backrest or armrest support' },
  { id: 'shade_loss', label: 'Damaged shelter canopy or lost shade cover' },
  { id: 'approach_blocked', label: 'Step-free approach blocked or stepped' },
  { id: 'waterlogging_hazard', label: 'Waterlogging or slippery approach paving' },
  { id: 'sharp_hazard', label: 'Rust protrusion, splinter, or physical hazard' },
  { id: 'seating_removed', label: 'Bench removed or missing from corridor' },
]);

export const DEFECT_SEVERITIES = Object.freeze([
  { id: 'low', label: 'Low — minor discomfort or cosmetic wear' },
  { id: 'medium', label: 'Medium — reduces comfort or partial accessibility barrier' },
  { id: 'high', label: 'High — unusable, blocked step-free path, or safety hazard' },
]);

export const SEED_PUBLIC_REST_POINTS = Object.freeze([
  {
    id: 'bench-seed-101',
    corridorName: 'Central Civic Market Pedestrian Corridor',
    ward: 'Ward 12 — Central Market',
    landmark: 'North Gate Public Footpath opposite Municipal Library',
    jurisdiction: 'Sample Municipal Corporation — Engineering & Parks Wing',
    ownershipType: 'public_municipal',
    seatingCondition: 'good',
    shadeStatus: 'full_shade',
    stepFreeApproach: 'step_free',
    officialSourceLabel: 'Sample Municipal Urban Street Furniture Register',
    officialSourceUrl: 'https://mohua.gov.in/',
    verificationDate: '2026-12-01',
    isSampleData: true,
    notes: 'Public two-bay bench with backrest and level paving flush with footpath.',
  },
  {
    id: 'bench-seed-102',
    corridorName: 'District Hospital Approach Walkway',
    ward: 'Ward 19 — Hospital Precinct',
    landmark: 'East Bus Bay Shelter (120m from OPD Ramp)',
    jurisdiction: 'Sample Municipal Corporation — Public Works Department',
    ownershipType: 'public_transit_corridor',
    seatingCondition: 'fair',
    shadeStatus: 'full_shade',
    stepFreeApproach: 'step_free',
    officialSourceLabel: 'Sample Transit Shelter Accessibility Audit',
    officialSourceUrl: 'https://smartcities.gov.in/',
    verificationDate: '2026-11-22',
    isSampleData: true,
    notes: 'Covered public transit bench; minor paint peeling on metal armrest.',
  },
  {
    id: 'bench-seed-103',
    corridorName: 'District Hospital Approach Walkway',
    ward: 'Ward 19 — Hospital Precinct',
    landmark: 'South Corner Public Footpath near Pharmacy Crossing',
    jurisdiction: 'Sample Municipal Corporation — Public Works Department',
    ownershipType: 'public_health_corridor',
    seatingCondition: 'damaged',
    shadeStatus: 'unshaded',
    stepFreeApproach: 'not_step_free',
    officialSourceLabel: 'Sample Ward Footpath Inspection Log',
    officialSourceUrl: 'https://mohua.gov.in/',
    verificationDate: '2026-08-10',
    isSampleData: true,
    notes: 'One wooden slat fractured; 140mm kerb step without dropped ramp on north side.',
  },
  {
    id: 'bench-seed-104',
    corridorName: 'Nehru Park & Metro Link Walkway',
    ward: 'Ward 24 — Transit & Park Link',
    landmark: 'Perimeter Footpath Bay 3 (Public Side)',
    jurisdiction: 'Sample Municipal Corporation — Horticulture Division',
    ownershipType: 'public_park_perimeter',
    seatingCondition: 'good',
    shadeStatus: 'partial_shade',
    stepFreeApproach: 'partial_barrier',
    officialSourceLabel: 'Sample Horticulture Asset Directory',
    officialSourceUrl: 'https://smartcities.gov.in/',
    verificationDate: '2026-12-08',
    isSampleData: true,
    notes: 'Tree canopy provides afternoon shade; slight paver settlement at east approach.',
  },
  {
    id: 'bench-seed-105',
    corridorName: 'Old Town Civic Office Feeder Path',
    ward: 'Ward 12 — Central Market',
    landmark: 'Public Footpath Alcove south of Revenue Counter Gate',
    jurisdiction: 'Sample Municipal Corporation (exact wing unverified)',
    ownershipType: 'public_municipal',
    seatingCondition: 'unknown',
    shadeStatus: 'unknown',
    stepFreeApproach: 'unknown',
    officialSourceLabel: '',
    officialSourceUrl: '',
    verificationDate: null,
    isSampleData: true,
    notes: 'Corridor rest alcove flagged for initial field audit; attributes not yet verified.',
  },
]);
