/**
 * __fixtures__/asset-fixtures.js
 * Fixture data for park asset model tests.
 *
 * These fixtures represent realistic park asset records with provenance
 * tracking, covering various categories, jurisdictions, and conditions.
 */

import {
  AssetCategory,
  AssetStatus,
  AssetSeverity,
  JURISDICTION,
} from '../models/index.js';

/**
 * Sample park asset fixtures.
 *
 * Each fixture is a ParkAsset instance serialized to JSON-friendly form.
 * Categories cover the main asset types: play equipment, pathways, irrigation,
 * lighting, signage, and amenities. Jurisdictions span central, state, district,
 * municipal, and institutional levels.
 */
export const ASSET_FIXTURES = [
  {
    assetId: 'PA-2026-DL-001',
    name: 'Swing Set - Senior Green Park',
    category: AssetCategory.PLAY_EQUIPMENT,
    location: 'Green Park, Delhi',
    jurisdiction: JURISDICTION.DISTRICT,
    installedBy: 'Delhi District Administration',
    installedAt: '2023-03-15',
    lastInspectedAt: '2026-11-20',
    status: AssetStatus.REPORTED,
    severity: AssetSeverity.HIGH,
    conditionDescription:
      'Two swing chains show visible corrosion; one seat is cracked. Area cordoned off.',
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-12-01T14:30:00Z',
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    versionLastVerified: new Date('2026-12-10'),
    changeHistory: [],
    isActive: true,
  },
  {
    assetId: 'PA-2026-MUM-015',
    name: 'Pathway - Sector 12 Garden',
    category: AssetCategory.PATHWAY,
    location: 'Sector 12 Garden, Mumbai',
    jurisdiction: JURISDICTION.MUNICIPAL,
    installedBy: 'BMC Parks Department',
    installedAt: '2022-07-01',
    lastInspectedAt: '2026-10-12',
    status: AssetStatus.ACTIVE,
    severity: AssetSeverity.LOW,
    conditionDescription:
      'Pathway surface in good condition; minor cracks less than 5mm observed.',
    sourceProvenance: {
      type: 'official_record',
      originalSource: 'municipal_inspection',
      capturedAt: '2026-10-12T09:00:00Z',
      verifiedBy: 'inspector-001',
      verificationStatus: 'verified',
      lastVerifiedAt: '2026-10-12T09:15:00Z',
    },
    versionLastVerified: new Date('2026-10-12'),
    changeHistory: [],
    isActive: true,
  },
  {
    assetId: 'PA-2026-CHE-042',
    name: 'Drip Irrigation System - Central Park',
    category: AssetCategory.IRRIGATION,
    location: 'Central Park, Chennai',
    jurisdiction: JURISDICTION.STATE,
    installedBy: 'Tamil Nadu State Works Department',
    installedAt: '2021-11-20',
    lastInspectedAt: '2026-08-05',
    status: AssetStatus.UNDER_REVIEW,
    severity: AssetSeverity.MEDIUM,
    conditionDescription:
      'Several emitters clogged; water pressure inconsistent across zones. Under review for repair.',
    sourceProvenance: {
      type: 'official_record',
      originalSource: 'state_irrigation_dept',
      capturedAt: '2026-08-05T11:00:00Z',
      verifiedBy: 'eng-005',
      verificationStatus: 'under_review',
      lastVerifiedAt: '2026-08-05T11:30:00Z',
    },
    versionLastVerified: new Date('2026-08-05'),
    changeHistory: [
      {
        timestamp: '2026-08-05T11:30:00Z',
        changedBy: 'system',
        changes: ['status_updated_to_under_review'],
      },
    ],
    isActive: true,
  },
  {
    assetId: 'PA-2026-BLR-008',
    name: 'LED Street Lights - Tech Park',
    category: AssetCategory.LIGHTING,
    location: 'Tech Park Layout, Bengaluru',
    jurisdiction: JURISDICTION.INSTITUTIONAL,
    installedBy: 'Tech Park Management',
    installedAt: '2024-01-10',
    lastInspectedAt: '2026-12-15',
    status: AssetStatus.RESOLVED,
    severity: AssetSeverity.LOW,
    conditionDescription:
      'One faulty LED replaced on 2026-12-15. All lights functional.',
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-12-10T16:45:00Z',
      verifiedBy: 'park-admin-001',
      verificationStatus: 'verified',
      lastVerifiedAt: '2026-12-15T10:00:00Z',
    },
    versionLastVerified: new Date('2026-12-15'),
    changeHistory: [
      {
        timestamp: '2026-12-15T10:00:00Z',
        changedBy: 'park-admin-001',
        changes: ['light_replaced', 'status_updated_to_resolved'],
      },
    ],
    isActive: true,
  },
  {
    assetId: 'PA-2026-KOL-012',
    name: 'Information Signage - Eco Garden',
    category: AssetCategory.SIGNAGE,
    location: 'Eco Garden, Kolkata',
    jurisdiction: JURISDICTION.STATE,
    installedBy: 'West Bengal Parks Department',
    installedAt: '2020-05-12',
    lastInspectedAt: null,
    status: AssetStatus.CLOSED,
    severity: AssetSeverity.LOW,
    conditionDescription:
      'Signage damaged beyond repair; scheduled for replacement in next budget cycle.',
    sourceProvenance: {
      type: 'official_record',
      originalSource: 'state_park_rules',
      capturedAt: '2021-01-01T00:00:00Z',
      verifiedBy: 'admin-001',
      verificationStatus: 'verified',
      lastVerifiedAt: '2021-01-01T00:00:00Z',
    },
    versionLastVerified: new Date('2021-01-01'),
    changeHistory: [],
    isActive: false,
  },
  {
    assetId: 'PA-2026-ABC-003',
    name: 'Bench and Table Set - Park Zone B',
    category: AssetCategory.AMENITY,
    location: 'Zone B, ABC Municipal Park',
    jurisdiction: JURISDICTION.MUNICIPAL,
    installedBy: 'ABC Municipal Corporation',
    installedAt: '2019-06-08',
    lastInspectedAt: '2026-06-22',
    status: AssetStatus.ACTIVE,
    severity: AssetSeverity.MEDIUM,
    conditionDescription:
      'Paint peeling on bench frame; table surface has minor water damage. Scheduled maintenance.',
    sourceProvenance: {
      type: 'citizen_submission',
      originalSource: 'user_input',
      capturedAt: '2026-06-18T10:15:00Z',
      verifiedBy: null,
      verificationStatus: 'pending',
      lastVerifiedAt: null,
    },
    versionLastVerified: new Date('2026-06-22'),
    changeHistory: [],
    isActive: true,
  },
];

/**
 * Get fixture by assetId.
 */
export function getAssetFixture(assetId) {
  return ASSET_FIXTURES.find(fixture => fixture.assetId === assetId) || null;
}

/**
 * Get fixtures filtered by category.
 */
export function getAssetsByCategory(category) {
  return ASSET_FIXTURES.filter(
    fixture => fixture.category === category
  );
}

/**
 * Get fixtures filtered by status.
 */
export function getAssetsByStatus(status) {
  return ASSET_FIXTURES.filter(fixture => fixture.status === status);
}

/**
 * Get stale assets (last inspected long ago or never inspected).
 */
export function getStaleAssets(assets = ASSET_FIXTURES, days = 180) {
  const now = new Date();
  return assets.filter(asset => {
    const lastInspected = asset.lastInspectedAt;
    if (!lastInspected) return true; // No inspection date = potentially stale
    const lastInspectedDate = new Date(lastInspected);
    const diffDays = Math.floor(
      (now - lastInspectedDate) / (1000 * 60 * 60 * 24)
    );
    return diffDays > days;
  });
}